# Arukeru Web

Node.js 24 を使用する。

1. `npm ci` で依存関係をインストールする。
2. `.env.example` を `.env.local` にコピーし、ブラウザ用 Google Maps API キーを設定する。Google Maps JavaScript API、Geocoding API、Directions API (Legacy)、Elevation API に対応したプロジェクトを使い、ブラウザキーを利用するサイトと API に制限する。
3. `npm run dev` で検索画面を起動する。静的配信用の出力は `npm run build` で `out/` に生成される。ブラウザ用キーはビルド時にも設定する。

`npm test` は計算の単体テストを実行する。`npx playwright install chromium` の後に `npm run test:e2e` を実行すると、外部 API をテスト用レスポンスに差し替えて検索画面を検証できる。

## 認証と設定同期

Firebase 未設定の環境でも、ゲストは検索とサブ機能を使える。ゲストの言語とステータスはこのブラウザに保存する。アカウントの設定は `arukeruSettings/{uid}` に保存し、別端末でも復元する。

ローカルで認証と同期を検証するには、Java を用意して `web-next` で次を実行する。

```sh
npx --yes firebase-tools@15.38.1 emulators:start --project demo-arukeru --only auth,firestore
```

手動で試す場合は `.env.local` の `NEXT_PUBLIC_FIREBASE_USE_EMULATORS` を `1` にしてから開発サーバーを起動する。自動検証は、エミュレーターを起動した状態で `FIREBASE_TEST_EMULATORS=1 npm run test:e2e` を実行する。

本番では Firebase Web アプリの公開クライアント設定を `.env.example` にある Firebase 変数に指定し、Email/Password 認証を有効にする。Firestore の既存ルールに `firestore.rules` の設定用ルールを統合する。既存のルール全体を上書きする必要はない。

## Capacitor の地図表示を検証する

Android Studio と JDK 21 がある環境で Android、macOS と Xcode がある環境で iOS を実行する。検証用アプリ ID は `com.weegiecat.arukeru.preview`。生成先は `web-next/android` と `web-next/ios`。

```sh
npm ci
npm run build
npx cap add android
npx cap add ios --packagemanager SPM
npx cap sync
```

各プラットフォームの追加は初回のみ。対象 OS のプロジェクトだけを追加してもよい。以降は Web 版を変更したら再ビルドして同期し、`npx cap open android` または `npx cap open ios` で起動する。地図の表示後、ルート検索から線と勾配グラフが表示されることを確認する。

同梱した Web 版の地図が Maps キーのウェブサイト制限により拒否された場合は、キーで許可済みの検証用 HTTPS サイトをネイティブ WebView から開き、表示を切り分ける。たとえば `ARUKERU_NATIVE_PREVIEW_URL=https://preview.example.com npx cap sync android` を実行してから検証ビルドを起動する。環境変数を外して再度同期すると、同梱した静的ファイルを使う設定に戻る。HTTPS サイトでの検証結果と同梱版の検証結果は別々に記録する。
