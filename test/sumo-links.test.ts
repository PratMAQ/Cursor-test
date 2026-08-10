import { describe, expect, it } from "vitest";

import {
  extractSumoUrls,
  isAllowedSumoUrl,
  withTimeRange,
} from "../src/sumo-links.js";

const hosts = new Set(["service.sumologic.com", "example.us2.sumologic.com"]);

describe("extractSumoUrls", () => {
  it("extracts Slack-formatted and plain allowlisted links once", () => {
    const text =
      "Errors: <https://service.sumologic.com/ui/#/search/abc|ErrorLogs> " +
      "and https://service.sumologic.com/ui/#/search/abc.";

    expect(extractSumoUrls(text, hosts)).toEqual([
      "https://service.sumologic.com/ui/#/search/abc",
    ]);
  });

  it("rejects lookalike hosts and non-HTTPS links", () => {
    const text =
      "https://service.sumologic.com.evil.example/search " +
      "http://service.sumologic.com/search";

    expect(extractSumoUrls(text, hosts)).toEqual([]);
    expect(
      isAllowedSumoUrl("https://example.us2.sumologic.com/search", hosts),
    ).toBe(true);
  });
});

describe("withTimeRange", () => {
  it("sets the Sumo URL range to the previous three hours", () => {
    const result = new URL(
      withTimeRange(
        "https://service.sumologic.com/log-search/create?query=error",
        "-3h",
        "now",
      ),
    );

    expect(result.searchParams.get("startTime")).toBe("-3h");
    expect(result.searchParams.get("endTime")).toBe("now");
    expect(result.searchParams.get("query")).toBe("error");
  });

  it("also updates hash-routed query parameters", () => {
    const result = new URL(
      withTimeRange(
        "https://service.sumologic.com/ui/#/search?query=error&startTime=-1h",
        "-3h",
        "now",
      ),
    );

    const hashParams = new URLSearchParams(result.hash.split("?")[1]);
    expect(hashParams.get("startTime")).toBe("-3h");
    expect(hashParams.get("endTime")).toBe("now");
  });
});
