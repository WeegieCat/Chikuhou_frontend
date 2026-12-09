"use client";
import { useEffect, useRef, useState } from "react";
import { translator, type Language } from "../app/locale";
import type { Coordinate } from "../routing/segment-gradients";
import { mapPoint, mapsLibrary } from "./google-maps";

export function RouteMap({
  path,
  language = "ja",
  visible = true,
  home = false,
}: {
  language?: Language;
  visible?: boolean;
  home?: boolean;
  path: readonly Coordinate[] | undefined;
}) {
  const t = translator(language);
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
              zoom: home ? 13 : 14,
              zoomControl: true,
              fullscreenControl: home,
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
  }, [home]);

  useEffect(() => {
    if (!map || !path || !visible) return;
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
  }, [map, path, visible]);

  return (
    <div className="map-panel">
      <div
        ref={host}
        className="map-host"
        role="region"
        aria-label={t("ルート地図", "Route map", "경로 지도")}
      />
      {error && (
        <p className="map-error">
          {t(
            "地図を読み込めませんでした。",
            "Could not load the map.",
            "지도를 불러오지 못했습니다.",
          )}
        </p>
      )}
    </div>
  );
}
