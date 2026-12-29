'use client'

import { usePathname } from 'next/navigation'
import { type EscolaSidebarProps, EscolaSidebarView } from './escola-sidebar-view'

/** O menu lateral com a área aberta marcada pelo endereço atual. */
export function EscolaSidebar(props: EscolaSidebarProps) {
  return <EscolaSidebarView {...props} pathname={usePathname() ?? '/'} />
}
