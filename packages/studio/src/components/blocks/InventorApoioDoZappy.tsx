import * as Blockly from 'blockly/core'
import { useEffect } from 'react'
import { chaveDoApoio, lerApoio, usarSugestaoDoZappy } from '../../core/zappyApoio'

/**
 * Marca, neste aparelho, o bloco que a criança tirou da gaveta logo depois de o Zappy apontá-lo
 * (o Inventor, pranchas F4 e P11). Não desenha nada: os créditos do Mural contam os marcados.
 */
export function InventorApoioDoZappy({
  workspace,
  projectId,
}: {
  workspace: Blockly.WorkspaceSvg
  projectId: string | null
}): null {
  useEffect(() => {
    if (!projectId) return
    const ouvir = (event: Blockly.Events.Abstract) => {
      if (event.type !== Blockly.Events.BLOCK_CREATE || !event.recordUndo) return
      const criado = event as Blockly.Events.BlockCreate
      const bloco = criado.blockId ? workspace.getBlockById(criado.blockId) : null
      if (!bloco || !usarSugestaoDoZappy(bloco.type)) return
      try {
        const chave = chaveDoApoio(projectId)
        const marcados = lerApoio(window.localStorage.getItem(chave))
        window.localStorage.setItem(
          chave,
          JSON.stringify(lerApoio(JSON.stringify([...marcados, bloco.id]))),
        )
      } catch {
        // Sem armazenamento: o bloco só não entra nos créditos.
      }
    }
    workspace.addChangeListener(ouvir)
    return () => {
      workspace.removeChangeListener(ouvir)
    }
  }, [workspace, projectId])
  return null
}
