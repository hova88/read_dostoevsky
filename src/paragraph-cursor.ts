export type Cue = { i: number; start: number; end: number; track?: number }
type Target = { cue: Cue; offset: number }

export class ParagraphCursor {
  private target: Target | null = null
  private drag: { id: number; x: number; y: number; moved: boolean; playing: boolean; origin: Target } | null = null
  private nodes: HTMLElement[] = []
  private cues = new Map<number, Cue>()
  private readonly mark = document.createRange()

  constructor(
    private readonly handle: HTMLButtonElement,
    private readonly pause: () => boolean,
    private readonly toggle: () => void,
    private readonly seek: (track: number, time: number, play: boolean) => void,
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
      if (node?.nodeType === Node.TEXT_NODE && cue) this.paint(cue, offset)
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
  }

  clear() {
    this.drag = null
    this.handle.classList.remove('dragging')
    this.handle.hidden = true
    this.target = null
    this.nodes = []
    this.cues.clear()
    CSS.highlights?.delete('spoken-paragraph')
  }

  get paragraph() {
    return this.target && this.nodes[this.target.cue.i]?.parentElement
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
      if (rect.top < innerHeight * .18 || rect.bottom > innerHeight * .82) {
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
      if (drag.playing) this.toggle()
      return
    }
    if (!drag.moved) {
      if (!drag.playing) this.toggle()
      return
    }
    const target = this.target!
    const length = this.nodes[target.cue.i].textContent!.length
    const time = target.cue.start + (target.cue.end - target.cue.start) * target.offset / Math.max(1, length)
    this.seek(target.cue.track ?? 0, time, drag.playing)
  }
}
