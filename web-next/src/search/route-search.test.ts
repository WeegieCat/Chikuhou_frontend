import { expect, it, vi } from "vitest";
import { type RouteServices, searchRoute } from "./route-search";

const route = {
  path: [
    [0, 0],
    [0, 0.001],
  ],
  distanceM: 111,
  durationS: 120,
  warnings: [],
  copyrights: "",
};

const input = { origin: "A", destination: "B", status: "walker" } as const;
const services: RouteServices = {
  async geocode(address) {
    return address === "A" ? [0, 0] : [0, 0.001];
  },
  async directions() {
    return [route];
  },
  async elevations(points) {
    return points.map(() => 10);
  },
};

it("ignores a malformed candidate when a valid route is available", async () => {
  const result = await searchRoute(input, {
    ...services,
    async directions() {
      return [{ ...route, distanceM: -1 }, route];
    },
  });
  expect(result.distanceM).toBe(111);
  expect(result.profile).toHaveLength(4);
});

it("does not rate a route whose elevation result is incomplete", async () => {
  await expect(
    searchRoute(input, {
      ...services,
      async elevations() {
        return [10, 10];
      },
    }),
  ).rejects.toThrow("標高データを取得できませんでした。");
});

it("reports a distinct error if the directions service finds no routes", async () => {
  await expect(
    searchRoute(input, {
      ...services,
      async directions() {
        return [];
      },
    }),
  ).rejects.toThrow("経路が見つかりませんでした。");
});

it("keeps a valid candidate if another elevation response times out", async () => {
  vi.useFakeTimers();
  try {
    const elevations = vi
      .fn(services.elevations)
      .mockImplementationOnce(() => new Promise(() => {}));
    const search = searchRoute(input, {
      ...services,
      async directions() {
        return [{ ...route, distanceM: 90 }, route];
      },
      elevations,
    });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(search).resolves.toMatchObject({ distanceM: 111 });
  } finally {
    vi.useRealTimers();
  }
});

it.each(["senior", "stroller"] as const)(
  "samples more densely and returns window metadata for %s",
  async (status) => {
    const result = await searchRoute({ ...input, status }, services);

    expect(result.profile).toHaveLength(6);
    expect(result.gradeWindow).toMatchObject({
      shortWindowM: 25,
      longWindowM: 50,
      limitedResolution: false,
    });
  },
);
