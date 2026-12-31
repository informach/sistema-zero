import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils } from 'three'
import { lojaDoConforto } from '../estado/conforto'
import { PAINEL_DE_CONSTRUIR } from '../estado/construcao'
import { useEstado, useJogo } from '../estado/contexto'
import { useFarol } from '../estado/farol'
import { useToque } from '../estado/preferencias'
import { CONTROLE_DA_CAMERA as C } from '../mundo/medidas'
import { rodaEmPixels, zoomDaPinca } from '../sistemas/camera'
import { METROS_DA_DISTANCIA, MULTIPLICADOR_DA_RAPIDEZ } from '../sistemas/conforto'
import { PAINEL_DA_LUNETA } from '../sistemas/luneta'
import { gravarDica, lerDica } from './dica-da-camera'

export function useEntradaDaCamera() {
  const { loja, rastro } = useJogo()
  const noFarol = useFarol(loja, (s) => s.etapa !== 'fora' && s.etapa !== 'carregando')
  const toque = useToque()
  const construindo = useEstado((s) => s.painelAberto === PAINEL_DE_CONSTRUIR)
  const naLuneta = useEstado((s) => s.painelAberto === PAINEL_DA_LUNETA)
  const conforto = lojaDoConforto(loja)
  const gl = useThree((s) => s.gl)
  const distanciaDePartida = METROS_DA_DISTANCIA[conforto.getState().conforto.distancia]
  const distancia = useRef(distanciaDePartida)
  /** A distância pedida (roda, pinça, teclas); `distancia` chega nela aos poucos. */
  const distanciaPedida = useRef(distanciaDePartida)
  /** Segundos sem a pessoa mexer na câmera (para a volta sozinha, se ligada). */
  const semMexer = useRef(0)
  /** Voltando para as costas do avatar (dois cliques): o giro e a inclinação de chegada. */
  const volta = useRef<{ giro: number; inclinacao: number } | null>(null)
  const mexeu = useRef(lerDica())
  const arrastandoAgora = useRef(false)
  // O botão direito também gira a câmera; soltá-lo abria o menu do navegador por cima do jogo
  // (retorno de quem testou, 01/11/2026). Vale em todo modo: andar, luneta e Farol.
  useEffect(() => {
    const el = gl.domElement
    const semMenu = (e: Event) => e.preventDefault()
    el.addEventListener('contextmenu', semMenu)
    return () => el.removeEventListener('contextmenu', semMenu)
  }, [gl])

  useEffect(() => {
    if (construindo || naLuneta || noFarol) return
    const el = gl.domElement
    const dedos = new Map<number, { x: number; y: number }>()
    let pinca: { separacao: number; distancia: number } | null = null
    let ultimoToque = { em: 0, x: 0, y: 0 }
    const separacao = () => {
      const [a, b] = [...dedos.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    const marcarQueMexeu = () => {
      if (mexeu.current) return
      mexeu.current = true
      gravarDica()
    }
    const desce = (e: PointerEvent) => {
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY })
      el.setPointerCapture(e.pointerId)
      volta.current = null
      if (dedos.size === 2) {
        // Dois dedos: pinça (aproximar e afastar), sem girar.
        pinca = { separacao: separacao(), distancia: distanciaPedida.current }
        arrastandoAgora.current = false
        return
      }
      arrastandoAgora.current = true
      // Dois toques (ou cliques) rápidos no mesmo lugar: a câmera volta para as costas.
      const agora = performance.now()
      const perto =
        Math.hypot(e.clientX - ultimoToque.x, e.clientY - ultimoToque.y) < C.doisToquesPixels
      if (agora - ultimoToque.em < C.doisToquesMs && perto) {
        volta.current = { giro: rastro.direcao + Math.PI, inclinacao: C.inclinacaoDeVolta }
        ultimoToque = { em: 0, x: 0, y: 0 }
      } else ultimoToque = { em: agora, x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      const antes = dedos.get(e.pointerId)
      if (!antes) return
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinca && dedos.size >= 2) {
        distanciaPedida.current = zoomDaPinca(
          pinca.distancia,
          pinca.separacao,
          separacao(),
          C.distanciaMinima,
          C.distanciaMaxima,
        )
        marcarQueMexeu()
        return
      }
      const dx = e.clientX - antes.x
      const dy = e.clientY - antes.y
      if (dx === 0 && dy === 0) return
      const { rapidez, inverterVertical } = conforto.getState().conforto
      const k = MULTIPLICADOR_DA_RAPIDEZ[rapidez]
      semMexer.current = 0
      rastro.giro -= dx * C.giroPorPixel * k
      rastro.inclinacao = MathUtils.clamp(
        rastro.inclinacao + dy * C.inclinacaoPorPixel * k * (inverterVertical ? -1 : 1),
        C.inclinacaoMinima,
        C.inclinacaoMaxima,
      )
      if (Math.abs(dx) + Math.abs(dy) > 2) marcarQueMexeu()
    }
    const sobe = (e: PointerEvent) => {
      dedos.delete(e.pointerId)
      if (dedos.size < 2) pinca = null
      // Soltou um dos dois dedos: o outro volta a girar a partir de onde está.
      arrastandoAgora.current = dedos.size === 1
    }
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      volta.current = null
      semMexer.current = 0
      distanciaPedida.current = MathUtils.clamp(
        distanciaPedida.current + rodaEmPixels(e.deltaY, e.deltaMode) * C.rodaPorPixel,
        C.distanciaMinima,
        C.distanciaMaxima,
      )
      marcarQueMexeu()
    }
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null
      if (alvo?.closest?.('input, textarea, select, [contenteditable=true]')) return
      const mais = e.code === 'Equal' || e.code === 'NumpadAdd'
      const menos = e.code === 'Minus' || e.code === 'NumpadSubtract'
      if (!mais && !menos) return
      distanciaPedida.current = MathUtils.clamp(
        distanciaPedida.current + (mais ? -C.passoDaTecla : C.passoDaTecla),
        C.distanciaMinima,
        C.distanciaMaxima,
      )
      marcarQueMexeu()
    }
    el.addEventListener('pointerdown', desce)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', sobe)
    el.addEventListener('pointercancel', sobe)
    el.addEventListener('wheel', roda, { passive: false })
    window.addEventListener('keydown', tecla)
    return () => {
      el.removeEventListener('pointerdown', desce)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', sobe)
      el.removeEventListener('pointercancel', sobe)
      el.removeEventListener('wheel', roda)
      window.removeEventListener('keydown', tecla)
    }
  }, [gl, rastro, conforto, construindo, naLuneta, noFarol])

  // Mudou a distância nas preferências: a câmera vai até ela (a roda e a pinça seguem valendo).
  useEffect(
    () =>
      conforto.subscribe((s, antes) => {
        if (s.conforto.distancia !== antes.conforto.distancia)
          distanciaPedida.current = METROS_DA_DISTANCIA[s.conforto.distancia]
      }),
    [conforto],
  )

  // Uma vez, se a pessoa ainda não mexeu na câmera: o Zappy conta como.
  useEffect(() => {
    if (mexeu.current) return
    const t = setTimeout(() => {
      if (mexeu.current) return
      loja
        .getState()
        .dizer(
          toque
            ? 'Arraste a tela com um dedo para girar a câmera. Com dois dedos, chegue mais perto ou mais longe.'
            : 'Arraste a tela com o mouse, com qualquer botão, para girar a câmera. A rodinha chega mais perto ou mais longe.',
        )
      mexeu.current = true
      gravarDica()
    }, C.dicaDepoisDeMs)
    return () => clearTimeout(t)
  }, [loja, toque])

  return { distancia, distanciaPedida, semMexer, volta, mexeu, arrastandoAgora }
}
