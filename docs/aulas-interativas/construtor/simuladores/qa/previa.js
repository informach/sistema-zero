import fs from 'node:fs'
import { montar } from './montar'

const { data, labels, css, js, app } = await montar('demo.jsx')
const records = []
const subjects = ['Computação', 'Educação Financeira', 'Matemática']
for (const t of data) {
  if (labels.has(t.config.id)) {
    const [, a, l, i, r] = t.config.id.split('-').map(Number)
    records.push({
      ...t,
      sort: 500 + a * 100 + l * 10 + i * 3 + r,
      group: `Biblioteca de ${[subjects[0], subjects[2], subjects[1]][a]}`,
      label:
        ['Básico', 'Intermediário', 'Avançado'][l] +
        ' · ' +
        labels.get(t.config.id) +
        ' · ' +
        (1 + r),
    })
  } else {
    const [, c, n, r] = t.config.id.split('-').map(Number)
    records.push({
      ...t,
      sort: c * 100 + n + r / 10,
      group: subjects[c],
      label: `Aula ${n} · ${t.config.title}`,
    })
  }
}
records.sort((a, b) => a.sort - b.sort)
const font = fs.readFileSync(`${app}/public/computacao-faisca/Nunito.woff2`).toString('base64')
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:"><title>Laboratórios do Construtor</title>
<style>${css}
@font-face{font-family:NunitoLocal;src:url(data:font/woff2;base64,${font})}
body{background:var(--sz-ground,#edf4fc);font:700 16px NunitoLocal,sans-serif;color:var(--sz-ink,#16345a)}
#root{max-width:925px;padding:12px;margin:auto}
.pick,.checks{display:flex;gap:12px;flex-wrap:wrap;align-items:center;padding-block:10px}
.pick label{flex:1 1 225px;min-width:0;font-weight:900}
.pick label:last-child{flex-grow:2}
.pick select,.checks button{font:inherit;background:white;border:2px solid var(--sz-line,#bfd4eb);border-radius:14px;padding:9px;cursor:pointer}
.pick select{display:block;width:100%;margin-top:4px}
.checks button:first-child{background:var(--sz-action,#2858ce);color:white;border-color:transparent;padding-inline:24px}
.checks span{flex:1 1 200px}footer{font-size:14px;font-weight:650}
</style><body data-age-band="construtor"><main id="root"></main><script id="data" type="application/json">${JSON.stringify(records).replaceAll('<', '\\u003c')}</script><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`

fs.mkdirSync('.cache', { recursive: true })
const output = '.cache/construtor-previa-interna.html'
fs.writeFileSync(output, html)
console.log(output, records.length, 'rodadas. Uso interno. Contém soluções.')
