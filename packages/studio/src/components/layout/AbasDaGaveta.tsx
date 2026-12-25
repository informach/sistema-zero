import { BotaoDePainel } from '@sistemazero/ui/kids'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { JSX, ReactNode } from 'react'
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
