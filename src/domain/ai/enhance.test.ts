import { describe, it, expect } from 'vitest'
import { splitPrompt, assembleEnhanced, type EnhancePicks } from './enhance'

const none: EnhancePicks = {
  styleMedium: null,
  lighting: null,
  cameraLens: null,
  composition: null,
  color: null,
  mood: null,
}

describe('splitPrompt', () => {
  it('returns the whole text when there are no flags', () => {
    expect(splitPrompt('  a fox in snow ')).toEqual({ description: 'a fox in snow', flags: '' })
  })
  it('splits at the first --flag', () => {
    expect(splitPrompt('a fox in snow --ar 16:9 --v 7')).toEqual({
      description: 'a fox in snow',
      flags: '--ar 16:9 --v 7',
    })
  })
  it('handles a flags-only prompt', () => {
    expect(splitPrompt('--ar 1:1')).toEqual({ description: '', flags: '--ar 1:1' })
  })
  it('does not treat a hyphenated word as a flag', () => {
    expect(splitPrompt('a well-lit room').flags).toBe('')
  })
})

describe('assembleEnhanced', () => {
  it('appends picks in category order and keeps flags at the end', () => {
    const r = assembleEnhanced('a fox in snow --ar 16:9', {
      ...none,
      styleMedium: { label: 'oil painting' },
      lighting: { label: 'golden hour' },
      mood: { label: 'serene' },
    })
    expect(r.prompt).toBe('a fox in snow, oil painting, golden hour, serene --ar 16:9')
    expect(r.added).toEqual(['oil painting', 'golden hour', 'serene'])
  })

  it('skips picks the prompt already contains and duplicates', () => {
    const r = assembleEnhanced('cinematic shot of a fox', {
      ...none,
      styleMedium: { label: 'Cinematic' },
      lighting: { label: 'neon glow' },
      color: { label: 'Neon Glow' },
    })
    expect(r.prompt).toBe('cinematic shot of a fox, neon glow')
  })

  it('sanitizes model output so it cannot inject flags or weights', () => {
    const r = assembleEnhanced('a fox', { ...none, mood: { label: 'calm --no fox::2' } })
    expect(r.prompt).toBe('a fox, calm -no fox:2')
  })

  it('returns the original text unchanged when nothing is picked', () => {
    expect(assembleEnhanced('a fox, --v 7', none).prompt).toBe('a fox --v 7')
  })
})
