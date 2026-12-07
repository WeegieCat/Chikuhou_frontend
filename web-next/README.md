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
