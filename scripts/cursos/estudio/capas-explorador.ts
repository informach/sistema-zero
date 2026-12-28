/** Capas do Explorador. Os desenhos são as peças vetoriais das aulas, em coordenadas de 1600 × 900. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import planos from './capas-explorador.json' with { type: 'json' }
import {
  cloud,
  dot,
  g,
  gerarCapas,
  l,
  leaves,
  many,
  p,
  person,
  rect,
  star,
  twinkle,
  zap,
} from './capas-faisca.ts'
import selos from './selos-explorador.json' with { type: 'json' }

const raiz = 'docs/aulas-interativas/explorador'
type Cena = { fundo: string; ator: string; arte: (string | number)[][] }
const paletas: Record<string, string[]> = {
  lab: ['#4e77ef', '#70dcff', '#2951bc', '#193878'],
  horta: ['#1fc4b9', '#a6f7d4', '#1e998a', '#166369'],
  hielo: ['#68b8ff', '#cdf7ff', '#5299d0', '#244eb1'],
  sol: ['#ffa447', '#ffe987', '#f66847', '#c34164'],
  feira: ['#ff9365', '#fff0a5', '#f33e65', '#c53c66'],
  uva: ['#8956ee', '#d9bbff', '#6840be', '#3d3290'],
  parque: ['#4bbaff', '#d6fbff', '#81d660', '#159678'],
  lago: ['#48c1f5', '#cdfcff', '#21aacc', '#176fac'],
  noite: ['#181951', '#5954ba', '#36338a', '#13164c'],
  mar: ['#1b70cc', '#55dee4', '#255cc4', '#043578'],
}
function fundo(tema: string) {
  const [a, b, c, d] = paletas[tema]!
  const externo = ['parque', 'lago', 'noite', 'hielo'].includes(tema)
  const noite = tema === 'noite'
  return (
    `<defs><linearGradient id="ar" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".8" stop-color="${b}"/></linearGradient>
 <radialGradient id="luz"><stop stop-color="#fff" stop-opacity=".52"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <pattern id="pontos" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3" fill="#fff" opacity=".28"/></pattern></defs>` +
    rect(0, 0, 1600, 960, 0, 'url(#ar)') +
    (externo
      ? (noite
          ? many(58, (i) => star((i * 431) % 1600, (i * i * 37) % 610, 4 + (i % 7), '#fff2ab'))
          : cloud(147, 174, 1.7) + cloud(698, 85, 0.85) + cloud(1506, 251, 1.68)) +
        p('M-10 507Q216 303 572 547T1124 488Q1429 292 1620 471V980H-10Z', c)
      : '<g opacity=".115">' +
        many(15, (i) => g(p('M0 0L-90-1100H90Z', '#fff'), 955, 378, 1, i * 24)) +
        '</g>' +
        p('M0 0H380Q147 63 0 438ZM1600 0H1341Q1537 126 1600 326Z', 'url(#pontos)')) +
    '<ellipse cx="981" cy="352" rx="689" ry="552" fill="url(#luz)"/>' +
    p('M-20 631Q236 531 742 630T1620 573V980H-20Z', externo ? d : c) +
    p('M-20 771Q388 591 813 721T1620 673V980H-20Z', d) +
    (externo
      ? leaves(30, 950, 1.62, 21, noite) + leaves(1560, 932, 1.52, -14, noite)
      : l('M-20 871Q441 651 769 821T1630 760', '#ffffff24', 11, '26 37')) +
    (tema === 'mar'
      ? many(
          20,
          (i) =>
            `<circle cx="${(i * 341) % 1590}" cy="${(i * 67) % 640}" r="${5 + (i % 4) * 5}" fill="none" stroke="#fff9" stroke-width="4"/>`,
        )
      : '') +
    twinkle(543, 122, 0.77) +
    twinkle(1491, 533, 0.93) +
    twinkle(1458, 97, 0.65) +
    star(594, 572, 23) +
    star(90, 344, 25)
  )
}
function vetor(nome: string) {
  const svg = readFileSync(`art/aulas/estudio/${nome}.svg`, 'utf8')
  const view = svg.match(/viewBox="([^"]+)"/)
  if (!view || /<(image|script|foreignObject)\b/i.test(svg)) throw Error(nome)
  const [x, y, w, h] = view[1]!.split(/[ ,]+/).map(Number)
  const body = svg
    .slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>'))
    .replace(/<(title|desc).*?<\/\1>/gs, '')
  return { body, x, y, w, h }
}
function unico(s: string, k: string) {
  return s
    .replace(/\bid="([^"]+)"/g, `id="${k}-$1"`)
    .replaceAll('url(#', `url(#${k}-`)
    .replaceAll('href="#', `href="#${k}-`)
}
// Sinais de movimento legíveis também com o vídeo parado.
function efeito(nome: string) {
  switch (nome) {
    case 'canguru':
      return canguru()
    case 'salto':
      return (
        l('M-205 56Q-5-241 205 56', '#fff', 15, '19 24') + l('M146 48L209 62L215 1', '#fff', 17)
      )
    case 'rastro':
      return l('M-201 -46H113M-102 8H193M-144 62H87', '#fff', 20)
    case 'fogo':
      return (
        p('M-76-98Q-114 0 0 120Q107 2 77-98Z', '#ff6539') +
        p('M-47-91Q-70-18 0 62Q75-23 45-91Z', '#ffe650')
      )
    case 'raios':
      return many(12, (i) => g(l('M0-180V-219', '#ffe25c', 17), 0, 0, 1, i * 30))
    case 'bolhas':
      return many(3, (i) =>
        g(
          dot(0, 0, 46, '#88f5ff') + dot(-12, -21, 13, '#fff'),
          [-118, 8, 103][i],
          [-117, 37, -54][i],
          [0.65, 1, 0.48][i],
        ),
      )
    case 'orbita':
      return (
        l('M-182 -87A209 110 0 1 0 128-102', '#fff', 18) + l('M181-145L116-102L143-40', '#fff', 19)
      )
    default:
      return ''
  }
}
function arte([nome, px, py, tamanho, angulo = 0]: (string | number)[], i: number) {
  const marca = efeito(String(nome))
  if (marca) return g(marca, +px!, +py!, +tamanho! / 440, +angulo)
  const { body, x, y, w, h } = vetor(String(nome))
  const k = Number(tamanho) / Math.max(w!, h!)
  return g(g(unico(body, `peca${i}`), -x! - w! / 2, -y! - h! / 2), +px!, +py!, k, +angulo)
}
function cena(s: Cena) {
  const direita = s.ator.endsWith('>')
  const atores = s.ator.replace('>', '')
  const dupla = atores.length === 2
  const elenco =
    s.ator === '-'
      ? ''
      : Array.from(atores, (a, j) => {
          const lado = j || direita ? -1 : 1
          const x = j || direita ? 1340 : dupla ? 245 : 268
          return unico(
            a === 'Z'
              ? zap(x + 18 * lado, dupla ? 435 : 362, dupla ? 1.51 : 1.66, -11 * lado)
              : person(
                  a as 'B' | 'D' | 'H',
                  x,
                  dupla ? 403 : 335,
                  dupla ? 2.35 : 2.14,
                  (direita ? 4 : 7) * lado,
                  4 * lado,
                  0,
                  direita ? 'rest' : 'A',
                ),
            `ator${j}`,
          )
        }).join('')
  return fundo(s.fundo) + elenco + g(s.arte.map(arte).join(''), direita ? -434 : 0, 0)
}
const areas: Record<string, string> = {
  computacao: 'Computação',
  'matematica-olimpica': 'Matemática olímpica',
  'educacao-financeira': 'Educação financeira',
  'criacao-de-jogos': 'Criação de jogos',
}
const pasta = (c: (typeof planos)[number]) =>
  `${c.pasta}/capas${c.pasta === 'criacao-de-jogos' ? `/${c.slug}` : ''}`
function canguru() {
  const orelha =
    p('M-111-42Q-208-86-155-218Q-58-190-61-75Z', '#a35138') +
    p('M-114-66Q-180-112-146-192Q-78-162-84-71Z', '#f7a95a') +
    p('M-115-75Q-156-127-137-170Q-101-134-98-82Z', '#d96552')
  const olho =
    dot(-58, -1, 26, '#fff') +
    dot(-52, 2, 17, '#362649') +
    dot(-57, -4, 6, '#fff') +
    l('M-84-41Q-61-59-46-44', '#973d2a', 11)
  const par = (s: string) => `${s}<g transform="scale(-1 1)">${s}</g>`
  return (
    par(orelha) +
    p(
      'M0-110C-116-114-99-47-143 34Q-175 142 0 160Q175 142 143 34C99-47 116-114 0-110Z',
      '#c26435',
    ) +
    p(
      'M0-103C-114-106-82-60-133 29Q-166 134 0 150Q166 134 133 29C82-60 114-106 0-103Z',
      '#ffac46',
    ) +
    par(olho + dot(-98, 47, 18, '#ff8362')) +
    p('M-100 83Q-100 50-54 43Q0-3 54 43Q100 50 100 83Q94 157 0 157Q-94 157-100 83Z', '#fff1cc') +
    p('M-40 46C-46 23 46 23 40 46Q0 99-40 46Z', '#402741') +
    l('M0 63V88M-39 87Q-23 108 0 88Q23 108 39 87', '#402741', 8) +
    dot(-15, 41, 6, '#fff')
  )
}
function esc(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
}
async function gerarSelos() {
  const dir = join(raiz, 'selos')
  mkdirSync(dir, { recursive: true })
  for (const s of selos) {
    const [a, b, , d] = paletas[s.fundo]!
    const fundo =
      `<defs><radialGradient id="fundo" cx=".46" cy=".38" r=".64"><stop stop-color="#fff"/><stop offset=".54" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs>` +
      rect(0, 0, 640, 640, 0, 'url(#fundo)') +
      '<g opacity=".23">' +
      many(16, (i) => g(p('M0 0L-44-480H44Z', '#fff'), 310, 307, 1, i * 22.5)) +
      '</g>' +
      '<circle cx="320" cy="320" r="295" stroke="white" stroke-width="12" opacity=".55" fill="none"/>' +
      '<ellipse cx="305" cy="506" rx="149" ry="22" fill="' +
      d +
      '" opacity=".15"/>' +
      twinkle(114, 215, 1.06, 'white') +
      twinkle(507, 370, 0.9, 'white') +
      star(444, 95, 19, 'white')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="640" height="640" role="img"><title>${esc(s.titulo)}</title>${fundo}${s.arte.map(arte).join('')}</svg>`
    const dest = join(dir, s.slug)
    writeFileSync(`${dest}.svg`, `${svg}\n`)
    await sharp(Buffer.from(svg)).png().toFile(`${dest}.png`)
  }
}
function galeria() {
  const links = planos.map((c) => {
    const dir = pasta(c)
    const aulas = new Set(c.partes.map((x) => x.aula)).size
    return `<a class="cartao" href="${dir}/index.html"><img src="${dir}/capa-do-curso.jpg" alt=""><strong>${esc(c.nome)}</strong><small>${aulas} ${aulas === 1 ? 'aula' : 'aulas'} · ${c.partes.length} partes</small></a>`
  })
  const grupos = Object.entries(areas).map(([slug, nome]) => {
    const itens = selos.filter(
      (s) => s.area === (slug === 'matematica-olimpica' ? 'matematica' : slug),
    )
    return `<h3>${nome}</h3><div class="selos">${itens
      .map(
        (s) =>
          `<figure><a href="selos/${s.slug}.png"><img alt="${esc(s.titulo)}" src="selos/${s.slug}.png"></a><figcaption>${esc(
            s.titulo
              .replace(/^.*? · Explorador · /, '')
              .replace('Avaliação reservada · ', '')
              .replace(' · Explorador', ''),
          )}</figcaption><a href="selos/${s.slug}.svg" download>SVG</a></figure>`,
      )
      .join('\n')}</div>`
  })
  writeFileSync(
    join(raiz, 'capas.html'),
    `<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Explorador · Capas e selos</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:clamp(20px,5vw,74px);color:#13386b;background:#eff7ff;font:600 16px/1.4 system-ui;max-width:1420px}
header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}h1{font-size:clamp(32px,5vw,60px);letter-spacing:-.04em;margin:0}h2{font-size:30px;margin:44px 0 20px}h3{margin:30px 0 18px}
nav{display:flex;gap:16px}a{color:#234abc;text-underline-offset:4px}a:focus-visible{outline:4px solid #ff9824;outline-offset:4px}
main,.selos{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr))}
.cartao,figure{margin:0;overflow:hidden;box-shadow:0 5px 15px #12395912;background:white;border-radius:22px}
.cartao{padding:0 0 18px;text-decoration:none;color:inherit}.cartao:hover{box-shadow:0 6px 20px #12395933}
strong,small{display:block;margin:12px 16px 0;font-size:18px}small{font-size:14px;color:#416389;margin-top:4px}img{width:100%;display:block}
.selos{grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:14px}figure{display:flex;flex-direction:column;text-align:center;font-size:14px;align-items:center;padding:15px 8px;gap:10px}figure img{border-radius:50%;width:92px}figcaption{flex:1}
</style><header id="topo"><h1>Explorador</h1><nav><a href="#capas">Capas</a><a href="#selos">Selos das trilhas</a></nav></header>
<h2 id="capas">Capas dos cursos e das partes</h2><main>${links.join('\n')}</main>
<h2 id="selos">Selos das trilhas</h2>${grupos.join('\n')}<p><a href="#topo">Voltar ao início</a></p></html>\n`,
  )
}
if (import.meta.main) {
  const alvo = process.argv[2]
  if (
    alvo &&
    !['galeria', 'selos'].includes(alvo) &&
    !planos.some((c) => c.pasta === alvo || c.slug === alvo)
  )
    throw Error('Curso ou pasta desconhecida')
  galeria()
  if (!alvo || alvo === 'selos') await gerarSelos()
  for (const c of planos) {
    if (alvo && alvo !== c.slug && alvo !== c.pasta) continue
    const destino = join(raiz, pasta(c))
    await gerarCapas({
      curso: c.slug,
      faixa: 'Explorador',
      nome: c.nome,
      disciplina: areas[c.pasta]!,
      linhaTitulo: 785,
      destino,
      capa: () => cena(c.curso),
      partes: c.partes.map((s) => ({ ...s, desenhar: () => cena(s) })),
    })
  }
}
