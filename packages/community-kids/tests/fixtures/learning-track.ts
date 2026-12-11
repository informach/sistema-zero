import type { LearnerTrackView } from '@sistemazero/core/band-tracks'

export const learningTrack = (): LearnerTrackView => ({
  id: '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3',
  name: 'Minha trilha',
  objective: 'Experimentar uma ideia',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'inventor',
  goals: ['Testar uma regra'],
  done: 1,
  total: 7,
  items: Array.from({ length: 7 }, (_, index) => ({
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
  })),
})
