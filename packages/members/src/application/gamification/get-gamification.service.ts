import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { KidsJourneyStaffPreview, KidsJourneyView } from '@sistemazero/core/journey'
import type { CourseAudience } from '../../domain/course/course'
import { BADGE_SLUGS, HIDDEN_UNTIL_UNLOCKED_BADGES } from '../../domain/gamification/badges'
import { effectiveStreak, localDateSaoPaulo } from '../../domain/gamification/gamification'
import { computeStudentLevel } from '../../domain/gamification/levels'
import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import {
  type GamificationRepository,
  MAX_STREAK_FREEZES,
} from '../../domain/ports/gamification-repository.port'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type { KidsJourneyProfilesService } from '../kids-journey/kids-journey-profiles.service'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import { creatorStudentLevel, kidsStudentLevel } from '../kids-journey/kids-student-level'
import type { GamificationMeView } from '../mappers/views'
import type { ParentControlsService } from '../parent-controls/parent-controls.service'
import type { SchoolZappyService } from '../school-access/school-zappy.service'
import { type FamilyTierReader, outsideRankingByFamilyTier } from './general-ranking-access'

/**
 * Perfil de gamificação do aluno NA VITRINE pedida (XP/streak/badges são
 * segregados por audiência — `?audience=`, default `adult` como nas listagens).
 * Kids exige registro e política persistida; perfil ausente é indisponível. Estatísticas de
 * atividade sem XP seguem zero, sem fabricar posto/conquista. O streak devolvido é o
 * de EXIBIÇÃO (0 quando quebrado) — o valor cru persiste e recomeça na próxima
 * atividade. `withRanking` → inclui a colocação no ranking de XP da MESMA
 * vitrine (cálculo extra — só a página de perfil pede).
 */
export class GetGamificationService {
  constructor(
    private readonly repo: Pick<
      GamificationRepository,
      | 'getProfile'
      | 'listBadges'
      | 'getRanking'
      | 'listQualifyingJourneySlots'
      | 'getStudioUnlockRevision'
      | 'hasActiveAudienceAccess'
    >,
    private readonly clock: () => Date,
    private readonly kidsJourney: Pick<KidsJourneyQueryService, 'get' | 'staffPreview'>,
    private readonly kidsProfiles: Pick<KidsJourneyProfilesService, 'getMany'> | undefined,
    private readonly adultJourney?: Pick<AdultJourneyService, 'get'>,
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
    if (captured.audience !== 'kids') return this.read(userId, accountId, captured, null)
    // `privileged` here is the team preview already admitted by the HTTP boundary
    // (`resolveKidsStaffPreviewActor`): the staff account or a profile of the staff's OWN
    // account, never a support session. XP/streak/badges still come from `userId` (the profile).
    if (captured.privileged && accountId !== null) {
      const preview = await this.kidsJourney.staffPreview()
      return this.read(userId, accountId, captured, null, preview)
    }
    // Uma falha ao ler as chaves dos pais derruba a leitura inteira: liberar a IA sem saber se
    // os pais a desligaram seria pior do que a tela pedir para tentar de novo.
    const kids = await this.kidsJourney.get({ userId, accountId }),
      controls = await (this.parentControls?.forChild(userId) ?? null),
      // E6: a regra do Zappy da escola. A falha ao ler fica DENTRO dela (`indisponivel`, desligada).
      school = await (this.schoolZappy?.control(userId) ?? null)
    const view = await this.read(userId, accountId, captured, kids)
    // As conquistas da Jornada ficam como são (o Zappy conquistado continua conquistado); quem
    // usa IA confere `parentControls.aiChat` e `schoolControls.aiChat` (BFF e telas) e o servidor
    // confere de novo.
    return {
      ...view,
      ...(controls ? { parentControls: controls } : {}),
      ...(school ? { schoolControls: school } : {}),
    }
  }

  /** Admin route has already authorized inspection; the profile owner comes from Members registry. */
  async inspect(inputUserId: string, audience: CourseAudience): Promise<GamificationMeView> {
    const userId = audience === 'kids' ? IdentityUuidSchema.parse(inputUserId) : inputUserId
    if (audience !== 'kids') return this.read(userId, userId, { audience }, null)
    if (!this.kidsProfiles) throw new KidsJourneyUnavailableError()
    const kids = (await this.kidsProfiles.getMany([userId])).get(userId)
    if (!kids) throw new KidsJourneyUnavailableError()
    // Ranking is deliberately absent: no account identity is fabricated for this inspection.
    return this.read(userId, null, { audience }, kids)
  }

  private async read(
    userId: string,
    accountId: string | null,
    opts: { audience: CourseAudience; withRanking?: boolean; privileged?: boolean },
    kids: KidsJourneyView | null,
    preview?: KidsJourneyStaffPreview,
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
      qualifying =
        opts.audience === 'adult'
          ? await this.repo.listQualifyingJourneySlots(userId, 'adult')
          : null,
      studioUnlockRevision =
        opts.audience === 'kids'
          ? await this.repo.getStudioUnlockRevision(userId, opts.audience).catch(() => null)
          : null,
      journey =
        opts.audience === 'adult' ? await this.adultJourney?.get(userId, opts.privileged) : null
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
    const unlockedBySlug = new Map(badges.map((b) => [b.badgeSlug, b.unlockedAt]))
    const onVacation =
      profile?.vacationFrom != null &&
      profile?.vacationTo != null &&
      today >= profile.vacationFrom &&
      today <= profile.vacationTo
    return {
      xp: profile?.xp ?? 0,
      // Equipe (passe livre) = moedas virtuais ilimitadas: a UI mostra ∞ (o saldo real fica 0).
      coins: {
        balance: profile?.coinBalance ?? 0,
        ...(opts.privileged ? { unlimited: true } : {}),
      },
      streak: {
        current: profile
          ? effectiveStreak(
              {
                streakCurrent: profile.streakCurrent,
                streakBest: profile.streakBest,
                lastActivityDate: profile.lastActivityDate,
                // Projeta o freeze GRÁTIS prestes a ser concedido na 1ª atividade do
                // mês (clamp no teto, igual ao `award`): senão o display mostra
                // "streak 0/quebrado" na 1ª lacuna do mês que a próxima atividade
                // ainda cobriria — culpando à toa num sistema guilt-free.
                freezes: Math.min(
                  MAX_STREAK_FREEZES,
                  profile.streakFreezes +
                    (profile.freezeGrantedMonth !== today.slice(0, 7) ? 1 : 0),
                ),
                vacationFrom: profile.vacationFrom,
                vacationTo: profile.vacationTo,
              },
              today,
            )
          : 0,
        best: profile?.streakBest ?? 0,
        activeToday: profile?.lastActivityDate === today,
        // Contrato guilt-free: a UI mostra "protegido"/"de férias" sem nunca culpar.
        freezesAvailable: profile?.streakFreezes ?? 0,
        onVacation,
        vacationUntil: onVacation ? (profile?.vacationTo ?? null) : null,
      },
      // As conquistas das oficinas ao vivo só aparecem depois de ganhas (não se divulgam).
      badges: BADGE_SLUGS.filter(
        (slug) => !HIDDEN_UNTIL_UNLOCKED_BADGES.has(slug) || unlockedBySlug.has(slug),
      ).map((slug) => ({
        slug,
        unlockedAt: unlockedBySlug.get(slug)?.toISOString() ?? null,
      })),
      level: kids
        ? kidsStudentLevel(kids)
        : journey?.curriculum
          ? creatorStudentLevel(journey.curriculum)
          : qualifying
            ? computeStudentLevel(qualifying)
            : null,
      ...(kids ? { kidsJourney: kids } : {}),
      ...(preview ? { kidsPreview: preview } : {}),
      ...(journey ? { journey } : {}),
      ...(studioUnlockRevision ? { studioUnlockRevision } : {}),
      ...(ranking ? { ranking } : {}),
      ...(rankingNotInPlan ? { rankingNotInPlan: true as const } : {}),
    }
  }
}
