import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultGamificationProvider } from '../../src/components/community/gamification-provider'
import { CursoView } from '../../src/components/familia/aprender/cursos/curso-view'
import { BandTrackPage, TrilhaQueFalhou } from '../../src/components/familia/learn/band-track-page'
import { LearnCatalog } from '../../src/components/familia/learn/learn-catalog'
import { entradaCurso } from '../../src/lib/entrada-curso'
import {
  aprenderDeExemplo,
  aprenderFamilia,
  aulaDeExemplo,
  cursoDataDeExemplo,
  MARIANA,
  SOFIA,
  THEO,
  trilhaDeExemplo,
  type VariacaoDoAprender,
} from './aprender-cursos-exemplo'
import { useRoteadorAprender } from './roteador-aprender'

/**
 * As telas de cursos da Mesa da família (lote 4) com os componentes reais e a moldura: o Aprender
 * (`/aprender?variacao=completo|falha|sem-crianca`), a trilha (`/aprender/trilhas/<id>`, e
 * `?variacao=falha`), o curso (`/cursos/<slug>`) e a aula (`/cursos/<slug>/aulas/<id>`, o
 * `LessonPlayer` de verdade). Os dados chegam como as leituras do servidor entregam (já lidos);
 * o que a tela grava passa pelo transporte da prova (`mesa-cursos-browser.mjs`). O roteador da
 * prova troca a URL de verdade (a busca e os filtros vivem nela).
 */
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

function Tela({ url }: { url: URL }) {
  const variacao = url.searchParams.get('variacao')
  if (url.pathname === '/aprender' && variacao?.startsWith('familia-'))
    return <LearnCatalog data={aprenderFamilia(variacao.slice(8))} />
  if (url.pathname === '/aprender')
    return <LearnCatalog data={aprenderDeExemplo((variacao ?? 'completo') as VariacaoDoAprender)} />
  if (url.pathname.startsWith('/aprender/trilhas/')) {
    if (variacao === 'falha') return <TrilhaQueFalhou />
    const trilha = trilhaDeExemplo()
    return <BandTrackPage track={trilha.track} outras={trilha.outras} locked={trilha.locked} />
  }
  if (url.pathname.includes('/aulas/')) {
    const aula = aulaDeExemplo()
    return (
      <LessonPlayer
        course={aula.course}
        lesson={aula.lesson}
        nextLessonHref={null}
        viewerWatermark={null}
        viewerId={MARIANA}
        viewerSessionId={null}
        lessonDraftsEnabled={false}
        creationSharingEnabled={false}
        viewer={{ firstName: 'Mariana', lastName: 'Lima', email: null, avatarUrl: null }}
        shareUrl={null}
        anotacoes={variacao === 'falha' ? { state: 'falhou' } : aula.anotacoes}
        parents
      />
    )
  }
  if (variacao === 'familia-curso') {
    const slug = url.pathname.split('/')[2] ?? ''
    const entrada = entradaCurso(slug)
    if (!entrada) throw new Error('Curso sem capa')
    const data = cursoDataDeExemplo()
    const curso = data.course
    const titulos = Object.keys(entrada.summaries)
    const vivi = entrada.name === 'Vivi'
    const feitas = vivi ? 2 : 0
    const total = titulos.length
    const primeira = curso.modules[0]
    if (!primeira) throw new Error('Módulo ausente')
    const aulas = primeira.lessons
      .slice(0, total)
      .map((a, i) => ({ ...a, title: titulos[i] ?? a.title, completed: i < feitas }))
    return (
      <CursoView
        entrada={entrada}
        data={{
          ...data,
          saved: false,
          accessPeriod: vivi ? 'Acesso até 05/05/2027, 16:00 (horário de Brasília)' : null,
          nota: {
            state: 'ok',
            value: vivi
              ? {
                  text: 'Avisar antes de guardar os brinquedos e observar o que ajuda na transição.',
                  lessonId: aulas[1]?.id ?? null,
                }
              : null,
          },
          course: {
            ...curso,
            slug,
            title: vivi
              ? 'Como ajudar seu filho autista a lidar com frustrações e evitar crises'
              : curso.title,
            subtitle: null,
            presenterName: entrada.name,
            presenterPhotoUrl: null,
            accessReason: vivi ? 'direct-purchase' : 'parents',
            materialLessonIds: [],
            progress: {
              ...curso.progress,
              totalLessons: total,
              completedLessons: feitas,
              percent: (100 * feitas) / total,
            },
            continueLessonId: vivi ? (aulas[2]?.id ?? null) : null,
            modules: [{ ...primeira, lessons: aulas }],
          },
        }}
      />
    )
  }
  return <CursoView data={cursoDataDeExemplo()} />
}

function Fixture() {
  const { url, router } = useRoteadorAprender()
  const codigo = url.searchParams.get('variacao') ?? ''
  const semCrianca =
    codigo === 'sem-crianca' || (codigo.startsWith('familia-') && codigo !== 'familia-kids')
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={url.pathname}>
        <SearchParamsContext.Provider value={url.searchParams as never}>
          <AdultGamificationProvider initial={null}>
            <CommunityFrame
              user={user}
              banner={null}
              temCrianca={!semCrianca}
              criancas={
                semCrianca
                  ? []
                  : [
                      { id: THEO, name: 'Theo', band: 'explorador' as const },
                      { id: SOFIA, name: 'Sofia', band: 'inventor' as const },
                    ]
              }
              nickname="Lua Criadora"
            >
              <Tela url={url} />
            </CommunityFrame>
          </AdultGamificationProvider>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
