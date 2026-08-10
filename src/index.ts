import { createBot } from "./bot.js";
import { loadConfig } from "./config.js";
import { SumoScreenshotter } from "./screenshot.js";

const config = loadConfig();
const screenshotter = new SumoScreenshotter(config);
const app = createBot(config, screenshotter);

async function shutdown(signal: string): Promise<void> {
  console.info(`Received ${signal}; shutting down`);
  await Promise.allSettled([app.stop(), screenshotter.close()]);
  process.exit(0);
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

await app.start();
console.info("Sumo screenshot bot is running in Socket Mode");
