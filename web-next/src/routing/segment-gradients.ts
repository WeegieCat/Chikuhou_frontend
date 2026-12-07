export type Coordinate = readonly [latitude: number, longitude: number];

const earthRadiusM = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceM(start: Coordinate, end: Coordinate): number {
  const [startLat, startLng] = start;
  const [endLat, endLng] = end;
  const latitudeDelta = toRadians(endLat - startLat);
  const longitudeDelta = toRadians(endLng - startLng);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(startLat)) *
      Math.cos(toRadians(endLat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  const haversine = Math.min(1, a);
  return (
    2 *
    earthRadiusM *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

export function segmentGradients(
  points: readonly Coordinate[],
  elevationsM: readonly number[],
): number[] {
  const gradients = [];
  const pointCount = Math.min(points.length, elevationsM.length);

  for (let index = 1; index < pointCount; index++) {
    const distance = distanceM(points[index - 1], points[index]);
    const elevationChange = elevationsM[index] - elevationsM[index - 1];
    gradients.push(distance === 0 ? 0 : (elevationChange / distance) * 100);
  }

  return gradients;
}
