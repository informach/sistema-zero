import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'

const nada = () => {}
const rota = { back: nada, forward: nada, refresh: nada, push: nada, replace: nada, prefetch: nada }

/** O `wrapper` do `render` para a tela que usa o roteador sem que o teste olhe para onde ele vai. */
export function ComRota({ children }: { children: ReactNode }) {
  return <AppRouterContext.Provider value={rota as never}>{children}</AppRouterContext.Provider>
}
