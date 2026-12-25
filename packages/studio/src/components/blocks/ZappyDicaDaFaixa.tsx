import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Botao, Lembrete } from '@sistemazero/ui/kids'
import type { WorkspaceSvg } from 'blockly'
import { Lightbulb } from 'lucide-react'
import { type JSX, useLayoutEffect, useState } from 'react'
import { useStudioConfig } from '../../studio/config'
import { OuvirFrase } from '../OuvirFrase'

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
  const dica = presentation?.help
  const visivel = config.explorador && !!dica && !escondida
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
  if (!visivel || !dica) return null
  // No celular a paleta fica em cima e o Rodar flutua embaixo: a dica sobe para não o cobrir.
  const deitada = workspace?.horizontalLayout === true
  return (
    <aside
      aria-label="Dica do Zappy"
      className="pointer-events-auto absolute right-28 z-10"
      style={{ left: `calc(${recuo}px + 1rem)`, bottom: deitada ? '6rem' : '1.625rem' }}
      data-sz-zappy-dica=""
    >
      <Lembrete
        icone={Lightbulb}
        ouvir={<OuvirFrase texto={dica} rotulo="Ouvir a dica" />}
        acoes={
          <Botao papel="outro" icone={null} onClick={() => setEscondida(true)}>
            Esconder
          </Botao>
        }
      >
        {dica}
      </Lembrete>
    </aside>
  )
}
