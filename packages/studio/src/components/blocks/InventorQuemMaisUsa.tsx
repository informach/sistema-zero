import * as Blockly from 'blockly/core'
import { type JSX, useEffect, useState } from 'react'
import { type BlocoLido, quemMaisUsa, type UsoEmOutraPilha } from '../../blockly/quemMaisUsa'
import { INVENTOR_COPY } from '../inventor/inventorCopy'

const C = INVENTOR_COPY.quemMaisUsa

interface Leitura {
  usos: UsoEmOutraPilha[]
  titulos: Record<string, string>
}

function ler(workspace: Blockly.WorkspaceSvg): Leitura | null {
  const escolhido = Blockly.getSelected()
  if (!(escolhido instanceof Blockly.BlockSvg) || escolhido.workspace !== workspace) return null
  const blocos: BlocoLido[] = workspace.getAllBlocks(false).map((bloco) => {
    const valor = bloco.getField('NAME')?.getValue()
    return {
      id: bloco.id,
      type: bloco.type,
      nome: typeof valor === 'string' && valor.trim() ? valor.trim() : null,
      raiz: bloco.getRootBlock().id,
    }
  })
  const dentro = new Set(escolhido.getDescendants(false).map((bloco) => bloco.id))
  const usos = quemMaisUsa(blocos, dentro)
  if (usos.length === 0) return null
  const titulos: Record<string, string> = {}
  for (const uso of usos)
    for (const id of uso.pilhas) titulos[id] ??= workspace.getBlockById(id)?.toString(40) ?? id
  return { usos, titulos }
}

/**
 * "Quem mais usa o que você mudou" na bancada do Inventor (prancha P5): ao escolher um bloco que
 * mexe numa variável ou numa função, o quadro mostra as outras pilhas com o mesmo nome. Tocar numa
 * delas leva a bancada até ela.
 */
export function InventorQuemMaisUsa({
  workspace,
}: {
  workspace: Blockly.WorkspaceSvg
}): JSX.Element | null {
  const [leitura, setLeitura] = useState<Leitura | null>(null)
  useEffect(() => {
    const atualizar = (event: Blockly.Events.Abstract) => {
      if (event.isUiEvent && event.type !== Blockly.Events.SELECTED) return
      setLeitura(ler(workspace))
    }
    workspace.addChangeListener(atualizar)
    return () => {
      workspace.removeChangeListener(atualizar)
    }
  }, [workspace])
  if (!leitura) return null
  return (
    <section
      aria-label={C.titulo}
      data-sz-inventor-quem-mais-usa=""
      className="pointer-events-auto absolute right-24 bottom-3 z-[80] max-w-sm rounded-2xl border-2 border-sz-border bg-sz-panel px-3.5 py-2.5 text-sm text-sz-fg shadow-lg"
    >
      <p className="m-0 font-bold">{C.titulo}</p>
      <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0">
        {leitura.usos.map((uso) => (
          <li key={uso.nome}>
            {uso.pilhas.length === 0 ? (
              C.sozinho(uso.nome)
            ) : (
              <>
                {C.outras(uso.nome, uso.pilhas.length)}{' '}
                {uso.pilhas.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="sz-pro-btn sz-pro-btn--sm mr-1 mt-1"
                    onClick={() => {
                      workspace.centerOnBlock(id)
                      ;(workspace.getBlockById(id) as Blockly.BlockSvg | null)?.select()
                    }}
                  >
                    {leitura.titulos[id]}
                  </button>
                ))}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
