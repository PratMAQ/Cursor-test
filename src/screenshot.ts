import { access } from "node:fs/promises";
import { chromium, type Browser } from "playwright";

import type { Config } from "./config.js";
import { withTimeRange } from "./sumo-links.js";

const DEFAULT_RESULTS_SELECTOR = [
  '[data-testid*="message"]',
  '[data-test*="message"]',
  '[class*="messages"]',
  '[class*="search-result"]',
].join(",");

export interface CaptureResult {
  image: Buffer;
  capturedUrl: string;
  title: string;
}

export class SumoScreenshotter {
  private browser?: Browser;

  constructor(private readonly config: Config) {}

  async capture(sourceUrl: string): Promise<CaptureResult> {
    await access(this.config.sumoStorageStatePath);
    this.browser ??= await chromium.launch({ headless: true });

    const context = await this.browser.newContext({
      storageState: this.config.sumoStorageStatePath,
      viewport: { width: 1600, height: 1200 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(this.config.sumoPageTimeoutMs);

    try {
      const targetUrl = withTimeRange(
        sourceUrl,
        this.config.sumoSearchStart,
        this.config.sumoSearchEnd,
      );
      await page.goto(targetUrl, {
        waitUntil: "domcontentloaded",
        timeout: this.config.sumoPageTimeoutMs,
      });

      if (
        /login|signin|sso/iu.test(page.url()) ||
        (await page.locator('input[type="password"]').count()) > 0
      ) {
        throw new Error(
          "The saved Sumo session is expired or requires interactive authentication",
        );
      }

      const resultsSelector =
        this.config.sumoResultsSelector ?? DEFAULT_RESULTS_SELECTOR;
      await page
        .locator(resultsSelector)
        .first()
        .waitFor({ state: "visible", timeout: this.config.sumoPageTimeoutMs })
        .catch(async () => {
          // Custom Sumo themes can use different selectors; still capture the
          // rendered page after its network activity settles.
          await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
          await page.waitForTimeout(3_000);
        });

      const target = this.config.sumoScreenshotSelector
        ? page.locator(this.config.sumoScreenshotSelector).first()
        : page;
      const image = await target.screenshot({
        type: "png",
        animations: "disabled",
        caret: "hide",
      });

      return {
        image,
        capturedUrl: page.url(),
        title: await page.title(),
      };
    } finally {
      await context.close();
    }
  }

  async close(): Promise<void> {
    await this.browser?.close();
    this.browser = undefined;
  }
}
