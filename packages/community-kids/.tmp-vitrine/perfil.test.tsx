import { mock, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { CATALOG, VIEW } from './dados'

const OUT = process.env.VITRINE_OUT as string
let band: 'explorador' | 'faisca' = 'explorador'
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => { throw new Error('not-found') },
  redirect: (p: string) => { throw new Error(`redirect:${p}`) },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))
mock.module('@/server/session', () => ({ getSession: async () => ({ id: 'k', firstName: 'Raio', activeProfile: { name: band === 'faisca' ? 'Pipoca' : 'Raio Azul' } }) }))
const curso = {
  courseId: '00000000-0000-4000-8000-000000000004', courseSlug: 'a-chave-do-farol', title: 'A Chave do Farol', subtitle: null,
  coverImageUrl: null, level: 'iniciante', track: '2d', careerSlot: 1, journeyRole: 'positioned',
  access: { accessType: 'course', expiresAt: null }, progress: { completedLessons: 2, totalLessons: 4, percent: 50 }, continueLessonId: 'l3',
}
const ok = (body: unknown) => ({ status: 200, body })
const gamification = () => ({
  xp: 4820, coins: { balance: band === 'faisca' ? 45 : 85 }, streak: { current: 12, best: 31, activeToday: true },
  badges: [{ slug: 'track-complete', unlockedAt: '2026-12-01T10:00:00Z' }, { slug: 'first-lesson', unlockedAt: '2026-11-01T10:00:00Z' }],
  level: null, parentControls: { aiChat: true, streak: true, clube: true, ranking: null, dailyLimitMinutes: null, limitWarning: false },
  ageBand: { band, source: 'age', classEndsOn: null, stale: false },
})
mock.module('@/server/members', () => ({
  listMyCourses: async () => ok({ viewMode: 'study', courses: [curso] }),
  getGamificationReadonly: async () => ok(gamification()),
  getMissionsReadonly: async () => ok({
    daily: [
      { slug: 'daily-item-trilha', cadence: 'daily', goalType: 'track_item', target: 1, progress: 0, completed: false, claimed: false, rewardXp: 10, rewardCoins: 10, periodKey: '2026-12-07' },
      { slug: 'daily-quiz', cadence: 'daily', goalType: 'quiz_passed', target: 1, progress: 1, completed: true, claimed: false, rewardXp: 15, rewardCoins: 15, periodKey: '2026-12-07' },
    ],
    weekly: [{ slug: 'weekly-desafio', cadence: 'weekly', goalType: 'challenge_bonus', target: 1, progress: 0, completed: false, claimed: false, rewardXp: 40, rewardCoins: 45, periodKey: 'w:2026-12-07' }],
    monthly: [{ slug: 'monthly-trilha', cadence: 'monthly', goalType: 'track_complete', target: 1, progress: 0, completed: false, claimed: false, rewardXp: 150, rewardCoins: 100, periodKey: 'm:2026-12' }],
  }),
  getAvatarReadonly: async () => ok({ photoUrl: null }),
  checkChallengeAccessReadonly: async () => ok({ access: {} }),
  getChallengeReadonly: async () => null,
  getLeagueReadonly: async () => ok({ tier: 'ouro', weekKey: 'w:2026-12-07', promotionCount: 4, relegationCount: 4, myPosition: 4, entries: [{ position: 4, weeklyXp: 340, isMe: true }] }),
  getRankingReadonly: async () => ok({ items: [], total: 30, limit: 1, nextCursor: null, me: { position: 12, xp: 690, isMe: true, firstName: null, photoUrl: null, levelSlug: null } }),
  bandTracksReadonly: async () => (band === 'faisca' ? { ...VIEW, band: { ...VIEW.band, band: 'faisca' } } : VIEW),
  ageBandsReadonly: async () => CATALOG,
  getStudioUnlocksReadonly: async () => null,
  checkStudioAccessReadonly: async () => null,
}))
mock.module('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }))
mock.module('@/server/hub', () => ({ getMyWallsReadonly: async () => null }))
mock.module('@sistemazero/member-shell/server/live-today', () => ({ loadLiveTodayReadonly: async () => null }))
mock.module('@/server/shell', () => ({ shell: { gateway: {}, hub: { myShowcaseStatsReadonly: async () => null }, auth: { getMyProfileReadonly: async () => ok({ profile: { id: 'k', name: 'Raio Azul', whatsapp: null } }) } } }))
const pagina = (titulo: string, corpo: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="kids.css"><title>${titulo}</title></head><body class="bg-background text-foreground"><main style="max-width:1180px;margin:0 auto">${corpo}</main></body></html>`

test('perfil e ranking', async () => {
  mkdirSync(OUT, { recursive: true })
  const perfil = (await import('../src/app/(app)/perfil/page')).default
  writeFileSync(`${OUT}/perfil.html`, pagina('Perfil', renderToStaticMarkup(await perfil())))
  const { RankingHub } = await import('../src/app/(app)/ranking/ranking-hub')
  const { LeagueBoard } = await import('../src/components/kids/league-board')
  const nomes = ['Duda Pixel', 'Cometa', 'Estrela Rosa', 'Ana', 'Beto', 'Caio', 'Dani', 'Eva', 'Fabi', 'Leo Turbo', 'Nina Nuvem', 'Raio Azul', 'Bia Foguete', 'Tom Tartaruga']
  const divs = ['ouro', 'platina', 'prata', 'bronze']
  const items = nomes.map((n, i) => ({ position: i + 1, xp: 1320 - i * 45, isMe: n === 'Raio Azul', firstName: n, photoUrl: null, division: divs[i % 4] }))
  const header = '<div><p class="font-extrabold text-primary text-xs uppercase tracking-[0.14em]">Placar da faixa Explorador</p><h1 class="sz-display text-4xl">Ranking dos Criadores</h1></div>'
  writeFileSync(`${OUT}/ranking.html`, pagina('Ranking', renderToStaticMarkup(<RankingHub header={<div dangerouslySetInnerHTML={{ __html: header }} />} initialRanking={{ band: 'explorador', monthKey: 'm:2026-12', items, total: 30, limit: 20, nextCursor: 'x', me: items[11] ?? null }} league={null} bandLabel="Explorador" />)))
  const liga = { tier: 'ouro', weekKey: 'w', promotionCount: 4, relegationCount: 4, myPosition: 4, entries: ['Gabi Gamer', 'Fred Faísca', 'Mel Robô', 'Raio Azul', 'Kiko Pixel', 'Ana', 'Beto', 'Caio', 'Dani', 'Eva', 'Fabi', 'Gil', 'Hugo', 'Iara', 'Juca', 'Kai', 'Sol de Lata'].map((n, i) => ({ position: i + 1, weeklyXp: 410 - i * 20, isMe: n === 'Raio Azul', firstName: n, photoUrl: null, division: 'ouro', vacationFrom: null, vacationTo: null })) }
  writeFileSync(`${OUT}/liga.html`, pagina('Liga', `<div style="padding:32px">${renderToStaticMarkup(<LeagueBoard league={liga} bandLabel="Explorador" />)}</div>`))
})
