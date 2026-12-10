import { buildProjectRunContextRuntime } from '#extensions'
import { gameTwoDRuntime } from '../game-2d/runtime'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { withThreeModelsRuntime } from '../three3dModelsRuntime'
import { CENA_READY_ART, svgDataUrl } from './art'
import { CENA_ICONS } from './icons'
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
const readyArt = Object.fromEntries(CENA_READY_ART.map((art) => [art.value, svgDataUrl(art.svg)]))
const readyArt2 = Object.fromEntries(
  CENA_READY_ART.flatMap((art) => (art.svg2 ? [[art.value, svgDataUrl(art.svg2)]] : [])),
)
const faces = {
  feliz: CENA_ICONS.feliz,
  triste: CENA_ICONS.triste,
  bravo: CENA_ICONS.bravo,
  surpreso: CENA_ICONS.surpreso,
}

/** O palco com a vista, as artes prontas e as caras (os textos entram por função, nunca por `$`). */
function stageWith(view: string): string {
  return cenaStageShellSource
    .replace(CENA_VIEW_MARKER, () => view)
    .replace('/*__SZ_CENA_READY_ART__*/ {}', () => JSON.stringify(readyArt))
    .replace('/*__SZ_CENA_READY_ART_2__*/ {}', () => JSON.stringify(readyArt2))
    .replace('/*__SZ_CENA_FACES__*/ {}', () => JSON.stringify(faces))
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

/** O palco 2D (a variante padrão). */
// biome-ignore lint/style/useTemplate: idem.
export const cenaVivaRuntime = gameTwoDRuntime + '\n' + layer(stageWith(cenaView2DSource))

/** O palco 3D: módulo com o three do importmap e as peças do Molda. */
export const cenaViva3DRuntime =
  "import * as THREE from 'three';\n" +
  gameTwoDRuntime +
  '\n' +
  layer(withThreeModelsRuntime(stageWith(cenaView3DSource)))

export function cenaVivaRuntimeForVariant(variant: string): string {
  return variant === CENA_VIVA_3D_VARIANT ? cenaViva3DRuntime : cenaVivaRuntime
}
