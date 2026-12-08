import { enhancePrompt } from '@/domain/ai/enhance'
import { DEFAULT_MODEL } from '@/domain/ai/models'
import { STORAGE_KEY, STORAGE_MODEL, type ExtMessage, type EnhanceReply } from './messages'

// The API key only ever lives here and in the settings page. The content
// script on midjourney.com sends the prompt text and gets text back; it never
// sees the key.

async function handleEnhance(prompt: string): Promise<EnhanceReply> {
  const stored = await browser.storage.local.get([STORAGE_KEY, STORAGE_MODEL])
  const key = typeof stored[STORAGE_KEY] === 'string' ? (stored[STORAGE_KEY] as string) : ''
  const model = typeof stored[STORAGE_MODEL] === 'string' && stored[STORAGE_MODEL] ? (stored[STORAGE_MODEL] as string) : DEFAULT_MODEL
  return enhancePrompt(String(prompt ?? '').slice(0, 4000), key, model)
}

browser.runtime.onMessage.addListener((raw) => {
  const msg = raw as ExtMessage
  if (msg?.type === 'enhance') return handleEnhance(msg.prompt)
  if (msg?.type === 'openOptions') return browser.runtime.openOptionsPage()
  return undefined
})

browser.action.onClicked.addListener(() => {
  void browser.runtime.openOptionsPage()
})
