import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { type PageTab, PageTabs } from './page-tabs'

export type CriarTab = 'jornada' | 'ferramentas' | 'mural'

const TABS: readonly PageTab<CriarTab>[] = [
  { key: 'jornada', href: FAMILIA_ROUTES.jornada, label: 'Jornada' },
  { key: 'ferramentas', href: FAMILIA_ROUTES.ferramentas, label: 'Ferramentas' },
  { key: 'mural', href: FAMILIA_ROUTES.mural, label: 'Mural' },
]

/** As três abas de Criar jogos (proposta Família, tela "Criar jogos: Jornada do adulto"). */
export function CriarTabs({ current }: { current: CriarTab }) {
  return <PageTabs label="Criar jogos" tabs={TABS} current={current} />
}
