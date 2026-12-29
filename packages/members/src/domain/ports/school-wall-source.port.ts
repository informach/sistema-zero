import type { SchoolWallSourceKey } from '@sistemazero/core/institutions'

/**
 * C4 (Sistema Zero Escola, S03): o que o Members guarda do jogo de um aluno para o mural da escola.
 * É o objeto canônico confirmado do rascunho da aula (C1/C3b) no bloco do Estúdio, só quando o
 * bloco é um Estúdio publicável (vitrine ligada pelo admin) de uma aula publicada.
 */
export interface SchoolWallSourceRecord {
  revision: number
  contentFingerprint: string
  formatVersion: number
  kind: string
  /** Bytes comprimidos da revisão (o manifesto e as partes juntos). */
  bytes: number
  storageRef: string
  parts: Array<{ hash: string; bytes: number; rev: number }>
  /** A geração do perfil (o instante com os microssegundos), que entra no endereço. */
  generationCreatedAt: string
  /** O título da vitrine do bloco (do admin) ou o da aula: a criança não escreve. */
  title: string
}

/**
 * Revisão do D2: o bloco do mural existe, mas o projeto inicial dele usa uma extensão ainda em
 * construção (hoje, o Multiplayer escondido). Não é fonte do mural; quem precisa explicar o motivo
 * (o ambiente do Python) diz isso, em vez de "o jogo mudou".
 */
export interface SchoolWallSourceRefused {
  refused: 'unreleased_extension'
}

/** O que a leitura devolve para cada jogo: a fonte, a recusa com motivo ou nada. */
export type SchoolWallSourceRead = SchoolWallSourceRecord | SchoolWallSourceRefused | null

export function isSchoolWallSourceRecord(
  value: SchoolWallSourceRead | undefined,
): value is SchoolWallSourceRecord {
  return value !== null && value !== undefined && !('refused' in value)
}

export interface SchoolWallSourceReader {
  /**
   * A fonte de agora de cada jogo, na ordem do pedido (`null`: nada publicável confirmado; a recusa
   * com motivo: o bloco com a extensão em construção).
   */
  read(keys: readonly SchoolWallSourceKey[]): Promise<SchoolWallSourceRead[]>
}
