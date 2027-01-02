import { type AdultRemovalPeerReceipt, AdultRemovalPeerReceiptSchema } from './peer-contract'

/**
 * Contrato das políticas executadas pelos pares. As chaves são obrigatórias: não
 * informar uma categoria não prova que ela esteja vazia. Destinos novos exigem
 * revisão explícita deste contrato, nunca aceitação por prefixo ou retained>0.
 */
const HISTORICAL_ADULT_REMOVAL_RETENTION_POLICIES = {
  members: {
    policy: 'members-adult-namespace-v2',
    dispositions: {
      ambiguous_lesson_navigation: 'requires_resolution',
      ambiguous_lesson_section_progress: 'requires_resolution',
      ambiguous_lesson_block_progress: 'requires_resolution',
      ambiguous_learning_attempts: 'requires_resolution',
      ambiguous_lesson_evidence: 'requires_resolution',
      ambiguous_lesson_completions: 'requires_resolution',
      ambiguous_lesson_progress: 'requires_resolution',
      ambiguous_quiz_attempts: 'requires_resolution',
      ambiguous_studio_submissions: 'requires_resolution',
      ambiguous_certificates_issued: 'requires_resolution',
      ambiguous_course_ratings: 'requires_resolution',
      // Identidade mínima da classificação preserva a prova do namespace encerrado;
      // não contém conteúdo, credencial ou autorização para restaurar o adulto.
      adult_namespace_bindings: 'namespace_tombstone',
      creations: 'requires_resolution',
      creation_inventory_floors: 'requires_resolution',
      studio_sealed_heads: 'requires_resolution',
      studio_sealed_objects: 'requires_resolution',
      pinta_causal_units: 'requires_resolution',
      pinta_causal_objects: 'requires_resolution',
      pensa_projects: 'requires_resolution',
      studio_builder_jobs: 'requires_resolution',
      studio_ai_runs: 'requires_resolution',
      teacher_threads: 'requires_resolution',
      learning_conversations: 'requires_resolution',
    },
  },
  hub: {
    policy: 'hub-adult-namespace-v2',
    dispositions: {
      ambiguous_reactions: 'requires_resolution',
      ambiguous_read_state: 'requires_resolution',
      ambiguous_mutes_bans: 'requires_resolution',
      ambiguous_threads: 'requires_resolution',
      ambiguous_comments: 'requires_resolution',
      ambiguous_moderation_seen: 'requires_resolution',
    },
  },
} as const

/** Defaults for new effects; historical receipts retain their own exact inventory. */
const VERSION3_ADULT_REMOVAL_RETENTION_POLICIES = {
  members: {
    policy: 'members-adult-namespace-v3',
    dispositions: {
      ...HISTORICAL_ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions,
      conversation_erasure_roots: 'namespace_tombstone',
      conversation_erasure_intents: 'namespace_tombstone',
      conversation_history_redactions: 'namespace_tombstone',
      conversation_history_unqualified: 'requires_resolution',
      learning_conversation_child_participations: 'child_operational_record',
      system_team_broadcast_child_deliveries: 'child_operational_record',
      // Only the adult's historical account link remains; child fields are outside that scope.
      legacy_broadcast_account_links: 'namespace_tombstone',
      legacy_broadcast_contact_artifacts: 'namespace_tombstone',
      legacy_broadcast_unredacted_contacts: 'requires_resolution',
      // UUID-only author snapshots never classify themselves as an adult account.
      legacy_broadcast_author_unknown: 'requires_resolution',
    },
  },
  hub: HISTORICAL_ADULT_REMOVAL_RETENTION_POLICIES.hub,
} as const

/** Cada versão conserva seu inventário: categorias novas nunca reescrevem recibos antigos. */
export const ADULT_REMOVAL_RETENTION_POLICIES = {
  members: {
    policy: 'members-adult-namespace-v4',
    dispositions: {
      ...VERSION3_ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions,
      learning_creations: 'requires_resolution',
      learning_creation_inventory_floors: 'namespace_tombstone',
      learning_studio_sealed_heads: 'namespace_tombstone',
      learning_studio_sealed_objects: 'requires_resolution',
      learning_pinta_causal_units: 'requires_resolution',
      learning_pinta_causal_objects: 'requires_resolution',
      learning_molda_objects: 'requires_resolution',
      numbered_creation_intents: 'requires_resolution',
      creation_subject_bindings: 'namespace_tombstone',
      creation_subject_generations: 'namespace_tombstone',
      canonical_creation_retirement_receipts: 'namespace_tombstone',
      creation_history_plans: 'namespace_tombstone',
      creation_history_items: 'namespace_tombstone',
      creation_history_heads: 'namespace_tombstone',
      creation_history_adult_decisions: 'requires_resolution',
      creation_history_unclassified_decisions: 'requires_resolution',
      creation_child_operational_records: 'child_operational_record',
      hub_moderation_delivery_receipts: 'child_operational_record',
    },
  },
  hub: {
    policy: 'hub-adult-namespace-v3',
    dispositions: {
      ...HISTORICAL_ADULT_REMOVAL_RETENTION_POLICIES.hub.dispositions,
      learning_publication_bindings: 'namespace_tombstone',
      general_content_bindings: 'namespace_tombstone',
      native_threads: 'requires_resolution',
      native_comments: 'requires_resolution',
      native_attachments: 'requires_resolution',
      native_reports: 'requires_resolution',
      native_appeals: 'requires_resolution',
      native_publication_reservations: 'requires_resolution',
      general_moderation_decisions: 'requires_resolution',
      general_moderation_outbox: 'requires_resolution',
      general_moderation_legacy_decisions: 'requires_resolution',
      hub_subject_binding_conflicts: 'requires_resolution',
      hub_child_operational_records: 'child_operational_record',
    },
  },
} as const

/**
 * Members v6 (decisão da direção, 07/12/2026): as criações, o Pensa e o uso da IA do adulto são
 * apagados pelo par; o que pode ser da criança de UUID igual fica guardado sem travar
 * (`ambiguous_preserved`: na dúvida, não se apaga o que pode ser da criança); as decisões da equipe
 * na virada ficam como registro da equipe (`staff_record`), sem outro dado do adulto além do UUID
 * da conta apagada.
 */
const MEMBERS_V6_DISPOSITIONS = {
  ...ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions,
  ambiguous_lesson_navigation: 'ambiguous_preserved',
  ambiguous_lesson_section_progress: 'ambiguous_preserved',
  ambiguous_lesson_block_progress: 'ambiguous_preserved',
  ambiguous_learning_attempts: 'ambiguous_preserved',
  ambiguous_lesson_evidence: 'ambiguous_preserved',
  ambiguous_lesson_completions: 'ambiguous_preserved',
  ambiguous_lesson_progress: 'ambiguous_preserved',
  ambiguous_quiz_attempts: 'ambiguous_preserved',
  ambiguous_studio_submissions: 'ambiguous_preserved',
  ambiguous_certificates_issued: 'ambiguous_preserved',
  creation_history_adult_decisions: 'staff_record',
  creation_history_unclassified_decisions: 'staff_record',
} as const

/**
 * Members v7 (08/12/2026): com a fonte de recados ainda em `legacy`, as conversas do próprio adulto
 * com a professora saem direto; as de público Kids com o UUID da conta (o perfil-padrão legado da
 * criança) ficam guardadas sem travar, como os outros ambíguos.
 */
const MEMBERS_V7_DISPOSITIONS = {
  ...MEMBERS_V6_DISPOSITIONS,
  ambiguous_legacy_teacher_threads: 'ambiguous_preserved',
} as const

// Desde a v10, o recibo deve comprovar que não sobrou nenhum objeto do Sonora.
const MEMBERS_V10_DISPOSITIONS = {
  ...MEMBERS_V7_DISPOSITIONS,
  learning_sonora_objects: 'requires_resolution',
} as const

/**
 * Hub v4 (decisão da direção, 07/12/2026): o conteúdo do adulto (tópicos, comentários, anexos e
 * reservas) sai ou fica no lugar sem texto e sem autor; as denúncias, os recursos e a moderação
 * ficam como registro da equipe; os registros antigos sem classificação (podem ser da criança de
 * UUID igual) ficam guardados sem travar. O conflito de vínculo continua pedindo revisão.
 */
const HUB_V4_DISPOSITIONS = {
  ...ADULT_REMOVAL_RETENTION_POLICIES.hub.dispositions,
  ambiguous_reactions: 'ambiguous_preserved',
  ambiguous_read_state: 'ambiguous_preserved',
  ambiguous_mutes_bans: 'ambiguous_preserved',
  ambiguous_threads: 'ambiguous_preserved',
  ambiguous_comments: 'ambiguous_preserved',
  ambiguous_moderation_seen: 'ambiguous_preserved',
  native_reports: 'staff_record',
  native_appeals: 'staff_record',
  general_moderation_decisions: 'staff_record',
  general_moderation_outbox: 'staff_record',
  general_moderation_legacy_decisions: 'staff_record',
} as const

export function qualifyAdultRemovalPeerDestination(input: AdultRemovalPeerReceipt):
  | Readonly<{ state: 'qualified' }>
  | Readonly<{
      state: 'review_required'
      reason: 'unknown_policy' | 'incomplete_inventory' | 'unresolved_data'
    }> {
  const receipt = AdultRemovalPeerReceiptSchema.parse(input)
  const policy = [
    HISTORICAL_ADULT_REMOVAL_RETENTION_POLICIES[receipt.namespace],
    VERSION3_ADULT_REMOVAL_RETENTION_POLICIES[receipt.namespace],
    ADULT_REMOVAL_RETENTION_POLICIES[receipt.namespace],
    ...(receipt.namespace === 'members'
      ? [
          {
            policy: 'members-adult-namespace-v5',
            dispositions: ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions,
          },
          // v6 (07/12/2026): as mesmas chaves; as criações do adulto (V1 e canônicas) são
          // apagadas pelo apagamento do sujeito, e a contagem retida delas fica em zero.
          { policy: 'members-adult-namespace-v6', dispositions: MEMBERS_V6_DISPOSITIONS },
          { policy: 'members-adult-namespace-v7', dispositions: MEMBERS_V7_DISPOSITIONS },
          { policy: 'members-adult-namespace-v8', dispositions: MEMBERS_V7_DISPOSITIONS },
          {
            policy: 'members-adult-namespace-v9',
            // A primeira publicação do Sonora incluiu a contagem ainda na v9.
            // Aceitar só os dois inventários completos que já foram emitidos.
            dispositions: Object.hasOwn(receipt.retained, 'learning_sonora_objects')
              ? MEMBERS_V10_DISPOSITIONS
              : MEMBERS_V7_DISPOSITIONS,
          },
          { policy: 'members-adult-namespace-v10', dispositions: MEMBERS_V10_DISPOSITIONS },
          // v11 (29/12/2026, MP-47): as chaves da v10; sai também o nome de quem convidou guardado
          // com o presente do convite (`invite_gift_inviters`).
          { policy: 'members-adult-namespace-v11', dispositions: MEMBERS_V10_DISPOSITIONS },
          { policy: 'members-adult-namespace-v12', dispositions: MEMBERS_V10_DISPOSITIONS },
        ]
      : [{ policy: 'hub-adult-namespace-v4', dispositions: HUB_V4_DISPOSITIONS }]),
  ].find((policy) => policy.policy === receipt.policy)
  if (!policy) return { state: 'review_required', reason: 'unknown_policy' }
  if (
    (receipt.policy === 'members-adult-namespace-v5' ||
      receipt.policy === 'members-adult-namespace-v6' ||
      receipt.policy === 'members-adult-namespace-v7' ||
      receipt.policy === 'members-adult-namespace-v8' ||
      receipt.policy === 'members-adult-namespace-v9' ||
      receipt.policy === 'members-adult-namespace-v10' ||
      receipt.policy === 'members-adult-namespace-v11' ||
      receipt.policy === 'members-adult-namespace-v12') &&
    (!receipt.privateCleanup ||
      receipt.privateCleanup.operationId !== receipt.operationId ||
      receipt.privateCleanup.accountId !== receipt.target.accountId)
  )
    return { state: 'review_required', reason: 'incomplete_inventory' }
  const entries = Object.entries(policy.dispositions)
  if (
    Object.keys(receipt.retained).length !== entries.length ||
    entries.some(([key]) => !Object.hasOwn(receipt.retained, key))
  )
    return { state: 'review_required', reason: 'incomplete_inventory' }
  if (
    entries.some(
      ([key, disposition]) => disposition === 'requires_resolution' && receipt.retained[key] !== 0,
    )
  )
    return { state: 'review_required', reason: 'unresolved_data' }
  return { state: 'qualified' }
}
