import type { LearnerTrackItemView, LearnerTracksView } from '@sistemazero/core/band-tracks'
import { LessonSectionStatus } from '@sistemazero/member-shell/components/lesson-section-status'
import { AvaliarCursoExplorador } from '@sistemazero/member-shell/components/lesson-ui/avaliar-curso-explorador'
import { DuasVersoesDoExplorador } from '@sistemazero/member-shell/components/lesson-ui/duas-versoes-explorador'
import type { LiveTodayView } from '@sistemazero/member-shell/lib/live/journey'
import type { ParaFazerView } from '@sistemazero/member-shell/lib/para-fazer'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { Gamepad2 } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import CursoIndisponivel from '../../src/app/(app)/cursos/[slug]/not-found'
import { AjudaDaAula } from '../../src/components/kids/explorador/ajuda-da-aula'
import {
  CursoDoExplorador,
  JogoNoMural,
} from '../../src/components/kids/explorador/curso-do-explorador'
import {
  ExploradorAulaConcluida,
  ExploradorAulaTopo,
  ExploradorConte,
} from '../../src/components/kids/explorador/explorador-aula'
import { DesafiosDoExplorador } from '../../src/components/kids/explorador/explorador-desafios'
import {
  ExploradorInicio,
  type ExploradorInicioProps,
} from '../../src/components/kids/explorador/explorador-inicio'
import { ParaFazerDoExplorador } from '../../src/components/kids/explorador/explorador-pedidos'
import { ExploradorTopo } from '../../src/components/kids/explorador/pagina'
import { FaiscaTrilha } from '../../src/components/kids/faisca/faisca-trilha'
import { AprenderLista } from '../../src/components/kids/faixa/aprender-faixa'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AulaTrancadaDoExplorador } from '../../src/components/kids/kids-locked-lesson'
import { ParaFazerDestaque } from '../../src/components/kids/para-fazer/para-fazer'
import { PlatformRenovationNotice } from '../../src/components/kids/platform-renovation-notice'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { UserMenu } from '../../src/components/kids/user-menu'
import { homeModel } from '../../src/lib/home-model'
import type { MissionView, MyCourseView, StudyCourseDetailView } from '../../src/lib/types'

/** As telas do Explorador do Início ao Curso, sozinhas: `?tela=<nome>`. Dados de exemplo. */
const tela = new URLSearchParams(location.search).get('tela') ?? 'inicio'
const VIEWER = '11111111-1111-4111-8111-111111111111'
const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const arte = (nome: string) => `/ilustra/explorador/${nome}.svg`
const router = {
  bfcacheId: 'explorador-inicio-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

const etapa = (
  n: number,
  title: string,
  done: boolean,
  extra: Partial<LearnerTrackItemView> = {},
): LearnerTrackItemView => ({
  id: ID(n),
  slug: `curso-${n}`,
  title,
  subtitle: 'Crie um placar que sobe, desce e tem uma meta.',
  coverImageUrl: arte(n % 2 ? 'h-robo' : 'h-festa'),
  kind: 'course',
  ageBand: 'explorador',
  done,
  lessons: { done: done ? 2 : 0, total: 2 },
  activity: null,
  ...extra,
})
const CURSOS = [
  'O robô explorador',
  'Cadê o pássaro?',
  'O peixe vai e volta',
  'Guarda-estrelas',
  'Decola, foguete!',
  'O resgate do sapo',
  'O foguete na mesa 3D',
  'Meu jogo de explorador',
].map((nome, index) => etapa(index + 1, nome, index < 3))
const bau = (state: 'aberto' | 'pronto' | 'fechado') => ({ state, xp: 15, coins: 15 })
const criacao = {
  id: ID(100),
  name: 'Criação de Jogos · Explorador',
  objective: 'Criar jogos curtos com uma regra e um final.',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'explorador' as const,
  goals: [],
  done: 3,
  total: 8,
  items: CURSOS,
  units: [
    { id: ID(201), title: 'Fazer andar', start: 0, count: 3, done: 3, chest: bau('pronto') },
    { id: ID(202), title: 'Criar regras', start: 3, count: 3, done: 0, chest: bau('fechado') },
    { id: ID(203), title: 'Meu jogo', start: 6, count: 2, done: 0, chest: bau('fechado') },
  ],
}
const outra = (
  n: number,
  name: string,
  areaSlug: string,
  done: number,
  total: number,
  capa: string,
) => ({
  ...criacao,
  id: ID(n),
  name: `${name} · Explorador`,
  objective: 'Entender, praticar e resolver um passo de cada vez.',
  areaSlug,
  done,
  total,
  units: [],
  items: Array.from({ length: total }, (_, i) =>
    etapa(n * 10 + i, `${name} ${i + 1}`, i < done, { coverImageUrl: capa || null }),
  ),
})
const desafio = (n: number, title: string, subtitle: string, capa: string) => ({
  ...etapa(n, title, false, { subtitle, coverImageUrl: arte(capa), ageBand: 'construtor' }),
  trackId: ID(110),
  trackName: 'Criação de Jogos · Construtor',
  trackAreaSlug: 'criacao-de-jogos',
})
const trilhas: LearnerTracksView = {
  band: { band: 'explorador', source: 'age', stale: false, classEndsOn: null },
  official: [
    criacao,
    outra(101, 'Matemática', 'matematica', 2, 7, arte('d-monstro')),
    outra(102, 'Computação', 'computacao', 1, 5, arte('h-robo')),
    outra(103, 'Descobrindo o dinheiro', 'matematica', 0, 5, '/ilustra/fin-feira.webp'),
  ],
  free: [],
  review: ['Criação de Jogos', 'Matemática', 'Computação', 'Dinheiro'].map((nome, i) => ({
    ...outra(120 + i, nome, 'matematica', 4, 4, ''),
    name: `${nome} · Faísca`,
    ageBand: 'faisca' as const,
  })),
  allAges: [],
  challenges: {
    band: 'construtor',
    items: [
      desafio(301, 'A volta para casa', 'Dois caminhos. Qual é o menor?', 'h-festa'),
      desafio(302, 'O robô e a luz', 'Só anda quando a luz acende.', 'h-robo'),
      desafio(303, 'Dois peixes, um placar', 'Cada peixe soma de um jeito.', 'h-robo'),
    ],
  } as LearnerTracksView['challenges'],
}

const escola = (n: number, title: string, casa: boolean, recados = 0) => ({
  activityId: ID(n),
  assignmentId: ID(n + 1),
  kind: 'biblioteca_atividade' as const,
  title,
  contentId: ID(n + 2),
  contentRevisionId: ID(n + 3),
  parentId: ID(n + 4),
  className: '2º ano B',
  teacherName: 'professora Ana',
  dueOn: '2026-12-25',
  mayContinueAtHome: casa,
  unreadMessages: recados,
})
const cartao = (n: number, activityTitle: string, state: string) => ({
  attemptId: ID(n),
  activityId: ID(n + 1),
  libraryId: ID(n + 2),
  activityTitle,
  state,
  sharedSessionId: null,
  updatedAt: '2026-12-23T12:00:00.000Z',
})
const pedidos = {
  school: [escola(400, 'Contar e comparar', true, 1), escola(410, 'A vila dos comandos', false)],
  family: [
    {
      suggestion: {
        suggestionId: ID(420),
        activityId: ID(421),
        activityTitle: 'O sapo e o robô',
        revisionId: ID(422),
        libraryId: ID(423),
        variantId: null,
        attempt: null,
      },
      state: 'nao-comecou',
    },
  ],
  continuing: [{ attempt: cartao(430, 'Quem é o maior?', 'paused'), state: 'em-pausa' }],
  done: [cartao(440, 'A feira da vila', 'completed')],
  partial: false,
} as unknown as ParaFazerView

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
const curso = (n: number, titulo: string, capa: string): MyCourseView =>
  ({
    courseId: ID(n),
    courseSlug: `curso-${n}`,
    title: titulo,
    subtitle: 'O foguete só sobe quando a luz acende.',
    coverImageUrl: arte(capa),
    progress: { completedLessons: 0, totalLessons: 2, percent: 0 },
  }) as unknown as MyCourseView
const vazio = {
  courses: [],
  attempts: [],
  creations: [{ items: [], complete: true }],
  tracks: trilhas,
  availableTools: [],
}
const retomando = {
  ...vazio,
  courses: [
    {
      courseSlug: 'guarda-estrelas',
      title: 'Guarda-estrelas',
      subtitle: null,
      coverImageUrl: arte('h-robo'),
      continueLessonId: ID(500),
      progress: { completedLessons: 0, totalLessons: 2 },
    },
  ],
  attempts: [],
}
const criacoes = (
  [
    ['estudio-completo', 'Meu jogo do gato', arte('h-festa')],
    ['pinta', 'Monstro verde', arte('d-monstro')],
    ['molda', 'Foguete azul', null],
  ] as const
).map(([tool, title, coverImageUrl]) => ({
  kind: 'creation' as const,
  title,
  href: `/criar?item=${tool}`,
  description: null,
  coverImageUrl,
  updatedAt: '2026-12-23T12:00:00Z',
  tool,
}))
const inicio: ExploradorInicioProps = {
  greetName: 'Lia',
  model: homeModel(retomando),
  creations: criacoes,
  criacoesFalharam: false,
  live: null,
  pintaAvailable: true,
  partes: [
    { titulo: 'O número que sobe', estado: 'feito' },
    { titulo: 'Quem faz descer', estado: 'agora' },
    { titulo: 'Conte o que mudou', estado: 'depois' },
  ],
  numeros: {
    dias: 4,
    semana: [true, true, true, false, false, false, false],
    hoje: 3,
    moedas: 120,
    xp: 340,
    mostrarDias: true,
  },
  missoes: [
    missao('a', 'lesson_complete', 1, 1),
    missao('b', 'quiz_pass', 2, 1),
    missao('c', 'studio_project_create', 1, 0),
  ],
  liga: {
    tier: 'bronze',
    weekKey: 'w',
    promotionCount: 7,
    relegationCount: 0,
    entries: [],
    myPosition: 5,
  } as ExploradorInicioProps['liga'],
  rankingShown: true,
  viewerId: VIEWER,
  priorBlocks: undefined,
  novidade: curso(5, 'Decola, foguete!', 'h-robo'),
  avisoFamilia: true,
}
const aoVivo = {
  state: 'today',
  session: {
    id: ID(600),
    title: 'Um placar para o seu jogo',
    startsAt: '2026-12-24T19:00:00.000Z',
  },
  cohort: { timeZone: 'America/Sao_Paulo' },
} as unknown as LiveTodayView

const cursoAberto = {
  id: ID(4),
  slug: 'guarda-estrelas',
  title: 'Guarda-estrelas',
  subtitle: 'Crie um placar que sobe, desce e tem uma meta.',
  coverImageUrl: arte('h-robo'),
  hasCertificate: true,
  continueLessonId: ID(501),
  progress: { completedLessons: 0, totalLessons: 3, percent: 0 },
  modules: [
    {
      id: ID(510),
      title: 'Módulo 1',
      summary: null,
      sortOrder: 0,
      chest: { unlocked: false, claimed: false, xp: 15, coins: 15 },
      lessons: ['O placar sobe e desce', 'O começo e a meta', 'O jogo inteiro'].map((title, i) => ({
        id: ID(501 + i),
        slug: `aula-${i + 1}`,
        title,
        sortOrder: i,
        estimatedMinutes: 10,
        completed: false,
        locked: i > 0,
      })),
    },
  ],
} as unknown as StudyCourseDetailView

const semCursos = new Map<string, string>()
const LOOK = { kind: 'faixa', visual: 'explorador' } as const

const ajuda = {
  text: '',
  setText() {},
  markSpoken() {},
  send() {},
  close() {},
  sending: false,
  failed: false,
  result: null,
  part: 2,
  parts: 3,
  voice: false,
  viewerId: VIEWER,
  context: 'O placar sobe e desce',
}

const TELAS: Record<string, () => ReactNode> = {
  ajuda: () => <AjudaDaAula form={ajuda} curso="Guarda-estrelas" />,
  'ajuda-enviada': () => (
    <AjudaDaAula
      form={{ ...ajuda, result: { pending: false, href: '/recados/1' } }}
      curso="Guarda-estrelas"
    />
  ),
  trancada: () => (
    <AulaTrancadaDoExplorador
      courseHref="/cursos/x"
      courseTitle="Guarda-estrelas"
      numero={2}
      anterior={{ numero: 1, href: '/cursos/x/aulas/1' }}
    />
  ),
  topo: () => (
    <div data-sz-faixa="explorador" className="flex flex-col gap-6">
      <ExploradorAulaTopo
        cursoHref="/cursos/x"
        cursoNome="Guarda-estrelas"
        percentual={50}
        moedas={120}
        partes={['feito', 'agora', 'depois']}
      />
      <LessonSectionStatus
        completed={false}
        ouvir
        items={[
          { kind: 'VIDEO_GATE_NOT_WATCHED', text: 'Veja o vídeo até o fim (você já viu 0%)' },
        ]}
      />
    </div>
  ),
  fim: () => (
    <ExploradorAulaConcluida
      ouvir
      ganhos={{ xpAwarded: 10, coinsAwarded: 5, streak: { current: 4 } } as never}
      previsoes={{ certas: 2, total: 3 }}
      proximaHref="/cursos/x/aulas/2"
      cursoHref="/cursos/x"
      conte={<ExploradorConte lessonId={ID(501)} viewerId={VIEWER} contexto="Aula" voz={false} />}
      onFechar={() => {}}
    />
  ),
  avaliar: () => (
    <AvaliarCursoExplorador
      curso="Guarda-estrelas"
      capa={arte('h-robo')}
      notaInicial={0}
      salvando={false}
      voz={false}
      viewerId={VIEWER}
      onNota={async () => true}
      onPorque={async () => true}
      onFechar={() => {}}
      trilhaHref="/trilhas"
    />
  ),
  versoes: () => (
    <DuasVersoesDoExplorador
      titulo="Este jogo mudou em outro computador."
      icone={Gamepad2}
      carregar={async () => ({
        daqui: { quando: Date.now() - 60_000, capa: arte('h-robo') },
        outra: { quando: Date.now() - 86_400_000, capa: null },
      })}
      trocando={false}
      aviso={null}
      onTrocar={() => {}}
      onFechar={() => {}}
    />
  ),
  novidades: () => (
    <PlatformRenovationNotice enabled profileId={VIEWER}>
      {null}
    </PlatformRenovationNotice>
  ),
  menu: () => (
    <div className="mt-[34rem] w-60 bg-[#0f1a33] p-2">
      <UserMenu
        variant="card"
        bandLabel="Explorador"
        user={
          {
            id: VIEWER,
            firstName: 'Lia',
            lastName: null,
            email: 'crianca@exemplo.test',
            avatarUrl: null,
            activeProfile: { id: VIEWER, name: 'Lia' },
          } as never
        }
      />
    </div>
  ),
  inicio: () => <ExploradorInicio {...inicio} />,
  primeira: () => (
    <ExploradorInicio {...inicio} model={homeModel(vazio)} creations={[]} partes={[]} />
  ),
  pronto: () => (
    <ExploradorInicio
      {...inicio}
      missoes={inicio.missoes.map((m) => ({ ...m, progress: m.target, completed: true }))}
      numeros={{ ...inicio.numeros!, semana: [true, true, true, true, false, false, false] }}
    />
  ),
  'ao-vivo': () => <ExploradorInicio {...inicio} live={aoVivo} creations={[]} criacoesFalharam />,
  aprender: () => (
    <>
      <ExploradorTopo titulo="Aprender" fala={['Aprender']} />
      <AprenderLista
        look={LOOK}
        band="explorador"
        view={trilhas}
        catalog={null}
        paraFazer={
          <ParaFazerDestaque
            view={{ ...pedidos, school: pedidos.school?.slice(0, 1) ?? null }}
            look={LOOK}
            adulto={false}
            courseSlugs={semCursos}
          />
        }
      />
    </>
  ),
  'sem-trilhas': () => (
    <AprenderLista
      look={LOOK}
      band="explorador"
      view={{ ...trilhas, official: [], challenges: null }}
      catalog={null}
    />
  ),
  pedidos: () => (
    <>
      <ExploradorTopo
        titulo="Pedidos para você"
        fala={['Pedidos para você.']}
        voltar={{ href: '/trilhas', rotulo: 'Voltar para Aprender' }}
      />
      <ParaFazerDoExplorador view={pedidos} courseSlugs={semCursos} />
    </>
  ),
  'pedidos-vazio': () => (
    <ParaFazerDoExplorador
      view={{ school: [], family: [], continuing: [], partial: false }}
      courseSlugs={semCursos}
    />
  ),
  trilha: () => <FaiscaTrilha track={criacao} viewerId={VIEWER} readOnly={false} compacta />,
  lista: () => (
    <FaiscaTrilha track={criacao} viewerId={VIEWER} initialView="list" readOnly={false} compacta />
  ),
  curso: () => (
    <CursoDoExplorador
      course={cursoAberto}
      voltar={{ href: '/trilhas', label: 'Voltar à trilha' }}
      posicao="Criação de Jogos · curso 4 de 8"
      partes={inicio.partes}
    />
  ),
  mural: () => <JogoNoMural href="/cursos/x/aulas/y" conferindo={false} />,
  desafios: () => (
    <DesafiosDoExplorador
      faixa="Construtor"
      grupos={[{ id: ID(110), titulo: 'Criação de Jogos', itens: trilhas.challenges?.items ?? [] }]}
    />
  ),
}

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
const Tela = TELAS[tela]
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = 'explorador'

createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <PlatformSupports band="explorador" viewerId={VIEWER} readOnly={false}>
          {/* O lugar do menu lateral no computador, para a página ter a largura do app. */}
          <main data-sz-pagina data-tela={tela} className="min-h-dvh bg-background lg:pl-[17.5rem]">
            {tela === 'fechado' ? (
              <CursoIndisponivel />
            ) : Tela ? (
              <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
                <Tela />
              </KidsBand>
            ) : null}
          </main>
        </PlatformSupports>
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
