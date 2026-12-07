"use client";

import { useState } from "react";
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

export function Features({ language }: { language: Language }) {
  const [tool, setTool] = useState<keyof typeof titles>();
  const t = translator(language);
  return (
    <section className="tool-pane">
      <h2>{t("サブ機能", "Tools", "도구")}</h2>
      <div
        className="app-nav"
        role="group"
        aria-label={t("機能を選ぶ", "Choose a tool", "도구 선택")}
      >
        {(Object.keys(titles) as (keyof typeof titles)[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tool === key}
            onClick={() => setTool(key)}
          >
            {t(...titles[key])}
          </button>
        ))}
      </div>
      {tool === "radar" && <RainRadar language={language} />}
      {tool === "marathon" && <Marathon language={language} />}
      {tool === "calories" && <Calories language={language} />}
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
        <legend>{t(...titles.calories)}</legend>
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
