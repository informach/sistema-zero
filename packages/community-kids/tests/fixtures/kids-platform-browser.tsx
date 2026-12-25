import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { AppSidebar } from '../../src/components/kids/app-sidebar'
import { ArquitetoCriacoes } from '../../src/components/kids/arquiteto/arquiteto-criacoes'
import {
  ArquitetoAulaTrancada,
  ArquitetoCurso,
} from '../../src/components/kids/arquiteto/arquiteto-curso'
import {
  ArquitetoHome,
  ParaRetomar,
  ParaRetomarItem,
} from '../../src/components/kids/arquiteto/arquiteto-home'
import { ArquitetoTrilha } from '../../src/components/kids/arquiteto/arquiteto-trilha'
import { TrackExplorer } from '../../src/components/kids/band-tracks/track-explorer'
import { ExploradorHome } from '../../src/components/kids/explorador/explorador-home'
import { ExploradorInicio } from '../../src/components/kids/explorador/explorador-inicio'
import { FaiscaApoios } from '../../src/components/kids/faisca/faisca-apoios'
import {
  FaiscaAulaConcluida,
  FaiscaAulaTopo,
  FaiscaRespostaFaixa,
} from '../../src/components/kids/faisca/faisca-aula'
import { FaiscaCriar, type FaiscaEscolha } from '../../src/components/kids/faisca/faisca-criar'
import { FaiscaCursoHeroi } from '../../src/components/kids/faisca/faisca-curso-heroi'
import { FaiscaEspacoTopo } from '../../src/components/kids/faisca/faisca-espaco'
import {
  FaiscaNaoAbriu,
  FaiscaPedacoNaoVeio,
  FaiscaVazio,
} from '../../src/components/kids/faisca/faisca-estados'
import { FaiscaTrilha } from '../../src/components/kids/faisca/faisca-trilha'
import { AprenderLista } from '../../src/components/kids/faixa/aprender-faixa'
import { EsperaDaPlataforma } from '../../src/components/kids/faixa/esperas'
import { FamilyWatchNotice } from '../../src/components/kids/family-watch-notice'
import { FocusModeProvider } from '../../src/components/kids/focus-mode'
import { FaiscaHome } from '../../src/components/kids/home/faisca-home'
import { HomeEntry } from '../../src/components/kids/home/home-entry'
import { MobileTabbar, MobileTopbar } from '../../src/components/kids/mobile-nav'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { PlatformPreferences } from '../../src/components/kids/platform-preferences'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { KidsTeacherUnreadProvider } from '../../src/components/kids/teacher-unread-provider'
import { homeModel } from '../../src/lib/home-model'
import type { SessionUserWithAvatar } from '../../src/lib/types'
import {
  arqClassification,
  arqCriacoes,
  arqCurso,
  arqGamification,
  arqLiga,
  arqTrackItem,
  arqTracksView,
  arqTrilha,
} from './arquiteto-data'
import {
  ArquitetoCompletionFixture,
  FaiscaCompletionFixture,
  LessonNavigationFixture,
} from './faisca-lesson-navigation'
import { emptyHome, homeCourse, homeCreation } from './home-data'
import { learningTrack, learningTrackItem, learningTracks } from './learning-track'

// Real UI and presentation models; controlled transport/Next navigation are visual boundaries only.
// This fixture does not prove Auth, BFF, database authorization or deployed application readiness.
// Native anchor navigation retains the fixture persona, which production resolves from its session.
const params = new URLSearchParams(location.search)
// O Criar da Faísca: as quatro escolhas (`?state=adulto` põe o Molda fora do acesso da conta) e
// Minhas criações com as ferramentas misturadas, a ideia do Pensa incluída.
const criarEscolhas: FaiscaEscolha[] = (
  [
    ['pinta', 'Pinta', '/pinta'],
    ['molda', 'Molda', '/molda'],
    ['estudio-completo', 'Estúdio', '/estudio'],
    ['pensa', 'Pensa', '/pensa'],
  ] as const
).map(([id, nome, href]) => ({
  id,
  frase: `no ${nome}`,
  estado:
    id === 'molda' && params.get('state') === 'adulto'
      ? { tipo: 'adulto' }
      : { tipo: 'abre', href },
}))
const criarCriacoes = [
  homeCreation,
  { ...homeCreation, title: 'A festa do gato', href: '/pensa?quadro=1', tool: 'pensa' as const },
  {
    ...homeCreation,
    title: 'O gato e a estrela',
    href: '/estudio?p=1',
    tool: 'estudio-completo' as const,
  },
  { ...homeCreation, title: 'Torre', href: '/molda?m=1', tool: 'molda' as const },
  { ...homeCreation, title: 'A casa da vovó', href: '/pinta?d=2' },
  { ...homeCreation, title: 'Meu foguete', href: '/molda?m=2', tool: 'molda' as const },
]
const band = AgeBandSchema.parse(params.get('band') ?? sessionStorage.getItem('visual-band'))
sessionStorage.setItem('visual-band', band)
const state = params.get('state') ?? 'start'
const viewerId = '11111111-1111-4111-8111-111111111111'
const user: SessionUserWithAvatar = {
  id: viewerId,
  email: '',
  firstName: 'Lia',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Lia' },
  avatarUrl: null,
}
function navigate(href: string) {
  const next = new URL(href, location.origin)
  next.searchParams.set('band', band)
  next.searchParams.set('state', state)
  location.assign(next)
}
const router = {
  bfcacheId: 'kids-platform-qa',
  back: () => history.back(),
  forward: () => history.forward(),
  refresh: () => location.reload(),
  hmrRefresh() {},
  push: navigate,
  replace: navigate,
  prefetch() {},
}
const sources = emptyHome()
if (state === 'resume') sources.creations = [{ items: [homeCreation], complete: true }]
if (state === 'review') sources.courses = [homeCourse(3)]
if (state === 'unavailable') {
  sources.courses = null
  sources.attempts = null
}
const model = homeModel(sources)
const entry = <HomeEntry band={band} model={model} />
function Fixture() {
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={location.pathname}>
        <PlatformSupports viewerId={viewerId} band={band} readOnly={false}>
          <KidsTeacherUnreadProvider viewerId={viewerId}>
            <FocusModeProvider viewerId={viewerId}>
              <div className="flex min-h-screen">
                <AppSidebar
                  user={band === 'arquiteto' ? { ...user, firstName: 'Bia' } : user}
                  gamification={band === 'arquiteto' ? arqGamification : null}
                  presentationBand={band}
                />
                <div className="min-w-0 flex-1">
                  <MobileTopbar
                    user={user}
                    gamification={
                      location.pathname === '/perfil' && band === 'faisca' ? arqGamification : null
                    }
                    presentationBand={band}
                  />
                  <main
                    className={`mx-auto space-y-6 px-4 pt-6 pb-28 md:px-8 ${band === 'arquiteto' ? 'max-w-[73.25rem] lg:px-10' : 'max-w-5xl'}`}
                    data-ready="true"
                  >
                    {location.pathname === '/aula-arquiteto-concluida' ? (
                      <ArquitetoCompletionFixture />
                    ) : location.pathname === '/aula-fim' ? (
                      <FaiscaCompletionFixture />
                    ) : location.pathname === '/aula-player' ? (
                      <LessonNavigationFixture
                        viewerId={viewerId}
                        feedbackVariant={band === 'construtor' ? 'construtor' : 'faisca'}
                      />
                    ) : location.pathname === '/estados' ? (
                      <EstadosFixture state={state} />
                    ) : location.pathname === '/criar' && band === 'arquiteto' ? (
                      <ArquitetoCriacoes
                        criacoes={arqCriacoes}
                        incompleta={false}
                        etiquetas={{ '/criacao-3': '3 dúvidas abertas' }}
                      />
                    ) : location.pathname === '/criar' ? (
                      <FaiscaCriar
                        fala={kidsPageCopy('faisca').create}
                        escolhas={criarEscolhas}
                        criacoes={
                          params.get('state') === 'erro'
                            ? null
                            : params.get('state') === 'start'
                              ? []
                              : criarCriacoes
                        }
                        completo={params.get('state') !== 'erro'}
                        apoios={<FaiscaApoios />}
                      />
                    ) : location.pathname === '/espaco' ? (
                      <FaiscaEspacoTopo
                        nome="Lia"
                        fotoDoAvatar={null}
                        trilhas={learningTracks('faisca')}
                      />
                    ) : location.pathname === '/ajuda' ? (
                      <ChamarAdulto grande />
                    ) : location.pathname === '/aula' ? (
                      <>
                        <FaiscaAulaTopo
                          cursoHref="/curso"
                          cursoNome="O caminho da estrela"
                          percentual={75}
                          estrelas={2}
                        />
                        <div className="kids-carta h-96" />
                        {state === 'fim' ? (
                          <FaiscaAulaConcluida
                            feitos={['O gato chegou na estrela', 'Usou o bloco pular']}
                            proximaHref="/curso"
                            cursoHref="/curso"
                            onFechar={() => {}}
                          />
                        ) : (
                          <FaiscaRespostaFaixa
                            resposta={{
                              passed: state !== 'quase',
                              objectives: [
                                {
                                  label: 'O gato chegou na estrela.',
                                  hint: 'Use a seta para a direita.',
                                  optional: false,
                                  passed: state !== 'quase',
                                },
                              ],
                            }}
                            onFechar={() => {}}
                            continuationAction={<a href="/aula-player">Continuar aula</a>}
                          />
                        )}
                      </>
                    ) : location.pathname === '/curso' && band === 'arquiteto' ? (
                      <ArquitetoCurso
                        course={arqCurso()}
                        voltar={{ href: '/trilha', label: 'Criação de Jogos · Arquiteto' }}
                        posicao="Curso 4 de 9"
                        caminho={<p>Caminho</p>}
                        viewerId={viewerId}
                        initialView="list"
                        readOnly
                      />
                    ) : location.pathname === '/aula-trancada' && band === 'arquiteto' ? (
                      <ArquitetoAulaTrancada
                        courseHref="/curso"
                        courseTitle="Jogo de plataforma"
                        anterior={{ titulo: 'Duas soluções para o pulo', href: '/curso' }}
                      />
                    ) : location.pathname === '/curso' ? (
                      <FaiscaCursoHeroi
                        titulo="O caminho da estrela"
                        frase="Leve o gato até a estrela."
                        capa={null}
                        concluidas={1}
                        total={3}
                      />
                    ) : location.pathname === '/trilha' && band === 'arquiteto' ? (
                      <ArquitetoTrilha
                        track={arqTrilha()}
                        viewerId={viewerId}
                        initialView={state === 'mapa' ? 'path' : 'list'}
                        readOnly
                        cabecalho={
                          <h1 className="sz-display text-[2.375rem]">{arqTrilha().name}</h1>
                        }
                        progresso={<div className="aq-carta p-5">3 de 9 cursos</div>}
                        lado={<div className="aq-carta p-5">Nesta trilha você vai</div>}
                      />
                    ) : location.pathname === '/aprender-mais' ? (
                      // Marco C (C1): o Aprender numa coluna só, nas 7 faixas.
                      <AprenderLista
                        look={
                          band === 'arquiteto'
                            ? { kind: 'arquiteto' }
                            : band === 'faisca' ||
                                band === 'explorador' ||
                                band === 'construtor' ||
                                band === 'inventor'
                              ? { kind: 'faixa', visual: band }
                              : { kind: 'kids' }
                        }
                        band={band}
                        catalog={null}
                        view={{
                          ...learningTracks(band),
                          official: [
                            learningTrack(),
                            {
                              ...learningTrack(),
                              id: 'mat',
                              name: 'Matemática',
                              areaSlug: 'matematica',
                              done: 0,
                            },
                            {
                              ...learningTrack(),
                              id: 'arte',
                              name: 'Arte',
                              areaSlug: 'arte',
                              done: 3,
                            },
                          ],
                          free: [],
                          review: [
                            {
                              ...learningTrack(),
                              id: 'rev',
                              name: 'Criação de Jogos · Faísca',
                              done: 7,
                            },
                          ],
                          allAges: [{ ...learningTrackItem(1), title: 'Jogo da memória' }],
                          challenges: {
                            band: 'inventor',
                            items: [
                              {
                                ...learningTrackItem(2),
                                title: 'Desafio do labirinto',
                                trackId: learningTrack().id,
                                trackName: learningTrack().name,
                                trackAreaSlug: learningTrack().areaSlug,
                              },
                            ],
                          },
                        }}
                      />
                    ) : location.pathname === '/trilhas' &&
                      (band === 'faisca' ||
                        band === 'explorador' ||
                        band === 'construtor' ||
                        band === 'inventor') ? (
                      <FaiscaTrilha
                        track={learningTrack()}
                        viewerId={viewerId}
                        inventor={band === 'inventor'}
                        compacta={band !== 'faisca'}
                        passos={
                          band === 'construtor'
                            ? [
                                'Conheça a proposta e suas partes.',
                                'Monte uma versão pequena e teste uma regra.',
                                'Revise o que mudou e explique sua escolha.',
                              ]
                            : undefined
                        }
                      />
                    ) : location.pathname === '/trilhas' ? (
                      <TrackExplorer track={learningTrack()} viewerId={viewerId} band={band} />
                    ) : location.pathname === '/perfil' ? (
                      <PlatformPreferences />
                    ) : band === 'arquiteto' ? (
                      <ArquitetoHome
                        greetName="Bia"
                        bandName="Arquiteto"
                        model={homeModel({
                          ...sources,
                          courses:
                            state === 'start'
                              ? []
                              : [
                                  {
                                    ...homeCourse(3, 'aula-4'),
                                    title: 'Curso 3 · Jogo de plataforma',
                                    progress: { completedLessons: 3, totalLessons: 7 },
                                  },
                                ],
                          tracks: {
                            ...arqTracksView(),
                            official: [arqTrilha()],
                            challenges: {
                              band: 'visionario',
                              items: [],
                            },
                            free: [],
                            review: [],
                            allAges: [],
                          },
                        })}
                        creations={state === 'start' ? [] : arqCriacoes}
                        gamification={state === 'start' ? null : arqGamification}
                        semana={{
                          xpSemana: 340,
                          diasSeguidos: 12,
                          dias: [true, true, false, true, true, false, false],
                          hoje: 4,
                          mostrarDias: true,
                        }}
                        liga={arqLiga}
                        rankingShown
                        missoes={[]}
                        retomada={{
                          aula: 'Duas soluções para o pulo',
                          partes: [
                            { titulo: 'Veja', estado: 'feito' },
                            { titulo: 'Mude', estado: 'feito' },
                            { titulo: 'Teste', estado: 'feito' },
                            { titulo: 'Compare', estado: 'agora' },
                            { titulo: 'Integre', estado: 'depois' },
                            { titulo: 'Explique', estado: 'depois' },
                            { titulo: 'Envie', estado: 'depois' },
                          ],
                          proxima: {
                            titulo: 'Compare',
                            objetivo:
                              'Escolha o pulo que funciona nos três casos de teste e explique o critério.',
                          },
                        }}
                        trilha={arqTrilha()}
                        desafio={{
                          ...arqTrackItem(6),
                          title: 'Inimigo que muda de comportamento',
                          subtitle: 'Quando perder metade da vida, ele muda de estado',
                          pedagogicalClassifications: [arqClassification('Máquina de estados')],
                        }}
                        paraRetomar={
                          <ParaRetomar>
                            <ParaRetomarItem
                              href="/estudio"
                              tipo="teste"
                              titulo='Caso "Teto baixo" falhou'
                              detalhe="Pulo duplo · Estúdio · ontem"
                            />
                            <ParaRetomarItem
                              href="/pensa"
                              tipo="duvida"
                              titulo="O pulo por tempo deixa subir em parede?"
                              detalhe="Dúvida aberta · Mapa do jogo · Pensa"
                            />
                          </ParaRetomar>
                        }
                        viewerId={viewerId}
                        jaProgramou={state === 'start' ? 'blocos' : undefined}
                      />
                    ) : band === 'explorador' ? (
                      <ExploradorInicio
                        greetName="Lia"
                        pintaAvailable
                        model={model}
                        creations={sources.creations.flatMap((read) => read.items)}
                        partes={
                          state === 'resume'
                            ? []
                            : [
                                { titulo: 'Veja', estado: 'feito' },
                                { titulo: 'Mude', estado: 'agora' },
                                { titulo: 'Teste', estado: 'depois' },
                                { titulo: 'Conte', estado: 'depois' },
                              ]
                        }
                        numeros={{
                          dias: 4,
                          semana: [true, true, true, true, false, false, false],
                          hoje: 3,
                          moedas: 120,
                          xp: 340,
                          mostrarDias: true,
                        }}
                        missoes={[
                          {
                            slug: 'aula',
                            cadence: 'daily',
                            goalType: 'lesson_complete',
                            target: 1,
                            progress: 1,
                            completed: true,
                            claimed: false,
                            rewardXp: 10,
                            rewardCoins: 5,
                            periodKey: 'd',
                          },
                          {
                            slug: 'quiz',
                            cadence: 'daily',
                            goalType: 'quiz_passed',
                            target: 2,
                            progress: 1,
                            completed: false,
                            claimed: false,
                            rewardXp: 10,
                            rewardCoins: 5,
                            periodKey: 'd',
                          },
                        ]}
                        liga={{
                          tier: 'bronze',
                          weekKey: 'w:2026-12-07',
                          promotionCount: 7,
                          relegationCount: 0,
                          entries: [],
                          myPosition: 5,
                        }}
                        rankingShown
                        viewerId={viewerId}
                        priorBlocks={undefined}
                        criacoesFalharam={false}
                        live={null}
                        novidade={null}
                        avisoFamilia={false}
                      />
                    ) : band === 'construtor' ? (
                      <ExploradorHome
                        faixa={band}
                        greetName="Lia"
                        pintaAvailable
                        pensaAvailable
                        model={model}
                        creations={sources.creations.flatMap((read) => read.items)}
                        partes={
                          state === 'resume'
                            ? []
                            : [
                                { titulo: 'Veja', estado: 'feito' },
                                { titulo: 'Mude', estado: 'agora' },
                                { titulo: 'Teste', estado: 'depois' },
                                { titulo: 'Conte', estado: 'depois' },
                              ]
                        }
                        numeros={{
                          dias: 4,
                          semana: [true, true, true, true, false, false, false],
                          hoje: 3,
                          moedas: 120,
                          xp: 340,
                          mostrarDias: true,
                        }}
                        missoes={[
                          {
                            slug: 'aula',
                            cadence: 'daily',
                            goalType: 'lesson_complete',
                            target: 1,
                            progress: 1,
                            completed: true,
                            claimed: false,
                            rewardXp: 10,
                            rewardCoins: 5,
                            periodKey: 'd',
                          },
                          {
                            slug: 'quiz',
                            cadence: 'daily',
                            goalType: 'quiz_passed',
                            target: 2,
                            progress: 1,
                            completed: false,
                            claimed: false,
                            rewardXp: 10,
                            rewardCoins: 5,
                            periodKey: 'd',
                          },
                        ]}
                        liga={{
                          tier: 'prata',
                          weekKey: 'w:2026-12-07',
                          promotionCount: 7,
                          relegationCount: 2,
                          entries: [],
                          myPosition: 5,
                        }}
                        rankingShown
                        viewerId={viewerId}
                        priorBlocks={undefined}
                      />
                    ) : band === 'faisca' ? (
                      <FaiscaHome
                        greetName="Lia"
                        pintaAvailable
                        model={model}
                        creations={
                          state === 'resume'
                            ? [
                                homeCreation,
                                { ...homeCreation, href: '/pinta?desenho=2', title: 'A lagoa' },
                                { ...homeCreation, href: '/pinta?desenho=3', title: 'O sapo' },
                              ]
                            : []
                        }
                        novidade={{
                          courseId: 'id-farol',
                          courseSlug: 'farol',
                          title: 'A Chave do Farol',
                          subtitle: null,
                          coverImageUrl: null,
                          access: { accessType: 'course', expiresAt: null },
                          progress: { completedLessons: 0, totalLessons: 12, percent: 0 },
                          continueLessonId: null,
                        }}
                        avisoFamilia={<FamilyWatchNotice variante="faisca" />}
                      />
                    ) : (
                      <>
                        <h1 className="sz-display text-3xl">Olá, Lia!</h1>
                        {entry}
                      </>
                    )}
                  </main>
                  <MobileTabbar presentationBand={band} arquipelagoLiberado={params.has('game')} />
                </div>
              </div>
            </FocusModeProvider>
          </KidsTeacherUnreadProvider>
        </PlatformSupports>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)

/** Os estados da Faísca (canvas de 16/12/2026), na moldura dos editores embarcados. */
function EstadosFixture({ state }: { state: string | null }) {
  if (state === 'nao-abriu')
    return (
      <div className="flex min-h-[34rem] flex-col">
        <FaiscaNaoAbriu
          titulo="O Pinta não abriu"
          detalhe="Seus desenhos continuam guardados."
          tentarDeNovo={() => {}}
        />
      </div>
    )
  if (state === 'pedaco') return <FaiscaPedacoNaoVeio titulo="Uma parte não veio agora." />
  if (state === 'vazio') return <FaiscaVazio frase="Esta trilha ainda está vazia." adulto />
  if (state === 'vazio-galeria')
    return (
      <FaiscaVazio
        frase="Ainda não tem desenho aqui."
        acao={{ href: '/pinta', rotulo: 'Desenhar', ferramenta: 'pinta' }}
      />
    )
  return (
    <div className="flex min-h-[34rem] flex-col">
      <EsperaDaPlataforma
        faixa={band}
        momento={state === 'demorando' ? 'estudio' : 'pinta'}
        lugar={state === 'aula' ? 'parte' : 'tela'}
        tentarDeNovo={() => {}}
      />
    </div>
  )
}
