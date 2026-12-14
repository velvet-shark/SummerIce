# SummerIce privacy policy

Last updated: 2026-12-14

SummerIce is a browser extension that summarizes the page you are on with an AI provider you choose. SummerIce has no servers of its own, and the developer never receives your data.

## What SummerIce stores

In your browser's local extension storage:

- the AI provider and model you picked
- your API key for that provider
- your summary preferences (length, format, YouTube caption setting)

In your browser's session storage, which is cleared when you close the browser:

- recent summaries and timestamps, reused for up to 24 hours. SummerIce looks them up using a hash of the page URL and your summary preferences. The cache does not store a separate copy of the full URL or your API key.

This data never leaves your browser except as described below.

## What SummerIce sends, and where

When you set up or test your key, SummerIce sends the key and a short test prompt directly to your selected provider.

SummerIce reads a page when you ask for a summary by clicking its icon or pressing its keyboard shortcut. It extracts the article text or requests captions from YouTube. If a transcript is unavailable, it may use the video description. For a new summary, your browser sends the relevant text, which may include the title, and your API key directly to OpenAI, Anthropic, Google (Gemini), or xAI (Grok), depending on your selection.

The provider's own privacy policy and API terms apply to what you send them.

The popup, setup, and settings pages load fonts from Google Fonts. These requests do not include your API key or the text you summarize.

## What SummerIce does not do

- No analytics, tracking or ads
- No accounts
- No selling or sharing of data
- No reading of pages you have not asked it to summarize

## Contact

Questions: mail@velvetshark.com
