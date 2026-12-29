/**
 * Arte PROVISÓRIA da capa da apostila do curso para pais "Tecnologia para aprender a vida toda"
 * (04/12/2026). O curso ainda não tem ilustração própria: a capa mostra, em vetor, o "mapa digital
 * da família" da Aula 1, com quatro gerações (avó, pai, adolescente e menina) ligadas por
 * caminhos, estrelas (o que cada um quer aprender) e corações (o que cada um pode ensinar).
 *
 * Quando a ilustração do curso existir, ela substitui o JPEG de saída e a apostila é gerada de novo.
 * Os personagens ficam na metade de cima da arte, porque a faixa da capa cobre a altura de 590 a
 * 660 px da folha (receita em `../caderno-visual/README.md`).
 *
 * Gera também `arte-capas-das-aulas.jpg` (1672×941), a mesma composição menor e no alto, usada por
 * `gerar-capas.ts` nas capas das partes.
 *
 * Uso: bun docs/aulas-interativas-tecnico/recursos/tecnologia-para-aprender-a-vida-toda/gerar-arte-capa.ts
 */
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const saida = resolve(
  import.meta.dir,
  '../caderno-visual/arte/capa-tecnologia-para-aprender-a-vida-toda.jpg',
)
/** Versão larga (1672×941) para as capas das partes, com o grupo na faixa de cima. */
const saidaLarga = resolve(import.meta.dir, 'arte-capas-das-aulas.jpg')

const LARGURA = 1600
const ALTURA = 1400

/** Um rosto simples: fundo colorido, cabeça, cabelo e um sorriso. */
function pessoa(o: {
  x: number
  y: number
  r: number
  fundo: string
  pele: string
  cabelo: string
  tipo: 'avo' | 'pai' | 'adolescente' | 'menina'
}): string {
  const { x, y, r, fundo, pele, cabelo, tipo } = o
  const cabeca = r * 0.52
  const cy = y - r * 0.08
  const olhos = `<circle cx="${x - cabeca * 0.35}" cy="${cy}" r="${r * 0.045}" fill="#2a2a33"/><circle cx="${x + cabeca * 0.35}" cy="${cy}" r="${r * 0.045}" fill="#2a2a33"/>`
  const boca = `<path d="M ${x - cabeca * 0.3} ${cy + cabeca * 0.35} Q ${x} ${cy + cabeca * 0.62} ${x + cabeca * 0.3} ${cy + cabeca * 0.35}" stroke="#2a2a33" stroke-width="${r * 0.04}" fill="none" stroke-linecap="round"/>`
  const bochechas = `<circle cx="${x - cabeca * 0.55}" cy="${cy + cabeca * 0.28}" r="${r * 0.07}" fill="#f29b8f" opacity=".55"/><circle cx="${x + cabeca * 0.55}" cy="${cy + cabeca * 0.28}" r="${r * 0.07}" fill="#f29b8f" opacity=".55"/>`
  const ombros = `<path d="M ${x - r * 0.72} ${y + r * 0.95} Q ${x - r * 0.7} ${y + r * 0.42} ${x} ${y + r * 0.42} Q ${x + r * 0.7} ${y + r * 0.42} ${x + r * 0.72} ${y + r * 0.95} Z" fill="#ffffff" opacity=".9"/>`
  let atras = ''
  let frente = ''
  if (tipo === 'avo') {
    atras = `<circle cx="${x}" cy="${cy - cabeca * 1.05}" r="${cabeca * 0.42}" fill="${cabelo}"/><ellipse cx="${x}" cy="${cy - cabeca * 0.25}" rx="${cabeca * 1.08}" ry="${cabeca * 0.95}" fill="${cabelo}"/>`
    frente = `<circle cx="${x - cabeca * 0.35}" cy="${cy}" r="${cabeca * 0.24}" fill="none" stroke="#5b4636" stroke-width="${r * 0.03}"/><circle cx="${x + cabeca * 0.35}" cy="${cy}" r="${cabeca * 0.24}" fill="none" stroke="#5b4636" stroke-width="${r * 0.03}"/><line x1="${x - cabeca * 0.11}" y1="${cy}" x2="${x + cabeca * 0.11}" y2="${cy}" stroke="#5b4636" stroke-width="${r * 0.03}"/>`
  } else if (tipo === 'pai') {
    atras = `<ellipse cx="${x}" cy="${cy - cabeca * 0.55}" rx="${cabeca * 1.0}" ry="${cabeca * 0.62}" fill="${cabelo}"/>`
    frente = `<path d="M ${x - cabeca * 0.78} ${cy + cabeca * 0.1} Q ${x - cabeca * 0.7} ${cy + cabeca * 1.08} ${x} ${cy + cabeca * 1.1} Q ${x + cabeca * 0.7} ${cy + cabeca * 1.08} ${x + cabeca * 0.78} ${cy + cabeca * 0.1} Q ${x} ${cy + cabeca * 0.82} ${x - cabeca * 0.78} ${cy + cabeca * 0.1} Z" fill="${cabelo}"/>`
  } else if (tipo === 'adolescente') {
    atras = `<path d="M ${x - cabeca * 1.05} ${cy - cabeca * 0.1} Q ${x - cabeca * 1.0} ${cy - cabeca * 1.35} ${x + cabeca * 0.2} ${cy - cabeca * 1.2} Q ${x + cabeca * 1.15} ${cy - cabeca * 1.0} ${x + cabeca * 1.0} ${cy - cabeca * 0.05} Z" fill="${cabelo}"/>`
    frente = `<path d="M ${x - cabeca * 1.12} ${cy + cabeca * 0.1} Q ${x - cabeca * 1.15} ${cy - cabeca * 1.45} ${x} ${cy - cabeca * 1.42} Q ${x + cabeca * 1.15} ${cy - cabeca * 1.45} ${x + cabeca * 1.12} ${cy + cabeca * 0.1}" stroke="#2f3b52" stroke-width="${r * 0.07}" fill="none"/><rect x="${x - cabeca * 1.3}" y="${cy - cabeca * 0.15}" width="${cabeca * 0.32}" height="${cabeca * 0.55}" rx="${cabeca * 0.12}" fill="#2f3b52"/><rect x="${x + cabeca * 0.98}" y="${cy - cabeca * 0.15}" width="${cabeca * 0.32}" height="${cabeca * 0.55}" rx="${cabeca * 0.12}" fill="#2f3b52"/>`
  } else {
    atras = `<circle cx="${x - cabeca * 1.15}" cy="${cy - cabeca * 0.15}" r="${cabeca * 0.34}" fill="${cabelo}"/><circle cx="${x + cabeca * 1.15}" cy="${cy - cabeca * 0.15}" r="${cabeca * 0.34}" fill="${cabelo}"/><ellipse cx="${x}" cy="${cy - cabeca * 0.48}" rx="${cabeca * 1.02}" ry="${cabeca * 0.7}" fill="${cabelo}"/>`
    frente = `<circle cx="${x - cabeca * 1.15}" cy="${cy - cabeca * 0.15}" r="${cabeca * 0.12}" fill="#ffd45e"/><circle cx="${x + cabeca * 1.15}" cy="${cy - cabeca * 0.15}" r="${cabeca * 0.12}" fill="#ffd45e"/>`
  }
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${fundo}"/><clipPath id="c${x}${y}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#c${x}${y})">${ombros}${atras}<ellipse cx="${x}" cy="${cy}" rx="${cabeca * 0.9}" ry="${cabeca}" fill="${pele}"/>${olhos}${bochechas}${boca}${frente}</g><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ffffff" stroke-width="10"/></g>`
}

const estrela = (x: number, y: number, s: number, cor = '#ffd45e') => {
  const pontos = Array.from({ length: 10 }, (_, i) => {
    const raio = i % 2 === 0 ? s : s * 0.45
    const ang = (Math.PI / 5) * i - Math.PI / 2
    return `${x + raio * Math.cos(ang)},${y + raio * Math.sin(ang)}`
  }).join(' ')
  return `<polygon points="${pontos}" fill="${cor}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>`
}
const coracao = (x: number, y: number, s: number, cor = '#ff7a8a') =>
  `<path d="M ${x} ${y + s * 0.9} C ${x - s * 1.5} ${y - s * 0.1} ${x - s * 0.9} ${y - s * 1.2} ${x} ${y - s * 0.45} C ${x + s * 0.9} ${y - s * 1.2} ${x + s * 1.5} ${y - s * 0.1} ${x} ${y + s * 0.9} Z" fill="${cor}" stroke="#ffffff" stroke-width="4"/>`
const balao = (x: number, y: number, cor: string, desenho: string) =>
  `<g><rect x="${x - 46}" y="${y - 40}" width="92" height="80" rx="22" fill="#ffffff"/><path d="M ${x - 12} ${y + 38} L ${x - 26} ${y + 62} L ${x + 8} ${y + 38} Z" fill="#ffffff"/><g stroke="${cor}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round">${desenho}</g></g>`

// Quatro gerações em volta do centro: avó, pai, adolescente e menina.
const P = {
  avo: { x: 430, y: 330 },
  pai: { x: 1170, y: 330 },
  adolescente: { x: 1220, y: 830 },
  menina: { x: 380, y: 830 },
}
const centro = { x: 800, y: 580 }
const ligacoes = [
  [P.avo, P.pai],
  [P.pai, P.adolescente],
  [P.adolescente, P.menina],
  [P.menina, P.avo],
  [P.avo, P.adolescente],
  [P.pai, P.menina],
]
  .map(
    ([a, b]) =>
      `<path d="M ${a.x} ${a.y} Q ${centro.x} ${centro.y} ${b.x} ${b.y}" stroke="#ffffff" stroke-width="9" stroke-dasharray="4 26" stroke-linecap="round" fill="none" opacity=".85"/>`,
  )
  .join('')

/** Fundo de céu verde-azulado, do tamanho da imagem de saída. */
const fundo = (largura: number, altura: number, cx: number, cy: number, raio: number) => `<defs>
  <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd1c7"/><stop offset=".55" stop-color="#3aa6a0"/><stop offset="1" stop-color="#0f5e66"/></linearGradient>
  <radialGradient id="luz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${largura}" height="${altura}" fill="url(#ceu)"/>
<circle cx="${cx}" cy="${cy}" r="${raio}" fill="url(#luz)"/>
<circle cx="${largura * 0.075}" cy="${altura * 0.1}" r="${altura * 0.05}" fill="#ffffff" opacity=".12"/><circle cx="${largura * 0.94}" cy="${altura * 0.75}" r="${altura * 0.08}" fill="#ffffff" opacity=".1"/><circle cx="${largura * 0.925}" cy="${altura * 0.115}" r="${altura * 0.03}" fill="#ffffff" opacity=".15"/>`

const grupo = `${ligacoes}
<g><circle cx="${centro.x}" cy="${centro.y}" r="120" fill="#ffffff"/>
  <path d="M ${centro.x - 62} ${centro.y + 8} L ${centro.x} ${centro.y - 46} L ${centro.x + 62} ${centro.y + 8}" stroke="#0f5e66" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="${centro.x - 46}" y="${centro.y + 2}" width="92" height="62" rx="8" fill="none" stroke="#0f5e66" stroke-width="14"/>
  <rect x="${centro.x - 12}" y="${centro.y + 28}" width="24" height="36" rx="4" fill="#ff7a59"/>
</g>
${pessoa({ ...P.avo, r: 150, fundo: '#8b6fd6', pele: '#f3c9a8', cabelo: '#e9e6ef', tipo: 'avo' })}
${pessoa({ ...P.pai, r: 150, fundo: '#ff7a59', pele: '#c98e62', cabelo: '#3b2a20', tipo: 'pai' })}
${pessoa({ ...P.adolescente, r: 140, fundo: '#3bb273', pele: '#8d5a3b', cabelo: '#1f1a17', tipo: 'adolescente' })}
${pessoa({ ...P.menina, r: 130, fundo: '#ffb43a', pele: '#f1c4a0', cabelo: '#7a4a2a', tipo: 'menina' })}
${estrela(560, 170, 34)}${coracao(300, 175, 30)}
${estrela(1040, 165, 30)}${coracao(1310, 190, 32)}
${estrela(1370, 690, 32)}${coracao(1080, 980, 30)}
${estrela(230, 700, 30)}${coracao(520, 990, 28)}
${balao(640, 360, '#8b6fd6', '<rect x="622" y="338" width="36" height="46" rx="6"/><line x1="636" y1="376" x2="644" y2="376"/>')}
${balao(990, 380, '#ff7a59', '<circle cx="984" cy="374" r="16"/><line x1="996" y1="386" x2="1010" y2="400"/>')}
${balao(1000, 760, '#3bb273', '<rect x="974" y="752" width="52" height="34" rx="6"/><path d="M 988 752 L 988 742 Q 1000 728 1012 742 L 1012 752"/>')}
${balao(600, 780, '#ffb43a', '<path d="M 580 800 L 612 762 L 622 772 L 590 810 Z"/><line x1="578" y1="806" x2="586" y2="806"/>')}`

const svgAlto = `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}">${fundo(LARGURA, ALTURA, centro.x, centro.y, 560)}${grupo}</svg>`
// Na versão larga o grupo encolhe e sobe: fica entre 30 e 550 px, acima da faixa das capas.
const escala = 0.58
const svgLargo = `<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941" viewBox="0 0 1672 941">${fundo(1672, 941, 836, 290, 420)}<g transform="translate(${836 - centro.x * escala} ${290 - centro.y * escala}) scale(${escala})">${grupo}</g></svg>`

const browser = await chromium.launch()
try {
  for (const [svg, largura, altura, arquivo] of [
    [svgAlto, LARGURA, ALTURA, saida],
    [svgLargo, 1672, 941, saidaLarga],
  ] as const) {
    const page = await browser.newPage({ viewport: { width: largura, height: altura } })
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:#0f5e66">${svg}</body></html>`,
    )
    await page.screenshot({ path: arquivo, type: 'jpeg', quality: 90 })
    await page.close()
    console.log(arquivo)
  }
} finally {
  await browser.close()
}
