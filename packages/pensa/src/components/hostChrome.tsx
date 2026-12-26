/**
 * Chrome do HOST dentro do Pensa (07/09/2026): o botão de esconder o menu lateral da
 * comunidade entra nos dois cabeçalhos (home e detalhe do plano), com a receita compartilhada
 * das ferramentas (`.sz-tool-btn-menu`). A seta de volta à seção do host é da galeria. O host (community-kids) só manda DADOS pelo
 * `PensaHostChromeProvider`; sem Provider (os testes, o playground sem `?host=1`) nada aparece.
 *
 * Os cabeçalhos rolam com o conteúdo (o `.pensa-planner` é o rolável), como nas galerias
 * do Pinta e do Molda — esconder o menu é ação rara; consistência entre as ferramentas vence.
 */
import { createContext, useContext } from 'react'
import type { PensaHostChrome, PensaHostChromeMenu } from '../core/types'
import { PanelIcon } from './icons'

const PensaHostChromeContext = createContext<PensaHostChrome | null>(null)

export const PensaHostChromeProvider = PensaHostChromeContext.Provider

/** O chrome do host (`null` fora do community-kids). */
export function usePensaHostChrome(): PensaHostChrome | null {
  return useContext(PensaHostChromeContext)
}

/**
 * Esconder/mostrar o menu lateral: a receita COMPARTILHADA `.sz-tool-btn-menu` de
 * `@sistemazero/ui/tool-chrome.css` (o quadrado de cantos de 12px das telas-modelo, 40px no
 * mouse e 44px no toque; "menu escondido" = borda e tinta suaves do acento via
 * `[aria-pressed]`), a MESMA do Pinta e do Estúdio. Sem `title` (com `aria-label` viraria
 * descrição).
 */
export function HostMenuButton({ menu }: { menu: PensaHostChromeMenu }) {
  return (
    <button
      type="button"
      aria-label={menu.label}
      aria-pressed={menu.hidden}
      data-tooltip={menu.label}
      onClick={menu.onToggle}
      className="sz-tool-btn-menu"
    >
      <PanelIcon open={menu.hidden} />
    </button>
  )
}
