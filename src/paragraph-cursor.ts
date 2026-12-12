export type Cue = { i: number; start: number; end: number; track?: number }
type Target = { cue: Cue; offset: number }

export class ParagraphCursor {
  private target: Target | null = null
  private drag: { id: number; x: number; y: number; moved: boolean; playing: boolean; origin: Target } | null = null
  private nodes: HTMLElement[] = []
  private cues = new Map<number, Cue>()
  private paragraphs: HTMLElement[] = []
  private paragraphCues = new Map<HTMLElement, Cue[]>()
  private readonly mark = document.createRange()

  constructor(
    private readonly handle: HTMLButtonElement,
    private readonly pause: () => boolean,
    private readonly toggle: () => void,
    private readonly seek: (track: number, time: number, play: boolean) => void,
    private readonly bottomLimit: () => number,
    private readonly preview: (index: number, fraction: number) => void,
  ) {
    handle.onpointerdown = (event) => {
      if (!event.isPrimary || event.button !== 0 || !this.target) return
      event.preventDefault()
      handle.setPointerCapture(event.pointerId)
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false,
        playing: this.pause(), origin: this.target }
    }
    handle.onpointermove = (event) => {
      const drag = this.drag
      if (!drag || drag.id !== event.pointerId) return
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return
      drag.moved = true
      handle.classList.add('dragging')
      const point = document.caretPositionFromPoint?.(event.clientX, event.clientY)
      const range = point ? null : document.caretRangeFromPoint?.(event.clientX, event.clientY)
      const node = point?.offsetNode ?? range?.startContainer
      const offset = point?.offset ?? range?.startOffset ?? 0
      const span = node?.parentElement
      const cue = this.cues.get(Number(span?.dataset.sentence))
      if (node?.nodeType === Node.TEXT_NODE && cue) {
        this.paint(cue, offset)
        this.preview(cue.i, offset / Math.max(1, node.textContent?.length ?? 0))
      }
    }
    handle.onpointerup = (event) => this.finish(event, false)
    handle.onlostpointercapture = (event) => this.finish(event, true)
    handle.onpointercancel = (event) => this.finish(event, true)
    handle.onclick = (event) => { if (event.detail === 0) toggle() }
    window.addEventListener('resize', () => this.position())
    document.fonts.addEventListener('loadingdone', () => this.position())
  }

  bind(nodes: HTMLElement[], cues: Cue[]) {
    this.clear()
    this.nodes = nodes
    this.cues = new Map(cues.map(cue => [cue.i, cue]))
    // Index in reading order; paragraph geometry is read at click time after any reflow.
    for (const node of nodes) {
      const cue = this.cues.get(Number(node.dataset.sentence))
      const paragraph = node.parentElement
      if (!cue || !paragraph) continue
      let group = this.paragraphCues.get(paragraph)
      if (!group) {
        group = []
        this.paragraphCues.set(paragraph, group)
        this.paragraphs.push(paragraph)
      }
      group.push(cue)
    }
  }

  clear() {
    this.drag = null
    this.handle.classList.remove('dragging')
    this.handle.hidden = true
    this.target = null
    this.nodes = []
    this.cues.clear()
    this.paragraphs = []
    this.paragraphCues.clear()
    CSS.highlights?.delete('spoken-paragraph')
  }

  get paragraph() {
    return this.target && this.nodes[this.target.cue.i]?.parentElement
  }

  startParagraph(paragraph: HTMLElement) {
    const first = this.paragraphCues.get(paragraph)?.[0]
    if (first) this.seek(first.track ?? 0, first.start, true)
  }

  playFromWhitespace(x: number, y: number) {
    if (!this.paragraphs.length) return
    let low = 0
    let high = this.paragraphs.length - 1
    while (low < high) {
      const mid = Math.floor((low + high) / 2)
      if (this.paragraphs[mid].getBoundingClientRect().bottom < y) low = mid + 1
      else high = mid
    }
    let paragraph = this.paragraphs[low]
    const previous = this.paragraphs[low - 1]
    if (previous && paragraph.getBoundingClientRect().top - y > y - previous.getBoundingClientRect().bottom) {
      paragraph = previous
    }

    // Project the click onto the closest spoken text fragment in this paragraph.
    const range = document.createRange()
    let nearest: { cue: Cue; rect: DOMRect; distance: number } | undefined
    for (const cue of this.paragraphCues.get(paragraph)!) {
      range.selectNodeContents(this.nodes[cue.i])
      for (const rect of range.getClientRects()) {
        const dx = Math.max(rect.left - x, 0, x - rect.right)
        const dy = Math.max(rect.top - y, 0, y - rect.bottom)
        // Choose the closest line first, then the closest horizontal position on it.
        if (!nearest || dy < nearest.distance || (dy === nearest.distance &&
          dx < Math.max(nearest.rect.left - x, 0, x - nearest.rect.right))) {
          nearest = { cue, rect, distance: dy }
        }
      }
    }
    if (!nearest) return
    const { cue, rect } = nearest
    const node = this.nodes[cue.i].firstChild!
    const length = node.textContent!.length
    const lineY = (rect.top + rect.bottom) / 2
    low = 0
    high = length
    while (low < high) {
      const mid = Math.floor((low + high) / 2)
      range.setStart(node, mid)
      range.setEnd(node, mid + 1)
      const char = range.getBoundingClientRect()
      if (char.bottom < lineY || (char.top <= lineY && (char.left + char.right) / 2 < x)) low = mid + 1
      else high = mid
    }
    this.seek(cue.track ?? 0, this.timeAt(cue, low), true)
  }

  private timeAt(cue: Cue, offset: number) {
    const length = this.nodes[cue.i].textContent!.length
    return cue.start + (cue.end - cue.start) * offset / Math.max(1, length)
  }

  show(cue: Cue, time: number, follow: boolean) {
    if (this.drag) return
    const node = this.nodes[cue.i]?.firstChild
    if (!node) return
    const fraction = Math.max(0, Math.min(1, (time - cue.start) / Math.max(.001, cue.end - cue.start)))
    const offset = Math.round((node.textContent?.length ?? 0) * fraction)
    if (this.target?.cue === cue && this.target.offset === offset) return
    const previousLine = this.handle.style.top
    this.paint(cue, offset)
    if (follow && this.handle.style.top !== previousLine) {
      const rect = this.handle.getBoundingClientRect()
      if (rect.top < innerHeight * .18 || rect.bottom > Math.min(innerHeight * .82, this.bottomLimit())) {
        this.handle.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }

  private paint(cue: Cue, offset: number) {
    const span = this.nodes[cue.i]
    const node = span.firstChild!
    this.target = { cue, offset }
    this.mark.setStart(span.parentElement!, 0)
    this.mark.setEnd(node, offset)
    if (CSS.highlights && !CSS.highlights.has('spoken-paragraph')) {
      CSS.highlights.set('spoken-paragraph', new Highlight(this.mark))
    }
    this.position()
  }

  private position() {
    if (!this.target) return
    const tip = this.mark.cloneRange()
    tip.collapse(false)
    const rect = tip.getBoundingClientRect()
    this.handle.hidden = false
    this.handle.style.left = (rect.left + scrollX) + 'px'
    this.handle.style.top = (rect.top + scrollY) + 'px'
    this.handle.style.height = rect.height + 'px'
  }

  private finish(event: PointerEvent, cancelled: boolean) {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    this.drag = null
    this.handle.classList.remove('dragging')
    if (cancelled) {
      this.paint(drag.origin.cue, drag.origin.offset)
      this.preview(drag.origin.cue.i, drag.origin.offset / Math.max(1, this.nodes[drag.origin.cue.i].textContent?.length ?? 0))
      if (drag.playing) this.toggle()
      return
    }
    if (!drag.moved) {
      if (!drag.playing) this.toggle()
      return
    }
    const target = this.target!
    this.seek(target.cue.track ?? 0, this.timeAt(target.cue, target.offset), drag.playing)
  }
}
