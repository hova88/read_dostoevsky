import './style.css'
import { icon, mountCharacters } from './crime-map'
import { attachCompanion } from './crime-companion'
import { mountReadingStage } from './reading-stage'
import { SceneScore } from './scenes/score'
import { ParagraphCursor } from './paragraph-cursor'

type Book = {
  id: string
  title: string
  shortTitle: string
  year: string
  load: () => Promise<string>
  audio?: { file?: string; timeline: string; reader: string }
}

type Block =
  | { type: 'heading'; level: 2 | 3 | 4; text: string; id: string }
  | { type: 'paragraph'; text: string; note: boolean; firstLine: number; rows: string[] }

type Timing = { i: number; start: number; end: number; score: number; track?: number }
type AudioTrack = { file: string; duration: number }

const books: Book[] = [
  {
    id: 'underground',
    title: 'Notes from the Underground',
    shortTitle: 'Underground',
    year: '1864',
    load: async () => (await import('../books/notes-from-the-underground.md?raw')).default,
    audio: { file: './audio/underground.mp4', timeline: './audio/underground.timeline.json', reader: 'Bob Neufeld · LibriVox' },
  },
  {
    id: 'crime',
    title: 'Crime and Punishment',
    shortTitle: 'Crime & Punishment',
    year: '1866',
    load: async () => (await import('../books/crime_and_punishment.md?raw')).default,
    audio: { timeline: './audio/crime.timeline.json', reader: 'LibriVox Volunteers' },
  },
  { id: 'idiot', title: 'The Idiot', shortTitle: 'The Idiot', year: '1869', load: async () => (await import('../books/the_idiot.md?raw')).default },
  {
    id: 'brothers',
    title: 'The Brothers Karamazov',
    shortTitle: 'The Brothers Karamazov',
    year: '1880',
    load: async () => (await import('../books/the_brothers_karamazov.md?raw')).default,
    audio: { timeline: './audio/brothers.timeline.json', reader: 'LibriVox Volunteers' },
  },
]

const chineseCrime: Book = {
  id: 'crime-zh',
  title: '罪与罚',
  shortTitle: '罪与罚',
  audio: { timeline: './audio/crime-zh.timeline.json?v=clean20', reader: '中文朗读 · 汝龙译本' },
  year: '1866',
  load: async () => (await import('../books/crime_and_punishment_zh.md?raw')).default,
}
const englishCrime = books.find((book) => book.id === 'crime')!

const app = document.querySelector<HTMLDivElement>('#app')!
let activeBook = getRequestedBook()

app.innerHTML = `
  <div class="progress" aria-hidden="true"><span></span></div>
  <header class="topbar">
    <button class="wordmark" type="button" aria-label="Choose a book">Dostoevsky</button>
    <p class="current-book" aria-live="polite"></p>
    <div class="reading-tools"><div class="companion-tools" hidden><button type="button" data-notes>批注</button></div><button class="cast-button" type="button" hidden aria-haspopup="dialog"></button><button class="edition-button" type="button" hidden></button>
    <button class="contents-button" type="button" aria-expanded="false" aria-controls="contents">Contents</button></div>
  </header>
  <aside class="library" aria-hidden="true">
    <button class="scrim" type="button" aria-label="Close library"></button>
    <div class="library-panel">
      <p class="eyebrow">The novels</p>
      <nav aria-label="Books">${books.map(renderBookLink).join('')}</nav>
      <p class="library-note">Four works${import.meta.env.PROD ? ' · <a class="book-guide">About this book</a>' : ''}</p>
    </div>
  </aside>
  <aside class="contents" id="contents" aria-hidden="true">
    <button class="scrim" type="button" aria-label="Close contents"></button>
    <div class="contents-panel">
      <p class="eyebrow">Contents</p>
      <nav aria-label="Chapters"></nav>
    </div>
  </aside>
  <main class="reading-shell"><p class="loading">Opening the book…</p></main>
  <button type="button" class="reading-cursor" hidden title="单击暂停或继续，拖动调整朗读位置" aria-label="朗读光标，左右方向键调整进度"></button>
  <div class="audio-player" aria-hidden="true">
    <audio preload="metadata"></audio>
    <button class="audio-reveal" type="button" aria-label="Audio controls" aria-expanded="false" aria-controls="audio-controls"><span aria-hidden="true"></span></button>
    <div class="audio-controls" id="audio-controls" hidden>
    <button class="audio-toggle" type="button" aria-label="Play audiobook">
      <span class="audio-icon" aria-hidden="true"></span><span class="audio-action">Listen</span>
    </button>
    <span class="audio-reader"></span>
    <select class="audio-speed" aria-label="Playback speed">
      ${[.75, 1, 1.25, 1.5, 1.75, 2].map(rate => `<option value="${rate}">${rate}×</option>`).join('')}
    </select>
    <span class="audio-time">0:00</span>
    </div>
  </div>
`

const library = document.querySelector<HTMLElement>('.library')!
const contents = document.querySelector<HTMLElement>('.contents')!
const shell = document.querySelector<HTMLElement>('.reading-shell')!
const progress = document.querySelector<HTMLElement>('.progress span')!
const player = document.querySelector<HTMLElement>('.audio-player')!
const reveal = player.querySelector<HTMLButtonElement>('.audio-reveal')!
const controls = player.querySelector<HTMLElement>('.audio-controls')!
let collapseTimer = 0
let keyboardFocus = false

function collapsePlayer() {
  if (player.classList.contains('with-stage')) return
  clearTimeout(collapseTimer)
  if (controls.contains(document.activeElement)) reveal.focus({ preventScroll: true })
  controls.hidden = true
  reveal.setAttribute('aria-expanded', 'false')
}

function scheduleCollapse() {
  clearTimeout(collapseTimer)
  if (player.classList.contains('with-stage') || controls.hidden || (keyboardFocus && player.contains(document.activeElement))) return
  collapseTimer = window.setTimeout(() => {
    if (CSS.supports('selector(select:open)') && controls.querySelector('select:open')) scheduleCollapse()
    else collapsePlayer()
  }, 3500)
}

function expandPlayer() {
  controls.hidden = false
  reveal.setAttribute('aria-expanded', 'true')
  scheduleCollapse()
}

reveal.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') expandPlayer()
})
reveal.addEventListener('click', expandPlayer)
player.addEventListener('pointermove', scheduleCollapse)
player.addEventListener('change', scheduleCollapse)
player.addEventListener('focusin', scheduleCollapse)
player.addEventListener('focusout', () => queueMicrotask(scheduleCollapse))
document.addEventListener('pointerdown', event => {
  keyboardFocus = false
  if (player.contains(event.target as Node)) scheduleCollapse()
  else if (!controls.hidden) collapsePlayer()
}, true)
document.addEventListener('keydown', event => {
  keyboardFocus = true
  if (!player.contains(document.activeElement)) return
  if (event.key === 'Escape') collapsePlayer()
  else if (event.key === 'Tab' && document.activeElement === reveal && !event.shiftKey) expandPlayer()
  else clearTimeout(collapseTimer)
}, true)

let audio = player.querySelector('audio')!
let nextAudio: HTMLAudioElement | null = null
const audioToggle = player.querySelector<HTMLButtonElement>('.audio-toggle')!
const audioAction = player.querySelector<HTMLElement>('.audio-action')!
const audioTime = player.querySelector<HTMLElement>('.audio-time')!
let sentenceElements: HTMLElement[] = []
let audioReady = false
let pausedByReader = false
let timeline: Timing[] = []
let trackTimelines: Timing[][] = []
let audioTracks: AudioTrack[] = []
let activeTrack = 0
let activeSentence: HTMLElement | null = null
let bufferWait: AbortController | null = null
let audioFrame = 0
let suppressFollowUntil = 0

const speed = player.querySelector<HTMLSelectElement>('.audio-speed')!
const savedRate = localStorage.getItem('reading-speed')
speed.value = Array.from(speed.options).some(option => option.value === savedRate) ? savedRate! : '1'
function applySpeed() {
  audio.defaultPlaybackRate = Number(speed.value)
  audio.playbackRate = Number(speed.value)
}
speed.onchange = () => {
  applySpeed()
  localStorage.setItem('reading-speed', speed.value)
}

function seekAudio(track: number, time: number, play: boolean) {
  bufferWait?.abort()
  pausedByReader = !play
  if (track !== activeTrack || !audioReady) {
    loadAudioTrack(track, time, play)
    return
  }
  audio.pause()
  audio.currentTime = time
  updateAudioState()
  if (play) void playWhenBuffered().catch(updateAudioState)
}
const cursorButton = document.querySelector<HTMLButtonElement>('.reading-cursor')!
function stageLimit() {
  if (player.classList.contains('with-stage') && innerWidth < 1200) return player.getBoundingClientRect().top - 10
  return innerHeight
}
const cursor = new ParagraphCursor(cursorButton, () => {
  const playing = !audio.paused || Boolean(bufferWait)
  if (playing) toggleAudio()
  return playing
}, toggleAudio, seekAudio, stageLimit, (index, fraction) => readingStage?.playback(index, fraction))
cursorButton.onkeydown = (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const step = event.key === 'ArrowLeft' ? -1 : 1
  seekAudio(activeTrack, Math.min(audio.duration, Math.max(0, audio.currentTime + step)), !audio.paused)
}

const editionButton = document.querySelector<HTMLButtonElement>('.edition-button')!
editionButton.addEventListener('click', () => {
  const next = activeBook === chineseCrime ? englishCrime : chineseCrime
  const chapters = Array.from(shell.querySelectorAll('.book-body h3'))
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const margin = chapters.length ? parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) || 0 : 0
  const chapter = chapters.filter((heading) => heading.getBoundingClientRect().top <= padding + margin + 1).length - 1
  localStorage.setItem('crime-edition', next.id)
  void openBook(next, chapter)
})
document.querySelector('.wordmark')!.addEventListener('click', () => togglePanel(library))
document.querySelector('.contents-button')!.addEventListener('click', () => togglePanel(contents))
document.querySelectorAll('.scrim').forEach((button) => button.addEventListener('click', closePanels))
document.querySelectorAll<HTMLButtonElement>('[data-book]').forEach((button) => {
  button.addEventListener('click', () => selectBook(button.dataset.book!))
})
document.addEventListener('keydown', (event) => event.key === 'Escape' && closePanels())
window.addEventListener('pagehide', saveAudioPosition)
window.addEventListener('scroll', updateProgress, { passive: true })
window.addEventListener('wheel', suspendAudioFollow, { passive: true })
window.addEventListener('touchstart', suspendAudioFollow, { passive: true })
audioToggle.addEventListener('click', () => toggleAudio(true))
attachAudioEvents(audio)

document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.isComposing || activeBook !== chineseCrime || player.getAttribute('aria-hidden') === 'true' ||
      document.body.classList.contains('panel-open') || document.querySelector('dialog[open]')) return
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('button,input,textarea,select,a[href],[role="button"]'))) return
  event.preventDefault()
  if (!event.repeat) {
    if (audioReady || bufferWait) toggleAudio(true)
  }
})
let readingStage: ReturnType<typeof mountReadingStage> | undefined
let detachCompanion: (() => void) | undefined
let opening = 0
let restoring = false
void openBook(activeBook)

async function openBook(book: Book, chapter?: number) {
  readingStage?.destroy()
  readingStage = undefined
  detachCompanion?.()
  detachCompanion = undefined
  const version = ++opening
  restoring = true
  bufferWait?.abort()
  saveAudioPosition()
  audioReady = false
  audio.onloadedmetadata = null
  discardNextAudio()
  audio.pause()
  player.setAttribute('aria-hidden', 'true')
  player.classList.remove('scene-only', 'is-buffering')
  suppressFollowUntil = 0
  cursor.clear()
  pausedByReader = false
  shell.onclick = null
  activeBook = book
  collapsePlayer()
  reveal.setAttribute('aria-label', book === chineseCrime ? '朗读控制' : 'Audio controls')
  progress.parentElement!.hidden = book === chineseCrime
  speed.setAttribute('aria-label', book === chineseCrime ? '播放速度' : 'Playback speed')
  if (book === chineseCrime) {
    audioToggle.setAttribute('aria-keyshortcuts', 'Space')
    audioToggle.title = '空格：播放或暂停'
  } else {
    audioToggle.removeAttribute('aria-keyshortcuts')
    audioToggle.removeAttribute('title')
  }
  shell.innerHTML = '<p class="loading">Opening the book…</p>'
  closePanels()
  const markdown = await book.load()
  if (version !== opening) return
  const zh = book === chineseCrime
  const libraryBook = zh ? englishCrime : book
  const crime = libraryBook === englishCrime
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  app.classList.toggle('crime', crime)
  const wordmark = app.querySelector('button.wordmark')!
  wordmark.setAttribute('aria-label', zh ? '选择书籍' : 'Choose a book')
  const castButton = app.querySelector<HTMLButtonElement>('.cast-button')!
  castButton.hidden = !crime
  castButton.textContent = zh ? '人物' : 'Characters'
  editionButton.hidden = !crime
  editionButton.textContent = zh ? 'English' : '中文'
  editionButton.lang = zh ? 'en' : 'zh-CN'
  document.querySelector('.contents-button')!.textContent = zh ? '目录' : 'Contents'
  contents.querySelector('.eyebrow')!.textContent = zh ? '目录' : 'Contents'
  const { author, blocks } = parseMarkdown(markdown)
  const score = crime ? new SceneScore(zh) : undefined
  const headings = blocks.filter((block): block is Extract<Block, { type: 'heading' }> => block.type === 'heading')

  const guide = document.querySelector<HTMLAnchorElement>('.book-guide')
  if (guide) guide.href = `./${libraryBook.title.toLowerCase().replace(/ /g, '-')}.html`
  document.title = `${book.title} — Dostoevsky`
  document.querySelector('.current-book')!.textContent = book.shortTitle
  document.querySelector('.contents nav')!.innerHTML = headings.map(renderContentsLink).join('')
  shell.innerHTML = `
    <article class="book" lang="${zh ? 'zh-CN' : 'en'}">
      <header class="book-header">
        <p class="book-year">${book.year}</p>
        <h1>${escapeHtml(book.title)}</h1>
        <p class="byline">${escapeHtml(author)}</p>
        ${crime ? `<div class="cover-actions">
          <button class="start-reading">${zh ? '开始阅读' : 'Start reading'}${icon('arrow')}</button>
        </div>` : '<span class="opening-rule" aria-hidden="true"></span>'}
      </header>
      ${crime ? '<div class="cast-host"></div>' : ''}
      <div class="book-body">${renderBlocks(blocks, Boolean(book.audio), zh, score)}</div>
      <footer class="book-end"><span>${zh ? '完' : 'End'}</span></footer>
    </article>`

  if (score) {
    const pause = () => { if (!audio.paused || bufferWait) toggleAudio() }
    const showPerson = mountCharacters(shell.querySelector<HTMLElement>('.cast-host')!, zh, castButton, pause)
    if (zh) detachCompanion = attachCompanion(shell, pause, showPerson)
    readingStage = mountReadingStage({
      zh, score, player, shell, showPerson,
      active: () => !audio.paused || Boolean(bufferWait),
      pin: show => show ? expandPlayer() : collapsePlayer(),
    })
    shell.querySelector<HTMLButtonElement>('.start-reading')!.onclick = () => shell.querySelector('.book-body h3')?.scrollIntoView()
  }
  contents.querySelectorAll<HTMLAnchorElement>('a').forEach(link => link.addEventListener('click', event => {
    closePanels()
    if (!score || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const heading = document.getElementById(link.hash.slice(1))
    if (!heading) return
    // Keep the edition hash on reload. During playback an explicit chapter
    // change moves both the cast and the narration to the new chapter.
    event.preventDefault()
    heading.scrollIntoView({ behavior: 'instant' })
    if (audio.paused && !bufferWait) return
    let paragraph = heading.nextElementSibling
    while (paragraph?.matches('h2, h3, h4')) paragraph = paragraph.nextElementSibling
    const first = paragraph?.querySelector<HTMLElement>('[data-sentence]')
    const cue = first && timeline.find(item => item.i === Number(first.dataset.sentence))
    if (cue) seekAudio(cue.track ?? 0, cue.start, true)
    else toggleAudio()
  }))
  document.querySelectorAll('[data-book]').forEach((item) => item.classList.toggle('is-active', (item as HTMLElement).dataset.book === libraryBook.id))
  history.replaceState(null, '', `#${book.id}`)
  await prepareAudio(book, version)
  requestAnimationFrame(() => {
    if (version !== opening) return
    restoring = false
    if (chapter === undefined) restorePosition(book.id)
    else if (chapter < 0) scrollTo({ top: 0, behavior: 'instant' })
    else shell.querySelectorAll('.book-body h3')[chapter]?.scrollIntoView({ behavior: 'instant' })
    if (readingStage && audioReady && audio.paused && audio.currentTime > 0) updateAudioPosition()
    updateProgress()
  })
}

function parseMarkdown(markdown: string) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  const ids = new Map<string, number>()
  let author = 'Fyodor Dostoevsky'
  let paragraph: string[] = []
  let firstLine = 0
  let note = false

  const flush = () => {
    const text = paragraph.join(' ').replace(/\s+/g, ' ').trim()
    if (text && !/^Source:/i.test(text)) blocks.push({ type: 'paragraph', text: stripMarkdown(text), note, firstLine, rows: paragraph })
    paragraph = []
    note = false
  }

  for (const [number, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (/^#\s/.test(line)) { flush(); continue }
    if (/^\*By\s.+\*$/.test(line)) { author = stripMarkdown(line).replace(/^By\s+/i, ''); continue }
    const heading = line.match(/^(#{2,4})\s+(.+)$/)
    if (heading) {
      flush()
      const text = stripMarkdown(heading[2])
      blocks.push({ type: 'heading', level: heading[1].length as 2 | 3 | 4, text, id: uniqueId(text, ids) })
      continue
    }
    const isNote = line.startsWith('>')
    if (paragraph.length && note !== isNote) flush()
    if (!paragraph.length) firstLine = number + 1
    note = isNote
    paragraph.push(line.replace(/^>\s?/, ''))
  }
  flush()
  return { author, blocks }
}

function renderBookLink(book: Book) {
  return `<button type="button" data-book="${book.id}"><span>${escapeHtml(book.title)}</span><small>${book.year}</small></button>`
}

function renderContentsLink(block: Extract<Block, { type: 'heading' }>) {
  return `<a class="level-${block.level}" href="#${block.id}">${escapeHtml(block.text)}</a>`
}

function renderBlocks(blocks: Block[], synchronized: boolean, chinese: boolean, score?: SceneScore) {
  let sentenceIndex = 0
  return blocks.map((block) => {
    if (block.type !== 'paragraph') return `<h${block.level} id="${block.id}">${escapeHtml(block.text)}</h${block.level}>`
    const sentences = synchronized ? splitSentences(block.text, chinese) : []
    if (score) score.addParagraph(block.firstLine, block.rows.map(row => stripMarkdown(row.replace(/\s+/g, ' '))), sentences)
    const text = synchronized
      ? sentences.map((sentence) => `<span class="sentence" data-sentence="${sentenceIndex++}">${escapeHtml(sentence)}</span>`).join(chinese ? '' : ' ')
      : escapeHtml(block.text)
    return `<p class="${block.note ? 'note' : ''}">${text}</p>`
  }).join('')
}

function splitSentences(value: string, chinese: boolean) {
  if (chinese) return value.match(/[^。！？…]+(?:[。！？…]+[”’」』】）]*)?|[。！？…]+[”’」』】）]*/gu) ?? []

  const parts = value.split(/([.!?]+["'”’)]*)\s+(?=[A-Z“‘"'])/)
  const sentences = []
  for (let index = 0; index < parts.length; index += 2) {
    const sentence = `${parts[index] ?? ''}${parts[index + 1] ?? ''}`.trim()
    if (sentence) sentences.push(sentence)
  }
  return sentences
}

function selectBook(id: string) {
  const book = id === 'crime' && localStorage.getItem('crime-edition') === chineseCrime.id
    ? chineseCrime : books.find((item) => item.id === id)
  if (book && book !== activeBook) void openBook(book)
}

function togglePanel(panel: HTMLElement) {
  const shouldOpen = panel.getAttribute('aria-hidden') === 'true'
  closePanels()
  if (shouldOpen) {
    panel.setAttribute('aria-hidden', 'false')
    document.body.classList.add('panel-open')
    if (panel === contents) document.querySelector('.contents-button')!.setAttribute('aria-expanded', 'true')
  }
}

function closePanels() {
  library.setAttribute('aria-hidden', 'true')
  contents.setAttribute('aria-hidden', 'true')
  document.body.classList.remove('panel-open')
  document.querySelector('.contents-button')?.setAttribute('aria-expanded', 'false')
}

async function prepareAudio(book: Book, version: number) {
  cancelAnimationFrame(audioFrame)
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  sentenceElements = []
  timeline = []
  trackTimelines = []
  audioTracks = []
  activeTrack = 0
  activeSentence = null
  player.setAttribute('aria-hidden', 'true')
  if (!book.audio) return

  player.querySelector('.audio-reader')!.textContent = book.audio.reader
  try {
    const response = await fetch(book.audio.timeline)
    if (!response.ok) throw new Error(`Timeline request failed: ${response.status}`)
    const data = await response.json() as { sentences: Timing[]; tracks?: AudioTrack[] }
    if (book !== activeBook || version !== opening) return
    timeline = data.sentences
    audioTracks = data.tracks ?? (book.audio.file ? [{ file: book.audio.file, duration: 0 }] : [])
    if (!audioTracks.length) throw new Error('Timeline has no audio tracks')
    trackTimelines = audioTracks.map((_, track) => timeline.filter((timing) => (timing.track ?? 0) === track))
    bindSentenceInteraction()
    player.setAttribute('aria-hidden', 'false')
    const saved = parseAudioPosition(localStorage.getItem(`audio:${book.id}`))
    loadAudioTrack(Math.min(saved.track, audioTracks.length - 1), saved.time)
  } catch (error) {
    if (version !== opening) return
    console.error(error)
    // A failed timeline must not disable the cast while reading the text.
    if (readingStage) {
      player.classList.add('scene-only')
      player.setAttribute('aria-hidden', 'false')
    }
  }
}

function bindSentenceInteraction() {
  const bySentence = new Map(timeline.map((timing) => [timing.i, timing]))
  sentenceElements = Array.from(shell.querySelectorAll<HTMLElement>('[data-sentence]'))
  if (activeBook === chineseCrime) {
    cursor.bind(sentenceElements, timeline)
    shell.onclick = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('.book-body') || window.getSelection()?.toString()) return
      const span = event.target.closest('[data-sentence]')
      if (!span) {
        cursor.playFromWhitespace(event.clientX, event.clientY)
        return
      }
      const paragraph = span.parentElement!
      if (!audio.paused || bufferWait || paragraph === cursor.paragraph) toggleAudio()
      else cursor.startParagraph(paragraph)
    }
    return
  }
  sentenceElements.forEach((sentence) => {
    const timing = bySentence.get(Number(sentence.dataset.sentence))
    if (!timing) {
      sentence.classList.remove('sentence')
      return
    }
    sentence.addEventListener('click', () => seekAudio(timing.track ?? 0, timing.start, true))
  })
}

function toggleAudio(fromPage = false) {
  pausedByReader = Boolean(bufferWait) || !audio.paused
  if (bufferWait) {
    bufferWait.abort()
    updateAudioState()
  } else if (audio.paused) {
    const point = fromPage && readingStage?.readingPoint()
    const cue = point && timeline.find(item => item.i >= point.index)
    if (cue) seekAudio(cue.track ?? 0, cue.start, true)
    else void playWhenBuffered().catch(updateAudioState)
  } else {
    // Stop any unfinished automatic scroll from changing the scene after pause.
    if (readingStage && Date.now() >= suppressFollowUntil) scrollTo({ top: scrollY, behavior: 'instant' })
    audio.pause()
  }
}

async function playWhenBuffered() {
  bufferWait?.abort()
  const element = audio
  if (activeBook === chineseCrime) {
    element.preload = 'auto'
    const bufferedEnough = () => {
      if (!audioReady || element.seeking) return false
      const time = element.currentTime
      const target = Math.min(time + 8 * element.playbackRate, element.duration - .05)
      for (let i = 0; i < element.buffered.length; i++) {
        if (element.buffered.start(i) <= time + .05 && element.buffered.end(i) >= target) return true
      }
      return false
    }
    if (!bufferedEnough()) {
      const wait = new AbortController()
      bufferWait = wait
      updateAudioState()
      await new Promise<void>((resolve) => {
        // Some browsers limit preloading while paused. Eventually defer to native buffering.
        const timer = window.setTimeout(finish, 40000)
        function finish() {
          clearTimeout(timer)
          for (const event of ['progress', 'seeked', 'canplay']) element.removeEventListener(event, check)
          element.removeEventListener('error', finish)
          wait.signal.removeEventListener('abort', finish)
          if (bufferWait === wait) bufferWait = null
          resolve()
        }
        function check() {
          if (bufferedEnough()) finish()
        }
        wait.signal.addEventListener('abort', finish)
        element.addEventListener('error', finish)
        for (const event of ['progress', 'seeked', 'canplay']) element.addEventListener(event, check)
      })
      if (wait.signal.aborted) return
    }
  }
  await element.play()
}

function updateAudioState() {
  const playing = !audio.paused && !audio.ended
  player.classList.toggle('is-playing', playing)
  player.classList.toggle('is-buffering', Boolean(bufferWait))
  cursorButton.classList.toggle('paused-cursor', audioReady && audio.paused && !bufferWait && !audio.ended &&
    (pausedByReader || audio.currentTime > 0 || audio.played.length > 0))
  const zh = activeBook === chineseCrime
  audioToggle.setAttribute('aria-label', zh ? (playing ? '暂停朗读' : '播放朗读') : (playing ? 'Pause audiobook' : 'Play audiobook'))
  updateAudioTime()
  audioAction.textContent = playing ? (zh ? '暂停' : 'Pause')
    : audio.currentTime ? (zh ? '继续' : 'Resume') : (zh ? '朗读' : 'Listen')
  if (bufferWait) {
    audioAction.textContent = '缓冲中…'
    audioToggle.setAttribute('aria-label', '取消缓冲')
  }
  cancelAnimationFrame(audioFrame)
  updateAudioPosition()
}

function updateAudioPosition() {
  if (!audioReady) return
  const timings = trackTimelines[activeTrack] ?? []
  if (!timings.length) return
  const index = findTiming(audio.currentTime, timings)
  const timing = timings[index]
  if (readingStage) {
    const fraction = (audio.currentTime - timing.start) / Math.max(.001, timing.end - timing.start)
    if (!audio.paused || pausedByReader || bufferWait) readingStage.playback(timing.i, fraction)
    else if (!restoring && audio.currentTime > 0) {
      // Preserve an exact, visible bookmark even if a line contains several voices.
      const rect = sentenceElements[timing.i]?.getBoundingClientRect()
      if (rect && rect.bottom > 64 && rect.top < stageLimit()) readingStage.playback(timing.i, fraction)
    }
  }
  if (activeBook === chineseCrime) {
    cursor.show(timing, audio.currentTime, !audio.paused && !document.querySelector('dialog[open]') && Date.now() >= suppressFollowUntil)
    if (!audio.paused) audioFrame = requestAnimationFrame(updateAudioPosition)
    return
  }
  if (audio.currentTime < timing.start) {
    activeSentence?.classList.remove('is-speaking')
    activeSentence = null
    if (!audio.paused) audioFrame = requestAnimationFrame(updateAudioPosition)
    return
  }
  const sentence = sentenceElements[timing.i]
  const ratio = Math.max(0, Math.min(1, (audio.currentTime - timing.start) / (timing.end - timing.start)))

  if (sentence !== activeSentence) {
    activeSentence?.classList.remove('is-speaking')
    activeSentence?.style.removeProperty('--sentence-progress')
    activeSentence = sentence
    sentence?.classList.add('is-speaking')
    if (!readingStage || !audio.paused) followSentence(sentence)
  }
  sentence?.style.setProperty('--sentence-progress', `${ratio * 100}%`)
  if (!audio.paused) audioFrame = requestAnimationFrame(updateAudioPosition)
}

function findTiming(time: number, timings: Timing[]) {
  let low = 0
  let high = timings.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (timings[middle].start <= time) low = middle
    else high = middle - 1
  }
  return low
}

function followSentence(sentence: HTMLElement | null) {
  if (!sentence || document.querySelector('dialog[open]') || Date.now() < suppressFollowUntil) return
  const bounds = sentence.getBoundingClientRect()
  if (bounds.top < innerHeight * .22 || bounds.bottom > Math.min(innerHeight * .78, stageLimit())) {
    sentence.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

function suspendAudioFollow(event: Event) {
  if (event.target instanceof Element && event.target.closest('.audio-player, dialog')) return
  suppressFollowUntil = Date.now() + 8000
}

function saveAudioPosition() {
  if (audioReady && activeBook.audio && Number.isFinite(audio.currentTime)) {
    localStorage.setItem(`audio:${activeBook.id}`, JSON.stringify({ track: activeTrack, time: audio.currentTime }))
  }
}

function attachAudioEvents(element: HTMLAudioElement) {
  element.onplay = updateAudioState
  element.onpause = updateAudioState
  element.onended = advanceAudioTrack
  element.ontimeupdate = () => {
    if (!audioReady) return
    updateAudioTime()
    saveAudioPosition()
    const next = audioTracks[activeTrack + 1]
    if (next && !nextAudio && !audio.paused && audio.duration - audio.currentTime <= 20) {
      nextAudio = new Audio()
      nextAudio.preload = 'auto'
      nextAudio.src = next.file
    }
  }
}

function discardNextAudio() {
  if (!nextAudio) return
  nextAudio.removeAttribute('src')
  nextAudio.load()
  nextAudio = null
}

function replacePlayerAudio(replacement: HTMLAudioElement) {
  const previous = audio
  previous.onplay = previous.onpause = previous.onended = previous.ontimeupdate = null
  previous.pause()
  previous.replaceWith(replacement)
  previous.removeAttribute('src')
  previous.load()
  audio = replacement
  attachAudioEvents(audio)
}

function loadAudioTrack(track: number, time = 0, autoplay = false) {
  const source = audioTracks[track]
  if (!source) return
  bufferWait?.abort()
  audioReady = false
  audio.onloadedmetadata = null
  const previous = audio
  const prepared = track === activeTrack + 1 && !nextAudio?.error ? nextAudio : null
  if (prepared) {
    nextAudio = null
    replacePlayerAudio(prepared)
  } else {
    discardNextAudio()
    audio.preload = autoplay || activeBook === chineseCrime ? 'auto' : 'metadata'
    audio.src = source.file
  }
  activeTrack = track
  if (readingStage && (autoplay || pausedByReader)) {
    const cues = trackTimelines[track]
    if (cues?.length) readingStage.playback(cues[findTiming(time, cues)].i, 0)
  }
  applySpeed()
  const requestPlay = () => {
    const version = opening
    void playWhenBuffered().catch((error: DOMException) => {
      if (version !== opening || activeTrack !== track) return
      // Some mobile browsers grant playback only to the element the reader started.
      if (error.name === 'NotAllowedError' && prepared && audio === prepared) {
        replacePlayerAudio(previous)
        loadAudioTrack(track, time, true)
      } else {
        updateAudioState()
      }
    })
  }
  const ready = () => {
    audio.onloadedmetadata = null
    audioReady = true
    applySpeed()
    if (time > 0) audio.currentTime = Math.min(time, audio.duration || time)
    updateAudioState()
    if (autoplay && activeBook !== chineseCrime) requestPlay()
  }
  if (prepared && audio.readyState >= HTMLMediaElement.HAVE_METADATA) ready()
  else audio.onloadedmetadata = ready
  if (autoplay && activeBook === chineseCrime) requestPlay()
}

function advanceAudioTrack() {
  if (activeTrack + 1 < audioTracks.length) loadAudioTrack(activeTrack + 1, 0, true)
  else updateAudioState()
}

function parseAudioPosition(value: string | null) {
  if (!value) return { track: 0, time: 0 }
  try {
    const saved = JSON.parse(value) as { track?: number; time?: number }
    return { track: Math.max(0, saved.track ?? 0), time: Math.max(0, saved.time ?? 0) }
  } catch {
    return { track: 0, time: Math.max(0, Number(value) || 0) }
  }
}

function updateAudioTime() {
  const elapsed = audioTracks.slice(0, activeTrack).reduce((sum, track) => sum + track.duration, 0) + audio.currentTime
  const duration = audioTracks.reduce((sum, track) => sum + track.duration, 0) || audio.duration
  const label = `${formatTime(elapsed)} / ${formatTime(duration)}`
  if (audioTime.textContent !== label) audioTime.textContent = label
}

function formatTime(value: number) {
  if (!Number.isFinite(value)) return '0:00'
  const hours = Math.floor(value / 3600)
  const minutes = Math.floor((value % 3600) / 60)
  const seconds = Math.floor(value % 60)
  return `${hours ? `${hours}:` : ''}${hours ? String(minutes).padStart(2, '0') : minutes}:${String(seconds).padStart(2, '0')}`
}

function updateProgress() {
  if (restoring) return
  const available = document.documentElement.scrollHeight - innerHeight
  const ratio = available > 0 ? scrollY / available : 0
  progress.style.transform = `scaleX(${ratio})`
  localStorage.setItem(`position:${activeBook.id}`, String(ratio))
}

function restorePosition(id: string) {
  const ratio = Number(localStorage.getItem(`position:${id}`) ?? 0)
  const available = document.documentElement.scrollHeight - innerHeight
  scrollTo({ top: Math.max(0, ratio * available), behavior: 'instant' })
  updateProgress()
}

function getRequestedBook() {
  if (location.hash === '#crime-zh') return chineseCrime
  return books.find((book) => book.id === location.hash.slice(1)) ?? books[0]
}

function stripMarkdown(value: string) {
  return value.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/_(.*?)_/g, '$1').replace(/\[(.*?)\]\(.*?\)/g, '$1').trim()
}

function uniqueId(value: string, counts: Map<string, number>) {
  const base = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'section'
  const count = counts.get(base) ?? 0
  counts.set(base, count + 1)
  return count ? `${base}-${count + 1}` : base
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}
