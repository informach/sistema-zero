import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/**
 * Virada, lote V0 (07/12/2026): o inventário só leitura que o operador roda antes de qualquer freeze.
 * Conta o que a virada vai converter (V1), o que já existe no canônico e nos livros do histórico e
 * do corte, e o que bloqueia. Só contagens: nenhum nome, e-mail ou conteúdo. A lista por sujeito
 * (ids e estado) sai à parte, só para arquivo.
 *
 * Fica no Members, e não no Core ao lado do contrato do corte: só o Members produz e lê este
 * relatório (o repositório, o CLI e, nos lotes V3, V4 e V7, o serviço administrativo do corte). O
 * contrato do Core é o que atravessa serviços (comandos e recibos do corte); o inventário nunca é
 * entrada de comando. Se uma tela do Admin passar a mostrá-lo, ele muda de pacote sem mudar a forma.
 */
export const CREATION_CUT_INVENTORY_VERSION = 'creation-cut-inventory-v1' as const

/** As seis tabelas V1 do histórico (gatilhos 0219 e 0285), mais as duas V1 achadas fora delas. */
export const CREATION_CUT_V1_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
  'creation_subject_bindings',
  'gallery_copy_attempts',
] as const
export type CreationCutV1Table = (typeof CREATION_CUT_V1_TABLES)[number]

/** As tabelas canônicas das criações (dono por sujeito), inclusive as intenções. */
export const CREATION_CUT_CANONICAL_TABLES = [
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
  'learning_molda_objects',
  'learning_sonora_objects',
  'learning_lesson_creation_objects',
  'numbered_creation_intents',
  'lesson_creation_intents',
] as const
export type CreationCutCanonicalTable = (typeof CREATION_CUT_CANONICAL_TABLES)[number]

/** Motivos de conflito tirados só do banco; a classificação final ainda usa os fatos do Auth. */
export const CREATION_CUT_CONFLICTS = [
  'multiple_origins',
  'adult_origin_mismatch',
  'anchor_origin_mismatch',
  'canonical_profile_mismatch',
  'journey_account_mismatch',
] as const
export type CreationCutConflict = (typeof CREATION_CUT_CONFLICTS)[number]

export const CREATION_CUT_BLOCKERS = {
  source_not_legacy: 'Fonte das criações fora do legado (o freeze parte do legado)',
  open_cut: 'Corte aberto (terminar ou abortar antes de começar outro)',
  in_flight_reservations: 'Reservas V1 em voo (esperar terminar ou vencer)',
  conflicting_namespace: 'Sujeitos com namespace em conflito (revisão antes da conversão)',
  unanchored_history: 'Sujeitos sem âncora e com histórico (o qualify recusa sem revisão)',
  canonical_family_rows: 'Linhas canônicas de família ou adulto já gravadas (deviam ser zero)',
} as const
export type CreationCutBlocker = keyof typeof CREATION_CUT_BLOCKERS

export const CREATION_CUT_NOTICES = {
  fenced_subjects: 'Sujeitos cercados (perfil excluído ou conta encerrada): a importação pula',
  erased_subjects: 'Sujeitos com apagamento registrado: a importação pula',
  same_uuid_profiles: 'Perfis com o mesmo UUID de uma conta adulta com criações V1',
  profiles_without_canonical_row: 'Perfis sem linha canônica (a importação exige os fatos do Auth)',
  // Virada, lote V7a (portão b da V7b): sem a origem creations, em conflito, com o mesmo UUID ou
  // já nativo no canônico. Na staging, resolver ou aceitar; em produção, sempre resolver antes.
  active_skipped_with_history:
    'Sujeitos ativos com histórico V1 que a importação pula (o V1 some depois da ativação)',
  // Depois da virada (09/12/2026): o histórico (XP, Jornada, avatar, controles, uso) sem âncora e
  // sem V1. O primeiro acesso recusa; o qualify os ancora em qualquer modo. A ativação conta cada
  // um como pulado ativo: em produção, ancorar antes; nunca aceitar.
  unanchored_history_without_v1:
    'Sujeitos com histórico e sem âncora (sem V1): ancorar antes da ativação (qualify)',
} as const
export type CreationCutNotice = keyof typeof CREATION_CUT_NOTICES

const RETAINED_REASONS = [
  'insufficient_provenance',
  'conflicting_namespace',
  'orphan',
  'missing_current_identity',
  'unrecognized',
] as const
const UNRESOLVED_REASONS = [
  'unclassified',
  'retained_review',
  'generation_unclassified',
  'binding_unproven',
  'origin_unproven',
] as const
const CUT_STATES = ['capturing', 'captured', 'manifest_sealed', 'aborted', 'activated'] as const
const CUT_OPERATIONS = [
  'begin',
  'capture',
  'reconcile',
  'seal_manifest',
  'abort',
  'import_admission',
  'import_commit',
  'activate',
] as const

const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)
const counts = <const K extends readonly [string, ...string[]]>(keys: K) =>
  z.strictObject(
    Object.fromEntries(keys.map((key) => [key, count])) as Record<K[number], typeof count>,
  )
const audienceSplit = counts(['kids', 'adult'])
const subjectSplit = counts(['learnerProfile', 'adultAccount'])
const canonicalSplit = counts(['adultAccount', 'familyProfile', 'institutionalProfile'])
/**
 * Medidas de uma tabela num público ou numa classe de sujeito. `null` quando a tabela não tem a
 * coluna da medida (as definições ficam ao lado do SQL, em `creation-cut-inventory.ts` da
 * persistência). `storedBytes` é a soma de `bytes` das criações vivas confirmadas (a régua da cota);
 * nada é listado no R2.
 */
const measured = z.strictObject({
  rows: count,
  tombstones: count.nullable(),
  inFlight: count.nullable(),
  reservedAhead: count.nullable(),
  storedBytes: count.nullable(),
})
export type CreationCutMeasured = z.infer<typeof measured>

export const CreationCutInventorySchema = z.strictObject({
  version: z.literal(CREATION_CUT_INVENTORY_VERSION),
  database: z.string().min(1).max(63),
  takenAt: z.iso.datetime({ precision: 6 }),
  source: z.strictObject({
    mode: z.enum(['legacy', 'frozen', 'canonical']).nullable(),
    version: count.nullable(),
    operationId: IdentityUuidSchema.nullable(),
    operations: count,
  }),
  v1: z.strictObject({
    tables: z.array(
      z.strictObject({ table: z.enum(CREATION_CUT_V1_TABLES), kids: measured, adult: measured }),
    ),
    historyKeys: audienceSplit,
  }),
  subjects: z.strictObject({
    owners: subjectSplit,
    anchored: subjectSplit,
    creationsDomainOrigin: subjectSplit,
    unanchoredWithHistory: subjectSplit,
    unanchoredWithoutHistory: subjectSplit,
    fenced: subjectSplit,
    erased: subjectSplit,
    withInFlightReservations: subjectSplit,
    conflictingNamespace: subjectSplit,
    conflicts: z.strictObject({
      multiple_origins: subjectSplit,
      adult_origin_mismatch: subjectSplit,
      anchor_origin_mismatch: subjectSplit,
      canonical_profile_mismatch: subjectSplit,
      journey_account_mismatch: subjectSplit,
    }),
    profiles: z.strictObject({
      schoolOrigin: count,
      legacyFileWriteOrigin: count,
      withCanonicalRow: count,
      withoutCanonicalRow: count,
      sameUuidAsAdultOwner: count,
    }),
    /** O Members não guarda o arquivamento do perfil (fica no Auth). Decisão de 06/12: converter. */
    archivedProfiles: z.strictObject({ known: z.literal(false), decision: z.literal('convert') }),
  }),
  registry: z.strictObject({
    generations: canonicalSplit,
    creationsDomainOrigins: canonicalSplit,
    canonicalProfiles: counts(['family', 'institutional', 'deleted']),
    profileOrigins: counts(['institutional', 'legacyFileWrite']),
    erasureFences: count,
    subjectErasures: counts(['open', 'completed']),
  }),
  canonical: z.array(
    z.strictObject({
      table: z.enum(CREATION_CUT_CANONICAL_TABLES),
      adultAccount: measured,
      familyProfile: measured,
      institutionalProfile: measured,
    }),
  ),
  history: z.strictObject({
    plans: count,
    items: audienceSplit,
    decisions: z.strictObject({
      assigned: subjectSplit,
      retainedReview: counts(RETAINED_REASONS),
    }),
    heads: counts(['assigned', 'retainedReview']),
    bindings: counts(['nativeReservation', 'reviewedHistory']),
  }),
  cut: z.strictObject({
    cuts: counts(CUT_STATES),
    open: count,
    operations: counts(CUT_OPERATIONS),
    items: z.strictObject({
      revisions: count,
      current: count,
      anchored: count,
      needsResolution: counts(UNRESOLVED_REASONS),
    }),
    importObjects: counts(['planned', 'measured']),
  }),
  blockers: z.array(
    z.strictObject({
      code: z.enum(Object.keys(CREATION_CUT_BLOCKERS) as [CreationCutBlocker]),
      label: z.string(),
      count,
    }),
  ),
  notices: z.array(
    z.strictObject({
      code: z.enum(Object.keys(CREATION_CUT_NOTICES) as [CreationCutNotice]),
      label: z.string(),
      count,
    }),
  ),
  blocked: z.boolean(),
})
export type CreationCutInventory = z.infer<typeof CreationCutInventorySchema>

/** Uma linha da lista por sujeito: ids e estado, nunca o dono da conta nem conteúdo. */
export const CreationCutInventorySubjectSchema = z.strictObject({
  kind: z.enum(['learner_profile', 'adult_account']),
  subjectId: IdentityUuidSchema,
  v1Rows: count,
  historyKeys: count,
  inFlight: count,
  state: z.enum(['anchored', 'unanchored_with_history', 'unanchored_clean']),
  creationsDomainOrigin: z.boolean(),
  profileOrigin: z.enum(['legacy_file_write', 'institutional']).nullable(),
  canonicalProfile: z.enum(['family', 'institutional', 'absent']).nullable(),
  fenced: z.boolean(),
  erased: z.boolean(),
  sameUuidAsAdultOwner: z.boolean(),
  conflicts: z.array(z.enum(CREATION_CUT_CONFLICTS)),
})
export type CreationCutInventorySubject = z.infer<typeof CreationCutInventorySubjectSchema>
