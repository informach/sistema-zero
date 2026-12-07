import { buildProjectRunContextRuntime } from '#extensions'
import { compactOfficialRuntimeSource } from '../runtimeSource'
import { cenaEngineSource } from './runtimeEngine'

/**
 * Motor da Cena Viva injetado na prévia: o contexto da partida (o mesmo dos outros motores) e a
 * linguagem (`runtimeEngine.ts`). O palco que desenha entra por `SZCenaViva.usarPalco`.
 */
// biome-ignore lint/style/useTemplate: o motor é concatenado de propósito (sem crase no texto injetado).
export const cenaVivaRuntimeSource = buildProjectRunContextRuntime() + '\n' + cenaEngineSource

export const cenaVivaRuntime =
  buildProjectRunContextRuntime() +
  '\n' +
  compactOfficialRuntimeSource(cenaEngineSource, { trimIndent: true, stripBlockComments: true })
