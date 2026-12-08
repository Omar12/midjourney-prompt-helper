import { generateObject } from 'ai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { z } from 'zod'
import { DEFAULT_MODEL, PALETTE_SYSTEM_PROMPT, mapError } from './openrouter'
import type { PaletteError } from './adapter'
import { PaletteOptionSchema } from './schema'
import { sanitize } from '../prompt/sanitize'

/**
 * One-shot "Enhance prompt": keep the user's description as written, let the
 * model pick the single best option per palette category, and append those
 * picks the same way the app appends chips (", "-joined, sanitized), followed
 * by whatever Midjourney flags the user already had.
 *
 * Shared by the Firefox extension; uses the app's palette categories, system
 * prompt, error mapping and sanitize chokepoint so both stay in step.
 */

export const ENHANCE_CATEGORIES = [
  'styleMedium',
  'lighting',
  'cameraLens',
  'composition',
  'color',
  'mood',
] as const

const pick = PaletteOptionSchema.nullable().catch(null)

export const EnhanceResponseSchema = z.object({
  styleMedium: pick,
  lighting: pick,
  cameraLens: pick,
  composition: pick,
  color: pick,
  mood: pick,
})

export type EnhancePicks = z.infer<typeof EnhanceResponseSchema>

export const ENHANCE_SYSTEM_PROMPT = `${PALETTE_SYSTEM_PROMPT}

For this request, do NOT return lists. For each category return the ONE option that best improves the user's prompt, or null if the prompt already covers that category well. Never repeat something the prompt already says.`

export type EnhanceResult =
  | { ok: true; prompt: string; added: string[] }
  | { ok: false; error: PaletteError }

/**
 * Split a raw Midjourney prompt into its description and its trailing
 * parameter tail. The tail starts at the first " --flag" token and is kept
 * verbatim (users' own flags are never rewritten).
 */
export function splitPrompt(raw: string): { description: string; flags: string } {
  const text = raw.trim()
  const m = /(^|\s)--[a-z]/i.exec(text)
  if (!m) return { description: text, flags: '' }
  const at = m.index + m[1].length
  return { description: text.slice(0, at).trim(), flags: text.slice(at).trim() }
}

/** Pure assembly step: description + picks (sanitized, deduped) + original flags. */
export function assembleEnhanced(raw: string, picks: EnhancePicks): { prompt: string; added: string[] } {
  const { description, flags } = splitPrompt(raw)
  const lower = description.toLowerCase()
  const added: string[] = []
  for (const cat of ENHANCE_CATEGORIES) {
    const label = sanitize((picks[cat]?.label ?? '').trim()).trim()
    if (!label) continue
    if (lower.includes(label.toLowerCase())) continue
    if (added.some((a) => a.toLowerCase() === label.toLowerCase())) continue
    added.push(label)
  }
  const base = description.replace(/[\s,]+$/, '')
  const descriptors = [base, ...added].filter(Boolean).join(', ')
  const prompt = flags ? `${descriptors} ${flags}`.trim() : descriptors
  return { prompt, added }
}

export async function enhancePrompt(
  raw: string,
  key: string,
  model: string = DEFAULT_MODEL,
): Promise<EnhanceResult> {
  if (!key || !key.trim()) {
    return { ok: false, error: { type: 'auth', message: 'No API key set. Open the extension settings to add one.' } }
  }
  const { description } = splitPrompt(raw)
  if (!description) {
    return { ok: false, error: { type: 'malformed', message: 'Type a prompt first, then enhance it.' } }
  }

  // Calls openrouter.ai directly with the user's key — no proxy, never logged.
  const openrouter = createOpenRouter({ apiKey: key })
  try {
    const { object } = await generateObject({
      model: openrouter.chat(model || DEFAULT_MODEL, { structuredOutputs: { strict: false } }),
      schema: EnhanceResponseSchema,
      system: ENHANCE_SYSTEM_PROMPT,
      prompt: description,
    })
    return { ok: true, ...assembleEnhanced(raw, object) }
  } catch (err) {
    const mapped = mapError(err)
    if (mapped.ok) return { ok: false, error: { type: 'network', message: 'Unexpected error. Try again.' } }
    return mapped
  }
}
