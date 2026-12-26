import { BotaoDePainel } from '@sistemazero/ui/kids'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { type JSX, type ReactNode, useLayoutEffect, useRef } from 'react'
import { IconChevronDown, IconChevronUp } from '#ui'
import { useT } from '../../studio/i18n'
import { useTelaDoKids } from '../../studio/useTelaDoKids'

/**
 * O alto da gaveta de baixo, igual no Estúdio de blocos e no de código: as abas (`role="tablist"`)
 * e "Abrir/Fechar a gaveta". Sem `onAbrir`, a gaveta está sempre aberta (a aba do celular).
 */
export function AbasDaGaveta<Aba extends string>({
  id,
  abas,
  aberta,
  nome,
  marca,
  onEscolher,
  onAbrir,
}: {
  /** O começo dos ids das abas e dos painéis. */
  id: string
  abas: readonly Aba[]
  /** A aba à vista, ou `closed`. */
  aberta: Aba | 'closed'
  nome: (aba: Aba) => string
  /** O que vai depois do nome: quantos problemas, "avançado". */
  marca?: (aba: Aba) => ReactNode
  onEscolher: (aba: Aba) => void
  onAbrir?: () => void
}): JSX.Element {
  const t = useT()
  const kids = useTelaDoKids()
  const abaSelecionada = useRef<HTMLButtonElement>(null)
  // Girar o celular ou abrir a gaveta pode deixar a aba ativa fora da faixa rolável.
  useLayoutEffect(() => {
    const aba = abaSelecionada.current
    const lista = aba?.parentElement
    if (!kids || !lista || !aba || aberta === 'closed') return
    function enquadrar() {
      if (!aba || !lista || lista.scrollWidth <= lista.clientWidth) return
      const limites = lista.getBoundingClientRect()
      const item = aba.getBoundingClientRect()
      if (item.left < limites.left) lista.scrollLeft += item.left - limites.left
      else if (item.right > limites.right) lista.scrollLeft += item.right - limites.right
    }
    enquadrar()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(enquadrar)
    observador.observe(lista)
    observador.observe(aba)
    return () => observador.disconnect()
  }, [aberta, kids])
  const aVista = aberta !== 'closed'
  const abrir = t(aVista ? 'pro.dock.close' : 'pro.dock.open')
  return (
    <div className={kids ? 'sz-gaveta__alto' : 'flex items-center gap-1 px-2 py-1.5'}>
      <div
        role="tablist"
        aria-label={t('pro.dock.tabs')}
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
      >
        {abas.map((aba) => (
          <button
            key={aba}
            ref={aberta === aba ? abaSelecionada : undefined}
            type="button"
            role="tab"
            id={`${id}-tab-${aba}`}
            aria-selected={aberta === aba}
            aria-controls={aberta === aba ? `${id}-${aba}` : undefined}
            className={kids ? 'sz-gaveta__aba' : 'sz-pro-dock-tab'}
            onClick={() => onEscolher(aba)}
          >
            <span>{nome(aba)}</span>
            {marca?.(aba)}
          </button>
        ))}
      </div>
      {onAbrir && kids ? (
        <BotaoDePainel
          icone={aVista ? ChevronDown : ChevronUp}
          aberto={aVista}
          className="sz-gaveta__abrir"
          onClick={onAbrir}
        >
          {abrir}
        </BotaoDePainel>
      ) : onAbrir ? (
        <button
          type="button"
          className="sz-pro-btn sz-pro-btn--sm"
          aria-expanded={aVista}
          aria-label={abrir}
          onClick={onAbrir}
        >
          {aVista ? <IconChevronDown /> : <IconChevronUp />}
          <span className="sz-pro-dock__toggle-label">{abrir}</span>
        </button>
      ) : null}
    </div>
  )
}
