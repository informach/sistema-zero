import type { SchoolStaffRole } from '@sistemazero/core/institutions'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { EscolaSidebarView } from '../../src/components/escola-sidebar-view'

/**
 * A casca real do Escola (o menu escuro e a área clara) em volta da tela da prova no navegador. O
 * `refresh` do roteador só conta (`window.__escolaRefreshes`): no app ele relê os dados do servidor
 * sem perder o recado da tela, e aqui os dados são fixos.
 */
const router = {
  back() {},
  forward() {},
  refresh() {
    const w = window as unknown as { __escolaRefreshes?: number }
    w.__escolaRefreshes = (w.__escolaRefreshes ?? 0) + 1
  },
  push(href: string) {
    window.location.assign(href)
  },
  replace(href: string) {
    window.location.replace(href)
  },
  prefetch() {},
}

export function mountEscolaScreen(
  screen: ReactNode,
  options: { pathname: string; role?: SchoolStaffRole; shell?: boolean; personName?: string } = {
    pathname: '/',
  },
) {
  const root = document.getElementById('root')
  if (!root) throw new Error('Raiz da prova ausente.')
  createRoot(root).render(
    <AppRouterContext.Provider value={router as never}>
      {options.shell === false ? (
        screen
      ) : (
        <div className="escola-app">
          <EscolaSidebarView
            staffRole={options.role ?? 'gestao'}
            pathname={options.pathname}
            personName={options.personName ?? 'Renata'}
            unit={{ name: 'Escola Ipê Amarelo', unitName: 'Unidade Centro' }}
          />
          <main id="conteudo" className="escola-main">
            {screen}
          </main>
        </div>
      )}
    </AppRouterContext.Provider>,
  )
}
