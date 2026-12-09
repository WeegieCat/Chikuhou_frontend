import { describe, expect, it } from "vitest";
import { selectGentlerRoute } from "./grade-window";

function terrain(id: string, elevations: number[], spacingM = 10) {
  return {
    id,
    profile: elevations.map((elevationM, index) => ({
      distanceM: index * spacingM,
      elevationM,
    })),
  };
}

describe("selectGentlerRoute", () => {
  it("prioritizes avoiding a short steep ramp over a gentler sustained climb", () => {
    const ramp = terrain("ramp", [0, 0, 2, 2, 2, 2]);
    const climb = terrain("climb", [0, 0.7, 1.4, 2.1, 2.8, 3.5]);
    expect(selectGentlerRoute([ramp])?.gradeWindow.shortGradePct).toBeCloseTo(
      8,
    );
    expect(selectGentlerRoute([ramp, climb])?.id).toBe("climb");
  });

  it("uses the 50 m grade if the 25 m grades are within half a percentage point", () => {
    const sustained = terrain("sustained", [0, 0.8, 1.6, 2.4, 3.2, 4]);
    const brief = terrain("brief", [0, 0, 2.1, 2.1, 2.1, 2.1]);
    const result = selectGentlerRoute([sustained, brief]);
    expect(result?.id).toBe("brief");
    expect(result?.gradeWindow.shortGradePct).toBeCloseTo(8.4);
    expect(result?.gradeWindow.longGradePct).toBeCloseTo(4.2);
  });

  it("finds windows bounded by a sampled vertex at either end", () => {
    const ramp = {
      profile: [
        { distanceM: 0, elevationM: 0 },
        { distanceM: 16, elevationM: 0 },
        { distanceM: 36, elevationM: 3 },
        { distanceM: 60, elevationM: 3 },
      ],
    };
    const reversed = {
      profile: ramp.profile
        .map(({ distanceM, elevationM }) => ({
          distanceM: 60 - distanceM,
          elevationM,
        }))
        .reverse(),
    };
    expect(selectGentlerRoute([ramp])?.gradeWindow.shortGradePct).toBeCloseTo(
      12,
    );
    expect(
      selectGentlerRoute([reversed])?.gradeWindow.shortGradePct,
    ).toBeCloseTo(12);
  });

  it("uses common wider windows for coarse data and signals the adjustment", () => {
    const coarse = terrain("coarse", [0, 1, 0], 65);
    const fine = terrain("fine", [0, 2, 4, 6, 8, 10, 12], 20);
    expect(selectGentlerRoute([fine, coarse])?.gradeWindow).toMatchObject({
      shortWindowM: 65,
      longWindowM: 65,
      limitedResolution: true,
    });
  });

  it("uses the shortest available width for routes shorter than both windows", () => {
    expect(
      selectGentlerRoute([terrain("short", [0, 1])])?.gradeWindow,
    ).toMatchObject({
      shortWindowM: 10,
      longWindowM: 10,
      shortGradePct: 10,
    });
  });
});
