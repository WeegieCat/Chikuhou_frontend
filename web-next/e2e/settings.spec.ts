import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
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
  await page.getByLabel("出発地").fill("新飯塚駅");
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await page.getByLabel("言語").selectOption("en");
  await page.getByRole("combobox", { name: "Status" }).selectOption("runner");
  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Rain radar" }).click();
  await expect(page.getByText("Could not retrieve radar data.")).toBeVisible();
  retrying = true;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("slider")).toHaveValue("1");
  await page.getByRole("slider").fill("0");
  await expect(page.getByRole("slider")).toHaveValue("0");
  await page.getByRole("button", { name: "Marathon courses" }).click();
  await expect(page.getByText("5.2 km")).toBeVisible();
  await page.getByLabel("Choose a course").selectOption("iizuka_hill");
  await expect(page.getByText("8.7 km")).toBeVisible();
  await page.getByRole("button", { name: "Calorie calculator" }).click();
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "110.3 kcal" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search screen" }).click();
  await expect(page.getByLabel("Origin")).toHaveValue("新飯塚駅");
  await page.reload();
  await expect(page.getByLabel("Origin")).toHaveValue("");
  await expect(page.getByRole("combobox", { name: "Status" })).toHaveValue(
    "runner",
  );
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
    await page.getByLabel("出発地").fill("新飯塚駅");
    await page.getByRole("button", { name: "設定", exact: true }).click();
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
      await second.getByRole("button", { name: "設定", exact: true }).click();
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
      await page.getByRole("button", { name: "Search screen" }).click();
      await expect(page.getByLabel("Origin")).toHaveValue("新飯塚駅");
    } finally {
      await other.close();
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
