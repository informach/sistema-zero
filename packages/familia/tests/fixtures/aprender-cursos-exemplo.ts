import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import type {
  CourseDetailView,
  LessonDetailView,
  StudyCourseDetailView,
} from '@sistemazero/member-shell/lib/types'
import type { AnotacoesDaAula, AprenderData, CursoData } from '../../src/lib/aprender-cursos'
import type { Read } from '../../src/lib/home-data'
import type { BandTrackCard, LearnCourse } from '../../src/lib/learn-shelves'

/**
 * Os dados de exemplo das telas de cursos (Mesa da família, lote 4): os mesmos nomes e números das
 * pranchas Aprender, Trilha, Curso e Aula. Servem às provas de navegador (`mesa-cursos-browser` e
 * `learn-browser`); nada aqui é dado real.
 */
export const MARIANA = '66666666-aaaa-4666-8666-666666666666'
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const SOFIA = '55555555-aaaa-4555-8555-555555555555'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
export const VILAO = id(1)
const TECNOLOGIA = id(2)
const AUTISTA = id(3)
const FINANCEIRA = id(4)
const TECNOLOGIA_AVULSO = id(5)
export const TRILHA_CASA = '11111111-1111-4111-8111-111111111111'
const TRILHA_JOGOS = '11111111-1111-4111-8111-111111111112'
const TRILHA_MATEMATICA = '11111111-1111-4111-8111-111111111113'

const progresso = (feitas: number, total: number) => ({
  completedLessons: feitas,
  totalLessons: total,
  percent: Math.round((feitas / total) * 100),
})

export const CURSOS: LearnCourse[] = [
  {
    courseId: VILAO,
    courseSlug: 'transformando-o-vilao-em-aliado',
    title: 'Transformando o vilão em aliado',
    subtitle: 'Sete aulas, sem tarefas nem quiz, para assistir no seu ritmo.',
    // O fundo branco expõe os textos que dependeriam de uma ilustração escura.
    coverImageUrl:
      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="80"%3E%3Crect width="100" height="80" fill="white"/%3E%3C/svg%3E',
    presenterName: 'Helena',
    hasAccess: true,
    salesPageUrl: null,
    lessonsCount: 7,
    createdAt: '2026-12-10T12:00:00.000Z',
    forParents: true,
    progress: progresso(4, 7),
  },
  {
    courseId: TECNOLOGIA,
    courseSlug: 'tecnologia-para-aprender-a-vida-toda',
    title: 'Tecnologia para aprender a vida toda',
    subtitle: null,
    coverImageUrl: null,
    presenterName: 'Júlio',
    hasAccess: true,
    salesPageUrl: null,
    lessonsCount: 8,
    createdAt: '2026-12-08T12:00:00.000Z',
    progress: progresso(1, 8),
  },
  {
    courseId: AUTISTA,
    courseSlug: 'frustracoes-e-crises',
    title: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
    subtitle: null,
    coverImageUrl: null,
    presenterName: 'Vivianne Lima',
    hasAccess: true,
    salesPageUrl: null,
    lessonsCount: 5,
    createdAt: '2026-12-05T12:00:00.000Z',
    forParents: true,
    progress: progresso(5, 5),
  },
  {
    courseId: FINANCEIRA,
    courseSlug: 'educacao-financeira',
    title: 'Educação financeira',
    subtitle: null,
    coverImageUrl: null,
    presenterName: 'Equipe Sistema Zero',
    hasAccess: true,
    salesPageUrl: null,
    lessonsCount: 20,
    createdAt: '2026-12-01T12:00:00.000Z',
    progress: null,
  },
  {
    courseId: TECNOLOGIA_AVULSO,
    courseSlug: 'tecnologia-avulso',
    title: 'Criar jogos com a família',
    subtitle: null,
    coverImageUrl: null,
    presenterName: 'Júlio',
    hasAccess: false,
    salesPageUrl: null,
    lessonsCount: 8,
    createdAt: '2026-11-20T12:00:00.000Z',
    progress: null,
  },
]

const TRILHAS: BandTrackCard[] = [
  {
    id: TRILHA_JOGOS,
    name: 'Criação de Jogos',
    objective: 'Do primeiro jogo ao jogo publicado.',
    areaSlug: 'criacao-de-jogos',
    ageBand: null,
    done: 1,
    total: 5,
    kinds: ['course', 'course', 'course', 'course', 'course'],
  },
  {
    id: TRILHA_CASA,
    name: 'Acompanhar a aprendizagem em casa',
    objective: 'Apoiar a criança sem fazer por ela.',
    areaSlug: null,
    ageBand: 'realizador',
    done: 2,
    total: 5,
    kinds: ['course', 'activity', 'course', 'course', 'course'],
  },
  {
    id: TRILHA_MATEMATICA,
    name: 'Apoiar a preparação matemática',
    objective: 'A matemática do dia a dia.',
    areaSlug: null,
    ageBand: 'realizador',
    done: 0,
    total: 4,
    kinds: ['course', 'course', 'course', 'course'],
  },
]

// Segunda-feira, 21/12/2026: a anotação de sexta aparece como "sexta-feira", como na prancha.
const NO_AR = '2026-12-21T15:00:00.000Z'

export type VariacaoDoAprender = 'completo' | 'falha' | 'sem-crianca'

/** O Aprender como `readAprender` entrega (já lido). */
export function aprenderDeExemplo(variacao: VariacaoDoAprender = 'completo'): AprenderData {
  const vilao = CURSOS[0] as LearnCourse
  const tecnologia = CURSOS[1] as LearnCourse
  if (variacao === 'falha')
    return {
      courses: [],
      catalogo: 'falhou',
      paraResponsaveis: 'falhou',
      saved: null,
      trilhas: { state: 'falhou' },
      emAndamento: [],
      criancas: { state: 'falhou' },
      temCrianca: true,
      agora: NO_AR,
    }
  return {
    courses: CURSOS,
    catalogo: 'ok',
    paraResponsaveis: 'ok',
    saved: [{ courseId: FINANCEIRA }],
    trilhas: { state: 'ok', value: TRILHAS },
    emAndamento: [
      {
        course: vilao,
        proxima: { number: 5, lessonId: id(105) },
        nota: {
          state: 'ok',
          value: {
            text: 'Testar a frase de acolhimento antes do jantar e contar como foi.',
            lessonNumber: 4,
            // Sexta-feira, 18/12/2026, no fuso de São Paulo.
            updatedAt: '2026-12-18T13:00:00.000Z',
          },
        },
      },
      {
        course: tecnologia,
        proxima: { number: 2, lessonId: id(202) },
        nota: { state: 'ok', value: null },
      },
    ],
    criancas:
      variacao === 'sem-crianca'
        ? null
        : {
            state: 'ok',
            value: [
              {
                id: THEO,
                name: 'Theo',
                band: 'explorador',
                guia: { slug: 'guia-explorador', title: 'Guia da faixa Explorador' },
              },
              {
                id: SOFIA,
                name: 'Sofia',
                band: 'inventor',
                guia: { slug: 'guia-inventor', title: 'Guia da faixa Inventor' },
              },
            ],
          },
    temCrianca: variacao !== 'sem-crianca',
    agora: NO_AR,
  }
}

const item = (
  n: number,
  title: string,
  extra: Partial<LearnerTrackItemView> = {},
): LearnerTrackItemView => ({
  kind: 'course',
  id: id(n),
  slug: `curso-${n}`,
  title,
  subtitle: null,
  coverImageUrl: null,
  ageBand: null,
  done: false,
  lessons: null,
  activity: null,
  ...extra,
})

/** A trilha como `readTrilha` entrega. */
export function trilhaDeExemplo(): {
  track: LearnerTrackView
  outras: LearnerTracksView
  locked: string[]
} {
  const track: LearnerTrackView = {
    id: TRILHA_CASA,
    name: 'Acompanhar a aprendizagem em casa',
    objective: 'Apoiar a criança sem fazer por ela, com o que cabe na rotina.',
    areaSlug: null,
    ageBand: 'realizador',
    goals: [],
    done: 2,
    total: 5,
    items: [
      item(11, 'Transformando o vilão em aliado', {
        presenterName: 'Helena',
        done: true,
        lessons: { done: 7, total: 7 },
      }),
      item(12, 'Jogo da memória em família', {
        kind: 'activity',
        slug: null,
        done: true,
        activity: { libraryId: id(900), revisionId: id(901) },
      }),
      item(13, 'Tecnologia para aprender a vida toda', {
        presenterName: 'Júlio',
        lessons: { done: 1, total: 8 },
      }),
      item(14, 'Como ajudar seu filho autista a lidar com frustrações e evitar crises', {
        presenterName: 'Vivianne Lima',
        lessons: { done: 0, total: 5 },
      }),
      item(15, 'Educação financeira', {
        presenterName: 'Equipe Sistema Zero',
        lessons: { done: 0, total: 20 },
      }),
    ],
  }
  const trilha = (trackId: string, name: string, areaSlug: string | null): LearnerTrackView => ({
    id: trackId,
    name,
    objective: '',
    areaSlug,
    ageBand: areaSlug ? null : 'realizador',
    goals: [],
    done: 0,
    total: 4,
    items: [],
  })
  return {
    track,
    outras: {
      band: { band: 'realizador', source: 'adult', classEndsOn: null, stale: false },
      official: [track, trilha(TRILHA_MATEMATICA, 'Apoiar a preparação matemática', null)],
      challenges: null,
      free: [trilha(TRILHA_JOGOS, 'Criação de Jogos', 'criacao-de-jogos')],
      allAges: [],
      review: [],
    },
    locked: [],
  }
}

/** A foto de quem apresenta: um retrato desenhado, sem rede. */
const RETRATO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><rect width="360" height="360" fill="#c9d8f2"/><circle cx="180" cy="140" r="64" fill="#8ea7d6"/><path d="M60 360c10-90 60-130 120-130s110 40 120 130z" fill="#8ea7d6"/></svg>',
)}`

const TITULOS = [
  'Por que a criança testa os limites',
  'O vilão que mora na rotina',
  'Combinados que funcionam',
  'Quando a birra chega',
  'A frase de acolhimento',
  'Telas sem guerra',
  'Um convite para experimentar',
]

/** O curso com as sete aulas da prancha: quatro feitas, a quinta em andamento. */
export function cursoDeExemplo(): StudyCourseDetailView {
  return {
    viewMode: 'study',
    id: VILAO,
    slug: 'transformando-o-vilao-em-aliado',
    title: 'Transformando o vilão em aliado',
    subtitle: 'Sete aulas, sem tarefas nem quiz, para assistir no seu ritmo.',
    description: null,
    coverImageUrl: null,
    presenterName: 'Helena',
    presenterPhotoUrl: RETRATO,
    access: { accessType: 'enrollment', expiresAt: null },
    progress: { ...progresso(4, 7), lastCompletedAt: null },
    continueLessonId: id(105),
    myRating: null,
    ratingState: 'known',
    accessPeriod: null,
    accessReason: 'parents',
    salesPageUrl: null,
    hasCertificate: true,
    materialLessonIds: [id(103)],
    modules: [
      {
        id: id(100),
        title: 'Módulo único',
        summary: null,
        chest: null,
        sortOrder: 0,
        lessons: TITULOS.map((title, index) => ({
          id: id(101 + index),
          slug: `aula-${index + 1}`,
          title,
          sortOrder: index,
          completed: index < 4,
          locked: false,
          estimatedMinutes: null,
        })),
      },
    ],
  }
}

export function cursoDataDeExemplo(): CursoData {
  return {
    course: cursoDeExemplo(),
    parents: true,
    saved: true,
    nota: {
      state: 'ok',
      value: {
        text: 'Testar a frase de acolhimento antes do jantar e contar como foi.',
        lessonId: id(105),
      },
    },
    viewer: { firstName: 'Mariana', lastName: 'Lima', email: null, avatarUrl: null },
    shareUrl: null,
    accessPeriod: null,
  }
}

export const VIDEO = id(502)
const parte = (n: number, title: string, blockIds: string[]) => ({
  id: id(400 + n),
  title,
  blockIds,
})

/** A aula 5 em quatro partes, aberta na parte 2 (a do vídeo com legenda). */
export function aulaDeExemplo(): {
  course: CourseDetailView
  lesson: LessonDetailView
  anotacoes: Read<AnotacoesDaAula>
} {
  const course = cursoDeExemplo()
  const sections = [
    parte(1, 'O que acontece na hora do jantar', [id(501)]),
    parte(2, 'A frase de acolhimento', [VIDEO, id(503)]),
    parte(3, 'Treinar em casa', [id(504)]),
    parte(4, 'Para levar', [id(505)]),
  ]
  const texto = (n: number, markdown: string) => ({
    id: id(n),
    kind: 'rich_text' as const,
    sortOrder: n,
    content: { kind: 'rich_text' as const, markdown },
  })
  return {
    course,
    lesson: {
      id: id(105),
      slug: 'aula-5',
      title: 'A frase de acolhimento',
      courseSlug: course.slug,
      moduleId: id(100),
      estimatedMinutes: null,
      completed: false,
      positionSeconds: null,
      attachments: [],
      sections,
      learningProgress: { sectionId: id(402), blocks: [] },
      sectionProgress: {
        revision: 'r1',
        completed: 1,
        total: 4,
        percent: 25,
        sections: sections.map((section, index) => ({
          id: section.id,
          title: section.title,
          status: index === 0 ? ('completed' as const) : ('available' as const),
          pending: [],
          pendingItems: [],
        })),
      },
      blocks: [
        texto(501, 'Antes de falar, respire. A criança percebe o tom antes das palavras.'),
        {
          id: VIDEO,
          kind: 'video',
          sortOrder: 502,
          content: {
            kind: 'video',
            provider: 'file',
            src: '/video/aula-5.mp4',
            captions: [{ lang: 'pt-br', url: '/video/aula-5.vtt' }],
          },
        },
        texto(
          503,
          'Uma frase curta, dita sempre do mesmo jeito, avisa que você está do lado da criança. Escolha a sua e treine antes da hora difícil.\n\n> **Para levar:** acolher primeiro, combinar depois.',
        ),
        texto(504, 'Treine a frase em um momento calmo, antes de precisar dela.'),
        texto(505, 'Escolha uma coisa para tentar esta semana.'),
      ],
      // Os blocos e as partes só com o que a tela usa (a vista inteira tem bem mais campos).
    } as unknown as LessonDetailView,
    anotacoes: {
      state: 'ok',
      value: {
        ondeParei: 'Testar a frase de acolhimento antes do jantar e contar como foi.',
        ideia: null,
      },
    },
  }
}

/** A vitrine de lançamento com matrículas e prazos fictícios. */
export function aprenderFamilia(cenario: string): AprenderData {
  const base = aprenderDeExemplo()
  const kids = cenario === 'kids'
  const avulso = ['compra', 'retomar', 'dupla', 'concluido'].includes(cenario)
  const iniciou = ['retomar', 'dupla', 'kids', 'estudo'].includes(cenario)
  const fim = cenario === 'concluido'
  const vivi: LearnCourse = {
    ...(CURSOS[2] as LearnCourse),
    courseSlug: 'como-ajudar-seu-filho-autista-nas-frustracoes',
    progress: progresso(fim ? 5 : iniciou ? 2 : 0, 5),
    compraAvulsa: avulso,
    prazo: avulso ? '05/05/2027, 16:00' : null,
    continueLessonId: iniciou ? id(103) : null,
  }
  const helena: LearnCourse = {
    ...(CURSOS[0] as LearnCourse),
    hasAccess: !avulso || cenario === 'dupla',
    progress: avulso && cenario !== 'dupla' ? null : progresso(0, 7),
    compraAvulsa: cenario === 'dupla',
    prazo: cenario === 'dupla' ? '27/05/2027, 09:00' : null,
  }
  return {
    ...base,
    courses: [vivi, helena],
    temCrianca: kids,
    criancas: kids
      ? {
          state: 'ok',
          value: [
            { id: THEO, name: 'Theo', band: 'explorador', guia: null },
            { id: SOFIA, name: 'Sofia', band: 'inventor', guia: null },
          ],
        }
      : null,
    saved:
      cenario === 'falha-lista' ? null : cenario === 'lista' ? [{ courseId: helena.courseId }] : [],
    convite: avulso && (iniciou || fim),
    trilhas: { state: 'ok', value: [] },
    emAndamento: iniciou
      ? [
          {
            course: vivi,
            proxima: {
              number: 3,
              lessonId: id(103),
              title: 'Antes da crise: de pais reativos a pais estrategistas',
            },
            nota: {
              state: 'ok',
              value: {
                lessonNumber: 2,
                text: 'Avisar antes de guardar os brinquedos e observar o que ajuda na transição.',
                updatedAt: '2026-12-20T19:00:00Z',
              },
            },
          },
        ]
      : [],
  }
}
