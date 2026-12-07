import { cast, edges } from './crime-cast'

// Group the families and households around Rodya, with the investigators to the right.
const places: [string, number, number][] = [
  ['罗佳', 495, 320], ['普尔赫莉雅', 285, 135], ['杜尼雅', 285, 320], ['拉祖米欣', 700, 320],
  ['玛尔美拉朵夫', 425, 615], ['卡捷莉娜', 425, 810], ['索尼雅', 190, 700], ['波丽娜', 640, 700],
  ['阿辽娜', 485, 155], ['丽扎维达', 485, 50], ['斯维德利盖洛夫', 90, 210], ['玛尔法', 90, 425],
  ['卢仁', 230, 495], ['列别齐亚特尼科夫', 90, 565], ['波尔菲利', 835, 165], ['娜斯达霞', 780, 510],
  ['巴宪卡', 590, 510], ['阿玛丽雅', 425, 930], ['左西莫夫', 625, 140], ['扎麦托夫', 865, 345],
  ['尼科丁', 1045, 345], ['伊里亚', 1045, 495], ['米科莱', 1045, 165], ['米季卡', 1045, 50],
]
const width = 1140
const height = 990
const nodeWidth = 122
const nodeHeight = 46

function line(a: number, label: string, b: number) {
  const [,x,y] = places[a]
  const [,tx,ty] = places[b]
  const dx = tx - x
  const dy = ty - y
  const trim = Math.min((nodeWidth / 2 + 4) / Math.abs(dx), (nodeHeight / 2 + 4) / Math.abs(dy))
  const lx = (x + tx) / 2
  const ly = (y + ty) / 2
  return `<g><title>${places[b][0]}是${places[a][0]}的${label}</title>
    <line x1="${x + trim*dx}" y1="${y + trim*dy}" x2="${tx - trim*dx}" y2="${ty - trim*dy}" marker-end="url(#relation-arrow)"/>
    <text x="${lx}" y="${ly - 5}" text-anchor="middle">${label}</text></g>`
}

export function mapMarkup() {
  return `<div class="map-tools"><p>箭头指向所标身份的人。点击头像查看人物卡。</p>
    <div><button type="button" class="map-fit">全览</button><button type="button" data-zoom="-1" aria-label="缩小关系图">−</button>
    <output aria-live="polite"></output><button type="button" data-zoom="1" aria-label="放大关系图">＋</button></div></div>
    <div class="map-window" tabindex="0" aria-label="人物关系图，可滚动查看"><div class="map-space"><div class="map-sheet">
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><defs><marker id="relation-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z"/></marker></defs>
    ${edges.map(([a, label, b]) => line(a, label, b)).join('')}</svg>
    ${places.map(([name,x,y],i) => `<button class="map-person" data-person="${i}" style="left:${x}px;top:${y}px" aria-label="查看${cast[i].name}的人物卡"><img src="./portraits/${i}.webp" alt=""><span>${name}</span></button>`).join('')}
    </div></div></div>`
}

export function layoutMap(dialog: HTMLElement) {
  const viewport = dialog.querySelector<HTMLElement>('.map-window')!
  const space = viewport.querySelector<HTMLElement>('.map-space')!
  const sheet = space.querySelector<HTMLElement>('.map-sheet')!
  const fit = Math.min(viewport.clientWidth / width, viewport.clientHeight / height, 1)
  const levels = [...new Set([fit, .6, .75, .9, 1, 1.2, 1.5])].sort((a, b) => a - b)
  let index = levels.indexOf(viewport.clientWidth < 600 ? 1 : .9)
  let scale = 1
  function resize(x: number, y: number) {
    scale = levels[index]
    space.style.width = width * scale + 'px'
    space.style.height = height * scale + 'px'
    sheet.style.width = width + 'px'
    sheet.style.height = height + 'px'
    sheet.style.transform = `scale(${scale})`
    viewport.scrollLeft = x * scale - viewport.clientWidth / 2
    viewport.scrollTop = y * scale - viewport.clientHeight / 2
    dialog.querySelector('output')!.textContent = Math.round(scale * 100) + '%'
    dialog.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(button => {
      button.disabled = !levels[index + Number(button.dataset.zoom)]
    })
  }
  dialog.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(button => {
    button.onclick = () => {
      index += Number(button.dataset.zoom)
      resize((viewport.scrollLeft + viewport.clientWidth / 2) / scale, (viewport.scrollTop + viewport.clientHeight / 2) / scale)
    }
  })
  dialog.querySelector<HTMLButtonElement>('.map-fit')!.onclick = () => {
    index = levels.indexOf(fit)
    resize(width / 2, height / 2)
  }
  resize(places[0][1], Math.min(places[0][2], viewport.clientHeight / (2 * levels[index])))
}
