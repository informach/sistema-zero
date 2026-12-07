import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { type PageTab, PageTabs } from './page-tabs'

export type ComunidadeTab = 'conversas' | 'mural'

const TABS: readonly PageTab<ComunidadeTab>[] = [
  { key: 'conversas', href: FAMILIA_ROUTES.comunidade, label: 'Conversas' },
  { key: 'mural', href: FAMILIA_ROUTES.mural, label: 'Mural' },
]

/**
 * As duas abas da Comunidade (trilhas por faixa, U2: prancha Fam-Mural): as conversas dos adultos e
 * o Mural, que saiu de Criar.
 */
export function ComunidadeTabs({ current }: { current: ComunidadeTab }) {
  return <PageTabs label="Comunidade" tabs={TABS} current={current} />
}
