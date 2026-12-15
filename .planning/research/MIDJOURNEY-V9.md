# Midjourney V9: Reference for Prompt Builders

Researched December 13–15, 2026 from news and blog coverage (Midjourney's own docs could not be fetched). Status per fact: **Agreed** (several independent sources), **Reported** (one or two sources, or sources disagree), **Unverified** (no source; inferred or carried over from V8.2). Check Reported/Unverified items against docs.midjourney.com.

Implemented in `src/domain/flags/` (`definitions.ts`, `versions.ts`, `compat.ts`).

## 1. What changed in V9

| Fact | Status |
|---|---|
| V9 became the default model on December 9, 2026. | Agreed |
| V8.2 still selectable with `--v 8.2`; old web UI at legacy.midjourney.com. | Agreed |
| Follows prompts up to about 4× longer than V8.2. | Agreed |
| Renders text up to about a paragraph, cleaner typography, simple diagrams. | Agreed |
| Thinking Mode on the first pass with `--thinking`. On V8.2, Thinking is only "Rerun (Thinking)" on a finished job. | Agreed |
| 4K upscaler replaces 2K. SD upscales 4×, HD 2×, both to 4096px. | Agreed (4×/2× split Reported) |
| One-direction tiling: `--tile x`, `--tile y`. Plain `--tile` still repeats both ways. | Agreed |
| Live previews on the new website (web only, gradual rollout). | Agreed |
| Personalization profiles, sref codes, Moodboards carry over. | Agreed |
| Turbo mode not available on V9. | Agreed |
| No V9 Niji; Niji stays separate ("Niji 8" mentioned once, unconfirmed). | Agreed / Reported |
| HD is native 2048px. | Reported |
| Edits: new edit model vs. still the V8.2 Edit Model. | Reported, sources disagree |
| Draft Mode on V9. | Reported, sources disagree |
| Aspect ratio limits on V9 (V8.2: ≤14:1, ≤4:1 in HD). | Unverified |
| `--oref`/`--ow` stay V7 only; use the Edit Model on V8.2/V9. | Unverified for V9 |
| `--q` stays V7 only; `--cref` is gone. | Unverified for V9 |

GPU cost (Fast): V9 HD grid ~2.0 min (V8.2 HD ~1.3), 4K upscale ~2.5 min (Reported). V9 SD and `--thinking` costs not published.

## 2. Parameter compatibility matrix

| Parameter | V9 | V8.2 | V7 | Niji 7 |
|---|---|---|---|---|
| `--sd`, `--hd` | ✓ | ✓ | — | — |
| `--thinking` | ✓ | ✗ (Rerun only) | ✗ | ✗ |
| `--tile` | ✓ | ✓ | ✓ | ✓ |
| `--tile x`, `--tile y` | ✓ | ✗ | ✗ | ✗ |
| `--ar` | ✓ | ✓ (≤14:1; ≤4:1 HD) | ✓ | ✓ |
| `--s`, `--c`, `--weird`, `--seed`, `--no` | ✓ | ✓ | ✓ | ✓ |
| `--raw` (`--style raw` on V7) | ✓ | ✓ | ✓ | ✓ |
| `--sref`, `--sw` | ✓ | ✓ | ✓ | ✓ |
| `--p` | ✓ | ✓ | ✓ | ✓ |
| `--edit [urls]` (Discord) | ✓ | ✓ | ✗ | ✗ |
| `--oref`, `--ow` | ✗ | ✗ | ✓ | ✗ |
| `--q` | ✗ | ✗ | ✓ | ✗ |
| Turbo mode | ✗ | ✓ | ✓ | ✓ |

## 3. Builder rules

- **Warn and leave out**: never put a flag in the copied prompt that the selected model can't use; show a warning that it was left out.
- Parameter order: `--ar`, `--s`, `--c`, `--raw`, `--tile`, `--weird`, `--no`, `--sref`/`--sw`, `--oref`/`--ow`, `--p`, `--seed`, `--thinking`, then the model flag last.

| Condition | Message |
|---|---|
| `--thinking`, model not V9 | Warn: first-pass Thinking is V9 only; left out. On V8.2 use Rerun (Thinking). |
| `--tile x`/`y`, model not V9 | Warn: new in V9; left out. Older models only support plain `--tile`. |
| `--oref`, model not V7 | Warn: needs V7; on V8.2/V9 attach the image to the Edit Model. |
| Niji selected | Tip: Niji is a separate model with no V9 version. |
| Quoted text, V9, no Thinking | Tip: add `--thinking` for cleaner typography. |
| `--hd` and chaos ≥ 20 | Warn: exploring in HD costs ~2.0 min per V9 grid; explore in SD. |
| `--raw` and `--s` > 200 | Warn: they work against each other; drop `--s` to ~50. |
| More than 6 items in `--no` | Warn: keep to 4–6 broad categories. |

Text rendering: quote the exact words, keep them short on a clear surface (sign, label, poster), add `--thinking`; for exact brand copy or long passages, add type afterwards in a design tool.

Prompt length: don't hard-cap at V8.2-era limits.

## 4. Personalization profiles

- Create at midjourney.com/personalize → New Profile; a new profile targets your current default version (Reported).
- First profile unlocks after ~200 ratings (Reported).
- `--p` (default) or `--p [code]`; the code changes as you rate, so store it with each saved prompt (Agreed).
- `--p code1 code2` blending not confirmed on V9 (Unverified). Across versions, pass the code explicitly (Reported).

## 5. Open questions

1. V9 aspect ratio limits, especially in HD.
2. New edit model vs. V8.2 Edit Model on V9.
3. Draft Mode on V9.
4. V9 SD cost and `--thinking` cost.
5. Whether Niji 8 exists.
6. `--p code1 code2` blending on V9.
7. Whether `--oref`, `--q`, `--weird` ranges changed on V9.

## Sources

letsdatascience.com, alphasignal.ai, note.com/yyylab, freakyjolly.com, evolink.ai, aibacon.net, opentools.ai, urdupoint.com, openaimaster.com, powerfulai.tools, havincy.com, aiformortals.co, bottlerocketcontent.com, artificialintelligencefiles.com, midjourney.com/updates, docs.midjourney.com (Profiles), cropupai.com. Full URLs in the original research note.
