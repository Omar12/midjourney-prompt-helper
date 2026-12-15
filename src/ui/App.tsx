import { useBuildSession } from '@/state/buildSession'
import { usePaletteSession } from '@/state/paletteSession'
import { serialize } from '@/domain/prompt/serialize'
import { resolveFlags, getPromptHints } from '@/domain/flags'
import { IntentInput } from './ControlsPane/IntentInput'
import { ChipInput } from './ControlsPane/ChipInput'
import { ChipArea } from './ControlsPane/ChipArea'
import { FlagControls } from './ControlsPane/FlagControls/FlagControls'
import { PaletteAccordion } from './ControlsPane/PaletteAccordion/PaletteAccordion'
import { SettingsModal } from './ControlsPane/SettingsModal/SettingsModal'
import { ThemeToggle } from './ControlsPane/ThemeToggle'
import { LivePreview } from './PreviewPane/LivePreview'
import { PromptHints } from './PreviewPane/PromptHints'
import { CopyButton } from './PreviewPane/CopyButton'
import { ClearButton } from './ClearDialog'
import { SaveButton } from './LibraryDrawer/SaveButton'
import { LibraryDrawer } from './LibraryDrawer/LibraryDrawer'

export default function App() {
  const intent = useBuildSession((s) => s.intent)
  const chips = useBuildSession((s) => s.chips)
  const selectedVersionId = useBuildSession((s) => s.selectedVersionId)
  const flagValues = useBuildSession((s) => s.flagValues)
  const setFlags = useBuildSession((s) => s.setFlags)

  // Per-field selectors — avoids React 19 referential-instability infinite loop
  const error = usePaletteSession((s) => s.error)
  const setError = usePaletteSession((s) => s.setError)

  // Version-aware resolution: a flag the selected model can't use is left out of
  // the prompt and reported as a warning instead (V9 reference, "warn and leave out").
  // Flags come back in FLAG_DEFINITIONS canonical (prompt) order.
  const flagState = { versionId: selectedVersionId, flagValues, setFlags }
  const { flags } = resolveFlags(flagState)
  const hints = getPromptHints({ ...flagState, intent, chips })

  // Derive preview inline to avoid referential instability in selectors (RESEARCH.md Open Question 1)
  const preview = serialize({
    id: '',
    intent,
    chips,
    flags,
    schemaVersion: 2,
    selectedVersionId,
    createdAt: '',
    updatedAt: '',
  })

  return (
    <div className="flex flex-col md:flex-row h-auto md:h-screen">
      {/* Controls pane — scrollable */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-foreground">Midjourney Prompt Helper</h1>
        {/* AI Palettes header — section label + settings gear */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            AI Palettes
          </h2>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <SettingsModal />
          </div>
        </div>

        {/* Dismissible error banner — outside palette region per D-11 */}
        {error !== null && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span>{error.message}</span>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setError(null)}
              className="shrink-0 opacity-70 hover:opacity-100 transition-opacity"
            >
              ✕
            </button>
          </div>
        )}

        <IntentInput />
        <PaletteAccordion />
        <ChipInput />
        <ChipArea />
        <FlagControls />
        <ClearButton />
      </div>

      {/* Preview pane — sticky on wide viewports (D-09) */}
      <div className="w-full md:w-96 border-t md:border-t-0 md:border-l border-border bg-[color-mix(in_oklch,var(--primary)_7%,var(--background))] md:sticky md:top-0 md:h-screen p-4 md:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Preview
          </h2>
          <LibraryDrawer />
        </div>
        <LivePreview preview={preview} />
        <PromptHints hints={hints} />
        <CopyButton text={preview} />
        <SaveButton />
      </div>
    </div>
  )
}
