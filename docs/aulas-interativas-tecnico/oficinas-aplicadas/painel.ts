import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  diaDaOficina,
  falaDaOficina,
  inicioDaOficina,
  praticaDaOficina,
} from '../../../packages/core/src/activity-games/oficina'
import type { SimConfig } from '../../../packages/core/src/activity-games/simulador'
import guide from '../../../packages/core/src/pedagogical-guide/official.json'
import { FAIXAS } from '../computador/bibliotecas'
import oficina from './oficina.json'
import { escrita, iniciativa, referencias } from './progressao'
import teclado from './teclado.json'

const areas = { digitacao: 'Digitação', empreendedorismo: 'Empreendedorismo' }
const root = resolve(import.meta.dir, '../../aulas-interativas')
const text = (path: string) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const h = Bun.escapeHTML
const study = text(resolve(import.meta.dir, 'README.md')).split('## Manutenção')[0]!
const research = Bun.markdown.html(study.slice(study.indexOf('## Diagnóstico')))
const profiles = FAIXAS.map((f) => guide.bands[f][0]!.text.split(' — ')[0])
function descrever(c: SimConfig) {
  if (typeof c.workshop !== 'object') throw Error(c.id)
  const dia = diaDaOficina(c.workshop),
    t = praticaDaOficina(c.band, dia)
  if (!t) return falaDaOficina(c.band, dia, inicioDaOficina(c.band, dia)).join(' ')
  const troca = t.tipo === 'trocar' || t.tipo === 'entregar'
  const contexto = t.cena || (troca ? t.lugares.join(' • ') : '')
  return (contexto ? contexto.replaceAll('|', ' + ') + ' — ' : '') + t.pedido
}
type Rodada = { workspace: { interaction: { config: SimConfig } } }
function outras(f: string, nivel: string) {
  const nome =
    nivel === 'final'
      ? 'empreendedorismo/avaliacoes/empreendedorismo-' + f + '-desafio-final'
      : 'bibliotecas/empreendedorismo/' + nivel
  const { activities } = JSON.parse(text(resolve(root, f, nome + '.json')))
  return activities
    .map((a: { content: { title: string; variants: { steps: Rodada[] }[] } }) => {
      const { title, variants } = a.content
      return (
        '<section><h4>' +
        h(title) +
        '</h4><ol>' +
        variants[0]!.steps
          .map((s) => '<li>' + h(descrever(s.workspace.interaction.config)) + '</li>')
          .join('') +
        '</ol></section>'
      )
    })
    .join('')
}
const books = Object.keys(areas).flatMap((k) =>
  FAIXAS.map((f, i) => {
    const area = k as keyof typeof areas
    const matrix = area === 'digitacao' ? escrita : iniciativa
    const base = f + '/' + area + '/nativo/'
    const pdf = base + 'passo-a-passo-do-projeto.pdf'
    const read = (file: string) => text(resolve(root, base, file))
    const units = [...read('modulos.md').matchAll(/^## Módulo \d+ · (.+)$/gm)].map((m) => m[1]!)
    const book = JSON.parse(
      text(
        resolve(
          import.meta.dir,
          '../recursos/cadernos-das-faixas',
          area + '-' + f,
          'caderno-conteudo.json',
        ),
      ),
    )
    if (units.length !== 3) throw Error(base)
    const cards = units
      .map((name, j) => {
        const [code, evidence, help] = matrix[f][j]!
        const ref = referencias(area, f, j)[0]!
        const page = book.pages.findIndex((p: { id: string }) => p.id === 'caso-' + (j + 1) + '-2')
        if (page < 0) throw Error('Caso ausente em ' + base)
        const lessons = [1, 2, 3]
          .map((l) => {
            const n = j * 3 + l
            const lesson = JSON.parse(read('aula-' + n + '.manifesto.json'))
            const task = lesson.blocks.at(-1).content.activity.momentos[3]
            const [intro, demo] = (area === 'digitacao' ? teclado : oficina)[f][n - 1]!
            return `<section><h4>0${n} &nbsp; ${h(lesson.title)}</h4><p>${h(lesson.sections[0].objective)}</p>
   <blockquote>“${h(intro!)}”</blockquote><p><strong>Na tela</strong> · ${h(demo!)}</p>
${
  area === 'empreendedorismo'
    ? '<p><strong>Como resolver</strong> · ' +
      h(lesson.blocks[1].content.text) +
      '</p><ol>' +
      lesson.blocks
        .at(-1)
        .content.activity.momentos.slice(0, 3)
        .map(
          (m: { interaction: { config: SimConfig }; rever: string }) =>
            '<li>' + h(descrever(m.interaction.config)) + ' ' + h(m.rever) + '</li>',
        )
        .join('') +
      '</ol>'
    : ''
}
   ${task ? '<div class="task"><strong>' + h(task.title) + '</strong><br>' + h(task.interaction.prompt) + '</div>' : ''}</section>`
          })
          .join('')
        return `<article><div class="row"><small>Módulo 0${j + 1}</small><a target="_blank" rel="noopener" href="${ref.sourceDocument}">${ref.framework} · ${code} ↗</a></div>
  <h3>${h(name)}</h3><b>O que observar</b><p>${h(evidence)}</p><b>Como apoiar</b><p>${h(help)}</p>
  <a class="case" target="_blank" rel="noopener" href="${pdf}#page=${page + 3}">Exemplo ilustrado · p. ${page + 3} ↗</a>
  <details><summary>Aulas ${j * 3 + 1} a ${j * 3 + 3}</summary>${lessons}</details>${area === 'empreendedorismo' ? '<details><summary>Práticas da biblioteca</summary>' + outras(f, ['basico', 'intermediario', 'avancado'][j]!) + '</details>' + (j === 2 ? '<details><summary>Desafio final</summary>' + outras(f, 'final') + '</details>' : '') : ''}</article>`
      })
      .join('')
    return `<div class="book" data-band="${i}" data-area="${area}" ${i === 0 && area === 'digitacao' ? '' : 'hidden'}>
 <header><img loading="lazy" alt="Ilustração do curso de ${areas[area]}" src="${base}capa.jpg">
 <div><small>${h(guide.bands[f][0]!.text)} · ${book.pages.length + 2} páginas</small>
 <h2>${areas[area]}</h2><p>${h(guide.bands[f][1]!.text)}</p>
 <div class="links"><a target="_blank" rel="noopener" href="${pdf}">Abrir caderno ↗</a><a href="${pdf}" download="${area}-${f}.pdf">Baixar PDF ↓</a></div></div></header>
 <div class="grid">${cards}</div></div>`
  }),
)
const buttons = (labels: string[]) =>
  labels.map((s, i) => `<button type="button" aria-pressed="${i === 0}">${h(s)}</button>`).join('')
writeFileSync(
  resolve(root, 'oficinas.html'),
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Oficinas por faixa · Sistema Zero</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f6fc;color:#18284a;font:16px/1.48 'Segoe UI',sans-serif}
main{max-width:1200px;margin:auto;padding:36px 3%}h1,h2,h3,h4{line-height:1.12;margin:0 0 16px;letter-spacing:-.03em}
h1,h2{font-size:clamp(29px,4vw,44px)}h3{font-size:24px;margin:16px 0 22px}h4{font-size:19px}
p{margin:4px 0 18px;color:#384967}small,b{font-size:13px;letter-spacing:.04em;text-transform:uppercase;font-weight:700}
a{color:#394cb5;font-weight:650;text-underline-offset:4px}
nav,.row,.links,.top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.top,.row{justify-content:space-between}.top{margin-bottom:15px}
button,.links a{font:inherit;font-weight:650;border-radius:13px;border:1px solid #dae0ef;background:white;color:#25335c;padding:9px 16px;cursor:pointer;text-decoration:none}
button[aria-pressed=true],.links a:first-child{background:#293e99;color:white;border-color:transparent}
nav+nav{margin:12px 0 21px}nav+nav button{padding:6px 11px;font-size:15px}nav+nav [aria-pressed=true]{background:#17304e}
header,article,aside{background:white;border-radius:24px;border:1px solid #e0e6f3;padding:24px}
header{display:grid;grid-template-columns:37% 1fr;align-items:center;gap:30px;margin-bottom:20px}
header img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:15px}header h2{margin:7px 0}
small,b,.row a{color:#344b9c}.row a{font-size:13px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}
article{box-shadow:0 8px 24px #273a6705}article p{font-size:15px}.case{display:block;margin:12px 0 18px}
summary{cursor:pointer;font-weight:bold;padding:14px 0 0;border-top:1px solid #dce4ef}
section{padding-top:24px}blockquote,.task{margin:12px 0;padding:12px 16px;background:#edf3ff;border-radius:12px}
.task{background:#ddf7ee}.task strong{color:#145c48}aside{margin-top:23px}aside summary{border:0;padding:0}
aside h2{font-size:26px;margin-top:32px}aside li{margin:14px 0}table{border-collapse:collapse}td,th{border:1px solid #dde3ef;padding:12px;text-align:left}
aside details>div{overflow:auto}button:hover,.links a:hover{box-shadow:0 2px 9px #273a672b}
@media(max-width:850px){header,.grid{grid-template-columns:1fr}header{gap:16px}article,aside,header{padding:18px}main{padding:20px 4%}button,.links a{font-size:14px;padding:8px 12px}nav+nav button{font-size:14px}}
</style>
<main><div class="top"><small>Sistema Zero · Equipe pedagógica</small><a href="#estudo">Estudo e fontes ↓</a></div>
<h1>Oficinas por faixa</h1>
<nav aria-label="Disciplina">${buttons(Object.values(areas))}</nav>
<nav aria-label="Faixa">${buttons(profiles as string[])}</nav>
<div aria-live="polite">${books.join('')}</div>
<aside id="estudo"><details><summary>Estudo, critérios de aprendizagem e fontes</summary><div>${research}</div></details></aside>
</main><script>
const navs=[...document.querySelectorAll('nav')],state=[0,0];
for(const [i,nav] of navs.entries())for(const [n,btn] of [...nav.children].entries())btn.onclick=()=>{
 state[i]=n;
 for(const item of nav.children)item.setAttribute('aria-pressed',String(item===btn));
 for(const b of document.querySelectorAll('.book'))b.hidden=Number(b.dataset.band)!==state[1]||b.dataset.area!==['digitacao','empreendedorismo'][state[0]];
};
if(location.hash==='#empreendedorismo')navs[0].children[1].click();
const study=document.querySelector('aside details');
if(location.hash==='#estudo')study.open=true;
document.querySelector('.top a').onclick=()=>study.open=true;
</script></html>`,
)
