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

export interface SchoolWallSourceReader {
  /** A fonte de agora de cada jogo, na ordem do pedido (`null`: nada publicável confirmado). */
  read(keys: readonly SchoolWallSourceKey[]): Promise<Array<SchoolWallSourceRecord | null>>
}
