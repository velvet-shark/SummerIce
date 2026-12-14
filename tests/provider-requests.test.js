import { describe, expect, it } from "vitest";
import { getProviderConfig, validateProviderApiKey } from "../constants.js";

const build = (providerId, model) => {
  const providerConfig = getProviderConfig(providerId);
  return providerConfig.buildRequest({
    prompt: "Summarize this.",
    model,
    maxTokens: 1024,
    providerConfig,
  });
};

describe("provider request builders", () => {
  it("sends reasoning effort and no temperature to OpenAI reasoning models", () => {
    const luna = build("openai", "gpt-6-luna");
    const terra = build("openai", "gpt-6.1-terra");
    const sol = build("openai", "gpt-6.2-sol");

    expect(luna.reasoning_effort).toBe("none");
    expect(luna).not.toHaveProperty("temperature");
    expect(terra.reasoning_effort).toBe("none");
    expect(terra).not.toHaveProperty("temperature");
    expect(sol.reasoning_effort).toBe("low");
    expect(sol).not.toHaveProperty("temperature");
  });

  it("sends output_config effort to Anthropic models", () => {
    const haiku = build("anthropic", "claude-haiku-5-5");
    const sonnet = build("anthropic", "claude-sonnet-5-5");

    expect(haiku.output_config).toEqual({ effort: "low" });
    expect(haiku).not.toHaveProperty("temperature");
    expect(sonnet.output_config).toEqual({ effort: "low" });
    expect(sonnet).not.toHaveProperty("temperature");
  });

  it("configures Gemini 3.5 Flash-Lite and Gemini 4 Hydrogen parameters correctly", () => {
    const flashLite = build("gemini", "gemini-3.5-flash-lite");
    const hydrogen = build("gemini", "gemini-4-hydrogen");

    expect(flashLite.generationConfig).not.toHaveProperty("thinkingConfig");
    expect(flashLite.generationConfig.temperature).toBe(0.7);

    expect(hydrogen.generationConfig.thinkingConfig).toEqual({
      thinkingLevel: "low",
    });
    expect(hydrogen.generationConfig).not.toHaveProperty("temperature");
  });

  it("sends max_completion_tokens and conditional reasoning_effort to Grok models", () => {
    const grok420 = build("grok", "grok-4.20-non-reasoning");
    const grok47 = build("grok", "grok-4.7");

    expect(grok420.max_completion_tokens).toBe(1024);
    expect(grok420).not.toHaveProperty("max_tokens");
    expect(grok420).not.toHaveProperty("reasoning_effort");

    expect(grok47.max_completion_tokens).toBe(1024);
    expect(grok47).not.toHaveProperty("max_tokens");
    expect(grok47.reasoning_effort).toBe("low");
  });
});

describe("gemini api keys", () => {
  it("accepts auth keys and older standard keys", () => {
    expect(validateProviderApiKey("gemini", "AQ.Ab8test-key").ok).toBe(true);
    expect(validateProviderApiKey("gemini", "AIzaSyTestKey").ok).toBe(true);
    expect(validateProviderApiKey("gemini", "sk-not-a-gemini-key").ok).toBe(
      false,
    );
  });

  it("sends the key in a header, not in the URL", () => {
    const providerConfig = getProviderConfig("gemini");
    const apiKey = "AQ.Ab8test-key";

    expect(providerConfig.getHeaders({ apiKey })).toEqual({
      "x-goog-api-key": apiKey,
    });
    expect(
      providerConfig.getApiUrl({
        providerConfig,
        model: "gemini-3.5-flash-lite",
        apiKey,
      }),
    ).not.toContain(apiKey);
  });
});

describe("anthropic response parsing", () => {
  const { parseResponse } = getProviderConfig("anthropic");

  it("skips thinking blocks and returns the text block", () => {
    const data = {
      content: [
        { type: "thinking", thinking: "", signature: "sig" },
        { type: "text", text: "Summary result" },
      ],
    };

    expect(parseResponse(data)).toBe("Summary result");
  });

  it("returns null when no text block is present", () => {
    const data = {
      content: [{ type: "thinking", thinking: "", signature: "sig" }],
    };

    expect(parseResponse(data)).toBeNull();
  });
});

describe("gemini response parsing", () => {
  const { parseResponse } = getProviderConfig("gemini");

  it("skips thought parts and returns the text part", () => {
    const data = {
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "Internal reasoning" },
              { text: "Summary result" },
            ],
          },
        },
      ],
    };

    expect(parseResponse(data)).toBe("Summary result");
  });

  it("returns null when only empty or thought parts are present", () => {
    expect(
      parseResponse({
        candidates: [{ content: { parts: [{ text: "" }] } }],
      }),
    ).toBeNull();
    expect(
      parseResponse({
        candidates: [
          { content: { parts: [{ thought: true, text: "Thinking only" }] } },
        ],
      }),
    ).toBeNull();
  });
});
