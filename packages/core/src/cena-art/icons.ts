/**
 * As figuras dos blocos da Cena Viva: traço branco sobre a cor do bloco, como no protótipo
 * fotografado no editor real (canvas de 06/12/2026). Cada figura é um SVG 48 × 48; o bloco a mostra
 * como imagem (campo de imagem e menu com imagem do Blockly).
 *
 * Módulo puro: o catálogo do servidor importa sem o editor. Desde 15/12/2026 mora no core
 * (`@sistemazero/core/cena-art/icons`): o quadro da Faísca no Pensa mostra a ação com a mesma
 * figura do bloco que ela vira no Estúdio. A extensão reexporta de `cena-viva/icons.ts`.
 */

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/** Figura de traço (branco, 4 px, pontas redondas). */
const stroke = (body: string) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`,
  )

/** Figura cheia (cores próprias). */
const filled = (body: string) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${body}</svg>`,
  )

const STAR_PATH = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z'
const BULB_PATH = 'M17 30a11 11 0 1 1 14 0v5H17z'
const EYE_PATH = 'M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24z'
/** As duas setas em volta (Repetir), num quadro de 24 ampliado para 48. */
const CICLO =
  '<g transform="translate(2 2) scale(1.84)" stroke-width="2.2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10"/><path d="M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/></g>'
/** Um pé com os dedos (as pegadas são dois). */
const FOOT =
  '<path d="M10 29c0-5 2.4-8.5 6-8.5s5.4 3.6 5.4 8.5-2 11-5.6 11S10 34 10 29z"/><circle cx="10.8" cy="16" r="2.3"/><circle cx="15" cy="13.6" r="2.6"/><circle cx="19.6" cy="14.6" r="2.3"/>'
const MIC =
  '<rect x="18" y="6" width="12" height="22" rx="6"/><path d="M12 22a12 12 0 0 0 24 0M24 34v8"/>'

export const CENA_ICONS = {
  // Quando
  bandeira: stroke(
    '<path d="M12 42V6"/><path d="M12 8h22l-5 7 5 7H12" fill="#2fbf71" stroke="#ffffff"/>',
  ),
  toque: stroke(
    '<path d="M20 26V10a3 3 0 0 1 6 0v12"/><path d="M26 18a3 3 0 0 1 6 0v6"/><path d="M32 22a3 3 0 0 1 6 0v8c0 7-5 12-12 12h-2c-5 0-8-3-10-7l-4-8a3 3 0 0 1 5-3l3 4"/>',
  ),
  encostar: stroke(
    '<circle cx="16" cy="24" r="10"/><path d="M30 14h12v20H30z"/><path d="M24 6l2 5M24 42l2-5" stroke-width="3"/>',
  ),
  estrela: stroke(`<path d="${STAR_PATH}" fill="#ffd34d" stroke="#ffffff"/>`),
  luzAcesa: stroke(
    `<path d="${BULB_PATH}" fill="#ffd34d" stroke="#ffffff"/><path d="M19 41h10"/><path d="M8 18H4M44 18h-4M24 4V1" stroke-width="3"/>`,
  ),
  luzApagada: stroke(`<path d="${BULB_PATH}"/><path d="M19 41h10"/>`),
  cena: stroke(
    '<rect x="6" y="10" width="36" height="28" rx="3"/><path d="M6 18h36"/><path d="M12 10l4 8M22 10l4 8M32 10l4 8"/>',
  ),
  // Mover
  direita: stroke('<path d="M8 24h28"/><path d="M28 14l10 10-10 10"/>'),
  esquerda: stroke('<path d="M40 24H12"/><path d="M20 14L10 24l10 10"/>'),
  cima: stroke('<path d="M24 40V12"/><path d="M14 20l10-10 10 10"/>'),
  baixo: stroke('<path d="M24 8v28"/><path d="M14 28l10 10 10-10"/>'),
  pular: stroke('<path d="M24 34V8"/><path d="M14 18l10-10 10 10"/><path d="M8 42h32"/>'),
  alvo: stroke(
    '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2" fill="#ffffff"/>',
  ),
  casa: stroke('<path d="M8 22L24 8l16 14"/><path d="M12 20v20h24V20"/><path d="M21 40V29h6v11"/>'),
  // As pegadas do Andar (a figura do bloco; a direção fica na escolha).
  pegadas: filled(`<g fill="#ffffff">${FOOT}<g transform="translate(16 -7)">${FOOT}</g></g>`),
  // Jeito
  feliz: stroke(
    '<circle cx="24" cy="24" r="17"/><path d="M17 20h.5M31 20h.5" stroke-width="5"/><path d="M15 28c3 5 15 5 18 0"/>',
  ),
  triste: stroke(
    '<circle cx="24" cy="24" r="17"/><path d="M17 20h.5M31 20h.5" stroke-width="5"/><path d="M16 33c3-5 13-5 16 0"/>',
  ),
  bravo: stroke(
    '<circle cx="24" cy="24" r="17"/><path d="M15 16l6 3M33 16l-6 3"/><path d="M17 22h.5M31 22h.5" stroke-width="5"/><path d="M17 32h14"/>',
  ),
  surpreso: stroke(
    '<circle cx="24" cy="24" r="17"/><path d="M17 19h.5M31 19h.5" stroke-width="5"/><circle cx="24" cy="31" r="4"/>',
  ),
  aparecer: stroke(`<path d="${EYE_PATH}"/><circle cx="24" cy="24" r="5"/>`),
  sumir: stroke(`<path d="${EYE_PATH}"/><path d="M8 40L40 8"/>`),
  crescer: stroke(
    '<rect x="8" y="8" width="32" height="32" rx="3"/><path d="M18 30l12-12M22 18h8v8"/>',
  ),
  diminuir: stroke(
    '<rect x="8" y="8" width="32" height="32" rx="3"/><path d="M30 18L18 30M26 30h-8v-8"/>',
  ),
  desenho1: stroke(
    '<rect x="6" y="8" width="36" height="32" rx="3"/><circle cx="24" cy="22" r="6"/><path d="M18 36l6-8 6 8"/>',
  ),
  // Trocar pose: duas molduras de foto, a da frente na cor da gaveta Jeito (cobre a de trás).
  poses: stroke(
    '<rect x="15" y="5" width="28" height="22" rx="4"/><rect x="5" y="15" width="30" height="27" rx="4" fill="#7b4fd6"/><circle cx="14" cy="24" r="3"/><path d="M8 38l8-7 6 5 5-4 8 7"/>',
  ),
  // Virar: duas setas trocando de lado (o personagem passa a olhar para o outro lado).
  virar: stroke(
    '<path d="M8 16h28"/><path d="M30 10l6 6-6 6"/><path d="M40 32H12"/><path d="M18 26l-6 6 6 6"/>',
  ),
  desenho2: stroke(
    '<rect x="6" y="8" width="36" height="32" rx="3"/><circle cx="24" cy="22" r="6"/><path d="M16 30l4 6M32 30l-4 6M24 28v8"/>',
  ),
  // Som
  fala: stroke(
    '<path d="M8 10h32v20H22l-9 8v-8H8z"/><path d="M15 18h18M15 23h11" stroke-width="3"/>',
  ),
  alto: stroke(
    '<path d="M6 18v12h8l10 8V10L14 18z"/><path d="M30 18a8 8 0 0 1 0 12M35 13a15 15 0 0 1 0 22"/>',
  ),
  palma: stroke(
    '<path d="M14 30l10-16a3 3 0 0 1 5 3l-4 8 8-12a3 3 0 0 1 5 3l-8 13c-3 5-9 7-14 5z"/><path d="M8 14l4 3M12 8l2 5M20 6v5" stroke-width="3"/>',
  ),
  sino: stroke('<path d="M14 34V22a10 10 0 0 1 20 0v12l4 4H10z"/><path d="M21 42a3 3 0 0 0 6 0"/>'),
  bicho: stroke(
    '<circle cx="24" cy="28" r="12"/><circle cx="14" cy="14" r="5"/><circle cx="34" cy="14" r="5"/><path d="M20 27h.5M28 27h.5" stroke-width="4"/><path d="M21 33q3 2 6 0"/>',
  ),
  nota: stroke(
    '<path d="M18 36V10l20-4v26"/><circle cx="13" cy="36" r="5"/><circle cx="33" cy="32" r="5"/>',
  ),
  // Repetir
  // As duas setas em volta (canvas "Cena Viva: blocos e palco redesenhados", 15/12/2026).
  repetir: stroke(CICLO),
  sempre: stroke('<path d="M24 24c-4-6-12-6-12 0s8 6 12 0 12-6 12 0-8 6-12 0z"/>'),
  // O relógio do Esperar e o cronômetro da escolha (o tempo: Pouco, Mais, Bastante).
  esperar: stroke(
    '<circle cx="24" cy="24" r="19"/><path d="M24 15v9l7 5"/><path d="M24 7.5v3M24 37.5v3M7.5 24h3M37.5 24h3" stroke-width="3"/>',
  ),
  cronometro: stroke(
    '<circle cx="24" cy="27" r="16"/><path d="M24 4v8"/><path d="M24 27l-6-7" stroke-width="3.5"/>',
  ),
  // O Se: o losango com a pergunta.
  se: stroke(
    '<path d="M24 4l20 20-20 20L4 24z"/><path d="M19 19.5a5 5 0 1 1 7 4.6c-1.4.7-2 1.6-2 3v1"/><circle cx="24" cy="33" r="1.4" fill="#ffffff"/>',
  ),
  // Repetir até: as duas setas com a bandeirinha de chegada no meio.
  repetirAte: stroke(
    `<g transform="translate(6 6) scale(.75)">${CICLO}</g><path d="M20 31V17h9l-3 3.5 3 3.5h-9" stroke-width="3" fill="#2fbf71"/>`,
  ),
  // Cena
  iniciarEstrelas: stroke(
    `<path d="M8 42V6h20l-4 6 4 6H8"/><g transform="translate(20 21) scale(.5)"><path d="${STAR_PATH}" fill="#ffd34d"/></g>`,
  ),
  acrescentarEstrelas: stroke(
    `<g transform="translate(0 6) scale(.7)"><path d="${STAR_PATH}" fill="#ffd34d"/></g><path d="M37 24v16M29 32h16"/>`,
  ),
  retirarEstrelas: stroke(
    `<g transform="translate(0 6) scale(.7)"><path d="${STAR_PATH}" fill="#ffd34d"/></g><path d="M29 32h16"/>`,
  ),
  reiniciarEstrelas: stroke(
    `<path d="M10 16a17 17 0 1 1-1 18M8 6v12h12"/><g transform="translate(14 15) scale(.45)"><path d="${STAR_PATH}" fill="#ffd34d"/></g>`,
  ),
  enviarSinal: stroke(
    '<rect x="5" y="18" width="18" height="23" rx="3"/><path d="M14 31l24-24M27 7h11v11M25 33h8v8"/>',
  ),
  receberSinal: stroke(
    '<rect x="5" y="18" width="18" height="23" rx="3"/><path d="M38 7L14 31M14 20v11h11M25 33h8v8"/>',
  ),
  fim: stroke(
    '<path d="M14 8h20v8a10 10 0 0 1-20 0z"/><path d="M14 11H8a6 6 0 0 0 6 7M34 11h6a6 6 0 0 1-6 7"/><path d="M24 26v8M16 40h16"/>',
  ),
} as const

export type CenaIcon = keyof typeof CENA_ICONS

/** Quantidade em bolinhas (o guia pede marcas concretas antes de numerais). */
function dots(count: number): string {
  // Cinco bolinhas (o Andar vai até 5, a largura do palco) ficam um pouco menores para caber.
  const radius = count > 4 ? 4 : 5
  const gap = count > 4 ? 2 : 4
  const width = count * 2 * radius + (count - 1) * gap
  const start = (48 - width) / 2 + radius
  let body = ''
  for (let i = 0; i < count; i++)
    body += `<circle cx="${start + i * (2 * radius + gap)}" cy="24" r="${radius}" fill="#ffffff"/>`
  return filled(body)
}

export const CENA_DOTS: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  1: dots(1),
  2: dots(2),
  3: dots(3),
  4: dots(4),
  5: dots(5),
}

/** O mesmo placar concreto de três estrelas: preenchidas e vazias, inclusive no zero. */
function starCount(count: number): string {
  return filled(
    [0, 1, 2]
      .map(
        (index) =>
          `<g transform="translate(${index * 16} 16) scale(.32)"><path d="${STAR_PATH}" fill="${index < count ? '#ffd34d' : 'none'}" stroke="#ffffff" stroke-width="4"/></g>`,
      )
      .join(''),
  )
}

export const CENA_STAR_COUNTS: Readonly<Record<0 | 1 | 2 | 3, string>> = {
  0: starCount(0),
  1: starCount(1),
  2: starCount(2),
  3: starCount(3),
}

/** Sinais fechados: cada escolha tem forma própria, além da cor. */
export const CENA_SIGNAL_ICONS = {
  sol: stroke(
    '<circle cx="24" cy="24" r="10" fill="#ffd34d"/><path d="M24 3v5M24 40v5M3 24h5M40 24h5M9 9l4 4M35 35l4 4M9 39l4-4M35 13l4-4"/>',
  ),
  lua: stroke('<path d="M31 5a19 19 0 1 0 12 27A18 18 0 0 1 31 5z" fill="#c4b0ff"/>'),
  coracao: stroke('<path d="M24 41L7 24a11 11 0 0 1 17-14 11 11 0 0 1 17 14z" fill="#ff8cb8"/>'),
} as const

/** Sino de cor: cada nota tem a sua (a cor ajuda, mas a altura do som é o que muda). */
const bell = (colour: string) =>
  filled(
    `<path d="M14 34V22a10 10 0 0 1 20 0v12l4 4H10z" fill="${colour}" stroke="#ffffff" stroke-width="3"/><circle cx="24" cy="42" r="3" fill="#ffffff"/>`,
  )

export const CENA_BELLS = {
  do: bell('#ff5a5a'),
  mi: bell('#ffd34d'),
  sol: bell('#4fc3f7'),
} as const

/** Microfone com o número da gravação (a gravação 1, a 2…). */
export function recordingIcon(number: number): string {
  return stroke(
    `${MIC}<text x="38" y="44" font-size="12" fill="#ffffff" stroke="none" font-family="sans-serif" font-weight="700">${number}</text>`,
  )
}

/** Microfone com o "+": gravar uma fala nova (só aparece com a autorização dos responsáveis). */
export const RECORD_NEW_ICON = stroke(`${MIC}<path d="M38 34v10M33 39h10" stroke-width="3"/>`)

/** Uma peça do Molda no menu "quem faz" (o modelo 3D não tem figura pronta). */
export const MOLDA_PIECE_ICON = filled(
  '<path d="M24 6l16 9v18l-16 9-16-9V15z" fill="#9b7bff"/><path d="M24 6l16 9-16 9-16-9z" fill="#c4b0ff"/><path d="M24 24v18l16-9V15z" fill="#6a4fd0"/>',
)
