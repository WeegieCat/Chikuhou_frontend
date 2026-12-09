import { expect, it } from "vitest";
import baseline from "./fixtures/flutter-gradient-baseline.json";
import {
  scoreByStatus,
  selectRecommendedRoute,
  type WalkingStatus,
} from "./route-scoring";
import { distanceM, segmentGradients } from "./segment-gradients";

const statuses = Object.keys(baseline.winners) as WalkingStatus[];

const routes = baseline.routes.map(({ id, points, elevationsM }) => {
  const coordinates = points.map(
    ([latitude, longitude]) => [latitude, longitude] as const,
  );
  const totalM = coordinates
    .slice(1)
    .reduce(
      (total, point, index) => total + distanceM(coordinates[index], point),
      0,
    );
  return {
    id,
    distanceM: totalM,
    gradientsPct: segmentGradients(coordinates, elevationsM),
  };
});

it.each(baseline.routes)(
  "matches the Flutter distance and grades for $id",
  (expected) => {
    const actual = routes.find((route) => route.id === expected.id);
    expect(actual).toBeDefined();
    if (!actual) throw new Error(`Missing candidate ${expected.id}`);

    expect(actual.distanceM).toBeCloseTo(expected.distanceM, 9);
    expect(actual.gradientsPct).toHaveLength(expected.gradientsPct.length);
    expected.gradientsPct.forEach((grade, index) => {
      expect(actual.gradientsPct[index]).toBeCloseTo(grade, 9);
    });
  },
);

it.each(statuses)("matches the Flutter scores and winner for %s", (status) => {
  routes.forEach((route, index) => {
    expect(scoreByStatus(status, route)).toBeCloseTo(
      baseline.routes[index].scores[status],
      9,
    );
  });
  expect(selectRecommendedRoute(routes, status)?.id).toBe(
    baseline.winners[status],
  );
});

it("keeps the first candidate if scores tie and returns no route for empty input", () => {
  expect(selectRecommendedRoute([routes[2], routes[1]], "traveler")).toBe(
    routes[2],
  );
  expect(selectRecommendedRoute([], "traveler")).toBeUndefined();
});
