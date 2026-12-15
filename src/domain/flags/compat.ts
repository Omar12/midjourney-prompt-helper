import { FLAG_DEFINITIONS, ALL_VERSION_IDS } from './definitions'
import { VERSION_DEFINITIONS } from './versions'
import type { FlagDefinition } from './schema'

/**
 * Version-aware flag resolution and prompt hints.
 *
 * Rule: never put a flag in the copied prompt that the selected model can't use.
 * Leave it out and say so with a warning (V9 reference, section 3).
 */

export interface PromptHint {
  /** Stable key for React lists and tests. */
  id: string
  level: 'warning' | 'tip'
  message: string
}

export interface FlagState {
  versionId: string | null
  flagValues: Record<string, unknown>
  setFlags: Record<string, boolean>
}

export interface ResolvedFlags {
  /** Flags to emit, in canonical (prompt) order. */
  flags: { flagId: string; value: unknown }[]
  /** One warning per flag that was set but left out. */
  omitted: PromptHint[]
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '' || value === false
}

function knownVersion(versionId: string | null) {
  if (versionId === null) return undefined
  return VERSION_DEFINITIONS.find((v) => v.id === versionId)
}

function labelOf(def: FlagDefinition): string {
  return def.label
}

/**
 * Decide which set flags go into the prompt for the selected version.
 * With no version (or an unknown one), every set flag is emitted: Midjourney
 * applies the user's account default, which we can't see.
 */
export function resolveFlags({ versionId, flagValues, setFlags }: FlagState): ResolvedFlags {
  const version = knownVersion(versionId)
  const flags: ResolvedFlags['flags'] = []
  const omitted: PromptHint[] = []
  const emitted = new Set<string>()

  for (const def of FLAG_DEFINITIONS) {
    if (setFlags[def.id] !== true) continue
    const value = flagValues[def.id]
    if (isEmpty(value)) continue

    if (version && !def.availableOn.includes(version.id)) {
      omitted.push({
        id: `omitted-${def.id}`,
        level: 'warning',
        message:
          def.unsupportedHint ??
          `${labelOf(def)} isn't supported on ${version.label} and was left out.`,
      })
      continue
    }

    if (version && def.control.type === 'choice') {
      const option = def.control.options.find((o) => o.value === value)
      if (option?.availableOn && !option.availableOn.includes(version.id)) {
        omitted.push({
          id: `omitted-${def.id}`,
          level: 'warning',
          message:
            option.unsupportedHint ??
            `${option.fragment} isn't supported on ${version.label} and was left out.`,
        })
        continue
      }
    }

    if (def.requires && !emitted.has(def.requires)) {
      const required = FLAG_DEFINITIONS.find((f) => f.id === def.requires)
      omitted.push({
        id: `omitted-${def.id}`,
        level: 'warning',
        message: `${labelOf(def)} needs ${required ? labelOf(required) : def.requires} and was left out.`,
      })
      continue
    }

    flags.push({ flagId: def.id, value })
    emitted.add(def.id)
  }

  return { flags, omitted }
}

/** Flags (or choice values) that only work on some versions. */
function versionSpecificLabels(flagValues: Record<string, unknown>, setFlags: Record<string, boolean>): string[] {
  const labels: string[] = []
  for (const def of FLAG_DEFINITIONS) {
    if (setFlags[def.id] !== true || isEmpty(flagValues[def.id])) continue
    if (def.availableOn.length < ALL_VERSION_IDS.length) {
      labels.push(def.paramName === '--hd' ? '--sd/--hd' : def.paramName)
      continue
    }
    if (def.control.type === 'choice') {
      const option = def.control.options.find((o) => o.value === flagValues[def.id])
      if (option?.availableOn) labels.push(option.fragment)
    }
  }
  return labels
}

const QUOTED_TEXT = /"[^"]+"|“[^”]+”/

export interface HintInput extends FlagState {
  intent: string
  chips: { label: string; enabled: boolean }[]
}

/**
 * All warnings and tips for the current builder state: flags left out for the
 * selected version, plus usage tips from the V9 reference.
 */
export function getPromptHints(input: HintInput): PromptHint[] {
  const { versionId, intent, chips } = input
  const { flags, omitted } = resolveFlags(input)
  const hints: PromptHint[] = [...omitted]
  const version = knownVersion(versionId)
  const emitted = new Map(flags.map((f) => [f.flagId, f.value]))

  if (version?.tip) {
    hints.push({ id: `version-tip-${version.id}`, level: 'tip', message: version.tip })
  }

  if (!version) {
    const specific = versionSpecificLabels(input.flagValues, input.setFlags)
    if (specific.length > 0) {
      hints.push({
        id: 'no-version',
        level: 'tip',
        message: `No version selected, so Midjourney uses your account default (V9 for most accounts). Some flags you set only work on certain versions (${specific.join(', ')}). Pick a version to check them.`,
      })
    }
  }

  const text = [intent, ...chips.filter((c) => c.enabled).map((c) => c.label)].join(' ')
  if (version?.id === 'v9' && QUOTED_TEXT.test(text) && !emitted.has('thinking')) {
    hints.push({
      id: 'text-thinking',
      level: 'tip',
      message: 'Your prompt has quoted text. Turn on Thinking for cleaner typography.',
    })
  }

  const chaos = emitted.get('chaos')
  if (emitted.get('quality') === 'hd' && typeof chaos === 'number' && chaos >= 20) {
    hints.push({
      id: 'hd-chaos',
      level: 'warning',
      message:
        'Exploring in HD is expensive (about 2.0 min of Fast time per V9 grid). Explore in SD, then make the final in HD.',
    })
  }

  const stylize = emitted.get('stylize')
  if (emitted.has('raw') && typeof stylize === 'number' && stylize > 200) {
    hints.push({
      id: 'raw-stylize',
      level: 'warning',
      message: 'Raw and a high Stylize work against each other. Drop Stylize to about 50 for literal output.',
    })
  }

  const no = emitted.get('no')
  if (typeof no === 'string') {
    const items = no.split(',').map((s) => s.trim()).filter(Boolean)
    if (items.length > 6) {
      hints.push({
        id: 'no-count',
        level: 'warning',
        message: `--no has ${items.length} items. Keep it to 4–6 broad categories.`,
      })
    }
  }

  return hints
}
