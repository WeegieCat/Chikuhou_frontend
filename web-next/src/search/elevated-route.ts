import { distanceM, type Coordinate } from "../routing/segment-gradients";
import { mapPoint } from "./google-maps";
import type { SearchResult } from "./route-search";

type Profile = SearchResult["profile"];

export function drawElevatedRoute(
  overlay: google.maps.WebGLOverlayView,
  canvas: HTMLCanvasElement,
  path: readonly Coordinate[],
  profile: Profile,
) {
  const context = canvas.getContext("2d");
  if (!context) return false;

  const baseElevation = Math.min(
    ...profile.map(({ elevationM }) => elevationM),
  );
  const elevationRange =
    Math.max(...profile.map(({ elevationM }) => elevationM)) - baseElevation;
  const routeLength = profile[profile.length - 1].distanceM;
  const heightScale = Math.min(
    8,
    Math.max(3, (routeLength * 0.08) / Math.max(1, elevationRange)),
  );
  // Include the original bends and the measured elevation samples.
  const points = [...profile];
  let distance = 0;
  let sample = 1;
  for (let index = 1; index < path.length - 1; index++) {
    distance += distanceM(path[index - 1], path[index]);
    while (profile[sample].distanceM < distance) sample++;
    const start = profile[sample - 1];
    const end = profile[sample];
    const fraction =
      (distance - start.distanceM) / (end.distanceM - start.distanceM);
    points.push({
      point: path[index],
      distanceM: distance,
      elevationM:
        start.elevationM + fraction * (end.elevationM - start.elevationM),
    });
  }
  points.sort((a, b) => a.distanceM - b.distanceM);
  const vertices = points.map(({ point, elevationM }) => ({
    ...mapPoint(point),
    altitude: (elevationM - baseElevation) * heightScale,
  }));

  overlay.onDraw = ({ transformer }) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);

    function project(vertex: google.maps.LatLngAltitudeLiteral) {
      const matrix = transformer.fromLatLngAltitude(vertex);
      const w = matrix[15];
      // Break the path at points behind the camera.
      if (w <= 0) return undefined;
      return [
        ((matrix[12] / w + 1) * width) / 2,
        ((1 - matrix[13] / w) * height) / 2,
      ] as const;
    }

    const raised = vertices.map(project);
    const base = vertices.map((vertex) => project({ ...vertex, altitude: 0 }));
    context.fillStyle = "#136b4d55";
    for (let index = 1; index < vertices.length; index++) {
      const a = raised[index - 1];
      const b = raised[index];
      const c = base[index];
      const d = base[index - 1];
      if (!a || !b || !c || !d) continue;
      context.beginPath();
      context.moveTo(...a);
      context.lineTo(...b);
      context.lineTo(...c);
      context.lineTo(...d);
      context.closePath();
      context.fill();
    }

    context.beginPath();
    let connected = false;
    for (const point of raised) {
      if (point) {
        if (connected) context.lineTo(...point);
        else context.moveTo(...point);
      }
      connected = Boolean(point);
    }
    context.lineJoin = "round";
    context.lineCap = "round";
    context.lineWidth = 8;
    context.strokeStyle = "white";
    context.stroke();
    context.lineWidth = 5;
    for (let index = 1; index < vertices.length; index++) {
      const start = raised[index - 1];
      const end = raised[index];
      if (!start || !end) continue;
      const height =
        (vertices[index - 1].altitude + vertices[index].altitude) / 2;
      const relativeHeight = height / Math.max(1, elevationRange * heightScale);
      context.strokeStyle = `hsl(${155 - relativeHeight * 125} 78% 35%)`;
      context.beginPath();
      context.moveTo(...start);
      context.lineTo(...end);
      context.stroke();
    }
  };
  overlay.onRemove = () => context.clearRect(0, 0, canvas.width, canvas.height);
  return true;
}
