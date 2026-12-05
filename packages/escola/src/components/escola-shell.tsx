import type { ReactNode } from 'react'
import { EscolaSidebar } from './escola-sidebar'
import type { EscolaSidebarProps } from './escola-sidebar-view'

/**
 * A casca das telas da gestão e do professor (canvas): o menu escuro à esquerda e a área clara
 * com o conteúdo. Como no canvas, abaixo da largura das duas colunas o menu vai para cima e o
 * conteúdo desce (o app é para o computador e o tablet).
 */
export function EscolaShell({
  children,
  ...sidebar
}: EscolaSidebarProps & { children: ReactNode }) {
  return (
    <div className="escola-app">
      <a href="#conteudo" className="escola-skip">
        Pular para o conteúdo
      </a>
      <EscolaSidebar {...sidebar} />
      <main id="conteudo" className="escola-main">
        {children}
      </main>
    </div>
  )
}
