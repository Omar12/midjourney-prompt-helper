// Run: node --test extension/test
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

// Load it the way Firefox does: as a classic script that publishes globalThis.MJPH.
const ctx = vm.createContext({})
vm.runInContext(fs.readFileSync(path.join(__dirname, '../firefox/lib/prompt.js'), 'utf8'), ctx)
const P = ctx.MJPH

test('splitPrompt separates description and params', () => {
  assert.deepEqual({ ...P.splitPrompt('a red fox in snow --ar 16:9 --v 7') }, {
    urls: '',
    description: 'a red fox in snow',
    params: '--ar 16:9 --v 7',
  })
})

test('splitPrompt keeps leading image URLs and strips /imagine', () => {
  const p = P.splitPrompt('/imagine prompt: https://a.com/x.png  https://b.com/y.jpg castle, --no people')
  assert.equal(p.urls, 'https://a.com/x.png https://b.com/y.jpg')
  assert.equal(p.description, 'castle')
  assert.equal(p.params, '--no people')
})

test('splitPrompt does not treat mid-word dashes as params', () => {
  assert.equal(P.splitPrompt('sci--fi city').params, '')
})

test('cleanModelOutput strips wrappers, model-added flags and MJ syntax', () => {
  assert.equal(P.cleanModelOutput('"Prompt: misty forest:: glowing\nmoss --ar 1:1"'), 'misty forest: glowing moss')
  assert.equal(P.cleanModelOutput('```\n/imagine prompt: neon city,\n```'), 'neon city')
  assert.equal(P.cleanModelOutput(undefined), '')
})

test('joinPrompt re-attaches the user params unchanged', () => {
  const parts = P.splitPrompt('https://a.com/i.png fox --ar 3:2 --stylize 250')
  assert.equal(
    P.joinPrompt({ ...parts, description: 'arctic fox, golden hour' }),
    'https://a.com/i.png arctic fox, golden hour --ar 3:2 --stylize 250',
  )
})

test('buildRequest falls back to the default model', () => {
  assert.equal(P.buildRequest('x', '').model, P.DEFAULT_MODEL)
  assert.equal(P.buildRequest('x', 'anthropic/claude-x').model, 'anthropic/claude-x')
})

test('errorForStatus maps auth errors', () => {
  assert.match(P.errorForStatus(401), /API key/)
  assert.match(P.errorForStatus(500), /reach OpenRouter/)
})
