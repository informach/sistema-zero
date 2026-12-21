import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LearnCatalog } from '../../src/components/familia/learn/learn-catalog'
import { aprenderDeExemplo } from './aprender-cursos-exemplo'

/**
 * O Aprender (Mesa da família, lote 4) sozinho, sem a moldura: o `LearnCatalog` real com os dados
 * de exemplo das pranchas e um roteador de prova que troca a URL de verdade (a busca e os filtros
 * vivem em `?q=&acesso=&ordem=`). As telas inteiras, com a moldura, ficam em
 * `mesa-cursos-browser.mjs`; esta prova olha só a Minha lista e os filtros.
 */
function Fixture() {
  const [href, setHref] = useState(() => window.location.pathname + window.location.search)
  const url = useMemo(() => new URL(href, window.location.origin), [href])
  const router = useMemo(() => {
    const go = (next: string) => {
      const target = new URL(next, window.location.href)
      window.history.replaceState(null, '', target.pathname + target.search + target.hash)
      setHref(target.pathname + target.search)
    }
    return { back() {}, forward() {}, refresh() {}, prefetch() {}, push: go, replace: go }
  }, [])
  const data = useMemo(() => aprenderDeExemplo(), [])
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={url.pathname}>
        <SearchParamsContext.Provider value={url.searchParams as never}>
          <main id="conteudo" className="flex flex-col pb-16">
            <LearnCatalog data={data} />
          </main>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
