import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LearnCatalog } from '../../src/components/familia/learn/learn-catalog'
import type { BandTrackCard, LearnCourse } from '../../src/lib/learn-shelves'

/**
 * 1.8 (proposta Família): o Aprender real em prateleiras, com um roteador de prova que troca a URL
 * de verdade (as abas e os filtros vivem em `?aba=` e `?q=&acesso=&ordem=`). Dados fictícios.
 */
let seq = 0
function course(
  title: string,
  overrides: Partial<LearnCourse> & { done?: number; total?: number } = {},
): LearnCourse {
  seq += 1
  const { done, total = 6, ...rest } = overrides
  return {
    courseId: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    courseSlug: `curso-${seq}`,
    title,
    subtitle: null,
    coverImageUrl: null,
    hasAccess: true,
    salesPageUrl: null,
    track: '2d',
    level: 'iniciante',
    progress:
      done === undefined
        ? null
        : {
            completedLessons: done,
            totalLessons: total,
            percent: Math.round((done / total) * 100),
          },
    ...rest,
  }
}

const courses: LearnCourse[] = [
  course('Por onde começar', { level: 'primeiros-passos', done: 6 }),
  course('O farol que pisca', { done: 2 }),
  course('Ilha dos símbolos'),
  course('Ponte e relógio', { level: 'intermediario' }),
  course('Cabana das peças', { level: 'avancado', hasAccess: false }),
  course('Primeiro mundo 3D', { track: '3d', level: 'iniciante', done: 1, total: 4 }),
  course('Câmera e luz', { track: '3d', level: 'intermediario' }),
]

// As trilhas do adulto (a faixa Realizador e as livres), como a leitura de trilhas devolve.
const bandTracks: BandTrackCard[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Vida digital em família',
    objective: 'Combinar telas e jogos em casa.',
    areaSlug: null,
    ageBand: null,
    done: 1,
    total: 3,
    kinds: ['course', 'course', 'course'],
  },
]

function Fixture() {
  const [href, setHref] = useState(() => window.location.pathname + window.location.search)
  const url = useMemo(() => new URL(href, window.location.origin), [href])
  const router = useMemo(() => {
    const go = (next: string) => {
      const target = new URL(next, window.location.href)
      window.history.replaceState(null, '', target.pathname + target.search)
      setHref(target.pathname + target.search)
    }
    return { back() {}, forward() {}, refresh() {}, prefetch() {}, push: go, replace: go }
  }, [])
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={url.pathname}>
        <SearchParamsContext.Provider value={url.searchParams as never}>
          <main className="sz-page flex flex-col gap-8 pt-8 pb-16">
            <h1 className="sz-h1">Aprender</h1>
            <LearnCatalog
              courses={courses}
              saved={[{ courseId: courses[2]?.courseId ?? '' }]}
              bandTracks={bandTracks}
            />
          </main>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
