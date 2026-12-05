import { readFile, writeFile } from 'node:fs/promises'

const base = 'https://hova88.github.io/read_dostoevsky/'
const books = [
  ['underground', 'notes-from-the-underground', 'Notes from the Underground', 'An unnamed former civil servant in St. Petersburg looks back on his encounters with old acquaintances and with Liza.', true],
  ['crime', 'crime-and-punishment', 'Crime and Punishment', 'After killing a pawnbroker, Raskolnikov struggles with guilt as the investigator Porfiry closes in and his friendship with Sonya deepens.', true],
  ['idiot', 'the-idiot', 'The Idiot', 'Prince Myshkin returns to Russia from Switzerland and finds his faith in human goodness tested by his relationships with Nastasya Filippovna, Rogozhin, and Aglaya.', false],
  ['brothers', 'the-brothers-karamazov', 'The Brothers Karamazov', 'Dmitri, Ivan, and Alyosha confront questions of faith and responsibility when their father, Fyodor Pavlovich, is murdered.', true],
]

const links = books.map(([, slug, title]) => `<li><a href="./${slug}.html">${title}</a></li>`).join('\n')
const template = await readFile('dist/index.html', 'utf8')
await writeFile('dist/index.html', template
  .replace('</head>', `<link rel="canonical" href="${base}"></head>`)
  .replace('<div id="app"></div>', `<div id="app"><main class="book"><h1>Read Dostoevsky</h1><p>Read four novels by Fyodor Dostoevsky in English, with synchronized LibriVox audio for three editions.</p><ul>${links}</ul></main></div>`))

const styles = template.match(/<link\b[^>]*rel="stylesheet"[^>]*>/g)?.join('\n') ?? ''
for (const [id, slug, title, summary, audio] of books) {
  const description = `Read ${title} by Fyodor Dostoevsky in English${audio ? ' with synchronized LibriVox audio' : ''}.`
  await writeFile(`dist/${slug}.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} by Fyodor Dostoevsky | Read online</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${base}${slug}.html">${styles}</head>
<body><main class="book"><h1>${title}</h1><p class="byline">By Fyodor Dostoevsky</p>
<div class="book-body"><p>${summary}</p><p>${description}</p>
<a href="./#${id}">Open ${title} in the reader</a></div>
<nav aria-label="Book guides"><h2>Explore the library</h2><ul>${links}</ul></nav></main></body></html>\n`)
}
const urls = [base, ...books.map(([, slug]) => `${base}${slug}.html`)]
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>\n`)
