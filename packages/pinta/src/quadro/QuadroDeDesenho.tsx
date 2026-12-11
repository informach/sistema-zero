import { Eraser, Paintbrush, Trash2, Undo2 } from 'lucide-react'
import {
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import {
  CORES_DO_QUADRO,
  desenharQuadro,
  desenharTraco,
  ESPESSURA_DA_BORRACHA,
  ESPESSURA_DO_PINCEL,
  estenderTraco,
  FUNDO_DO_QUADRO,
  guardarTraco,
  pontoNoQuadro,
  type TracoDoQuadro,
} from './quadro'

/** O que quem monta o quadro pede a ele: o PNG do desenho e o quadro limpo de novo. */
export interface QuadroDeDesenhoHandle {
  /** O desenho em PNG, no tamanho do quadro; `null` sem traço ou sem canvas. */
  png(): Promise<Blob | null>
  limpar(): void
}

export interface QuadroDeDesenhoProps {
  /** O nome do quadro para o leitor de tela ("Seu desenho"). */
  rotulo: string
  largura: number
  altura: number
  /** Avisa quando o quadro fica vazio ou ganha o primeiro traço. */
  onMudar?: (vazio: boolean) => void
  handleRef?: Ref<QuadroDeDesenhoHandle | null>
}

const botao =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 font-bold text-base disabled:opacity-50'

/**
 * O quadro pequeno do Pinta (11/12/2026): pincel com seis cores, apagar, desfazer e limpar, por
 * toque ou mouse. Botões de 44 px ou mais. O canvas tem o tamanho do quadro (`largura` × `altura`)
 * e a tela o estica na largura disponível; o ponteiro é convertido para a escala do quadro.
 */
export function QuadroDeDesenho({
  rotulo,
  largura,
  altura,
  onMudar,
  handleRef,
}: QuadroDeDesenhoProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [tracos, setTracos] = useState<readonly TracoDoQuadro[]>([])
  const [cor, setCor] = useState(CORES_DO_QUADRO[0]?.cor ?? '#000000')
  const [borracha, setBorracha] = useState(false)
  const atual = useRef<{ ponteiro: number; traco: TracoDoQuadro } | null>(null)

  const contexto = useCallback(() => canvas.current?.getContext?.('2d') ?? null, [])

  // O quadro inteiro de novo a cada mudança da lista (desfazer, limpar, traço terminado).
  useEffect(() => {
    const ctx = contexto()
    if (ctx) desenharQuadro(ctx, tracos, largura, altura)
  }, [tracos, largura, altura, contexto])

  const vazio = tracos.length === 0
  useEffect(() => {
    onMudar?.(vazio)
  }, [vazio, onMudar])

  useImperativeHandle(
    handleRef,
    () => ({
      png: () =>
        new Promise<Blob | null>((resolve) => {
          const alvo = canvas.current
          if (!alvo || tracos.length === 0 || typeof alvo.toBlob !== 'function') {
            resolve(null)
            return
          }
          alvo.toBlob((blob) => resolve(blob), 'image/png')
        }),
      limpar: () => setTracos([]),
    }),
    [tracos],
  )

  function ponto(event: ReactPointerEvent<HTMLCanvasElement>) {
    return pontoNoQuadro(
      event.clientX,
      event.clientY,
      event.currentTarget.getBoundingClientRect(),
      largura,
      altura,
    )
  }

  function comecar(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (atual.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const traco: TracoDoQuadro = {
      cor: borracha ? FUNDO_DO_QUADRO : cor,
      espessura: borracha ? ESPESSURA_DA_BORRACHA : ESPESSURA_DO_PINCEL,
      pontos: [ponto(event)],
    }
    atual.current = { ponteiro: event.pointerId, traco }
    const ctx = contexto()
    if (ctx) desenharTraco(ctx, traco)
  }

  function mover(event: ReactPointerEvent<HTMLCanvasElement>) {
    const vivo = atual.current
    if (!vivo || vivo.ponteiro !== event.pointerId) return
    const anterior = vivo.traco.pontos[vivo.traco.pontos.length - 1]
    const traco = estenderTraco(vivo.traco, ponto(event))
    if (traco === vivo.traco) return
    vivo.traco = traco
    const ctx = contexto()
    const novo = traco.pontos[traco.pontos.length - 1]
    // Só o pedaço novo enquanto o dedo anda; o quadro inteiro é redesenhado ao soltar.
    if (ctx && anterior && novo) desenharTraco(ctx, { ...traco, pontos: [anterior, novo] })
  }

  function terminar(event: ReactPointerEvent<HTMLCanvasElement>) {
    const vivo = atual.current
    if (!vivo || vivo.ponteiro !== event.pointerId) return
    atual.current = null
    if (event.currentTarget.hasPointerCapture?.(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
    setTracos((antes) => guardarTraco(antes, vivo.traco))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div role="toolbar" aria-label="Ferramentas do desenho" className="flex flex-wrap gap-2">
        {CORES_DO_QUADRO.map((item) => {
          const escolhida = !borracha && cor === item.cor
          return (
            <button
              key={item.cor}
              type="button"
              aria-label={item.nome}
              aria-pressed={escolhida}
              onClick={() => {
                setCor(item.cor)
                setBorracha(false)
              }}
              className="grid size-11 place-items-center rounded-full"
              style={{
                background: item.cor,
                boxShadow: escolhida
                  ? '0 0 0 3px #fff, 0 0 0 6px #1b5cf3'
                  : 'inset 0 0 0 2px #0002',
              }}
            >
              {escolhida ? <Paintbrush className="size-5 text-white" aria-hidden /> : null}
            </button>
          )
        })}
        <button
          type="button"
          aria-pressed={borracha}
          onClick={() => setBorracha(!borracha)}
          className={botao}
          style={{ background: borracha ? '#dbe7ff' : '#f1f3f7' }}
        >
          <Eraser className="size-5" aria-hidden />
          Apagar
        </button>
        <button
          type="button"
          disabled={vazio}
          onClick={() => setTracos((antes) => antes.slice(0, -1))}
          className={botao}
          style={{ background: '#f1f3f7' }}
        >
          <Undo2 className="size-5" aria-hidden />
          Desfazer
        </button>
        <button
          type="button"
          disabled={vazio}
          onClick={() => setTracos([])}
          className={botao}
          style={{ background: '#f1f3f7' }}
        >
          <Trash2 className="size-5" aria-hidden />
          Limpar
        </button>
      </div>
      <canvas
        ref={canvas}
        width={largura}
        height={altura}
        role="img"
        aria-label={rotulo}
        onPointerDown={comecar}
        onPointerMove={mover}
        onPointerUp={terminar}
        onPointerCancel={terminar}
        className="w-full rounded-2xl"
        style={{
          aspectRatio: `${largura} / ${altura}`,
          touchAction: 'none',
          background: FUNDO_DO_QUADRO,
          boxShadow: 'inset 0 0 0 2px #d9dde6',
          cursor: 'crosshair',
        }}
      />
    </div>
  )
}
