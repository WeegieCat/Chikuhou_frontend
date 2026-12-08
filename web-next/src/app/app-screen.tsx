"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSettings } from "../account/use-settings";
import { firebaseConfigured } from "../account/firebase-client";
import { languages, type Preferences } from "../account/preferences";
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

export function AppScreen() {
  const [view, setView] = useState<keyof typeof navigationIcons>("search");
  const settings = useSettings();
  const { language, status } = settings.preferences;
  const t = translator(language);
  const [saveError, setSaveError] = useState(false);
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
        <h1>{t("アルケール", "Arukeru", "아루케루")}</h1>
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
            changeStatus={(status) => void change({ status })}
            settingsBusy={
              !settings.authReady ||
              Boolean(settings.account?.loading || settings.account?.failed)
            }
          />
        </div>
        {view === "features" && <Features language={language} />}
        {(view === "settings" || view === "status") && (
          <section className="tool-pane">
            <h2>{tabs[view]}</h2>
            <fieldset
              disabled={
                !settings.authReady ||
                settings.account?.loading ||
                settings.account?.failed
              }
            >
              <legend>
                {t(
                  "表示・検索設定",
                  "Display and search preferences",
                  "화면 및 검색 설정",
                )}
              </legend>
              {view === "settings" && (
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
              )}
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
            {view === "settings" && <AccountPanel settings={settings} />}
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
            onClick={() => setView(tab)}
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
