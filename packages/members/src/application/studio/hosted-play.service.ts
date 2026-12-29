import { grantResourceCovers } from '@sistemazero/core/access-rights'
import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { institutionEntitlementOrigin } from '@sistemazero/core/family-tier'
import {
  HOSTED_PLAY_ARTIFACT_ACCESS_MS,
  HOSTED_PLAY_CONTRACT_VERSION,
  HOSTING_POLICY_VERSION,
  type HostedPlayBinding,
  type HostedPlayDecision,
  HostedPlayDecisionSchema,
  HostedPlayRequestSchema,
  type PublicationAuthorReply,
  PublicationAuthorRequestSchema,
  type RightsInterval,
  resolveHostedPlayRule,
} from '@sistemazero/core/multiplayer/hosted-play'
import type { HostingRightsSource } from '@sistemazero/core/multiplayer/hosting-rights'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import { TRIAL_POLICY } from '../../domain/access-rights/family-trial'
import type { EntitlementState } from '../../domain/entitlement/entitlement.aggregate'

/** O Hub ou o registro não responderam: nunca vira "pode jogar" quando a regra decide. */
export class HostedPlayUnavailableError extends DomainError {
  readonly code = 'HOSTED_PLAY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir este jogo agora.')
  }
}

export interface HostedPlayAuthorLookup {
  /** O post visível do Mural (S2S ao Hub). `null` = o Hub não respondeu. */
  checkPlay(
    playId: string,
    audience: 'kids' | 'adult',
  ): Promise<{ visible: boolean; authorId: string | null; authorAccountId?: string | null } | null>
}

/**
 * O pacote da Família do ADULTO (MP-11, Passo 2): o adulto usa o pacote vigente da família sem
 * ocupar vaga de criança, a mesma regra do editor (`AccessCheckService.adultPackageUntil`). Aqui
 * entram os PERÍODOS do pacote (vigentes e passados), para o T do jogo dele.
 */
export interface HostedPlayAdultFamilyPackage {
  /** As famílias do adulto agora (prova do Auth). Erro: o Auth não respondeu. */
  familiesOf(accountId: string): Promise<readonly string[]>
  /** Os períodos do pacote base (compra conferida ou a experiência gratuita) dessas famílias. */
  intervals(familyIds: readonly string[]): Promise<readonly RightsInterval[]>
}

/**
 * MP-26: a autorização comum de todo player hospedado de um jogo individual do Mural.
 *
 * - Visível e dono: o post visível no Hub (a mesma fonte do `/jogar`) e o autor TIPADO (MP-10,
 *   Passo 2): no público Kids, o perfil (`learner_profile`) que está no registro, com a conta
 *   que o criou (instantâneo imutável, o mesmo do post); a criança que muda de família continua
 *   autora. No público adulto, a conta (`adult_account`): um id que é perfil infantil no registro
 *   nunca vira dono adulto. Conta do post divergente do registro, ou perfil fora do registro: dono
 *   NÃO comprovado (`unresolved`), sem adivinhar.
 * - As fontes do autor são só as do ESCOPO da publicação (MP-11, Passo 2; vale o 11 §4 que a dona
 *   confirmou, no lugar da união de todas as fontes da conta da decisão 2 da MP-26): as que dão o
 *   Estúdio Completo a este sujeito, como o editor lê. Criança: as matrículas do Estúdio da conta
 *   (`estudio-completo`, curso ou comunidade) e as licenças do próprio perfil que cobrem a
 *   ferramenta do Estúdio (a vaga do pacote da Família entra pela alocação ao perfil). Adulto: as
 *   matrículas do Estúdio adulto (`adult-estudio-completo`) e o pacote da Família de agora (sem
 *   vaga). Qualquer estado, menos a pendente. Fontes independentes continuam independentes; a
 *   conta é a de `resolveHostedPlayRule` (T + 12 meses de calendário).
 * - `dormant` só decide quando a regra está ligada (`enforced`); observada, o jogo segue aberto e a
 *   resposta diz o que aconteceria. Ambíguo nunca recebe prazo.
 */
export class HostedPlayService {
  constructor(
    private readonly deps: {
      hub: HostedPlayAuthorLookup
      /** O registro dos perfis Kids (perfil → conta). */
      kidsRegistry: {
        owners(
          ids: readonly string[],
        ): Promise<readonly { userId: string; accountId: string | null }[]>
      }
      entitlements: { listByUserId(userId: string): Promise<{ toSnapshot(): EntitlementState }[]> }
      /** As licenças do perfil no modelo novo (Família). */
      profileEvidence: (profileId: string) => Promise<readonly GrantEvidence[]>
      /** O pacote da Família do adulto; ausente (sem Auth), o adulto não tem pacote a somar. */
      adultFamilyPackage?: HostedPlayAdultFamilyPackage
      clock: () => Date
      rule: 'enforced' | 'observed'
    },
  ) {}

  async decide(raw: unknown): Promise<HostedPlayDecision> {
    const request = HostedPlayRequestSchema.parse(raw)
    const author = await this.authorOf(request.playId, request.audience)
    if (!author.visible)
      return HostedPlayDecisionSchema.parse({
        version: HOSTED_PLAY_CONTRACT_VERSION,
        allowed: false,
        displayState: 'unavailable',
        binding: null,
        execution: null,
        artifactAccess: null,
      })
    const binding: HostedPlayBinding = {
      playId: request.playId,
      audience: request.audience,
      revision: request.revision,
      authorId: author.authorId,
      accountId: author.accountId,
      ownership: author.ownership,
    }
    const now = this.deps.clock()
    const intervals =
      author.ownership === 'verified' && author.accountId
        ? await this.intervalsOf(request.audience, author.authorId, author.accountId, now)
        : []
    const rule = resolveHostedPlayRule({ now: now.toISOString(), intervals })
    // Sem dono comprovado não existe T: o caso é ambíguo, como sem fonte nenhuma.
    const state = author.ownership === 'verified' ? rule.state : 'ambiguous'
    const execution = {
      mode: 'individual' as const,
      state,
      rule: this.deps.rule,
      rightsEnd: state === 'ambiguous' ? null : rule.rightsEnd,
      singlePlayerEnd: state === 'ambiguous' ? null : rule.singlePlayerEnd,
      recheckAt: rule.recheckAt,
      policyVersion: HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
    }
    if (state === 'dormant' && this.deps.rule === 'enforced')
      return HostedPlayDecisionSchema.parse({
        version: HOSTED_PLAY_CONTRACT_VERSION,
        allowed: false,
        displayState: 'dormant',
        binding,
        execution,
        artifactAccess: null,
      })
    const expiresAt = Math.min(
      now.getTime() + HOSTED_PLAY_ARTIFACT_ACCESS_MS,
      Date.parse(rule.recheckAt),
    )
    return HostedPlayDecisionSchema.parse({
      version: HOSTED_PLAY_CONTRACT_VERSION,
      allowed: true,
      displayState: 'playable',
      binding,
      execution,
      artifactAccess: request.revision ? { revision: request.revision, expiresAt } : null,
    })
  }

  /**
   * MP-27: o serviço de salas confere o autor antes de abrir a sala de uma publicação. Só diz quem
   * é o autor do post visível; o direito de hospedar é a pergunta `host` da `HostingPolicy`.
   */
  async publicationAuthor(raw: unknown): Promise<PublicationAuthorReply> {
    const request = PublicationAuthorRequestSchema.parse(raw)
    const author = await this.authorOf(request.publicationId, request.audience)
    if (!author.visible) return { visible: false, authorId: null, accountId: null }
    return {
      visible: true,
      authorId: author.authorId,
      accountId: author.ownership === 'verified' ? author.accountId : null,
    }
  }

  private async authorOf(
    playId: string,
    audience: 'kids' | 'adult',
  ): Promise<
    | { visible: false }
    | {
        visible: true
        authorId: string
        accountId: string | null
        ownership: 'verified' | 'unresolved'
      }
  > {
    const check = await this.deps.hub.checkPlay(playId, audience)
    if (!check) throw new HostedPlayUnavailableError()
    if (!check.visible || !check.authorId) return { visible: false }
    const authorId = check.authorId.toLowerCase()
    const posted = check.authorAccountId ? check.authorAccountId.toLowerCase() : null
    let owners: readonly { userId: string; accountId: string | null }[]
    try {
      owners = await this.deps.kidsRegistry.owners([authorId])
    } catch {
      throw new HostedPlayUnavailableError()
    }
    const registered = owners.find((owner) => owner.userId.toLowerCase() === authorId)
    if (audience === 'adult') {
      // No adulto, o perfil é a própria conta. Um id que o registro conhece como perfil infantil
      // não é conta adulta (MP-10): o post não comprova dono, mesmo com a conta igual ao id.
      const accountId = posted ?? authorId
      return {
        visible: true,
        authorId,
        accountId,
        ownership: accountId === authorId && !registered ? 'verified' : 'unresolved',
      }
    }
    const accountId = registered?.accountId?.toLowerCase() ?? null
    return {
      visible: true,
      authorId,
      accountId: accountId ?? posted,
      ownership:
        accountId !== null && (posted === null || posted === accountId) ? 'verified' : 'unresolved',
    }
  }

  /**
   * As fontes do autor no ESCOPO da publicação (o Estúdio Completo deste sujeito), como a regra as
   * lê (a prévia da MP-28 mostra cada uma). Usada também pela continuidade do projeto do Estúdio
   * (edição até T + 30 dias, consulta e exportação até T + 90).
   */
  async intervalsOf(
    audience: 'kids' | 'adult',
    authorId: string,
    accountId: string,
    now: Date,
  ): Promise<RightsInterval[]> {
    const { entitlements, evidence, familyPackage } = await this.scopedSources(
      audience,
      authorId,
      accountId,
    )
    return [
      ...entitlements
        .filter((entry) => entitlementInStudioScope(entry, audience))
        .flatMap((entry) => entitlementInterval(entry, now)),
      ...evidence.filter(evidenceInStudioScope).flatMap((item) => evidenceInterval(item)),
      ...familyPackage,
    ]
  }

  /**
   * MP-47/48 (28/12/2026): as mesmas fontes de `intervalsOf`, cada uma com o TIPO de onde vem (o
   * plano da família, a escola, um convite, a bolsa ou a equipe), para as telas de quem cuida.
   * Nunca a compra, o valor nem quem pagou. A decisão do jogo hospedado não passa por aqui.
   */
  async sourcedIntervalsOf(
    audience: 'kids' | 'adult',
    authorId: string,
    accountId: string,
    now: Date,
  ): Promise<SourcedRightsInterval[]> {
    const { entitlements, evidence, familyPackage } = await this.scopedSources(
      audience,
      authorId,
      accountId,
    )
    return [
      ...entitlements
        .filter((entry) => entitlementInStudioScope(entry, audience))
        .flatMap((entry) =>
          entitlementInterval(entry, now).map((interval) => {
            const source = entitlementSource(entry)
            // MP-47 (29/12): a concessão do convite leva a origem dela, para achar o nome de
            // quem convidou (`invite_gift_inviters`).
            return source === 'invite'
              ? { interval, source, inviteSourceId: entry.sourceId }
              : { interval, source }
          }),
        ),
      ...evidence
        .filter(evidenceInStudioScope)
        .flatMap((item) =>
          evidenceInterval(item).map((interval) => ({ interval, source: evidenceSource(item) })),
        ),
      ...familyPackage.map((interval) => ({ interval, source: 'family-plan' as const })),
    ]
  }

  /** As leituras das fontes do sujeito; qualquer uma fora do ar é indisponível. */
  private async scopedSources(
    audience: 'kids' | 'adult',
    authorId: string,
    accountId: string,
  ): Promise<{
    entitlements: EntitlementState[]
    evidence: readonly GrantEvidence[]
    familyPackage: readonly RightsInterval[]
  }> {
    try {
      const entitlements = (await this.deps.entitlements.listByUserId(accountId)).map((entry) =>
        entry.toSnapshot(),
      )
      let evidence: readonly GrantEvidence[] = []
      let familyPackage: readonly RightsInterval[] = []
      if (audience === 'kids') evidence = await this.deps.profileEvidence(authorId)
      else if (this.deps.adultFamilyPackage) {
        const families = await this.deps.adultFamilyPackage.familiesOf(accountId)
        if (families.length) familyPackage = await this.deps.adultFamilyPackage.intervals(families)
      }
      return { entitlements, evidence, familyPackage }
    } catch {
      throw new HostedPlayUnavailableError()
    }
  }
}

/** Uma fonte do direito com o tipo dela (MP-47/48). */
export interface SourcedRightsInterval {
  readonly interval: RightsInterval
  readonly source: HostingRightsSource
  /** Só no convite: o `source_id` da matrícula (`scholarship:<resgate>`). */
  readonly inviteSourceId?: string
}

/**
 * De onde vem a matrícula: a escola (a vaga ou a cortesia da instituição), um convite (o presente
 * do link de convite, `scholarship:`), a equipe (outra concessão manual) ou o plano da família
 * (compra e assinatura).
 */
export function entitlementSource(
  entry: Pick<EntitlementState, 'sourceId' | 'sourceKind'>,
): HostingRightsSource {
  if (institutionEntitlementOrigin(entry.sourceId) !== null) return 'school'
  if (entry.sourceId.startsWith('scholarship:')) return 'invite'
  if (entry.sourceKind === 'manual') return 'team'
  return 'family-plan'
}

/**
 * De onde vem a licença do perfil: a escola (contrato, vínculo ou a vaga da instituição), o plano
 * da família (compra, compra antiga e a experiência gratuita do plano), a bolsa ou a equipe.
 */
export function evidenceSource(item: GrantEvidence): HostingRightsSource {
  const kind = item.grant.source.kind
  if (
    kind === 'institution_contract' ||
    kind === 'institution_link' ||
    item.grant.beneficiary.kind === 'institution' ||
    item.allocation?.owner.kind === 'institution'
  )
    return 'school'
  if (kind === 'purchase' || kind === 'legacy') return 'family-plan'
  if (kind === 'scholarship') return 'scholarship'
  if (kind === 'manual' && item.grant.policyVersion === TRIAL_POLICY) return 'family-plan'
  return 'team'
}

/** A ref do Estúdio Completo de cada público (a mesma que o editor pede). */
export function studioScopeRef(audience: 'kids' | 'adult'): string {
  return creativeToolAccessRef('estudio-completo', audience)
}

/** A matrícula dá o Estúdio Completo a este público (curso ou comunidade da ref dele)? */
export function entitlementInStudioScope(
  entry: Pick<EntitlementState, 'accessType' | 'courseRef'>,
  audience: 'kids' | 'adult',
): boolean {
  return (
    (entry.accessType === 'course' || entry.accessType === 'community') &&
    entry.courseRef === studioScopeRef(audience)
  )
}

/** A licença cobre a ferramenta do Estúdio (iniciar trabalho nela), como o editor confere. */
export function evidenceInStudioScope(item: GrantEvidence): boolean {
  return (
    grantResourceCovers(item.grant.resource, { kind: 'free_tool', tool: 'studio' }) &&
    item.grant.actions.includes('start')
  )
}

const benefits = { singlePlayer: true, multiplayer: false } as const

/**
 * O período em que a matrícula valeu. Ativa: até o fim (`null` = sem fim). Vencida: até o fim ou
 * até quando foi marcada vencida, o que vier antes. Revogada: até a revogação. Pendente não conta.
 */
export function entitlementInterval(entry: EntitlementState, now: Date): RightsInterval[] {
  if (entry.status === 'pending') return []
  const startsAt = new Date(entry.snapshot.accessStartsAt ?? entry.grantedAt.toISOString())
  const ends: number[] = []
  if (entry.expiresAt) ends.push(entry.expiresAt.getTime())
  if (entry.status === 'expired') ends.push(entry.updatedAt.getTime())
  if (entry.status === 'revoked') ends.push((entry.revokedAt ?? entry.updatedAt ?? now).getTime())
  const end = ends.length ? Math.min(...ends) : null
  if (!Number.isFinite(startsAt.getTime()) || (end !== null && end <= startsAt.getTime())) return []
  return [
    {
      startsAt: startsAt.toISOString(),
      endsAt: end === null ? null : new Date(end).toISOString(),
      sourceId: `entitlement:${entry.id}`,
      sourceVersion: Math.max(1, entry.version),
      benefits,
    },
  ]
}

/** A licença confirmada do perfil, na interseção com a vaga (alocação) quando houver. */
export function evidenceInterval(item: GrantEvidence): RightsInterval[] {
  if (item.source.state !== 'confirmed' || item.grant.status !== 'active') return []
  const starts = [Date.parse(item.grant.startsAt)]
  const ends: number[] = []
  if (item.grant.endsAt) ends.push(Date.parse(item.grant.endsAt))
  if (item.allocation) {
    starts.push(Date.parse(item.allocation.startsAt))
    if (item.allocation.endsAt) ends.push(Date.parse(item.allocation.endsAt))
  }
  const start = Math.max(...starts)
  const end = ends.length ? Math.min(...ends) : null
  if (!Number.isFinite(start) || (end !== null && end <= start)) return []
  return [
    {
      startsAt: new Date(start).toISOString(),
      endsAt: end === null ? null : new Date(end).toISOString(),
      sourceId: `grant:${item.grant.id}`,
      sourceVersion: item.allocation?.version ?? 1,
      benefits,
    },
  ]
}
