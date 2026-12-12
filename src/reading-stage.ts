import { portrait, shortName } from './crime-map'
import { SceneScore } from './scenes/score'
import './reading-stage.css'

type Position = { index: number; fraction: number }

type Options = {
  zh: boolean
  score: SceneScore
  player: HTMLElement
  shell: HTMLElement
  active: () => boolean
  pin: (visible: boolean) => void
  showPerson: (id: number) => void
}

// Without a playback clock, use the line at the centre of the page.
function readingPosition(nodes: HTMLElement[], body: HTMLElement): Position | undefined {
  const y = Math.round(innerHeight / 2)
  const rect = body.getBoundingClientRect()
  if (rect.top > y || rect.bottom < y) return
  const x = rect.left + rect.width / 2
  const caret = document.caretPositionFromPoint?.(x, y)
  const range = caret ? null : document.caretRangeFromPoint?.(x, y)
  const node = caret?.offsetNode ?? range?.startContainer
  const span = node?.parentElement
  if (span?.dataset.sentence !== undefined && body.contains(span)) {
    const offset = caret?.offset ?? range?.startOffset ?? 0
    return { index: Number(span.dataset.sentence), fraction: offset / Math.max(1, node?.textContent?.length ?? 0) }
  }
  // Paragraph gaps and headings: use the next visible sentence.
  let lo = 0
  let hi = nodes.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (nodes[mid].getBoundingClientRect().bottom < y) lo = mid + 1
    else hi = mid
  }
  return { index: lo, fraction: 0 }
}

export function mountReadingStage({ zh, score, player, shell, active, pin, showPerson }: Options) {
  const body = shell.querySelector<HTMLElement>('.book-body')!
  const nodes = Array.from(body.querySelectorAll<HTMLElement>('[data-sentence]'))
  const stage = document.createElement('section')
  const label = zh ? '阅读伴随' : 'Reading companion'
  stage.className = 'reading-stage'
  stage.setAttribute('aria-label', label)
  stage.hidden = true
  stage.innerHTML = `
    <header>
      <div class="stage-location">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
        </svg><span></span>
      </div>
      <div class="stage-voice" role="status" aria-atomic="true"><i aria-hidden="true"></i><span></span></div>
      <button type="button" class="stage-fold" aria-label="${zh ? '收起阅读伴随' : 'Hide companion'}">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m5 9 7 7 7-7"/></svg>
      </button>
    </header>
    <div class="stage-cast"></div>`
  player.append(stage)
  const resume = document.createElement('button')
  resume.className = 'stage-enable'
  resume.type = 'button'
  resume.textContent = zh ? '伴读' : 'Scene'
  resume.setAttribute('aria-label', zh ? '打开阅读伴随' : 'Show companion')
  player.querySelector('.audio-controls')!.append(resume)

  const place = stage.querySelector<HTMLElement>('.stage-location span')!
  const status = stage.querySelector<HTMLElement>('.stage-voice span')!
  const cast = stage.querySelector<HTMLElement>('.stage-cast')!
  const lifetime = new AbortController()
  const { signal } = lifetime
  let enabled = localStorage.getItem('crime-show-scene') !== 'off'
  let last: ReturnType<SceneScore['at']>
  let castKey = ''
  let frame = 0
  let pageFrame = 0
  let manual: Position | undefined
  let position: Position | undefined
  let playbackY = -1

  function visible(show: boolean) {
    if (stage.hidden === !show) return
    stage.hidden = !show
    player.classList.toggle('with-stage', show)
    pin(show)
  }

  function keepSpeakerVisible() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const button = cast.querySelector<HTMLButtonElement>('[aria-current=true]')
      if (!button) return
      const left = button.offsetLeft
      if (left < cast.scrollLeft || left + button.offsetWidth > cast.scrollLeft + cast.clientWidth) {
        cast.scrollLeft = left - (cast.clientWidth - button.offsetWidth) / 2
      }
    })
  }

  function render(pos?: Position) {
    position = pos
    const turn = pos && score.at(pos.index, pos.fraction)
    visible(enabled && !!turn)
    if (!turn || !enabled || last === turn) return
    last = turn
    const { scene, voice } = turn
    const speaker = voice && voice !== 'x' ? Number(voice.replace(/^[lt]/, '')) : -1
    const who = speaker >= 0 ? shortName(speaker, zh) : ''
    const location = scene[zh ? 1 : 2]
    place.textContent = location
    place.title = location
    status.textContent = !voice ? (zh ? '旁白' : 'Narrator')
      : voice === 'x' ? (zh ? '其他人物' : 'Other voice')
      : voice.startsWith('t') ? (zh ? who + '的内心独白' : who + ' · Thoughts')
      : voice.startsWith('l') ? (zh ? who + '的信' : who + ' · Letter')
      : (zh ? who + '在说话' : who + ' speaking')
    status.title = status.textContent
    stage.dataset.voice = voice || 'narrator'
    const present = scene[3]
    const ids = speaker < 0 || present.includes(speaker) ? present : [...present, speaker]
    if (castKey !== ids.join()) {
      castKey = ids.join()
      cast.innerHTML = ids.map(id =>
        `<button type="button" data-actor="${id}">${portrait(id)}<span>${shortName(id, zh)}</span></button>`
      ).join('')
      cast.scrollLeft = 0
    }
    cast.querySelectorAll<HTMLButtonElement>('button').forEach(button =>
      button.setAttribute('aria-current', String(Number(button.dataset.actor) === speaker)))
    if (speaker >= 0) keepSpeakerVisible()
  }

  function followPage() {
    if (active() || pageFrame) return
    pageFrame = requestAnimationFrame(() => {
      pageFrame = 0
      if (active() || document.querySelector('dialog[open]') || scrollY === playbackY) return
      playbackY = -1
      manual = readingPosition(nodes, body)
      render(manual)
    })
  }
  function prefer(show: boolean) {
    enabled = show
    localStorage.setItem('crime-show-scene', show ? 'on' : 'off')
    last = undefined
    if (show && (!position || !score.at(position.index, position.fraction))) {
      body.querySelector('h3')?.scrollIntoView({ behavior: 'instant' })
      manual = { index: first, fraction: 0 }
      render(manual)
    } else render(position)
  }
  const first = nodes.findIndex(node => score.at(Number(node.dataset.sentence), 0))
  stage.querySelector<HTMLButtonElement>('.stage-fold')!.onclick = () => prefer(false)
  resume.onclick = () => prefer(true)
  cast.onclick = event => {
    const actor = (event.target as Element).closest<HTMLButtonElement>('button')
    if (actor) showPerson(Number(actor.dataset.actor))
  }
  window.addEventListener('scroll', followPage, { passive: true, signal })
  window.addEventListener('resize', () => {
    keepSpeakerVisible()
    followPage()
  }, { signal })
  followPage()

  return {
    playback(index: number, fraction: number) {
      manual = undefined
      playbackY = scrollY
      render({ index, fraction })
    },
    readingPoint() {
      return enabled && manual && score.at(manual.index, manual.fraction) ? manual : undefined
    },
    destroy() {
      lifetime.abort()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pageFrame)
      visible(false)
      stage.remove()
      resume.remove()
    },
  }
}
