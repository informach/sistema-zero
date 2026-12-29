import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  AdultRemovalPeerNamespace,
  AdultRemovalPeerReceipt,
} from '../src/account-removal/peer-contract'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  qualifyAdultRemovalPeerDestination,
} from '../src/account-removal/peer-destination'

function receipt(namespace: AdultRemovalPeerNamespace): AdultRemovalPeerReceipt {
  const policy = ADULT_REMOVAL_RETENTION_POLICIES[namespace]
  return {
    namespace,
    operationId: randomUUID(),
    target: { kind: 'adult_account', accountId: randomUUID() },
    state: 'peer_purged',
    purposeHash: 'a'.repeat(64),
    receiptHash: 'b'.repeat(64),
    policy: policy.policy,
    completedAt: new Date().toISOString(),
    deleted: {},
    retained: Object.fromEntries(Object.keys(policy.dispositions).map((key) => [key, 0])),
  }
}

const V4_CATEGORIES = [
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
  'learning_molda_objects',
  'numbered_creation_intents',
  'creation_subject_bindings',
  'creation_subject_generations',
  'canonical_creation_retirement_receipts',
  'creation_history_plans',
  'creation_history_items',
  'creation_history_heads',
  'creation_history_adult_decisions',
  'creation_history_unclassified_decisions',
  'creation_child_operational_records',
  'hub_moderation_delivery_receipts',
]

test('V4/V3 exigem inventário novo e distinguem conteúdo, lápide e criança', () => {
  const member = receipt('members'),
    hub = receipt('hub')
  expect(member.policy).toBe('members-adult-namespace-v4')
  expect(hub.policy).toBe('hub-adult-namespace-v3')
  for (const [current, key] of [
    [member, 'learning_creations'],
    [member, 'creation_history_adult_decisions'],
    [hub, 'general_moderation_outbox'],
  ] as const) {
    expect(
      qualifyAdultRemovalPeerDestination({
        ...current,
        retained: { ...current.retained, [key]: 1 },
      }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
    const { [key]: omitted, ...retained } = current.retained
    expect(omitted).toBe(0)
    expect(qualifyAdultRemovalPeerDestination({ ...current, retained })).toEqual({
      state: 'review_required',
      reason: 'incomplete_inventory',
    })
  }
  expect(
    qualifyAdultRemovalPeerDestination({
      ...member,
      retained: {
        ...member.retained,
        creation_subject_bindings: 2,
        creation_child_operational_records: 5,
      },
    }),
  ).toEqual({ state: 'qualified' })
  const v3 = {
    ...member,
    policy: 'members-adult-namespace-v3',
    retained: Object.fromEntries(
      Object.entries(member.retained).filter(([key]) => !V4_CATEGORIES.includes(key)),
    ),
  }
  expect(qualifyAdultRemovalPeerDestination(v3)).toEqual({ state: 'qualified' })
  expect(qualifyAdultRemovalPeerDestination({ ...v3, retained: member.retained })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  const oldHub = {
    ...hub,
    policy: 'hub-adult-namespace-v2',
    retained: {
      ambiguous_reactions: 0,
      ambiguous_read_state: 0,
      ambiguous_mutes_bans: 0,
      ambiguous_threads: 0,
      ambiguous_comments: 0,
      ambiguous_moderation_seen: 0,
    },
  }
  expect(qualifyAdultRemovalPeerDestination(oldHub)).toEqual({ state: 'qualified' })
})

test('destinação qualificada preserva prova mínima do namespace sem bloquear por qualquer retained positivo', () => {
  const member = receipt('members')
  expect(
    qualifyAdultRemovalPeerDestination({
      ...member,
      retained: { ...member.retained, adult_namespace_bindings: 3 },
    }),
  ).toEqual({ state: 'qualified' })
  expect(qualifyAdultRemovalPeerDestination(receipt('hub'))).toEqual({ state: 'qualified' })
})

test('política desconhecida, inventário incompleto ou categoria nova não comprovam destinação', () => {
  const member = receipt('members')
  expect(
    qualifyAdultRemovalPeerDestination({ ...member, policy: 'members-adult-namespace-v1' }),
  ).toEqual({ state: 'review_required', reason: 'unknown_policy' })
  expect(qualifyAdultRemovalPeerDestination({ ...member, retained: {} })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  expect(
    qualifyAdultRemovalPeerDestination({ ...member, retained: { ...member.retained, unknown: 0 } }),
  ).toEqual({ state: 'review_required', reason: 'incomplete_inventory' })
})

test('resíduo adulto ou ambíguo impede finalização sem classificar criança pelo catálogo atual', () => {
  for (const [namespace, key] of [
    ['members', 'creations'],
    ['hub', 'ambiguous_comments'],
  ] as const) {
    const peer = receipt(namespace)
    expect(
      qualifyAdultRemovalPeerDestination({ ...peer, retained: { ...peer.retained, [key]: 1 } }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
  }
})

test('V2 histórica conserva inventário próprio; V3 distingue tombstone e registro operacional infantil', () => {
  const current = receipt('members'),
    additions = new Set([
      'conversation_erasure_roots',
      'conversation_erasure_intents',
      'conversation_history_redactions',
      'conversation_history_unqualified',
      'learning_conversation_child_participations',
      'system_team_broadcast_child_deliveries',
      'legacy_broadcast_account_links',
      'legacy_broadcast_contact_artifacts',
      'legacy_broadcast_unredacted_contacts',
      'legacy_broadcast_author_unknown',
      'learning_creations',
      'learning_creation_inventory_floors',
      'learning_studio_sealed_heads',
      'learning_studio_sealed_objects',
      'learning_pinta_causal_units',
      'learning_pinta_causal_objects',
      'learning_molda_objects',
      'numbered_creation_intents',
      'creation_subject_bindings',
      'creation_subject_generations',
      'canonical_creation_retirement_receipts',
      'creation_history_plans',
      'creation_history_items',
      'creation_history_heads',
      'creation_history_adult_decisions',
      'creation_history_unclassified_decisions',
      'creation_child_operational_records',
      'hub_moderation_delivery_receipts',
    ])
  const old = {
    ...current,
    policy: 'members-adult-namespace-v2',
    retained: Object.fromEntries(
      Object.entries(current.retained).filter(([key]) => !additions.has(key)),
    ),
  }
  expect(qualifyAdultRemovalPeerDestination(old)).toEqual({ state: 'qualified' })
  expect(qualifyAdultRemovalPeerDestination({ ...old, retained: current.retained })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  expect(
    qualifyAdultRemovalPeerDestination({
      ...current,
      retained: {
        ...current.retained,
        conversation_erasure_roots: 2,
        learning_conversation_child_participations: 3,
      },
    }),
  ).toEqual({ state: 'qualified' })
  expect(
    qualifyAdultRemovalPeerDestination({
      ...current,
      retained: { ...current.retained, conversation_history_unqualified: 1 },
    }),
  ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
})

test('v6 (07/12/2026): ambíguo da criança e registro da equipe não travam; avaliação adulta e conflito continuam travando', () => {
  const base = receipt('members')
  const v6 = {
    ...base,
    policy: 'members-adult-namespace-v6',
    privateCleanup: {
      purpose: 'activity_demo_private_retirement_v1',
      state: 'confirmed',
      operationId: base.operationId,
      accountId: base.target.accountId,
      manifestHash: 'd'.repeat(64),
      objectCount: 0,
      proofHash: 'e'.repeat(64),
      completedAt: base.completedAt,
      receiptHash: 'f'.repeat(64),
    },
  } as AdultRemovalPeerReceipt
  const preserved = {
    ...v6,
    retained: {
      ...v6.retained,
      ambiguous_lesson_completions: 3,
      ambiguous_certificates_issued: 1,
      creation_history_adult_decisions: 2,
      creation_history_unclassified_decisions: 1,
    },
  }
  expect(qualifyAdultRemovalPeerDestination(preserved)).toEqual({ state: 'qualified' })
  // A mesma contagem na v5 continua pedindo revisão (inventário de cada versão).
  expect(
    qualifyAdultRemovalPeerDestination({ ...preserved, policy: 'members-adult-namespace-v5' }),
  ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
  for (const key of ['ambiguous_course_ratings', 'teacher_threads', 'learning_creations'])
    expect(
      qualifyAdultRemovalPeerDestination({ ...v6, retained: { ...v6.retained, [key]: 1 } }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
})

test('members v7 (08/12/2026): recado antigo de público Kids com o UUID do adulto fica guardado sem travar', () => {
  const base = receipt('members')
  const v7 = {
    ...base,
    policy: 'members-adult-namespace-v7',
    privateCleanup: {
      purpose: 'activity_demo_private_retirement_v1',
      state: 'confirmed',
      operationId: base.operationId,
      accountId: base.target.accountId,
      manifestHash: 'd'.repeat(64),
      objectCount: 0,
      proofHash: 'e'.repeat(64),
      completedAt: base.completedAt,
      receiptHash: 'f'.repeat(64),
    },
    retained: { ...base.retained, ambiguous_legacy_teacher_threads: 2 },
  } as AdultRemovalPeerReceipt
  expect(qualifyAdultRemovalPeerDestination(v7)).toEqual({ state: 'qualified' })
  // A chave nova não existe na v6: o inventário dela fica incompleto.
  expect(
    qualifyAdultRemovalPeerDestination({ ...v7, policy: 'members-adult-namespace-v6' }),
  ).toEqual({ state: 'review_required', reason: 'incomplete_inventory' })
  // Sem a chave, a v7 também pede revisão; os recados do próprio adulto continuam travando.
  const { ambiguous_legacy_teacher_threads: _, ...withoutKey } = v7.retained
  expect(qualifyAdultRemovalPeerDestination({ ...v7, retained: withoutKey })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  for (const key of ['teacher_threads', 'conversation_history_unqualified'])
    expect(
      qualifyAdultRemovalPeerDestination({ ...v7, retained: { ...v7.retained, [key]: 1 } }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
})

test('hub v4 (07/12/2026): moderação e antigos sem classificação não travam; conteúdo do adulto e conflito travam', () => {
  const v4 = { ...receipt('hub'), policy: 'hub-adult-namespace-v4' }
  expect(
    qualifyAdultRemovalPeerDestination({
      ...v4,
      retained: {
        ...v4.retained,
        native_reports: 2,
        general_moderation_decisions: 1,
        general_moderation_outbox: 1,
        ambiguous_threads: 3,
        ambiguous_reactions: 4,
      },
    }),
  ).toEqual({ state: 'qualified' })
  for (const key of ['native_threads', 'native_attachments', 'hub_subject_binding_conflicts'])
    expect(
      qualifyAdultRemovalPeerDestination({ ...v4, retained: { ...v4.retained, [key]: 1 } }),
    ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
})

test('members v11 (29/12/2026, MP-47): as chaves da v10 do Sonora; sem elas, revisão', () => {
  const base = receipt('members')
  const v11 = {
    ...base,
    policy: 'members-adult-namespace-v11',
    privateCleanup: {
      purpose: 'activity_demo_private_retirement_v1',
      state: 'confirmed',
      operationId: base.operationId,
      accountId: base.target.accountId,
      manifestHash: 'd'.repeat(64),
      objectCount: 0,
      proofHash: 'e'.repeat(64),
      completedAt: base.completedAt,
      receiptHash: 'f'.repeat(64),
    },
    deleted: { invite_gift_inviters: 1 },
    retained: { ...base.retained, ambiguous_legacy_teacher_threads: 0, learning_sonora_objects: 0 },
  } as AdultRemovalPeerReceipt
  expect(qualifyAdultRemovalPeerDestination(v11)).toEqual({ state: 'qualified' })
  const { learning_sonora_objects: _, ...withoutSonora } = v11.retained
  expect(qualifyAdultRemovalPeerDestination({ ...v11, retained: withoutSonora })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  expect(qualifyAdultRemovalPeerDestination({ ...v11, privateCleanup: undefined })).toEqual({
    state: 'review_required',
    reason: 'incomplete_inventory',
  })
  expect(
    qualifyAdultRemovalPeerDestination({
      ...v11,
      retained: { ...v11.retained, learning_sonora_objects: 1 },
    }),
  ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
})
