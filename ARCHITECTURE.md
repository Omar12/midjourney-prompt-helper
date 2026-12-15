# Architecture

Midjourney Prompt Helper is a **local-only, single-user SPA** that ships as both a web app and a Tauri desktop app from one codebase. There is no backend. The user's LLM API key lives on their machine and is sent directly to the provider.

## Runtime shape

```
index.html  ──►  src/main.tsx  ──►  src/ui/App.tsx
                                       │
                    ┌──────────────────┼──────────────────┐
                    ▼                  ▼                  ▼
              Controls pane      Preview pane       Library drawer
                    │                  │                  │
                    ▼                  ▼                  ▼
             state/ (zustand)   domain/prompt/     persistence/ (Dexie)
                    │             serialize
                    ▼
             domain/ai/ ──► openrouter.ai (direct HTTPS)
```

Two build targets, same `dist/`:

| Target | Entry | Notes |
|---|---|---|
| Web | `vite build` → `dist/` | CSP set via `<meta>` in `index.html` |
| Desktop | Tauri loads `../dist` | CSP set in `src-tauri/tauri.conf.json`; Rust side is stock (`lib.rs` = default builder, `core:default` capability only) |

No Tauri-only APIs are used, so every feature works identically in the browser.

## Layers

### `src/domain/` — pure logic, no React, no I/O

The core. Everything here is unit-testable without a DOM.

- **`prompt/model.ts`** — Zod schemas: `Chip`, `FlagValue`, `PromptDraft` (`schemaVersion: 2`). Types are inferred, never hand-written.
- **`prompt/sanitize.ts`** — the **single chokepoint** for untrusted text. Collapses newlines, `::` → `:`, `--` → `-`, strips edge commas. Every string entering the serializer — user-typed *and* LLM-supplied — passes through it, so palette output cannot inject Midjourney syntax.
- **`prompt/serialize.ts`** — pure `PromptDraft → string`. Deterministic: no `Date.now()`, no randomness. Format: `intent, chip1, chip2 … --v 7 --ar 16:9`. Intent is one opaque block (never split on the user's commas); disabled chips are excluded.
- **`flags/`** — declarative Midjourney flag system. `definitions.ts` (flag id, param name, control spec), `versions.ts` (v9/v8.2/v7/v6.1/niji7/niji6; supported flags are derived from each flag's `availableOn`), `helpers.ts` (serialization + aspect-ratio validation), `compat.ts` (`resolveFlags` leaves out flags the selected version can't use and returns a warning for each; `getPromptHints` adds the V9 usage tips shown under the preview). Array order in `definitions.ts` is prompt order; the version parameter is emitted last, followed by any `afterVersion` flag (`--sd`/`--hd`). Adding a flag = one entry in `definitions.ts`; the UI renders from the `ControlSpec` discriminated union.
- **`ai/`** — `adapter.ts` defines the `PaletteAdapter` interface and a typed `PaletteError` union (`auth | network | malformed`). `openrouter.ts` is the one implementation: `generateObject` from the AI SDK, validated by `schema.ts` (six palette categories), errors mapped to user-facing messages. **Never throws** — always returns `{ ok, … }`.
- **`library/`** — `snapshot.ts` (`sessionToEntry` / `entryToSession`, both pure), `import.ts` (Zod-validated JSON import with per-entry skip, fresh UUIDs on import; blob-download export).

### `src/state/` — zustand session stores

- **`buildSession`** — the in-progress prompt: `intent`, `chips`, `selectedVersionId`, `flagValues`, `setFlags`. Sanitization happens on write in `addChip` / `addPaletteChip`. `flagValues` and `setFlags` are separate maps so unsetting a flag keeps its value for re-enable.
- **`paletteSession`** — LLM call state: `palettes`, `isLoading`, `error`.

Neither store is persisted. Ephemeral by design — the library is the durable layer.

> **Convention:** always use per-field selectors (`useBuildSession(s => s.chips)`). Object selectors return a new reference each call and cause an infinite render loop under React 19. This is noted in nearly every consumer.

### `src/persistence/` — IndexedDB via Dexie

- `adapter.ts` — `StorageAdapter` interface (save/getAll/delete/rename).
- `db.ts` — Dexie DB `mj-prompt-library`, table `entries` keyed on `id`, indexed on `createdAt`; exports `dexieAdapter`.

`LibraryDrawer` reads through `useLiveQuery`, so saves and deletes reflect without manual refetch. Same path on web and desktop.

**API key is not in Dexie.** It lives in `localStorage` under `mj-ph-api-key`, wrapped by `hooks/useKeyStorage.ts` — a `useSyncExternalStore` shim with a module-level listener set, since `localStorage` isn't reactive within a tab.

### `src/ui/` — feature-grouped React

- `ControlsPane/` — `IntentInput` (also the "Suggest options" trigger), `PaletteAccordion/`, `ChipInput`, `ChipArea`, `FlagControls/` (one component per `ControlSpec` type), `SettingsModal/` (key entry), `ThemeToggle`.
- `PreviewPane/` — `LivePreview`, `CopyButton`.
- `LibraryDrawer/` — `SaveButton`, `PromptEntryCard`, `ExportImport`.
- `src/components/ui/` — shadcn-style primitives on Base UI. Owned code, not a dependency.

`App.tsx` derives the preview string inline every render rather than storing it — one source of truth (state), no cache to invalidate.

## Data flow

**Palette suggestion:** intent + key → `openRouterAdapter.generatePalettes` → `generateObject` against `PaletteResponseSchema` → `paletteSession.setPalettes` → accordion renders → click → `addPaletteChip` (sanitized) → `buildSession.chips`.

**Preview:** any `buildSession` change → `App` rebuilds a `PromptDraft` → `serialize()` → `LivePreview` + `CopyButton`.

**Save/restore:** `sessionToEntry` → `dexieAdapter.saveEntry` → `useLiveQuery` updates the drawer. Restore goes `entryToSession` → `buildSession.setState`; the preview re-derives, it is never stored.

## Key decisions

| Decision | Why |
|---|---|
| Tauri over Electron | ~3–12 MB vs ~80–180 MB; deny-by-default native surface matters for a key-holding app |
| Dexie/IndexedDB, not Tauri SQL | One persistence path for both targets |
| AI SDK `generateObject` + Zod | Schema-validated structured output; provider swap = swap a factory |
| One sanitize chokepoint | LLM output is untrusted; guarding at write time beats guarding at every render |
| Preview derived, never stored | No stale-cache class of bug |
| Flags as data, not components | New flag = one array entry |
| Adapter returns results, not throws | Error handling is exhaustive at the type level |

## Security posture

- No first-party server. Key goes browser → `https://openrouter.ai` directly.
- Strict CSP in both targets; `connect-src` allows only `openrouter.ai` (plus Tauri IPC on desktop).
- No `dangerouslySetInnerHTML` anywhere; LLM output renders as text.
- Key never logged; the adapter takes it as an argument read at call time.
- No telemetry.

Known limitation: `localStorage` is readable by any script on the origin. Acceptable given the strict CSP and no third-party scripts, but the desktop build could be hardened with the OS keychain / Stronghold plugin.

## Testing

Vitest + happy-dom + Testing Library, `fake-indexeddb` for the Dexie path. Tests sit next to their subject (`serialize.test.ts` beside `serialize.ts`). Domain modules are pure, so most coverage is cheap unit tests; UI tests cover the interactive components.

```
npm run dev      # web dev server (5173)
npm run build    # tsc -b && vite build
npm run tauri dev / npm run tauri build
npm run lint     # oxlint
npx vitest
```

## Extension points

- **New LLM provider** — implement `PaletteAdapter`, add the `connect-src` host to both CSPs. Nothing else changes.
- **New Midjourney flag** — add to `FLAG_DEFINITIONS`; add a control component only if the `ControlSpec` type is new.
- **New Midjourney version** — add to `VERSION_DEFINITIONS`, add its id to `ALL_VERSION_IDS` and to the `availableOn` of each flag it supports. Retired ids go in `LEGACY_VERSION_MAP` so saved prompts restore to the successor.
- **Schema change to saved entries** — bump `schemaVersion`, add a Dexie `version(n).upgrade()`, handle the old shape in `import.ts`.
