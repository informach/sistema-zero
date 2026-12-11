import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import type { HomeCreation } from '../../src/lib/home-model'
import type { GamificationMeView, LeagueMeView, StudyCourseDetailView } from '../../src/lib/types'

/** Os números do Arquiteto nas pranchas (P1): 12 dias, 2.480 XP e 380 moedas. */
export const arqGamification = {
  xp: 2480,
  streak: {
    current: 12,
    longest: 12,
    activeToday: true,
    weekDays: [true, true, false, true, true, false, false],
  },
  coins: { balance: 380 },
} as unknown as GamificationMeView

export const arqLiga: LeagueMeView = {
  tier: 'ouro',
  weekKey: 'w:2026-12-07',
  promotionCount: 4,
  relegationCount: 3,
  myPosition: 4,
  entries: [
    { userId: 'eu', name: 'Bia', weeklyXp: 340, isMe: true },
  ] as unknown as LeagueMeView['entries'],
}

export const arqTrilha = (): LearnerTrackView => ({
  id: '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3',
  name: 'Criação de Jogos · Arquiteto',
  objective: 'Comparar e integrar soluções',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'arquiteto',
  goals: [],
  done: 3,
  total: 9,
  items: [
    ['Menu, partida e fim', true],
    ['Pontos e vidas', true],
    ['Inimigos com estados', true],
    ['Jogo de plataforma', false],
    ['Diálogo com escolhas', false],
    ['Arena com placar', false],
    ['Fases e níveis', false],
    ['Salvar o progresso', false],
    ['Projeto final', false],
  ].map(([title, done], index) => ({
    kind: 'course' as const,
    id: `arq-${index}`,
    slug: `arq-${index}`,
    title: String(title),
    subtitle:
      index === 3
        ? 'Primeira versão: um personagem que corre, pula e chega ao fim de uma fase.'
        : index === 4
          ? 'Primeira versão: uma conversa com duas escolhas e dois finais diferentes.'
          : index === 5
            ? 'Primeira versão: coletar itens, somar pontos e mostrar um recorde.'
            : null,
    coverImageUrl: null,
    ageBand: 'arquiteto' as const,
    done: Boolean(done),
    lessons: { done: done ? 7 : 0, total: 7 },
    activity: null,
    pedagogicalClassifications: [
      {
        ageBand: 'arquiteto' as const,
        topic: ['Movimento e geometria', 'Árvores e grafos', 'Listas'][index % 3] ?? 'Listas',
        status: 'reviewed' as const,
      },
    ] as unknown as LearnerTrackView['items'][number]['pedagogicalClassifications'],
  })),
})

export const arqCriacoes: HomeCreation[] = [
  ['Pulo duplo · versão 5', 'estudio-completo'],
  ['Herói em 4 quadros', 'pinta'],
  ['Torre da fase 2', 'molda'],
  ['Mapa do jogo', 'pensa'],
].map(([title, tool], index) => ({
  kind: 'creation',
  title: String(title),
  href: `/criacao-${index}`,
  description: null,
  coverImageUrl: null,
  updatedAt: `2026-12-1${index}T12:00:00Z`,
  tool: tool as HomeCreation['tool'],
}))

const outra = (
  id: string,
  areaSlug: string,
  name: string,
  objective: string,
  done: number,
  total: number,
) => ({
  ...arqTrilha(),
  id,
  areaSlug,
  name,
  objective,
  done,
  total,
  items: arqTrilha().items.slice(0, total),
})

export const arqTracksView = (): LearnerTracksView =>
  ({
    band: { band: 'arquiteto' },
    official: [
      {
        ...arqTrilha(),
        objective:
          'Nove cursos para planejar, comparar e testar jogos com partes que conversam entre si.',
      },
      outra('t-comp', 'computacao', 'Computação', 'Dados, redes e segurança', 1, 6),
      outra('t-mat', 'matematica', 'Matemática', 'Funções, gráficos e probabilidade', 0, 5),
      outra('t-arte', 'arte', 'Arte', 'Composição, ritmo e animação', 2, 4),
    ],
    challenges: {
      band: 'visionario',
      items: [
        {
          ...arqTrilha().items[5]!,
          id: 'd1',
          title: 'Inimigo com três estados',
          subtitle: 'Patrulha, perseguição e fuga.',
          done: false,
          trackId: 't-v',
          trackName: 'Jogos',
          trackAreaSlug: 'criacao-de-jogos',
        },
        {
          ...arqTrilha().items[6]!,
          id: 'd2',
          title: 'Recorde que não se perde',
          subtitle: 'Guardar e ordenar os 5 melhores.',
          done: false,
          trackId: 't-v',
          trackName: 'Jogos',
          trackAreaSlug: 'criacao-de-jogos',
        },
      ],
    },
    free: [],
    review: [],
    allAges: [],
  }) as unknown as LearnerTracksView

const AULAS = [
  'Medidas do mundo',
  'Gravidade em números',
  'Pulo com limite',
  'Duas soluções para o pulo',
  'Fase com teto baixo',
  'Plataformas que se movem',
  'Teste com colegas',
]
export const arqCurso = (): StudyCourseDetailView =>
  ({
    viewMode: 'study',
    ratingState: 'known',
    accessPeriod: null,
    id: 'c-arq',
    slug: 'jogo-de-plataforma',
    title: 'Jogo de plataforma',
    subtitle:
      'Movimento com medidas, um pulo que funciona em todos os casos e testes para provar isso.',
    description: null,
    coverImageUrl: null,
    deliverable: 'Um jogo de plataforma com uma fase completa e a lista de casos que você testou.',
    materialLessonIds: ['a-1'],
    access: { kind: 'granted' },
    progress: { completedLessons: 3, totalLessons: 7, percent: 43 },
    continueLessonId: 'a-3',
    myRating: null,
    salesPageUrl: null,
    modules: [
      {
        id: 'm1',
        title: 'Unidade 1',
        summary: null,
        sortOrder: 0,
        chest: null,
        lessons: AULAS.map((title, index) => ({
          id: `a-${index}`,
          slug: `a-${index}`,
          title,
          sortOrder: index,
          estimatedMinutes: 12 + index,
          completed: index < 3,
          locked: index > 4,
        })),
      },
    ],
  }) as unknown as StudyCourseDetailView
