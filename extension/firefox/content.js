/*
 * Content script for midjourney.com. Finds the prompt text area and puts an
 * "Enhance prompt" button directly under it. midjourney.com is a single-page app
 * that re-renders freely, so a MutationObserver keeps the button attached.
 *
 * The button lives in a closed shadow root, so the site's CSS can't restyle it and
 * the site's scripts can't reach into it.
 */
/* global browser */
'use strict'

;(function () {
  const HOST_ATTR = 'data-mjph-enhance'

  // Most specific first. If Midjourney renames things, add the new selector here.
  const TEXTAREA_SELECTORS = [
    'textarea#desktop_input_bar',
    'textarea[placeholder*="imagine" i]',
    'textarea[name="prompt"]',
    'textarea[aria-label*="prompt" i]',
  ]

  function isVisible(el) {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
  }

  function findTextarea() {
    for (const sel of TEXTAREA_SELECTORS) {
      for (const el of document.querySelectorAll(sel)) if (isVisible(el)) return el
    }
    return null
  }

  /**
   * The textarea usually sits in a horizontal flex row next to icon buttons. Inserting
   * right after it would put our button beside it, not under it, so climb out of any
   * horizontal row first.
   */
  function findAnchor(textarea) {
    let el = textarea
    for (let i = 0; i < 6; i++) {
      const parent = el.parentElement
      if (!parent || parent === document.body) break
      const cs = getComputedStyle(parent)
      const isRow =
        (cs.display.includes('flex') && !cs.flexDirection.startsWith('column')) || cs.display.includes('grid')
      if (!isRow) break
      el = parent
    }
    return el
  }

  /** Replace the textarea's text so the site's React state sees the change (and Ctrl+Z works). */
  function setPromptText(textarea, text) {
    textarea.focus()
    textarea.select()
    let inserted = false
    try {
      inserted = document.execCommand('insertText', false, text)
    } catch {
      inserted = false
    }
    if (!inserted || textarea.value !== text) {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
      setter.call(textarea, text)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      textarea.dispatchEvent(new Event('change', { bubbles: true }))
    }
    textarea.setSelectionRange(text.length, text.length)
  }

  const STYLE = `
    :host { all: initial; display: block; }
    .bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
      padding: 6px 2px 2px; font: 500 13px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; }
    button { font: inherit; cursor: pointer; border-radius: 999px; }
    .enhance { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px;
      border: 1px solid rgba(127,127,127,.35); background: #1f1b2e; color: #fff; }
    .enhance:hover:not(:disabled) { background: #2d2745; }
    .enhance:focus-visible, .link:focus-visible { outline: 2px solid #8b7cf6; outline-offset: 2px; }
    .enhance:disabled { opacity: .6; cursor: progress; }
    .link { border: 0; background: none; padding: 0; color: #8b7cf6; text-decoration: underline; }
    .status { color: #6b6b76; }
    .status.error { color: #d0453a; }
    .spark { color: #f5d06f; }
    @media (prefers-color-scheme: dark) {
      .enhance { background: #f4f2fb; color: #17141f; }
      .enhance:hover:not(:disabled) { background: #fff; }
      .status { color: #a3a3ad; }
      .status.error { color: #ff7a6e; }
      .spark { color: #8b6cf6; }
    }
  `

  function createBar(getTextarea) {
    const host = document.createElement('div')
    host.setAttribute(HOST_ATTR, '')
    const root = host.attachShadow({ mode: 'closed' })

    const style = document.createElement('style')
    style.textContent = STYLE

    const bar = document.createElement('div')
    bar.className = 'bar'

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'enhance'
    button.title = 'Rewrite this idea into a richer Midjourney prompt (your --flags are kept)'
    const spark = document.createElement('span')
    spark.className = 'spark'
    spark.setAttribute('aria-hidden', 'true')
    spark.textContent = '✦'
    const label = document.createElement('span')
    label.textContent = 'Enhance prompt'
    button.append(spark, label)

    const status = document.createElement('span')
    status.className = 'status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    const undo = document.createElement('button')
    undo.type = 'button'
    undo.className = 'link'
    undo.textContent = 'Undo'
    undo.hidden = true

    const settings = document.createElement('button')
    settings.type = 'button'
    settings.className = 'link'
    settings.textContent = 'Open settings'
    settings.hidden = true

    bar.append(button, status, undo, settings)
    root.append(style, bar)

    let previous = null

    function showStatus(text, isError) {
      status.textContent = text
      status.classList.toggle('error', Boolean(isError))
    }

    button.addEventListener('click', async () => {
      const textarea = getTextarea()
      if (!textarea) return
      const original = textarea.value
      if (!original.trim()) {
        showStatus('Type an idea in the prompt box first.', true)
        return
      }

      button.disabled = true
      label.textContent = 'Enhancing…'
      undo.hidden = true
      settings.hidden = true
      showStatus('', false)

      let result
      try {
        result = await browser.runtime.sendMessage({ type: 'enhance', text: original })
      } catch {
        result = { ok: false, error: 'The extension could not respond. Reload the page and try again.' }
      }

      button.disabled = false
      label.textContent = 'Enhance prompt'

      if (result && result.ok) {
        const current = getTextarea()
        if (current) setPromptText(current, result.prompt)
        previous = original
        undo.hidden = false
        showStatus('Enhanced. Review it, then press Enter to submit.', false)
      } else {
        showStatus((result && result.error) || 'Something went wrong. Try again.', true)
        settings.hidden = !(result && result.needsSettings)
      }
    })

    undo.addEventListener('click', () => {
      const textarea = getTextarea()
      if (textarea && previous !== null) setPromptText(textarea, previous)
      previous = null
      undo.hidden = true
      showStatus('', false)
    })

    settings.addEventListener('click', () => {
      browser.runtime.sendMessage({ type: 'openOptions' }).catch(() => {})
    })

    return host
  }

  let currentTextarea = null
  let currentHost = null

  function ensureButton() {
    const textarea = findTextarea()
    if (!textarea) return

    if (currentHost && currentHost.isConnected && currentTextarea === textarea) {
      // Still in place? Re-anchor if the site moved things around.
      const anchor = findAnchor(textarea)
      if (anchor.nextElementSibling === currentHost) return
      anchor.after(currentHost)
      return
    }

    if (currentHost) currentHost.remove()
    document.querySelectorAll(`[${HOST_ATTR}]`).forEach((n) => n.remove())

    currentTextarea = textarea
    currentHost = createBar(() => (currentTextarea && currentTextarea.isConnected ? currentTextarea : findTextarea()))
    findAnchor(textarea).after(currentHost)
  }

  let scheduled = false
  function schedule() {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(() => {
      scheduled = false
      ensureButton()
    })
  }

  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true })
  ensureButton()
})()
