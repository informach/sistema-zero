/**
 * O formato 5 do documento da cena (Arquiteto, proposta "Pinta e Molda para o Arquiteto",
 * 17/12/2026): o 4 com o trabalho do Arquiteto num campo só no topo, `arquiteto` (critérios,
 * decisões, pendências, referências, cores com nome, relações e previsões; tipos, tetos e saneador
 * do núcleo em `@sistemazero/core/creations/arquiteto-work`).
 *
 * - O documento em memória carrega o `formatVersion` que o conteúdo pede (`withSceneFormat`): 5 se,
 *   e só se, há o campo. O leitor estrito (`readSceneDocument`) só aceita o campo no 5.
 * - O gravador (`sceneToJson`) só escreve 5 com `ARQUITETO_FORMATO.grava` (passo B); no passo A tira
 *   o campo (`withoutArquitetoFormat`) e o arquivo sai como antes, byte a byte.
 * - As versões nunca guardam o trabalho do Arquiteto (o retrato é só a cena), a impressão do
 *   conteúdo o ignora e o GLB não muda.
 *
 * Funções PURAS: recebem o documento e devolvem outro (o mesmo quando nada muda).
 */
import {
  ARQUITETO_WORK_KEY,
  type ArquitetoWork,
  sanitizeArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import type { MoldaSceneDocument } from './document'
import { sceneFormatVersionFor, withSceneFormat } from './inventorFormat'
import { withoutVisionarioFormat } from './visionarioFormat'

/** O documento tem trabalho do Arquiteto? */
export function sceneHasArquitetoFormat(doc: MoldaSceneDocument): boolean {
  return doc[ARQUITETO_WORK_KEY] !== undefined
}

/** Sem o trabalho do Arquiteto (o passo A do gravador). O mesmo documento quando não há. */
export function withoutArquitetoFormat(doc: MoldaSceneDocument): MoldaSceneDocument {
  if (!sceneHasArquitetoFormat(doc)) return doc
  const { arquiteto: _arquiteto, ...rest } = doc
  return withSceneFormat(rest as MoldaSceneDocument)
}

/**
 * O `formatVersion` do documento sem o trabalho do Arquiteto e sem o do Visionário (o que o GLB
 * carimba, como antes: nenhum dos dois muda o modelo).
 */
export function sceneFormatVersionWithoutArquiteto(doc: MoldaSceneDocument): 2 | 3 | 4 {
  return sceneFormatVersionFor(withoutArquitetoFormat(withoutVisionarioFormat(doc))) as 2 | 3 | 4
}

/**
 * Troca as partes do trabalho do Arquiteto que vierem no `patch` (as outras ficam). Passa tudo pelo
 * saneador do núcleo: o que não serve sai, e trabalho vazio tira o campo (o documento volta a
 * 4/3/2). Nada mudou = o mesmo documento (nenhum passo de desfazer).
 */
export function patchSceneArquitetoWork(
  doc: MoldaSceneDocument,
  patch: Partial<ArquitetoWork>,
): MoldaSceneDocument {
  const clean = sanitizeArquitetoWork({ ...(doc.arquiteto ?? {}), ...patch })
  if (JSON.stringify(clean) === JSON.stringify(doc.arquiteto)) return doc
  const { arquiteto: _old, ...rest } = doc
  return withSceneFormat(
    (clean === undefined ? rest : { ...rest, arquiteto: clean }) as MoldaSceneDocument,
  )
}
