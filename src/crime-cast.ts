type Person = { name: string; names: string[]; bio: string }
function person(name: string, aliases: string, bio: string): Person {
  return { name, names: [name, ...aliases.split('、').filter(Boolean)], bio }
}

// Names follow Ru Long's translation. The portrait number is the index in this catalogue.
export const cast = [
  person('罗季昂·罗曼内奇·拉斯柯尔尼科夫', '拉斯柯尔尼科夫、罗季昂·罗曼内奇、罗佳、罗季卡', '在彼得堡独居的青年。因贫困中断学业，常躲在狭小的租屋里思索自己的处境。'),
  person('普尔赫莉雅·亚历山大罗芙娜·拉斯柯尔尼科娃', '普尔赫莉雅·亚历山大罗芙娜、普尔赫莉雅、拉斯柯尔尼科娃', '罗佳和杜尼雅的母亲。她写给儿子的长信，把远方家人的日子带进了他的房间。'),
  person('阿芙朵嘉·罗曼诺芙娜', '阿芙朵嘉、杜尼雅、杜涅奇卡', '罗佳的妹妹，曾任家庭教师。她对家人十分尽心，也坚持自己判断一个人是否值得信任。'),
  person('德米特利·普罗科菲伊奇·符拉祖米欣', '德米特利·普罗科菲伊奇、符拉祖米欣、拉祖米欣', '罗佳的大学同学。两人都为生计发愁，拉祖米欣却擅长四处奔走，把关心落实到一顿饭或一次探望。'),
  person('谢敏·扎哈洛维奇·玛尔美拉朵夫', '谢敏·扎哈洛维奇、玛尔美拉朵夫', '退职的九品文官。罗佳在小酒馆遇见他，听他讲起自己的酗酒、羞耻和家人的生活。'),
  person('卡捷莉娜·伊凡诺芙娜', '卡捷莉娜', '玛尔美拉朵夫的妻子。她抚养着年幼的孩子，在贫病中仍极力维持家庭的体面。'),
  person('索菲雅·谢敏诺芙娜·玛尔美拉朵娃', '索菲雅·谢敏诺芙娜、索菲雅、玛尔美拉朵娃、索尼雅、索涅奇卡', '玛尔美拉朵夫的女儿。为维持家人的生活，她承担了沉重的代价。信仰是她理解苦难的一条线索。'),
  person('波丽娜', '波莉卡、波连卡、波丽雅', '卡捷莉娜与前夫的长女。家里困顿时，她已经开始帮母亲照看弟妹。'),
  person('阿辽娜·伊凡诺芙娜', '阿辽娜', '在寓所里经营典当生意的老妇人。来客带来的小物件，都会先经过她的估价。'),
  person('丽扎维达·伊凡诺芙娜', '丽扎维达', '阿辽娜的妹妹。她替人做活，也照料家务，在姐姐面前十分顺从。'),
  person('阿尔卡吉·伊凡诺维奇·斯维德利盖洛夫', '阿尔卡吉·伊凡诺维奇、斯维德利盖洛夫', '地主。杜尼雅曾在他家任教，这段经历也成为罗佳一家谈论他时的背景。'),
  person('玛尔法·彼得罗芙娜·斯维德利盖洛娃', '玛尔法·彼得罗芙娜、斯维德利盖洛娃、玛尔法', '富有的女地主。杜尼雅在她家任家庭教师时，她的态度影响了这位年轻女子在当地的名声。'),
  person('彼得·彼得罗维奇·卢仁', '彼得·彼得罗维奇、卢仁', '有事业野心的律师。与杜尼雅的婚约使他走进罗佳一家的生活。'),
  person('安德烈·谢敏诺维奇·列别齐亚特尼科夫', '安德烈·谢敏诺维奇、列别齐亚特尼科夫', '与卢仁相识的青年，热衷谈论当时流行的社会改革主张。'),
  person('波尔菲利·彼得罗维奇', '波尔菲利', '负责刑事侦查的官员。他善于把试探藏在闲谈里，留心对方的反应。'),
  person('娜斯达霞', '娜斯达西尤希卡', '在罗佳租住的房子里做事的女仆。她会送茶、端饭，也会直截了当地数落他。'),
  person('普拉斯科维雅·巴甫洛芙娜', '巴宪卡、普拉斯科维雅', '罗佳的女房东。他积欠的房租，使他连走过她厨房门口都觉得为难。'),
  person('阿玛丽雅·伊凡诺芙娜·里普威赫节尔', '阿玛丽雅·伊凡诺芙娜、阿玛丽雅、里普威赫节尔', '玛尔美拉朵夫一家的女房东，与卡捷莉娜生活在同一个拥挤的屋檐下。'),
  person('左西莫夫', '', '拉祖米欣熟识的医生，曾到罗佳的租屋诊察他的病情。'),
  person('扎麦托夫', '', '警察分局的年轻办事员，与拉祖米欣相识。'),
  person('尼科丁·佛米奇', '尼科丁', '警察分局局长。在分局里，他与性急的副局长形成了鲜明对照。'),
  person('伊里亚·彼得罗维奇', '伊里亚', '警察分局副局长，中尉。他的急脾气给到分局办事的罗佳留下了印象。'),
  person('尼古拉·杰缅季耶夫', '米科莱、尼古拉什卡', '与米季卡一道做工的油漆工人，两人在公寓楼里的行踪受到查问。'),
  person('德米特利', '米季卡、米特莱', '年轻的油漆工人，和米科莱在同一处公寓干活。'),
]

export const edges: [number, string, number, string][] = [
  [0,'母亲',1,'儿子'], [0,'妹妹',2,'哥哥'], [1,'女儿',2,'母亲'], [0,'同学',3,'同学'],
  [4,'妻子',5,'丈夫'], [4,'女儿',6,'父亲'], [5,'继女',6,'继母'], [5,'长女',7,'母亲'],
  [4,'继女',7,'继父'], [8,'妹妹',9,'姐姐'], [8,'典当客',0,'放贷人'],
  [10,'妻子',11,'丈夫'], [2,'曾任教的人家',10,'家中曾聘的教师'], [2,'曾任教的人家',11,'家中曾聘的教师'],
  [2,'未婚夫',12,'未婚妻'], [12,'相识的青年',13,'相识的律师'], [14,'亲戚',3,'亲戚'],
  [0,'女房东',16,'房客'], [16,'女仆',15,'雇主'], [5,'女房东',17,'房客'],
  [3,'医生朋友',18,'朋友'], [18,'病人',0,'医生'], [19,'上司',20,'分局办事员'],
  [20,'副局长',21,'局长'], [22,'搭档',23,'搭档'],
  [0,'酒馆相识',4,'酒馆相识'], [0,'倾诉对象',6,'向她倾诉的人'], [3,'熟人',19,'熟人'], [22,'案件侦查官',14,'受询问的工人'],
]
export function relations(id: number) {
  return edges.flatMap(([a, ab, b, ba]) => a === id ? [{ id: b, label: ab }] : b === id ? [{ id: a, label: ba }] : [])
}

const aliases = new Map(cast.flatMap((p, i) => p.names.map(n => [n, i] as const)))
const pattern = new RegExp([...aliases.keys()].sort((a,b) => b.length - a.length).join('|'), 'gu')
export function mentions(text: string) {
  return Array.from(text.matchAll(pattern), match => ({ id: aliases.get(match[0])!, start: match.index!, end: match.index! + match[0].length }))
}

// Each step is described from the perspective of the preceding person.
export function connectionPath(from: number, to: number) {
  const queue = [{ id: from, steps: [] as ReturnType<typeof relations> }]
  const seen = new Set([from])
  for (const { id, steps } of queue) {
    if (id === to) return steps
    for (const next of relations(id)) {
      if (seen.has(next.id)) continue
      seen.add(next.id)
      queue.push({ id: next.id, steps: [...steps, next] })
    }
  }
  return []
}
