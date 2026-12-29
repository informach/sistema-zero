import type { CreationHistoryKey } from '@sistemazero/core/creations/creation-history-key'
import type {
  CreationCutImportAdmission,
  CreationCutItemSnapshot,
} from '@sistemazero/core/creations/creation-source-cut'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import type {
  CreationHistoryImportBlock,
  CreationHistoryImportSkip,
  CreationHistoryObjectMeasurement,
  CreationSourceUnfreeze,
} from '../creations/creation-history-import'
import type { CreationCutOperationRecord } from '../creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from './creation-history-repository.port'

/** Uma fotografia do banco: os donos V1 e por que cada um fica de fora (ou nenhum motivo). */
export interface CreationImportSelection {
  database: string
  databaseFingerprint: string
  takenAt: string
  sourceMode: 'legacy' | 'frozen' | 'canonical' | null
  freezeOperationId: string | null
  openCut: { id: string; revision: number; state: string } | null
  subjects: { subject: LearningSubject; skip: CreationImportSkipReason | null }[]
}
export type CreationImportSkipReason = CreationHistoryImportSkip

export interface CreationCutItemView {
  key: CreationHistoryKey
  keyHash: string
  itemHash: string
  planId: string
  snapshot: CreationCutItemSnapshot
  /** As contas de origem das linhas V1 da chave, da captura (o resumo do plano). */
  origins: string[]
  originCount: number
  /**
   * Virada, lote V7a: a decisão da cabeça é de outro hash do V1 (a chave mudou depois de uma volta
   * ao legado). A classificação decide de novo e o vínculo revisado ganha uma renovação.
   */
  staleDecision: boolean
}

export interface CreationPrecopyPlanResult {
  rows: number
  objects: number
  planned: number
  alreadyPlanned: number
  measured: number
  blocked: CreationHistoryImportBlock[]
}

export interface CreationPrecopyEntry {
  sourceKeyHash: string
  targetKeyHash: string
  planHash: string
  sourceKey: string
  targetKey: string
  tool: string
  role: 'main' | 'part'
  codec: string
}

/** O estado de uma chave do manifesto para a importação, recalculado sob a autoridade atual. */
export type CreationKeyImportState =
  | { state: 'skipped'; reason: CreationHistoryImportSkip }
  | { state: 'blocked'; reason: CreationHistoryImportBlock }
  | { state: 'committed'; admissionId: string; commitId: string }
  | {
      state: 'admitted'
      admissionId: string
      admissionHash: string
      objectReceiptsRoot: string
      targetRecordHash: string
      retirementPlanHash: string
      objects: number
    }
  | {
      state: 'ready'
      admission: Omit<CreationCutImportAdmission, 'purpose' | 'action' | 'id' | 'expectedRevision'>
      targetRecordHash: string
      objects: number
    }

export interface CreationImportStatus {
  cut: { id: string; state: string; revision: number; itemCount: number; unresolvedCount: number }
  items: { anchored: number; needsResolution: Record<string, number> }
  admissions: number
  commits: number
  objects: { measured: number; planned: number }
  importedRows: Record<string, number>
  adoptedRows: number
  inFlightDropped: number
  precopies: { planned: number; measured: number }
}

export interface CreationNativeWriteProof {
  /** Linhas canônicas de família ou adulto gravadas por um gravador nativo. */
  familyAdultNativeRows: number
  /** Linhas importadas que não batem mais com o livro (alguém escreveu nelas). */
  importedRowsChanged: number
  importedRows: number
  /** Linhas do livro (de corte não abortado) cuja linha canônica sumiu (um trabalhador apagou). */
  importedRowsMissing: number
  /** Linhas do livro que sumiram por um apagamento legítimo (sujeito apagado ou cercado). */
  erasedDuringFreeze: number
  zeroNativeWrites: boolean
}

/** O que a volta ao legado apagaria agora, só lendo (a prévia do CLI). */
export interface CreationSourceUnfreezePreview {
  freezeOperationId: string
  openCuts: number
  abortedCuts: number
  /** As linhas importadas pelos cortes abortados deste freeze, por tabela. */
  purge: Record<string, number>
  /** As que mudaram depois da importação, por tabela (a volta sem força recusa). */
  changed: Record<string, number>
  /** Cada linha mudada: a tabela e o sha256 do sujeito e da chave da linha, nunca o conteúdo. */
  changedRows: { table: string; keySha256: string }[]
  /** O hash do conjunto mudado (chave e hash de cada linha), para a volta forçada. */
  changedHash: string | null
}

/** Virada, lote V4 (escuro): a importação do histórico V1. Nada vivo chama esta porta. */
export interface CreationHistoryImportRepository {
  select(): Promise<CreationImportSelection>
  listCutItems(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
    after: string | null,
    limit: number,
  ): Promise<CreationCutItemView[]>
  /** Recalcula, só lendo, o retrato de cada item; `changed` quando um reconcile o mudaria. */
  recomputeCutItems(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
    items: readonly CreationCutItemView[],
  ): Promise<{ keyHash: string; changed: boolean }[]>
  planPrecopy(
    authority: CreationHistoryAuthorityInput,
    input: { operationId: string; subject: LearningSubject; apply: boolean },
  ): Promise<CreationPrecopyPlanResult>
  claimPrecopies(input: { after: string | null; limit: number }): Promise<CreationPrecopyEntry[]>
  measurePrecopy(input: {
    sourceKeyHash: string
    targetKeyHash: string
    planHash: string
    measurement: CreationHistoryObjectMeasurement
  }): Promise<{ state: 'measured' | 'replayed' }>
  keyState(
    authority: CreationHistoryAuthorityInput,
    input: { cutId: string; keyHash: string },
  ): Promise<CreationKeyImportState>
  admit(
    authority: CreationHistoryAuthorityInput,
    command: CreationCutImportAdmission,
  ): Promise<{ state: 'recorded' | 'replayed'; operation: CreationCutOperationRecord }>
  commit(
    authority: CreationHistoryAuthorityInput,
    command: Extract<CreationCutOperationRecord['command'], { action: 'import_commit' }>,
  ): Promise<{ state: 'recorded' | 'replayed'; operation: CreationCutOperationRecord }>
  status(authority: CreationHistoryAuthorityInput, cutId: string): Promise<CreationImportStatus>
  unfreeze(
    authority: CreationHistoryAuthorityInput,
    command: CreationSourceUnfreeze,
  ): Promise<{
    state: 'recorded' | 'replayed'
    abortedCuts: number
    purged: Record<string, number>
    forced: boolean
  }>
  unfreezePreview(
    authority: CreationHistoryAuthorityInput,
    freezeOperationId: string,
  ): Promise<CreationSourceUnfreezePreview>
  nativeWriteProof(authority: CreationHistoryAuthorityInput): Promise<CreationNativeWriteProof>
}
