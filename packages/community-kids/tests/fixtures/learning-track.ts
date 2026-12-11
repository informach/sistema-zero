import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'

export const learningTrackItem = (index: number): LearnerTrackItemView => ({
  kind: 'course',
  id: `item-${index}`,
  slug: `curso-${index}`,
  title: `Proposta ${index + 1}`,
  subtitle: null,
  coverImageUrl: null,
  ageBand: 'inventor',
  done: index === 0,
  lessons: { done: index === 0 ? 2 : 0, total: 2 },
  activity: null,
})

export const learningTracks = (band: AgeBand): LearnerTracksView => ({
  band: { band, source: 'age', stale: false, classEndsOn: null },
  official: [learningTrack()],
  free: [],
  review: [],
  allAges: [],
  challenges: null,
})

export const learningTrack = (): LearnerTrackView => ({
  id: '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3',
  name: 'Minha trilha',
  objective: 'Experimentar uma ideia',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'inventor',
  goals: ['Testar uma regra'],
  done: 1,
  total: 7,
  items: Array.from({ length: 7 }, (_, index) => learningTrackItem(index)),
})
