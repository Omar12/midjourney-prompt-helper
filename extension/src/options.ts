import { DEFAULT_MODEL } from '@/domain/ai/models'
import { STORAGE_KEY, STORAGE_MODEL } from './messages'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const keyEl = $<HTMLInputElement>('key')
const modelEl = $<HTMLInputElement>('model')
const status = $<HTMLDivElement>('status')

modelEl.placeholder = DEFAULT_MODEL

function say(text: string) {
  status.textContent = text
}

async function load() {
  const s = await browser.storage.local.get([STORAGE_KEY, STORAGE_MODEL])
  keyEl.value = typeof s[STORAGE_KEY] === 'string' ? (s[STORAGE_KEY] as string) : ''
  modelEl.value = typeof s[STORAGE_MODEL] === 'string' ? (s[STORAGE_MODEL] as string) : ''
  say(keyEl.value ? 'Key saved.' : 'No key saved yet.')
}

$('save').addEventListener('click', async () => {
  await browser.storage.local.set({ [STORAGE_KEY]: keyEl.value.trim(), [STORAGE_MODEL]: modelEl.value.trim() })
  say('Saved.')
})

$('show').addEventListener('click', (e) => {
  const showing = keyEl.type === 'text'
  keyEl.type = showing ? 'password' : 'text'
  ;(e.currentTarget as HTMLButtonElement).textContent = showing ? 'Show key' : 'Hide key'
})

$('clear').addEventListener('click', async () => {
  await browser.storage.local.remove(STORAGE_KEY)
  keyEl.value = ''
  say('Key cleared.')
})

void load()
