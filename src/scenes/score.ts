import type { ScenePart } from './types'
import part1 from './part-1'
import part2 from './part-2'
import part3 from './part-3'
import part4 from './part-4'
import part5 from './part-5'
import part6 from './part-6'
import englishLines from './english-lines.json'

type Scene = ScenePart['scenes'][number]
type Change = { at: number; scene: Scene; voice: string }

const parts: ScenePart[] = [part1, part2, part3, part4, part5, part6]
const scenes = parts.flatMap(part => part.scenes)
const byLine = new Map<number, Scene>()
const voices = new Map<number, string>()

// The Chinese notes and front matter are outside the novel.
for (const [i, scene] of scenes.entries()) {
  const end = scenes[i + 1]?.[0] ?? 8235
  for (let line = scene[0]; line < end; line++) byLine.set(line, scene)
}
for (const part of parts) {
  for (const [voice, lines] of Object.entries(part.voices)) {
    for (const range of lines.split(/\s+/)) {
      const [from, to = from] = range.split('-').map(Number)
      for (let line = from; line <= to; line++) voices.set(line, voice)
    }
  }
}

// Some English lines join two Chinese passages. Split only the annotations,
// retaining the original sentence boundaries and audio timing.
const splits: Record<number, [marker: string, nextLine: number]> = {
  30: ['"Perhaps she is always', 85],
  475: ['On returning from the Hay Market', 701],
  653: ['When he was in his room', 973],
  1331: ['"But morality?', 2047],
  1763: ['He was just descending the last steps', 2773],
  2048: ['"What am I to do now', 3217],
  2055: ['"A present from her fiance', 3229],
  2409: ['"Excuse me, please', 3829],
  2696: ['"So he must have stopped', 4301],
  4270: ['"Give rest', 6809],
  4823: ['They took him finally to a pleasure garden', 7615],
}

export class SceneScore {
  private turns: Change[] = []
  private lengths: number[] = []
  private last = -1
  private continued = false

  constructor(private readonly zh: boolean) {}

  // Times refer to existing sentence IDs. Store changes as fractional sentence
  // positions so even a single cue can cross from dialogue to narration.
  addParagraph(first: number, rows: string[], sentences: string[]) {
    const start = this.lengths.length
    this.lengths.push(...sentences.map(sentence => sentence.length))
    let sentence = start
    let sentenceStart = 0
    const annotate = (text: string, line: number, offset: number) => {
      const scene = byLine.get(line)
      if (!scene) return
      this.last = this.lengths.length - 1
      const voice = voices.get(line) ?? ''
      const change = (position: number, current: string) => {
        const absolute = offset + position
        while (sentence + 1 < this.lengths.length && absolute >= sentenceStart + this.lengths[sentence]) {
          sentenceStart += this.lengths[sentence++] + (this.zh ? 0 : 1)
        }
        const at = sentence + Math.max(0, absolute - sentenceStart) / this.lengths[sentence]
        const last = this.turns.at(-1)
        if (last?.at === at) this.turns.pop()
        const previous = this.turns.at(-1)
        if (previous?.voice !== current || previous.scene !== scene) this.turns.push({ at, scene, voice: current })
      }
      if (voice.startsWith('l')) {
        change(0, voice)
        this.continued = false
        return
      }
      let speaking = !this.zh && this.continued && !text.startsWith('"')
      const quotes = this.zh ? /[“”]/g : /"/g
      const song = this.zh && [159, 161, 165, 167, 6653, 6659, 6737, 6749, 6751].includes(line)
      change(0, speaking || song ? voice : '')
      for (const match of text.matchAll(quotes)) {
        const i = match.index!
        speaking = this.zh ? match[0] === '“' : !speaking
        const waiter = this.zh && line === 7675 && text.startsWith('“另外不要', i)
        if (speaking) change(i, waiter ? 'x' : voice)
        else if (i + 1 < text.length) change(i + 1, '')
      }
      this.continued = speaking
    }
    let offset = 0
    rows.forEach((text, index) => {
      const source = first + index
      const line = this.zh ? source : englishLines[source]
      const split = !this.zh && splits[source]
      const at = split ? text.indexOf(split[0]) : -1
      if (split && at > 0) {
        annotate(text.slice(0, at), line, offset)
        annotate(text.slice(at), split[1], offset + at)
      } else annotate(text, line, offset)
      offset += text.length + 1
    })
  }

  at(index: number, fraction: number) {
    if (index < 0 || index > this.last) return
    const position = index + Math.min(.99999, Math.max(0, fraction))
    let lo = 0
    let hi = this.turns.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (this.turns[mid].at <= position) lo = mid + 1
      else hi = mid
    }
    return this.turns[lo - 1]
  }
}
