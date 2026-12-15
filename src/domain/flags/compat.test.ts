import { describe, test, expect } from 'vitest'
import { resolveFlags, getPromptHints } from './compat'

function state(versionId: string | null, values: Record<string, unknown>) {
  const setFlags = Object.fromEntries(Object.keys(values).map((k) => [k, true]))
  return { versionId, flagValues: values, setFlags }
}

const ids = (r: ReturnType<typeof resolveFlags>) => r.flags.map((f) => f.flagId)
const hintIds = (h: ReturnType<typeof getPromptHints>) => h.map((x) => x.id)

describe('resolveFlags', () => {
  test('emits in canonical order regardless of set order', () => {
    const r = resolveFlags(state('v9', { thinking: true, seed: 1, ar: '16:9', stylize: 50 }))
    expect(ids(r)).toEqual(['ar', 'stylize', 'seed', 'thinking'])
    expect(r.omitted).toEqual([])
  })

  test('unset flags are not emitted', () => {
    const r = resolveFlags({ versionId: 'v9', flagValues: { stylize: 50 }, setFlags: { stylize: false } })
    expect(r.flags).toEqual([])
  })

  test('thinking on V8.2 is left out with a warning', () => {
    const r = resolveFlags(state('v8.2', { thinking: true }))
    expect(r.flags).toEqual([])
    expect(r.omitted).toHaveLength(1)
    expect(r.omitted[0].level).toBe('warning')
    expect(r.omitted[0].message).toMatch(/V9 only/)
    expect(r.omitted[0].message).toMatch(/Rerun \(Thinking\)/)
  })

  test('tile x on V7 is left out; plain tile is kept', () => {
    expect(resolveFlags(state('v7', { tile: 'x' })).omitted[0].message).toMatch(/new in V9/)
    expect(ids(resolveFlags(state('v7', { tile: 'both' })))).toEqual(['tile'])
    expect(ids(resolveFlags(state('v9', { tile: 'y' })))).toEqual(['tile'])
  })

  test('oref is V7 only; ow follows it', () => {
    expect(ids(resolveFlags(state('v7', { oref: 'https://x/a.png', ow: 300 })))).toEqual(['oref', 'ow'])
    const r = resolveFlags(state('v9', { oref: 'https://x/a.png', ow: 300 }))
    expect(r.flags).toEqual([])
    expect(r.omitted.map((h) => h.id)).toEqual(['omitted-oref', 'omitted-ow'])
    expect(r.omitted[0].message).toMatch(/Edit Model/)
  })

  test('sw without sref is left out', () => {
    const r = resolveFlags(state('v9', { sw: 200 }))
    expect(r.flags).toEqual([])
    expect(r.omitted[0].message).toMatch(/needs Style Reference/)
    expect(ids(resolveFlags(state('v9', { sref: '123', sw: 200 })))).toEqual(['sref', 'sw'])
  })

  test('sd/hd left out on V7 and Niji', () => {
    expect(resolveFlags(state('v7', { quality: 'hd' })).flags).toEqual([])
    expect(resolveFlags(state('niji7', { quality: 'sd' })).flags).toEqual([])
    expect(ids(resolveFlags(state('v8.2', { quality: 'hd' })))).toEqual(['quality'])
  })

  test('no version emits everything (account default unknown)', () => {
    const r = resolveFlags(state(null, { thinking: true, oref: 'u', quality: 'hd' }))
    expect(ids(r)).toEqual(['oref', 'thinking', 'quality'])
    expect(r.omitted).toEqual([])
  })
})

describe('getPromptHints', () => {
  const base = { intent: 'a cat', chips: [] as { label: string; enabled: boolean }[] }

  test('no hints for a plain V9 prompt', () => {
    expect(getPromptHints({ ...base, ...state('v9', { ar: '1:1' }) })).toEqual([])
  })

  test('niji tip', () => {
    expect(hintIds(getPromptHints({ ...base, ...state('niji7', {}) }))).toEqual(['version-tip-niji7'])
  })

  test('quoted text on V9 without thinking suggests thinking', () => {
    const intent = 'a diner sign that reads "OPEN ALL NIGHT"'
    expect(hintIds(getPromptHints({ ...base, intent, ...state('v9', {}) }))).toEqual(['text-thinking'])
    expect(getPromptHints({ ...base, intent, ...state('v9', { thinking: true }) })).toEqual([])
    expect(getPromptHints({ ...base, intent, ...state('v8.2', {}) })).toEqual([])
  })

  test('quoted text in an enabled chip counts', () => {
    const chips = [{ label: 'label reads “SALE”', enabled: true }]
    expect(hintIds(getPromptHints({ ...base, chips, ...state('v9', {}) }))).toEqual(['text-thinking'])
  })

  test('HD with chaos >= 20 warns about cost', () => {
    expect(hintIds(getPromptHints({ ...base, ...state('v9', { quality: 'hd', chaos: 20 }) }))).toEqual(['hd-chaos'])
    expect(getPromptHints({ ...base, ...state('v9', { quality: 'hd', chaos: 19 }) })).toEqual([])
    expect(getPromptHints({ ...base, ...state('v9', { quality: 'sd', chaos: 80 }) })).toEqual([])
  })

  test('raw with stylize > 200 warns', () => {
    expect(hintIds(getPromptHints({ ...base, ...state('v9', { raw: true, stylize: 201 }) }))).toEqual(['raw-stylize'])
    expect(getPromptHints({ ...base, ...state('v9', { raw: true, stylize: 200 }) })).toEqual([])
  })

  test('more than 6 --no items warns', () => {
    const no = 'a, b, c, d, e, f, g'
    expect(hintIds(getPromptHints({ ...base, ...state('v9', { no }) }))).toEqual(['no-count'])
    expect(getPromptHints({ ...base, ...state('v9', { no: 'a, b, c, d, e, f' }) })).toEqual([])
  })

  test('no version with version-specific flags gives a tip', () => {
    const hints = getPromptHints({ ...base, ...state(null, { thinking: true, tile: 'x' }) })
    expect(hintIds(hints)).toEqual(['no-version'])
    expect(hints[0].message).toContain('--tile x')
    expect(hints[0].message).toContain('--thinking')
  })

  test('omitted-flag warnings come first', () => {
    const hints = getPromptHints({ ...base, ...state('niji7', { thinking: true }) })
    expect(hintIds(hints)).toEqual(['omitted-thinking', 'version-tip-niji7'])
  })
})
