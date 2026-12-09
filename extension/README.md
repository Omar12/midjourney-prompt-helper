# Firefox extension: Enhance prompt

Adds an **✦ Enhance prompt** button directly under the prompt box on midjourney.com.
Type a rough idea, click the button, and the box is rewritten into a richer Midjourney
prompt using your own OpenRouter key. Review it, then press Enter as usual.

- **Your `--flags` are kept.** `a fox in snow --ar 16:9 --v 7` becomes
  `an arctic fox in fresh snow, golden hour backlight, … --ar 16:9 --v 7`.
  Only the description goes to the model, and any flags the model invents are dropped.
- **Leading image URLs are kept** in front, untouched.
- **Undo** restores your original text (Ctrl+Z works too).
- Model output goes through the same sanitizer as the web app (`--` → `-`, `::` → `:`,
  newlines collapsed), so it can't inject Midjourney syntax.

## Install (development / personal use)

1. Firefox → `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…**
2. Pick `extension/firefox/manifest.json`.
3. Click the toolbar icon (or the add-on's **Preferences**) and paste your
   [OpenRouter](https://openrouter.ai/keys) key. Optionally change the model
   (default `openai/gpt-4o-mini`).
4. Open <https://www.midjourney.com/imagine>. The button appears under the prompt box.

Temporary add-ons are removed when Firefox restarts. For a permanent install, sign it
through AMO as an unlisted add-on: `npx web-ext sign --channel=unlisted …`.

Requires Firefox 140+. If the settings page says access isn't granted, click
**Grant access**: Firefox lets users withhold MV3 host permissions.

## Privacy

- The key lives in `browser.storage.local` in your Firefox profile. It is never exposed
  to midjourney.com: the page only talks to the extension's background script, which
  makes the one network call, straight to `openrouter.ai`.
- What's sent: the text in the prompt box, when you click the button. Nothing else, no
  telemetry. The manifest declares this as `websiteContent` data collection, so Firefox
  shows it at install time.

## Layout

```
firefox/
  manifest.json        MV3, Gecko-specific settings
  lib/prompt.js        pure helpers: split flags, sanitize, clean model output
  background.js        storage + the OpenRouter call
  content.js           finds the textarea, injects the button (closed shadow DOM)
  options/             key + model settings
test/prompt.test.cjs   node --test extension/test/*.test.cjs
```

## If the button doesn't show up

Midjourney can change its markup at any time. The prompt box is found by the selectors at
the top of `content.js` (`TEXTAREA_SELECTORS`): `#desktop_input_bar`, then any textarea
whose placeholder mentions "imagine". Add the new selector there if they rename it. The
button is placed after the textarea's nearest ancestor that isn't a horizontal flex/grid
row, so it lands below the box rather than beside it.

## Checks

```
node --test extension/test/*.test.cjs
npx web-ext lint --source-dir extension/firefox
npx web-ext build --source-dir extension/firefox   # zip for AMO
```
