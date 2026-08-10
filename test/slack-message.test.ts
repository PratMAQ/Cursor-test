import { describe, expect, it } from "vitest";

import { collectSlackMessageText } from "../src/slack-message.js";

describe("collectSlackMessageText", () => {
  it("collects URLs from bot attachments and Block Kit text", () => {
    const message = {
      text: "Alert",
      attachments: [
        {
          fallback: "Open https://service.sumologic.com/search/fallback",
          blocks: [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: "<https://service.sumologic.com/search/block|ErrorLogs>",
              },
            },
          ],
        },
      ],
    };

    const text = collectSlackMessageText(message);
    expect(text).toContain("search/fallback");
    expect(text).toContain("search/block");
  });
});
