import {
  CONSENT_PURPOSE_LABELS,
  CONSENT_PURPOSES,
  type ConsentContext,
  type ConsentDecision,
  type ConsentPolicy,
  type CurrentConsentGuardian,
  consentContextKey,
  PARENT_CONSENT_OVERVIEW_MAX_ITEMS,
  type ParentConsentOverview,
  type ParentConsentOverviewItem,
  ParentConsentOverviewSchema,
  resolveCurrentConsent,
} from '@sistemazero/core/consents'

/** Uma versão publicada agora, com a data em que entrou no ar. */
export type PublishedConsentPolicy = ConsentPolicy & { state: 'published'; publishedAt: string }

export type ConsentOverviewFacts = {
  profileId: string
  /** Quem lê: só a decisão desta pessoa vira `you` e `ownDecision`. */
  viewerUserId: string
  policies: readonly PublishedConsentPolicy[]
  /** A última decisão de cada responsável por finalidade e aplicação. */
  decisions: readonly ConsentDecision[]
  /** As decisões gravadas pela sessão de suporte em nome do responsável. */
  supportDecisionIds: ReadonlySet<string>
  /** Os responsáveis cuja guarda vale agora (o aceite de quem saiu não conta). */
  guardians: readonly CurrentConsentGuardian[]
  /** As escolas em que a criança está agora: aparecem mesmo sem decisão. */
  linkedInstitutionIds: readonly string[]
  /** O nome de cada escola que o Auth conhece (bilhete e crachá). */
  institutionNames: ReadonlyMap<string, string>
  now: Date
}

const KIND_ORDER: Record<ConsentContext['kind'], number> = {
  platform: 0,
  workshop_session: 1,
  institution: 2,
}

function latestOf(records: readonly ConsentDecision[]) {
  let latest: ConsentDecision | null = null
  for (const record of records)
    if (
      !latest ||
      Date.parse(record.createdAt) > Date.parse(latest.createdAt) ||
      (record.createdAt === latest.createdAt && record.sequence > latest.sequence)
    )
      latest = record
  return latest
}

/**
 * A tabela "Tudo o que a criança pode fazer" (Mesa da família, lote 3, 16/12/2026). Aplicações:
 * a plataforma sempre; cada sessão de oficina e cada escola com alguma decisão; cada escola em
 * que a criança está agora. Finalidades de cada aplicação: as que têm texto publicado para aquele
 * tipo ou alguma decisão ali. O estado efetivo é o mesmo `resolveCurrentConsent` das outras
 * leituras (uma negativa da plataforma vale para as aplicações específicas).
 */
export function buildConsentOverview(facts: ConsentOverviewFacts): ParentConsentOverview {
  const contexts = new Map<string, ConsentContext>([['platform', { kind: 'platform' }]])
  for (const record of facts.decisions)
    contexts.set(consentContextKey(record.context), record.context)
  for (const institutionId of facts.linkedInstitutionIds) {
    const context: ConsentContext = { kind: 'institution', institutionId }
    contexts.set(consentContextKey(context), context)
  }
  const ordered = [...contexts.entries()].sort(
    ([leftKey, left], [rightKey, right]) =>
      KIND_ORDER[left.kind] - KIND_ORDER[right.kind] || leftKey.localeCompare(rightKey),
  )
  const policyOf = new Map(
    facts.policies.map((policy) => [`${policy.purpose}|${policy.contextKind}`, policy] as const),
  )
  const items: ParentConsentOverviewItem[] = []
  for (const [key, context] of ordered) {
    for (const purpose of CONSENT_PURPOSES) {
      const policy = policyOf.get(`${purpose}|${context.kind}`) ?? null
      const inScope = facts.decisions.filter((record) => {
        if (record.purpose !== purpose) return false
        const recordKey = consentContextKey(record.context)
        return recordKey === key || recordKey === 'platform'
      })
      const exact = inScope.filter((record) => consentContextKey(record.context) === key)
      if (!policy && !exact.length) continue
      const result = resolveCurrentConsent({
        selection: { profileId: facts.profileId, purpose, context },
        policy: policy
          ? {
              id: policy.id,
              purpose: policy.purpose,
              contextKind: policy.contextKind,
              policyVersion: policy.policyVersion,
              textVersion: policy.textVersion,
              textSha256: policy.textSha256,
              state: policy.state,
            }
          : null,
        decisions: inScope,
        guardians: facts.guardians,
        now: facts.now,
      })
      const deciding = exact.filter((record) => result.decisionRefs.includes(record.id))
      const last = latestOf(deciding.length ? deciding : exact)
      const own = latestOf(exact.filter((record) => record.userId === facts.viewerUserId))
      const state =
        result.state === 'pending' && last?.decision === 'withdraw' ? 'withdrawn' : result.state
      items.push({
        purpose,
        purposeLabel: CONSENT_PURPOSE_LABELS[purpose],
        context,
        contextName:
          context.kind === 'institution'
            ? (facts.institutionNames.get(context.institutionId) ?? null)
            : null,
        state,
        effective: { state: result.state, reason: result.reason },
        policy: policy
          ? {
              id: policy.id,
              policyVersion: policy.policyVersion,
              textVersion: policy.textVersion,
              publishedAt: policy.publishedAt,
            }
          : null,
        lastDecision: last
          ? {
              decision: last.decision,
              decidedAt: last.createdAt,
              decidedBy: facts.supportDecisionIds.has(last.id)
                ? 'support'
                : last.userId === facts.viewerUserId
                  ? 'you'
                  : 'other_guardian',
              policyVersion: last.policyVersion,
              textVersion: last.textVersion,
            }
          : null,
        ownDecision: own
          ? {
              id: own.id,
              decision: own.decision,
              sequence: own.sequence,
              policyId: own.policyId,
              policyVersion: own.policyVersion,
              textVersion: own.textVersion,
              createdAt: own.createdAt,
            }
          : null,
        versionChanged: Boolean(policy && own?.decision === 'allow' && own.policyId !== policy.id),
        blockedByGeneralDecision:
          context.kind !== 'platform' &&
          result.state === 'denied' &&
          inScope.some(
            (record) => record.context.kind === 'platform' && record.decision === 'deny',
          ),
      })
    }
  }
  if (items.length > PARENT_CONSENT_OVERVIEW_MAX_ITEMS)
    throw new Error('Revisão necessária para o histórico de consentimentos.')
  return ParentConsentOverviewSchema.parse({ profileId: facts.profileId, items })
}
