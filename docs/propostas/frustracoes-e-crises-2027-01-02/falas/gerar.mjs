/** Falas do curso novo numa página só, pra ler: node falas/gerar.mjs → falas/index.html */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const aqui = (f) => new URL(f, import.meta.url),
  le = (f) => readFileSync(aqui(f), 'utf8').trim().split(/\r?\n/)
const base = readFileSync(aqui('../index.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1]
const VOZ = new Set(
  JSON.parse(
    readFileSync(aqui('../../../aulas-interativas-tecnico/qa/direcoes-voz.json'), 'utf8'),
  ).map((t) => t.slice(1, -1)),
)
const aulas = readdirSync(aqui('.'))
  .filter((f) => /^aula-\d\.txt$/.test(f))
  .sort()
  .map((f) => {
    const a = { v: [] }
    for (const l of le(f)) {
      if (l.startsWith('# ')) [a.n, a.t] = l.slice(2).split('|')
      else if (l.startsWith('## ')) {
        const [t, o] = l.slice(3).split('|')
        a.v.push({ t, o, f: [] })
      } else {
        const [h, s, n] = l.split('|')
        if (!n || !VOZ.has(h)) throw Error(f + ': ' + l)
        if (/[—–]|apostila|estudo|pesquisa|aluno|pacientes?\b(?!ência)/i.test(s))
          throw Error(f + ', fala proibida: ' + s)
        a.v.at(-1).f.push([h, s, n])
      }
    }
    return a
  })
const min = (v) => Math.round(v.f.reduce((s, x) => s + x[1].split(/\s+/).length, 0) / 150)
const grupos = []
for (const l of le('curso-antigo.txt'))
  l.startsWith('# ') ? grupos.push([l.slice(2), []]) : grupos.at(-1)[1].push(l.split('|'))
const total = grupos.reduce((s, g) => s + g[1].length, 0)
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Frustrações e crises: falas das aulas</title>
<meta name="claude:search" content="Falas da Vivianne para o curso novo sobre frustrações e crises, com as sete aulas completas, as notas do que aparece na tela e a conferência ponto por ponto do que veio do curso antigo.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap">
<style>${base}
.video{padding:34px 0;border-top:1px solid var(--line)}.video>p{color:var(--soft)}
.fl{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);gap:4px 44px;padding:13px 0}.fl p{margin:0}.fl .d{font-size:19px;line-height:1.55}.fl .t{font-size:16px;color:var(--soft);line-height:1.45;padding-top:3px}
.sem .t{display:none}.sem .fl{grid-template-columns:minmax(0,1fr)}
button{font:600 16px Figtree,system-ui,sans-serif;min-height:46px;padding:0 18px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid var(--coral);outline-offset:2px}
@media(min-width:601px){.velho th{width:42%}.velho .w{width:21%}}.velho .w{white-space:nowrap}.velho .m{color:var(--soft);font-size:16px}
h3.g{margin:38px 0 0}
section{scroll-margin-top:12px}.pula{display:grid;gap:2px;margin-top:26px;max-width:620px}.pula a{display:flex;gap:14px;align-items:baseline;min-height:44px;padding:10px 0;color:inherit;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}.pula b{min-width:14px}
@media(max-width:800px){.fl{grid-template-columns:minmax(0,1fr);padding:15px 0}.velho .w{white-space:normal}}@media(max-width:600px){.out.velho th,.out.velho td{width:auto}}
</style>
</head>
<body>
<header><div class="in"><h1>As falas do curso novo</h1><p>As sete aulas, do começo ao fim. Cada aula abre com o que ela ensina, vídeo por vídeo. No fim da página, a conferência de tudo o que veio do curso antigo.</p><div class="pula" role="navigation" aria-label="Aulas">${aulas.map((a) => `<a href="#aula-${a.n}"><b>${a.n}</b>${a.t}</a>`).join('')}<a href="#antigo">O que veio do curso antigo</a></div></div></header>
${aulas.map((a) => `<section id="aula-${a.n}"><div class="in"><h2>Aula ${a.n}. ${a.t}</h2><p>${a.v.length} vídeos, perto de ${a.v.reduce((s, v) => s + min(v), 0)} minutos de fala. Quem fala é sempre a Vivi.</p><p><button type="button" data-notas aria-pressed="false">Ler só as falas</button></p>${a.v.map((v, i) => `<article class="video"><h3 style="font-size:27px">Vídeo ${i + 1}. ${v.t}</h3><p>${v.o}</p>${v.f.map(([, s, n]) => `<div class="fl"><p class="d">${s}</p><p class="t">${n}</p></div>`).join('')}</article>`).join('')}</div></section>`).join('')}
<section class="tint" id="antigo"><div class="in"><h2>O que veio do curso antigo</h2><p>São ${total} pontos, na mesma ordem de antes. Todos têm lugar no curso novo. A última coluna mostra o que cresce em volta deles.</p>
${grupos.map(([t, l]) => `<h3 class="g">${t}</h3><table class="out velho">${l.map(([p, de, pra, m]) => `<tr><th scope="row">${p}</th><td class="w">Antes: ${de.toLowerCase()}<br>Agora: ${pra.toLowerCase()}</td><td class="m">${m}</td></tr>`).join('')}</table>`).join('')}
<h3 class="g">O que muda no jeito de contar</h3><ul style="margin-top:12px"><li>Antes, quase tudo acontecia na hora de parar de brincar pra jantar. Essa cena continua e abre o curso. Entram também banho, fila do mercado, festa, escola e lição.</li><li>A Vivi deixa de explicar os botões e a apostila durante a aula. A própria tela mostra pra onde seguir.</li></ul></div></section>
<script>document.querySelectorAll('[data-notas]').forEach(b=>{b.onclick=()=>{const s=document.body.classList.toggle('sem');document.querySelectorAll('[data-notas]').forEach(x=>{x.textContent=s?'Mostrar o que aparece na tela':'Ler só as falas';x.setAttribute('aria-pressed',s)})}})</script>
</body>
</html>
`
if (/[—–]/.test(html.replace(/<style>[\s\S]*?<\/style>/, ''))) throw Error('travessão')
writeFileSync(aqui('index.html'), html)
console.log(aulas.length, 'aula;', total, 'pontos do curso antigo;', html.length, 'letras')
