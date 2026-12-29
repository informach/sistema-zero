import {
  ADULT_LEARNER_AGE_BAND,
  type AgeBand,
  type LearnerAgeBandView,
  nextAgeBand,
  previousAgeBand,
} from '@sistemazero/core/age-bands'
import {
  type BandTrackAudience,
  type BandTrackChest,
  bandTrackChestPrize,
  bandTrackUnitDefaultTitle,
  type LearnerChallengeItemView,
  type LearnerTrackChestView,
  type LearnerTrackItemView,
  type LearnerTrackLibraryView,
  type LearnerTracksView,
  type LearnerTrackUnitView,
  type LearnerTrackView,
  learnerTrackSections,
} from '@sistemazero/core/band-tracks'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import { toLearnerPedagogicalClassifications } from '@sistemazero/core/learning-difficulty'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import {
  BandTrackError,
  type LearnerTrackReader,
  type OpenableTrackItem,
  type PublishedBandTrack,
} from '../../domain/band-tracks/band-tracks'
import { type CourseSession, courseServesSession } from '../../domain/course/course-distribution'
import { COIN_VALUES } from '../../domain/gamification/coins'
import { XP_VALUES } from '../../domain/gamification/gamification'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import { canonicalJson } from '../../domain/shared/stable-json'
import type { LearnerBandService } from '../learner-band/learner-band.service'
import { type JourneyAccess, visibleJourney } from './archived-journey'

/** Quem aprende, já conferido pela autoridade da sessão. */
type TrackLearner =
  | { readonly kind: 'learner_profile'; readonly profileId: string }
  | { readonly kind: 'adult_account'; readonly accountId: string }

function libraryDone(item: OpenableTrackItem, activities: ReadonlySet<string>): boolean {
  const list = item.library?.activities ?? []
  return list.length > 0 && list.every((activity) => activities.has(activity.id))
}

function libraryView(
  library: NonNullable<OpenableTrackItem['library']>,
  activityDone: (activityId: string) => boolean,
): LearnerTrackLibraryView {
  const activities = library.activities.map((activity) => ({
    id: activity.id,
    title: activity.title,
    revisionId: activity.revisionId,
    done: activityDone(activity.id),
  }))
  return {
    libraryId: library.libraryId,
    activities,
    done: activities.filter((activity) => activity.done).length,
    total: activities.length,
  }
}

/** Uma unidade da trilha com os itens que a pessoa vê nela (Marco B, B5). */
export interface TrackUnitGroup {
  /** O id da unidade; na "Unidade 1" implícita (a trilha sem unidades), o da trilha. */
  readonly id: string
  readonly title: string
  readonly chest: BandTrackChest | null
  readonly items: readonly OpenableTrackItem[]
  /** O resumo e a animação da unidade (Marco B, B6); `null` na implícita. */
  readonly summary: string | null
  readonly animation: ModuleAnimation | null
}

/**
 * As unidades da trilha com os itens de cada uma, em ordem (Marco B, B5). Item sem unidade (ou de
 * unidade que não existe mais) fica na primeira; a trilha sem unidades tem uma "Unidade 1"
 * implícita, com o id da trilha. A unidade sem item visível some.
 */
export function trackUnitGroups(
  track: Pick<PublishedBandTrack, 'id' | 'units' | 'items'>,
): TrackUnitGroup[] {
  const units = [...(track.units ?? [])].sort((a, b) => a.position - b.position)
  const groups = (
    units.length > 0
      ? units
      : [{ id: track.id, title: bandTrackUnitDefaultTitle(0), position: 0, chest: null }]
  ).map((unit) => ({
    id: unit.id.toLowerCase(),
    title: unit.title,
    chest: unit.chest,
    summary: 'summary' in unit ? (unit.summary ?? null) : null,
    animation: 'animation' in unit ? (unit.animation ?? null) : null,
    items: [] as OpenableTrackItem[],
  }))
  const first = groups[0]
  for (const item of track.items) {
    const unitId = item.unitId?.toLowerCase()
    const group = groups.find((entry) => entry.id === unitId) ?? first
    group?.items.push(item)
  }
  return groups.filter((group) => group.items.length > 0)
}

/** O que o baú de uma unidade abre (Marco B, B5). */
export interface UnitChestPlan {
  /** Cursos a conferir para o pagamento. Um curso inteiramente pago não reabre transação. */
  readonly courseSlugs: readonly string[]
  /** Os baús de módulo ainda fechados e todos (os cursos da unidade). */
  readonly pendingModules: number
  readonly allModules: number
  /** O prêmio a mais: o que a equipe pôs ou, na unidade sem curso, o padrão da faixa. */
  readonly extra: BandTrackChest | null
}

export function unitChestPlan(
  group: TrackUnitGroup,
  band: AgeBand | null,
  moduleChests: ReadonlyMap<string, { units: number; opened: number }>,
): UnitChestPlan {
  const courses = group.items.filter((item) => item.kind === 'course')
  const courseSlugs = new Set<string>()
  let pendingModules = 0
  let allModules = 0
  for (const course of courses) {
    const modules = moduleChests.get(course.id)
    // Sem a contagem não temos prova de pagamento. Mantemos a conferência do curso.
    if (course.slug && (!modules || modules.opened < modules.units)) courseSlugs.add(course.slug)
    if (!modules) continue
    allModules += modules.units
    pendingModules += Math.max(0, modules.units - modules.opened)
  }
  return {
    courseSlugs: [...courseSlugs],
    pendingModules,
    allModules,
    extra: group.chest ?? (courses.length === 0 ? bandTrackChestPrize(band, null) : null),
  }
}

/**
 * O baú no fim da unidade: aberto (o `track_chest` da unidade no ledger), pronto quando todos os
 * itens dela estão feitos, senão fechado. O valor é a soma dos baús de módulo dos cursos (os que
 * faltam; aberto, todos) mais o prêmio a mais.
 */
export function unitChestView(
  plan: UnitChestPlan,
  opened: boolean,
  done: number,
  count: number,
): LearnerTrackChestView {
  const modules = opened ? plan.allModules : plan.pendingModules
  return {
    state: opened ? 'aberto' : count > 0 && done >= count ? 'pronto' : 'fechado',
    xp: modules * XP_VALUES.UNIT_COMPLETE + (plan.extra?.xp ?? 0),
    coins: modules * COIN_VALUES.UNIT_COMPLETE + (plan.extra?.coins ?? 0),
  }
}

/** A folga entre o fim da leitura da faixa e o fim da janela da sessão. */
const BAND_WINDOW_MARGIN_MS = 300

const notFound = () => new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')

interface Reading {
  readonly view: LearnerTracksView
  readonly challengeTracks: readonly PublishedBandTrack[]
  /** Marco B (B5): o plano do baú de cada unidade (`trilha:unidade`), só no Kids. */
  readonly plans: ReadonlyMap<string, { plan: UnitChestPlan; unit: LearnerTrackUnitView }>
}

/**
 * Trilhas por faixa (T6b): o que cada pessoa vê.
 * - Quem: a sessão própria conferida pela autoridade (`CurrentLearningActorAuthority`, como no
 *   `/gamification/me`); a sessão do responsável, a do crachá e o atendimento em nome de outra
 *   pessoa já são recusados na rota (`ownPersonaActor`).
 * - A faixa: a do `LearnerBandService` (criança: a efetiva, dentro da janela da sessão; adulto:
 *   Realizador). A regra de onde cada trilha aparece é a do core (`learnerTrackSections`).
 * - Só os itens que a pessoa abre: no SQL, o curso no ar, gravado e do público; aqui, a regra de
 *   distribuição da sessão (`courseServesSession`: o app, a cópia da Jornada, o destino Escola).
 * - Progresso no público dela (um curso, um progresso em todas as trilhas).
 */
export class LearnerTracksService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      reader: LearnerTrackReader
      journeyAccess?: JourneyAccess
      bands: Pick<LearnerBandService, 'profileView'>
    },
  ) {}

  private async current(actor: LearningDeliveryActor): Promise<CurrentLearningActorContext> {
    const source = await this.deps.actors.resolve(actor)
    source.assertCurrent()
    if (canonicalJson(source.actor) !== canonicalJson(actor))
      throw new LearningIdentityUnavailableError()
    return source
  }

  private async band(
    learner: TrackLearner,
    source: CurrentLearningActorContext,
  ): Promise<LearnerAgeBandView> {
    if (learner.kind === 'adult_account') return ADULT_LEARNER_AGE_BAND
    const remaining = Math.floor(Date.parse(source.validUntil) - source.assertCurrent())
    // AbortController + clearTimeout (o `AbortSignal.timeout` de fábrica pendura o `bun test`).
    const deadline = new AbortController()
    const timer = setTimeout(() => deadline.abort(), Math.max(1, remaining - BAND_WINDOW_MARGIN_MS))
    try {
      return await this.deps.bands.profileView(learner.profileId, deadline.signal)
    } finally {
      clearTimeout(timer)
    }
  }

  private async done(
    learner: TrackLearner,
    audience: BandTrackAudience,
    items: readonly OpenableTrackItem[],
  ) {
    const courseIds = [...new Set(items.filter((i) => i.kind === 'course').map((i) => i.id))]
    // As atividades soltas e as de dentro das etapas biblioteca (Marco B).
    const activityIds = [
      ...new Set(
        items.flatMap((i) =>
          i.kind === 'activity'
            ? [i.id]
            : i.kind === 'library'
              ? (i.library?.activities ?? []).map((a) => a.id)
              : [],
        ),
      ),
    ]
    const userId = learner.kind === 'learner_profile' ? learner.profileId : learner.accountId
    const kids = learner.kind === 'learner_profile'
    const [courses, activities, lessons, chests] = await Promise.all([
      this.deps.reader.completedCourses(userId, audience, courseIds),
      learner.kind === 'learner_profile'
        ? this.deps.reader.completedActivities(learner.profileId, activityIds)
        : Promise.resolve(new Set<string>()),
      this.deps.reader.courseLessons(userId, audience, courseIds),
      // Marco B (B5): os baús dos módulos dos cursos (só no Kids).
      kids && this.deps.reader.courseUnitChests
        ? this.deps.reader.courseUnitChests(userId, audience, courseIds)
        : Promise.resolve(new Map<string, { units: number; opened: number }>()),
    ])
    return {
      isDone: (item: OpenableTrackItem) =>
        item.kind === 'course'
          ? courses.has(item.id)
          : item.kind === 'library'
            ? libraryDone(item, activities)
            : activities.has(item.id),
      activityDone: (activityId: string) => activities.has(activityId),
      moduleChests: chests,
      lessonsOf: (item: OpenableTrackItem) =>
        item.kind === 'course' ? (lessons.get(item.id) ?? { done: 0, total: 0 }) : null,
    }
  }

  private async read(
    actor: LearningDeliveryActor,
    session: CourseSession,
    trackId?: string,
  ): Promise<Reading> {
    const source = await this.current(actor)
    const learner: TrackLearner =
      source.identity.kind === 'learner_profile'
        ? { kind: 'learner_profile', profileId: source.identity.profileId }
        : { kind: 'adult_account', accountId: source.identity.accountId }
    return this.compose(
      learner,
      this.band(learner, source),
      session,
      () => source.assertCurrent(),
      trackId,
      source,
    )
  }

  /**
   * As trilhas de uma pessoa já conferida (a faixa, as trilhas e o feito de cada item). Quem chama
   * decide a janela (`assertCurrent`): a sessão própria ou a autorização do responsável.
   */
  private async compose(
    learner: TrackLearner,
    bandRead: Promise<LearnerAgeBandView>,
    session: CourseSession,
    assertCurrent: () => void,
    trackId?: string,
    source?: CurrentLearningActorContext,
  ): Promise<Reading> {
    const audience: BandTrackAudience = learner.kind === 'learner_profile' ? 'kids' : 'adult'
    const serves = (item: OpenableTrackItem) =>
      item.distribution === null || courseServesSession(item.distribution, session)
    const onlyServed = (track: PublishedBandTrack): PublishedBandTrack => ({
      ...track,
      items: track.items.filter(serves),
    })
    const { reader, journeyAccess } = this.deps
    const [band, published, allAgesRaw, archive] = await Promise.all([
      bandRead,
      bandRead.then(({ band }) => {
        assertCurrent()
        return this.deps.reader.published(audience, { band, ...(trackId ? { trackId } : {}) })
      }),
      trackId ? [] : this.deps.reader.allAgesCourses(audience),
      source &&
      journeyAccess &&
      reader.archivedJourney &&
      session.app === (audience === 'kids' ? 'kids' : 'familia')
        ? reader
            .archivedJourney(audience, trackId)
            .then((tracks) => visibleJourney(source, journeyAccess, tracks))
        : [],
    ])
    const sections = learnerTrackSections(band.band, published)
    const byId = new Map(published.map((track) => [track.id, onlyServed(track)]))
    const pick = (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const track = byId.get(id)
        return track && track.items.length > 0 ? [track] : []
      })
    const official = pick(sections.official)
    const free = [
      ...pick(sections.free),
      ...archive.map(onlyServed).filter((track) => track.items.length > 0),
    ]
    const review = pick(sections.review)
    // A trilha desafio: as seguintes das oficiais, na ordem delas, só as da faixa seguinte à da
    // pessoa (uma trilha seguinte fora dessa regra não entra).
    const next = band.band && nextAgeBand(band.band)
    const challengeFrom = sections.challengeFrom.filter((id) => !trackId || trackId === id)
    const fetched = new Map(
      (next && challengeFrom.length
        ? await this.deps.reader.byIds(challengeFrom, audience, next)
        : []
      ).map((track) => [track.id, onlyServed(track)]),
    )
    const challengeTracks = challengeFrom.flatMap((id) => {
      const track = fetched.get(id)
      return track?.ageBand && previousAgeBand(track.ageBand) === band.band ? [track] : []
    })
    const challengeItems = challengeTracks.flatMap((track) =>
      track.items.filter((item) => item.challenge).map((item) => ({ track, item })),
    )
    // "Para todas as idades": o curso que já aparece em alguma trilha visível não se repete.
    const shown = new Set(
      [...official, ...free, ...review].flatMap((track) => track.items.map((item) => item.id)),
    )
    const allAges = allAgesRaw.filter((course) => serves(course) && !shown.has(course.id))
    const { isDone, activityDone, lessonsOf, moduleChests } = await this.done(learner, audience, [
      ...[...official, ...free, ...review].flatMap((track) => track.items),
      ...challengeItems.map(({ item }) => item),
      ...allAges,
    ])
    assertCurrent()
    const itemView = (item: OpenableTrackItem): LearnerTrackItemView => {
      const classifications = toLearnerPedagogicalClassifications(
        item.pedagogicalClassifications,
        band.band,
      )
      return {
        kind: item.kind,
        id: item.id,
        slug: item.slug,
        title: item.title,
        subtitle: item.subtitle,
        ...(item.trailBadge ? { trailBadge: item.trailBadge } : {}),
        coverImageUrl: item.coverImageUrl,
        // Quem apresenta: só o adulto, só quando o curso tem (a criança lê como antes).
        ...(audience === 'adult' && item.presenterName
          ? { presenterName: item.presenterName }
          : {}),
        ageBand: item.ageBand,
        ...(classifications.length > 0 ? { pedagogicalClassifications: classifications } : {}),
        done: isDone(item),
        lessons: lessonsOf(item),
        activity: item.activity,
        ...(item.kind === 'library' && item.library
          ? { library: libraryView(item.library, activityDone) }
          : {}),
      }
    }
    // Marco B (B5): as unidades de cada trilha e o baú aberto de cada unidade (pelo ledger).
    const groupsOf = new Map(
      [...official, ...free, ...review].map((track) => [track.id, trackUnitGroups(track)]),
    )
    const opened =
      learner.kind === 'learner_profile' && this.deps.reader.openedTrackChests
        ? await this.deps.reader.openedTrackChests(learner.profileId, audience, [
            ...new Set([...groupsOf.values()].flat().map((group) => group.id)),
          ])
        : null
    assertCurrent()
    const plans = new Map<string, { plan: UnitChestPlan; unit: LearnerTrackUnitView }>()
    const trackView = (track: PublishedBandTrack): LearnerTrackView => {
      const groups = groupsOf.get(track.id) ?? trackUnitGroups(track)
      const units: LearnerTrackUnitView[] = []
      const items: LearnerTrackItemView[] = []
      for (const group of groups) {
        const views = group.items.map(itemView)
        const done = views.filter((item) => item.done).length
        if (opened) {
          const plan = unitChestPlan(group, track.ageBand, moduleChests)
          const unit: LearnerTrackUnitView = {
            id: group.id,
            title: group.title,
            start: items.length,
            count: views.length,
            done,
            chest: unitChestView(plan, opened.has(group.id), done, views.length),
            ...(group.summary ? { summary: group.summary } : {}),
            ...(group.animation ? { animation: group.animation } : {}),
          }
          units.push(unit)
          plans.set(`${track.id}:${group.id}`, { plan, unit })
        }
        items.push(...views)
      }
      const done = items.filter((item) => item.done).length
      return {
        ...(opened ? { units } : {}),
        id: track.id,
        name: track.name,
        objective: track.objective,
        areaSlug: track.areaSlug,
        ageBand: track.ageBand,
        goals: track.goals,
        items,
        done,
        total: items.length,
      }
    }
    const challenges: LearnerChallengeItemView[] = challengeItems.map(({ track, item }) => ({
      ...itemView(item),
      trackId: track.id,
      trackName: track.name,
      trackAreaSlug: track.areaSlug,
    }))
    const challengeBand = challengeTracks[0]?.ageBand ?? null
    const officialViews = official.map(trackView)
    const freeViews = free.map(trackView)
    const reviewViews = review.map(trackView)
    return {
      view: {
        band,
        official: officialViews,
        challenges:
          challenges.length > 0 && challengeBand
            ? { band: challengeBand, items: challenges }
            : null,
        free: freeViews,
        allAges: allAges.map(itemView),
        review: reviewViews,
      },
      challengeTracks,
      plans,
    }
  }

  /**
   * Marco B (B5): o baú de uma unidade de uma trilha que a criança vê (oficial, livre ou para
   * relembrar; a trilha desafio não tem baú), com o que ele abre. 404 fora disso.
   */
  async unitChest(
    actor: LearningDeliveryActor,
    session: CourseSession,
    trackId: string,
    unitId: string,
  ): Promise<{ unit: LearnerTrackUnitView; plan: UnitChestPlan }> {
    // Mesmo recorte da página: só as unidades da trilha pedida, sem vitrine ou outras faixas.
    const id = trackId.toLowerCase()
    const { plans } = await this.read(actor, session, id)
    const found = plans.get(`${id}:${unitId.toLowerCase()}`)
    if (!found) throw notFound()
    return found
  }

  async forLearner(
    actor: LearningDeliveryActor,
    session: CourseSession,
  ): Promise<LearnerTracksView> {
    return (await this.read(actor, session)).view
  }

  /**
   * As trilhas de uma criança para o responsável (trilhas por faixa, U2: "faixa e trilhas do
   * filho"). Só depois da autorização de quem chama (`read_progress`, conferida no serviço do
   * resumo), que traz a própria janela. As trilhas são as que a criança vê no Kids.
   */
  async forChild(
    profileId: string,
    options: { signal?: AbortSignal; assertCurrent: () => void },
  ): Promise<LearnerTracksView> {
    const learner: TrackLearner = { kind: 'learner_profile', profileId }
    const session: CourseSession = {
      app: 'kids',
      subjectKind: 'learner_profile',
      schoolStaff: false,
    }
    return (
      await this.compose(
        learner,
        this.deps.bands.profileView(profileId, options.signal),
        session,
        options.assertCurrent,
      )
    ).view
  }

  /** Uma trilha, se ela aparece para a pessoa (oficial, livre, para relembrar ou de desafio). */
  async track(
    actor: LearningDeliveryActor,
    session: CourseSession,
    trackId: string,
  ): Promise<LearnerTrackView> {
    const id = trackId.toLowerCase()
    const { view, challengeTracks } = await this.read(actor, session, id)
    const found = [...view.official, ...view.free, ...view.review].find((track) => track.id === id)
    if (found) return found
    // A trilha de onde vem o desafio: só os itens marcados como desafio.
    const source = challengeTracks.find((track) => track.id === id)
    const items = (view.challenges?.items ?? [])
      .filter((item) => item.trackId === id)
      .map(({ trackId: _trackId, trackName: _trackName, trackAreaSlug: _area, ...item }) => item)
    if (!source || items.length === 0) throw notFound()
    return {
      id,
      name: source.name,
      objective: source.objective,
      areaSlug: source.areaSlug,
      ageBand: source.ageBand,
      goals: source.goals,
      items,
      done: items.filter((item) => item.done).length,
      total: items.length,
    }
  }
}
