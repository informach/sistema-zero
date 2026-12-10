import type { SchoolStaffRole } from '@sistemazero/core/institutions'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import Link from 'next/link'
import {
  activeSection,
  ESCOLA_HELP_ITEM,
  type EscolaMenuItem,
  escolaMenu,
  roleLabel,
} from '@/lib/escola-menu'
import { EscolaIcon } from './escola-icon'
import { LogoutButton } from './logout-button'

export interface EscolaUnitSummary {
  name: string
  unitName: string | null
}

export interface EscolaSidebarProps {
  /** A função na escola (o nome `role` é do ARIA no JSX). */
  staffRole: SchoolStaffRole
  /** O primeiro nome de quem entrou (vazio quando a conta não tem). */
  personName: string
  /** A escola e a unidade; `null` quando o serviço das escolas não respondeu. */
  unit: EscolaUnitSummary | null
}

/**
 * O menu lateral escuro do Escola (canvas, G3 e P1): a marca, o cartão da unidade, as áreas da
 * função, o grupo UNIDADE da gestão e, no pé, a Ajuda e o cartão da pessoa com o Sair. Sem hooks:
 * o endereço aberto chega por `pathname` (o `EscolaSidebar` o lê do roteador), e o teste monta a
 * vista direto.
 */
export function EscolaSidebarView({
  staffRole,
  pathname,
  personName,
  unit,
}: EscolaSidebarProps & { pathname: string }) {
  const active = activeSection(pathname)
  const groups = escolaMenu(staffRole)
  const name = personName.trim() || 'Sua conta'
  return (
    <aside className="escola-side">
      <SystemLogo system="escola" surface="escuro" className="escola-logo" priority />
      {unit ? (
        <div className="escola-unit">
          <EscolaIcon name="escola" />
          <p>
            {unit.name}
            {unit.unitName ? <span>{unit.unitName}</span> : null}
          </p>
        </div>
      ) : null}
      <nav aria-label="Menu do Escola" className="escola-nav">
        {groups.map((group) =>
          group.label ? (
            <div key={group.label} className="escola-nav-group">
              <p id="escola-menu-grupo-unidade" className="escola-nav-cap">
                {group.label}
              </p>
              <MenuList
                items={group.items}
                active={active}
                labelledBy="escola-menu-grupo-unidade"
              />
            </div>
          ) : (
            <MenuList key="principal" items={group.items} active={active} />
          ),
        )}
      </nav>
      <div className="escola-foot">
        <nav aria-label="Ajuda" className="escola-nav">
          <MenuList items={[ESCOLA_HELP_ITEM]} active={active} />
        </nav>
        <div className="escola-me">
          <span className="escola-avatar" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
          <p>
            {name}
            <span>{roleLabel(staffRole)}</span>
          </p>
        </div>
        <LogoutButton />
      </div>
    </aside>
  )
}

function MenuList({
  items,
  active,
  labelledBy,
}: {
  items: EscolaMenuItem[]
  active: string | null
  labelledBy?: string
}) {
  return (
    <ul className="escola-nav-list" aria-labelledby={labelledBy}>
      {items.map((item) => (
        <li key={item.section}>
          <Link
            href={item.href}
            className="escola-nav-link"
            aria-current={item.section === active ? 'page' : undefined}
          >
            <EscolaIcon name={item.section} />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}
