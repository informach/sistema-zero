import {
  ADULT_LEARNER_AGE_BAND,
  type LearnerAgeBandView,
  previousAgeBand,
  UNKNOWN_LEARNER_AGE_BAND,
} from '@sistemazero/core/age-bands'
import {
  type BandTrackAudience,
  bandTrackChestPrize,
  type LearnerChallengeItemView,
  type LearnerTrackChestView,
  type LearnerTrackItemView,
  type LearnerTrackLibraryView,
  type LearnerTracksView,
  type LearnerTrackView,
  learnerTrackSections,
} from '@sistemazero/core/band-tracks'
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

/** Quem aprende, já conferido pela autoridade da sessão. */
type TrackLearner =
  | { readonly kind: 'learner_profile'; readonly profileId: string }
  | { readonly kind: 'adult_account'; readonly accountId: string }

/** A etapa biblioteca está feita quando todas as atividades dela (as visíveis) estão feitas. */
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

/**
 * O baú da etapa (Marco B, B4): a soma dos baús das unidades do curso. Aberto com todos abertos;
 * pronto quando o curso terminou e falta abrir algum; senão fechado. O valor é o dos que faltam
 * (ou o de todos, quando já está aberto).
 */
export function courseChestView(
  units: { units: number; opened: number },
  finished: boolean,
): LearnerTrackChestView {
  const pending = Math.max(0, units.units - units.opened)
  const count = pending === 0 ? units.units : pending
  return {
    state: pending === 0 ? 'aberto' : finished ? 'pronto' : 'fechado',
    xp: count * XP_VALUES.UNIT_COMPLETE,
    coins: count * COIN_VALUES.UNIT_COMPLETE,
  }
}

/** O baú do fim da trilha: pronto quando todas as etapas estão feitas. */
export function trackChestView(
  track: Pick<PublishedBandTrack, 'ageBand' | 'chest'>,
  opened: boolean,
  done: number,
  total: number,
): LearnerTrackChestView {
  const prize = bandTrackChestPrize(track.ageBand, track.chest)
  return {
    state: opened ? 'aberto' : total > 0 && done >= total ? 'pronto' : 'fechado',
    ...prize,
  }
}

/** A folga entre o fim da leitura da faixa e o fim da janela da sessão. */
const BAND_WINDOW_MARGIN_MS = 300

const notFound = () => new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')

interface Reading {
  readonly view: LearnerTracksView
  readonly challengeTracks: readonly PublishedBandTrack[]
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
      bands: Pick<LearnerBandService, 'ofProfiles'>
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
      return await this.profileBand(learner.profileId, deadline.signal)
    } finally {
      clearTimeout(timer)
    }
  }

  private async profileBand(profileId: string, signal?: AbortSignal): Promise<LearnerAgeBandView> {
    const views = await this.deps.bands.ofProfiles([profileId], signal ? { signal } : {})
    return views.get(profileId.toLowerCase()) ?? UNKNOWN_LEARNER_AGE_BAND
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
      // Marco B (B4): os baús das unidades dos cursos (só no Kids).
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
      chestOf: (item: OpenableTrackItem): LearnerTrackChestView | null => {
        if (item.kind !== 'course') return null
        const units = chests.get(item.id)
        if (!units || units.units === 0) return null
        const lesson = lessons.get(item.id)
        const finished =
          courses.has(item.id) ||
          (lesson !== undefined && lesson.total > 0 && lesson.done >= lesson.total)
        return courseChestView(units, finished)
      },
      lessonsOf: (item: OpenableTrackItem) =>
        item.kind === 'course' ? (lessons.get(item.id) ?? { done: 0, total: 0 }) : null,
    }
  }

  private async read(actor: LearningDeliveryActor, session: CourseSession): Promise<Reading> {
    const source = await this.current(actor)
    const learner: TrackLearner =
      source.identity.kind === 'learner_profile'
        ? { kind: 'learner_profile', profileId: source.identity.profileId }
        : { kind: 'adult_account', accountId: source.identity.accountId }
    return this.compose(learner, this.band(learner, source), session, () => source.assertCurrent())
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
  ): Promise<Reading> {
    const audience: BandTrackAudience = learner.kind === 'learner_profile' ? 'kids' : 'adult'
    const serves = (item: OpenableTrackItem) =>
      item.distribution === null || courseServesSession(item.distribution, session)
    const onlyServed = (track: PublishedBandTrack): PublishedBandTrack => ({
      ...track,
      items: track.items.filter(serves),
    })
    const [band, published, allAgesRaw] = await Promise.all([
      bandRead,
      this.deps.reader.published(audience),
      this.deps.reader.allAgesCourses(audience),
    ])
    const sections = learnerTrackSections(band.band, published)
    const byId = new Map(published.map((track) => [track.id, onlyServed(track)]))
    const pick = (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const track = byId.get(id)
        return track && track.items.length > 0 ? [track] : []
      })
    const official = pick(sections.official)
    const free = pick(sections.free)
    const review = pick(sections.review)
    // A trilha desafio: as seguintes das oficiais, na ordem delas, só as da faixa seguinte à da
    // pessoa (uma trilha seguinte fora dessa regra não entra).
    const fetched = new Map(
      (await this.deps.reader.byIds(sections.challengeFrom, audience)).map((track) => [
        track.id,
        onlyServed(track),
      ]),
    )
    const challengeTracks = sections.challengeFrom.flatMap((id) => {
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
    const { isDone, activityDone, lessonsOf, chestOf } = await this.done(learner, audience, [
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
        coverImageUrl: item.coverImageUrl,
        ageBand: item.ageBand,
        ...(classifications.length > 0 ? { pedagogicalClassifications: classifications } : {}),
        done: isDone(item),
        lessons: lessonsOf(item),
        activity: item.activity,
        ...(item.kind === 'library' && item.library
          ? { library: libraryView(item.library, activityDone) }
          : {}),
        ...(() => {
          const chest = chestOf(item)
          return chest ? { chest } : {}
        })(),
      }
    }
    // Marco B (B4): o baú do fim de cada trilha que a criança vê (aberto pelo ledger).
    const opened =
      learner.kind === 'learner_profile' && this.deps.reader.openedTrackChests
        ? await this.deps.reader.openedTrackChests(
            learner.profileId,
            audience,
            [...official, ...free, ...review].map((track) => track.id),
          )
        : null
    assertCurrent()
    const trackView = (track: PublishedBandTrack): LearnerTrackView => {
      const items = track.items.map(itemView)
      const done = items.filter((item) => item.done).length
      return {
        ...(opened
          ? { chest: trackChestView(track, opened.has(track.id), done, items.length) }
          : {}),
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
    return {
      view: {
        band,
        official: official.map(trackView),
        challenges:
          challenges.length > 0 && challengeBand
            ? { band: challengeBand, items: challenges }
            : null,
        free: free.map(trackView),
        allAges: allAges.map(itemView),
        review: review.map(trackView),
      },
      challengeTracks,
    }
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
        this.profileBand(profileId, options.signal),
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
    const { view, challengeTracks } = await this.read(actor, session)
    const id = trackId.toLowerCase()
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
