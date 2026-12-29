import type { LiveHomeCandidate } from '@sistemazero/core/live'

/** A criação do Estúdio no índice da conta, com o endereço do que está guardado. */
export interface LiveHomeCreation {
  itemId: string
  name: string
  kind: string
  revision: number
  /** O arquivo principal da revisão corrente (já com o prefixo do armazenamento). */
  storageRef: string
  /** O endereço de cada parte, pelo hash do texto. */
  partKeys: ReadonlyMap<string, string>
  /** Armazenamento selado (cenário regional): a cópia ainda não o transfere. */
  sealed: boolean
}

/**
 * O índice das criações do Estúdio da CRIANÇA, lido depois de a sala conferir que quem pede é
 * responsável por ela. Nunca serve ao educador.
 */
export interface LiveHomeCreationIndex {
  candidates(learnerId: string, limit: number): Promise<LiveHomeCandidate[]>
  current(learnerId: string, itemId: string): Promise<LiveHomeCreation | null>
}

/** O armazenamento: lê o que a criança guardou e grava/lê a cópia privada da oficina. */
export interface LiveHomeProjectStorage {
  /** Texto do objeto compactado (gzip) da criação, ou `null` quando não existe. */
  readCreationText(key: string, maxBytes: number): Promise<string | null>
  writeCopy(key: string, text: string): Promise<void>
  readCopy(key: string, maxBytes: number): Promise<string | null>
}
