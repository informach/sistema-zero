import {
  ADULT_LEARNER_AGE_BAND,
  type LearnerAgeBandView,
  previousAgeBand,
} from '@sistemazero/core/age-bands'
import {
  type BandTrackAudience,
  type LearnerChallengeItemView,
  type LearnerTrackItemView,
  type LearnerTracksView,
  type LearnerTrackView,
  learnerTrackSections,
} from '@sistemazero/core/band-tracks'
import {
  BandTrackError,
  type LearnerTrackReader,
  type OpenableTrackItem,
  type PublishedBandTrack,
} from '../../domain/band-tracks/band-tracks'
import type { LearnerBandService } from '../learner-band/learner-band.service'

/** Quem aprende: a criança (perfil) ou o adulto (conta). */
export type TrackLearner =
  | { readonly kind: 'learner_profile'; readonly profileId: string }
  | { readonly kind: 'adult_account'; readonly accountId: string }

const notFound = () => new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')

/**
 * Trilhas por faixa (T6b): o que cada pessoa vê. A faixa vem do `LearnerBandService` (criança: a
 * efetiva; adulto: Realizador); a regra de onde cada trilha aparece é a do core
 * (`learnerTrackSections`); só os itens que a pessoa pode abrir aparecem, com o progresso de cada um
 * (um curso, um progresso: concluído em todas as trilhas).
 */
export class LearnerTracksService {
  constructor(
    private readonly deps: {
      reader: LearnerTrackReader
      bands: Pick<LearnerBandService, 'ofProfiles'>
    },
  ) {}

  private async band(learner: TrackLearner): Promise<LearnerAgeBandView> {
    if (learner.kind === 'adult_account') return ADULT_LEARNER_AGE_BAND
    const views = await this.deps.bands.ofProfiles([learner.profileId])
    return (
      views.get(learner.profileId.toLowerCase()) ?? {
        band: null,
        source: 'none',
        classEndsOn: null,
        stale: true,
      }
    )
  }

  private audience(learner: TrackLearner): BandTrackAudience {
    return learner.kind === 'learner_profile' ? 'kids' : 'adult'
  }

  private async done(learner: TrackLearner, items: readonly OpenableTrackItem[]) {
    const courseIds = [...new Set(items.filter((i) => i.kind === 'course').map((i) => i.id))]
    const activityIds = [...new Set(items.filter((i) => i.kind === 'activity').map((i) => i.id))]
    const userId = learner.kind === 'learner_profile' ? learner.profileId : learner.accountId
    const [courses, activities] = await Promise.all([
      this.deps.reader.completedCourses(userId, courseIds),
      learner.kind === 'learner_profile'
        ? this.deps.reader.completedActivities(learner.profileId, activityIds)
        : Promise.resolve(new Set<string>()),
    ])
    return (item: OpenableTrackItem) =>
      item.kind === 'course' ? courses.has(item.id) : activities.has(item.id)
  }

  async forLearner(learner: TrackLearner): Promise<LearnerTracksView> {
    const band = await this.band(learner)
    const audience = this.audience(learner)
    const [published, allAges] = await Promise.all([
      this.deps.reader.published(audience),
      this.deps.reader.allAgesCourses(audience),
    ])
    const sections = learnerTrackSections(band.band, published)
    const challengeTracks = await this.deps.reader.byIds(sections.challengeFrom, audience)
    const challengeItems = challengeTracks.flatMap((track) =>
      track.items.filter((item) => item.challenge).map((item) => ({ track, item })),
    )
    const byId = new Map(published.map((track) => [track.id, track]))
    const pick = (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const track = byId.get(id)
        return track && track.items.length > 0 ? [track] : []
      })
    const official = pick(sections.official)
    const free = pick(sections.free)
    const review = pick(sections.review)
    const isDone = await this.done(learner, [
      ...[...official, ...free, ...review].flatMap((track) => track.items),
      ...challengeItems.map(({ item }) => item),
      ...allAges,
    ])
    const itemView = (item: OpenableTrackItem): LearnerTrackItemView => ({
      kind: item.kind,
      id: item.id,
      slug: item.slug,
      title: item.title,
      coverImageUrl: item.coverImageUrl,
      ageBand: item.ageBand,
      done: isDone(item),
    })
    const trackView = (track: PublishedBandTrack): LearnerTrackView => {
      const items = track.items.map(itemView)
      return {
        id: track.id,
        name: track.name,
        objective: track.objective,
        areaSlug: track.areaSlug,
        ageBand: track.ageBand,
        goals: track.goals,
        items,
        done: items.filter((item) => item.done).length,
        total: items.length,
      }
    }
    const challenges: LearnerChallengeItemView[] = challengeItems.map(({ track, item }) => ({
      ...itemView(item),
      trackId: track.id,
      trackName: track.name,
    }))
    const nextBand = challengeTracks[0]?.ageBand ?? null
    // Os cursos "para todas as idades" que já estão numa trilha livre não se repetem.
    const inFree = new Set(free.flatMap((track) => track.items.map((item) => item.id)))
    return {
      band,
      official: official.map(trackView),
      challenges:
        challenges.length > 0 && nextBand && previousAgeBand(nextBand) === band.band
          ? { band: nextBand, items: challenges }
          : null,
      free: free.map(trackView),
      allAges: allAges.filter((course) => !inFree.has(course.id)).map(itemView),
      review: review.map(trackView),
    }
  }

  /** Uma trilha, se ela aparece para a pessoa (oficial, livre, para relembrar ou de desafio). */
  async track(learner: TrackLearner, trackId: string): Promise<LearnerTrackView> {
    const view = await this.forLearner(learner)
    const id = trackId.toLowerCase()
    const found = [...view.official, ...view.free, ...view.review].find((track) => track.id === id)
    if (found) return found
    // A trilha de onde vem o desafio: só os itens marcados como desafio.
    const challenge = view.challenges?.items.filter((item) => item.trackId === id) ?? []
    if (challenge.length === 0) throw notFound()
    const first = challenge[0] as LearnerChallengeItemView
    const [source] = await this.deps.reader.byIds([id], this.audience(learner))
    return {
      id,
      name: first.trackName,
      objective: source?.objective ?? '',
      areaSlug: source?.areaSlug ?? null,
      ageBand: source?.ageBand ?? null,
      goals: source?.goals ?? [],
      items: challenge.map(({ trackId: _trackId, trackName: _trackName, ...item }) => item),
      done: challenge.filter((item) => item.done).length,
      total: challenge.length,
    }
  }
}
