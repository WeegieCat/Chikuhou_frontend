import { expect, test } from "@playwright/test";

test("shows one route and keeps the previous result after a failed search", async ({
  page,
}) => {
  await page.route("https://maps.googleapis.com/maps/api/js?**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
        (() => {
        const namespace = window.google.maps;
        const coordinate = (lat, lng) => ({ lat: () => lat, lng: () => lng });
        class Map {
          constructor(element) { this.element = element; element.dataset.testid = "maps-ready"; }
          fitBounds() {}
        }
        class Polyline {
          constructor({ map, path }) {
            this.line = document.createElement("span");
            this.line.dataset.testid = "map-route-line";
            this.line.dataset.midLatitude = String(path[1].lat);
            map.element.append(this.line);
          }
          setMap() { this.line.remove(); }
        }
        class LatLngBounds { extend() {} }
        class Geocoder {
          async geocode({ address }) {
            if (address === "通信失敗") throw new Error("Fixture network failure");
            if (address === "遅い地点") return new Promise(resolve => {
              window.finishDelayedGeocode = () => resolve({
                results: [{ geometry: { location: coordinate(0, 0.002) } }]
              });
            });
            return { results: address === "見つからない地点" ? [] : [
              { geometry: { location: coordinate(0, address === "博多駅" ? 0 : 0.002) } },
            ] };
          }
        }
        class DirectionsService {
          route(_request, callback) {
            callback({ routes: [0, 0.001].map((middle, index) => ({
              overview_path: [coordinate(0, 0), coordinate(middle, 0.001), coordinate(0, 0.002)],
              legs: [{ distance: { value: index ? 320 : 220 }, duration: { value: index ? 360 : 240 } }],
              warnings: [], copyrights: "Fixture maps",
            })) }, "OK");
          }
        }
        class ElevationService {
          async getElevationForLocations({ locations }) {
            const hill = locations.some(({ lat }) => lat > 0);
            return { results: locations.map(({ lng }) => ({
              elevation: hill ? 20000 * Math.min(lng, 0.002 - lng) : 0,
            })) };
          }
        }
        namespace.LatLngBounds = LatLngBounds;
        const libraries = { maps: { Map, Polyline }, geocoding: { Geocoder }, routes: {
          DirectionsService, TravelMode: { WALKING: "WALKING", BICYCLING: "BICYCLING" },
        }, elevation: { ElevationService } };
        namespace.importLibrary = async (name) => libraries[name];
        namespace.__ib__();
        })();
      `,
    }),
  );

  await page.clock.install();
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "メインメニュー" });
  await expect(nav.getByRole("button")).toHaveText([
    "メニュー",
    "サブ機能",
    "ホーム",
    "ステータス",
  ]);
  await expect(nav.getByRole("button", { name: "ホーム" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByLabel("出発地")).toBeHidden();
  await expect(page.getByTestId("maps-ready")).toBeAttached();
  const openSearch = page.getByRole("button", { name: "検索を開く" });
  await expect(openSearch).toHaveText("↓");
  await openSearch.click();
  const dialog = page.getByRole("dialog", { name: "複数ルート検索" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(page.getByText("出発地を入力してください。")).toBeVisible();
  await expect(page.getByText("目的地を入力してください。")).toBeVisible();
  await page.getByLabel("出発地").fill("博多駅");
  await page.getByLabel("目的地").fill("大濠公園");
  await page.getByRole("button", { name: "ルート検索" }).click();

  const route = page.getByRole("dialog", { name: "ルート詳細" });
  const openDetails = page.getByRole("button", { name: "ルート詳細" });
  const closeDetails = page.getByRole("button", { name: "詳細を閉じる" });
  const line = page.getByTestId("map-route-line");
  const failure = page
    .getByRole("alert")
    .filter({ hasText: "検索に失敗しました" });
  await expect(dialog).toBeHidden();
  await expect(line).toHaveCount(1);
  await openDetails.click();
  await expect(route).toContainText("220 m");
  await expect(route).toContainText("4 分");
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute("data-mid-latitude", "0");
  await expect(
    page.getByRole("img", { name: "ルートに沿った区間勾配（パーセント）" }),
  ).toBeVisible();
  await closeDetails.click();
  await expect(line).toHaveCount(1);

  await openSearch.click();
  await expect(dialog.getByText("推奨ルート")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(openSearch).toBeFocused();
  await page.getByRole("button", { name: "メニュー", exact: true }).click();
  await page.getByRole("button", { name: "ホーム", exact: true }).click();
  await openSearch.click();
  await expect(page.getByLabel("出発地")).toHaveValue("博多駅");
  await expect(page.getByLabel("目的地")).toHaveValue("大濠公園");
  await expect(route).toBeHidden();
  await expect(line).toHaveCount(1);
  await page.getByRole("button", { name: "検索を閉じる" }).click();
  await nav.getByRole("button", { name: "ステータス" }).click();
  await expect(page.getByRole("heading", { name: "ステータス" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "ウォーカー" })).toBeChecked();
  await page.getByRole("radio", { name: "ランナー" }).check();
  await expect(page.getByRole("radio", { name: "ランナー" })).toBeChecked();
  await expect(
    page.getByRole("radio", { name: "ウォーカー" }),
  ).not.toBeChecked();
  await nav.getByRole("button", { name: "ホーム" }).click();
  await openDetails.click();
  await expect(route).toContainText("ウォーカーで検索");
  await closeDetails.click();
  await openSearch.click();
  await page.getByLabel("目的地").fill("見つからない地点");
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(failure).toContainText("目的地が見つかりませんでした。");
  await expect(page.getByLabel("目的地")).toHaveValue("見つからない地点");
  await expect(line).toHaveAttribute("data-mid-latitude", "0");
  await expect(line).toHaveCount(1);

  await page.getByLabel("目的地").fill("大濠公園");
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(dialog).toBeHidden();
  await openDetails.click();
  await expect(route).toContainText("ランナーで検索");
  await expect(route).toContainText("320 m");
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute("data-mid-latitude", "0.001");
  await expect(failure).toHaveCount(0);

  await closeDetails.click();
  await openSearch.click();
  await page.getByLabel("目的地").fill("通信失敗");
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(failure).toContainText("通信に失敗しました。");
  await expect(line).toHaveAttribute("data-mid-latitude", "0.001");

  await page.getByLabel("目的地").fill("遅い地点");
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(page.getByRole("button", { name: "検索中…" })).toBeDisabled();
  await page.waitForFunction(() => Reflect.has(window, "finishDelayedGeocode"));
  await page.clock.runFor(10_100);
  await expect(failure).toContainText("通信がタイムアウトしました。");
  await expect(page.getByLabel("目的地")).toHaveValue("遅い地点");
  await expect(line).toHaveAttribute("data-mid-latitude", "0.001");

  await page.getByLabel("目的地").fill("福岡城跡");
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(dialog).toBeHidden();
  await openDetails.click();
  await expect(route).toContainText("福岡城跡");
  await page.evaluate(() => Reflect.get(window, "finishDelayedGeocode")());
  await page.clock.runFor(1000);
  await expect(route).toContainText("福岡城跡");
  await expect(failure).toHaveCount(0);
  await expect(line).toHaveCount(1);

  await closeDetails.click();
  await nav.getByRole("button", { name: "ステータス" }).click();
  await page.getByRole("radio", { name: "シニア" }).check();
  await nav.getByRole("button", { name: "ホーム" }).click();
  await openSearch.click();
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(dialog).toBeHidden();
  await openDetails.click();
  await expect(route).toContainText("シニアで検索");
  await expect(route).toContainText(/勾配の評価幅は25 m\s*と50 m/);
  await expect(route).toContainText("220 m");
  await expect(line).toHaveCount(1);
});
