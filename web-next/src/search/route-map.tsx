"use client";
import { useEffect, useRef, useState } from "react";
import { translator, type Language } from "../app/locale";
import type { Coordinate } from "../routing/segment-gradients";
import { mapPoint, mapsLibrary } from "./google-maps";
import { drawElevatedRoute } from "./elevated-route";
import type { SearchResult } from "./route-search";

export function RouteMap({
  path,
  profile,
  language = "ja",
  visible = true,
  home = false,
}: {
  language?: Language;
  visible?: boolean;
  home?: boolean;
  path: readonly Coordinate[] | undefined;
  profile?: SearchResult["profile"];
}) {
  const t = translator(language);
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map>();
  const [error, setError] = useState(false);
  const [tiltedPath, setTiltedPath] = useState<readonly Coordinate[]>();
  const [elevationError, setElevationError] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<google.maps.Polyline>(undefined);
  const tilted = Boolean(path && path === tiltedPath);

  function toggleElevation() {
    if (!path || !profile || !map) return;
    if (tilted) {
      setTiltedPath(undefined);
    } else if (map.getRenderingType() === "VECTOR") {
      setElevationError(false);
      setTiltedPath(path);
    } else {
      setElevationError(true);
    }
  }

  const toggle = useRef(toggleElevation);
  useEffect(() => {
    toggle.current = toggleElevation;
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { Map } = await mapsLibrary("maps");
        if (active && host.current) {
          setMap(
            new Map(host.current, {
              ...(home && {
                mapId:
                  process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || Map.DEMO_MAP_ID,
                renderingType: "VECTOR",
              }),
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
    let click: google.maps.MapsEventListener | undefined;
    void mapsLibrary("maps")
      .then(({ Polyline }) => {
        if (!active) return;
        const points = path.map(mapPoint);
        line = new Polyline({
          map,
          path: points,
          strokeColor: "#08734b",
          strokeWeight: 8,
          clickable: Boolean(profile),
        });
        lineRef.current = line;
        if (profile) click = line.addListener("click", () => toggle.current());
        const bounds = new google.maps.LatLngBounds();
        points.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds, 48);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      click?.remove();
      line?.setMap(null);
      lineRef.current = undefined;
    };
  }, [map, path, profile, visible]);

  useEffect(() => {
    if (!tilted || !map || !path || !profile || !visible) return;
    const surface = canvas.current;
    if (!surface) return;
    let active = true;
    let overlay: google.maps.WebGLOverlayView | undefined;
    const reset = () => {
      if (active) {
        setTiltedPath(undefined);
        setElevationError(true);
      }
    };
    void mapsLibrary("maps")
      .then(({ WebGLOverlayView }) => {
        if (!active) return;
        overlay = new WebGLOverlayView();
        if (!drawElevatedRoute(overlay, surface, path, profile)) {
          reset();
          return;
        }
        overlay.onContextLost = reset;
        overlay.setMap(map);
        map.moveCamera({ tilt: 55, heading: 30 });
        lineRef.current?.setOptions({ strokeOpacity: 0.22 });
      })
      .catch(reset);
    return () => {
      active = false;
      overlay?.setMap(null);
      map.moveCamera({ tilt: 0, heading: 0 });
      lineRef.current?.setOptions({ strokeOpacity: 1 });
    };
  }, [map, path, profile, tilted, visible]);

  return (
    <div className="map-panel">
      <div
        ref={host}
        className="map-host"
        role="region"
        aria-label={t("ルート地図", "Route map", "경로 지도")}
      />
      {tilted && (
        <canvas
          ref={canvas}
          className="route-elevation-canvas"
          aria-hidden="true"
        />
      )}
      {profile && map && (
        <button
          type="button"
          className="route-elevation-toggle"
          aria-pressed={tilted}
          onClick={toggleElevation}
        >
          {t("ルートの高低差", "Route elevation", "경로 고도차")}
        </button>
      )}
      {elevationError && (
        <p className="route-elevation-error" role="status">
          {t(
            "この端末では立体表示を利用できません。",
            "3D view is unavailable on this device.",
            "이 기기에서는 입체 보기를 사용할 수 없습니다.",
          )}
        </p>
      )}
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
