import { afterEach, describe, expect, it, vi } from "vitest";
import SummaryCache from "../cache.js";
import { CONFIG } from "../constants.js";

describe("summary cache", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reuses a summary without storing the API key or full URL", async () => {
    const entries = {};
    const session = {
      set(values, done) {
        Object.assign(entries, values);
        done();
      },
      get([key], done) {
        done({ [key]: entries[key] });
      },
    };
    vi.stubGlobal("chrome", { storage: { session }, runtime: {} });

    const cache = new SummaryCache();
    const url = "https://example.com/article?private=123";
    const settings = { ...CONFIG.DEFAULTS, apiKey: "test-key" };
    await cache.set(url, settings, "A short summary");

    expect(Object.values(entries)).toEqual([
      { summary: "A short summary", timestamp: expect.any(Number) },
    ]);
    expect(JSON.stringify(entries)).not.toContain(settings.apiKey);
    expect(JSON.stringify(entries)).not.toContain(url);
    expect((await cache.get(url, settings)).summary).toBe("A short summary");
    expect(
      await cache.get(url, { ...settings, summaryLength: "BRIEF" }),
    ).toBeNull();
  });
});
