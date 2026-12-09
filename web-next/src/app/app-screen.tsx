"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSettings } from "../account/use-settings";
import { firebaseConfigured } from "../account/firebase-client";
import { languages, type Preferences } from "../account/preferences";
import type { SearchResult } from "../search/route-search";
import { SearchScreen } from "../search/search-screen";
import { Features } from "../features/features";
import { statusLabels, translator } from "./locale";

const navigationIcons = {
  settings: "M4 6h16M4 12h16M4 18h16",
  features: "M7 18h11a4 4 0 0 0 0-8h-1a5 5 0 0 0-9.8-1A4.5 4.5 0 0 0 7 18z",
  search: "m3 11 9-8 9 8M6 10v10h4v-6h4v6h4V10",
  status:
    "M13 5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM6 12l3-4 4-1 2 4 3 1M12 8l-2 6 4 3 1 4m-5-7-3 6",
} as const;

const statusGroups = [
  ["walker", "runner", "senior"],
  ["bike", "wheelchair", "stroller"],
  ["traveler"],
] as const;

const statusIcons: Record<Preferences["status"], string> = {
  walker: navigationIcons.status,
  runner: "M15 5h.01M5 11l4-3 4 1 2 4 4-1M13 9l-3 6 5 1 1 5M10 15l-3 4-4-1",
  senior: "M13 5h.01M8 11l3-4 3 1 3 5h3m-1 0v8M13 8l-3 6 3 3v4m-3-7-4 7",
  bike: "M9 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM15 4h.01M18 10h-4l-3-4-4 5 5 3v4",
  wheelchair: "M13 4h.01M12 7v7h5l3 5M12 10h5m-8 1a5 5 0 1 0 5 7",
  stroller: "M4 7h2l2 9h10l3-7H7m6 0V3a7 7 0 0 1 7 6M10 20h.01M18 20h.01",
  traveler: "M9 6V3h6v3M6 6h12v14H6zm3 3v8m3-8v8m3-8v8M8 20v1m8-1v1",
};

export function AppScreen() {
  const [view, setView] = useState<keyof typeof navigationIcons>("search");
  const [termsOpen, setTermsOpen] = useState(false);
  const [routeNotices, setRouteNotices] =
    useState<Pick<SearchResult, "warnings" | "copyrights">>();
  const settings = useSettings();
  const { language, status } = settings.preferences;
  const t = translator(language);
  const [saveError, setSaveError] = useState(false);
  const settingsBusy =
    !settings.authReady ||
    Boolean(settings.account?.loading || settings.account?.failed);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  async function change(patch: Partial<Preferences>) {
    setSaveError(false);
    try {
      await settings.change(patch);
    } catch {
      setSaveError(true);
    }
  }

  const tabs = {
    settings: t("メニュー", "Menu", "메뉴"),
    features: t("サブ機能", "Tools", "도구"),
    search: t("ホーム", "Home", "홈"),
    status: t("ステータス", "Status", "이동 유형"),
  };

  return (
    <main className="search-shell">
      <header className="brand">
        <h1 id="app-title">
          {view === "status"
            ? tabs.status
            : t("アルケール", "Arukeru", "아루케루")}
        </h1>
      </header>
      <div className="app-content">
        {saveError && (
          <p role="alert">
            {t(
              "設定を保存できませんでした。",
              "Settings could not be saved.",
              "설정을 저장하지 못했습니다.",
            )}
          </p>
        )}
        <div className="home-view" hidden={view !== "search"}>
          <SearchScreen
            visible={view === "search"}
            language={language}
            status={status}
            onRouteNotices={setRouteNotices}
          />
        </div>
        {view === "features" && <Features language={language} />}
        {view === "status" && (
          <section className="status-pane" aria-labelledby="app-title">
            <fieldset
              className="status-options"
              aria-labelledby="app-title"
              disabled={settingsBusy}
            >
              {statusGroups.map((group) => (
                <div className="status-group" key={group[0]}>
                  {group.map((value) => (
                    <label className="status-row" key={value}>
                      <input
                        type="radio"
                        name="status-option"
                        value={value}
                        checked={status === value}
                        onChange={() => void change({ status: value })}
                      />
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={statusIcons[value]} />
                      </svg>
                      <span>{t(...statusLabels[value])}</span>
                      {status === value && (
                        <svg
                          className="status-check"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="m4 12 5 5L20 6" />
                        </svg>
                      )}
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
          </section>
        )}
        {view === "settings" && termsOpen && (
          <section
            className="tool-pane feature-detail"
            aria-labelledby="terms-title"
          >
            <div className="feature-heading">
              <button
                type="button"
                className="feature-back"
                aria-label={t(
                  "設定に戻る",
                  "Back to settings",
                  "설정으로 돌아가기",
                )}
                onClick={() => setTermsOpen(false)}
              >
                <span aria-hidden="true">←</span>
              </button>
              <h2 id="terms-title">
                {t("利用規約", "Terms of use", "이용약관")}
              </h2>
            </div>
            <h3>Google Maps</h3>
            <p>
              <a href="https://maps.google.com/help/terms_maps/">
                {t(
                  "Google マップの追加利用規約",
                  "Google Maps Additional Terms of Service",
                  "Google 지도 추가 서비스 약관",
                )}
              </a>
            </p>
            {routeNotices?.warnings.length ? (
              routeNotices.warnings.map((warning, index) => (
                <p key={index}>{warning}</p>
              ))
            ) : (
              <p>
                {t(
                  "徒歩ルートの表示は Beta 版です。このルートには歩道のない道が含まれている可能性があります。",
                  "Walking directions are in beta. Routes may include roads without sidewalks.",
                  "도보 경로는 베타 버전입니다. 경로에 인도가 없는 도로가 포함될 수 있습니다.",
                )}
              </p>
            )}
            <p>{routeNotices?.copyrights || "Powered by Google"}</p>
          </section>
        )}
        {view === "settings" && !termsOpen && (
          <section className="tool-pane">
            <h2>{tabs[view]}</h2>
            <fieldset disabled={settingsBusy}>
              <legend>
                {t(
                  "表示・検索設定",
                  "Display and search preferences",
                  "화면 및 검색 설정",
                )}
              </legend>
              <label className="field">
                {t("言語", "Language", "언어")}
                <select
                  value={language}
                  onChange={(event) =>
                    void change({
                      language: event.target.value as Preferences["language"],
                    })
                  }
                >
                  {languages.map((value, index) => (
                    <option key={value} value={value}>
                      {["日本語", "English", "한국어"][index]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                {t("ステータス", "Status", "이동 유형")}
                <select
                  value={status}
                  onChange={(event) =>
                    void change({
                      status: event.target.value as Preferences["status"],
                    })
                  }
                >
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {t(...label)}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>
            <p>
              <button
                type="button"
                className="secondary-action"
                onClick={() => setTermsOpen(true)}
              >
                {t("利用規約", "Terms of use", "이용약관")}
              </button>
            </p>
            <AccountPanel settings={settings} />
          </section>
        )}
      </div>
      <nav
        className="bottom-nav"
        aria-label={t("メインメニュー", "Main menu", "주 메뉴")}
      >
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-current={view === tab ? "page" : undefined}
            onClick={() => {
              setTermsOpen(false);
              setView(tab);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={navigationIcons[tab]} />
            </svg>
            {tabs[tab]}
          </button>
        ))}
      </nav>
    </main>
  );
}

function AccountPanel({
  settings,
}: {
  settings: ReturnType<typeof useSettings>;
}) {
  const t = translator(settings.preferences.language);
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"auth" | "password" | "profile">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    if (signup && password !== fields.get("confirmation")) {
      setError("password");
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      if (signup) {
        const { profileFailed } = await settings.register(
          email,
          password,
          String(fields.get("name")).trim(),
        );
        if (profileFailed) setError("profile");
      } else {
        await settings.login(email, password);
      }
      form.reset();
      setSignup(false);
    } catch {
      setError("auth");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setError(undefined);
    setBusy(true);
    try {
      await settings.logout();
    } catch {
      setError("auth");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-panel">
      <h3>{t("アカウント", "Account", "계정")}</h3>
      {error && (
        <p role="alert">
          {error === "password"
            ? t(
                "パスワードが一致しません。",
                "Passwords do not match.",
                "비밀번호가 일치하지 않습니다.",
              )
            : error === "profile"
              ? t(
                  "アカウントは作成されましたが、表示名を保存できませんでした。",
                  "Your account was created, but we couldn’t save your display name.",
                  "계정은 만들어졌지만 표시 이름을 저장하지 못했습니다.",
                )
              : t(
                  "アカウント操作に失敗しました。入力内容や接続を確認してください。",
                  "Account action failed. Check your details and connection.",
                  "계정 작업에 실패했습니다. 입력과 연결을 확인해 주세요.",
                )}
        </p>
      )}
      {settings.account ? (
        <>
          <p>{settings.account.user.email}</p>
          {settings.pending && (
            <div className="tool-controls">
              {settings.pending.saving ? (
                <p role="status">
                  {t(
                    "設定を引き継いでいます…",
                    "Transferring your settings…",
                    "설정을 가져오는 중…",
                  )}
                </p>
              ) : (
                <>
                  <p role="alert">
                    {t(
                      "登録は完了しました。設定を引き継げませんでした。",
                      "Your account was created. We couldn’t transfer your settings.",
                      "가입이 완료되었습니다. 설정을 가져오지 못했습니다.",
                    )}
                  </p>
                  <button
                    className="secondary-action"
                    type="button"
                    disabled={busy}
                    onClick={() => void settings.retryTransfer()}
                  >
                    {t(
                      "設定の引き継ぎを再試行",
                      "Retry settings transfer",
                      "설정 가져오기 다시 시도",
                    )}
                  </button>
                </>
              )}
            </div>
          )}
          {settings.account.loading && (
            <p role="status">
              {t(
                "設定を読み込み中…",
                "Loading preferences…",
                "설정을 불러오는 중…",
              )}
            </p>
          )}
          {settings.account.failed && (
            <p role="alert">
              {t(
                "アカウント設定を読み込めませんでした。",
                "Could not load account preferences.",
                "계정 설정을 불러오지 못했습니다.",
              )}
            </p>
          )}
          <button
            className="secondary-action"
            type="button"
            disabled={busy}
            onClick={() => void logout()}
          >
            {t("ログアウト", "Sign out", "로그아웃")}
          </button>
        </>
      ) : (
        <>
          <p>
            {t(
              "ゲストとして利用中",
              "Using Arukeru as a guest",
              "게스트로 이용 중",
            )}
          </p>
          {!firebaseConfigured ? (
            <p>
              {t(
                "この環境ではアカウント機能は利用できません。",
                "Account access is unavailable in this environment.",
                "이 환경에서는 계정 기능을 사용할 수 없습니다.",
              )}
            </p>
          ) : (
            settings.authReady && (
              <form key={String(signup)} onSubmit={submit}>
                <fieldset disabled={busy}>
                  <legend>
                    {signup
                      ? t("新規登録", "Create account", "회원가입")
                      : t("ログイン", "Sign in", "로그인")}
                  </legend>
                  {signup && (
                    <label className="field">
                      {t("ユーザー名", "Name", "이름")}
                      <input name="name" autoComplete="nickname" required />
                    </label>
                  )}
                  <label className="field">
                    {t("メールアドレス", "Email", "이메일")}
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label className="field">
                    {t("パスワード", "Password", "비밀번호")}
                    <input
                      name="password"
                      type="password"
                      autoComplete={
                        signup ? "new-password" : "current-password"
                      }
                      minLength={signup ? 6 : undefined}
                      required
                    />
                  </label>
                  {signup && (
                    <label className="field">
                      {t(
                        "パスワードを再入力",
                        "Confirm password",
                        "비밀번호 확인",
                      )}
                      <input
                        name="confirmation"
                        type="password"
                        autoComplete="new-password"
                        required
                      />
                    </label>
                  )}
                  <button className="search-action" type="submit">
                    {signup
                      ? t("登録する", "Register", "가입하기")
                      : t("ログイン", "Sign in", "로그인")}
                  </button>
                  <button
                    className="secondary-action"
                    type="button"
                    onClick={() => {
                      setSignup(!signup);
                      setError(undefined);
                    }}
                  >
                    {signup
                      ? t(
                          "ログインに戻る",
                          "Back to sign in",
                          "로그인으로 돌아가기",
                        )
                      : t("新規登録", "Create account", "회원가입")}
                  </button>
                </fieldset>
              </form>
            )
          )}
        </>
      )}
    </section>
  );
}
