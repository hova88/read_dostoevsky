import { attachZoom } from './atlas-zoom'
import { connectionPath, edges, relations } from './crime-cast'
import './world-map.css'

// The same constellation is composed separately for a portrait page and a spread.
// Each point anchors the centre of the portrait, in catalogue order.
type Point = [number, number]
const spread: Point[] = [
  [46, 43], [40, 11], [26, 30], [64, 39],
  [51, 67], [42, 87], [32, 72], [61, 88],
  [25, 54], [10, 72], [22, 9], [7, 11],
  [14, 35], [8, 51], [73, 23], [80, 83],
  [68, 62], [21, 90], [57, 12], [79, 44],
  [93, 37], [93, 65], [82, 8], [94, 13],
]
const page: Point[] = [
  [43, 45], [13, 31], [28, 19], [66, 47],
  [17, 72], [43, 76], [42, 61], [14, 90],
  [16, 45], [11, 59], [43, 6], [13, 7],
  [61, 17], [83, 6], [89, 48], [65, 74],
  [64, 61], [44, 91], [56, 30], [86, 61],
  [87, 75], [83, 91], [85, 35], [87, 21],
]

const keys = [
  ['family', '亲属', 'Family'],
  ['social', '交往', 'Social'],
  ['work', '生活', 'Everyday'],
  ['case', '警务', 'Police'],
]

// Neutral captions for the whole map. A selection switches to directional roles.
const ties: Record<string, [string, string, string]> = {
  母亲: ['family', '母子', 'Mother & son'],
  妹妹: ['family', '兄妹', 'Siblings'],
  女儿: ['family', '母女', 'Mother & daughter'],
  妻子: ['family', '夫妻', 'Married'],
  继女: ['family', '继亲', 'Stepfamily'],
  长女: ['family', '母女', 'Mother & daughter'],
  亲戚: ['family', '亲戚', 'Relatives'],
  未婚夫: ['family', '婚约', 'Engaged'],
  同学: ['social', '同学', 'Classmates'],
  相识的青年: ['social', '相识', 'Acquaintances'],
  医生朋友: ['social', '朋友', 'Friends'],
  熟人: ['social', '相识', 'Acquaintances'],
  酒馆相识: ['social', '酒馆相识', 'Tavern'],
  倾诉对象: ['social', '知己', 'Confidants'],
  典当客: ['work', '典当', 'Pawning'],
  曾任教的人家: ['work', '任教', 'Governess'],
  女房东: ['work', '租住', 'Lodging'],
  女仆: ['work', '雇佣', 'Employment'],
  病人: ['work', '诊治', 'Medical care'],
  搭档: ['work', '搭档', 'Co-workers'],
  上司: ['case', '上下级', 'Colleagues'],
  副局长: ['case', '共事', 'Colleagues'],
  案件侦查官: ['case', '问询', 'Inquiry'],
}

function captionFor(a: number, role: string, zh: boolean) {
  if (role === '妹妹' && a === 8) return zh ? '姐妹' : 'Sisters'
  if (role === '女儿' && a === 4) return zh ? '父女' : 'Father & daughter'
  return ties[role][zh ? 1 : 2]
}

function sizeClass(id: number) {
  if (id === 0) return 'lead'
  if ([2, 3, 4, 6, 14].includes(id)) return 'major'
  return 'minor'
}

function curve([x, y]: Point, [u, v]: Point, bend: number) {
  const cx = (x + u) / 2 - (v - y) * bend
  const cy = (y + v) / 2 + (u - x) * bend
  return {
    path: `M${x} ${y} Q${cx} ${cy} ${u} ${v}`,
    at(t: number) {
      const s = 1 - t
      return [s * s * x + 2 * s * t * cx + t * t * u, s * s * y + 2 * s * t * cy + t * t * v]
    },
  }
}

const compass = `<svg class="wind-rose" viewBox="-32 -40 64 74" aria-hidden="true">
  <circle r="20"/><circle r="17"/>
  <path d="M-15 -15L15 15 M-15 15L15 -15 M0 -27L4 -4 27 0 4 4 0 27 -4 4 -27 0 -4 -4Z"/>
  <path fill="currentColor" d="M0 -27V0L-4 -4Z M27 0H0L4 -4Z M0 27V0L4 4Z M-27 0H0L-4 4Z"/>
  <text y="-30" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">N</text>
</svg>`

type Options = {
  zh: boolean
  names: string[]
  labels: Record<string, string>
  portrait: (id: number) => string
  icon: (key: 'path' | 'close' | 'next') => string
  onSelect: (id: number) => void
  onDetails: () => void
  onTrace: () => void
}

export function mountWorldMap(root: HTMLElement, options: Options) {
  const { zh, names, labels, portrait, icon, onSelect, onDetails, onTrace } = options
  root.innerHTML = `
    <div class="world-viewport" role="group" aria-label="${zh ? '全书人物关系图' : 'Full character map'}">
      <div class="world-sheet">
        <div class="world-plate">
          ${compass}
          <svg class="world-lines" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            ${edges.map(([a, role, b]) => `<path class="world-edge ${ties[role][0]}" data-a="${a}" data-b="${b}"/>`).join('')}
          </svg>
          ${edges.map(([a, role, b]) => `<span class="world-label ${ties[role][0]}" data-a="${a}" data-b="${b}" aria-hidden="true"></span>`).join('')}
          ${names.map((name, id) => `<button data-id="${id}" class="world-node ${sizeClass(id)}">
            ${portrait(id)}<span>${name}</span></button>`).join('')}
        </div>
      </div>
    </div>
    <div class="world-bar">
      <div class="world-key">${keys.map(([key, cn, en]) => `<span class="${key}"><i></i>${zh ? cn : en}</span>`).join('')}</div>
      <div class="world-selection" aria-live="polite" hidden>
        <button data-map="details"></button>
        <button data-map="trace">${icon('path')}${zh ? '查两人关系' : 'Trace connection'}</button>
        <button data-map="clear" aria-label="${zh ? '取消选择' : 'Clear selection'}">${icon('close')}</button>
      </div>
      <div class="world-zoom">
        <button data-map="labels" aria-pressed="false">${zh ? '关系标注' : 'Labels'}</button>
        <button data-map="less" aria-label="${zh ? '缩小' : 'Zoom out'}">−</button>
        <button data-map="fit" title="${zh ? '还原全图' : 'Fit map'}">${zh ? '全图' : 'Fit'}</button>
        <button data-map="more" aria-label="${zh ? '放大' : 'Zoom in'}">+</button>
      </div>
    </div>`

  const viewport = root.querySelector<HTMLElement>('.world-viewport')!
  const sheet = root.querySelector<HTMLElement>('.world-sheet')!
  const plate = root.querySelector<HTMLElement>('.world-plate')!
  const nodes = Array.from(root.querySelectorAll<HTMLButtonElement>('.world-node'))
  const paths = root.querySelectorAll<SVGPathElement>('.world-edge')
  const captions = root.querySelectorAll<HTMLElement>('.world-label')
  const key = root.querySelector<HTMLElement>('.world-key')!
  const selection = root.querySelector<HTMLElement>('.world-selection')!
  const control = (name: string) => root.querySelector<HTMLButtonElement>(`[data-map="${name}"]`)!
  let selected = -1
  let target: number | undefined
  let scale = 1
  let labelPreference: boolean | undefined
  let frame = 0
  let curves: ReturnType<typeof curve>[] = []

  function arrange() {
    const w = viewport.clientWidth
    const h = viewport.clientHeight
    if (!w || !h) return
    const portraitMode = w < h * .98
    const points = portraitMode ? page : spread
    plate.classList.toggle('portrait-layout', portraitMode)
    // Keep extreme aspect ratios from pulling the groups too far apart.
    const unit = portraitMode ? Math.min(w / 390, h / 635) : Math.min(w / 1140, h / 685)
    plate.style.setProperty('--unit', unit + 'px')
    plate.style.width = Math.min(w, (portraitMode ? 560 : 1530) * unit) + 'px'
    plate.style.height = Math.min(h, (portraitMode ? 795 : 880) * unit) + 'px'
    nodes.forEach((node, i) => {
      node.style.left = points[i][0] + '%'
      node.style.top = points[i][1] + '%'
    })
    curves = edges.map(([a, , b], i) => {
      const link = curve(points[a], points[b], i % 2 ? -.065 : .065)
      paths[i].setAttribute('d', link.path)
      return link
    })
    scheduleLabels()
  }

  // Measure at the base scale. Prefer the midpoint and omit labels that
  // would obscure names or other captions on a small screen.
  function placeLabels() {
    frame = 0
    const w = plate.clientWidth
    const h = plate.clientHeight
    if (!w || !h) return
    const automatic = scale >= 1.3 || (w >= 880 && h >= 510) || (w >= 590 && h >= 820) ||
      (zh && w >= 365 && h >= 630)
    const show = labelPreference ?? automatic
    control('labels').setAttribute('aria-pressed', String(show))
    if (selected < 0 && !show) {
      captions.forEach(caption => { caption.style.visibility = 'hidden' })
      return
    }
    const occupied = nodes.flatMap(node => {
      const x = node.offsetLeft
      const y = node.offsetTop
      const r = node.offsetWidth / 2
      const name = node.querySelector('span')!
      return [
        { left: x - r, top: y - r, right: x + r, bottom: y + r },
        { left: x - name.offsetWidth / 2, top: y + r, right: x + name.offsetWidth / 2, bottom: y + r + name.offsetHeight + 4 },
      ]
    })
    const sizes = Array.from(captions, el => [el.offsetWidth / 2, el.offsetHeight / 2])
    captions.forEach((caption, index) => {
      caption.style.visibility = 'hidden'
      if (caption.hidden) return
      const [rx, ry] = sizes[index]
      for (const t of [.5, .43, .57, .36, .64, .29, .71, .22, .78]) {
        const [u, v] = curves[index].at(t)
        const x = w * u / 100
        const y = h * v / 100
        if (x - rx < 0 || x + rx > w || y - ry < 0 || y + ry > h) continue
        if (occupied.some(b => b.left < x + rx + 1 && b.right > x - rx - 1 &&
          b.top < y + ry + 1 && b.bottom > y - ry - 1)) continue
        occupied.push({ left: x - rx, top: y - ry, right: x + rx, bottom: y + ry })
        caption.style.left = u + '%'
        caption.style.top = v + '%'
        caption.style.visibility = 'visible'
        break
      }
    })
  }

  function scheduleLabels() {
    if (!frame) frame = requestAnimationFrame(placeLabels)
  }

  const zoom = attachZoom(viewport, sheet, level => {
    scale = level
    // Leave enough space between enlarged portraits for long English captions.
    plate.style.setProperty('--caption-cap', 19 / scale + 'px')
    viewport.classList.toggle('magnified', level > 1)
    control('less').disabled = level <= 1.001
    control('more').disabled = level >= 4
    scheduleLabels()
  })

  function update(id: number, end?: number) {
    selected = id
    target = end
    const trace = end !== undefined
    const steps = id < 0 ? [] : trace ? connectionPath(id, end) : relations(id)
    const connected = new Set([id, ...steps.map(s => s.id)])
    nodes.forEach((node, i) => {
      const focused = i === id || i === end
      node.setAttribute('aria-pressed', String(focused))
      node.classList.toggle('subdued', id >= 0 && !connected.has(i))
    })
    edges.forEach(([a, role, b], i) => {
      const step = steps.find(({id: to}, j) => {
        const from = trace && j > 0 ? steps[j - 1].id : id
        return (a === from && b === to) || (a === to && b === from)
      })
      const dim = id >= 0 && !step
      paths[i].classList.toggle('subdued', dim)
      paths[i].classList.toggle('emphasized', !!step)
      captions[i].hidden = dim
      const neutral = captionFor(a, role, zh)
      captions[i].textContent = step ? (zh ? step.label : labels[step.label]) : neutral
    })
    key.hidden = id >= 0
    selection.hidden = !key.hidden
    control('trace').hidden = trace
    control('labels').hidden = id >= 0
    if (id >= 0) {
      const text = trace ? `${names[id]} → ${names[end]}` : names[id]
      control('details').innerHTML = `<span>${text}</span>${icon('next')}`
      control('details').setAttribute('aria-label', (zh ? '查看详情 ' : 'View details for ') + text)
    }
    scheduleLabels()
  }

  root.onclick = event => {
    const el = event.target as Element
    const button = el.closest('button')
    if (!button) {
      if (viewport.contains(el) && selected >= 0) onSelect(-1)
      return
    }
    if (button.dataset.id !== undefined) {
      const id = Number(button.dataset.id)
      if (id === selected && target === undefined) onDetails()
      else onSelect(id)
    }
    switch (button.dataset.map) {
      case 'labels':
        labelPreference = button.getAttribute('aria-pressed') !== 'true'
        scheduleLabels()
        break
      case 'more': zoom.zoom(1.4); break
      case 'less': zoom.zoom(1 / 1.4); break
      case 'fit': zoom.reset(); onSelect(-1); break
      case 'clear': onSelect(-1); break
      case 'trace': onTrace(); break
      case 'details': onDetails(); break
    }
  }
  viewport.addEventListener('focusin', event => {
    if (event.target instanceof HTMLButtonElement) zoom.reveal(event.target)
  })
  root.onkeydown = event => {
    if (event.key === '+' || event.key === '=') zoom.zoom(1.4)
    else if (event.key === '-') zoom.zoom(1 / 1.4)
    else if (event.key === '0') zoom.reset()
    else return
    event.preventDefault()
  }
  const observer = new ResizeObserver(arrange)
  observer.observe(viewport)
  arrange()

  return {
    update,
    reset: zoom.reset,
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      zoom.destroy()
      root.onclick = root.onkeydown = null
      root.replaceChildren()
    },
  }
}
