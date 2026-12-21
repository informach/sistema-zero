import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from './named-versions'

/**
 * A versão que o Molda DECLARA à conta (`creations.format_version`), na criação livre e no
 * rascunho da aula (18/12/2026).
 *
 * A conta nunca rebaixa a versão de um item e recusa quem declara menos do que ele já tem
 * (`CREATION_CLIENT_OUTDATED`). O `sceneToJson` do Molda escreve a versão do JSON pelo CONTEÚDO:
 * 2 sem nada das faixas, 3 com versões nomeadas (Construtor), 4 com o trabalho do Inventor, 5 com
 * o do Arquiteto. Declarar só a do JSON prenderia no "atualize a página" a criança que apagou a
 * última versão guardada (ou o trabalho do Inventor/Arquiteto): o JSON volta a 2 e o item na conta
 * continua em 3/4/5. Por isso a declarada é a do JSON, nunca abaixo do PASSO publicado (a mesma
 * regra do Pinta em `pinta-format.ts`: a declarada é função do passo, não do conteúdo).
 *
 * A fronteira não muda: os conferidores aceitam a declarada ACIMA da do JSON, nunca o JSON acima da
 * declarada, e nunca acima do que o Molda lê (`MOLDA_MAX_READ_VERSION`). Um cliente que só lê 4
 * nunca recebe nem sobrescreve um item em 5.
 */

/** A geração base da cena do Molda: o `sceneToJson` sem nada das faixas escreve 2. */
export const MOLDA_SCENE_FORMAT_VERSION = 2

/**
 * O piso da declarada: a geração que o gravador de agora PODE escrever, pelos interruptores do
 * rollout (o mesmo critério do `sceneToJson`). 6 com `VISIONARIO_FORMATO.grava`, 5 com o do
 * Arquiteto, 4 com o do
 * Inventor, 3 com o do Construtor, senão 2. Função do passo publicado, nunca do conteúdo.
 */
export function moldaWriteFormatFloor(): number {
  if (VISIONARIO_FORMATO.grava) return 6
  if (ARQUITETO_FORMATO.grava) return 5
  if (INVENTOR_FORMATO.grava) return 4
  if (CONSTRUTOR_FORMATO.grava) return 3
  return MOLDA_SCENE_FORMAT_VERSION
}

/**
 * A versão que a subida de uma cena do Molda declara: a do JSON (`formatVersion` que o
 * `sceneToJson` escreveu), nunca abaixo de `moldaWriteFormatFloor()`. JSON torto, abaixo de 2 ou
 * acima de `maxReadVersion` (o que quem chama lê) declara o piso: quem chama decide antes se um
 * documento acima do que lê pode subir (o rascunho da aula o recusa no leitor; o espelho da
 * criação livre declara a do JSON, para nunca ficar abaixo dela).
 */
export function moldaDeclaredFormatVersion(
  documentVersion: unknown,
  maxReadVersion: number,
): number {
  const floor = moldaWriteFormatFloor()
  return typeof documentVersion === 'number' &&
    Number.isSafeInteger(documentVersion) &&
    documentVersion >= MOLDA_SCENE_FORMAT_VERSION &&
    documentVersion <= maxReadVersion
    ? Math.max(documentVersion, floor)
    : floor
}
