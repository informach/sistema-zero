import { ParentDashboardSchema } from '../../src/family-identity/parent-dashboard'

export function parentDashboardFixture(profileId: string) {
  return ParentDashboardSchema.parse({
    schemaVersion: 2,
    profileId,
    band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    tracks: {
      state: 'read',
      items: [
        {
          id: '7d1f0c2a-5b3e-4c8d-9a6f-2e4b8c1d3f50',
          name: 'Criação de Jogos · Explorador',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'explorador',
          done: 3,
          total: 8,
          next: 'A Chave do Farol',
        },
      ],
      challenges: { band: 'construtor', done: 0, total: 2 },
    },
    gamification: { state: 'not_recorded' },
    counts: { badges: 0, coursesInProgress: 0, coursesCompleted: 0, submissions: 0 },
    week: {
      xpEarned: 0,
      lessonsCompleted: 0,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: { week: [], month: [], highlight: null },
    learningTopics: [],
    limits: { skills: false, topics: false },
  })
}
