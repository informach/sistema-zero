import type { AgeBand } from '@sistemazero/core/age-bands'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { FocusModeProvider } from '../../src/components/kids/focus-mode'
import { MainContainer } from '../../src/components/kids/main-container'
import { BarraDoCelular, TopoDoCelular } from '../../src/components/kids/moldura/menu-do-celular'
import { MenuLateral } from '../../src/components/kids/moldura/menu-lateral'
import { KidsTeacherUnreadProvider } from '../../src/components/kids/teacher-unread-provider'
import { contaDe } from './conta-do-menu'

/** Usa as mesmas barras da aplicação, inclusive quando o menu muda de lugar no tablet. */
export function PaginaComMenu({
  tela,
  faixa,
  viewerId,
  caminho,
  children,
}: {
  tela: string
  faixa: AgeBand
  viewerId: string
  caminho: string
  children: ReactNode
}) {
  const conta = contaDe(faixa)
  return (
    <PathnameContext.Provider value={caminho}>
      <KidsTeacherUnreadProvider viewerId={viewerId}>
        <FocusModeProvider viewerId={viewerId}>
          <div className="kids-shell-row flex min-h-screen">
            <MenuLateral conta={conta} arquipelagoLiberado={false} />
            <div className="flex min-w-0 flex-1 flex-col">
              <TopoDoCelular conta={conta} />
              <MainContainer>
                <div data-tela={tela}>{children}</div>
              </MainContainer>
              <BarraDoCelular faixa={faixa} arquipelagoLiberado={false} />
            </div>
          </div>
        </FocusModeProvider>
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>
  )
}
