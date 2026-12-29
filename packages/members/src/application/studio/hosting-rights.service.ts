import { resolveHostedPlayRule } from '@sistemazero/core/multiplayer/hosted-play'
import {
  type HostingRights,
  HostingRightsRequestSchema,
  type HostingRightsResponse,
  type HostingRightsSource,
} from '@sistemazero/core/multiplayer/hosting-rights'
import {
  STUDIO_CONSULT_CONTINUITY_MS,
  STUDIO_EDIT_CONTINUITY_MS,
} from '../../domain/creations/studio-work-continuity'
import {
  type HostedPlayService,
  HostedPlayUnavailableError,
  type SourcedRightsInterval,
} from './hosted-play.service'

/**
 * MP-47 e MP-48 (28/12/2026): o direito de abrir salas de um autor, RESOLVIDO aqui, para as telas
 * de quem cuida (o cartão das salas da criança no Família e o Admin). Pergunta S2S do Multiplayer
 * (`HOSTING_RIGHTS_PATH`, o mesmo token da `hosting-decision`).
 *
 * A conta é a da regra da MP-11 (Passo 2), a mesma do jogo hospedado e da continuidade do projeto:
 * `T` é o fim da última fonte do escopo do Estúdio Completo deste sujeito; depois de `T`, salvar o
 * projeto que já existia vai até `T + 30 dias` e abrir até `T + 90` (`studio-work-continuity`).
 * As fontes saem só com o tipo. O registro ou as fontes fora do ar: `HostedPlayUnavailableError`,
 * nunca "sem fonte".
 */
export class HostingRightsService {
  constructor(
    private readonly deps: {
      hostedPlay: Pick<HostedPlayService, 'sourcedIntervalsOf'>
      /** O registro dos perfis Kids (perfil → conta), o mesmo do jogo hospedado. */
      kidsRegistry: {
        owners(
          ids: readonly string[],
        ): Promise<readonly { userId: string; accountId: string | null }[]>
      }
      clock: () => Date
    },
  ) {}

  async answer(raw: unknown): Promise<HostingRightsResponse> {
    const request = HostingRightsRequestSchema.parse(raw)
    const profileId = request.profileId.toLowerCase()
    let owners: readonly { userId: string; accountId: string | null }[]
    try {
      owners = await this.deps.kidsRegistry.owners([profileId])
    } catch {
      throw new HostedPlayUnavailableError()
    }
    const registered = owners.find((owner) => owner.userId.toLowerCase() === profileId)
    const none = { audience: request.audience, profileId, rights: { state: 'none' as const } }
    // Na criança, a conta é a do registro; perfil fora do registro não tem fonte. No adulto, a
    // conta é o próprio id, e um id que o registro conhece como perfil infantil não é conta adulta
    // (MP-10): sem fonte, como no jogo hospedado.
    let accountId: string
    if (request.audience === 'kids') {
      if (!registered?.accountId) return none
      accountId = registered.accountId.toLowerCase()
    } else {
      if (registered) return none
      accountId = profileId
    }
    const now = this.deps.clock()
    const sourced = await this.deps.hostedPlay.sourcedIntervalsOf(
      request.audience,
      profileId,
      accountId,
      now,
    )
    return { audience: request.audience, profileId, rights: hostingRightsOf(sourced, now) }
  }
}

const unique = (sources: readonly HostingRightsSource[]): HostingRightsSource[] => [
  ...new Set(sources),
]

/**
 * O direito pela regra da MP-11: coberto agora (o fim e as fontes que valem agora), acabado (T,
 * as carências e as fontes que terminaram em T) ou sem fonte nenhuma. Nenhum prazo é inventado.
 */
export function hostingRightsOf(
  sourced: readonly SourcedRightsInterval[],
  now: Date,
): HostingRights {
  const rule = resolveHostedPlayRule({
    now: now.toISOString(),
    intervals: sourced.map((item) => item.interval),
  })
  const at = now.getTime()
  if (rule.state === 'covered') {
    const current = sourced.filter(
      ({ interval }) =>
        Date.parse(interval.startsAt) <= at &&
        (interval.endsAt === null || Date.parse(interval.endsAt) > at),
    )
    const sources = unique((current.length ? current : sourced).map((item) => item.source))
    if (!sources.length) return { state: 'none' }
    return { state: 'covered', accessEnd: rule.rightsEnd, sources }
  }
  if (rule.rightsEnd === null) return { state: 'none' }
  const end = Date.parse(rule.rightsEnd)
  return {
    state: 'ended',
    endedAt: rule.rightsEnd,
    saveUntil: new Date(end + STUDIO_EDIT_CONTINUITY_MS).toISOString(),
    openUntil: new Date(end + STUDIO_CONSULT_CONTINUITY_MS).toISOString(),
    sources: unique(
      sourced
        .filter(({ interval }) => interval.endsAt !== null && Date.parse(interval.endsAt) === end)
        .map((item) => item.source),
    ),
  }
}
