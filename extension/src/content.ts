import type { EnhanceReply, ExtMessage } from './messages'

// Injects a single "Enhance prompt" button next to midjourney.com's prompt box.
// UI lives in a closed shadow root so the site's CSS can't touch it and the
// site's scripts can't reach into it. All text is set with textContent.

const HOST_ID = 'mjph-enhance-host'

function isVisible(el: Element): boolean {
  const r = el.getBoundingClientRect()
  return r.width > 40 && r.height > 10
}

/** Midjourney's prompt box: prefer the known id/placeholder, else the widest visible textarea. */
function findPromptBox(): HTMLTextAreaElement | null {
  const all = Array.from(document.querySelectorAll('textarea')).filter(isVisible)
  if (all.length === 0) return null
  const known = all.find(
    (t) => t.id === 'desktop_input_bar' || /imagine/i.test(t.placeholder) || /prompt/i.test(t.placeholder),
  )
  if (known) return known
  return all.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]
}

/** Replace the box's text in a way React notices, keeping native Ctrl+Z when possible. */
function setBoxText(box: HTMLTextAreaElement, text: string) {
  box.focus()
  box.select()
  let ok = false
  try {
    ok = document.execCommand('insertText', false, text) && box.value === text
  } catch {
    ok = false
  }
  if (!ok) {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
    if (setter) setter.call(box, text)
    else box.value = text
    box.dispatchEvent(new Event('input', { bubbles: true }))
  }
  box.setSelectionRange(text.length, text.length)
}

const STYLE = `
  :host { all: initial; }
  .wrap { position: fixed; z-index: 2147483646; display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
          font: 500 13px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; }
  button.enh { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
          border-radius: 999px; color: #fff; background: linear-gradient(135deg, #6d5dfc, #b05cf0);
          box-shadow: 0 2px 10px rgba(0,0,0,.25); white-space: nowrap; }
  button.enh:hover { filter: brightness(1.1); }
  button.enh:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  button.enh[disabled] { opacity: .7; cursor: progress; }
  .spin { width: 12px; height: 12px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%;
          animation: s .8s linear infinite; display: none; }
  button.enh[disabled] .spin { display: inline-block; }
  @keyframes s { to { transform: rotate(360deg); } }
  .toast { max-width: 360px; padding: 8px 12px; border-radius: 10px; background: #1d1d22; color: #eee;
           box-shadow: 0 4px 16px rgba(0,0,0,.35); display: none; }
  .toast.err { background: #3a1518; color: #ffd7d9; }
  .toast button { all: unset; cursor: pointer; margin-left: 10px; text-decoration: underline; color: inherit; }
`

function mount() {
  if (document.getElementById(HOST_ID)) return
  const host = document.createElement('div')
  host.id = HOST_ID
  const root = host.attachShadow({ mode: 'closed' })
  const style = document.createElement('style')
  style.textContent = STYLE
  const wrap = document.createElement('div')
  wrap.className = 'wrap'
  const toast = document.createElement('div')
  toast.className = 'toast'
  toast.setAttribute('role', 'status')
  const btn = document.createElement('button')
  btn.className = 'enh'
  btn.type = 'button'
  const spin = document.createElement('span')
  spin.className = 'spin'
  const label = document.createElement('span')
  label.textContent = '✨ Enhance prompt'
  btn.append(spin, label)
  btn.title = 'Add style, lighting, camera, composition, color and mood to your prompt'
  wrap.append(toast, btn)
  root.append(style, wrap)
  document.documentElement.appendChild(host)

  let box: HTMLTextAreaElement | null = null
  let toastTimer = 0

  function showToast(text: string, opts: { error?: boolean; action?: { label: string; run: () => void } } = {}) {
    window.clearTimeout(toastTimer)
    toast.replaceChildren()
    toast.className = opts.error ? 'toast err' : 'toast'
    const span = document.createElement('span')
    span.textContent = text
    toast.append(span)
    if (opts.action) {
      const a = document.createElement('button')
      a.type = 'button'
      a.textContent = opts.action.label
      const run = opts.action.run
      a.addEventListener('click', () => {
        toast.style.display = 'none'
        run()
      })
      toast.append(a)
    }
    toast.style.display = 'block'
    toastTimer = window.setTimeout(() => (toast.style.display = 'none'), opts.action ? 12000 : 5000)
  }

  function place() {
    box = findPromptBox()
    if (!box || !box.isConnected) {
      wrap.style.display = 'none'
      return
    }
    const r = box.getBoundingClientRect()
    wrap.style.display = 'flex'
    // Sit just above the box's top-right corner so it never covers Midjourney's own controls.
    wrap.style.right = `${Math.max(8, window.innerWidth - r.right)}px`
    wrap.style.bottom = `${Math.max(8, window.innerHeight - r.top + 6)}px`
  }

  let raf = 0
  const schedule = () => {
    if (raf) return
    raf = requestAnimationFrame(() => {
      raf = 0
      place()
    })
  }
  window.addEventListener('resize', schedule)
  window.addEventListener('scroll', schedule, true)
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true })
  window.setInterval(schedule, 1000) // cheap safety net for layout changes the observer misses
  place()

  btn.addEventListener('click', async () => {
    const target = box ?? findPromptBox()
    if (!target) return
    const before = target.value
    if (!before.trim()) {
      showToast('Type a prompt first, then enhance it.')
      target.focus()
      return
    }
    btn.disabled = true
    label.textContent = 'Enhancing…'
    try {
      const msg: ExtMessage = { type: 'enhance', prompt: before }
      const res = await browser.runtime.sendMessage<EnhanceReply>(msg)
      if (!res) throw new Error('no reply')
      if (!res.ok) {
        const open = () => void browser.runtime.sendMessage({ type: 'openOptions' } satisfies ExtMessage)
        showToast(res.error.message, {
          error: true,
          action: res.error.type === 'auth' ? { label: 'Open settings', run: open } : undefined,
        })
        return
      }
      if (res.added.length === 0) {
        showToast('Your prompt already covers style, lighting, camera, composition, color and mood.')
        return
      }
      if (target.value !== before) {
        showToast('The prompt changed while enhancing. Try again.', { error: true })
        return
      }
      setBoxText(target, res.prompt)
      showToast(`Added: ${res.added.join(', ')}`, { action: { label: 'Undo', run: () => setBoxText(target, before) } })
    } catch {
      showToast('Could not reach the extension. Reload the page and try again.', { error: true })
    } finally {
      btn.disabled = false
      label.textContent = '✨ Enhance prompt'
    }
  })
}

mount()
