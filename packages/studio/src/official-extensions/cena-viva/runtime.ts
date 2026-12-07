import { buildProjectRunContextRuntime } from '#extensions'
import { gameTwoDRuntime } from '../game-2d/runtime'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { CENA_READY_ART, svgDataUrl } from './art'
import { CENA_ICONS } from './icons'
import { cenaEngineSource } from './runtimeEngine'
import { cenaStage2DSource } from './runtimeStage2D'

/**
 * Motor da Cena Viva injetado na prévia. Um projeto tem UMA extensão principal, então o motor
 * COMPÕE o do Jogo 2D (as imagens do projeto e do Pinta, o laço de quadros e o som) em vez de
 * pedir as duas: o texto é o Jogo 2D inteiro (já com o contexto da partida), a linguagem
 * (`runtimeEngine.ts`) e o palco 2D (`runtimeStage2D.ts`), que se apresenta à linguagem.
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

/** O palco 2D com as artes prontas e as caras (os textos entram por função, nunca por `$`). */
function stage2D(): string {
  return cenaStage2DSource
    .replace('/*__SZ_CENA_READY_ART__*/ {}', () => JSON.stringify(readyArt))
    .replace('/*__SZ_CENA_READY_ART_2__*/ {}', () => JSON.stringify(readyArt2))
    .replace('/*__SZ_CENA_FACES__*/ {}', () => JSON.stringify(faces))
}

/** A linguagem e o palco 2D, sem o Jogo 2D (os testes do motor rodam só isto). */
// biome-ignore lint/style/useTemplate: o motor é concatenado de propósito (sem crase no texto injetado).
export const cenaVivaRuntimeSource = buildProjectRunContextRuntime() + '\n' + cenaEngineSource

// biome-ignore lint/style/useTemplate: idem.
const cenaLayer = cenaEngineSource + '\n' + stage2D()

export const cenaVivaRuntime =
  gameTwoDRuntime +
  '\n' +
  compactOfficialRuntimeSource(cenaLayer, { trimIndent: true, stripBlockComments: true })
