![SummerIce Icon](/images/icon-128.png)

# ☀️🧊 SummerIce

Summarize an article or YouTube video in the current tab. Get the main points in paragraphs or bullet points.

Current version: 2.3.7

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/loaeklmefjdnkdgcgmeoopoajfbemffe) · [Setup guide and video](https://velvetshark.com/summerice-summarization-extension) · [Privacy policy](PRIVACY.md)

## Get started

1. Choose OpenAI, Anthropic (Claude), Google Gemini, or xAI Grok and select a model.
2. Enter your own API key. Your provider may charge for API usage.
3. Open an article or a YouTube video and click the SummerIce icon. The default shortcut is `Ctrl+Shift+Y` on Windows and Linux or `Cmd+Shift+Y` on macOS. Check or change it at `chrome://extensions/shortcuts`.

In Settings, choose paragraphs or bullet points and a target length of about 100, 200, or 400 words. For YouTube, you can allow automatic captions or use only creator captions. If no transcript is available, SummerIce can summarize the video description instead.

Your browser stores the API key locally and sends it directly to the selected provider. When you request a summary, the provider receives the relevant text. SummerIce caches summaries for up to 24 hours in the current browser session.

## What's new in 2.3.7

- Choose GPT-6.1 Terra, GPT-6.2 Sol, Gemini 4 Hydrogen, or Grok 4.7 in setup or Settings.
- Reasoning models can use more tokens to summarize each section of a long article or transcript.
- SummerIce skips Gemini reasoning blocks that appear before the answer.
- The summary cache no longer stores a copy of the API key or the full page URL.

If you had GPT-6.1 Sol selected, SummerIce now uses GPT-6 Luna. Gemini 3.1 Flash-Lite users move to Gemini 3.5 Flash-Lite. You can change either choice in Settings.

## Development

Run `npm install` and `npm run test`. For local testing, enable Developer mode at `chrome://extensions`, choose **Load unpacked**, and select this repository.

When changing models, verify the IDs and request parameters against the official [OpenAI](https://platform.openai.com/docs/models), [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview), [Gemini](https://ai.google.dev/gemini-api/docs/models), and [xAI](https://docs.x.ai/docs/models) documentation.

The optional `npm run test:models` sends a small live request to each configured model and can incur charges. It reads `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, and `GROK_API_KEY` from the environment or a local `.env` file. Keep keys out of Git.

## Release a Chrome update

1. Update the version in `manifest.json`, `package.json`, `package-lock.json`, this README, and the [Chrome Web Store description](store-assets/chrome/description.txt).
2. Run `npm run build` to run Vitest and create `build/summerice-<version>.zip`. Check that the archive has `manifest.json` at its root and contains only extension files and runtime dependencies.
3. Push the release commit and attach the ZIP to the matching GitHub release.
4. In the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), open SummerIce, upload the same ZIP under **Package**, update **Store listing**, and submit for review.
