import { expect, it } from "vitest";
import baseline from "./fixtures/flutter-gradient-baseline.json";
import { segmentGradients } from "./segment-gradients";

it("matches the Flutter baseline for the uphill and downhill segments", () => {
  const gentle = baseline.routes.find((route) => route.id === "gentle");
  if (!gentle) throw new Error("Missing the gentle Flutter baseline route");

  const points = gentle.points.map(
    ([latitude, longitude]) => [latitude, longitude] as const,
  );
  const actual = segmentGradients(points, gentle.elevationsM);

  expect(actual).toHaveLength(gentle.gradientsPct.length);
  gentle.gradientsPct.forEach((expected, index) => {
    expect(actual[index]).toBeCloseTo(expected, 9);
  });
});
