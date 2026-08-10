import { createInterface } from "node:readline/promises";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { chromium } from "playwright";

const loginUrl = process.env.SUMO_LOGIN_URL;
const outputPath = resolve(
  process.env.SUMO_STORAGE_STATE_PATH ?? "./secrets/sumo-storage-state.json",
);

if (!loginUrl) {
  throw new Error(
    "Set SUMO_LOGIN_URL to your organization's Sumo Logic login or search URL",
  );
}

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const page = await context.newPage();
const prompt = createInterface({ input: process.stdin, output: process.stdout });

try {
  await page.goto(loginUrl, { waitUntil: "domcontentloaded" });
  await prompt.question(
    "Complete Sumo/SSO/MFA login in the browser, open a log search, then press Enter here...",
  );
  await mkdir(dirname(outputPath), { recursive: true });
  await context.storageState({ path: outputPath, indexedDB: true });
  console.info(`Saved authenticated Sumo browser state to ${outputPath}`);
} finally {
  prompt.close();
  await browser.close();
}
