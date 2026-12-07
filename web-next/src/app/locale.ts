import type { Preferences } from "../account/preferences";

export type Language = Preferences["language"];
export type Translation = readonly [string, string, string];

export function translator(language: Language) {
  const index = { ja: 0, en: 1, ko: 2 }[language];
  return (ja: string, en: string, ko: string) => [ja, en, ko][index];
}

export const statusLabels: Record<Preferences["status"], Translation> = {
  walker: ["ウォーカー", "Walker", "보행자"],
  runner: ["ランナー", "Runner", "러너"],
  senior: ["シニア", "Senior", "고령자"],
  bike: ["自転車", "Cyclist", "자전거"],
  wheelchair: ["車イス", "Wheelchair", "휠체어"],
  stroller: ["ベビーカー", "Stroller", "유모차"],
  traveler: ["トラベラー", "Traveler", "여행자"],
};
