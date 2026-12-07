import { type SZIRV2, SZIRV2Schema } from '../../ir'
import { CENA_EXTENSION_ID } from './catalog'
import { buildCenaScene } from './codec'
import { CENA_DEFAULT_SCENE, type CenaStageData, type CenaStageKind } from './stage'

/**
 * O começo de uma criação nova na Cena Viva (C7b-a): a escolha do palco é da nova criação da
 * plataforma ("No palco" ou "Na mesa 3D"), e o palco mora nos dados do projeto (`palco` do
 * serializador `szCenaViva`), não nos blocos. O gato pronto já está em cena e escolhido: os
 * "Quando" da paleta nascem com ele, como na prancha (a criança troca na fileira do palco).
 */
export const CENA_STARTER_ACTOR = 'pronta:gato'

export function cenaVivaStarterIR(palco: CenaStageKind): SZIRV2 {
  const data: CenaStageData = {
    palco,
    inicio: CENA_DEFAULT_SCENE,
    casas: [{ quem: CENA_STARTER_ACTOR, coluna: 1, linha: 2 }],
    escolhido: CENA_STARTER_ACTOR,
  }
  return SZIRV2Schema.parse({
    version: 2,
    html: [],
    css: [],
    behavior: { start: [buildCenaScene([], data)], events: [], loops: [] },
    extensions: [{ extensionId: CENA_EXTENSION_ID }],
  })
}
