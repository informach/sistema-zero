import type { Mesh, WebGLRenderer } from 'three'
import { retrato } from './retrato'

// Doze vistas sob demanda no renderizador da sessão. Não há segundo loop nem inércia.
export function giroCapi(
  dlg: HTMLDialogElement,
  signal: AbortSignal,
  visao: { renderer: WebGLRenderer; capi: Mesh },
) {
  const vistas = new Map<number, HTMLCanvasElement>()
  function girar(tela: HTMLCanvasElement, indice: number) {
    const passo = ((indice % 12) + 12) % 12
    if (
      Number(tela.getAttribute('aria-valuenow')) === passo ||
      !tela.isConnected ||
      !dlg.open ||
      visao.renderer.getContext().isContextLost()
    )
      return
    let imagem = vistas.get(passo)
    if (!imagem) {
      const modelo = visao.capi.clone(false)
      modelo.visible = true
      modelo.position.set(0, 0, 0)
      modelo.rotation.set(0, (passo * Math.PI) / 6 - 0.28, 0)
      imagem = document.createElement('canvas')
      imagem.width = imagem.height = 192
      retrato(visao.renderer, modelo, imagem, true)
      vistas.set(passo, imagem)
    }
    const ctx = tela.getContext('2d')
    ctx?.clearRect(0, 0, 192, 192)
    ctx?.drawImage(imagem, 0, 0)
    tela.setAttribute('aria-valuenow', String(passo))
    tela.setAttribute('aria-valuetext', passo * 30 + ' graus')
  }
  let gesto: { id: number; x: number; inicio: number; tela: HTMLCanvasElement } | undefined
  let timer = 0
  function soltar() {
    clearTimeout(timer)
    const g = gesto
    gesto = undefined
    if (g?.tela.hasPointerCapture(g.id)) g.tela.releasePointerCapture(g.id)
  }
  function renovar() {
    clearTimeout(timer)
    timer = window.setTimeout(soltar, 1500)
  }
  function alvo(t: EventTarget | null) {
    if (t instanceof HTMLCanvasElement && t.matches('.capiGuia[role=slider]')) return t
  }
  dlg.addEventListener(
    'pointerdown',
    (e) => {
      const tela = alvo(e.target)
      if (!tela || gesto || e.button !== 0) return
      e.stopPropagation()
      tela.setPointerCapture(e.pointerId)
      gesto = {
        id: e.pointerId,
        x: e.clientX,
        inicio: Number(tela.getAttribute('aria-valuenow')),
        tela,
      }
      renovar()
    },
    { signal },
  )
  dlg.addEventListener(
    'pointermove',
    (e) => {
      if (gesto?.id !== e.pointerId) return
      e.stopPropagation()
      if (!e.buttons) return soltar()
      girar(gesto.tela, gesto.inicio + Math.round((e.clientX - gesto.x) / 14))
      renovar()
    },
    { signal },
  )
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    dlg.addEventListener(
      tipo,
      (e) => {
        if (e.pointerId === gesto?.id) soltar()
      },
      { signal },
    )
  dlg.addEventListener(
    'keydown',
    (e) => {
      const tela = alvo(e.target)
      if (!tela || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      girar(
        tela,
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? 11
            : Number(tela.getAttribute('aria-valuenow')) + (e.key === 'ArrowLeft' ? -1 : 1),
      )
    },
    { signal },
  )
  dlg.addEventListener('close', soltar, { signal })
  window.addEventListener('blur', soltar, { signal })
  document.addEventListener('visibilitychange', soltar, { signal })
  signal.addEventListener('abort', soltar, { once: true })
}
