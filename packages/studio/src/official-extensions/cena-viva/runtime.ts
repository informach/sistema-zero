import { buildProjectRunContextRuntime } from '#extensions'
import { buildGameTwoDRuntime, composeGameTwoDEngineSource } from '../game-2d/runtime'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { withThreeModelsRuntime } from '../three3dModelsRuntime'
import { CENA_READY_ART, svgDataUrl } from './art'
import { CENA_ICONS } from './icons'
import { cenaAudio } from './runtimeAudio'
import { cenaEngineSource } from './runtimeEngine'
import { CENA_VIEW_MARKER, cenaStageShellSource } from './runtimeStage'
import { cenaView2DSource } from './runtimeView2D'
import { cenaView3DSource } from './runtimeView3D'
import { CENA_VIVA_3D_VARIANT } from './variant'

/**
 * Motor da Cena Viva injetado na prévia. Um projeto tem UMA extensão principal, então o motor
 * COMPÕE o do Jogo 2D (as imagens do projeto e do Pinta, o laço de quadros e o som) em vez de
 * pedir as duas: o texto é o Jogo 2D inteiro (já com o contexto da partida), a linguagem
 * (`runtimeEngine.ts`) e o palco (`runtimeStage.ts`) com a vista dele, que se apresenta à
 * linguagem. Duas variantes: o palco 2D (script clássico) e o palco 3D (script de módulo, com o
 * `import` do three e o carregador de modelos compartilhado dos runtimes 3D).
 */
/**
 * O endereço de imagem da arte pronta DENTRO do motor, mais curto que o `svgDataUrl` (16/12/2026,
 * "olhos para o lado"): aspas simples no lugar das duplas (o JSON as escreveria como `\"`) e só
 * `%`, `#`, `<`, `>` e o espaço em código. A imagem é a mesma; o motor leva ~3.700 caracteres a
 * menos. Arte com aspas simples (nenhuma hoje) volta ao `svgDataUrl`.
 */
export function cenaRuntimeArtUrl(svg: string): string {
  if (svg.includes("'")) return svgDataUrl(svg)
  return `data:image/svg+xml;charset=utf-8,${svg.replace(/"/g, "'").replace(/[%#<> ]/g, encodeURIComponent)}`
}
const readyArt = Object.fromEntries(
  CENA_READY_ART.map((art) => [art.value, cenaRuntimeArtUrl(art.svg)]),
)
const readyArt2 = Object.fromEntries(
  CENA_READY_ART.flatMap((art) => (art.svg2 ? [[art.value, cenaRuntimeArtUrl(art.svg2)]] : [])),
)
const faces = {
  feliz: CENA_ICONS.feliz,
  triste: CENA_ICONS.triste,
  bravo: CENA_ICONS.bravo,
  surpreso: CENA_ICONS.surpreso,
}

/**
 * F6: as figuras do balão de quem age (o mesmo desenho do bloco), sem repetir o cabeçalho do SVG
 * de cada uma: o palco remonta o endereço com `h` + o miolo. Chave: o método, ou a escolha do passo
 * e do som.
 */
const ICON_PREFIX = 'data:image/svg+xml;charset=utf-8,'
function iconParts(url: string): [string, string] {
  const svg = decodeURIComponent(url.slice(ICON_PREFIX.length))
  const open = svg.indexOf('>') + 1
  return [svg.slice(0, open), svg.slice(open, -'</svg>'.length)]
}
const ACT_ICONS: Record<string, string> = {
  direita: CENA_ICONS.direita,
  esquerda: CENA_ICONS.esquerda,
  cima: CENA_ICONS.cima,
  subir: CENA_ICONS.cima,
  descer: CENA_ICONS.baixo,
  baixo: CENA_ICONS.baixo,
  pular: CENA_ICONS.pular,
  irAte: CENA_ICONS.alvo,
  voltar: CENA_ICONS.casa,
  falar: CENA_ICONS.fala,
  palma: CENA_ICONS.palma,
  sino: CENA_ICONS.sino,
  bicho: CENA_ICONS.bicho,
  nota: CENA_ICONS.nota,
  estrela: CENA_ICONS.estrela,
}
const acts = {
  h: iconParts(CENA_ICONS.direita)[0],
  b: Object.fromEntries(Object.entries(ACT_ICONS).map(([key, url]) => [key, iconParts(url)[1]])),
}

/** O palco com a vista, as artes prontas e as caras (os textos entram por função, nunca por `$`). */
function stageWith(view: string): string {
  return cenaStageShellSource
    .replace(CENA_VIEW_MARKER, () => view)
    .replace('/*__SZ_CENA_READY_ART__*/ {}', () => JSON.stringify(readyArt))
    .replace('/*__SZ_CENA_READY_ART_2__*/ {}', () => JSON.stringify(readyArt2))
    .replace('/*__SZ_CENA_FACES__*/ {}', () => JSON.stringify(faces))
    .replace('/*__SZ_CENA_ACTS__*/ {}', () => JSON.stringify(acts))
}

/** A linguagem sem palco nem Jogo 2D (os testes do motor rodam só isto). */
// biome-ignore lint/style/useTemplate: o motor é concatenado de propósito (sem crase no texto injetado).
export const cenaVivaRuntimeSource = buildProjectRunContextRuntime() + '\n' + cenaEngineSource

function layer(stage: string): string {
  // biome-ignore lint/style/useTemplate: idem.
  return compactOfficialRuntimeSource(cenaEngineSource + '\n' + stage, {
    trimIndent: true,
    stripBlockComments: true,
  })
}

const cenaBase = buildGameTwoDRuntime(composeGameTwoDEngineSource('', cenaAudio))

/** O palco 2D (a variante padrão). */
// biome-ignore lint/style/useTemplate: idem.
export const cenaVivaRuntime = cenaBase + '\n' + layer(stageWith(cenaView2DSource))

/** O palco 3D: módulo com o three do importmap e as peças do Molda. */
export const cenaViva3DRuntime =
  "import * as THREE from 'three';\n" +
  cenaBase +
  '\n' +
  layer(withThreeModelsRuntime(stageWith(cenaView3DSource)))

export function cenaVivaRuntimeForVariant(variant: string): string {
  return variant === CENA_VIVA_3D_VARIANT ? cenaViva3DRuntime : cenaVivaRuntime
}
