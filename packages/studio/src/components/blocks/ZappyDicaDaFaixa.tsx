import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type JSX, useState } from 'react'
import { useStudioConfig } from '../../studio/config'

/**
 * A dica fixa do Zappy no editor do Explorador (proposta visual de 11/12/2026, prancha F1): o
 * balão no canto da área de blocos com a frase da faixa (`presentation.help`, a mesma do guia), que
 * a criança pode esconder. Só no jeito do Explorador (`features.explorador`); nas outras faixas a
 * dica mora no passeio de primeiros passos.
 */
export function ZappyDicaDaFaixa(): JSX.Element | null {
  const config = useStudioConfig()
  const presentation = useCreatorPresentation()
  const [escondida, setEscondida] = useState(false)
  if (!config.explorador || !presentation?.help || escondida) return null
  return (
    <aside
      aria-label="Dica do Zappy"
      className="pointer-events-auto absolute bottom-4 left-4 z-10 flex max-w-sm items-start gap-3 rounded-2xl bg-white px-4 py-3 text-sz-fg shadow-[0_0_0_2px_var(--sz-line,#dfe5ef),0_4px_0_2px_var(--sz-card-step,#c9d3e3)]"
      data-sz-zappy-dica=""
    >
      <span aria-hidden className="text-2xl leading-none">
        💡
      </span>
      <p className="m-0 flex-1 font-bold text-base">{presentation.help}</p>
      <button
        type="button"
        onClick={() => setEscondida(true)}
        className="min-h-11 shrink-0 rounded-xl px-3 font-bold text-sm text-sz-fg-soft hover:bg-sz-panel"
      >
        Esconder
      </button>
    </aside>
  )
}
