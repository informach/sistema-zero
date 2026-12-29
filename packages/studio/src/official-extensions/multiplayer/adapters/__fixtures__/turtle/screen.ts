/**
 * Uma tela Turtle no Bun (MP-39): o renderizador REAL do Turtle num `div` do happy-dom, com o
 * canvas de prova (`turtle/__fixtures__/recordingCanvas.ts`) instalado pelo arquivo de teste. A
 * ponte fala com ele pelo mesmo validador do quadro isolado: cada lote é serializado e lido de novo
 * por `readTurtlePresentationBatch`, como acontece do outro lado do canal.
 *
 * O desenho da criança aqui são operações do protocolo gráfico do Turtle mandadas direto ao
 * renderizador (o que o backend Python manda). O programa Python de verdade roda no teste do
 * interpretador (CPython) e no navegador (Pyodide).
 */
import { readTurtlePresentationBatch } from '../../../../../runtime/python/turtle/presentationProtocol'
import {
  createTurtleRenderer,
  type TurtleRenderer,
} from '../../../../../runtime/python/turtle/renderer'
import type { PythonTurtlePresentationTarget } from '../../pythonTurtleRuntimeBridge'

export const CHILD_COLOR = '#0f766e'

export interface TurtleScreen {
  readonly container: HTMLElement
  readonly renderer: TurtleRenderer
  readonly target: PythonTurtlePresentationTarget
  canvas(): HTMLCanvasElement | null
  /** Uma tecla do teclado no canvas (o renderizador a entrega à criança e à partida). */
  key(key: string, type: 'keydown' | 'keyup'): void
  /** Manda operações do protocolo gráfico, como o backend Python faria num `present`. */
  child(operations: unknown[]): Promise<void>
  /** Quantos lotes da partida a tela já recebeu. */
  batches(): number
  dispose(): void
}

const request = (operations: unknown[]) =>
  JSON.stringify({ version: 1, operations, query: { type: 'present' } })

/** O desenho individual da criança: uma linha. */
export const childDrawing = (id = 1) => [
  { op: 'create', id, kind: 'line' },
  {
    op: 'patch',
    id,
    points: [
      [-100, 60],
      [-20, 60],
    ],
    fill: CHILD_COLOR,
    width: 2,
  },
]

/** `child: false`: a tela nasce vazia e o programa (o Python real) abre a tela dele. */
export async function createTurtleScreen(options: { child?: boolean } = {}): Promise<TurtleScreen> {
  const container = document.createElement('div')
  document.body.append(container)
  const renderer = createTurtleRenderer(container, { activityPresentation: true })
  let batches = 0
  let disposed = false
  if (options.child !== false)
    await renderer.exchange(request([{ op: 'open' }, ...childDrawing()]), [])
  const canvas = () => container.querySelector('canvas')
  return {
    container,
    renderer,
    target: {
      apply(batch) {
        batches++
        // O mesmo caminho do quadro isolado: o lote atravessa como dado e é validado de novo.
        return renderer.presentation.apply(
          readTurtlePresentationBatch(JSON.parse(JSON.stringify(batch))),
        )
      },
      subscribeKeys: (listener) => renderer.presentation.subscribeKeys(listener),
    },
    canvas,
    key(key, type) {
      canvas()?.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }))
    },
    async child(operations) {
      await renderer.exchange(request(operations), [])
    },
    batches: () => batches,
    dispose() {
      if (disposed) return
      disposed = true
      renderer.dispose()
      container.remove()
    },
  }
}
