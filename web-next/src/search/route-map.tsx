"use client";
import { useEffect, useRef, useState } from "react";
import type { Coordinate } from "../routing/segment-gradients";
import { mapPoint, mapsLibrary } from "./google-maps";

export function RouteMap({
  path,
}: {
  path: readonly Coordinate[] | undefined;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { Map } = await mapsLibrary("maps");
        if (active && host.current) {
          setMap(
            new Map(host.current, {
              center: { lat: 33.5902, lng: 130.4017 },
              zoom: 14,
              streetViewControl: false,
              mapTypeControl: false,
            }),
          );
        }
      } catch {
        if (active) setError(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!map || !path) return;
    let active = true;
    let line: google.maps.Polyline | undefined;
    void mapsLibrary("maps")
      .then(({ Polyline }) => {
        if (!active) return;
        const points = path.map(mapPoint);
        line = new Polyline({
          map,
          path: points,
          strokeColor: "#08734b",
          strokeWeight: 7,
        });
        const bounds = new google.maps.LatLngBounds();
        points.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds, 48);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      line?.setMap(null);
    };
  }, [map, path]);

  return (
    <div className="map-panel">
      <div
        ref={host}
        className="map-host"
        role="region"
        aria-label="ルート地図"
      />
      {error && <p className="map-error">地図を読み込めませんでした。</p>}
    </div>
  );
}
