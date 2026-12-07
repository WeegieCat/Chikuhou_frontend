export type ElevationPoint = {
  distanceM: number;
  elevationM: number;
};

export type GradeWindowEvaluation = {
  shortWindowM: number;
  longWindowM: number;
  limitedResolution: boolean;
  shortGradePct: number;
  longGradePct: number;
};

const targetShortWindowM = 25;
const targetLongWindowM = 50;

// Provisional tolerance for treating two estimates of the short climb as comparable.
const comparableGradeDifferencePct = 0.5;

type RouteWithElevation = { profile: readonly ElevationPoint[] };

export function selectGentlerRoute<Route extends RouteWithElevation>(
  routes: readonly Route[],
): (Route & { gradeWindow: GradeWindowEvaluation }) | undefined {
  if (routes.length === 0) return undefined;

  const shortestM = Math.min(
    ...routes.map(({ profile }) => profile[profile.length - 1].distanceM),
  );
  const coarsestSpacingM = routes.reduce(
    (largest, { profile }) =>
      profile
        .slice(1)
        .reduce(
          (max, point, index) =>
            Math.max(max, point.distanceM - profile[index].distanceM),
          largest,
        ),
    0,
  );
  // Suppress floating-point noise at exact multiples of the target spacing.
  const minimumWindowM = Math.ceil(coarsestSpacingM - 1e-8);
  const shortWindowM = Math.min(
    shortestM,
    Math.max(targetShortWindowM, minimumWindowM),
  );
  const longWindowM = Math.min(
    shortestM,
    Math.max(targetLongWindowM, minimumWindowM),
  );
  const limitedResolution =
    minimumWindowM > targetShortWindowM || shortestM < targetLongWindowM;
  const scored = routes.map((route) => ({
    ...route,
    gradeWindow: {
      shortWindowM,
      longWindowM,
      limitedResolution,
      shortGradePct: maximumAbsoluteGrade(route.profile, shortWindowM),
      longGradePct: maximumAbsoluteGrade(route.profile, longWindowM),
    },
  }));

  const bestShort = Math.min(
    ...scored.map(({ gradeWindow }) => gradeWindow.shortGradePct),
  );
  return scored
    .filter(
      ({ gradeWindow }) =>
        gradeWindow.shortGradePct <= bestShort + comparableGradeDifferencePct,
    )
    .sort(
      (a, b) =>
        a.gradeWindow.longGradePct - b.gradeWindow.longGradePct ||
        a.gradeWindow.shortGradePct - b.gradeWindow.shortGradePct,
    )[0];
}

function maximumAbsoluteGrade(
  profile: readonly ElevationPoint[],
  widthM: number,
): number {
  const lastStart = profile[profile.length - 1].distanceM - widthM;
  // With a piecewise-linear profile, a window reaches an extremum at a
  // profile vertex, or when its other end reaches one.
  const starts = [
    0,
    lastStart,
    ...profile.flatMap(({ distanceM }) => [distanceM, distanceM - widthM]),
  ];
  return starts.reduce((maxGrade, start) => {
    if (start < 0 || start > lastStart) return maxGrade;
    const riseM =
      elevationAt(profile, start + widthM) - elevationAt(profile, start);
    return Math.max(maxGrade, (Math.abs(riseM) / widthM) * 100);
  }, 0);
}

function elevationAt(
  profile: readonly ElevationPoint[],
  distanceM: number,
): number {
  let left = 0;
  let right = profile.length - 1;
  while (right - left > 1) {
    const middle = Math.floor((left + right) / 2);
    if (profile[middle].distanceM <= distanceM) left = middle;
    else right = middle;
  }
  const start = profile[left];
  const finish = profile[right];
  const fraction =
    (distanceM - start.distanceM) / (finish.distanceM - start.distanceM);
  return start.elevationM + fraction * (finish.elevationM - start.elevationM);
}
