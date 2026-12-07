import { distanceM, type Coordinate } from "./segment-gradients";

type ElevationSample = {
  readonly point: Coordinate;
  readonly distanceAlongM: number;
};

export function createElevationSamples(
  path: readonly Coordinate[],
  { maxPoints, spacingM = 50 }: { maxPoints: number; spacingM?: number },
): ElevationSample[] {
  if (!Number.isSafeInteger(maxPoints) || maxPoints < 2) {
    throw new RangeError("maxPoints must be an integer of at least 2");
  }
  if (!Number.isFinite(spacingM) || spacingM <= 0) {
    throw new RangeError("spacingM must be positive and finite");
  }
  if (path.length === 0) return [];

  const cumulativeM = [0];
  for (let index = 1; index < path.length; index++) {
    cumulativeM.push(
      cumulativeM[index - 1] + distanceM(path[index - 1], path[index]),
    );
  }
  const totalM = cumulativeM[cumulativeM.length - 1];
  const samples: ElevationSample[] = [{ point: path[0], distanceAlongM: 0 }];
  if (totalM === 0) return samples;

  const intervals = Math.min(
    maxPoints - 1,
    Math.max(1, Math.ceil(totalM / spacingM)),
  );
  let endIndex = 1;
  for (let index = 1; index < intervals; index++) {
    const targetM = (totalM * index) / intervals;
    while (cumulativeM[endIndex] < targetM) endIndex++;

    const startM = cumulativeM[endIndex - 1];
    const fraction = (targetM - startM) / (cumulativeM[endIndex] - startM);
    const [startLat, startLng] = path[endIndex - 1];
    const [endLat, endLng] = path[endIndex];
    const longitudeDelta = normalizeLongitude(endLng - startLng);
    samples.push({
      point: [
        startLat + (endLat - startLat) * fraction,
        normalizeLongitude(startLng + longitudeDelta * fraction),
      ],
      distanceAlongM: targetM,
    });
  }
  samples.push({ point: path[path.length - 1], distanceAlongM: totalM });
  return samples;
}

function normalizeLongitude(longitude: number): number {
  return ((((longitude + 180) % 360) + 360) % 360) - 180;
}
