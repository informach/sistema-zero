import { type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import type { LiveTodayView } from '@sistemazero/member-shell/lib/live/journey'
import type { ParaFazerView } from '@sistemazero/member-shell/lib/para-fazer'
import type { DadosDoAprender } from '../../src/components/kids/aprender/tela'
import type { DadosDoCurso } from '../../src/components/kids/curso/tela'
import type { DadosDoDesafio } from '../../src/components/kids/trilha/desafio'
import { type HomeCreation, homeModel } from '../../src/lib/home-model'
import type { DadosDoInicio } from '../../src/lib/inicio'
import { metaDoDia } from '../../src/lib/meta-do-dia'
import type {
  LeagueMeView,
  MissionView,
  MyCourseView,
  StudyCourseDetailView,
} from '../../src/lib/types'

/** Dados de exemplo das telas do Início ao Curso, iguais nas sete faixas fora o que a faixa muda. */
export const EU = '11111111-1111-4111-8111-111111111111'
export const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
export const arte = (nome: string) => `/ilustra/explorador/${nome}.svg`
const desde = (faixa: AgeBand, primeira: AgeBand) => ageBandIndex(faixa) >= ageBandIndex(primeira)

const ORDEM = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const satisfies readonly AgeBand[]
const NOME: Record<AgeBand, string> = {
  faisca: 'Faísca',
  explorador: 'Explorador',
  construtor: 'Construtor',
  inventor: 'Inventor',
  arquiteto: 'Arquiteto',
  visionario: 'Visionário',
  realizador: 'Realizador',
}

export function etapa(
  faixa: AgeBand,
  n: number,
  title: string,
  feita: boolean,
  extra: Partial<LearnerTrackItemView> = {},
): LearnerTrackItemView {
  return {
    id: ID(n),
    slug: `curso-${n}`,
    title,
    subtitle: 'Crie um placar que sobe, desce e tem uma meta.',
    coverImageUrl: arte(n % 2 ? 'c-robo' : 'c-sapo2'),
    kind: 'course',
    ageBand: faixa,
    done: feita,
    lessons: { done: feita ? 2 : 0, total: 2 },
    activity: null,
    pedagogicalClassifications: [
      { ageBand: 'arquiteto', topic: 'Algoritmos' },
      { ageBand: 'arquiteto', topic: 'Dados' },
    ] as unknown as LearnerTrackItemView['pedagogicalClassifications'],
    ...extra,
  }
}

const ETAPAS = [
  'O robô explorador',
  'Cadê o pássaro?',
  'O peixe vai e volta',
  'Guarda-estrelas',
  'Decola, foguete!',
  'O resgate do sapo',
  'O foguete na mesa 3D',
  'Meu jogo de explorador',
]
const bau = (state: 'aberto' | 'pronto' | 'fechado') => ({ state, xp: 25, coins: 15 })

export function trilhasDa(faixa: AgeBand): LearnerTracksView {
  const jogos = {
    id: ID(100),
    name: `Criação de Jogos · ${NOME[faixa]}`,
    objective: 'Criar jogos curtos com uma regra e um final.',
    areaSlug: 'criacao-de-jogos',
    ageBand: faixa,
    goals: ['Criar regras', 'Testar e melhorar', 'Mostrar o seu jogo'],
    done: 3,
    total: 8,
    items: ETAPAS.map((nome, i) => etapa(faixa, i + 1, nome, i < 3)),
    units: [
      { id: ID(201), title: 'Fazer andar', start: 0, count: 3, done: 3, chest: bau('pronto') },
      { id: ID(202), title: 'Criar regras', start: 3, count: 3, done: 0, chest: bau('fechado') },
      { id: ID(203), title: 'Meu jogo', start: 6, count: 2, done: 0, chest: bau('fechado') },
    ],
  }
  const outra = (n: number, nome: string, areaSlug: string, done: number, total: number) => ({
    ...jogos,
    id: ID(n),
    name: `${nome} · ${NOME[faixa]}`,
    objective: 'Entender, praticar e resolver um passo de cada vez.',
    areaSlug,
    done,
    total,
    units: [],
    items: Array.from({ length: total }, (_, i) =>
      etapa(faixa, n * 10 + i, `${nome} ${i + 1}`, i < done),
    ),
  })
  const seguinte = ORDEM[ageBandIndex(faixa) + 1]
  const anterior = ORDEM[ageBandIndex(faixa) - 1]
  return {
    band: { band: faixa, source: 'age', stale: false, classEndsOn: null },
    official: [
      jogos,
      outra(101, 'Matemática', 'matematica', 2, 7),
      outra(102, 'Computação', 'computacao', 1, 5),
      outra(103, 'Educação financeira', 'educacao-financeira', 0, 5),
    ],
    free: [],
    allAges: [],
    review: anterior
      ? [
          ['Criação de Jogos', 'criacao-de-jogos'] as const,
          ['Matemática', 'matematica'] as const,
          ['Computação', 'computacao'] as const,
        ].map(([nome, area], i) => ({
          ...outra(120 + i, nome, area, 4, 4),
          name: `${nome} · ${NOME[anterior]}`,
          ageBand: anterior,
        }))
      : [],
    challenges: seguinte
      ? ({
          band: seguinte,
          items: ['A volta para casa', 'O robô e a luz', 'Dois peixes, um placar'].map(
            (title, i) => ({
              ...etapa(seguinte, 301 + i, title, false, {
                subtitle: 'Um painel para a horta da escola, com decisões testadas.',
              }),
              trackId: ID(110),
              trackName: `Criação de Jogos · ${NOME[seguinte]}`,
              trackAreaSlug: 'criacao-de-jogos',
            }),
          ),
        } as unknown as LearnerTracksView['challenges'])
      : null,
  }
}

const missao = (slug: string, goalType: string, target: number, progress: number): MissionView => ({
  slug,
  cadence: 'daily',
  goalType,
  target,
  progress,
  completed: progress >= target,
  claimed: false,
  rewardXp: 10,
  rewardCoins: 5,
  periodKey: 'd',
})
const cursoNovo = (n: number, title: string, capa: string, feitas: number, total: number) =>
  ({
    courseId: ID(n),
    courseSlug: `curso-${n}`,
    title,
    subtitle: 'Um personagem chama o outro.',
    coverImageUrl: arte(capa),
    continueLessonId: null,
    progress: { completedLessons: feitas, totalLessons: total, percent: 0 },
  }) as unknown as MyCourseView

const criacoes = (
  [
    ['estudio-completo', 'O gato na praia', arte('c-gatopraia')],
    ['pinta', 'Meu dragão', arte('d-dragao')],
    ['molda', 'Casinha', arte('m-casa')],
    ['pensa', 'Plano do jogo da floresta que ainda não tem capa', null],
  ] as const
).map(
  ([tool, title, coverImageUrl], i): HomeCreation => ({
    kind: 'creation',
    title,
    href: `/${tool === 'estudio-completo' ? 'estudio' : tool}?item=${i}`,
    description: null,
    coverImageUrl,
    updatedAt: new Date(Date.now() - i * 40 * 3_600_000).toISOString(),
    tool,
  }),
)

const encontro = {
  state: 'today',
  session: {
    id: ID(600),
    title: 'Um placar para o seu jogo',
    startsAt: '2026-12-24T18:00:00.000Z',
  },
  cohort: {
    title: 'Turma de Jogos da tarde',
    timeZone: 'America/Sao_Paulo',
    teacherIds: ['h'],
    teacherNames: { h: 'Helena' },
  },
} as unknown as LiveTodayView

export type CenaDoInicio = 'cheia' | 'primeira' | 'pronto' | 'faltou' | 'sem-curso' | 'ao-vivo'

export function dadosDoInicio(faixa: AgeBand, cena: CenaDoInicio): DadosDoInicio {
  const adulto = desde(faixa, 'visionario')
  const chegando = cena === 'primeira'
  const minhas = chegando ? [] : criacoes
  const model = homeModel({
    courses:
      cena === 'sem-curso'
        ? null
        : chegando
          ? []
          : [
              {
                courseSlug: 'guarda-estrelas',
                title: 'O caminho da estrela',
                subtitle: 'Crie um placar que sobe, desce e tem uma meta.',
                coverImageUrl: arte('c-estrelas'),
                continueLessonId: ID(500),
                progress: { completedLessons: 2, totalLessons: 5 },
              },
            ],
    attempts: [],
    creations: [{ items: minhas, complete: cena !== 'faltou' }],
    tracks: trilhasDa(faixa),
    availableTools: [],
  })
  const missoes = [
    missao('a', 'lesson_complete', 1, 1),
    missao('b', 'quiz_passed', 2, 1),
    missao('c', 'studio_submitted', 1, 0),
  ]
  return {
    faixa,
    nome: 'Debinha',
    viewerId: EU,
    model,
    aula: chegando
      ? { aula: null, partes: [], proxima: null }
      : {
          aula: 'Quem faz o placar descer',
          partes: [
            { titulo: 'O número que sobe', estado: 'feito' },
            { titulo: 'Quem faz descer', estado: 'agora' },
            { titulo: 'Conte o que mudou', estado: 'depois' },
          ],
          proxima: {
            titulo: 'Quem faz descer',
            objetivo: 'Escolha o que tira um ponto e teste com três valores.',
          },
        },
    dia:
      faixa === 'faisca' || adulto || chegando
        ? { dias: null, meta: null, xpNaSemana: null, missoes: [], liga: null }
        : {
            dias: { seguidos: 5, semana: [true, true, true, false, false, false, false], hoje: 3 },
            meta: metaDoDia(20),
            xpNaSemana: 180,
            missoes: cena === 'pronto' ? missoes.map((m) => ({ ...m, completed: true })) : missoes,
            liga: {
              tier: 'bronze',
              weekKey: 'w',
              promotionCount: 7,
              relegationCount: 0,
              entries: [],
              myPosition: 5,
            } as unknown as LeagueMeView,
          },
    criacoes: cena === 'faltou' ? [] : minhas,
    criacoesFalharam: cena === 'faltou',
    paraRetomar:
      desde(faixa, 'arquiteto') && !chegando
        ? [
            {
              tipo: 'teste',
              href: '/estudio',
              titulo: 'Caso "placar com três moedas" falhou',
              detalhe: 'Pulso Verde · Estúdio · 4 de 5 passaram',
            },
            {
              tipo: 'duvida',
              href: '/pensa',
              titulo: 'Como o painel sabe que a terra secou?',
              detalhe: 'Dúvida aberta · Horta da escola · Pensa',
            },
          ]
        : [],
    trilhas: trilhasDa(faixa),
    cursosNovos: [
      cursoNovo(5, 'O resgate do sapo', 'c-sapo2', 0, 2),
      cursoNovo(6, 'Planejar, comparar e cuidar', 'c-peixe', chegando ? 0 : 5, 13),
      cursoNovo(7, 'Decola, foguete!', 'c-decola', 0, 14),
    ],
    encontro: cena === 'ao-vivo' ? encontro : null,
    preferencias: chegando
      ? { priorBlocks: false, projectTheme: faixa === 'inventor' ? 'espaco' : undefined }
      : {},
    temPinta: true,
    temPensa: true,
    avisoDaFamilia: faixa !== 'realizador',
  }
}

/** O que a escola pediu (um deles só na sala), o que a família sugeriu e o que ficou pela metade. */
export function paraFazerDe(faixa: AgeBand, cena: string): ParaFazerView {
  const escola = (
    n: number,
    title: string,
    mayContinueAtHome: boolean,
    unreadMessages: number,
  ) => ({
    activityId: ID(n),
    institutionName: 'Escola Exemplo',
    className: faixa === 'realizador' ? 'turma da noite' : '4º ano B',
    kind: 'biblioteca_atividade',
    contentId: ID(n + 1),
    contentRevisionId: ID(n + 2),
    title,
    parentId: ID(n + 3),
    parentTitle: 'Matemática',
    number: null,
    dueAt: null,
    dueOn: '2027-03-12',
    mayContinueAtHome,
    teacherName: 'Professora Ana',
    unreadMessages,
    receivedAt: '2027-03-01T12:00:00.000Z',
  })
  const tentativa = (n: number, activityTitle: string) => ({ attemptId: ID(n), activityTitle })
  if (cena === 'vazio') return { school: [], family: [], continuing: [], partial: false }
  if (cena === 'falhou') return { school: null, family: null, continuing: null, partial: true }
  return {
    school:
      cena === 'faltou'
        ? null
        : [
            escola(700, 'Contar e comparar', true, 1),
            ...(cena === 'aprender' ? [] : [escola(710, 'A vila dos comandos', false, 0)]),
          ],
    family: [
      {
        suggestion: {
          suggestionId: ID(720),
          activityId: ID(721),
          revisionId: ID(722),
          libraryId: ID(723),
          activityTitle: 'O sapo e o robô',
        },
        state: 'nao-comecou',
      },
    ],
    continuing: [{ attempt: tentativa(730, 'O robô e o foguete'), state: 'em-pausa' }],
    done: [tentativa(740, 'O peixe vai e volta')],
    partial: cena === 'faltou',
  } as unknown as ParaFazerView
}

export function dadosDoAprender(faixa: AgeBand, cena: string): DadosDoAprender {
  const trilhas = trilhasDa(faixa)
  return {
    faixa,
    trilhas:
      cena === 'sem'
        ? { ...trilhas, official: [], challenges: null }
        : cena === 'pronto'
          ? {
              ...trilhas,
              official: trilhas.official.slice(0, 1).map((trilha) => ({
                ...trilha,
                done: trilha.total,
                items: trilha.items.map((item) => ({ ...item, done: true })),
              })),
            }
          : trilhas,
    catalogo: null,
    paraFazer: cena === 'pedidos' ? paraFazerDe(faixa, 'aprender') : null,
    cursos: new Map(),
  }
}

/** A biblioteca como etapa: no meio dela, algumas atividades já foram. */
const biblioteca = (faixa: AgeBand, n: number, title: string, done: number, total: number) =>
  etapa(faixa, n, title, done === total, {
    kind: 'library',
    subtitle: null,
    coverImageUrl: null,
    lessons: null,
    library: {
      libraryId: ID(n),
      done,
      total,
      activities: Array.from({ length: total }, (_, i) => ({
        id: ID(n * 100 + i),
        revisionId: ID(n * 100 + 50 + i),
        title: `Atividade ${i + 1}`,
        done: i < done,
      })),
    } as unknown as LearnerTrackItemView['library'],
  })

export type CenaDaTrilha = 'cheia' | 'comeco' | 'bibliotecas' | 'fim' | 'vazia' | 'fechada'

/** Uma trilha de três unidades, no meio, no começo, com bibliotecas, completa ou sem etapas. */
export function trilhaDe(faixa: AgeBand, cena: string): LearnerTrackView {
  const [jogos] = trilhasDa(faixa).official
  if (!jogos) throw Error('A trilha de exemplo sumiu')
  if (cena === 'objetivo') {
    return {
      ...jogos,
      objective:
        'Aprender os fundamentos em vídeo, praticar com dificuldade progressiva e revisar as decisões.',
    }
  }
  if (cena === 'vazia') return { ...jogos, done: 0, total: 0, items: [], units: [], goals: [] }
  const feitas = cena === 'fim' ? 8 : cena === 'comeco' ? 0 : 3
  const items = jogos.items.map((item, i) => ({
    ...item,
    done: i < feitas,
    lessons: { done: i < feitas ? 2 : i === 3 && feitas === 3 ? 1 : 0, total: i % 2 ? 2 : 15 },
    slug: cena === 'fechada' && i === 5 ? null : item.slug,
  }))
  if (cena === 'bibliotecas') {
    items[2] = biblioteca(faixa, 903, 'Contar, juntar e tirar', 6, 6) as (typeof items)[number]
    items[3] = biblioteca(faixa, 904, 'Formas e caminhos', 2, 6) as (typeof items)[number]
    items[4] = biblioteca(faixa, 905, 'Desafio final', 0, 1) as (typeof items)[number]
  }
  // Duas unidades com animação (as do acervo do kids) e uma sem.
  const animacoes = [BUILTIN_ART.happy, BUILTIN_ART.celebrating, null]
  return {
    ...jogos,
    done: feitas,
    items,
    units: (jogos.units ?? []).map((unit, i) => {
      const done = Math.max(0, Math.min(unit.count, feitas - unit.start))
      const cheia = done === unit.count
      return {
        ...unit,
        summary: 'Dar ordens ao personagem e ver o que acontece.',
        done,
        animation: animacoes[i] ?? null,
        chest: bau(cheia ? (cena === 'fim' && i < 2 ? 'aberto' : 'pronto') : 'fechado'),
      }
    }) as unknown as LearnerTrackView['units'],
  }
}

export function dadosDoDesafio(faixa: AgeBand): DadosDoDesafio {
  const seguinte = ORDEM[ageBandIndex(faixa) + 1] ?? 'realizador'
  const [um, dois, tres] = trilhasDa(faixa).challenges?.items ?? []
  if (!um || !dois || !tres) throw Error('Os desafios de exemplo sumiram')
  const comBiblioteca = {
    ...tres,
    ...biblioteca(seguinte, 930, 'Rali Lunar', 0, 4),
    subtitle: 'Atividades do nível básico.',
  }
  return {
    faixa,
    daFaixa: NOME[seguinte],
    nivelPara: faixa,
    grupos: [
      {
        id: ID(110),
        nome: 'Criação de Jogos',
        areaSlug: 'criacao-de-jogos',
        itens: [
          { ...um, lessons: { done: faixa === 'arquiteto' ? 0 : 2, total: 9 } },
          dois,
          comBiblioteca,
        ],
      },
      {
        id: ID(111),
        nome: 'Matemática',
        areaSlug: 'matematica',
        itens: [{ ...dois, id: ID(941), title: 'Contas da feira' }],
      },
    ],
    situacoes: faixa === 'arquiteto' ? ['O sensor para de responder', 'Chega um pedido novo'] : [],
  }
}

/** `cheia` no meio do curso; `modulos` com vários; e os momentos de um curso. */
export type CenaDoCurso = 'cheia' | 'comeco' | 'modulos' | 'fim' | 'preparando' | 'mural' | 'espera'

const AULAS = [
  'O bolso combinado',
  'Uma moeda na mão',
  'Cada moeda no seu lugar',
  'O cofre conta sozinho',
  'Contar o progresso',
  'Uma decisão, duas consequências',
  'A lista do mercado',
  'O que cabe no combinado',
  'Guardar um pouco por vez',
  'O preço de hoje e o de ontem',
  'Trocar de ideia no caixa',
  'A meta da turma',
]

/** Um curso, com as aulas repartidas nos módulos pedidos. */
function curso(quantas: readonly number[], feitas: number): StudyCourseDetailView {
  const total = quantas.reduce((soma, n) => soma + n, 0)
  let n = 0
  return {
    viewMode: 'study',
    ratingState: 'known',
    accessPeriod: { startsAt: '2026-12-01T03:00:00Z', endsAt: '2027-06-30T20:00:00Z' },
    id: ID(900),
    slug: 'o-cofre-da-horta',
    title: 'O cofre da horta',
    subtitle: 'Guarde um pouco por vez e descubra o que dá para comprar para a horta da escola.',
    description: null,
    coverImageUrl: arte('c-gatopraia'),
    access: { accessType: 'one_time', expiresAt: null },
    progress: {
      totalLessons: total,
      completedLessons: feitas,
      percent: total ? Math.round((feitas / total) * 100) : 0,
    },
    continueLessonId: null,
    myRating: null,
    salesPageUrl: null,
    hasCertificate: true,
    deliverable: 'Uma planilha com o plano da horta, que você consegue abrir e editar.',
    materialLessonIds: [ID(1001), ID(1002)],
    modules: quantas.map((aulas, m) => ({
      id: ID(950 + m),
      title: ['O dinheiro da semana', 'A compra da horta', 'O plano pronto'][m % 3] ?? '',
      summary: quantas.length > 1 ? 'Primeiro entender, depois fazer do seu jeito.' : null,
      sortOrder: m,
      chest: null,
      lessons: Array.from({ length: aulas }, () => {
        n += 1
        return {
          id: ID(1000 + n),
          title: AULAS[(n - 1) % AULAS.length] ?? '',
          estimatedMinutes: 20,
          sortOrder: n,
          completed: n <= feitas,
          locked: n > feitas + 1,
        }
      }),
    })),
  } as unknown as StudyCourseDetailView
}

export function dadosDoCurso(faixa: AgeBand, cena: string): DadosDoCurso {
  const fim = cena === 'fim' || cena === 'mural' || cena === 'espera'
  const quantas = {
    preparando: [],
    modulos: [2, 5, 3, 2, 2, 2],
  }[cena] ?? [desde(faixa, 'construtor') ? 8 : 5]
  const total = quantas.reduce((soma, n) => soma + n, 0)
  const feitas = fim ? total : cena === 'comeco' || cena === 'preparando' ? 0 : 3
  return {
    faixa,
    course: curso(quantas, feitas),
    voltar: { href: `/trilhas/${ID(100)}`, label: 'Voltar para a trilha' },
    naTrilha: {
      nome: 'Educação financeira',
      areaSlug: 'educacao-financeira',
      curso: 1,
      total: 4,
    },
    partes:
      desde(faixa, 'construtor') || fim || !total
        ? []
        : ['Veja', 'Faça', 'Jogue', 'Conte'].map((titulo, i) => ({
            titulo,
            estado:
              cena === 'comeco'
                ? i === 0
                  ? 'agora'
                  : 'depois'
                : i < 2
                  ? 'feito'
                  : i === 2
                    ? 'agora'
                    : 'depois',
          })),
    relembrar:
      faixa === 'inventor'
        ? trilhasDa(faixa).review.map(({ id, name }) => ({ id, title: name }))
        : [],
    viewerId: EU,
    readOnly: false,
  }
}
