import { BotaoDeDesenho } from '@sistemazero/ui/kids'
import * as Blockly from 'blockly/core'
import { CircleMinus, CirclePlus, LocateFixed, Trash2 } from 'lucide-react'
import { type JSX, useEffect, useRef } from 'react'

/** Folga em volta da Lixeira: o bloco não precisa ser solto no centro dela. */
const FOLGA_PX = 14
/** O tempo da transição do Blockly ao voltar para o tamanho de abertura. */
const TRANSICAO_MS = 500

/** O tamanho de abertura, com os blocos no meio da mesa: o mesmo "centralizar" do Blockly. */
function acharOsBlocos(workspace: Blockly.WorkspaceSvg): number {
  const { startScale, scaleSpeed } = workspace.options.zoomOptions
  workspace.markFocused()
  workspace.beginCanvasTransition()
  workspace.zoomCenter(Math.log(startScale / workspace.scale) / Math.log(scaleSpeed))
  workspace.scrollCenter()
  return window.setTimeout(() => workspace.endCanvasTransition(), TRANSICAO_MS)
}

/**
 * Os quatro botões da mesa dos blocos, nas peças do design system (canvas do Explorador, página
 * 7c). O zoom é do próprio Blockly (o editor o abre sem os controles dele). A Lixeira também: a
 * nativa continua guardando os blocos jogados fora, sem o desenho, e o lugar de soltar passa a ser
 * o botão daqui.
 */
export function BotoesDaMesa({ workspace }: { workspace: Blockly.WorkspaceSvg }): JSX.Element {
  const lixeira = useRef<HTMLButtonElement>(null)
  const transicao = useRef<number | undefined>(undefined)
  // Trocou de mesa no meio do movimento: ela já não existe para terminar a transição.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a limpeza é de cada mesa.
  useEffect(() => () => window.clearTimeout(transicao.current), [workspace])

  useEffect(() => {
    const nativa = workspace.trashcan
    const botao = lixeira.current
    if (!nativa || !botao) return
    const { getClientRect, setLidOpen } = nativa
    nativa.getClientRect = () => {
      const caixa = botao.getBoundingClientRect()
      if (caixa.width === 0) return null
      return new Blockly.utils.Rect(
        caixa.top - FOLGA_PX,
        caixa.bottom + FOLGA_PX,
        caixa.left - FOLGA_PX,
        caixa.right + FOLGA_PX,
      )
    }
    // A tampa abre com um bloco por cima: aqui, o botão fica vermelho.
    nativa.setLidOpen = (aberta) => {
      setLidOpen.call(nativa, aberta)
      botao.toggleAttribute('data-aberta', aberta)
    }
    workspace.recordDragTargets()
    return () => {
      nativa.getClientRect = getClientRect
      nativa.setLidOpen = setLidOpen
    }
  }, [workspace])

  const zoom = (passo: 1 | -1) => {
    workspace.markFocused()
    workspace.zoomCenter(passo)
  }
  const abrirLixeira = () => {
    const nativa = workspace.trashcan
    if (nativa?.contentsIsOpen()) nativa.closeFlyout()
    else nativa?.click()
  }
  return (
    <div className="sz-mesa">
      {/* biome-ignore lint/a11y/useSemanticElements: são botões de ver, não campos de formulário. */}
      <div role="group" aria-label="Ver os blocos" className="sz-mesa__botoes">
        <BotaoDeDesenho
          menor
          rotulo="Achar os blocos"
          title="Achar os blocos"
          icone={LocateFixed}
          onClick={() => {
            window.clearTimeout(transicao.current)
            transicao.current = acharOsBlocos(workspace)
          }}
        />
        <BotaoDeDesenho
          menor
          rotulo="Aumentar"
          title="Aumentar"
          icone={CirclePlus}
          onClick={() => zoom(1)}
        />
        <BotaoDeDesenho
          menor
          rotulo="Diminuir"
          title="Diminuir"
          icone={CircleMinus}
          onClick={() => zoom(-1)}
        />
        <BotaoDeDesenho
          ref={lixeira}
          menor
          rotulo="Lixeira"
          title="Lixeira: arraste o bloco até aqui"
          icone={Trash2}
          data-sz-lixeira=""
          onClick={abrirLixeira}
        />
      </div>
    </div>
  )
}
