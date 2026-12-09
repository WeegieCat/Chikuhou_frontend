<p align="center">
  <img src="docs/img/icon.png" alt="Arukeru ロゴ" width="160" />
</p>

<h1 align="center">Arukeru / アルケール</h1>

<p align="center">
  <b>「歩行者に寄り添う」── 勾配に特化した歩行者専用地図アプリ</b>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="Capacitor" src="https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white" />
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase&logoColor=black" />
  <img alt="Platforms" src="https://img.shields.io/badge/Platform-Web%20%7C%20Android%20%7C%20iOS-success" />
  <img alt="i18n" src="https://img.shields.io/badge/i18n-ja%20%7C%20en%20%7C%20ko-blueviolet" />
</p>

## 概要

坂の緩やかさを基準にルートを選べる、歩行者向けの地図アプリです。出発地と目的地を入力すると、Google Maps から得た複数の候補ルートの標高を調べ、歩行者のタイプ（ステータス）に合った推奨ルートを1本表示します。

Web 版とモバイル版は同じ TypeScript のコードから作ります。Next.js の静的出力を Firebase Hosting で配信し、スマートフォンでは PWA としてホーム画面に追加して使えます。Android・iOS のストア版は Capacitor で包んで作る準備をしており、提出は保留しています。

- **公開URL**: https://arukeru-68ddf.web.app/

> 本プロダクトは Flutter（Dart）で開発した初版を TypeScript に移植したものです。

- [プロダクト解説記事（Qiita）](https://qiita.com/feynman_1729/items/0376d2ad0c97361ad3d0)
- [Flutter から Next.js への移植（Qiita）](https://qiita.com/feynman_1729/items/e1bdeacf2220908f89bd)

## 機能

| 機能           | 概要                                                                                    |
| -------------- | --------------------------------------------------------------------------------------- |
| ルート検索     | 出発地・目的地から 5 km 以内の候補ルートを取得し、ステータスに合う推奨ルートを1本表示。 |
| ステータス設定 | ウォーカー・ランナー・シニア・自転車・車いす・ベビーカー・トラベラーの7種類から選択。   |
| 雨雲レーダー   | [気象庁の雨雲の動き](https://www.jma.go.jp/bosai/nowc/)のデータを地図に重ねて表示。     |
| マラソンコース | 地域のマラソンコースを距離・推定時間・累積標高付きで表示。                              |
| 消費カロリー   | METs から消費カロリーを計算。                                                           |
| ゲスト利用     | 登録なしで検索とサブ機能を利用可能。設定はブラウザに保存。                              |
| 設定同期       | ログインすると言語とステータスをアカウントに保存し、別端末でも復元。                    |
| 多言語対応     | 日本語・英語・韓国語。                                                                  |

## 勾配計算とルート評価

計算は画面から独立した [`src/routing/`](src/routing/) にあり、Vitest で検証しています。検索全体の流れは [`src/search/route-search.ts`](src/search/route-search.ts) にあります。

```mermaid
flowchart TD
    A[出発地・目的地・ステータス] --> B[Directions API で候補ルートを取得]
    B --> C[5 km 以内の候補に絞る]
    C --> D[ルートに沿って標高の取得点を配置]
    D --> E[Elevation API で標高を取得]
    E --> F{ステータス}
    F -->|シニア・ベビーカー| G[25 m・50 m 幅の最大勾配で比較]
    F -->|自転車| H[最初の有効な候補]
    F -->|その他| I[ステータス別スコアが最小の候補]
    G --> J[推奨ルートを1本表示]
    H --> J
    I --> J
```

1. **標高の取得点**（`elevation-sampling.ts`）：ルートに沿った累積距離で等間隔に配置する。目標間隔は 50 m（シニア・ベビーカーは 25 m）で、取得点数の上限は 100 点（同 201 点）。両端は常に含める。
2. **区間勾配**（`segment-gradients.ts`）：ハヴァーサイン式で求めた区間距離 $d_i$ と標高差 $\Delta h_i$ から $g_i = \Delta h_i / d_i \times 100$（%）を求める。
3. **ステータス別スコア**（`route-scoring.ts`）：スコアが最も低いルートを推奨する。

| ステータス              | スコア                     | 意図                     |
| ----------------------- | -------------------------- | ------------------------ |
| `walker` / `wheelchair` | $S = \sum_{g_i > 0} g_i^2$ | 急な上りに強いペナルティ |
| `runner`                | $S = -\sum_{g_i > 0} g_i$  | 上りが多いほど優先       |
| `traveler`              | $S = D_{\text{total}}$     | 最短距離                 |

4. **シニア・ベビーカー向けの評価**（`grade-window.ts`）：取得した標高を線形補間し、幅 $w$ の区間をずらしながら平均勾配の絶対値の最大値 $G_w$ を求める。

$$
G_w = \max_{x} \left| \frac{h(x+w) - h(x)}{w} \right| \times 100
$$

- 25 m 幅で短い急坂を、50 m 幅である程度続く坂を評価する。
- 25 m 幅の値が最小の候補との差が 0.5 ポイント以内の候補を残し、その中で 50 m 幅の値が最も小さいルートを選ぶ。
- 標高の取得間隔が 25 m より粗い候補があるときは、全候補で同じ幅を使うよう評価幅を広げる。

標高の取得間隔だけで推奨ルートが変わってしまう問題を検証し、この方式にしました。経緯は [Qiita の記事](https://qiita.com/feynman_1729/items/e1bdeacf2220908f89bd)に書いています。25 m・50 m・0.5 ポイントは暫定の値です。

Flutter 版と同じ入力で勾配・スコア・推奨ルートが一致することを、固定データ（`src/routing/fixtures/flutter-gradient-baseline.json`）との比較テストで確認しています。

## 使用技術

| 分類           | 技術                                                         |
| -------------- | ------------------------------------------------------------ |
| 言語           | TypeScript                                                   |
| フレームワーク | Next.js 16（App Router、静的出力）、React 19                 |
| モバイル       | Capacitor 8（Android・iOS）                                  |
| 地図           | Google Maps JavaScript API、Geocoding、Directions、Elevation |
| 認証・DB       | Firebase Authentication、Cloud Firestore                     |
| 配信           | Firebase Hosting                                             |
| 検証           | Zod                                                          |
| テスト         | Vitest、Playwright、Firebase Emulator                        |
| 品質           | ESLint、Prettier、GitHub Actions                             |

## ディレクトリ構成

```
.
├── src/
│   ├── app/        画面の骨組み、ホーム、多言語表示
│   ├── search/     ルート検索、地図、Google Maps API の呼び出し
│   ├── routing/    勾配計算とルート評価（画面に依存しない）
│   ├── account/    Firebase の初期化、ゲスト設定、設定同期
│   └── features/   雨雲レーダー、マラソンコース、消費カロリー
├── e2e/            Playwright のテスト
├── docs/img/       README 用の画像
├── capacitor.config.ts
├── firebase.json   Hosting、Firestore ルール、Emulator の設定
└── firestore.rules
```

## セットアップ

Node.js 24 を使用します。

```sh
npm ci
cp .env.example .env.local
npm run dev
```

`.env.local` には次を設定します。

| 変数                                 | 内容                                                            |
| ------------------------------------ | --------------------------------------------------------------- |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`    | ブラウザ用の Google Maps API キー                               |
| `NEXT_PUBLIC_FIREBASE_*`             | Firebase Web アプリの公開設定。空にするとゲスト専用で動作する。 |
| `NEXT_PUBLIC_FIREBASE_USE_EMULATORS` | `1` にするとローカルの Firebase Emulator に接続する。           |

Google Maps のキーは、Maps JavaScript API、Geocoding API、Directions API (Legacy)、Elevation API に限定し、利用するサイトを制限してください。

## Firebase プロジェクトの準備

配信と DB には専用の Firebase プロジェクトを使います。

1. Firebase コンソールでプロジェクトを作成し、Web アプリを登録する。表示された設定値を `.env.local` の `NEXT_PUBLIC_FIREBASE_*` に入れる。
2. Authentication で「メール / パスワード」を有効にする。
3. Firestore Database を作成する。
4. リポジトリ直下で対象プロジェクトを選び、ルールを配信する。

```sh
npx --yes firebase-tools@15.38.1 use --add
npx --yes firebase-tools@15.38.1 deploy --only firestore:rules
```

設定は `arukeruSettings/{uid}` に `{ language, status }` として保存します。ルールは本人だけが読み書きでき、決められた項目と値だけを受け付けます。

## テスト

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
```

E2E テストは外部 API をテスト用の応答に差し替えて実行します。認証と同期のテストには Java と Firebase Emulator が必要です。

```sh
npx playwright install chromium
npx --yes firebase-tools@15.38.1 emulators:exec --project demo-arukeru --only auth,firestore "FIREBASE_TEST_EMULATORS=1 npm run test:e2e"
```

## Web 版の配信

```sh
npm run build
npx --yes firebase-tools@15.38.1 emulators:start --project demo-arukeru --only hosting
npx --yes firebase-tools@15.38.1 hosting:channel:deploy preview --expires 7d
npx --yes firebase-tools@15.38.1 deploy --only hosting
```

1行目で `out/` に静的ファイルを生成し、2行目で手元で確認、3行目で期限付きのプレビューを作成、4行目で本番に配信します。プレビューや本番の URL は、Google Maps のキーで許可するサイトに追加してください。公開用のビルドでは `NEXT_PUBLIC_FIREBASE_USE_EMULATORS=0` を使います。

## PWA

スマートフォンでは、Android の Chrome の「アプリをインストール」や iPhone の Safari の「ホーム画面に追加」から、アイコンで起動できます。

- マニフェストは `src/app/manifest.ts`、アイコンは `public/icons/` にあります。
- Service Worker（`public/sw.js`）は、画面の骨組みと静的ファイルをキャッシュして起動を速くします。地図、Firebase などの外部への通信はキャッシュせず、常にネットワークを使います。開発サーバーでは登録しません。
- Service Worker の内容を変えたら、`cacheName` の版を上げて古いキャッシュを消します。

## モバイル版（Capacitor）

ストアへの提出は保留しています。ビルドできる状態を CI で保ちます。

Android は Android Studio と JDK 21、iOS は macOS と Xcode が必要です。アプリ ID は `com.weegiecat.arukeru` です。ネイティブのプロジェクトは `android/` と `ios/` に置き、Git で管理します。

```sh
npm run build
npx cap sync
npx cap open android   # または npx cap open ios
```

Web 版を変更したら `npm run build` と `npx cap sync` を実行し、同梱する静的ファイルを更新します。同梱した静的ファイルは Git の管理対象外です。

同梱した Web 版の地図が Maps キーのサイト制限で拒否される場合は、キーで許可済みの HTTPS サイトを WebView から開いて切り分けます。`ARUKERU_NATIVE_PREVIEW_URL=https://preview.example.com npx cap sync android` のように同期し、環境変数を外して再度同期すると同梱版に戻ります。

## CI

`.github/workflows/ci.yml` が `dev`・`main` への push と Pull Request で、整形、リント、型チェック、単体テスト、静的ビルド、Firebase Emulator を使った E2E テストを実行します。`.github/workflows/native-preview.yml` は Android のデバッグビルドと iOS のシミュレーター向けビルドを検証します。

## コミットメッセージの規則

[Conventional Commits](https://www.conventionalcommits.org/ja/v1.0.0/) に従い、件名は `type: 日本語の要約` の形式で書きます。`(web)` などのスコープは省き、変更内容に合う型を選びます。

- `feat: ルート検索を追加する`
- `fix: 検索失敗時に入力内容を保持する`
- `docs: コミットメッセージの規則を明文化`
- `test: ルート検索の復旧を検証する`
- `ci: Web版のビルドを検証する`

## 開発体制

Flutter 版はチャレンジキャラバンのアイデアソンをきっかけに、2025年5月から12月にかけて次のメンバーで開発しました。

| 名前      | 所属                     | 担当           |
| --------- | ------------------------ | -------------- |
| 山内 敬太 | 九州工業大学             | バックエンド   |
| 越智 祐仁 | 麻生情報ビジネス専門学校 | フロントエンド |
| 前畑 遥哉 | 北九州市立大学           | フロントエンド |
| 藤木 弘也 | 北九州市立大学           | バックエンド   |
