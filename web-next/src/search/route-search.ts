import { z } from "zod";
import {
  selectGentlerRoute,
  type ElevationPoint,
  type GradeWindowEvaluation,
} from "../routing/grade-window";
import { createElevationSamples } from "../routing/elevation-sampling";
import {
  selectRecommendedRoute,
  type WalkingStatus,
} from "../routing/route-scoring";
import type { Coordinate } from "../routing/segment-gradients";

export type SearchStatus = WalkingStatus | "bike";

export type SearchInput = {
  origin: string;
  destination: string;
  status: SearchStatus;
};

export type RouteServices = {
  geocode(address: string): Promise<unknown>;
  directions(
    origin: Coordinate,
    destination: Coordinate,
    bike: boolean,
  ): Promise<unknown>;
  elevations(points: readonly Coordinate[]): Promise<unknown>;
};

export class SearchError extends Error {}

const maximumRouteDistanceM = 5_000;
const requestTimeoutMs = 10_000;

async function withRequestTimeout<T>(pending: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new SearchError(
            "通信がタイムアウトしました。もう一度お試しください。",
          ),
        );
      }, requestTimeoutMs);
    });
    return await Promise.race([pending, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

const coordinate = z.tuple([
  z.number().min(-90).max(90),
  z.number().min(-180).max(180),
]);
const routesSchema = z.array(z.unknown());
const routeSchema = z.object({
  path: z.array(coordinate).min(2),
  distanceM: z.number().positive(),
  durationS: z.number().nonnegative(),
  warnings: z.array(z.string()),
  copyrights: z.string(),
});
const elevationsSchema = z.array(z.number()).min(2);

export type SearchResult = z.infer<typeof routeSchema> & {
  conditions: SearchInput;
  profile: (ElevationPoint & { point: Coordinate })[];
  gradeWindow?: GradeWindowEvaluation;
};

export async function searchRoute(
  input: SearchInput,
  services: RouteServices,
): Promise<SearchResult> {
  const [origin, destination] = await Promise.all([
    resolveLocation(services, input.origin, "出発地"),
    resolveLocation(services, input.destination, "目的地"),
  ]);
  const bike = input.status === "bike";
  const result = routesSchema.safeParse(
    await withRequestTimeout(services.directions(origin, destination, bike)),
  );
  if (!result.success)
    throw new SearchError("経路データを読み込めませんでした。");
  if (result.data.length === 0)
    throw new SearchError("経路が見つかりませんでした。");

  const validRoutes = result.data.flatMap((rawRoute) => {
    const validated = routeSchema.safeParse(rawRoute);
    return validated.success ? [validated.data] : [];
  });
  if (validRoutes.length === 0)
    throw new SearchError("経路データを読み込めませんでした。");
  const eligibleRoutes = validRoutes.filter(
    ({ distanceM }) => distanceM <= maximumRouteDistanceM,
  );
  if (eligibleRoutes.length === 0)
    throw new SearchError("5 km以内のルートが見つかりませんでした。");

  const useGradeWindows =
    input.status === "senior" || input.status === "stroller";
  const candidates = await Promise.allSettled(
    eligibleRoutes.map(async (route) => {
      const samples = createElevationSamples(route.path, {
        spacingM: useGradeWindows ? 25 : 50,
        maxPoints: useGradeWindows ? 201 : 100,
      });
      if (samples.length < 2) return undefined;

      const parsed = elevationsSchema.safeParse(
        await withRequestTimeout(
          services.elevations(samples.map(({ point }) => point)),
        ),
      );
      if (!parsed.success || parsed.data.length !== samples.length)
        return undefined;

      const profile = samples.map((sample, index) => ({
        point: sample.point,
        distanceM: sample.distanceAlongM,
        elevationM: parsed.data[index],
      }));
      const gradientsPct = profile.slice(1).map((point, index) => {
        const previous = profile[index];
        return (
          ((point.elevationM - previous.elevationM) /
            (point.distanceM - previous.distanceM)) *
          100
        );
      });
      return { ...route, conditions: input, profile, gradientsPct };
    }),
  );

  const usable = candidates.flatMap((item) =>
    item.status === "fulfilled" && item.value ? [item.value] : [],
  );
  const recommendation =
    input.status === "bike"
      ? usable[0]
      : useGradeWindows
        ? selectGentlerRoute(usable)
        : selectRecommendedRoute(usable, input.status);
  if (!recommendation)
    throw new SearchError("標高データを取得できませんでした。");
  return recommendation;
}

async function resolveLocation(
  services: RouteServices,
  address: string,
  label: string,
) {
  const raw = await withRequestTimeout(services.geocode(address));
  if (raw === undefined)
    throw new SearchError(`${label}が見つかりませんでした。`);
  const result = coordinate.safeParse(raw);
  if (!result.success)
    throw new SearchError(`${label}の座標を読み込めませんでした。`);
  return result.data;
}
