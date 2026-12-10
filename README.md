<p align="center">
  <img src="docs/img/icon.png" alt="Arukeru ロゴ" width="160" />
</p>

<h1 align="center">Arukeru / アルケール</h1>

<p align="center">
  <b>「歩行者に寄り添う」── 勾配に特化した歩行者専用地図アプリ</b>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="Capacitor" src="https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white" />
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase&logoColor=black" />
  <img alt="Platforms" src="https://img.shields.io/badge/Platform-Web%20%7C%20Android%20%7C%20iOS-success" />
  <img alt="i18n" src="https://img.shields.io/badge/i18n-ja%20%7C%20en%20%7C%20ko-blueviolet" />
  <a href="https://github.com/WeegieCat/Chikuhou_frontend/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/WeegieCat/Chikuhou_frontend/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="PWA" src="https://img.shields.io/badge/PWA-対応-5A0FC8?logo=pwa&logoColor=white" />
</p>

<br />

## 目次

- [プロダクト解説記事](#プロダクト解説記事)
- [サービスのURL](#サービスのurl)
- [開発の背景](#開発の背景)
- [サービスへの想い](#サービスへの想い)
- [アプリケーションのイメージ](#アプリケーションのイメージ)
- [機能一覧](#機能一覧)
- [勾配計算ロジック](#勾配計算ロジック)
- [Flutter から Next.js への移植](#flutter-から-nextjs-への移植)
- [使用技術](#使用技術)
- [アーキテクチャ](#アーキテクチャ)
- [データモデル（ER図）](#データモデルer図)
- [セットアップ手順](#セットアップ手順)
- [CI/CD](#cicd)
- [開発体制](#開発体制)
- [今後の展望](#今後の展望)

<br />

## プロダクト解説記事

開発の背景や、勾配計算ロジックなどの技術的なアプローチについては、以下の Qiita 記事で詳しく解説しています。

- [Qiita: プロダクト解説記事](https://qiita.com/feynman_1729/items/0376d2ad0c97361ad3d0)
- [Qiita: 推奨ルートのアルゴリズム](https://qiita.com/feynman_1729/items/3eeda5dfe2c4e718666f)
- [Qiita: Flutter アプリを Next.js アプリへリファクタリングした話](https://qiita.com/feynman_1729/items/e1bdeacf2220908f89bd)
- [Qiita: 標高のサンプリング間隔を変えたら推奨ルートまで変わった](https://qiita.com/feynman_1729/items/e34a3892f0a51a975edb)
- [Qiita: 坂の勾配と長さを考慮したルート選定アルゴリズムを考える](https://qiita.com/feynman_1729/items/70bb4fd03a20fe789369)

## サービスのURL

- **Web版（PWA）**: https://arukeru-68ddf.web.app/

> アカウント登録なしで、URL を開くだけでルート検索を試せます。スマートフォンではホーム画面に追加して、アプリのように使えます。

<br />

## 開発の背景

アルケールは、**チャレンジキャラバン内のアイデアソンのイベント**をきっかけに生まれました。

チームで議論を重ねる中で「**坂が多くて歩きたくない**」という声が挙がり、そこを深掘りした結果「**勾配**」という切り口に行き着きました。一般的な地図アプリは最短・最速のルートを提案しますが、**坂の緩やかさを基準にルートを選べるアプリ**はほとんどありません。

開発の途中では、車いすを使う方に話を聞きに行きました。そこで「**緩やかな道なら多少遠回りでも構わない**」と言われ、距離と勾配を同じ重みで扱っていた設計を、**利用者の属性ごとに評価を変える設計**に作り直しました。

<br />

## サービスへの想い

**「今ある景色をもっと豊かに、歩行者に寄り添う」**

ターゲットは**歩く人々すべて**。一般の歩行者だけでなく、高齢者・車いすユーザー・ベビーカー利用者・旅行者（外国人観光客を含む）・ランナー・サイクリストまで、あらゆる属性の人が快適に移動できる体験を届けることを目指しています。

ルート検索時にステータスを設定することで**ユーザーの属性に応じた最適ルート**を提案し、日本語・英語・韓国語の多言語対応により訪日観光客にも使いやすいアプリを実現します。

<br />

## アプリケーションのイメージ

<p align="center">
  <img src="docs/img/demo.gif" alt="デモ画面" width="360" />
</p>

|                                    ホーム画面（地図）                                     |                                          ルート検索                                          |
| :---------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: |
|               <img src="docs/img/home.png" alt="ホーム画面" width="300" />                |             <img src="docs/img/route-search.png" alt="ルート検索" width="300" />             |
| 地図を表示し、出発地・目的地を入力します。ステータスに応じた推奨ルートを 1 本提案します。 | 複数の候補ルートの標高を取得して勾配を計算し、ステータスに合うルートを選んで地図に描きます。 |

|                                      雨雲レーダー                                      |                                マラソンコース                                |
| :------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
|          <img src="docs/img/rain-radar.png" alt="雨雲レーダー" width="300" />          |     <img src="docs/img/marathon.png" alt="マラソンコース" width="300" />     |
| 気象庁のデータを元にしたリアルタイムの雨雲を表示し、外出前の天候判断をサポートします。 | 地域のマラソンコースを地図上で確認できます（距離・推定時間・累積標高付き）。 |

<br />

## 機能一覧

| 機能           | 概要                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------- |
| ルート検索     | 出発地・目的地を入力し、5 km 以内の候補ルートから、ステータスに応じた推奨ルートを提案します。 |
| 勾配計算       | 候補ルートに沿って標高を取得し、区間勾配と一定幅ごとの最大勾配を計算します。                  |
| ステータス設定 | ウォーカー・ランナー・シニア・自転車・車いす・ベビーカー・トラベラーの 7 種類から選べます。   |
| 雨雲レーダー   | 気象庁のデータに基づいたリアルタイムの雨雲状況を確認し、外出の判断をサポートします。          |
| マラソンコース | 地域のマラソンコースを地図上で確認できます（距離・推定時間・累積標高付き）。                  |
| カロリー計算   | ウォーキング・ジョギング・ランニング・サイクリングの METs から消費カロリーを計算します。      |
| ゲスト利用     | アカウント登録なしで、ルート検索とサブ機能を使えます。設定はブラウザに保存します。            |
| 認証・設定同期 | Firebase Authentication でログインすると、言語とステータスを別の端末に引き継げます。          |
| 多言語対応     | アプリ全体の UI を日本語・英語・韓国語に切り替えられます。                                    |
| PWA            | ホーム画面に追加してアプリのように起動できます。                                              |

<br />

## 勾配計算ロジック

アルケールの中核は、画面から独立した **勾配計算・ルート評価のモジュール**（[`src/routing/`](src/routing/)）です。
Google Maps の Directions API から複数の候補ルートを取得し、ルートに沿って Elevation API で標高を取得します。そのうえで**ユーザーの属性（ステータス）に応じてルートを評価**し、推奨ルートを 1 本決めます。

### 1. 基本式：区間勾配

ルートに沿った累積距離で、標高の取得点を等間隔に置きます（[`elevation-sampling.ts`](src/routing/elevation-sampling.ts)）。目標間隔は 50 m（シニア・ベビーカーは 25 m）で、取得点数の上限は 100 点（同 201 点）です。

各区間の勾配 $g_i$（%）は、標高差をルートに沿った距離で割った値として定義します（[`segment-gradients.ts`](src/routing/segment-gradients.ts)）。

$$
g_i = \frac{\Delta h_i}{d_i} \times 100
$$

ここで $\Delta h_i = h_{i+1} - h_i$（標高差）、$d_i$ はハヴァーサイン式で求めた区間の距離です。上りを正、下りを負として符号付きで保持します。

### 2. ステータス別スコアリング戦略

「最も歩きやすいルート」は属性ごとに定義が異なります。[`route-scoring.ts`](src/routing/route-scoring.ts) ではステータスに応じてスコア関数を切り替え、**スコアが低いルートを優先選択**するように統一しています。

| ステータス              | スコア関数           | 数式                       | 意図                                       |
| ----------------------- | -------------------- | -------------------------- | ------------------------------------------ |
| `walker` / `wheelchair` | 上り勾配の二乗和     | $S = \sum_{g_i > 0} g_i^2$ | 急な上りに**強いペナルティ**（緩やか優先） |
| `runner`                | 上り累積を**負値化** | $S = -\sum_{g_i > 0} g_i$  | 上りが多いほど**優先**（トレーニング志向） |
| `traveler`              | 距離最短             | $S = D_{\text{total}}$     | 観光客向け、最短経路                       |
| `senior` / `stroller`   | 25 m・50 m 幅の評価  | 次節を参照                 | 短い急坂と続く坂の両方を避ける             |
| `bike`                  | —                    | —                          | 自転車モードで取得した最初の有効な候補     |

> **設計ポイント**: runner は本来「上りが多い＝高スコア」ですが、他のステータスと同じく「低いほど優先」に統一するため負値化しています。これでルート選択側の分岐をなくしています。

### 3. シニア・ベビーカー向け：2 種類の幅で最大勾配を評価

[`grade-window.ts`](src/routing/grade-window.ts) では、取得した標高を線形補間して標高プロファイル $h(x)$ を作り、幅 $w$ の区間をずらしながら平均勾配の絶対値の最大値 $G_w$ を求めます。

$$
G_w = \max_{x} \left| \frac{h(x+w) - h(x)}{w} \right| \times 100
$$

| 評価幅 | 評価するもの                   |
| :----: | ------------------------------ |
|  25 m  | 短い区間にある急な坂           |
|  50 m  | ある程度の距離にわたって続く坂 |

1. 25 m 幅の $G_{25}$ が最小の候補を探す
2. その値との差が 0.5 ポイント以内の候補を残す
3. 残った候補のうち、50 m 幅の $G_{50}$ が最も小さいルートを選ぶ（同じなら $G_{25}$ が小さい方）

標高の取得間隔が 25 m より粗い候補があるときは、全候補で同じ幅を使えるよう評価幅を広げます。

### 4. ルート選択フロー

```mermaid
flowchart TD
    A[Geocoding API で出発地・目的地を座標に変換] --> B[Directions API で候補ルートを取得]
    B --> C[Zod で検証し、5 km 以内の候補に絞る]
    C --> D[ルートに沿って標高の取得点を配置]
    D --> E[Elevation API で標高を取得]
    E --> F[区間勾配 g_i = Δh_i / d_i × 100]
    F --> G{ステータス}
    G -->|シニア・ベビーカー| H[25 m・50 m 幅の最大勾配で比較]
    G -->|ウォーカー・車いす・ランナー・トラベラー| I[ステータス別スコアが最小の候補]
    G -->|自転車| J[最初の有効な候補]
    H --> K[推奨ルートを地図に表示]
    I --> K
    J --> K
```

### 5. オリジナリティ

- **属性ベースの評価**：「歩行者のタイプ」を一級概念として扱い、同じ出発地・目的地でも人によって違うルートを提案します。
- **検証に基づくアルゴリズムの改良**：標高の取得間隔を変えるだけで、同じ道の最大勾配が 8% から 28% に変わり、推奨ルートまで入れ替わることを実際の経路で確かめました（[検証記事](https://qiita.com/feynman_1729/items/e34a3892f0a51a975edb)）。そこで取得間隔と勾配を測る幅を分け、2 種類の幅で評価する方式にしています（25 m・50 m・0.5 ポイントは暫定の値です）。
- **完全クライアントサイド計算**：標高を取得すれば、サーバーを持たずにブラウザ上でルートを評価できます。

<br />

## Flutter から Next.js への移植

初版は 4 人のチームが Flutter（Dart）で開発しました。本リポジトリは、それを TypeScript / Next.js に移植したものです。

| 分類       | Flutter 版          | Next.js 版                 |
| ---------- | ------------------- | -------------------------- |
| 言語       | Dart                | TypeScript                 |
| UI         | Flutter             | Next.js / React            |
| 地図       | google_maps_flutter | Google Maps JavaScript API |
| モバイル   | Flutter             | Capacitor                  |
| 多言語対応 | ARB                 | TypeScript の翻訳定義      |
| テスト     | flutter test        | Vitest / Playwright        |

移植の実装は大半を生成 AI に任せました。そのぶん、**正しく移植できたかを確かめる仕組み**を先に作っています。

- Flutter 版を実際に動かして計算結果を保存し（[`flutter-gradient-baseline.json`](src/routing/fixtures/flutter-gradient-baseline.json)）、移植後のコードが 6 属性すべてで同じスコア・同じ推奨ルートを返すことを Vitest で確かめました。
- 移植（同じ結果を出す工程）と改良（アルゴリズムを変える工程）を分け、結果が変わったときに原因を追えるようにしました。
- 移植に合わせて、ゲスト利用・設定の端末間同期・検索失敗時の入力と前回結果の保持を加えました。

<br />

## 使用技術

| Category         | Technology Stack                                                         |
| ---------------- | ------------------------------------------------------------------------ |
| Runtime          | Node.js `24`                                                             |
| Language         | TypeScript `5.9`                                                         |
| Framework        | Next.js `16`（App Router / 静的出力）, React `19`                        |
| Mobile           | Capacitor `8.6.3`（Android / iOS）                                       |
| Maps & Elevation | Google Maps JavaScript API, Geocoding API, Directions API, Elevation API |
| Auth / DB        | Firebase Authentication, Cloud Firestore（firebase `13`）                |
| Hosting          | Firebase Hosting                                                         |
| Validation       | Zod `4`                                                                  |
| 多言語対応       | TypeScript の翻訳定義（ja / en / ko）                                    |
| PWA              | Web App Manifest, Service Worker                                         |
| Test             | Vitest `4`, Playwright, Firebase Emulator Suite                          |
| Lint / Format    | ESLint `9`, Prettier `3`                                                 |
| CI               | GitHub Actions                                                           |

<br />

## アーキテクチャ

Next.js の**静的出力**を Firebase Hosting で配信し、ルート検索や設定の保存はブラウザから各サービスへ直接アクセスします。アプリケーションサーバーは持ちません。Android・iOS 版は、同じ静的ファイルを Capacitor の WebView で動かします。

```
src/
├── app/          # 画面の骨組み、ホーム、翻訳、PWA
│   ├── app-screen.tsx
│   ├── locale.ts
│   └── manifest.ts
├── search/       # ルート検索、地図表示、Google Maps API の呼び出し
│   ├── google-maps.ts
│   ├── route-search.ts
│   ├── route-map.tsx
│   └── search-screen.tsx
├── routing/      # 勾配計算とルート評価（画面に依存しない）
│   ├── elevation-sampling.ts
│   ├── segment-gradients.ts
│   ├── route-scoring.ts
│   ├── grade-window.ts
│   └── fixtures/ # Flutter 版の計算結果
├── account/      # Firebase の初期化、ゲスト設定、設定同期
│   ├── firebase-client.ts
│   ├── preferences.ts
│   ├── pending-transfer.ts
│   └── use-settings.ts
└── features/     # 雨雲レーダー、マラソンコース、消費カロリー
    ├── features.tsx
    ├── rain-radar.tsx
    └── marathon-courses.json
```

### データフロー

```mermaid
flowchart LR
    Hosting[Firebase Hosting] -->|静的ファイル| UI[Next.js / React]
    Capacitor[Capacitor WebView] --> UI
    UI --> Search[ルート検索]
    Search --> Maps[("Google Maps Platform")]
    Search --> Routing[勾配計算・ルート評価]
    UI --> Account[アカウント・設定]
    Account --> Local[(localStorage)]
    Account --> Firebase[("Firebase\nAuth / Firestore")]
    UI --> Features[サブ機能]
    Features --> JMA[("気象庁 雨雲データ")]
```

外部 API の応答や保存済みの設定は Zod で検証し、不正な値をそのまま計算や表示に使わないようにしています。

<br />

## データモデル（ER図）

Cloud Firestore には、ログインしたユーザーの言語とステータスだけを保存します。

```mermaid
erDiagram
    AUTH_USER ||--o| ARUKERU_SETTINGS : "UID で対応"
    AUTH_USER {
        string uid PK
        string email
    }
    ARUKERU_SETTINGS {
        string uid PK "ドキュメント ID"
        string language "ja | en | ko"
        string status "walker | runner | senior | bike | wheelchair | stroller | traveler"
    }
```

[`firestore.rules`](firestore.rules) では、本人の UID に対応するドキュメントだけを読み書きでき、決められた項目と値だけを受け付けます。ゲストで使っていた設定は、アカウント作成時に未設定の項目だけ引き継ぎます。

<br />

## セットアップ手順

### 必要環境

- Node.js `24`
- Google Maps Platform の API キー
- Firebase プロジェクト（Authentication + Firestore。ログイン機能を使う場合）
- Java `21`（Firebase Emulator を使うテストを実行する場合）
- Android Studio / Xcode（モバイル版をビルドする場合）

### 1. リポジトリ取得

```bash
git clone https://github.com/WeegieCat/Chikuhou_frontend.git
cd Chikuhou_frontend
```

### 2. 依存関係のインストール

```bash
npm ci
```

### 3. 環境変数の設定

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_USE_EMULATORS=0
```

Firebase の値が空でも、ゲスト専用として動きます。Google Maps のキーは使う API とサイトを制限してください。

### 4. アプリ実行

```bash
npm run dev                            # http://localhost:3000
npm run build                          # out/ に静的ファイルを出力
npx cap sync && npx cap open android   # モバイル版（ストア提出は保留中）
```

### 5. テスト・静的解析

```bash
npm run format:check
npm run lint
npm run typecheck
npm test

npx playwright install chromium
npx --yes firebase-tools@15.38.1 emulators:exec --project demo-arukeru --only auth,firestore "FIREBASE_TEST_EMULATORS=1 npm run test:e2e"
```

<br />

## CI/CD

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) にて、`dev`・`main` への push と Pull Request で下記を自動実行します。

| ステップ   | 内容                                                               |
| ---------- | ------------------------------------------------------------------ |
| 整形       | `npm run format:check`（Prettier）                                 |
| 静的解析   | `npm run lint`（ESLint）、`npm run typecheck`（TypeScript）        |
| 単体テスト | `npm test`（Vitest。Flutter 版との計算結果の一致を含む）           |
| ビルド     | `npm run build`（静的出力）                                        |
| E2E テスト | Playwright + Firebase Emulator（ルート検索、設定の引き継ぎと同期） |

E2E テストでは外部 API の応答をテスト用の固定データに差し替え、同じ条件で繰り返し確かめられるようにしています。[`native-preview.yml`](.github/workflows/native-preview.yml) では Android と iOS のビルドを検証します。

実行環境: `ubuntu-latest`

<br />

## 開発体制

| 項目           | 内容                                         |
| -------------- | -------------------------------------------- |
| プロジェクト名 | アルケール（Arukeru）                        |
| 開発期間       | 2024年6月〜（2026年12月に Next.js 版へ移植） |

### メンバー（Flutter 版）

| 名前      | 所属                     | 担当                   |
| --------- | ------------------------ | ---------------------- |
| 山内 敬太 | 九州工業大学             | リーダー・バックエンド |
| 越智 祐仁 | 麻生情報ビジネス専門学校 | フロントエンド         |
| 前畑 遥哉 | 北九州市立大学           | フロントエンド         |
| 藤木 弘也 | 北九州市立大学           | バックエンド           |

Next.js 版への移植と勾配評価の再設計は、山内が一人で行いました。

### 受賞

- 第13回 e-ZUKA スマートアプリコンテスト 2024 トヨタ自動車九州株式会社賞
- 九州アプリチャレンジ・キャラバン 特別賞

<br />

## 今後の展望

- **勾配の可視化**：標高プロファイルや急な区間を、地図やグラフで確認できるようにする。
- **坂の長さと上り下りの評価**：坂が続く距離や累積上昇量、上り坂と下り坂の違いを評価に取り入れる。
- **評価方法の検証**：利用者への聞き取りや現地での確認を通して、評価幅や閾値を見直す。
- **音声案内**：ルート案内を音声でガイドする機能を追加する。
- **口コミ機能**：スポットや経路に関するユーザーレビューを閲覧・投稿できる機能を追加する。
- **避難経路の確保**：ハザードマップを参照しながら、災害時の避難経路を確認できる機能を追加する。
- **ルート履歴の保存**：過去に検索したルートを Firestore に記録し、振り返れるようにする。
- **Android / iOS ストアへのリリース**：Capacitor 版を実機で検証し、一般公開を目指す。

<br />

<p align="center">
  <sub>© Arukeru Project. Built with Next.js, TypeScript, Capacitor & Firebase.</sub>
</p>
