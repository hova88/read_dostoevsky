import { cast, connectionPath, relations } from './crime-cast'
import './crime.css'
import { mountWorldMap } from './world-map'

const paths = {
  book: 'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  next: 'M9 5l7 7-7 7',
  path: 'M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10',
  close: 'M5 5l14 14M19 5L5 19',
  arrow: 'M3 12h18m-6-6 6 6-6 6',
}

export function icon(key: keyof typeof paths) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`
}

// Catalogue order matches crime-cast and the numbered portrait files.
const names = [
  '罗佳', '普尔赫莉雅', '杜尼雅', '拉祖米欣', '玛尔美拉朵夫', '卡捷莉娜', '索尼雅', '波丽娜',
  '阿辽娜', '丽扎维达', '斯维德利盖洛夫', '玛尔法', '卢仁', '列别齐亚特尼科夫', '波尔菲利', '娜斯达霞',
  '巴宪卡', '阿玛丽雅', '左西莫夫', '扎麦托夫', '尼科丁', '伊里亚', '米科莱', '米季卡',
]
const english = [
  ['Rodya', 'Rodion Romanovitch Raskolnikov', 'A former student living in a cramped attic in St. Petersburg. His family calls him Rodya.'],
  ['Pulcheria', 'Pulcheria Alexandrovna', 'She sends her son what she can from her pension and writes him long letters from home.'],
  ['Dounia', 'Avdotya Romanovna', 'Raskolnikov’s younger sister, who has worked as a governess.'],
  ['Razumihin', 'Dmitri Prokofitch Razumihin', 'An old university friend of Raskolnikov who earns money translating books.'],
  ['Marmeladov', 'Semyon Zaharovitch Marmeladov', 'A former civil servant who tells Raskolnikov his story in a tavern.'],
  ['Katerina', 'Katerina Ivanovna', 'Marmeladov’s wife struggles to keep up appearances as her family sinks deeper into poverty.'],
  ['Sonia', 'Sofya Semyonovna', 'Marmeladov’s eldest daughter. She supports her impoverished family.'],
  ['Polenka', 'Polina', 'Katerina’s eldest daughter helps look after her younger siblings.'],
  ['Alyona', 'Alyona Ivanovna', 'An elderly pawnbroker who lives with her younger half-sister Lizaveta.'],
  ['Lizaveta', 'Lizaveta Ivanovna', 'Alyona’s younger half-sister runs errands and takes in sewing.'],
  ['Svidrigailov', 'Arkady Ivanovitch Svidrigailov', 'A landowner whose family employed Dounia as a governess.'],
  ['Marfa', 'Marfa Petrovna', 'A wealthy landowner whose opinion carries considerable weight in the district.'],
  ['Luzhin', 'Pyotr Petrovitch Luzhin', 'A prosperous lawyer engaged to Dounia.'],
  ['Lebeziatnikov', 'Andrey Semyonovitch Lebeziatnikov', 'A young acquaintance of Luzhin with an interest in social reform.'],
  ['Porfiry', 'Porfiry Petrovitch', 'An investigating magistrate who likes to slip questions into casual conversation.'],
  ['Nastasya', 'Nastasya', 'A servant who brings Raskolnikov tea and speaks her mind freely.'],
  ['Pashenka', 'Praskovya Pavlovna', 'Raskolnikov avoids passing his landlady’s kitchen because he owes her rent.'],
  ['Amalia', 'Amalia Ivanovna', 'The landlady who shares her crowded lodging house with the Marmeladovs.'],
  ['Zossimov', 'Zossimov', 'A doctor called to examine Raskolnikov in his rented room.'],
  ['Zametov', 'Alexandr Grigorievitch Zametov', 'A young police clerk acquainted with Razumihin.'],
  ['Nikodim', 'Nikodim Fomitch', 'A district police chief whose calm manner contrasts with his assistant’s temper.'],
  ['Ilya', 'Ilya Petrovitch', 'A short-tempered lieutenant and assistant superintendent of police.'],
  ['Mikolka', 'Nikolay Dementyev', 'A painter questioned about his movements in the apartment building.'],
  ['Mitka', 'Dmitri', 'A young painter working in the same building as Nikolay.'],
]
const labels: Record<string, string> = {
  母亲:'Mother', 妹妹:'Sister', 哥哥:'Brother', 儿子:'Son', 女儿:'Daughter', 同学:'Classmate',
  妻子:'Wife', 丈夫:'Husband', 父亲:'Father', 继女:'Stepdaughter', 继母:'Stepmother', 继父:'Stepfather',
  长女:'Eldest daughter', 姐姐:'Sister', 典当客:'Customer', 放贷人:'Pawnbroker', 曾任教的人家:'Employer',
  家中曾聘的教师:'Governess', 未婚夫:'Fiancé', 未婚妻:'Fiancée', 相识的青年:'Acquaintance',
  相识的律师:'Acquaintance', 亲戚:'Relative', 女房东:'Landlady', 房客:'Tenant', 女仆:'Servant',
  雇主:'Employer', 医生朋友:'Doctor friend', 朋友:'Friend', 病人:'Patient', 医生:'Doctor', 上司:'Superior',
  分局办事员:'Clerk', 副局长:'Deputy', 局长:'Chief', 搭档:'Partner', 酒馆相识:'Acquaintance',
  倾诉对象:'Confidante', 向她倾诉的人:'Confides in her', 熟人:'Acquaintance', 案件侦查官:'Investigator', 受询问的工人:'Questioned painter',
}

const extraNames: Record<number, string[]> = {
  0: ['Raskolnikov', 'Rodion'], 2: ['Avdotya'], 6: ['Sofya'], 7: ['Polina'],
  12: ['Pyotr Petrovitch'], 16: ['Praskovya'], 22: ['Nikolay'],
}

type Page =
  | { view: 'map'; id: number; target?: number }
  | { view: 'profile' | 'index' | 'choose'; id: number }
  | { view: 'path'; id: number; target: number }

export function shortName(id: number, zh: boolean) {
  return zh ? names[id] : english[id][0]
}

export function portrait(id: number) {
  return `<img src="./portraits/${id}.webp" alt="" width="72" height="72">`
}

// Read the actual edition's sentence spans, skipping the Chinese dramatis personae.
function findPassage(body: HTMLElement, id: number, zh: boolean) {
  // The earlier Mikolka in the dream is not the painter.
  const englishNames = id === 22 ? ['Nikolay'] : [...english[id].slice(0, 2), ...(extraNames[id] ?? [])]
  const aliases = zh ? cast[id].names : englishNames
  let part = ''
  let chapter = ''
  for (const block of body.children) {
    if (block.matches('h2')) {
      part = block.textContent ?? ''
      chapter = ''
    }
    if (block.matches('h3')) chapter = block.textContent ?? ''
    if (!chapter || !block.matches('p:not(.note)')) continue
    const text = block.textContent ?? ''
    if (!aliases.some(alias => text.includes(alias))) continue
    for (const span of block.querySelectorAll<HTMLElement>('[data-sentence]')) {
      const sentence = span.textContent ?? ''
      const alias = aliases.find(value => sentence.includes(value))
      if (!alias) continue
      const at = sentence.indexOf(alias)
      const radius = zh ? 60 : 130
      const start = Math.max(0, at - radius)
      const end = at + alias.length + radius
      let excerpt = (start ? '…' : '') + sentence.slice(start, end) + (end < sentence.length ? '…' : '')
      if (sentence.length < alias.length + 6) {
        const context = span.parentElement?.textContent ?? ''
        if (context.length <= 2 * radius) excerpt = context
      }
      return { chapter: part + ' · ' + chapter, excerpt, span }
    }
  }
}

export function mountCharacters(host: HTMLElement, zh: boolean, trigger: HTMLButtonElement, pause: () => void) {
  const people = cast.map((p, i) => zh ? [names[i], p.name, p.bio] : english[i])
  const title = zh ? '人物志' : 'Characters'
  const directory = zh ? '全部人物' : 'All characters'
  const search = zh ? '搜索姓名或昵称' : 'Search names or nicknames'
  const connect = zh ? '查两人关系' : 'Trace a connection'
  const body = host.parentElement!.querySelector<HTMLElement>('.book-body')!
  const passages = new Map<number, ReturnType<typeof findPassage>>()
  const stack: { page: Page; scroll: number; query: string }[] = []
  let page: Page = { view: 'profile', id: 0 }
  let world: ReturnType<typeof mountWorldMap> | undefined
  const mapTitle = zh ? '人物关系图' : 'Character map'

  host.innerHTML = `
    <dialog aria-label="${zh ? '人物关系' : 'Character relationships'}">
      <div class="atlas-toolbar">
        <button data-action="back">${icon('arrow')}${zh ? '返回' : 'Back'}</button>
        <strong>${title}</strong>
        <button data-action="map">${zh ? '全图' : 'Map'}</button>
        <button data-action="index">${icon('search')}${directory}</button>
        <button data-action="close" aria-label="${zh ? '关闭' : 'Close'}">${icon('close')}</button>
      </div>
      <div class="atlas-world" tabindex="-1" hidden></div>
      <div class="atlas-page" tabindex="-1"></div>
    </dialog>`

  const dialog = host.querySelector('dialog')!
  const panel = dialog.querySelector<HTMLElement>('.atlas-page')!
  const surface = dialog.querySelector<HTMLElement>('.atlas-world')!
  const mapButton = dialog.querySelector<HTMLButtonElement>('[data-action="map"]')!
  const heading = dialog.querySelector('strong')!
  const back = dialog.querySelector<HTMLButtonElement>('[data-action="back"]')!
  const indexButton = dialog.querySelector<HTMLButtonElement>('[data-action="index"]')!

  function links(steps: ReturnType<typeof relations>) {
    return steps.map(({ id, label }) => `
      <button class="branch" data-person="${id}">
        <span class="kinship">${zh ? label : labels[label]}</span>
        ${portrait(id)}<span>${people[id][0]}</span>${icon('next')}
      </button>`).join('')
  }

  function profile(id: number) {
    const [name, full, bio] = people[id]
    const direct = relations(id)
    if (!passages.has(id)) passages.set(id, findPassage(body, id, zh))
    const passage = passages.get(id)
    panel.innerHTML = `
      <div class="biography">
        <header>${portrait(id)}<div>
          <h2>${name}</h2>
          ${name === full ? '' : `<div class="full-name">${full}</div>`}
        </div></header>
        <p>${bio}</p>
        ${passage ? `<details>
          <summary>${icon('book')}<span></span>${icon('next')}</summary>
          <blockquote></blockquote>
          <button data-action="jump">${zh ? '定位到原文' : 'Go to passage'}${icon('arrow')}</button>
        </details>` : ''}
      </div>
      <section class="connections">
        <header>
          <h2>${zh ? '人物关系' : 'Connections'}<small>${direct.length}</small></h2>
          <button data-action="choose">${icon('path')}${connect}</button>
        </header>
        <div class="branches">${links(direct)}</div>
      </section>`
    if (passage) {
      panel.querySelector('summary span')!.textContent = (zh ? '原文 · ' : 'Text · ') + passage.chapter
      panel.querySelector('blockquote')!.textContent = passage.excerpt
    }
  }

  function roster(id: number, choose: boolean, query: string) {
    panel.innerHTML = `
      <section class="roster">
        <h2>${choose ? (zh ? `${people[id][0]}与谁的关系？` : `Connect ${people[id][0]} to…`) : directory}</h2>
        <label>${icon('search')}<input type="search" placeholder="${search}" aria-label="${search}"></label>
        <div>${people.map(([name, full], i) => choose && i === id ? '' : `
          <button data-person="${i}">${portrait(i)}<span>${name}<small>${name === full ? '' : full}</small></span></button>`).join('')}</div>
        <p hidden>${zh ? '没有匹配的人物' : 'No matching characters'}</p>
      </section>`
    const input = panel.querySelector('input')!
    const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-person]')
    function filter() {
      const term = input.value.trim().toLowerCase()
      let count = 0
      buttons.forEach(button => {
        const i = Number(button.dataset.person)
        const aliases = [...cast[i].names, ...english[i].slice(0, 2), ...(extraNames[i] ?? [])]
        button.hidden = !aliases.some(n => n.toLowerCase().includes(term))
        if (!button.hidden) count++
      })
      panel.querySelector('p')!.hidden = count !== 0
    }
    input.value = query
    input.oninput = filter
    filter()
  }

  function path(id: number, target: number) {
    const steps = connectionPath(id, target)
    panel.innerHTML = `
      <section class="connection-path">
        <h2>${people[id][0]} <span>→</span> ${people[target][0]}</h2>
        <button class="origin" data-person="${id}">${portrait(id)}${people[id][0]}${icon('next')}</button>
        ${steps.map(({ id, label }) => `
          <div class="step">${zh ? label : labels[label]}</div>
          <button class="origin" data-person="${id}">${portrait(id)}${people[id][0]}${icon('next')}</button>`).join('')}
        <button data-action="choose">${icon('search')}${zh ? '换一个人' : 'Choose another person'}</button>
      </section>`
  }

  function selectOnMap(id: number) {
    page = { view: 'map', id }
    world?.update(id)
  }

  function render(next: Page, scroll = 0, query = '') {
    page = next
    const isMap = next.view === 'map'
    back.hidden = !stack.length
    heading.hidden = !back.hidden
    heading.textContent = isMap ? mapTitle : title
    mapButton.hidden = isMap
    indexButton.hidden = page.view === 'index' || page.view === 'choose'
    surface.hidden = !isMap
    panel.hidden = isMap
    dialog.classList.toggle('show-world', isMap)
    if (!dialog.open) dialog.showModal()
    if (next.view === 'map') {
      world ??= mountWorldMap(surface, {
        zh, names: people.map(person => person[0]), labels, portrait, icon,
        onSelect: selectOnMap,
        onDetails() {
          if (page.view !== 'map') return
          if (page.target === undefined) showPerson(page.id)
          else open({ view: 'path', id: page.id, target: page.target })
        },
        onTrace: () => open({ view: 'choose', id: page.id }),
      })
      world.update(next.id, next.target)
      surface.focus({ preventScroll: true })
      return
    }
    panel.dataset.view = page.view
    if (page.view === 'profile') profile(page.id)
    else if (page.view === 'path') path(page.id, page.target)
    else roster(page.id, page.view === 'choose', query)
    panel.focus({ preventScroll: true })
    panel.scrollTop = scroll
  }

  function goToMap(id: number, target?: number) {
    stack.length = 0
    render({ view: 'map', id, target })
    world?.reset()
  }

  function open(next: Page) {
    if (dialog.open) {
      stack.push({ page, scroll: panel.scrollTop, query: panel.querySelector('input')?.value ?? '' })
    } else {
      pause()
      stack.length = 0
    }
    render(next)
  }

  function showPerson(id: number) {
    open({ view: 'profile', id })
  }

  host.onclick = event => {
    const button = (event.target as Element).closest('button')
    if (!button) return
    const { person, action } = button.dataset
    if (person !== undefined) {
      if (page.view === 'choose') {
        if (stack.at(-1)?.page.view === 'map') goToMap(page.id, Number(person))
        else open({ view: 'path', id: page.id, target: Number(person) })
      } else if (page.view === 'index' && stack.at(-1)?.page.view === 'map') goToMap(Number(person))
      else showPerson(Number(person))
    } else if (action === 'back') {
      const previous = stack.pop()
      if (previous) render(previous.page, previous.scroll, previous.query)
    } else if (action === 'map') {
      goToMap(page.view === 'index' ? -1 : page.id, page.view === 'path' ? page.target : undefined)
    } else if (action === 'close') dialog.close()
    else if (action === 'index' || action === 'choose') open({ view: action, id: page.id })
    else if (action === 'jump') {
      dialog.close()
      const span = passages.get(page.id)?.span
      if (!span) return
      span.scrollIntoView({ block: 'center', behavior: 'instant' })
      span.classList.add('passage-target')
      window.setTimeout(() => span.classList.remove('passage-target'), 4000)
    }
  }
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
  dialog.onclose = () => {
    world?.destroy()
    world = undefined
  }
  trigger.onclick = () => open({ view: 'map', id: -1 })
  return showPerson
}
