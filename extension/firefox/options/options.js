/* global MJPH, browser */
'use strict'

const ORIGINS = ['https://www.midjourney.com/*', 'https://midjourney.com/*', 'https://openrouter.ai/*']

const $ = (id) => document.getElementById(id)
const keyInput = $('key')
const modelInput = $('model')
const msg = $('msg')

modelInput.placeholder = MJPH.DEFAULT_MODEL

function flash(text) {
  msg.textContent = text
  setTimeout(() => {
    if (msg.textContent === text) msg.textContent = ''
  }, 2500)
}

async function load() {
  const { apiKey = '', model = '' } = await browser.storage.local.get(['apiKey', 'model'])
  keyInput.value = apiKey
  modelInput.value = model
  // MV3 host permissions can be withheld by the user; surface that instead of a silently missing button.
  $('perm').hidden = await browser.permissions.contains({ origins: ORIGINS })
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  await browser.storage.local.set({ apiKey: keyInput.value.trim(), model: modelInput.value.trim() })
  flash('Saved.')
})

$('clear').addEventListener('click', async () => {
  await browser.storage.local.remove('apiKey')
  keyInput.value = ''
  flash('Key cleared.')
})

$('toggle').addEventListener('click', (e) => {
  const show = keyInput.type === 'password'
  keyInput.type = show ? 'text' : 'password'
  e.currentTarget.textContent = show ? 'Hide' : 'Show'
  e.currentTarget.setAttribute('aria-pressed', String(show))
})

$('grant').addEventListener('click', async () => {
  // Must be called directly from the click handler (user gesture).
  const granted = await browser.permissions.request({ origins: ORIGINS })
  $('perm').hidden = granted
})

load()
