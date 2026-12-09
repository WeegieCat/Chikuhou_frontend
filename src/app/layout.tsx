import "@fontsource-variable/noto-sans-jp";
import "./style.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorker } from "./service-worker";

export const metadata: Metadata = {
  title: "Arukeru（アルケール）",
  description: "坂の緩やかさでルートを選べる歩行者向けの地図アプリ",
  applicationName: "アルケール",
  appleWebApp: {
    capable: true,
    title: "アルケール",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = { themeColor: "#20891f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
