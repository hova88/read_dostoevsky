import { cast, mentions, relations } from './crime-cast'
import './crime-companion.css'
import { mapMarkup, layoutMap } from './crime-map'

type Anchor = { first: number; start: number; last: number; end: number; quote: string }
type Note = Anchor & { id: string; body: string }
const prefix = 'read-dostoevsky:crime-zh:note:'
const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]!))

export function attachCompanion(shell: HTMLElement, pause: () => void) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const tools = document.querySelector<HTMLElement>('.companion-tools')!
  tools.hidden = false
  const dialog = document.createElement('dialog')
  dialog.className = 'companion-dialog'
  dialog.setAttribute('aria-labelledby', 'companion-title')
  document.body.append(dialog)
  const pencil = document.createElement('button')
  pencil.className = 'note-pencil'
  pencil.textContent = '写批注'
  pencil.hidden = true
  document.body.append(pencil)
  const spans = Array.from(shell.querySelectorAll<HTMLElement>('[data-sentence]'))
  const noteRanges = new Map<string, Range>()
  let selected: Anchor | null = null
  let notes: Note[] = []

  function rangeFor(anchor: Anchor) {
    const start = spans[anchor.first]?.firstChild
    const end = spans[anchor.last]?.firstChild
    if (!start || !end || anchor.start > start.textContent!.length || anchor.end > end.textContent!.length) return
    const range = new Range()
    range.setStart(start, anchor.start)
    range.setEnd(end, anchor.end)
    if (range.toString() === anchor.quote) return range
  }

  function refreshNotes() {
    notes = []
    noteRanges.clear()
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue
      try {
        const note: Note = JSON.parse(localStorage.getItem(key)!)
        if (key !== prefix + note.id || typeof note.body !== 'string' || typeof note.quote !== 'string') continue
        notes.push(note)
        const range = rangeFor(note)
        if (range) noteRanges.set(note.id, range)
      } catch { continue }
    }
    notes.sort((a,b) => a.first - b.first || a.start - b.start)
    if (CSS.highlights) CSS.highlights.set('private-notes', new Highlight(...noteRanges.values()))
  }
  refreshNotes()
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) {
      refreshNotes()
      if (dialog.open && dialog.dataset.view === 'notes') noteList()
    }
  }, { signal })

  function open(title: string, html: string, view: string) {
    pause()
    pencil.hidden = true
    dialog.dataset.view = view
    dialog.innerHTML = `<header><h2 id="companion-title">${title}</h2><button type="button" data-close aria-label="关闭">×</button></header>${html}`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector<HTMLElement>('[data-close]')!.onclick = () => dialog.close()
  }

  function castIndex() {
    open('人物关系', `<button type="button" class="companion-link" data-index>查看全部人物</button><div class="cast-grid">${cast.map((p,i) => `<button data-person="${i}"><img src="./portraits/${i}.webp" alt=""><span>${p.names[1] || p.name}</span></button>`).join('')}</div>`, 'cast')
  }
  function person(id: number) {
    const p = cast[id]
    open('人物关系', `<div class="character-intro"><img src="./portraits/${id}.webp" alt="${p.name}的文学角色插画"><div><h3>${p.name}</h3><small>${p.names.slice(1).join(' · ')}</small></div></div>
      <p class="character-bio">${p.bio}</p><h4>与此人的关系</h4><div class="relation-list">${relations(id).map(r => `<button data-person="${r.id}"><span>${r.label}</span><strong>${cast[r.id].name}</strong><i aria-hidden="true">›</i></button>`).join('')}</div>
      <button class="companion-link" data-index>查看全部人物</button>`, 'person')
  }
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect()
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close()
    }
    const button = event.target instanceof Element && event.target.closest<HTMLElement>('button')
    if (!button) return
    if (button.dataset.person !== undefined) person(Number(button.dataset.person))
    if (button.hasAttribute('data-index')) {
      open('全书人物关系图', mapMarkup(), 'map')
      layoutMap(dialog)
    }
    if (button.dataset.note) {
      const note = notes.find(n => n.id === button.dataset.note)
      if (note) editor(note, note)
    }
  })

  function noteList() {
    open('我的批注', `<p class="companion-hint">批注仅保存在当前浏览器。选中正文后，点「写批注」。</p>
      ${notes.map(n => `<button class="note-entry" data-note="${escape(n.id)}"><q>${escape(n.quote)}</q><span>${escape(n.body)}</span></button>`).join('')}`, 'notes')
  }

  function editor(anchor: Anchor, old?: Note) {
    open(old ? '编辑批注' : '写批注', `<blockquote>${escape(anchor.quote)}</blockquote>
      <form><label for="note-body">我的想法</label><textarea id="note-body" rows="5" required></textarea>
      <p class="companion-hint" role="status">仅保存在当前浏览器</p><footer>
      ${old ? '<button type="button" data-delete>删除</button><button type="button" data-locate>回到原文</button>' : ''}
      <button type="submit">保存批注</button></footer></form>`, 'editor')
    const field = dialog.querySelector('textarea')!
    field.value = old?.body ?? ''
    field.focus()
    const status = dialog.querySelector('[role=status]')!
    dialog.querySelector('form')!.onsubmit = event => {
      event.preventDefault()
      if (!field.value.trim()) { field.focus(); return }
      const note: Note = { ...anchor, id: old?.id ?? crypto.randomUUID(), body: field.value.trim() }
      try { localStorage.setItem(prefix + note.id, JSON.stringify(note)) }
      catch { status.textContent = '保存失败，请检查浏览器存储空间或权限。'; return }
      refreshNotes()
      window.getSelection()?.removeAllRanges()
      noteList()
    }
    if (old) {
      dialog.querySelector<HTMLElement>('[data-delete]')!.onclick = () => {
        if (!window.confirm('删除这条私人批注？')) return
        localStorage.removeItem(prefix + old.id)
        refreshNotes()
        noteList()
      }
      dialog.querySelector<HTMLElement>('[data-locate]')!.onclick = () => {
        const range = rangeFor(anchor)
        if (!range) { status.textContent = '此版本中未找到原文。'; return }
        dialog.close()
        spans[anchor.first].scrollIntoView({ block: 'center', behavior: 'instant' })
      }
    }
  }

  function selectionChanged() {
    const sel = window.getSelection()
    pencil.hidden = true
    selected = null
    if (!sel?.rangeCount || sel.isCollapsed || dialog.open) return
    const range = sel.getRangeAt(0)
    if (!shell.contains(range.commonAncestorContainer)) return
    // Browser selection may end on a paragraph or span boundary. Normalize both ends to text.
    const parent = range.commonAncestorContainer
    const root = parent.nodeType === Node.TEXT_NODE ? parent.parentElement! : parent as Element
    const candidates = root.matches('[data-sentence]') ? [root as HTMLElement] : root.querySelectorAll<HTMLElement>('[data-sentence]')
    const touched = Array.from(candidates).filter(s => s.firstChild && range.intersectsNode(s.firstChild))
    if (!touched.length) return
    const first = touched[0], last = touched[touched.length-1]
    const start = range.startContainer === first.firstChild ? range.startOffset : 0
    const end = range.endContainer === last.firstChild ? range.endOffset : last.textContent!.length
    const normalized = new Range()
    normalized.setStart(first.firstChild!, start)
    normalized.setEnd(last.firstChild!, end)
    const quote = normalized.toString()
    if (!quote.trim()) return
    selected = { first: Number(first.dataset.sentence), start, last: Number(last.dataset.sentence), end, quote }
    const rect = range.getBoundingClientRect()
    if (rect.bottom < 0 || rect.top > innerHeight) return
    pencil.style.left = Math.max(8, Math.min(rect.left, innerWidth - 90)) + 'px'
    pencil.style.top = Math.max(65, Math.min(rect.bottom + 5, innerHeight - 50)) + 'px'
    pencil.hidden = false
  }
  document.addEventListener('selectionchange', selectionChanged, { signal })
  window.addEventListener('scroll', () => { if (selected) selectionChanged() }, { signal, passive: true })
  pencil.onpointerdown = e => e.preventDefault()
  pencil.onclick = () => { if (selected) editor(selected) }
  tools.querySelector<HTMLElement>('[data-notes]')!.onclick = () => selected ? editor(selected) : noteList()
  tools.querySelector<HTMLElement>('[data-cast]')!.onclick = castIndex

  // Keep reader text nodes intact so caret dragging and audio timing use the same offsets.
  const nameMark = typeof Highlight === 'function' ? new Highlight() : null
  if (nameMark) CSS.highlights.set('cast-names', nameMark)
  const visible = new Map<Element, Range[]>()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const ranges = visible.get(entry.target) ?? []
      if (!entry.isIntersecting) {
        for (const r of ranges) nameMark?.delete(r)
        visible.delete(entry.target)
      } else if (!visible.has(entry.target)) {
        for (const span of entry.target.querySelectorAll('[data-sentence]')) {
          for (const m of mentions(span.textContent!)) {
            const r = new Range()
            r.setStart(span.firstChild!, m.start)
            r.setEnd(span.firstChild!, m.end)
            nameMark?.add(r)
            ranges.push(r)
          }
        }
        visible.set(entry.target, ranges)
      }
    }
  }, { rootMargin: '120px' })
  if (nameMark) shell.querySelectorAll('.book-body p').forEach(p => observer.observe(p))
  shell.addEventListener('click', event => {
    if (window.getSelection()?.toString()) return
    const span = event.target instanceof Element && event.target.closest('[data-sentence]')
    if (!span) return
    const hits = (r: Range) => Array.from(r.getClientRects()).some(b =>
      event.clientX >= b.left && event.clientX <= b.right && event.clientY >= b.top && event.clientY <= b.bottom)
    for (const m of mentions(span.textContent!)) {
      const r = new Range()
      r.setStart(span.firstChild!, m.start)
      r.setEnd(span.firstChild!, m.end)
      if (hits(r)) { event.stopImmediatePropagation(); person(m.id); return }
    }
    for (const [id,r] of noteRanges) {
      if (!r.intersectsNode(span) || !hits(r)) continue
      const n = notes.find(note => note.id === id)!
      event.stopImmediatePropagation()
      editor(n, n)
      return
    }
  }, { capture: true, signal })
  return () => {
    lifetime.abort()
    observer.disconnect()
    dialog.close()
    dialog.remove()
    pencil.remove()
    tools.hidden = true
    tools.querySelector<HTMLElement>('[data-notes]')!.onclick = null
    tools.querySelector<HTMLElement>('[data-cast]')!.onclick = null
    CSS.highlights?.delete('cast-names')
    CSS.highlights?.delete('private-notes')
  }
}
