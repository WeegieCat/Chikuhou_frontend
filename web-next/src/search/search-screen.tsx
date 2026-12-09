"use client";

import { useRef, useState, type FormEvent } from "react";
import { googleRouteServices } from "./google-maps";
import { RouteMap } from "./route-map";
import {
  searchRoute,
  SearchError,
  type SearchResult,
  type SearchStatus,
} from "./route-search";

import { translator, type Language } from "../app/locale";

export function SearchScreen({
  visible,
  language,
  status,
}: {
  visible: boolean;
  language: Language;
  status: SearchStatus;
}) {
  const t = translator(language);
  const [input, setInput] = useState({ origin: "", destination: "" });
  const [result, setResult] = useState<SearchResult>();
  const [validating, setValidating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setValidating(true);
    setFailure("");
    const conditions = {
      status,
      origin: input.origin.trim(),
      destination: input.destination.trim(),
    };
    if (!conditions.origin || !conditions.destination) return;

    setBusy(true);
    try {
      const nextResult = await searchRoute(conditions, googleRouteServices);
      setResult(nextResult);
      panel.current?.close();
    } catch (error) {
      setFailure(
        error instanceof SearchError
          ? error.message
          : "通信に失敗しました。時間をおいて再試行してください。",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="search-layout">
        <div className="search-map">
          <RouteMap
            home
            path={result?.path}
            language={language}
            visible={visible}
          />
          <button
            className="search-toggle"
            type="button"
            aria-expanded={panelOpen}
            aria-controls="search-pane"
            aria-haspopup="dialog"
            aria-label={t("検索を開く", "Open search", "검색 열기")}
            onClick={() => {
              panel.current?.showModal();
              setPanelOpen(true);
            }}
          >
            <span aria-hidden="true">↓</span>
          </button>
        </div>
        <dialog
          ref={panel}
          id="search-pane"
          className="search-pane"
          aria-labelledby="search-title"
          onClose={() => setPanelOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) panel.current?.close();
          }}
        >
          <div className="search-pane-content">
            <button
              type="button"
              className="search-close"
              aria-label={t("検索を閉じる", "Close search", "검색 닫기")}
              onClick={() => panel.current?.close()}
            >
              <span aria-hidden="true">×</span>
            </button>
            <h2 id="search-title">
              {t("複数ルート検索", "Find a route", "경로 검색")}
            </h2>
            {failure && (
              <div className="failure" role="alert">
                <div>
                  <strong>
                    {t(
                      "検索に失敗しました",
                      "Route search failed",
                      "경로 검색 실패",
                    )}
                  </strong>
                  <p>
                    {t(
                      failure,
                      searchFailure(failure, "en"),
                      searchFailure(failure, "ko"),
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFailure("")}
                  aria-label={t(
                    "通知を閉じる",
                    "Dismiss notification",
                    "알림 닫기",
                  )}
                >
                  ×
                </button>
              </div>
            )}
            <form onSubmit={submit} noValidate>
              <fieldset disabled={busy}>
                <LocationField
                  id="origin"
                  label={t("出発地", "Origin", "출발지")}
                  language={language}
                  value={input.origin}
                  invalid={validating && !input.origin.trim()}
                  onChange={(origin) => setInput({ ...input, origin })}
                />
                <LocationField
                  id="destination"
                  label={t("目的地", "Destination", "목적지")}
                  language={language}
                  value={input.destination}
                  invalid={validating && !input.destination.trim()}
                  onChange={(destination) =>
                    setInput({ ...input, destination })
                  }
                />
                <button className="search-action" type="submit">
                  {busy
                    ? t("検索中…", "Searching…", "검색 중…")
                    : t("ルート検索", "Route search", "경로 검색")}
                </button>
              </fieldset>
            </form>
          </div>
        </dialog>
        {result && (result.warnings.length > 0 || result.copyrights) && (
          <div className="map-route-notices">
            {result.warnings.map((warning, index) => (
              <p key={index}>{warning}</p>
            ))}
            {result.copyrights && <p>{result.copyrights}</p>}
          </div>
        )}
      </div>
    </>
  );
}

function LocationField({
  id,
  label,
  language,
  value,
  invalid,
  onChange,
}: {
  id: string;
  label: string;
  language: Language;
  value: string;
  invalid: boolean;
  onChange(value: string): void;
}) {
  return (
    <div className="field location-field">
      <label className="location-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        placeholder={label}
        required
        value={value}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="location-chevron" aria-hidden="true" />
      {invalid && (
        <p className="field-error" id={`${id}-error`}>
          {translator(language)(
            `${label}を入力してください。`,
            `Enter a ${label.toLowerCase()}.`,
            `${label}를 입력해 주세요.`,
          )}
        </p>
      )}
    </div>
  );
}

const failures: Record<string, readonly [string, string]> = {
  "通信がタイムアウトしました。もう一度お試しください。": [
    "The request timed out. Try again.",
    "요청 시간이 초과되었습니다. 다시 시도해 주세요.",
  ],
  "経路データを読み込めませんでした。": [
    "Could not read route data.",
    "경로 데이터를 읽지 못했습니다.",
  ],
  "経路が見つかりませんでした。": [
    "No route was found.",
    "경로를 찾지 못했습니다.",
  ],
  "5 km以内のルートが見つかりませんでした。": [
    "No route within 5 km was found.",
    "5 km 이내의 경로를 찾지 못했습니다.",
  ],
  "標高データを取得できませんでした。": [
    "Could not retrieve elevation data.",
    "고도 데이터를 가져오지 못했습니다.",
  ],
  "出発地が見つかりませんでした。": [
    "Origin was not found.",
    "출발지를 찾지 못했습니다.",
  ],
  "目的地が見つかりませんでした。": [
    "Destination was not found.",
    "목적지를 찾지 못했습니다.",
  ],
  "出発地の座標を読み込めませんでした。": [
    "Could not read origin coordinates.",
    "출발지 좌표를 읽지 못했습니다.",
  ],
  "目的地の座標を読み込めませんでした。": [
    "Could not read destination coordinates.",
    "목적지 좌표를 읽지 못했습니다.",
  ],
  "経路サービスに接続できませんでした。": [
    "Could not connect to the route service.",
    "경로 서비스에 연결하지 못했습니다.",
  ],
  "地図サービスの設定がありません。": [
    "The map service is not configured.",
    "지도 서비스가 설정되지 않았습니다.",
  ],
};

function searchFailure(message: string, language: "en" | "ko") {
  const translation = failures[message] ?? [
    "Connection failed. Please try again.",
    "연결에 실패했습니다. 다시 시도해 주세요.",
  ];
  return translation[language === "en" ? 0 : 1];
}
