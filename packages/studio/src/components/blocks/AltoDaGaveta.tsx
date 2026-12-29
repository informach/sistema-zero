import { Fechar } from '@sistemazero/ui/kids'
import * as Blockly from 'blockly/core'
import { type JSX, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LEADING_EMOJI } from '../../blockly/drawerCategory'
import { TitledVerticalFlyout } from '../../blockly/titledFlyout'

interface GavetaAberta {
  nome: string
  esquerda: number
  largura: number
}

function lerGaveta(
  workspace: Blockly.WorkspaceSvg,
  flyout: TitledVerticalFlyout,
): GavetaAberta | null {
  if (!flyout.isVisible()) return null
  const toolbox = workspace.getToolbox()
  const escolhida = toolbox instanceof Blockly.Toolbox ? toolbox.getSelectedItem() : null
  const nome = (escolhida as Blockly.ToolboxCategory | null)?.getName?.() ?? ''
  return {
    nome: nome.replace(LEADING_EMOJI, ''),
    esquerda: flyout.getX(),
    largura: flyout.getWidth(),
  }
}

/** O nome da gaveta aberta e o botão de fechar, em cima dos blocos dela (prancha `EdEstudioBlocos`). */
export function AltoDaGaveta({
  workspace,
}: {
  workspace: Blockly.WorkspaceSvg
}): JSX.Element | null {
  const [gaveta, setGaveta] = useState<GavetaAberta | null>(null)
  const faixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const flyout = workspace.getFlyout()
    if (!(flyout instanceof TitledVerticalFlyout)) return
    const ler = () =>
      setGaveta((antes) => {
        const agora = lerGaveta(workspace, flyout)
        return antes &&
          agora &&
          antes.nome === agora.nome &&
          antes.esquerda === agora.esquerda &&
          antes.largura === agora.largura
          ? antes
          : agora
      })
    ler()
    const parar = flyout.watch(ler)
    return () => {
      parar()
      flyout.reserveTop(0)
    }
  }, [workspace])

  // Os blocos começam embaixo da faixa, na altura que ela tiver (a letra muda com a faixa etária).
  const aberta = gaveta !== null
  useLayoutEffect(() => {
    const flyout = workspace.getFlyout()
    if (aberta && faixa.current && flyout instanceof TitledVerticalFlyout)
      flyout.reserveTop(faixa.current.offsetHeight)
  }, [workspace, aberta])

  if (!gaveta) return null
  return (
    <div
      ref={faixa}
      className="sz-alto-da-gaveta"
      style={{
        insetInlineStart: gaveta.esquerda,
        // A gaveta de um bloco comprido passa da mesa; o Fechar fica sempre à vista.
        width: `min(${gaveta.largura}px, calc(100% - ${gaveta.esquerda}px))`,
      }}
    >
      <b className="kz-nome">{gaveta.nome}</b>
      {/* Sem tirar o foco dos blocos: a gaveta do Blockly se fecha sozinha quando perde o foco, e o
          clique cairia no vazio. No teclado, quem fecha é o Esc. */}
      <Fechar
        rotulo="Fechar a gaveta"
        tabIndex={-1}
        onPointerDown={(evento) => evento.preventDefault()}
        onClick={() => workspace.hideChaff()}
      />
    </div>
  )
}
