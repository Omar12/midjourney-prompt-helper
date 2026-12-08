# Firefox extension: Enhance prompt

Adds one **✨ Enhance prompt** button above the prompt box on midjourney.com.
Click it and the extension keeps your text as written, asks your OpenRouter
model for the single best style, lighting, camera, composition, color and mood
additions, and appends them before any `--flags` you already typed. A toast
lists what was added, with **Undo** (Ctrl+Z also works).

It reuses the app's own logic: the palette categories and system prompt
(`src/domain/ai/openrouter.ts`), the `sanitize` chokepoint, and the shared
`src/domain/ai/enhance.ts` module (unit-tested in `enhance.test.ts`).

## Build and load

```sh
npm ci
npm run ext:build        # outputs extension/dist
```

Firefox → `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** →
pick `extension/dist/manifest.json`. Then open the extension's settings (click
its toolbar icon), paste your OpenRouter key, and visit midjourney.com.

`npm run ext:zip` also writes `extension/mj-prompt-helper.zip` for signing/AMO.
`npm run ext:typecheck` type-checks the extension.

## Privacy and security

- Your key lives in `browser.storage.local` and is used only by the background
  script, which calls `https://openrouter.ai` directly. The script running on
  midjourney.com never sees the key; it only sends the prompt text.
- The only host permission is `openrouter.ai`. The extension pages' CSP only
  allows connecting to OpenRouter.
- The button and toasts live in a closed shadow root and set text with
  `textContent` only; model output is sanitized so it can't inject `--` flags or
  `::` weights.

## Known limits

- The prompt box is found by its id/placeholder, falling back to the widest
  visible textarea. If Midjourney changes their page, `findPromptBox()` in
  `src/content.ts` is the one place to update.
