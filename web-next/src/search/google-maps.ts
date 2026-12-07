import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import type { Coordinate } from "../routing/segment-gradients";
import { SearchError, type RouteServices } from "./route-search";

let initialized = false;

export function mapsLibrary<
  Name extends "maps" | "geocoding" | "routes" | "elevation",
>(name: Name) {
  if (!initialized) {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!key) throw new SearchError("地図サービスの設定がありません。");
    setOptions({ key, v: "weekly", language: "ja", region: "JP" });
    initialized = true;
  }
  return importLibrary(name);
}

export function mapPoint([lat, lng]: Coordinate): google.maps.LatLngLiteral {
  return { lat, lng };
}

export const googleRouteServices: RouteServices = {
  async geocode(address) {
    const { Geocoder } = await mapsLibrary("geocoding");
    const geocoder = new Geocoder();
    const { results } = await geocoder.geocode({
      address,
      region: "jp",
      fulfillOnZeroResults: true,
    });
    const location = results[0]?.geometry.location;
    return location ? [location.lat(), location.lng()] : undefined;
  },

  async directions(origin, destination, bike) {
    const { DirectionsService, TravelMode } = await mapsLibrary("routes");
    const service = new DirectionsService();
    const routes = await new Promise<google.maps.DirectionsRoute[]>(
      (resolve, reject) => {
        service.route(
          {
            origin: mapPoint(origin),
            destination: mapPoint(destination),
            travelMode: bike ? TravelMode.BICYCLING : TravelMode.WALKING,
            provideRouteAlternatives: !bike,
          },
          (result, status) => {
            if (status === "ZERO_RESULTS") resolve([]);
            else if (status === "OK" && result) resolve(result.routes);
            else
              reject(new SearchError("経路サービスに接続できませんでした。"));
          },
        );
      },
    );
    return routes.map((route) => ({
      warnings: route.warnings ?? [],
      copyrights: route.copyrights ?? "",
      path: route.overview_path.map((point) => [point.lat(), point.lng()]),
      distanceM: route.legs.reduce(
        (total, leg) => total + (leg.distance?.value ?? NaN),
        0,
      ),
      durationS: route.legs.reduce(
        (total, leg) => total + (leg.duration?.value ?? NaN),
        0,
      ),
    }));
  },

  async elevations(points) {
    const { ElevationService } = await mapsLibrary("elevation");
    const { results } = await new ElevationService().getElevationForLocations({
      locations: points.map(mapPoint),
    });
    return results.map((result) => result.elevation);
  },
};
