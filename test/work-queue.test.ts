import { describe, expect, it } from "vitest";

import { WorkQueue } from "../src/work-queue.js";

describe("WorkQueue", () => {
  it("does not exceed its concurrency limit", async () => {
    const queue = new WorkQueue(2);
    let active = 0;
    let peak = 0;

    const jobs = Array.from({ length: 6 }, () =>
      queue.run(async () => {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active -= 1;
      }),
    );

    await Promise.all(jobs);
    expect(peak).toBe(2);
  });
});
