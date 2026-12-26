'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { Contagem, ItemDoMenu, QuadradoDoMenu } from '@sistemazero/member-shell/components/kids'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { HELP_NAV, isNavActive } from '../nav'
import { useKidsTeacherUnread } from '../teacher-unread-provider'

/** Ajuda e Recados: uma linha no pé do menu ou um quadrado no alto do celular. */
type Lugar = { no: 'menu' | 'topo'; pathname: string }

export function AtalhoDaAjuda({ no, pathname, faixa }: Lugar & { faixa: AgeBand | null }) {
  const { href, icon, cor } = HELP_NAV
  const { helpLabel } = kidsPlatformPresentation(faixa)
  const link = { como: Link, href, prefetch: false, icone: icon, cor } as const
  return no === 'topo' ? (
    <QuadradoDoMenu {...link} rotulo={helpLabel} />
  ) : (
    <ItemDoMenu {...link} atual={isNavActive(pathname, href)}>
      {helpLabel}
    </ItemDoMenu>
  )
}

export function AtalhoDosRecados({ no, pathname }: Lugar) {
  const novos = useKidsTeacherUnread() ?? 0
  const quantos = novos === 0 ? '' : novos === 1 ? ', 1 novo' : `, ${novos} novos`
  const link = { como: Link, href: '/recados', prefetch: false, icone: Mail } as const
  return no === 'topo' ? (
    <QuadradoDoMenu {...link} rotulo={`Recados${quantos}`} quantos={novos} />
  ) : (
    <ItemDoMenu
      {...link}
      atual={isNavActive(pathname, '/recados')}
      lado={<Contagem quantos={novos} />}
    >
      Recados
      {quantos ? <span className="sr-only">{quantos}</span> : null}
    </ItemDoMenu>
  )
}
