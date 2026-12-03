import { ParentDashboardSchema } from '../../src/family-identity/parent-dashboard'

export function parentDashboardFixture(profileId: string) {
  return ParentDashboardSchema.parse({
    schemaVersion: 1,
    profileId,
    journey: {
      policyVersion: 1,
      mode: 'active',
      level: 'coder',
      nextLevel: 'hacker',
      curriculum: null,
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
