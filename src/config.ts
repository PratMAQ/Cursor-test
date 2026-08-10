import { z } from "zod";

const positiveInteger = z.coerce.number().int().positive();

const envSchema = z.object({
  SLACK_BOT_TOKEN: z.string().startsWith("xoxb-"),
  SLACK_APP_TOKEN: z.string().startsWith("xapp-"),
  SUMO_ALLOWED_HOSTS: z.string().min(1),
  SUMO_STORAGE_STATE_PATH: z.string().min(1),
  SUMO_SEARCH_START: z.string().default("-3h"),
  SUMO_SEARCH_END: z.string().default("now"),
  SUMO_PAGE_TIMEOUT_MS: positiveInteger.default(120_000),
  SUMO_RESULTS_SELECTOR: z.string().optional(),
  SUMO_SCREENSHOT_SELECTOR: z.string().optional(),
  SLACK_ALLOWED_CHANNELS: z.string().optional(),
  MAX_CONCURRENT_CAPTURES: positiveInteger.default(2),
});

export type Config = ReturnType<typeof loadConfig>;

function csv(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = envSchema.parse(env);

  return {
    slackBotToken: parsed.SLACK_BOT_TOKEN,
    slackAppToken: parsed.SLACK_APP_TOKEN,
    sumoAllowedHosts: csv(parsed.SUMO_ALLOWED_HOSTS),
    sumoStorageStatePath: parsed.SUMO_STORAGE_STATE_PATH,
    sumoSearchStart: parsed.SUMO_SEARCH_START,
    sumoSearchEnd: parsed.SUMO_SEARCH_END,
    sumoPageTimeoutMs: parsed.SUMO_PAGE_TIMEOUT_MS,
    sumoResultsSelector: parsed.SUMO_RESULTS_SELECTOR || undefined,
    sumoScreenshotSelector: parsed.SUMO_SCREENSHOT_SELECTOR || undefined,
    slackAllowedChannels: csv(parsed.SLACK_ALLOWED_CHANNELS),
    maxConcurrentCaptures: parsed.MAX_CONCURRENT_CAPTURES,
  };
}
