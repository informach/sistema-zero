import type { criarEditor } from '../construcao/editor'
import type { Consulta } from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import type { abrirSegundoMapa } from '../segundoMapa'

interface Controles {
  $: Consulta & ((s: '#view') => HTMLCanvasElement)
  editor: ReturnType<typeof criarEditor>
  projetos: Pick<ReturnType<typeof abrirSegundoMapa>, 'ocupado' | 'correndo' | 'tocar'>
  mov: Pick<ReturnType<typeof criarMovimento>, 'goal' | 'yaw'>
  pausa(): boolean
  emMissao(): boolean
  emViagem(): boolean
  olharPasseio?(dx: number, dy: number): void
  inclinacao(): number
  girar(p: number): void
  aproximar(delta: number): void
  invalidar(): void
  mover(x: number, z: number): void
  tocar(e: PointerEvent): void
}
export function ligarPonteiros(s: Controles) {
  const { $, editor, projetos, mov } = s,
    { max, hypot } = Math
  let pointer: {
    id: number
    x: number
    y: number
    a: number
    p: number
    moved: boolean
    toque: boolean
  } | null = null
  const joypad = $('#joystick'),
    view = $('#view')
  let dedo: number | undefined
  function stick(e: PointerEvent) {
    const r = joypad.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5,
      d = max(0.29, hypot(x, y))
    const joy = [x / d, y / d] as const
    s.mover(joy[0], joy[1])
    mov.goal = null
    $('#knob').style.transform = 'translate(' + joy[0] * 32 + 'px,' + joy[1] * 32 + 'px)'
  }
  joypad.onpointerdown = (e) => {
    if (e.button !== 0 || dedo !== undefined || !joypad.clientWidth || s.pausa()) return
    if (pointer) pointer.toque = false
    dedo = e.pointerId
    joypad.setPointerCapture(e.pointerId)
    stick(e)
  }
  joypad.onpointermove = (e) => {
    if (e.pointerId !== dedo) return
    if (e.buttons !== 1 || !joypad.hasPointerCapture(e.pointerId)) soltarJoystick()
    else stick(e)
  }
  const soltarJoystick = () => {
    const id = dedo
    dedo = undefined
    if (id !== undefined && joypad.hasPointerCapture(id)) joypad.releasePointerCapture(id)
    s.mover(0, 0)
    $('#knob').style.transform = ''
  }
  joypad.onpointercancel =
    joypad.onpointerup =
    joypad.onlostpointercapture =
      (e) => {
        if (e.pointerId === dedo) soltarJoystick()
      }
  view.onpointerdown = (e) => {
    if (projetos?.ocupado && !projetos.correndo) {
      projetos.tocar(e, view)
      s.invalidar()
      return
    }
    if (editor.editing) {
      editor.ghost.visible = false
      editor.vista.iniciar(e.pointerId, e.clientX, e.clientY)
      view.setPointerCapture(e.pointerId)
      return
    }
    if (pointer || s.pausa()) return
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      a: mov.yaw,
      p: s.inclinacao(),
      moved: false,
      toque: e.button === 0 && e.isPrimary && dedo === undefined,
    }
    view.setPointerCapture(e.pointerId)
  }
  view.onpointermove = (e) => {
    if (editor.editing) {
      if (editor.vista.tocando) {
        editor.vista.arrastar(e.pointerId, e.clientX, e.clientY, e.shiftKey)
        s.invalidar()
      } else if (!editor.showRoof && !editor.cameraAberta) editor.preview(e)
      return
    }
    if (!pointer || pointer.id !== e.pointerId) return
    if (!e.buttons || !view.hasPointerCapture(e.pointerId)) {
      pointer = null
      return
    }
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (e.buttons !== 1) pointer.toque = false
    if (hypot(dx, dy) > 5) pointer.moved = true
    if (pointer.moved && !s.emMissao() && !s.pausa()) {
      if (s.emViagem()) {
        s.olharPasseio?.(dx, dy)
        pointer.x = e.clientX
        pointer.y = e.clientY
        return
      }
      mov.yaw = pointer.a - dx * 0.008
      s.girar(max(0.09, Math.min(1.33, pointer.p + dy * 0.005)))
      s.invalidar()
    }
  }
  view.onpointercancel = (e) => {
    if (pointer?.id === e.pointerId) pointer = null
    editor.vista.cancelar()
  }
  view.onlostpointercapture = (e) => {
    if (pointer?.id === e.pointerId) pointer = null
    if (editor.editing) editor.vista.soltar(e.pointerId)
  }
  view.onpointerup = (e) => {
    if (editor.editing) {
      if (editor.vista.soltar(e.pointerId) && !editor.cameraAberta && !s.pausa())
        editor.editClick(e)
      return
    }
    if (pointer?.id !== e.pointerId) return
    if (s.pausa()) {
      pointer = null
      return
    }
    const p = pointer
    pointer = null
    if (
      !p.toque ||
      e.button !== 0 ||
      p.moved ||
      hypot(e.clientX - p.x, e.clientY - p.y) > 5 ||
      s.emViagem()
    )
      return

    s.tocar(e)
  }
  view.onwheel = (e) => {
    if (editor.editing) {
      e.preventDefault()
      editor.vista.aproximar(Math.exp(-e.deltaY * 0.0016))
      editor.ghost.visible = false
    } else s.aproximar(e.deltaY * 0.013)
    s.invalidar()
  }

  return {
    soltarJoystick,
    cancelar() {
      if (pointer && view.hasPointerCapture(pointer.id)) view.releasePointerCapture(pointer.id)
      pointer = null
    },
  }
}
