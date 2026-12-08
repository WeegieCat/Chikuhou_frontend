"use client";

import { useEffect, useRef, useState } from "react";
import { translator, type Language, type Translation } from "../app/locale";
import type { Coordinate } from "../routing/segment-gradients";
import { RouteMap } from "../search/route-map";
import { RainRadar } from "./rain-radar";
import courseData from "./marathon-courses.json";

const titles = {
  radar: ["雨雲レーダー", "Rain radar", "강수 레이더"],
  marathon: ["マラソンコース", "Marathon courses", "마라톤 코스"],
  calories: ["消費カロリー", "Calorie calculator", "칼로리 계산기"],
} satisfies Record<string, Translation>;

const descriptions = {
  radar: [
    "雨雲の動きを地図で見る",
    "Track rain clouds on the map",
    "지도에서 강수 구름의 움직임을 확인하세요",
  ],
  marathon: [
    "コースの地図・距離・高低差を見る",
    "See course maps, distances, and elevation",
    "코스 지도, 거리와 고도를 확인하세요",
  ],
  calories: [
    "運動の種類・時間・体重から計算する",
    "Estimate calories by activity, time, and weight",
    "운동 종류, 시간, 체중으로 소비량을 계산하세요",
  ],
} satisfies Record<keyof typeof titles, Translation>;

const icons = {
  radar:
    "M6 15h12a3.5 3.5 0 0 0 0-7h-1a5.5 5.5 0 0 0-10.5 1.5H6a2.75 2.75 0 0 0 0 5.5zM8 18l-1 2m5-2-1 2m5-2-1 2",
  marathon:
    "M4 19c4 0 4-5 8-5h3a3 3 0 0 0 0-6h-2m-6 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 9a2 2 0 1 0 4 0 2 2 0 0 0-4 0z",
  calories:
    "M6 4h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 8h8m-7 4h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01",
} satisfies Record<keyof typeof titles, string>;

export function Features({ language }: { language: Language }) {
  const [tool, setTool] = useState<keyof typeof titles>();
  const lastTool = useRef<keyof typeof titles | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const t = translator(language);

  useEffect(() => {
    if (tool) {
      heading.current?.focus();
    } else if (lastTool.current) {
      document.getElementById(`feature-${lastTool.current}`)?.focus();
      lastTool.current = undefined;
    }
  }, [tool]);

  if (tool) {
    return (
      <section
        className="tool-pane feature-detail"
        aria-labelledby="feature-title"
      >
        <div className="feature-heading">
          <button
            className="feature-back"
            type="button"
            aria-label={t(
              "サブ機能一覧へ戻る",
              "Back to tools",
              "도구 목록으로 돌아가기",
            )}
            onClick={() => setTool(undefined)}
          >
            <span aria-hidden="true">←</span>
          </button>
          <h2 id="feature-title" ref={heading} tabIndex={-1}>
            {t(...titles[tool])}
          </h2>
        </div>
        {tool === "radar" && <RainRadar language={language} />}
        {tool === "marathon" && <Marathon language={language} />}
        {tool === "calories" && <Calories language={language} />}
      </section>
    );
  }

  return (
    <section
      className="feature-directory"
      aria-labelledby="feature-directory-title"
    >
      <h2 id="feature-directory-title">{t("サブ機能", "Tools", "도구")}</h2>
      <ul className="feature-list">
        {(Object.keys(titles) as (keyof typeof titles)[]).map((key) => (
          <li key={key}>
            <button
              id={`feature-${key}`}
              type="button"
              aria-labelledby={`feature-label-${key}`}
              aria-describedby={`feature-description-${key}`}
              onClick={() => {
                lastTool.current = key;
                setTool(key);
              }}
            >
              <span className="feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d={icons[key]} />
                </svg>
              </span>
              <span className="feature-copy">
                <strong id={`feature-label-${key}`}>{t(...titles[key])}</strong>
                <span id={`feature-description-${key}`}>
                  {t(...descriptions[key])}
                </span>
              </span>
              <span className="feature-chevron" aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const courses = courseData.map((course) => ({
  ...course,
  path: course.points.map(({ lat, lng }): Coordinate => [lat, lng]),
}));
const courseLabels: Record<
  string,
  { name: Translation; description: Translation }
> = {
  iizuka_river: {
    name: [courses[0].name, "Onga River Riverside Course", "온가강 강변 코스"],
    description: [
      courses[0].description,
      "A flat route along the Onga River",
      "온가강을 따라 달리는 평탄한 코스",
    ],
  },
  iizuka_hill: {
    name: [courses[1].name, "City Hill Course", "시가지 언덕 코스"],
    description: [
      courses[1].description,
      "A hilly route for intermediate runners",
      "오르내리막이 있는 중급자용 코스",
    ],
  },
};

function Marathon({ language }: { language: Language }) {
  const t = translator(language);
  const [id, setId] = useState(courses[0].id);
  const course = courses.find((item) => item.id === id) ?? courses[0];
  const label = courseLabels[course.id];
  return (
    <section>
      <label className="field">
        {t("コースを選ぶ", "Choose a course", "코스 선택")}
        <select value={id} onChange={(event) => setId(event.target.value)}>
          {courses.map((item) => (
            <option key={item.id} value={item.id}>
              {courseLabels[item.id]
                ? t(...courseLabels[item.id].name)
                : item.name}
            </option>
          ))}
        </select>
      </label>
      <p>{label ? t(...label.description) : course.description}</p>
      <dl className="metrics">
        <div>
          <dt>{t("距離", "Distance", "거리")}</dt>
          <dd>{course.distance_km} km</dd>
        </div>
        <div>
          <dt>{t("目安時間", "Estimated time", "예상 시간")}</dt>
          <dd>
            {course.estimated_minutes} {t("分", "min", "분")}
          </dd>
        </div>
        <div>
          <dt>{t("獲得標高", "Elevation gain", "누적 상승 고도")}</dt>
          <dd>{course.elevation_gain_m} m</dd>
        </div>
      </dl>
      <RouteMap path={course.path} language={language} />
    </section>
  );
}

const activities = [
  { label: ["ウォーキング", "Walking", "걷기"], mets: 3.5 },
  { label: ["ジョギング", "Jogging", "조깅"], mets: 7 },
  { label: ["ランニング", "Running", "달리기"], mets: 10 },
  { label: ["サイクリング", "Cycling", "사이클링"], mets: 6 },
] as const;

function Calories({ language }: { language: Language }) {
  const t = translator(language);
  const [result, setResult] = useState<number>();
  return (
    <form
      aria-labelledby="feature-title"
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const value =
          ((Number(fields.get("activity")) *
            Number(fields.get("weight")) *
            Number(fields.get("minutes"))) /
            60) *
          1.05;
        if (Number.isFinite(value)) setResult(value);
      }}
    >
      <fieldset>
        <label className="field">
          {t("運動の種類", "Activity", "운동 종류")}
          <select name="activity">
            {activities.map(({ label, mets }) => (
              <option key={mets} value={mets}>
                {t(label[0], label[1], label[2])}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t("体重 (kg)", "Weight (kg)", "체중 (kg)")}
          <input
            name="weight"
            type="number"
            min="0.1"
            step="0.1"
            defaultValue="60"
            required
          />
        </label>
        <label className="field">
          {t("運動時間（分）", "Exercise time (min)", "운동 시간 (분)")}
          <input
            name="minutes"
            type="number"
            min="1"
            step="1"
            defaultValue="30"
            required
          />
        </label>
        <button className="search-action" type="submit">
          {t("計算する", "Calculate", "계산하기")}
        </button>
        {result !== undefined && (
          <output>
            {t("推定消費カロリー", "Estimated calories", "예상 소비 칼로리")}{" "}
            {result.toLocaleString(language, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}{" "}
            kcal
          </output>
        )}
      </fieldset>
    </form>
  );
}
