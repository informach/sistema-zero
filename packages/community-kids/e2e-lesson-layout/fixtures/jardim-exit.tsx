import { StudioBlockView } from '@sistemazero/member-shell/components/studio/studio-block'
import * as Blockly from 'blockly/core'
import { useState } from 'react'
import source from '../../../../docs/aulas-interativas/faisca/o-jardim-secreto/jardim-3d.szproject.json'

function canvas() {
  const ws = Blockly.Workspace.getAll().find(
    (w) => !w.isFlyout && w.getAllBlocks(false).some((b) => b.type === 'sz_frame_start'),
  )
  if (!ws) throw new Error('Canvas da aula ainda não abriu')
  return ws
}
function edit() {
  const ws = canvas()
  const declaration = ws
    .getAllBlocks(false)
    .find((b) => b.type === 'sz_js_var_create' && b.getFieldValue('NAME') === 'temRegador')
  if (!declaration) throw new Error('Variável inicial ausente')
  declaration.setFieldValue('memoriaRenomeada', 'NAME')
  const animation = ws.getAllBlocks(false).find((b) => b.type === 'sz_g3d_play_animation')
  if (!animation?.nextConnection) throw new Error('Animação inicial ausente')
  const serialized = Blockly.serialization.blocks.save(animation)
  if (!serialized) throw new Error('Animação não serializou')
  delete serialized.next
  delete serialized.id
  const added = Blockly.serialization.blocks.append(serialized, ws)
  const message = Blockly.serialization.blocks.append(
    {
      type: 'sz_js_var_assign',
      fields: { NAME: 'aviso' },
      inputs: {
        VALUE: { block: { type: 'sz_val_text', fields: { TEXT: 'Ultima mensagem preservada' } } },
      },
    },
    ws,
  )
  const after = animation.nextConnection.targetConnection
  animation.nextConnection.disconnect()
  animation.nextConnection.connect(added.previousConnection!)
  added.nextConnection!.connect(message.previousConnection!)
  if (after) message.nextConnection!.connect(after)
  return read()
}
function read() {
  const blocks = canvas().getAllBlocks(false)
  return {
    renamed: blocks.some(
      (b) => b.type === 'sz_js_var_create' && b.getFieldValue('NAME') === 'memoriaRenomeada',
    ),
    message: blocks.some(
      (b) => b.type === 'sz_val_text' && b.getFieldValue('TEXT') === 'Ultima mensagem preservada',
    ),
    animations: blocks.filter((b) => b.type === 'sz_g3d_play_animation').length,
  }
}
declare global {
  interface Window {
    jardimExit?: { edit: typeof edit; read: typeof read }
  }
}
export function JardimExitFixture() {
  const [open, setOpen] = useState(true)
  window.jardimExit = { edit, read }
  return (
    <>
      <button type="button" onClick={() => setOpen(false)}>
        Sair da aula
      </button>
      <button type="button" onClick={() => setOpen(true)}>
        Voltar à aula
      </button>
      {open && (
        <StudioBlockView
          blockId="jardim-exit"
          content={{
            kind: 'studio',
            purpose: 'experiment',
            initialProject: source,
            level: 'intermediario',
          }}
          studioState={null}
        />
      )}
    </>
  )
}
