import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { type PageTab, PageTabs } from './page-tabs'

export type ComunidadeTab = 'conversas' | 'mural' | 'tema' | 'ranking'

const TABS: readonly PageTab<ComunidadeTab>[] = [
  { key: 'conversas', href: FAMILIA_ROUTES.comunidade, label: 'Conversas' },
  { key: 'mural', href: FAMILIA_ROUTES.mural, label: 'Mural' },
  // Realizador (12/12/2026): o Tema do mês e o ranking entram nas abas da Comunidade.
  { key: 'tema', href: '/desafios', label: 'Tema do mês' },
  { key: 'ranking', href: '/ranking', label: 'Ranking' },
]

/**
 * As abas da Comunidade: as conversas dos adultos, o Mural (que saiu de Criar), o Tema do mês e o
 * ranking (redesenho pelo perfil Realizador, 12/12/2026).
 */
export function ComunidadeTabs({ current }: { current: ComunidadeTab }) {
  return <PageTabs label="Comunidade" tabs={TABS} current={current} />
}
