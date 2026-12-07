export type WalkingStatus =
  "walker" | "wheelchair" | "senior" | "stroller" | "runner" | "traveler";

type RouteForScoring = {
  readonly gradientsPct: readonly number[];
  readonly distanceM: number;
};

export function scoreByStatus(
  status: WalkingStatus,
  route: RouteForScoring,
): number {
  const { gradientsPct, distanceM } = route;
  switch (status) {
    case "senior":
    case "stroller":
      return gradientsPct.reduce(
        (max, gradient) => Math.max(max, Math.abs(gradient)),
        0,
      );
    case "runner":
      return -gradientsPct.reduce(
        (sum, gradient) => sum + Math.max(gradient, 0),
        0,
      );
    case "traveler":
      return distanceM;
    case "walker":
    case "wheelchair":
      return gradientsPct.reduce(
        (sum, gradient) => sum + Math.max(gradient, 0) ** 2,
        0,
      );
  }
}

export function selectRecommendedRoute<Route extends RouteForScoring>(
  routes: readonly Route[],
  status: WalkingStatus,
): Route | undefined {
  let best: Route | undefined;
  let bestScore = Infinity;

  for (const route of routes) {
    const score = scoreByStatus(status, route);
    if (score < bestScore) {
      best = route;
      bestScore = score;
    }
  }

  return best;
}
