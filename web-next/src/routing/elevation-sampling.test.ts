import { expect, it } from "vitest";
import { createElevationSamples } from "./elevation-sampling";

it("keeps both endpoints on a route shorter than the target interval", () => {
  const samples = createElevationSamples(
    [
      [0, 0],
      [0, 0.0001],
    ],
    { maxPoints: 100 },
  );
  expect(samples.map(({ point }) => point)).toEqual([
    [0, 0],
    [0, 0.0001],
  ]);
});

it("adds more samples as distance grows and caps the count", () => {
  const short = createElevationSamples(
    [
      [0, 0],
      [0, 0.001],
    ],
    { maxPoints: 100 },
  );
  const long = createElevationSamples(
    [
      [0, 0],
      [0, 0.004],
    ],
    { maxPoints: 100 },
  );
  const capped = createElevationSamples(
    [
      [0, 0],
      [0, 0.004],
    ],
    { maxPoints: 3 },
  );
  expect(short).toHaveLength(4);
  expect(long).toHaveLength(10);
  expect(capped).toHaveLength(3);
  expect(capped[1].distanceAlongM).toBeCloseTo(capped[2].distanceAlongM / 2);
  expect(capped[2].point).toEqual([0, 0.004]);
});

it("interpolates along a bent route with repeated vertices", () => {
  const samples = createElevationSamples(
    [
      [0, 0],
      [0, 0],
      [0, 0.001],
      [0.001, 0.001],
    ],
    { maxPoints: 5 },
  );
  const points = samples.map(({ point }) => point);
  expect(points[1][0]).toBeCloseTo(0, 9);
  expect(points[2][1]).toBeCloseTo(0.001, 9);
  expect(points.at(-1)).toEqual([0.001, 0.001]);
});

it("collapses a zero-length path to one sample", () => {
  expect(
    createElevationSamples(
      [
        [0, 0],
        [0, 0],
      ],
      { maxPoints: 2 },
    ),
  ).toEqual([{ point: [0, 0], distanceAlongM: 0 }]);
});

it("interpolates across the date line along the shorter longitude arc", () => {
  const samples = createElevationSamples(
    [
      [0, 179.99],
      [0, -179.99],
    ],
    { maxPoints: 3 },
  );
  expect(Math.abs(samples[1].point[1])).toBeCloseTo(180, 6);
});
