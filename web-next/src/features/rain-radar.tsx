"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { translator, type Language } from "../app/locale";
import { mapsLibrary } from "../search/google-maps";

const source = "https://www.jma.go.jp/bosai/jmatile/data/nowc";
const timestamp = z.string().regex(/^\d{14}$/);
const framesSchema = z
  .array(z.object({ basetime: timestamp, validtime: timestamp }))
  .min(1);

function frameTime(value: string) {
  const utc = Date.UTC(
    Number(value.slice(0, 4)),
    Number(value.slice(4, 6)) - 1,
    Number(value.slice(6, 8)),
    Number(value.slice(8, 10)),
    Number(value.slice(10, 12)),
  );
  return new Date(utc);
}

export function RainRadar({ language }: { language: Language }) {
  const t = translator(language);
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map>();
  const [frames, setFrames] = useState<z.infer<typeof framesSchema>>([]);
  const [index, setIndex] = useState(0);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMap() {
      try {
        const { Map } = await mapsLibrary("maps");
        if (active && host.current) {
          setMap(
            new Map(host.current, {
              center: { lat: 33.6466, lng: 130.6914 },
              zoom: 9,
              minZoom: 4,
              maxZoom: 10,
              mapTypeControl: false,
              streetViewControl: false,
            }),
          );
        }
      } catch {
        if (active) setMapFailed(true);
      }
    }
    void loadMap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const deadline = setTimeout(() => {
      setFailed(true);
      controller.abort();
    }, 10_000);
    async function loadFrames() {
      try {
        const response = await fetch(source + "/targetTimes_N1.json", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("JMA request failed");
        const frames = framesSchema
          .parse(await response.json())
          .sort((a, b) => a.validtime.localeCompare(b.validtime));
        if (controller.signal.aborted) return;
        setFrames(frames);
        setIndex(frames.length - 1);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        clearTimeout(deadline);
      }
    }
    void loadFrames();
    return () => {
      clearTimeout(deadline);
      controller.abort();
    };
  }, [retry]);

  const frame = frames[index];
  useEffect(() => {
    if (!map || !frame) return;
    const overlay = map.overlayMapTypes;
    let active = true;
    let tiles: google.maps.ImageMapType | undefined;
    async function render() {
      try {
        const { ImageMapType } = await mapsLibrary("maps");
        if (!active || !ImageMapType) return;
        tiles = new ImageMapType({
          tileSize: new google.maps.Size(256, 256),
          opacity: 0.7,
          getTileUrl(point, zoom) {
            const size = 2 ** zoom;
            if (point.y < 0 || point.y >= size) return null;
            const x = ((point.x % size) + size) % size;
            return [
              source,
              frame.basetime,
              "none",
              frame.validtime,
              "surf/hrpns",
              zoom,
              x,
              point.y + ".png",
            ].join("/");
          },
        });
        overlay.push(tiles);
      } catch {
        if (active) setMapFailed(true);
      }
    }
    void render();
    return () => {
      active = false;
      if (!tiles) return;
      const position = overlay.getArray().indexOf(tiles);
      if (position >= 0) overlay.removeAt(position);
    };
  }, [map, frame]);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % frames.length),
      650,
    );
    return () => clearInterval(timer);
  }, [playing, frames.length]);

  return (
    <section>
      <div className="map-panel">
        <div
          ref={host}
          className="map-host"
          role="region"
          aria-label={t(
            "雨雲レーダー地図",
            "Rain radar map",
            "강수 레이더 지도",
          )}
        />
        {mapFailed && (
          <p className="map-error" role="alert">
            {t(
              "地図を読み込めませんでした。",
              "Could not load the map.",
              "지도를 불러오지 못했습니다.",
            )}
          </p>
        )}
      </div>
      {failed ? (
        <div className="tool-controls">
          <p role="alert">
            {t(
              "雨雲データを取得できませんでした。",
              "Could not retrieve radar data.",
              "레이더 데이터를 가져오지 못했습니다.",
            )}
          </p>
          <button
            className="secondary-action"
            type="button"
            onClick={() => {
              setFailed(false);
              setRetry(retry + 1);
            }}
          >
            {t("再試行", "Retry", "다시 시도")}
          </button>
        </div>
      ) : frame ? (
        <div className="tool-controls">
          <button
            className="secondary-action"
            type="button"
            onClick={() => setPlaying(!playing)}
          >
            {playing
              ? t("停止", "Pause", "일시정지")
              : t("再生", "Play", "재생")}
          </button>
          <label>
            {t("観測時刻", "Observation time", "관측 시각")}{" "}
            {frameTime(frame.validtime).toLocaleString(language, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Tokyo",
            })}{" "}
            JST
            <input
              type="range"
              min={0}
              max={frames.length - 1}
              value={index}
              onChange={(event) => {
                setPlaying(false);
                setIndex(Number(event.target.value));
              }}
            />
          </label>
        </div>
      ) : (
        <p role="status">{t("読み込み中…", "Loading…", "불러오는 중…")}</p>
      )}
      <p>
        {t("出典", "Source", "출처")}{" "}
        <a href="https://www.jma.go.jp/bosai/nowc/">
          {t("気象庁", "Japan Meteorological Agency", "일본 기상청")}
        </a>
      </p>
    </section>
  );
}
