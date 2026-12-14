const DEFAULT_SYSTEM_PROMPT =
  "You are a helpful assistant that creates concise, accurate summaries of articles.";

const PROVIDER_REGISTRY = {
  openai: {
    id: "openai",
    name: "OpenAI",
    keyPrefix: "sk-",
    apiUrl: "https://api.openai.com/v1/chat/completions",
    temperature: 0.7,
    ui: {
      description:
        "GPT-6 Luna is the fast, low-cost default for everyday summaries. Choose GPT-6.1 Terra for clear, natural writing without reasoning delay, or GPT-6.2 Sol for denser, technical articles.",
      links: [
        {
          kind: "apiKey",
          text: "OpenAI API Keys",
          url: "https://platform.openai.com/api-keys",
        },
        {
          kind: "signup",
          text: "Sign up for OpenAI",
          url: "https://platform.openai.com/signup",
        },
      ],
    },
    models: {
      "gpt-6-luna": {
        name: "GPT-6 Luna",
        maxTokens: 8192,
        reasoningEffort: "none",
      },
      "gpt-6.1-terra": {
        name: "GPT-6.1 Terra",
        maxTokens: 8192,
        reasoningEffort: "none",
      },
      "gpt-6.2-sol": {
        name: "GPT-6.2 Sol",
        maxTokens: 8192,
        reasoningEffort: "low",
      },
    },
    validateApiKey(apiKey) {
      return apiKey.startsWith(this.keyPrefix);
    },
    buildRequest({ prompt, model, maxTokens, providerConfig }) {
      const requestBody = {
        model,
        max_completion_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      };
      const reasoningEffort = providerConfig.models[model]?.reasoningEffort;
      if (reasoningEffort) {
        requestBody.reasoning_effort = reasoningEffort;
      }
      const temperature = providerConfig.temperature;
      if (!/^gpt-[5-9]/.test(model) && typeof temperature === "number") {
        requestBody.temperature = temperature;
      }
      return requestBody;
    },
    getHeaders({ apiKey }) {
      return {
        Authorization: `Bearer ${apiKey}`,
      };
    },
    getApiUrl({ providerConfig }) {
      return providerConfig.apiUrl;
    },
    parseResponse(data) {
      if (data.choices && data.choices.length > 0) {
        return data.choices[0].message.content;
      }
      return null;
    },
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    keyPrefix: "sk-ant-",
    apiUrl: "https://api.anthropic.com/v1/messages",
    ui: {
      description:
        "Claude Haiku 5.5 is Anthropic's fastest and most affordable model for everyday summaries, with Claude Sonnet 5.5 available as the higher-quality step up.",
      links: [
        {
          kind: "apiKey",
          text: "Anthropic Console",
          url: "https://console.anthropic.com/",
        },
      ],
    },
    models: {
      "claude-haiku-5-5": {
        name: "Claude Haiku 5.5",
        maxTokens: 8192,
        reasoningEffort: "low",
      },
      "claude-sonnet-5-5": {
        name: "Claude Sonnet 5.5",
        maxTokens: 8192,
        reasoningEffort: "low",
      },
    },
    validateApiKey(apiKey) {
      return apiKey.startsWith(this.keyPrefix);
    },
    buildRequest({ prompt, model, maxTokens, providerConfig }) {
      const requestBody = {
        model,
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
        system: DEFAULT_SYSTEM_PROMPT,
      };
      const reasoningEffort = providerConfig.models[model]?.reasoningEffort;
      if (reasoningEffort) {
        requestBody.output_config = { effort: reasoningEffort };
      }
      return requestBody;
    },
    getHeaders({ apiKey }) {
      return {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      };
    },
    getApiUrl({ providerConfig }) {
      return providerConfig.apiUrl;
    },
    parseResponse(data) {
      // Adaptive thinking can put thinking blocks before the text block.
      const textBlock = data.content?.find((block) => block.type === "text");
      return textBlock ? textBlock.text : null;
    },
  },
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    // AI Studio only creates auth keys ("AQ.") since 2026-05-28; older keys start with "AIza".
    keyPrefix: "AQ.",
    legacyKeyPrefix: "AI",
    apiUrl: "https://generativelanguage.googleapis.com/v1beta/models",
    ui: {
      description:
        "Gemini 3.5 Flash-Lite is Google's fastest, lowest-cost default for summarization, with Gemini 4 Hydrogen available as the higher-quality step up. Both work on the free and paid API tiers.",
      links: [
        {
          kind: "apiKey",
          text: "Google AI Studio",
          url: "https://aistudio.google.com/app/apikey",
        },
        {
          kind: "signup",
          text: "Sign up for Google Gemini",
          url: "https://aistudio.google.com/",
        },
      ],
    },
    models: {
      "gemini-3.5-flash-lite": {
        name: "Gemini 3.5 Flash-Lite",
        maxTokens: 8192,
      },
      "gemini-4-hydrogen": {
        name: "Gemini 4 Hydrogen",
        maxTokens: 8192,
        reasoningEffort: "low",
      },
    },
    validateApiKey(apiKey) {
      return (
        apiKey.startsWith(this.keyPrefix) ||
        apiKey.startsWith(this.legacyKeyPrefix)
      );
    },
    buildRequest({ prompt, model, maxTokens, providerConfig }) {
      const generationConfig = {
        maxOutputTokens:
          maxTokens || providerConfig.models[model]?.maxTokens || 8192,
      };
      // Gemini 4 models ignore custom sampling params; Google's migration guide recommends omitting them.
      if (!/^gemini-4/.test(model)) {
        generationConfig.temperature = 0.7;
      }
      const reasoningEffort = providerConfig.models[model]?.reasoningEffort;
      if (reasoningEffort) {
        generationConfig.thinkingConfig = {
          thinkingLevel: reasoningEffort,
        };
      }
      return {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig,
      };
    },
    // Google documents the header for both key types, and keeps the key out of URLs.
    getHeaders({ apiKey }) {
      return { "x-goog-api-key": apiKey };
    },
    getApiUrl({ providerConfig, model }) {
      return `${providerConfig.apiUrl}/${model}:generateContent`;
    },
    parseResponse(data) {
      const parts = data.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts) || parts.length === 0) {
        return null;
      }
      // Skip thought parts if returned and avoid accepting empty text blocks.
      const textPart = parts.find(
        (part) => !part.thought && typeof part.text === "string" && part.text,
      );
      return textPart ? textPart.text : null;
    },
  },
  grok: {
    id: "grok",
    name: "xAI Grok",
    keyPrefix: "xai-",
    apiUrl: "https://api.x.ai/v1/chat/completions",
    ui: {
      description:
        "Grok 4.20 Non-Reasoning is the fast, lower-cost default without reasoning overhead, with Grok 4.7 available as xAI's flagship step up for higher-quality summaries.",
      links: [
        {
          kind: "apiKey",
          text: "xAI Console",
          url: "https://console.x.ai/",
        },
      ],
    },
    models: {
      "grok-4.20-non-reasoning": {
        name: "Grok 4.20 Non-Reasoning",
        maxTokens: 8192,
      },
      "grok-4.7": {
        name: "Grok 4.7",
        maxTokens: 8192,
        reasoningEffort: "low",
      },
    },
    validateApiKey(apiKey) {
      return apiKey.startsWith(this.keyPrefix);
    },
    buildRequest({ prompt, model, maxTokens, providerConfig }) {
      const requestBody = {
        model,
        max_completion_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      };
      const reasoningEffort = providerConfig?.models?.[model]?.reasoningEffort;
      if (reasoningEffort) {
        requestBody.reasoning_effort = reasoningEffort;
      }
      return requestBody;
    },
    getHeaders({ apiKey }) {
      return {
        Authorization: `Bearer ${apiKey}`,
      };
    },
    getApiUrl({ providerConfig }) {
      return providerConfig.apiUrl;
    },
    parseResponse(data) {
      if (data.choices && data.choices.length > 0) {
        return data.choices[0].message.content;
      }
      return null;
    },
  },
};

const LEGACY_PROVIDER_MAP = Object.fromEntries(
  Object.values(PROVIDER_REGISTRY).map((providerConfig) => [
    providerConfig.id.toUpperCase(),
    providerConfig,
  ]),
);

// Configuration constants
export const CONFIG = {
  // Timing constants
  // Gemini often took 10 to 20 seconds per request in October 2026, even for tiny prompts.
  TIMEOUT_MS: 60000,
  CACHE_TTL_HOURS: 24,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_BASE: 1000,

  // Content extraction constants
  MIN_CONTENT_LENGTH: 500,
  MAX_CONTENT_LENGTH: 50000,
  CHUNKING: {
    TOKEN_CHAR_RATIO: 4,
    OUTPUT_TOKEN_RESERVE: 1200,
    PROMPT_TOKEN_OVERHEAD: 600,
    MIN_CONTENT_TOKENS: 800,
    MAX_CHUNKS: 12,
    OVERLAP_RATIO: 0.08,
    OVERLAP_MAX_CHARS: 1200,
  },

  // Summary options
  SUMMARY_LENGTHS: {
    BRIEF: { words: 100, label: "Brief" },
    STANDARD: { words: 200, label: "Standard" },
    DETAILED: { words: 400, label: "Detailed" },
  },

  SUMMARY_FORMATS: {
    PARAGRAPH: "paragraph",
    BULLETS: "bullets",
  },

  // LLM Provider configurations
  // Verify model IDs against provider docs before changing:
  // - https://platform.openai.com/docs/models
  // - https://platform.claude.com/docs/en/about-claude/models/overview
  // - https://ai.google.dev/gemini-api/docs/models
  // - https://docs.x.ai/docs/models
  LLM_PROVIDERS: LEGACY_PROVIDER_MAP,

  // Default settings
  DEFAULTS: {
    provider: "openai",
    model: "gpt-6-luna",
    summaryLength: "STANDARD",
    summaryFormat: "paragraph",
    youtubeTranscriptMode: "auto",
  },

  // Error messages
  ERRORS: {
    NO_API_KEY: "API key not found. Please configure your API key in settings.",
    INVALID_API_KEY: "Invalid API key format. Please check your API key.",
    CONTENT_TOO_SHORT:
      "Page content is too short to summarize (minimum 500 characters).",
    CONTENT_EXTRACTION_FAILED:
      "Could not extract readable content from this page.",
    API_CALL_FAILED: "Failed to generate summary. Please try again.",
    TIMEOUT: "Summary generation timed out. Please try again.",
    REQUEST_CANCELLED: "Summary request cancelled.",
    UNSUPPORTED_PAGE: "Cannot summarize this page. Try a different website.",
    NETWORK_ERROR: "Network error. Please check your connection and try again.",
    YOUTUBE_TRANSCRIPT_UNAVAILABLE:
      "No transcript available for this YouTube video.",
    NON_HTML_CONTENT: "Cannot process non-HTML content",
  },
};

export const getProviderConfig = (providerId) => {
  if (!providerId) {
    return undefined;
  }

  return PROVIDER_REGISTRY[String(providerId).toLowerCase()];
};

export const getProviderConfigs = () => Object.values(PROVIDER_REGISTRY);

export const resolveProviderModel = (providerId, requestedModel) => {
  const providerConfig = getProviderConfig(providerId);
  if (!providerConfig) {
    return {
      providerConfig: getProviderConfig(CONFIG.DEFAULTS.provider),
      model: CONFIG.DEFAULTS.model,
    };
  }

  if (requestedModel && providerConfig.models[requestedModel]) {
    return { providerConfig, model: requestedModel };
  }

  const firstModel = Object.keys(providerConfig.models)[0] || null;
  return { providerConfig, model: firstModel };
};

export const validateProviderApiKey = (providerId, apiKey) => {
  const providerConfig = getProviderConfig(providerId);
  if (!providerConfig) {
    return {
      ok: false,
      errorMessage: `Unsupported provider: ${providerId}`,
    };
  }

  const normalizedApiKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!normalizedApiKey) {
    return {
      ok: false,
      errorMessage: CONFIG.ERRORS.NO_API_KEY,
    };
  }

  if (
    typeof providerConfig.validateApiKey === "function" &&
    !providerConfig.validateApiKey(normalizedApiKey)
  ) {
    return {
      ok: false,
      errorMessage: CONFIG.ERRORS.INVALID_API_KEY,
    };
  }

  return {
    ok: true,
    apiKey: normalizedApiKey,
  };
};

export const getProviderUiData = (providerId) => {
  const providerConfig = getProviderConfig(providerId);
  const links = Array.isArray(providerConfig?.ui?.links)
    ? providerConfig.ui.links
    : [];

  return {
    providerConfig,
    description: providerConfig?.ui?.description || "",
    links,
    apiKeyPlaceholder: providerConfig ? `${providerConfig.keyPrefix}...` : "",
  };
};

export const getProviderApiKeyLink = (providerId) => {
  const { links } = getProviderUiData(providerId);
  return links.find((link) => link.kind === "apiKey") || null;
};
