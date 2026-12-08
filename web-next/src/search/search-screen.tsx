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

import {
  statusLabels,
  translator,
  type Language,
  type Translation,
} from "../app/locale";

const avoid: Translation = [
  "急な上り坂を避けることを優先",
  "Prioritizes avoiding steep uphill sections",
  "가파른 오르막을 피하는 경로 우선",
];
const sustained: Translation = [
  "短い急坂を優先し、同程度なら長く続く坂を比較",
  "Compares short steep sections first, then sustained slopes",
  "짧은 급경사 구간을 먼저 비교한 뒤 긴 경사 구간 비교",
];
const criteria: Record<SearchStatus, Translation> = {
  walker: avoid,
  wheelchair: avoid,
  senior: sustained,
  stroller: sustained,
  runner: [
    "上り勾配の合計が大きいルートを優先",
    "Prioritizes routes with more uphill grade",
    "오르막 경사 합계가 큰 경로 우선",
  ],
  traveler: [
    "移動距離が短いルートを優先",
    "Prioritizes shorter routes",
    "이동 거리가 짧은 경로 우선",
  ],
  bike: ["自転車向けの経路を表示", "Shows a cycling route", "자전거 경로 표시"],
};

export function SearchScreen({
  visible,
  language,
  status,
  changeStatus,
  settingsBusy,
}: {
  visible: boolean;
  language: Language;
  status: SearchStatus;
  changeStatus(status: SearchStatus): void;
  settingsBusy: boolean;
}) {
  const t = translator(language);
  const [input, setInput] = useState({ origin: "", destination: "" });
  const [result, setResult] = useState<SearchResult>();
  const [validating, setValidating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [details, setDetails] = useState(false);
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
      setDetails(false);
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
                <label className="field" htmlFor="status">
                  {t("ステータス", "Status", "이동 유형")}
                  <select
                    id="status"
                    value={status}
                    disabled={settingsBusy}
                    onChange={(event) =>
                      changeStatus(event.target.value as SearchStatus)
                    }
                  >
                    {Object.entries(statusLabels).map(([value, name]) => (
                      <option key={value} value={value}>
                        {t(...name)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="search-action" type="submit">
                  {busy
                    ? t("検索中…", "Searching…", "검색 중…")
                    : t("ルート検索", "Route search", "경로 검색")}
                </button>
              </fieldset>
            </form>

            {result && (
              <section
                className="result"
                aria-label={t("推奨ルート", "Recommended route", "추천 경로")}
              >
                <h2>{t("推奨ルート", "Recommended route", "추천 경로")}</h2>
                <p className="route-label">
                  {result.conditions.origin} → {result.conditions.destination}
                </p>
                <p className="result-criteria">
                  {t(...statusLabels[result.conditions.status])}
                  {t("で検索", " search", " 검색")} ·{" "}
                  {t(...criteria[result.conditions.status])}
                </p>
                <RouteMetrics result={result} language={language} />
                {result.gradeWindow && (
                  <p className="route-notes">
                    {t("勾配の評価幅は", "Grade windows: ", "경사 평가 구간: ")}
                    {result.gradeWindow.shortWindowM.toLocaleString(language, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    m {t("と", "and", "및")}
                    {result.gradeWindow.longWindowM.toLocaleString(language, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    m{t("。", ".", ".")}
                    {result.gradeWindow.limitedResolution &&
                      t(
                        "標高点の間隔や経路の長さに合わせて調整しています。",
                        " Adjusted to elevation spacing and route length.",
                        " 고도 지점 간격과 경로 길이에 맞게 조정했습니다.",
                      )}
                  </p>
                )}
                {result.warnings.length > 0 && (
                  <ul className="route-notes">
                    {result.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                )}
                {result.copyrights && (
                  <p className="route-notes">{result.copyrights}</p>
                )}
                <button
                  type="button"
                  className="details-action"
                  aria-expanded={details}
                  aria-controls="route-details"
                  onClick={() => setDetails(!details)}
                >
                  {details
                    ? t("詳細を閉じる", "Close details", "상세 닫기")
                    : t("詳細", "Details", "상세")}
                </button>
                <div id="route-details" hidden={!details}>
                  {details && (
                    <RouteGraph profile={result.profile} language={language} />
                  )}
                </div>
              </section>
            )}
          </div>
        </dialog>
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

function RouteMetrics({
  result,
  language,
}: {
  result: SearchResult;
  language: Language;
}) {
  const t = translator(language);
  const distance =
    result.distanceM < 1000
      ? `${Math.round(result.distanceM)} m`
      : `${(result.distanceM / 1000).toFixed(1)} km`;
  const duration = `${Math.ceil(result.durationS / 60)} ${t("分", "min", "분")}`;
  return (
    <dl className="metrics">
      <div>
        <dt>{t("距離", "Distance", "거리")}</dt>
        <dd>{distance}</dd>
      </div>
      <div>
        <dt>{t("所要時間", "Duration", "소요 시간")}</dt>
        <dd>{duration}</dd>
      </div>
    </dl>
  );
}

function RouteGraph({
  profile,
  language,
}: {
  profile: SearchResult["profile"];
  language: Language;
}) {
  const t = translator(language);
  const points = profile.slice(1).map((point, index) => {
    const previous = profile[index];
    return {
      distance: (point.distanceM + previous.distanceM) / 2,
      grade:
        (100 * (point.elevationM - previous.elevationM)) /
        (point.distanceM - previous.distanceM),
    };
  });
  const total = profile.at(-1)!.distanceM;
  const min = Math.min(0, ...points.map(({ grade }) => grade));
  const max = Math.max(0, min + 1, ...points.map(({ grade }) => grade));
  const y = (grade: number) => 118 - (96 * (grade - min)) / (max - min);
  const coordinates = points
    .map(
      ({ distance, grade }) => `${42 + (244 * distance) / total},${y(grade)}`,
    )
    .join(" ");
  return (
    <figure className="grade-graph">
      <figcaption>{t("勾配グラフ", "Grade profile", "경사 그래프")}</figcaption>
      <svg
        viewBox="0 0 308 150"
        role="img"
        aria-label={t(
          "ルートに沿った区間勾配（パーセント）",
          "Grade along the route (%)",
          "경로 구간 경사(%)",
        )}
      >
        <line x1="42" y1={y(0)} x2="286" y2={y(0)} stroke="#a8b9b0" />
        <polyline
          points={coordinates}
          fill="none"
          stroke="#08734b"
          strokeWidth="2.5"
        />
        {points.map(({ distance, grade }) => (
          <circle
            key={distance}
            cx={42 + (244 * distance) / total}
            cy={y(grade)}
            r="2.5"
            fill="#08734b"
          />
        ))}
        <text x="2" y="24">
          {max.toFixed(1)}%
        </text>
        <text x="2" y="119">
          {min.toFixed(1)}%
        </text>
        <text x="42" y="141">
          0 m
        </text>
        <text x="286" y="141" textAnchor="end">
          {Math.round(total).toLocaleString(language)} m
        </text>
      </svg>
    </figure>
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
