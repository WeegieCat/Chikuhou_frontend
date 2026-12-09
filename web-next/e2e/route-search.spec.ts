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
          getRenderingType() { return this.element.dataset.renderingType ?? "RASTER"; }
          addListener(event, handler) {
            this.element.addEventListener(event, handler);
            return { remove: () => this.element.removeEventListener(event, handler) };
          }
          setRenderingType(type) {
            if (type === "VECTOR") {
              if (this.element.dataset.rejectVector) return;
              setTimeout(() => {
                this.element.dataset.renderingType = type;
                this.element.dispatchEvent(new Event("renderingtype_changed"));
              }, 50);
            } else {
              this.element.dataset.renderingType = type;
            }
          }
          moveCamera({ tilt }) { this.element.dataset.tilt = String(tilt); }
        }
        class WebGLOverlayView {
          setMap(map) {
            if (!map) { this.onRemove?.(); return; }
            this.onDraw({ transformer: {
              fromLatLngAltitude({ lat, lng, altitude }) {
                const matrix = new Float64Array(16);
                matrix[12] = lng * 500 - 0.5;
                matrix[13] = lat * 200 + altitude / 100;
                matrix[15] = 1;
                map.element.dataset.maxAltitude = String(
                  Math.max(altitude, Number(map.element.dataset.maxAltitude ?? 0)),
                );
                return matrix;
              },
            } });
          }
        }
        class Polyline {
          constructor({ map, path }) {
            this.line = document.createElement("span");
            this.line.dataset.testid = "map-route-line";
            this.line.style.cssText = "position:absolute;top:50%;left:50%;width:16px;height:16px";
            this.line.dataset.midLatitude = String(path[1].lat);
            map.element.append(this.line);
          }
          addListener(event, handler) {
            this.line.addEventListener(event, handler);
            return { remove: () => this.line.removeEventListener(event, handler) };
          }
          setOptions(options) { for (const key of Object.keys(options)) this.line.dataset[key] = options[key]; }
          get(key) { return Number(this.line.dataset[key]); }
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
              warnings: ["Fixture walking warning"], copyrights: "Fixture maps",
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
        const libraries = { maps: { Map, Polyline, WebGLOverlayView }, geocoding: { Geocoder }, routes: {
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
  await expect(openSearch).toHaveCSS("color", "rgb(34, 96, 63)");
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

  const line = page.getByTestId("map-route-line");
  const failure = page
    .getByRole("alert")
    .filter({ hasText: "検索に失敗しました" });
  await expect(dialog).toBeHidden();
  await expect(line).toHaveCount(1);
  await expect(page.getByRole("button", { name: "ルート詳細" })).toHaveCount(0);
  await expect(page.getByText("Fixture maps")).toHaveCount(0);
  await expect(page.getByText("Fixture walking warning")).toHaveCount(0);
  await expect(line).toHaveAttribute("data-mid-latitude", "0");

  await openSearch.click();
  await expect(dialog.getByText("推奨ルート")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(openSearch).toBeFocused();
  await page.getByRole("button", { name: "メニュー", exact: true }).click();
  await page.getByRole("button", { name: "利用規約" }).click();
  await expect(page.getByRole("heading", { name: "利用規約" })).toBeVisible();
  await expect(page.getByText("Fixture maps")).toBeVisible();
  await expect(page.getByText("Fixture walking warning")).toBeVisible();
  await page.getByRole("button", { name: "設定に戻る" }).click();
  await expect(page.getByLabel("言語")).toBeVisible();
  await page.getByRole("button", { name: "ホーム", exact: true }).click();
  await openSearch.click();
  await expect(page.getByLabel("出発地")).toHaveValue("博多駅");
  await expect(page.getByLabel("目的地")).toHaveValue("大濠公園");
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
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute("data-mid-latitude", "0.001");
  const map = page.getByTestId("maps-ready");
  const elevation = page.locator(".route-elevation-canvas");
  await expect(
    page.getByRole("button", { name: "ルートの高低差" }),
  ).toHaveCount(0);
  await line.hover();
  await expect(line).toHaveAttribute("data-stroke-color", "#16a85c");
  await openSearch.hover();
  await expect(line).toHaveAttribute("data-stroke-color", "#08734b");
  await line.click();
  await page.clock.runFor(100);
  await expect(elevation).toBeVisible();
  await expect(map).toHaveAttribute("data-rendering-type", "VECTOR");
  await expect(map).toHaveAttribute("data-tilt", "60");
  await expect
    .poll(async () => Number(await map.getAttribute("data-max-altitude")))
    .toBeGreaterThan(40);
  await line.click();
  await expect(map).toHaveAttribute("data-tilt", "0");
  await expect(map).toHaveAttribute("data-rendering-type", "RASTER");
  await expect(elevation).toHaveCount(0);
  await map.evaluate((element) => {
    element.dataset.rejectVector = "yes";
  });
  await line.click();
  await page.clock.runFor(4100);
  await expect(
    page.getByText("この端末では立体表示を利用できません。"),
  ).toBeVisible();
  await expect(elevation).toHaveCount(0);

  await expect(failure).toHaveCount(0);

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
  await page.evaluate(() => Reflect.get(window, "finishDelayedGeocode")());
  await page.clock.runFor(1000);
  await expect(failure).toHaveCount(0);
  await expect(line).toHaveCount(1);

  await nav.getByRole("button", { name: "ステータス" }).click();
  await page.getByRole("radio", { name: "シニア" }).check();
  await nav.getByRole("button", { name: "ホーム" }).click();
  await openSearch.click();
  await page.getByRole("button", { name: "ルート検索" }).click();
  await expect(dialog).toBeHidden();
  await expect(line).toHaveAttribute("data-mid-latitude", "0");
  await expect(line).toHaveCount(1);
});
