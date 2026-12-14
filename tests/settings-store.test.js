import { describe, expect, it } from "vitest";
import { CONFIG } from "../constants.js";
import {
  loadSettings,
  normalizeSettings,
  saveSettings,
} from "../modules/settings-store.js";

const createStorageMock = (initial = {}) => {
  const store = { ...initial };
  let shouldFailGet = false;
  let shouldFailSet = false;

  return {
    store,
    failGet() {
      shouldFailGet = true;
    },
    failSet() {
      shouldFailSet = true;
    },
    get(keys, cb) {
      if (shouldFailGet) {
        global.chrome.runtime.lastError = { message: "Storage get failed" };
        cb({});
        global.chrome.runtime.lastError = null;
        return;
      }

      if (Array.isArray(keys)) {
        const result = {};
        keys.forEach((key) => {
          if (Object.prototype.hasOwnProperty.call(store, key)) {
            result[key] = store[key];
          }
        });
        cb(result);
        return;
      }
      cb({ ...store });
    },
    set(values, cb) {
      if (shouldFailSet) {
        global.chrome.runtime.lastError = { message: "Storage set failed" };
        cb?.();
        global.chrome.runtime.lastError = null;
        return;
      }

      Object.assign(store, values);
      if (cb) cb();
    },
  };
};

const withStorage = async (initial, testFn) => {
  const storage = createStorageMock(initial);
  global.chrome = {
    runtime: {
      lastError: null,
    },
    storage: {
      local: storage,
    },
  };
  try {
    await testFn(storage.store, storage);
  } finally {
    delete global.chrome;
  }
};

describe("settings store", () => {
  it("loads defaults when storage is empty", async () => {
    await withStorage({}, async () => {
      const settings = await loadSettings();

      expect(settings).toMatchObject({
        provider: CONFIG.DEFAULTS.provider,
        model: CONFIG.DEFAULTS.model,
        apiKey: "",
        summaryLength: CONFIG.DEFAULTS.summaryLength,
        summaryFormat: CONFIG.DEFAULTS.summaryFormat,
        youtubeTranscriptMode: CONFIG.DEFAULTS.youtubeTranscriptMode,
      });
    });
  });

  it("normalizes invalid model to provider default", () => {
    const normalized = normalizeSettings({
      provider: "openai",
      model: "invalid-model",
    });

    const firstModel = Object.keys(CONFIG.LLM_PROVIDERS.OPENAI.models)[0];
    expect(normalized.model).toBe(firstModel);
  });

  it("uses non-reasoning as the grok provider default", () => {
    const normalized = normalizeSettings({
      provider: "grok",
      model: "invalid-model",
    });

    expect(normalized.model).toBe("grok-4.20-non-reasoning");
  });

  it.each([
    ["openai", "gpt-6.1-sol", "gpt-6-luna"],
    ["openai", "gpt-5.6-luna", "gpt-6-luna"],
    ["openai", "gpt-5-nano", "gpt-6-luna"],
    ["openai", "gpt-5.4-nano", "gpt-6-luna"],
    ["anthropic", "claude-haiku-4-5", "claude-haiku-5-5"],
    ["gemini", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"],
    ["gemini", "gemini-3.5-flash", "gemini-3.5-flash-lite"],
    ["grok", "grok-4.3", "grok-4.20-non-reasoning"],
  ])(
    "migrates removed %s models while preserving settings",
    (provider, model, expected) => {
      expect(
        normalizeSettings({
          provider,
          model,
          apiKey: "test-key",
          summaryFormat: "bullets",
        }),
      ).toMatchObject({
        provider,
        model: expected,
        apiKey: "test-key",
        summaryFormat: "bullets",
      });
    },
  );

  it.each([
    ["openai", "gpt-6.1-terra"],
    ["openai", "gpt-6.2-sol"],
    ["anthropic", "claude-sonnet-5-5"],
    ["gemini", "gemini-4-hydrogen"],
    ["grok", "grok-4.7"],
  ])(
    "keeps a saved %s step-up model (%s) instead of replacing it with the default",
    (provider, model) => {
      expect(normalizeSettings({ provider, model }).model).toBe(model);
    },
  );

  it("defaults Gemini to Gemini 3.5 Flash-Lite when no model is saved", () => {
    expect(normalizeSettings({ provider: "gemini" }).model).toBe(
      "gemini-3.5-flash-lite",
    );
  });

  it("merges and saves settings by default", async () => {
    await withStorage(
      {
        provider: "openai",
        model: "gpt-6-luna",
        apiKey: "sk-test",
      },
      async (store) => {
        await saveSettings({ summaryFormat: "bullets" });

        expect(store).toMatchObject({
          provider: "openai",
          model: "gpt-6-luna",
          apiKey: "sk-test",
          summaryFormat: "bullets",
        });
      },
    );
  });

  it("overwrites when merge is false", async () => {
    await withStorage(
      {
        provider: "openai",
        model: "gpt-6-luna",
        apiKey: "sk-test",
      },
      async (store) => {
        await saveSettings(
          {
            provider: "grok",
            model: "grok-4.20-non-reasoning",
            apiKey: "xai-test",
          },
          { merge: false },
        );

        expect(store).toMatchObject({
          provider: "grok",
          model: "grok-4.20-non-reasoning",
          apiKey: "xai-test",
        });
      },
    );
  });

  it("rejects when settings cannot be loaded", async () => {
    await withStorage({}, async (_, storage) => {
      storage.failGet();

      await expect(loadSettings()).rejects.toThrow("Storage get failed");
    });
  });

  it("rejects when settings cannot be saved", async () => {
    await withStorage({}, async (_, storage) => {
      storage.failSet();

      await expect(
        saveSettings({
          provider: "openai",
          model: "gpt-6-luna",
          apiKey: "sk-test",
        }),
      ).rejects.toThrow("Storage set failed");
    });
  });
});
