import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { FONTE } from '../../../packages/studio/src/official-extensions/gameUiFonts/baloo2.ts'

const { chromium } = createRequire(
  new URL('../../../packages/live-recorder/package.json', import.meta.url),
)('playwright')
export const read = (f: string) => readFileSync(f, 'utf8')
const nomes: Record<string, string> = {
  B: 'debinha-crianca',
  D: 'dede-crianca',
  H: 'helena',
  Z: 'zappy',
}
export const g = (s: string, x = 0, y = 0, k = 1, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`
export const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
export const l = (d: string, c: string, w: number, dash = '') =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`
export const dot = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
export const rect = (x: number, y: number, w: number, h: number, r: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
export const many = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
export const gold = '#ffc02e',
  milk = '#fffdf5',
  navy = '#0a2a7a'
function asset(key: string) {
  const file = nomes[key]
    ? `flat-2d/prototipos/${nomes[key]}`
    : `estudio/${['flor', 'abelha', 'lua', 'estrela', 'cadeirinha', 'urso-mel', 'urso-cacau', 'realce'].includes(key) ? '' : 'faisca-'}${key}`
  const svg = read(`art/aulas/${file}.svg`)
  const view = svg.match(/viewBox="([^"]+)"/)
  if (!view) throw Error(`Falta viewBox em ${file}`)
  const [x, y, w, h] = view[1].split(/\s+/).map(Number)
  const body = svg
    .slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
    .replace(/<(title|desc).*?<\/\1>/gs, '')
  return { w, h, body: x || y ? g(body, -x, -y) : body }
}
export function art(key: string, x: number, y: number, w: number, a = 0) {
  const r = asset(key)
  return g(g(r.body, -r.w / 2, -r.h / 2), x, y, w / r.w, a)
}
// Posicionamento pela linha dos olhos. A escala e a inclinação são de todo o rig.
export function person(
  key: 'B' | 'D' | 'H',
  x: number,
  y: number,
  k: number,
  a: number,
  dx: number,
  dy = 2,
  mouth = 'rest',
) {
  let s = asset(key).body.replaceAll(
    '<g data-pupil=',
    `<g transform="translate(${dx} ${dy})" data-pupil=`,
  )
  if (mouth !== 'rest')
    s = s
      .replace('data-viseme="rest"', 'data-viseme="rest" style="display:none"')
      .replace(new RegExp(`(<g data-viseme="${mouth}"[^>]*?) style="display:none"`), '$1')
  return g(g(s, -240, key === 'H' ? -132 : -147), x, y, k, a)
}
export function star(x: number, y: number, r: number, c = milk) {
  return g(p('M0-1 Q.13-.12 .82 0 Q.13 .1 0 1 Q-.14 .1-.82 0 Q-.12-.11 0-1Z', c), x, y, r)
}
export function twinkle(x: number, y: number, k = 1, c = gold) {
  return g(star(0, 0, 38, c) + star(43, -42, 16, milk) + dot(-26, -40, 7, milk), x, y, k, 7)
}
export function rays(x: number, y: number, a: number, k = 1, c = gold) {
  return g(l('M-49 0l-29-35M0-18v-50M49 0l29-35', c, 15), x, y, k, a)
}
export function cloud(x: number, y: number, k = 1, c = '#fff') {
  return g(
    p(
      'M-120 0C-174 0-163-73-106-62C-117-121-35-147-4-92C36-106 68-84 68-55C127-75 151 0 104 0Z',
      c,
    ),
    x,
    y,
    k,
  )
}
export function sky(c = '#73d7ff', c2 = '#e4fcff') {
  return (
    `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    rect(0, 0, 1600, 960, 0, 'url(#sky)')
  )
}
export function garden(night = false) {
  return (
    (night
      ? sky('#222563', '#4465bd') +
        many(77, (i) =>
          star(
            (i * i * 37 + 177 * i) % 1600,
            (i * 103 + 71 * i * i) % 570,
            3 + (i % 5) * 2,
            i % 3 ? '#c0dfff' : '#ffde81',
          ),
        )
      : sky() +
        cloud(136, 194, 1.25) +
        cloud(687, 99, 0.56) +
        cloud(1460, 235, 1.47) +
        cloud(1059, 335, 0.63)) +
    p('M0 418Q255 311 631 514T1300 455Q1430 379 1600 398V960H0Z', night ? '#35549a' : '#73d4a3') +
    p('M0 623Q537 399 1050 534T1600 499V960H0Z', night ? '#213e76' : '#3fbc95') +
    p('M0 681Q830 502 1600 675V960H0Z', night ? '#173356' : '#209878') +
    many(34, (i) =>
      g(
        l('M-11-4l7 9M9 3l4-9', night ? '#265487' : '#54c094', 6),
        (i * 317) % 1600,
        635 + ((i * 29) % 276),
        0.65 + (i % 4) * 0.19,
      ),
    )
  )
}
export function leaves(x: number, y: number, k: number, a: number, night = false) {
  return g(
    many(5, (i) =>
      g(
        p(
          'M0 4C-21-28-61-119-6-163C53-145 33-47 0 4Z',
          (night ? ['#19275b', '#3654a2', '#237b9a'] : ['#08685a', '#15aa83', '#79d05b'])[i % 3],
        ) + l('M0-7Q-8-54-2-114', night ? '#538bc8' : '#99e4a1', 4),
        0,
        0,
        [1, 1.27, 1.1, 0.9, 0.63][i],
        -68 + i * 33,
      ),
    ),
    x,
    y,
    k,
    a,
  )
}
export function border(night = false) {
  return (
    leaves(28, 944, 1.65, 20, night) +
    leaves(1570, 952, 1.8, -18, night) +
    art(night ? 'estrela' : 'voo-flor', 101, 847, 129, -18) +
    art(night ? 'lua' : 'voo-flor', 1496, 867, 158, 16)
  )
}
export const table = (y = 609) =>
  rect(0, y, 1600, Math.max(380, 900 - y), 0, '#ef9657') +
  rect(0, y, 1600, 92, 0, '#ffd897') +
  rect(0, y + 87, 1600, 13, 0, '#fff0bc') +
  l('M0 744H1600M0 884H1600', '#da7944', 7)
export const flight = (d: string, c = '#176286') => l(d, c, 9, '14 24')
export const zap = (x: number, y: number, k = 1, a = -12) => art('Z', x, y, 480 * k, a)

export const two = (n: number) => String(n).padStart(2, '0')
export async function gerarCapas({
  curso,
  disciplina,
  nome,
  faixa = 'Faísca',
  linhaTitulo = 828,
  destino = `${curso}/capas`,
  partes,
  capa,
}: {
  curso: string
  disciplina: string
  nome: string
  faixa?: string
  linhaTitulo?: number
  destino?: string
  partes: readonly { titulo: string; desenhar: () => string; aula?: number; parte?: number }[]
  capa: () => string
}) {
  const dir = destino
  const vetores = `${dir}/svg`
  for (const d of [dir, vetores]) mkdirSync(d, { recursive: true })
  writeFileSync(
    `${vetores}/OFL-baloo2.txt`,
    read('packages/studio/src/official-extensions/fonts/OFL-baloo2.txt').replace(/[ ]+$/gm, ''),
  )
  const browser = await chromium.launch(
    existsSync(chromium.executablePath())
      ? { executablePath: chromium.executablePath() }
      : { channel: 'chrome' },
  )
  const page = await browser.newPage({ deviceScaleFactor: 1.2 })
  const gallery: string[] = []
  const font = `<style>@font-face{font-family:Baloo;src:url(data:font/woff2;base64,${FONTE.base64}) format('woff2');font-weight:400 800}</style>`
  try {
    for (let i = -1; i < partes.length; i++) {
      const main = i < 0,
        h = main ? 960 : 900
      const a = partes[i]?.aula ?? Math.floor(i / 2) + 1,
        b = partes[i]?.parte ?? (i % 2) + 1
      const name = main ? 'capa-do-curso' : `aula-${two(a)}-parte-${two(b)}`
      const file = name + (main ? '.jpg' : '.png')
      const title = (main ? nome : partes[i].titulo)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
      const text = main
        ? ''
        : font +
          `<g font-family="Baloo" font-size="150" font-weight="800" text-anchor="middle" stroke-linejoin="round" paint-order="stroke fill">
 <use href="#titulo" y="11" fill="#09366a" stroke="#09366a" stroke-width="28" opacity=".36"/>
 <g fill="${navy}" stroke="white" stroke-width="25"><text id="titulo" x="800" y="${linhaTitulo}">${title}</text></g></g>`
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${h}" viewBox="0 0 1600 ${h}">${main ? capa() : partes[i].desenhar()}${text}</svg>`
      await page.setViewportSize({ width: 1600, height: h })
      await page.setContent(`<!doctype html><style>body{margin:0}svg{display:block}</style>${svg}`)
      const result = await page.evaluate(async () => {
        await document.fonts.ready
        const root = document.querySelector('svg')!
        const labels = [...root.querySelectorAll('text')]
        if (labels.length) {
          const size = Math.min(150, (150 * 1320) / labels[0].getComputedTextLength())
          labels[0].closest('[font-size]')!.setAttribute('font-size', String(size))
          if (
            !document.fonts.check('800 150px Baloo') ||
            labels[0].getComputedTextLength() > 1330 ||
            labels[0].getBBox().y + labels[0].getBBox().height > 922
          )
            throw Error('Rever ajuste da fonte')
        }
        return { xml: new XMLSerializer().serializeToString(root), count: labels.length }
      })
      if (result.count !== (main ? 0 : 1)) throw Error(file)
      writeFileSync(`${vetores}/${name}.svg`, result.xml)
      await page.screenshot({ path: `${dir}/${file}`, ...(main ? { quality: 97 } : {}) })
      console.log(file, title)
      gallery.push(
        `<figure><a href="${file}"><img src="${file}" alt="${title}"></a><figcaption>${main ? `Curso · ${nome}` : `Aula ${a} · Parte ${b}`} · <a href="svg/${name}.svg" download>SVG</a></figcaption></figure>`,
      )
    }
  } finally {
    await browser.close()
  }
  writeFileSync(
    `${dir}/index.html`,
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${nome} · Capas</title><style>body{margin:0 auto;padding:4vw;max-width:1240px;background:#f3f9ff;color:#0a2a7a;font:600 17px system-ui}h1{line-height:1.1;margin:10px 0 28px}main{display:grid;grid-template-columns:1fr 1fr;gap:2.2rem 2vw}figure{margin:0}img{width:100%;border-radius:18px;display:block}figcaption{margin-top:10px}a:focus-visible img,a:hover img{outline:4px solid #1b5cf3}figure:first-child{grid-column:1/-1;max-width:860px;justify-self:center}@media(max-width:640px){main{grid-template-columns:1fr}}</style>
<header>${faixa} · ${disciplina}<h1>${nome}</h1></header><main>${gallery.join('\n')}</main></html>`,
  )
}
