import { App, LogLevel } from "@slack/bolt";

import type { Config } from "./config.js";
import type { SumoScreenshotter } from "./screenshot.js";
import { collectSlackMessageText } from "./slack-message.js";
import { extractSumoUrls } from "./sumo-links.js";
import { WorkQueue } from "./work-queue.js";

const DEDUPE_TTL_MS = 24 * 60 * 60 * 1_000;

export function createBot(
  config: Config,
  screenshotter: SumoScreenshotter,
): App {
  const app = new App({
    token: config.slackBotToken,
    appToken: config.slackAppToken,
    socketMode: true,
    logLevel: LogLevel.INFO,
  });
  const queue = new WorkQueue(config.maxConcurrentCaptures);
  const processed = new Map<string, number>();

  app.message(async ({ message, client, logger }) => {
    if (
      !("channel" in message) ||
      !("ts" in message) ||
      (message.subtype &&
        !["bot_message", "file_share", "thread_broadcast"].includes(message.subtype))
    ) {
      return;
    }

    if (
      config.slackAllowedChannels.size > 0 &&
      !config.slackAllowedChannels.has(message.channel)
    ) {
      return;
    }

    const messageText = collectSlackMessageText(message);
    const urls = extractSumoUrls(messageText, config.sumoAllowedHosts);
    if (urls.length === 0) return;

    const threadTs =
      "thread_ts" in message && typeof message.thread_ts === "string"
        ? message.thread_ts
        : message.ts;

    for (const [index, url] of urls.entries()) {
      const dedupeKey = `${message.channel}:${message.ts}:${url}`;
      const previous = processed.get(dedupeKey);
      if (previous && Date.now() - previous < DEDUPE_TTL_MS) continue;
      processed.set(dedupeKey, Date.now());
      removeExpiredKeys(processed);

      void queue
        .run(async () => {
          const result = await screenshotter.capture(url);
          const timestamp = new Date().toISOString().replaceAll(":", "-");
          await client.files.uploadV2({
            channel_id: message.channel,
            thread_ts: threadTs,
            file: result.image,
            filename: `sumo-logs-${timestamp}-${index + 1}.png`,
            title: `Sumo Logic logs — ${config.sumoSearchStart} to ${config.sumoSearchEnd}`,
            alt_text: `Native Sumo Logic log-search screenshot for ${config.sumoSearchStart} to ${config.sumoSearchEnd}`,
            initial_comment:
              `:mag: *Sumo Logic screenshot* · ${config.sumoSearchStart} to ${config.sumoSearchEnd}\n` +
              `_Captured directly from the Sumo Logic UI; no AI analysis applied._`,
          });
        })
        .catch(async (error: unknown) => {
          logger.error("Sumo screenshot capture failed", error);
          processed.delete(dedupeKey);
          await client.chat
            .postMessage({
              channel: message.channel,
              thread_ts: threadTs,
              text:
                ":warning: I couldn't capture the Sumo Logic screenshot. " +
                "The saved Sumo session may have expired, the query may have timed out, " +
                "or the link may require different permissions.",
            })
            .catch((postError: unknown) =>
              logger.error("Failed to post capture error to Slack", postError),
            );
        });
    }
  });

  return app;
}

function removeExpiredKeys(processed: Map<string, number>): void {
  const cutoff = Date.now() - DEDUPE_TTL_MS;
  for (const [key, timestamp] of processed) {
    if (timestamp < cutoff) processed.delete(key);
  }
}
