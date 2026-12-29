import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/**
 * Virada, peça 1: apagar as criações de UM sujeito nos dois armazenamentos (o antigo, V1, e o
 * canônico), dentro da transação de quem chama. Mudou o que sai, muda a versão. A v2 (lote V2)
 * apaga as linhas V1 em qualquer modo da fonte; a v1 as deixava pendentes fora do `legacy`.
 */
export const CREATION_SUBJECT_ERASURE_POLICY = 'members-creation-subject-erasure-v2'

/**
 * Virada, lote V2: quem grava uma intenção em `legacy_creation_erasure_intents` para apagar linhas
 * V1 fora do `legacy`. Só a purga da conta: o apagamento de um sujeito (o par da exclusão da
 * criança, a remoção adulta e a própria purga, um sujeito por vez) usa a linha de
 * `creation_subject_erasures` da mesma transação como intenção, sem estado repetido.
 */
export const LEGACY_CREATION_ERASURE_SCOPES = ['account_purge'] as const
export type LegacyCreationErasureScope = (typeof LEGACY_CREATION_ERASURE_SCOPES)[number]

/**
 * O sujeito. Só o tipo e o id decidem as linhas e os endereços; o criador entra na ordem das
 * travas (`members-account` → `learner-profile` → `creation-quota`) e é conferido com a âncora.
 */
export const CreationErasureSubjectSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('learner_profile'),
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema.nullable(),
  }),
  z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
])
export type CreationErasureSubject = z.input<typeof CreationErasureSubjectSchema>
export type ParsedCreationErasureSubject = z.output<typeof CreationErasureSubjectSchema>

/** As linhas canônicas (`learning_*` e as intenções), apagadas em qualquer modo da fonte. */
export const CANONICAL_CREATION_ERASURE_TABLES = [
  'learning_lesson_creation_objects',
  'lesson_creation_intents',
  'numbered_creation_intents',
  'learning_molda_objects',
  'learning_sonora_objects',
  'learning_pinta_causal_objects',
  'learning_pinta_causal_units',
  'learning_studio_sealed_objects',
  'learning_creations',
  'learning_studio_sealed_heads',
  'learning_creation_inventory_floors',
] as const

/**
 * As linhas do armazenamento antigo que o gatilho 0219 guarda, mais os vínculos que dão sujeito a
 * elas. Saem em qualquer modo da fonte (lote V2): fora do `legacy`, sob a intenção desta transação.
 */
export const LEGACY_CREATION_ERASURE_TABLES = [
  'pinta_causal_objects',
  'pinta_causal_units',
  'studio_sealed_objects',
  'creations',
  'studio_sealed_heads',
  'creation_inventory_floors',
  'creation_subject_bindings',
] as const

/** Fora da fonte das criações: apagadas em qualquer modo. */
export const OPERATIONAL_CREATION_ERASURE_TABLES = [
  'gallery_copy_attempts',
  'studio_builder_jobs',
] as const

/**
 * Ficam até vencer (`purgeExpired` do construtor do Estúdio): a cerca curta que impede um pedido
 * de construção em voo de ressuscitar os trabalhos de um projeto removido. Só ids e prazo.
 */
export const KEPT_CREATION_ERASURE_TABLES = [
  'studio_builder_project_deletions',
  'adult_studio_builder_project_deletions',
] as const

export type CreationErasureTable =
  | (typeof CANONICAL_CREATION_ERASURE_TABLES)[number]
  | (typeof LEGACY_CREATION_ERASURE_TABLES)[number]
  | (typeof OPERATIONAL_CREATION_ERASURE_TABLES)[number]
export type KeptCreationErasureTable = (typeof KEPT_CREATION_ERASURE_TABLES)[number]

export type CreationSourceMode = 'legacy' | 'frozen' | 'canonical'

/** O que ficou para depois, com o motivo tipado. */
export type CreationSubjectErasurePending =
  | {
      /**
       * Só nos recibos da v1 (antes do lote V2): a fonte pausada ou virada deixava as linhas V1
       * contadas e pendentes. A v2 apaga em qualquer modo e nunca devolve esta pendência.
       */
      part: 'legacy_rows'
      reason: 'creation_source_paused'
      sourceMode: Exclude<CreationSourceMode, 'legacy'>
      counts: Partial<Record<CreationErasureTable, number>>
    }
  | {
      /** Cópia de galeria sem endereço derivável: a linha fica e a equipe confere. */
      part: 'gallery_copies'
      reason: 'gallery_copy_unresolved'
      counts: { gallery_copy_attempts: number }
    }

export interface CreationSubjectErasureReceipt {
  policy: typeof CREATION_SUBJECT_ERASURE_POLICY
  /** Id do registro durável (`creation_subject_erasures`), o mesmo nas repetições. */
  erasureId: string
  subject:
    | { kind: 'learner_profile'; profileId: string }
    | { kind: 'adult_account'; accountId: string }
  sourceMode: CreationSourceMode
  /** Linhas apagadas nesta chamada, por tabela (zero incluído). */
  deleted: Partial<Record<CreationErasureTable, number>>
  /** Linhas que ficam até vencer (cercas do construtor do Estúdio), contadas. */
  kept: Partial<Record<KeptCreationErasureTable, number>>
  scheduled: {
    /** Prefixos do R2 UGC que o trabalhador `subject-erasure` retira, em ordem. */
    prefixes: string[]
    /**
     * `whole_prefix`: `creations/<id>/` inteiro (perfil) ou `creations/adult/<id>/` (adulto).
     * `kids_tools_only`: perfil-padrão legado com o UUID de uma conta; só as pastas das
     * ferramentas Kids e as cópias exatas da galeria dele.
     */
    legacySweep: 'whole_prefix' | 'kids_tools_only'
    /** A retirada só começa depois do prazo das URLs de envio já assinadas. */
    notBefore: string
    /** A versão da lista: sobe quando uma repetição muda os prefixos; só ela confirma a retirada. */
    revision: number
  }
  pending: CreationSubjectErasurePending[]
  erasedAt: string
}

/**
 * O sujeito não confere com a âncora, ou ainda não está cercado (perfil sem a linha canônica com
 * `deleted_at` e sem a cerca `learner_profile_erasure_fences`; adulto sem a cerca da conta nem a
 * remoção adulta). Nada é gravado. → 409
 */
export class CreationSubjectErasureConflictError extends DomainError {
  readonly code = 'CREATION_SUBJECT_ERASURE_CONFLICT'
  constructor() {
    super('O apagamento das criações não confere com o perfil guardado.')
  }
}
