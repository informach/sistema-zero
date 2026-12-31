import { PCFShadowMap, WebGLRenderer } from 'three'

export function criarRenderizador(canvas: HTMLCanvasElement, dpr: number) {
  const renderer = new WebGLRenderer({
    antialias: true,
    canvas,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(dpr)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  return renderer
}

interface Contexto {
  perder(): void
  restaurar(): void
  falhar(erro: unknown): void
}

// Apenas a sessão ainda montada pode abrir a próxima geração da GPU.
// Um navegador pode nunca emitir o evento de restauração.
export function observarContexto(
  canvas: EventTarget,
  signal: AbortSignal,
  acoes: Contexto,
  prazoMs = 30000,
) {
  let estado: 'ativo' | 'perdido' | 'encerrado' = 'ativo'
  let prazo: ReturnType<typeof setTimeout> | undefined
  function encerrar() {
    clearTimeout(prazo)
    estado = 'encerrado'
  }
  function falha(erro: unknown) {
    if (estado === 'encerrado') return
    encerrar()
    acoes.falhar(erro)
  }
  signal.addEventListener('abort', encerrar, { once: true })
  canvas.addEventListener(
    'webglcontextlost',
    (evento) => {
      evento.preventDefault()
      if (estado !== 'ativo') return
      estado = 'perdido'
      prazo = setTimeout(() => falha(new Error('Tempo excedido ao restaurar WebGL')), prazoMs)
      try {
        acoes.perder()
      } catch (erro) {
        falha(erro)
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      if (estado !== 'perdido') return
      clearTimeout(prazo)
      estado = 'ativo'
      try {
        acoes.restaurar()
      } catch (erro) {
        falha(erro)
      }
    },
    { signal },
  )
}
