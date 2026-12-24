import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { WorkspaceSvg } from 'blockly'
import { type JSX, useLayoutEffect, useState } from 'react'
import { useStudioConfig } from '../../studio/config'

/**
 * A dica fixa do Zappy no editor do Explorador (proposta visual de 11/12/2026, prancha F1): o
 * balão no canto da área de blocos com a frase da faixa (`presentation.help`, a mesma do guia), que
 * a criança pode esconder. Só no jeito do Explorador (`features.explorador`); nas outras faixas a
 * dica mora no passeio de primeiros passos.
 */
export function ZappyDicaDaFaixa({
  workspace,
}: {
  workspace: Pick<WorkspaceSvg, 'getInjectionDiv' | 'horizontalLayout'> | null
}): JSX.Element | null {
  const config = useStudioConfig()
  const presentation = useCreatorPresentation()
  const [escondida, setEscondida] = useState(false)
  const [recuo, setRecuo] = useState(0)
  const visivel = config.explorador && !!presentation?.help && !escondida
  // A paleta vertical cresce ao abrir subcategorias. A horizontal fica no topo.
  useLayoutEffect(() => {
    if (!visivel || !workspace) return
    const paleta = workspace.getInjectionDiv().querySelector<HTMLElement>('.blocklyToolbox')
    if (!paleta || workspace.horizontalLayout) {
      setRecuo(0)
      return
    }
    const atualizar = () => setRecuo(paleta.offsetWidth)
    atualizar()
    const observer = new ResizeObserver(atualizar)
    observer.observe(paleta)
    return () => observer.disconnect()
  }, [workspace, visivel])
  if (!visivel) return null
  // No celular a paleta fica em cima e o Rodar flutua embaixo: a dica sobe para não o cobrir.
  const deitada = workspace?.horizontalLayout === true
  return (
    <aside
      aria-label="Dica do Zappy"
      className={`pointer-events-auto absolute ${deitada ? 'bottom-24' : 'bottom-4'} right-28 z-10 flex max-h-[80%] max-w-sm flex-wrap items-center gap-x-3 gap-y-1 overflow-y-auto rounded-2xl bg-white px-4 py-3 text-sz-fg shadow-[0_0_0_2px_var(--sz-line,#dfe5ef),0_4px_0_2px_var(--sz-card-step,#c9d3e3)]`}
      style={{ left: `calc(${recuo}px + 1rem)` }}
      data-sz-zappy-dica=""
    >
      <p className="m-0 min-w-0 flex-[1_1_10rem] break-words font-bold text-base">
        <span aria-hidden>💡 </span>
        {presentation?.help}
      </p>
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
