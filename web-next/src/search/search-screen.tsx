"use client";

import { useState, type FormEvent } from "react";
import { googleRouteServices } from "./google-maps";
import { RouteMap } from "./route-map";
import {
  searchRoute,
  SearchError,
  type SearchInput,
  type SearchResult,
  type SearchStatus,
} from "./route-search";

const statuses: Record<SearchStatus, string> = {
  walker: "ウォーカー",
  runner: "ランナー",
  senior: "シニア",
  bike: "自転車",
  wheelchair: "車イス",
  stroller: "ベビーカー",
  traveler: "トラベラー",
};

const criteria: Record<SearchStatus, string> = {
  walker: "急な上り坂を避けることを優先",
  wheelchair: "急な上り坂を避けることを優先",
  senior: "短い急坂を優先し、同程度なら長く続く坂を比較",
  stroller: "短い急坂を優先し、同程度なら長く続く坂を比較",
  runner: "上り勾配の合計が大きいルートを優先",
  traveler: "移動距離が短いルートを優先",
  bike: "自転車向けの経路を表示",
};

const initialInput: SearchInput = {
  origin: "",
  destination: "",
  status: "walker",
};

export function SearchScreen() {
  const [input, setInput] = useState(initialInput);
  const [result, setResult] = useState<SearchResult>();
  const [validating, setValidating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [details, setDetails] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setValidating(true);
    setFailure("");
    const conditions = {
      ...input,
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
    <main className="search-shell">
      <header className="brand">
        <h1>
          Arukeru<span>アルケール</span>
        </h1>
      </header>
      {failure && (
        <div className="failure" role="alert">
          <div>
            <strong>検索に失敗しました</strong>
            <p>{failure}</p>
          </div>
          <button
            type="button"
            onClick={() => setFailure("")}
            aria-label="通知を閉じる"
          >
            ×
          </button>
        </div>
      )}
      <div className="search-layout">
        <RouteMap path={result?.path} />
        <section className="search-pane" aria-label="ルート検索と結果">
          <form onSubmit={submit} noValidate>
            <fieldset disabled={busy}>
              <legend>ルート検索</legend>
              <LocationField
                id="origin"
                label="出発地"
                value={input.origin}
                invalid={validating && !input.origin.trim()}
                onChange={(origin) => setInput({ ...input, origin })}
              />
              <LocationField
                id="destination"
                label="目的地"
                value={input.destination}
                invalid={validating && !input.destination.trim()}
                onChange={(destination) => setInput({ ...input, destination })}
              />
              <label className="field" htmlFor="status">
                ステータス
                <select
                  id="status"
                  value={input.status}
                  onChange={(event) =>
                    setInput({
                      ...input,
                      status: event.target.value as SearchStatus,
                    })
                  }
                >
                  {Object.entries(statuses).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="search-action" type="submit">
                {busy ? "検索中…" : "ルート検索"}
              </button>
            </fieldset>
          </form>

          {result && (
            <section className="result" aria-label="推奨ルート">
              <h2>推奨ルート</h2>
              <p className="route-label">
                {result.conditions.origin} → {result.conditions.destination}
              </p>
              <p className="result-criteria">
                {statuses[result.conditions.status]}で検索 ·{" "}
                {criteria[result.conditions.status]}
              </p>
              <RouteMetrics result={result} />
              {result.gradeWindow && (
                <p className="route-notes">
                  勾配の評価幅は
                  {result.gradeWindow.shortWindowM.toLocaleString("ja-JP", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  m と
                  {result.gradeWindow.longWindowM.toLocaleString("ja-JP", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  m。
                  {result.gradeWindow.limitedResolution &&
                    "標高点の間隔や経路の長さに合わせて調整しています。"}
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
                {details ? "詳細を閉じる" : "詳細"}
              </button>
              <div id="route-details" hidden={!details}>
                {details && <RouteGraph profile={result.profile} />}
              </div>
            </section>
          )}
        </section>
      </div>
    </main>
  );
}

function LocationField({
  id,
  label,
  value,
  invalid,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  invalid: boolean;
  onChange(value: string): void;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        required
        value={value}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && (
        <p className="field-error" id={`${id}-error`}>
          {label}を入力してください。
        </p>
      )}
    </div>
  );
}

function RouteMetrics({ result }: { result: SearchResult }) {
  const distance =
    result.distanceM < 1000
      ? `${Math.round(result.distanceM)} m`
      : `${(result.distanceM / 1000).toFixed(1)} km`;
  const duration = `${Math.ceil(result.durationS / 60)} 分`;
  return (
    <dl className="metrics">
      <div>
        <dt>距離</dt>
        <dd>{distance}</dd>
      </div>
      <div>
        <dt>所要時間</dt>
        <dd>{duration}</dd>
      </div>
    </dl>
  );
}

function RouteGraph({ profile }: { profile: SearchResult["profile"] }) {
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
      <figcaption>勾配グラフ</figcaption>
      <svg
        viewBox="0 0 308 150"
        role="img"
        aria-label="ルートに沿った区間勾配（パーセント）"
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
          {Math.round(total).toLocaleString("ja-JP")} m
        </text>
      </svg>
    </figure>
  );
}
