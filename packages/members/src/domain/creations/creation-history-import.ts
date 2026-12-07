import type { CreationCutObjectReceipt } from '@sistemazero/core/creations/creation-source-cut'

/**
 * Virada, lote V4: o motor de importação do histórico V1 das criações para o armazenamento
 * canônico, no escuro. Nada vivo chama este módulo; nada é ativado; o V1 nunca muda.
 */
export const CREATION_HISTORY_IMPORT_CONVERTER = 'creation-history-import-v1'

export type CreationHistoryImportCodec = CreationCutObjectReceipt['codec']
export type CreationHistoryImportRowDisposition = 'imported' | 'adopted'
export const CREATION_HISTORY_IMPORT_TABLES = [
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
] as const
export type CreationHistoryImportTable = (typeof CREATION_HISTORY_IMPORT_TABLES)[number]

export interface CreationSourceUnfreezeRecord {
  version: 'creation-source-unfreeze-v1'
  command: { id: string; action: 'unfreeze'; freezeOperationId: string }
  actorId: string
  actorSessionId: string
  abortedCuts: string[]
  createdAt: string
}
