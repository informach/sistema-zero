import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CourseAudience } from '../../domain/course/course'
import { BADGE_SLUGS, HIDDEN_UNTIL_UNLOCKED_BADGES } from '../../domain/gamification/badges'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { KidsJourneyOwner } from '../../domain/ports/kids-journey-repository.port'
import type { GamificationMeView } from '../mappers/views'
import type { ParentControlsService } from '../parent-controls/parent-controls.service'
import type { SchoolZappyService } from '../school-access/school-zappy.service'
import { type FamilyTierReader, outsideRankingByFamilyTier } from './general-ranking-access'
import { streakView, weekDaysFrom, weekRange } from './streak-view'

/**
 * O registro dos perfis Kids no members (a linha da admissão): quem lê o perfil confere que ele foi
 * admitido nesta conta. Não autoriza sessão; só evita fabricar o estado de um perfil desconhecido.
 */
export interface KidsProfileRegistry {
  owners(profileIds: readonly string[]): Promise<readonly KidsJourneyOwner[]>
}

/**
 * Perfil de gamificação do aluno NA VITRINE pedida (XP/streak/badges são
 * segregados por audiência — `?audience=`, default `adult` como nas listagens).
 * Kids exige o registro do perfil na conta; perfil ausente é indisponível. Estatísticas de
 * atividade sem XP seguem zero, sem fabricar conquista. Sem posto da Jornada (lote FA no adulto,
 * lote FK na criança): a faixa e as ferramentas vêm em `ageBand` e `tools`. O streak devolvido é o
 * de EXIBIÇÃO (0 quando quebrado) — o valor cru persiste e recomeça na próxima atividade.
 * `withRanking` → inclui a colocação no ranking de XP da MESMA vitrine (cálculo extra — só a página
 * de perfil pede).
 */
export class GetGamificationService {
  constructor(
    private readonly repo: Pick<
      GamificationRepository,
      | 'getProfile'
      | 'listBadges'
      | 'getRanking'
      | 'getStudioUnlockRevision'
      | 'listActivityDates'
      | 'sumXpOnDate'
      | 'hasActiveAudienceAccess'
    >,
    private readonly clock: () => Date,
    private readonly kidsRegistry: KidsProfileRegistry,
    /** Chaves dos pais: sem elas (testes antigos), nada é filtrado. */
    private readonly parentControls?: Pick<ParentControlsService, 'forChild'>,
    /** O degrau da família (lote 12): diz `rankingNotInPlan` quando a posição nunca virá. */
    private readonly familyTier?: FamilyTierReader,
    /** E6: a regra do Zappy da escola, para a criança com vaga numa escola. */
    private readonly schoolZappy?: Pick<SchoolZappyService, 'control'>,
  ) {}

  async execute(
    inputUserId: string,
    inputAccountId: string | null,
    opts: { audience: CourseAudience; withRanking?: boolean; privileged?: boolean },
  ): Promise<GamificationMeView> {
    const captured = { ...opts }
    const userId =
      captured.audience === 'kids' ? IdentityUuidSchema.parse(inputUserId) : inputUserId
    const accountId =
      captured.audience === 'kids'
        ? IdentityUuidSchema.nullable().parse(inputAccountId)
        : IdentityUuidSchema.parse(inputAccountId)
    if (captured.audience !== 'kids') return this.read(userId, accountId, captured)
    // `privileged` here is the team preview already admitted by the HTTP boundary
    // (`resolveKidsStaffPreviewActor`): the staff account or a profile of the staff's OWN
    // account, never a support session. XP/streak/badges still come from `userId` (the profile).
    if (captured.privileged && accountId === userId) return this.read(userId, accountId, captured)
    await this.assertRegistered(userId, accountId)
    // Uma falha ao ler as chaves dos pais derruba a leitura inteira: liberar a IA sem saber se
    // os pais a desligaram seria pior do que a tela pedir para tentar de novo.
    const controls = await (this.parentControls?.forChild(userId) ?? null),
      // E6: a regra do Zappy da escola. A falha ao ler fica DENTRO dela (`indisponivel`, desligada).
      school = await (this.schoolZappy?.control(userId) ?? null)
    const view = await this.read(userId, accountId, captured)
    // Quem usa IA confere `parentControls.aiChat` e `schoolControls.aiChat` (BFF e telas) e o
    // servidor confere de novo.
    return {
      ...view,
      ...(controls ? { parentControls: controls } : {}),
      ...(school ? { schoolControls: school } : {}),
    }
  }

  /** Admin route has already authorized inspection; the profile owner comes from Members registry. */
  async inspect(inputUserId: string, audience: CourseAudience): Promise<GamificationMeView> {
    const userId = audience === 'kids' ? IdentityUuidSchema.parse(inputUserId) : inputUserId
    if (audience !== 'kids') return this.read(userId, userId, { audience })
    await this.assertRegistered(userId)
    // Ranking is deliberately absent: no account identity is fabricated for this inspection.
    return this.read(userId, null, { audience })
  }

  /** O perfil Kids precisa estar no registro (e, com `accountId`, ser desta conta). */
  private async assertRegistered(userId: string, accountId?: string | null) {
    const owner = (await this.kidsRegistry.owners([userId])).find((row) => row.userId === userId)
    if (!owner || (accountId !== undefined && owner.accountId !== accountId))
      throw new KidsJourneyUnavailableError()
  }

  private async read(
    userId: string,
    accountId: string | null,
    opts: { audience: CourseAudience; withRanking?: boolean; privileged?: boolean },
  ): Promise<GamificationMeView> {
    // XP/streak/badges são do PERFIL (`userId`); o ranking precisa da CONTA
    // (`accountId`) para a pertinência à coorte (acesso da conta na audiência).
    // Equipe (privileged) NUNCA ranqueia (só cliente conta): omite o ranking — sem isto,
    // um membro da equipe que TAMBÉM comprou um curso se via ranqueado entre os clientes.
    const now = this.clock()
    const wantsRanking = opts.withRanking && !opts.privileged && accountId !== null
    // Um consumidor transacional rearma seu orçamento imediatamente antes de cada SQL.
    const profile = await this.repo.getProfile(userId, opts.audience),
      badges = await this.repo.listBadges(userId, opts.audience),
      ranking = wantsRanking
        ? await this.repo.getRanking(userId, accountId!, opts.audience, now)
        : null,
      studioUnlockRevision =
        opts.audience === 'kids'
          ? await this.repo.getStudioUnlockRevision(userId, opts.audience).catch(() => null)
          : null
    // Sem posição: se é o degrau da família (a conta só com a instituição e/ou o plano pelo código),
    // a tela do perfil diz que o ranking geral não faz parte deste espaço, sem convite a praticar.
    const rankingAccount = wantsRanking && !ranking ? accountId : null
    const rankingNotInPlan =
      rankingAccount !== null
        ? await outsideRankingByFamilyTier({
            familyTier: this.familyTier,
            accountId: rankingAccount,
            wouldHaveAccess: () =>
              this.repo.hasActiveAudienceAccess(rankingAccount, opts.audience, now, {
                ignoreFamilyTier: true,
              }),
          })
        : false
    const today = localDateSaoPaulo(now)
    // A semana dos dias seguidos (Explorador no Kids; "Seu ritmo" do Início do Família, Mesa da
    // família 15/12/2026): quais dias desta semana tiveram atividade com XP. Vale para os dois
    // públicos. Best-effort: sem a leitura, a tela mostra só o número da sequência.
    const week = weekRange(today)
    const [activeDates, xpToday] = await Promise.all([
      this.repo
        .listActivityDates(userId, opts.audience, week.monday, week.sunday)
        .catch(() => null),
      // O XP de hoje (a meta do dia do Inventor), só no Kids. Best-effort como a semana.
      opts.audience === 'kids'
        ? this.repo.sumXpOnDate(userId, opts.audience, today).catch(() => null)
        : null,
    ])
    const unlockedBySlug = new Map(badges.map((b) => [b.badgeSlug, b.unlockedAt]))
    return {
      xp: profile?.xp ?? 0,
      // Equipe (passe livre) = moedas virtuais ilimitadas: a UI mostra ∞ (o saldo real fica 0).
      coins: {
        balance: profile?.coinBalance ?? 0,
        ...(opts.privileged ? { unlimited: true } : {}),
      },
      streak: {
        ...streakView(profile, today),
        ...(activeDates ? { weekDays: weekDaysFrom(today, activeDates) } : {}),
        ...(xpToday !== null ? { xpToday } : {}),
      },
      // As conquistas das oficinas ao vivo só aparecem depois de ganhas (não se divulgam).
      badges: BADGE_SLUGS.filter(
        (slug) => !HIDDEN_UNTIL_UNLOCKED_BADGES.has(slug) || unlockedBySlug.has(slug),
      ).map((slug) => ({
        slug,
        unlockedAt: unlockedBySlug.get(slug)?.toISOString() ?? null,
      })),
      ...(studioUnlockRevision ? { studioUnlockRevision } : {}),
      ...(ranking ? { ranking } : {}),
      ...(rankingNotInPlan ? { rankingNotInPlan: true as const } : {}),
    }
  }
}
