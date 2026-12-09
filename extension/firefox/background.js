/*
 * Background event page. Holds the only network call: browser → openrouter.ai directly.
 * Doing it here (not in the content script) keeps the key out of midjourney.com's page
 * context and sidesteps the page's CSP.
 */
/* global MJPH, browser */
'use strict'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

async function enhance(text) {
  const { apiKey = '', model = '' } = await browser.storage.local.get(['apiKey', 'model'])
  if (!apiKey.trim()) {
    return { ok: false, error: 'No API key set. Open settings to add your OpenRouter key.', needsSettings: true }
  }

  const parts = MJPH.splitPrompt(text)
  if (!parts.description) {
    return { ok: false, error: 'Type an idea in the prompt box first.' }
  }

  let res
  try {
    res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
        'X-Title': 'Midjourney Prompt Helper',
      },
      body: JSON.stringify(MJPH.buildRequest(parts.description, model.trim())),
    })
  } catch {
    return { ok: false, error: 'Could not reach OpenRouter. Check your connection.' }
  }

  if (!res.ok) {
    const auth = res.status === 401 || res.status === 403
    return { ok: false, error: MJPH.errorForStatus(res.status), needsSettings: auth }
  }

  let data
  try {
    data = await res.json()
  } catch {
    return { ok: false, error: 'Model returned an unreadable response. Try again.' }
  }

  const enhanced = MJPH.cleanModelOutput(data?.choices?.[0]?.message?.content)
  if (!enhanced) {
    return { ok: false, error: 'Model returned an empty response. Try again.' }
  }

  return { ok: true, prompt: MJPH.joinPrompt({ ...parts, description: enhanced }) }
}

browser.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'enhance' && typeof msg.text === 'string') return enhance(msg.text)
  if (msg?.type === 'openOptions') return browser.runtime.openOptionsPage()
  return undefined
})

browser.action.onClicked.addListener(() => browser.runtime.openOptionsPage())
