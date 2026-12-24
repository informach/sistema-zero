import { DomainError } from '@sistemazero/core/errors'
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
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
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
 * MP-26: a autorização comum de todo player hospedado de um jogo individual do Mural.
 *
 * - Visível e dono: o post visível no Hub (a mesma fonte do `/jogar`) e a conta do autor. Post
 *   antigo de criança sem a conta guardada: a conta vem do registro do perfil (a linha da
 *   admissão). Conta do post divergente do registro, ou perfil fora do registro: dono NÃO
 *   comprovado (`unresolved`), sem adivinhar.
 * - As fontes do autor: as matrículas da conta (qualquer estado, menos a pendente) e, na criança,
 *   as licenças confirmadas do próprio perfil (modelo novo). Fontes independentes continuam
 *   independentes; a conta é a de `resolveHostedPlayRule` (T + 12 meses de calendário).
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
    if (audience === 'adult') {
      // No adulto, o perfil é a própria conta.
      const accountId = posted ?? authorId
      return {
        visible: true,
        authorId,
        accountId,
        ownership: accountId === authorId ? 'verified' : 'unresolved',
      }
    }
    let owners: readonly { userId: string; accountId: string | null }[]
    try {
      owners = await this.deps.kidsRegistry.owners([authorId])
    } catch {
      throw new HostedPlayUnavailableError()
    }
    const registered = owners.find((owner) => owner.userId.toLowerCase() === authorId)
    const accountId = registered?.accountId?.toLowerCase() ?? null
    return {
      visible: true,
      authorId,
      accountId: accountId ?? posted,
      ownership:
        accountId !== null && (posted === null || posted === accountId) ? 'verified' : 'unresolved',
    }
  }

  /** As fontes do autor como a regra as lê (a prévia da MP-28 mostra cada uma). */
  async intervalsOf(
    audience: 'kids' | 'adult',
    authorId: string,
    accountId: string,
    now: Date,
  ): Promise<RightsInterval[]> {
    let entitlements: EntitlementState[]
    let evidence: readonly GrantEvidence[] = []
    try {
      entitlements = (await this.deps.entitlements.listByUserId(accountId)).map((entry) =>
        entry.toSnapshot(),
      )
      if (audience === 'kids') evidence = await this.deps.profileEvidence(authorId)
    } catch {
      throw new HostedPlayUnavailableError()
    }
    return [
      ...entitlements.flatMap((entry) => entitlementInterval(entry, now)),
      ...evidence.flatMap((item) => evidenceInterval(item)),
    ]
  }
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
