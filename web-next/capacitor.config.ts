import type { CapacitorConfig } from "@capacitor/cli";

const preview = process.env.ARUKERU_NATIVE_PREVIEW_URL;
if (preview) {
  const url = new URL(preview);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(
      "ARUKERU_NATIVE_PREVIEW_URL must be an HTTPS URL without credentials.",
    );
  }
}

const config: CapacitorConfig = {
  appId: "com.weegiecat.arukeru.preview",
  appName: "Arukeru Preview",
  webDir: "out",
  ...(preview ? { server: { url: preview } } : {}),
};

export default config;
