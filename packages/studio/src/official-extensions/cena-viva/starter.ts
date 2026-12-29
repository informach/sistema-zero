import type { ProjectAsset } from '../../core/project'
import { type SZIRV2, SZIRV2Schema } from '../../ir'
import { CENA_EXTENSION_ID } from './catalog'
import { buildCenaScene } from './codec'
import type { CenaStageData, CenaStageKind } from './stage'
import { CENA_DEFAULT_SCENE, CENA_STARTER_ACTOR, CENA_STARTER_CELL } from './stageGrid'
import { cenaZappyAsset } from './zappy'

/**
 * O começo de uma criação nova na Cena Viva (C7b-a): a escolha do palco é da nova criação da
 * plataforma ("No palco" ou "Na mesa 3D"), e o palco mora nos dados do projeto (`palco` do
 * serializador `szCenaViva`), não nos blocos. O Zappy já está em cena e escolhido: os
 * "Quando" da paleta nascem com ele, como na prancha (a criança troca na fileira do palco).
 */
export function cenaVivaStarterIR(palco: CenaStageKind): SZIRV2 {
  const data: CenaStageData = {
    palco,
    inicio: CENA_DEFAULT_SCENE,
    casas: [{ quem: CENA_STARTER_ACTOR, ...CENA_STARTER_CELL }],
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

/**
 * Os materiais que a criação nova traz junto com a IR: o Zappy do palco escolhido (`zappy.ts`).
 * A IR cita o nome; sem o material, o palco não teria o que desenhar.
 */
export function cenaVivaStarterAssets(palco: CenaStageKind): ProjectAsset[] {
  return [cenaZappyAsset(palco)]
}
