/*
 * Pure prompt helpers shared by the content script, the background script and the tests.
 * No DOM, no network. Loaded as a classic script (content scripts can't be ES modules),
 * so it publishes itself on globalThis.MJPH.
 */
;(function (root) {
  'use strict'

  const DEFAULT_MODEL = 'openai/gpt-4o-mini'

  const SYSTEM_PROMPT = `You are an expert Midjourney prompt writer.
Rewrite the user's image idea into one richer, more evocative Midjourney prompt.
Keep the user's subject and intent; add concrete visual detail: medium or style, lighting, camera or lens, composition, color, mood.
Write comma-separated descriptive phrases, at most 60 words.
Return ONLY the prompt text: no quotes, no explanations, no "/imagine", and no Midjourney parameters (nothing starting with --).`

  /**
   * Same rules as src/domain/prompt/sanitize.ts (the web app's single chokepoint):
   * LLM output must not be able to inject Midjourney syntax.
   */
  function sanitize(text) {
    return String(text)
      .replace(/\r\n|\r|\n/g, ' ')
      .replace(/::/g, ':')
      .replace(/--/g, '-')
      .replace(/^,+/, '')
      .replace(/,+$/, '')
  }

  /**
   * Split a Midjourney prompt into leading image URLs, the text description, and the
   * trailing parameters. "a cat https://x --ar 16:9" is not valid MJ, so we only treat
   * URLs at the very start as image prompts.
   */
  function splitPrompt(raw) {
    let rest = String(raw).trim().replace(/^\/imagine\s+(prompt:\s*)?/i, '')

    const urls = []
    let m
    while ((m = rest.match(/^(https?:\/\/\S+|<https?:\/\/\S+>)\s*/i))) {
      urls.push(m[1])
      rest = rest.slice(m[0].length)
    }

    // Parameters start at the first "--" that begins a word.
    const flagMatch = rest.match(/(^|\s)--[a-z]/i)
    let description = rest
    let params = ''
    if (flagMatch) {
      const idx = flagMatch.index + flagMatch[1].length
      description = rest.slice(0, idx)
      params = rest.slice(idx)
    }

    return {
      urls: urls.join(' '),
      description: description.trim().replace(/[\s,]+$/, ''),
      params: params.trim(),
    }
  }

  /** Strip the wrapping a chatty model tends to add, then sanitize. */
  function cleanModelOutput(text) {
    let out = String(text || '').trim()
    const stripQuotes = (s) => s.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim()
    out = out.replace(/^```[a-z]*\s*|\s*```$/gi, '')
    out = stripQuotes(out)
    out = out.replace(/^\/imagine\s+(prompt:\s*)?/i, '')
    out = out.replace(/^(enhanced\s+)?prompt\s*:\s*/i, '')
    out = stripQuotes(out)
    // Drop any parameters the model added despite instructions; the user's own are re-attached.
    const flag = out.match(/(^|\s)--[a-z]/i)
    if (flag) out = out.slice(0, flag.index)
    return sanitize(out).replace(/\s+/g, ' ').trim()
  }

  function joinPrompt(parts) {
    return [parts.urls, parts.description, parts.params].filter(Boolean).join(' ')
  }

  /** Build the OpenRouter / OpenAI chat-completions request body. */
  function buildRequest(description, model) {
    return {
      model: model || DEFAULT_MODEL,
      temperature: 0.8,
      max_tokens: 300,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
    }
  }

  function errorForStatus(status) {
    if (status === 401 || status === 403) return 'Invalid or missing API key. Open settings to update it.'
    if (status === 402) return 'Your OpenRouter account is out of credits.'
    if (status === 429) return 'Rate limit reached. Wait a moment and try again.'
    if (status >= 400 && status < 500) return 'OpenRouter rejected the request. Check the model id in settings.'
    return 'Could not reach OpenRouter. Check your connection.'
  }

  const api = {
    DEFAULT_MODEL,
    SYSTEM_PROMPT,
    sanitize,
    splitPrompt,
    cleanModelOutput,
    joinPrompt,
    buildRequest,
    errorForStatus,
  }

  root.MJPH = api
})(typeof globalThis !== 'undefined' ? globalThis : this)
