import type { criarEditor } from '../construcao/editor'
import type { criarMovimento } from '../fisica/locomocao'
import { continuar, fecharDialogo, type Receptores } from './despacho'
export function receptorDoEditor(
  editor: ReturnType<typeof criarEditor>,
  mov: Pick<ReturnType<typeof criarMovimento>, 'tapJump'>,
  dlg: HTMLDialogElement,
  el: HTMLElement,
  toast: (t: string) => void,
  invalidar: () => void,
): Receptores['edicao'] {
  return (id, v) => {
    if (editor.visitandoObra) {
      if (id === 'voltarObra' || id === 'pause') editor.visitarObra(false)
      if (id === 'jump') mov.tapJump = true
      return
    }
    if (dlg.open && fecharDialogo(id)) dlg.close()
    invalidar()
    if (editor.previaPlantas && id === 'incluirPlanta') {
      if (editor.plantasGuardadas.has(Number(v))) editor.plantasGuardadas.delete(Number(v))
      else editor.plantasGuardadas.add(Number(v))
      editor.previewJardim()
      return
    }
    if (editor.previaPlantas && id !== 'guardarPlantas') editor.cancelarPrevia()
    if (id === 'close') return
    if (id === 'full') {
      if (document.fullscreenElement) document.exitFullscreen()
      else el.requestFullscreen()?.catch(() => toast('Use o modo de tela cheia do navegador.'))
      return
    }
    if (editor.editing) {
      if (id === 'pause' || id === 'band' || id === 'help') return
      editor.editorAction(id, v)
      return
    }
    return continuar
  }
}
