/**
 * O formato 6 do documento da cena (Visionário, proposta "Pinta e Molda para o Visionário",
 * 18/12/2026): o 5 com o trabalho do Visionário num campo só no topo, `visionario` (Proposta,
 * marcos, testes com pessoas, licenças, limites, fase, a escala em metros por bloco e as cotas;
 * tipos, tetos e saneador do núcleo em `@sistemazero/core/creations/visionario-work`). O
 * Visionário continua usando o `arquiteto` por baixo, ao lado.
 *
 * - O documento em memória carrega o `formatVersion` que o conteúdo pede (`withSceneFormat`): 6 se,
 *   e só se, há o campo. O leitor estrito (`readSceneDocument`) só aceita o campo no 6.
 * - O gravador (`sceneToJson`) só escreve 6 com `VISIONARIO_FORMATO.grava` (passo B); no passo A
 *   tira o campo (`withoutVisionarioFormat`) e o arquivo sai como antes, byte a byte.
 * - As versões nunca guardam o trabalho do Visionário (o retrato é só a cena), a impressão do
 *   conteúdo o ignora e o GLB não muda.
 *
 * Funções PURAS: recebem o documento e devolvem outro (o mesmo quando nada muda).
 */
import {
  sanitizeVisionarioWork,
  VISIONARIO_WORK_KEY,
  type VisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import type { MoldaSceneDocument } from './document'
import { withSceneFormat } from './inventorFormat'

/** O documento tem trabalho do Visionário? */
export function sceneHasVisionarioFormat(doc: MoldaSceneDocument): boolean {
  return doc[VISIONARIO_WORK_KEY] !== undefined
}

/** Sem o trabalho do Visionário (o passo A do gravador). O mesmo documento quando não há. */
export function withoutVisionarioFormat(doc: MoldaSceneDocument): MoldaSceneDocument {
  if (!sceneHasVisionarioFormat(doc)) return doc
  const { visionario: _visionario, ...rest } = doc
  return withSceneFormat(rest as MoldaSceneDocument)
}

/**
 * Troca as partes do trabalho do Visionário que vierem na `parte` (as outras ficam). Passa tudo
 * pelo saneador do núcleo: o que não serve sai, e trabalho vazio tira o campo (o documento volta a
 * 5/4/3/2). Nada mudou = o MESMO documento (nenhum passo de desfazer).
 */
export function patchSceneVisionarioWork(
  doc: MoldaSceneDocument,
  parte: Partial<VisionarioWork>,
): MoldaSceneDocument {
  const clean = sanitizeVisionarioWork({ ...(doc.visionario ?? {}), ...parte })
  if (JSON.stringify(clean) === JSON.stringify(doc.visionario)) return doc
  const { visionario: _old, ...rest } = doc
  return withSceneFormat(
    (clean === undefined ? rest : { ...rest, visionario: clean }) as MoldaSceneDocument,
  )
}
