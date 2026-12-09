import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { doc, getDoc, setDoc } from "firebase/firestore";

test("guest preferences persist and the feature screens work", async ({
  page,
}) => {
  await page.route("https://maps.googleapis.com/maps/api/js?**", (route) =>
    route.abort(),
  );
  let retrying = false;
  await page.route(
    "https://www.jma.go.jp/**/targetTimes_N1.json",
    async (route) => {
      if (!retrying) return route.fulfill({ status: 503 });
      await route.fulfill({
        json: [
          { basetime: "20261207230000", validtime: "20261207230000" },
          { basetime: "20261207230500", validtime: "20261207230500" },
        ],
      });
    },
  );
  await page.goto("/");
  await page.getByRole("button", { name: "検索を開く" }).click();
  await page.getByLabel("出発地").fill("新飯塚駅");
  await page.getByRole("button", { name: "検索を閉じる" }).click();
  await page.getByRole("button", { name: "メニュー", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "メニュー", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("表示・検索設定", { exact: true })).toHaveCount(
    0,
  );
  if (process.env.FIREBASE_TEST_EMULATORS !== "1") {
    await expect(
      page.getByRole("heading", { name: "アカウント", exact: true }),
    ).toHaveCount(0);
    await expect(page.getByText("ゲストとして利用中")).toHaveCount(0);
  }

  await page.getByLabel("言語").selectOption("en");
  await page.getByRole("combobox", { name: "Status" }).selectOption("runner");
  await page.getByRole("button", { name: "Tools", exact: true }).click();
  const radar = page.getByRole("button", { name: "Rain radar", exact: true });
  await expect(radar).toHaveText(/^Rain radar\s*›$/);
  const backToTools = page.getByRole("button", { name: "Back to tools" });
  await radar.click();
  await expect(backToTools).toHaveText("←");
  await expect(
    page.getByRole("link", { name: "Japan Meteorological Agency" }),
  ).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Rain radar" })).toBeFocused();
  await expect(page.getByText("Could not retrieve radar data.")).toBeVisible();
  retrying = true;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("slider")).toHaveValue("1");
  await page.getByRole("slider").fill("0");
  await expect(page.getByRole("slider")).toHaveValue("0");
  await backToTools.click();
  await expect(radar).toBeFocused();
  await page.getByRole("button", { name: "Marathon courses" }).click();
  await expect(page.getByText("5.2 km")).toBeVisible();
  await page.getByLabel("Choose a course").selectOption("iizuka_hill");
  await expect(page.getByText("8.7 km")).toBeVisible();
  await backToTools.click();
  await page.getByRole("button", { name: "Calorie calculator" }).click();
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(
    page.getByRole("status", { name: "Estimated calories" }),
  ).toHaveText("110.3 kcal");
  await backToTools.click();
  await page.getByRole("button", { name: "Back to menu" }).click();
  await expect(page.getByLabel("Language")).toBeVisible();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page.getByLabel("Origin")).toHaveValue("新飯塚駅");
  await page.reload();
  await page.getByRole("button", { name: "Open search" }).click();
  await expect(page.getByLabel("Origin")).toHaveValue("");
  await page.getByRole("button", { name: "Close search" }).click();
  await page.getByRole("button", { name: "Status", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Runner" })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("Firebase Emulator", () => {
  test.skip(
    process.env.FIREBASE_TEST_EMULATORS !== "1",
    "Requires Auth and Firestore emulators",
  );

  test("copies settings on signup and restores account settings in a separate browser context", async ({
    page,
    browser,
  }) => {
    const email = `arukeru-${randomUUID()}@example.com`;
    const password = "test-password";
    await page.route("https://maps.googleapis.com/maps/api/js?**", (route) =>
      route.abort(),
    );
    await page.goto("/");
    await page.getByRole("button", { name: "検索を開く" }).click();
    await page.getByLabel("出発地").fill("新飯塚駅");
    await page.getByRole("button", { name: "検索を閉じる" }).click();
    await page.getByRole("button", { name: "メニュー", exact: true }).click();
    await page.getByLabel("言語").selectOption("en");
    await page.getByRole("combobox", { name: "Status" }).selectOption("runner");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.getByLabel("Name", { exact: true }).fill("Arukeru");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password").fill(password);
    await page.getByRole("button", { name: "Register" }).click();
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue(
      "runner",
    );
    await page.getByRole("combobox", { name: "Status" }).selectOption("senior");
    await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue(
      "senior",
    );

    const other = await browser.newContext();
    try {
      const second = await other.newPage();
      await second.route(
        "https://maps.googleapis.com/maps/api/js?**",
        (route) => route.abort(),
      );
      await second.goto("/");
      await second
        .getByRole("button", { name: "メニュー", exact: true })
        .click();
      await second.getByLabel("メールアドレス").fill(email);
      await second.getByLabel("パスワード", { exact: true }).fill(password);
      await second
        .getByRole("button", { name: "ログイン", exact: true })
        .click();
      await expect(
        second.getByRole("combobox", { name: "Status" }),
      ).toHaveValue("senior");
      await second.getByLabel("Language").selectOption("ko");
      await expect(page.locator("html")).toHaveAttribute("lang", "ko");
      await page.getByRole("button", { name: "로그아웃" }).click();
      await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue(
        "runner",
      );
      await page.getByRole("button", { name: "Home", exact: true }).click();
      await expect(page.getByLabel("Origin")).toHaveValue("新飯塚駅");
    } finally {
      await other.close();
    }
  });

  test("retries only the settings transfer after signup succeeds", async ({
    page,
  }) => {
    const email = `arukeru-${randomUUID()}@example.com`;
    const password = "test-password";
    const projectId = "demo-arukeru";
    const firestore = { host: "127.0.0.1", port: 8789 };
    const rules = readFileSync("firestore.rules", "utf8");
    const denyWrites = rules.replace(
      "allow create, update: if isOwner()",
      "allow create, update: if false && isOwner()",
    );
    async function loadRules(rules: string) {
      return initializeTestEnvironment({
        projectId,
        firestore: { ...firestore, rules },
      });
    }
    const denied = await loadRules(denyWrites);
    let signupRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("accounts:signUp")) signupRequests += 1;
    });
    try {
      await page.route("https://maps.googleapis.com/maps/api/js?**", (route) =>
        route.abort(),
      );
      await page.goto("/");
      await page.getByRole("button", { name: "メニュー", exact: true }).click();
      await page.getByLabel("言語").selectOption("en");
      await page
        .getByRole("combobox", { name: "Status" })
        .selectOption("runner");
      await page.getByRole("button", { name: "Create account" }).click();
      await page.getByLabel("Name", { exact: true }).fill("Arukeru");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByLabel("Confirm password").fill(password);
      const signup = page.waitForResponse((response) =>
        response.url().includes("accounts:signUp"),
      );
      await page.getByRole("button", { name: "Register" }).click();
      const response = await signup;
      expect(response.ok()).toBe(true);
      const { localId } = await response.json();
      const transferError = page.getByRole("alert").filter({
        hasText: /couldn’t transfer your settings|設定を引き継げませんでした/,
      });
      const retry = page.getByRole("button", {
        name: /Retry settings transfer|設定の引き継ぎを再試行/,
      });
      await expect(page.getByText(email)).toBeVisible();
      await expect(transferError).toBeVisible();
      await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue(
        "runner",
      );

      await page.reload();
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await expect(transferError).toBeVisible();
      await expect(retry).toBeEnabled();

      const restored = await loadRules(rules);
      try {
        const reference = doc(
          restored.authenticatedContext(localId).firestore(),
          "arukeruSettings",
          localId,
        );
        expect((await getDoc(reference)).exists()).toBe(false);
        // Preserve a preference changed from another session before the retry.
        await setDoc(reference, { status: "senior" });
        await retry.click();
        await expect(transferError).toHaveCount(0);
        await expect(retry).toHaveCount(0);
        await expect(page.getByText(email)).toBeVisible();
        await expect(
          page.getByRole("combobox", { name: "Status" }),
        ).toHaveValue("senior");
        expect((await getDoc(reference)).data()).toEqual({
          language: "en",
          status: "senior",
        });
        expect(signupRequests).toBe(1);
      } finally {
        await restored.cleanup();
      }
    } finally {
      const restored = await loadRules(rules);
      await restored.cleanup();
      await denied.cleanup();
    }
  });

  test("protects settings by UID and rejects invalid or additional fields", async () => {
    const env = await initializeTestEnvironment({
      projectId: "demo-arukeru",
      firestore: { host: "127.0.0.1", port: 8789 },
    });
    try {
      const uid = randomUUID();
      const owner = doc(
        env.authenticatedContext(uid).firestore(),
        "arukeruSettings",
        uid,
      );
      const other = doc(
        env.authenticatedContext(randomUUID()).firestore(),
        "arukeruSettings",
        uid,
      );
      const guest = doc(
        env.unauthenticatedContext().firestore(),
        "arukeruSettings",
        uid,
      );
      await assertSucceeds(setDoc(owner, { language: "ja", status: "walker" }));
      await assertSucceeds(getDoc(owner));
      await assertFails(getDoc(other));
      await assertFails(getDoc(guest));
      await assertFails(setDoc(other, { language: "ko" }));
      await assertFails(setDoc(owner, { language: "fr" }));
      await assertFails(setDoc(owner, { language: "ja", route: [] }));
    } finally {
      await env.cleanup();
    }
  });
});
