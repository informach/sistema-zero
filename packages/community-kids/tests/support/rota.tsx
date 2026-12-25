import { afterAll, mock } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'

const nada = () => {}
const rota = { back: nada, forward: nada, refresh: nada, push: nada, replace: nada, prefetch: nada }

/** O `wrapper` do `render` para a tela que usa o roteador sem que o teste olhe para onde ele vai. */
export function ComRota({ children }: { children: ReactNode }) {
  return <AppRouterContext.Provider value={rota as never}>{children}</AppRouterContext.Provider>
}

/**
 * Troca partes do `next/navigation` só neste arquivo e devolve as de verdade no fim. O
 * `mock.module` do Bun vale para todos os arquivos seguintes: um roteador com só `push` deixado
 * para trás derruba, longe daqui, a tela que chama `refresh` (o Linux do CI lê os arquivos em outra
 * ordem). Chame antes de importar a tela.
 */
export async function fingirNavegacao(troca: Record<string, unknown>): Promise<void> {
  const deVerdade = { ...(await import('next/navigation')) }
  mock.module('next/navigation', () => ({ ...deVerdade, ...troca }))
  afterAll(() => {
    mock.module('next/navigation', () => deVerdade)
  })
}
