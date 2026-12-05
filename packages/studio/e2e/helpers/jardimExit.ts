import * as Blockly from 'blockly/core'
import { decodeProjectStorageValue } from '../../src/state/projectStorageTransport'

const saves: unknown[] = []
const originalSave = Blockly.serialization.workspaces.save
Blockly.serialization.workspaces.save = (...args) => {
  const result = originalSave(...args)
  const text = JSON.stringify(result)
  saves.push({
    renamed: text.includes('memoriaRenomeada'),
    message: text.includes('Ultima mensagem preservada'),
  })
  return result
}
export function saving() {
  return saves
}
export async function disk() {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('sistema-zero-studio')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
  try {
    return await new Promise((ok, no) => {
      const tx = db.transaction('kv', 'readonly')
      const store = tx.objectStore('kv')
      const keys = store.getAllKeys()
      const values = store.getAll()
      tx.oncomplete = () =>
        ok(
          keys.result
            .filter((k) => String(k).includes('jardim-exit'))
            .map((k) => {
              const v = decodeProjectStorageValue(k, values.result[keys.result.indexOf(k)])
              const text = JSON.stringify(v)
              return {
                key: k,
                ...(String(k).includes('project-meta') ? { meta: v } : {}),
                bytes: text?.length,
                renamed: text?.includes('memoriaRenomeada'),
                message: text?.includes('Ultima mensagem preservada'),
              }
            }),
        )
      tx.onabort = () => no(tx.error)
    })
  } finally {
    db.close()
  }
}

function canvas() {
  const ws = Blockly.Workspace.getAll().find(
    (w) =>
      w instanceof Blockly.WorkspaceSvg &&
      w.getParentSvg()?.isConnected &&
      w.getParentSvg()?.closest('[data-jardim-exit-editor]') &&
      w.getParentSvg()?.getBoundingClientRect().width > 0 &&
      !w.isFlyout &&
      w.getAllBlocks(false).some((b) => b.type === 'sz_frame_start'),
  )
  if (!ws) throw new Error('Canvas da aula ainda não abriu')
  return ws
}
export function edit() {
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
export function read() {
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
