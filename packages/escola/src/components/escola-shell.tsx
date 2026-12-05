import type { ReactNode } from 'react'
import { EscolaFrame } from './escola-frame'
import { EscolaSidebar } from './escola-sidebar'
import type { EscolaSidebarProps } from './escola-sidebar-view'

/**
 * A casca das telas da gestão e do professor (canvas): o menu escuro à esquerda e a área clara
 * com o conteúdo. Como no canvas, abaixo da largura das duas colunas o menu vai para cima e o
 * conteúdo desce (o app é para o computador e o tablet). Na aula (A4), a moldura troca o menu pela
 * barra da aula (`EscolaFrame`).
 */
export function EscolaShell({
  children,
  ...sidebar
}: EscolaSidebarProps & { children: ReactNode }) {
  return (
    <EscolaFrame sidebar={<EscolaSidebar {...sidebar} />} personName={sidebar.personName}>
      {children}
    </EscolaFrame>
  )
}
