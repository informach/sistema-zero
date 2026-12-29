/**
 * Uma tela Pygame Zero no Bun (MP-40): o renderizador REAL do Pygame Zero, com a camada da partida
 * ligada, num `div` do happy-dom e com o canvas de prova (`./canvas.ts`) instalado pelo arquivo de
 * teste. A ponte fala com ele pelo mesmo validador do quadro isolado: cada lote é serializado e
 * lido de novo por `readPgzeroPresentationBatch`, como acontece do outro lado do canal.
 *
 * O jogo da criança aqui são quadros do protocolo gráfico do Pygame Zero mandados direto ao
 * renderizador (o que o `_sz.py` manda), no ritmo que o teste escolher. O jogo Python de verdade
 * roda no teste do interpretador (CPython) e no navegador (Pyodide).
 *
 * As quatro telas dividem a mesma janela no Bun (o renderizador escuta o teclado na janela, como
 * no quadro isolado de cada pessoa): por isso `press`/`pointer` entram na porta de entrada desta
 * tela. O caminho do teclado de verdade pelo renderizador é provado em
 * `renderer.presentation.test.ts` e, com quatro quadros isolados, no Chromium.
 */
import {
  type PgzeroPresentationInput,
  readPgzeroPresentationBatch,
} from '../../../../../runtime/python/pgzero/presentationProtocol'
import { PGZERO_LIST_ATTACHMENT, PGZERO_OP } from '../../../../../runtime/python/pgzero/protocol'
import {
  createPgzeroRenderer,
  type PgzeroRenderer,
} from '../../../../../runtime/python/pgzero/renderer'
import type { PythonPgzeroPresentationTarget } from '../../pythonPgzeroRuntimeBridge'

export const SCREEN = Object.freeze({ width: 640, height: 480 })

export interface PgzeroScreen {
  readonly container: HTMLElement
  readonly renderer: PgzeroRenderer
  readonly target: PythonPgzeroPresentationTarget
  /** `false`: o jogo é o Python de verdade (o teste não manda quadros por ele). */
  readonly scripted: boolean
  /** A tela do jogo da criança (a primeira do contêiner). */
  canvas(): HTMLCanvasElement | null
  /** A superfície da camada da partida. */
  layer(): HTMLCanvasElement | null
  press(key: string, down?: boolean): void
  pointer(x: number, y: number, down: boolean): void
  /**
   * Um quadro do jogo da criança: o fundo e a nave dela (um retângulo) em `x`; com `images`, as
   * imagens que o jogo carregou neste quadro.
   */
  child(x?: number, images?: readonly [number, string, number, number][]): Promise<string>
  /** Quantos lotes da partida a tela já recebeu. */
  batches(): number
  dispose(): void
}

const header = (
  change: Record<string, unknown> = {},
  size: { readonly width: number; readonly height: number } = SCREEN,
) =>
  JSON.stringify({
    w: size.width,
    h: size.height,
    title: 'Minha nave',
    keep: false,
    images: [],
    fonts: [],
    strings: [],
    styles: [],
    audio: [],
    ...change,
  })

/** O quadro da criança: fundo azul-escuro e a nave dela (verde-azulado) embaixo da tela. */
export function childFrame(x: number) {
  const ops = [
    PGZERO_OP.FILL,
    20,
    24,
    60,
    255,
    PGZERO_OP.RECT,
    x,
    400,
    40,
    30,
    15,
    118,
    110,
    255,
    0,
  ]
  return { id: PGZERO_LIST_ATTACHMENT, bytes: new Uint8Array(new Float64Array(ops).buffer) }
}

export function createPgzeroScreen(
  frames: () => void,
  /**
   * `size`: a janela do jogo da criança (padrão 640 × 480). Outra resolução numa tela prova que a
   * resolução de cada pessoa não muda a partida (MP-42).
   */
  options: { scripted?: boolean; size?: { readonly width: number; readonly height: number } } = {},
): PgzeroScreen {
  const container = document.createElement('div')
  document.body.append(container)
  const renderer = createPgzeroRenderer(container, { presentation: true })
  const presentation = renderer.presentation
  if (!presentation) throw new Error('O renderizador do Pygame Zero não abriu a camada da partida.')
  const local = new Set<(input: PgzeroPresentationInput) => void>()
  let batches = 0
  let disposed = false
  const emit = (input: PgzeroPresentationInput) => {
    for (const listener of [...local]) listener(input)
  }
  return {
    container,
    renderer,
    scripted: options.scripted !== false,
    target: {
      apply(batch) {
        batches++
        // O mesmo caminho do quadro isolado: o lote atravessa como dado e é validado de novo.
        return presentation.apply(readPgzeroPresentationBatch(JSON.parse(JSON.stringify(batch))))
      },
      subscribeInput(listener) {
        local.add(listener)
        const real = presentation.subscribeInput(listener)
        return () => {
          local.delete(listener)
          real()
        }
      },
    },
    canvas: () => container.querySelector('canvas'),
    layer: () => container.querySelectorAll('canvas')[1] ?? null,
    press(key, down = true) {
      emit({ kind: 'key', key, down })
    },
    pointer(x, y, down) {
      emit({ kind: 'pointer', x, y, down })
    },
    async child(x = 100, images = []) {
      // O quadro anterior chega à tela antes do próximo (o renderizador espera por ele).
      frames()
      const attachments = [
        childFrame(x),
        ...images.map(([id]) => ({ id, bytes: new Uint8Array([137, 80, 78, 71]) })),
      ]
      const reply = renderer.exchange(
        header(images.length ? { images } : {}, options.size),
        attachments,
      )
      frames()
      const text = await reply
      frames()
      return typeof text === 'string' ? text : text.text
    },
    batches: () => batches,
    dispose() {
      if (disposed) return
      disposed = true
      local.clear()
      renderer.dispose()
      container.remove()
    },
  }
}
