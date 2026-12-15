import { sanitize } from './sanitize'
import type { PromptDraft } from './model'
import { serializeFlag, getVersionParameter } from '../flags/helpers'
import { FLAG_DEFINITIONS } from '../flags/definitions'

/**
 * Deterministic serializer: same PromptDraft → same string (D-04).
 *
 * Format: <intent>, <chip1>, <chip2>, ... [, <flag1> <flag2> ...]
 *
 * - D-01: intent emitted first, chips follow in insertion order
 * - D-02: segments joined by ", "
 * - D-03: intent is one opaque block — NOT split on the user's own commas
 * - D-04: pure function with no side effects; no Date.now(), no Math.random()
 *
 * Flags are appended at the tail in the order given (callers pass them in
 * FLAG_DEFINITIONS order, already filtered by resolveFlags), and the model
 * flag (--v / --niji, then --sd/--hd) comes last, per the V9 reference.
 * This function does not check version compatibility.
 */
export function serialize(draft: PromptDraft): string {
  const parts: string[] = []

  // D-01 + D-03: intent first, as one opaque block
  const intentSanitized = sanitize(draft.intent.trim())
  if (intentSanitized) parts.push(intentSanitized)

  // D-01: chips follow in insertion order
  for (const chip of draft.chips) {
    if (!chip.enabled) continue // disabled chips excluded (ASM-01)
    const labelSanitized = sanitize(chip.label.trim())
    if (labelSanitized) parts.push(labelSanitized)
  }

  // Flag tail: flags in array order, then the model flag last
  // (version parameter, followed by afterVersion flags such as --hd).
  const versionId = draft.selectedVersionId
  const flagParts: string[] = []
  const modelParts: string[] = []

  if (versionId !== null) {
    const param = getVersionParameter(versionId)
    if (param) modelParts.push(param)
  }

  for (const { flagId, value } of draft.flags) {
    const fragment = serializeFlag(flagId, value, versionId)
    if (!fragment) continue
    const def = FLAG_DEFINITIONS.find((f) => f.id === flagId)
    if (def?.afterVersion) modelParts.push(fragment)
    else flagParts.push(fragment)
  }
  flagParts.push(...modelParts)

  // D-02: join descriptors with ", "; append flag tail separated by space
  const descriptors = parts.join(', ')
  if (flagParts.length === 0) return descriptors
  return descriptors ? `${descriptors} ${flagParts.join(' ')}` : flagParts.join(' ')
}
