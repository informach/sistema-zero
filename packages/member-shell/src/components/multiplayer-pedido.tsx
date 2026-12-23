'use client'

import {
  type AdmissionRequestView,
  AdmissionRequestViewSchema,
} from '@sistemazero/core/multiplayer/invitation'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Gamepad2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { sessionFetch } from '../lib/session-fetch'

/**
 * As janelas da criança enquanto o pedido para entrar na sala de OUTRA família anda (canvas
 * "Multiplayer: convites, outra família e convidados", aprovado em 22/12/2026, pranchas "Criança:
 * esperando o responsável", "esperando quem abriu a sala" e "pedido recusado"). Aparecem como
 * janela no Estúdio da criança, por cima do jogo dela, e acompanham a situação do pedido pela rota
 * `GET /api/multiplayer/pedidos/:requestId` (5.3a/5.3b):
 *
 * - `guardian_pending` → "Pedido enviado" (quem cuida da criança precisa deixar);
 * - `pending` → "Seu responsável deixou" (agora quem abriu a sala abre a porta);
 * - `approved` → nenhuma janela: `onAprovado` recebe a sala e o jogo começa;
 * - `denied`, `expired` e `revoked` → "Desta vez não deu". A recusa nunca diz quem recusou;
 * - `cancelled` (MP-45) → nenhuma janela: foi a própria criança que desistiu.
 *
 * O pedido não traz o apelido de quem abriu a sala (antes da aprovação a sala não se revela), então
 * as janelas dizem "quem abriu a sala" (proposta MP-45 a MP-48, 23/12/2026). Montado na página do
 * convite (`/sala`) do app Kids e na do convidado.
 */

/** Quem busca na rede (o `sessionFetch` do app; as provas passam um falso). */
export type BuscarPedido = (input: string, init?: RequestInit) => Promise<Response>

export type SituacaoDoPedido = AdmissionRequestView['request']['status']
export type JanelaDoPedido = 'esperando-responsavel' | 'esperando-sala' | 'nao-deu'

/** A janela de cada situação; `null` no aprovado (o jogo começa, sem janela). */
export function janelaDoPedido(status: SituacaoDoPedido): JanelaDoPedido | null {
  switch (status) {
    case 'guardian_pending':
      return 'esperando-responsavel'
    case 'pending':
      return 'esperando-sala'
    case 'approved':
    case 'cancelled':
      return null
    default:
      return 'nao-deu'
  }
}

/** A situação que não muda mais: a leitura para. */
export const situacaoFinal = (status: SituacaoDoPedido) =>
  status === 'approved' ||
  status === 'denied' ||
  status === 'expired' ||
  status === 'revoked' ||
  status === 'cancelled'

/** Quem abriu a sala: o pedido não traz o apelido, e a sala não se revela antes da aprovação. */
const QUEM_ABRIU = 'quem abriu a sala'

const TEXTOS: Record<
  JanelaDoPedido,
  { titulo: string; frase: string; apoio: string; botao: string; cor: string }
> = {
  'esperando-responsavel': {
    titulo: 'Pedido enviado',
    frase: `Quem cuida de você na sua conta precisa deixar você jogar com ${QUEM_ABRIU}. Avisamos agora.`,
    apoio: 'Pode continuar criando enquanto espera. Você vê a resposta aqui.',
    botao: 'Cancelar o pedido',
    cor: 'bg-primary text-primary-foreground',
  },
  'esperando-sala': {
    titulo: 'Seu responsável deixou',
    frase: `Agora ${QUEM_ABRIU} precisa abrir a porta da sala. Quando abrir, o jogo começa aqui.`,
    apoio: 'Na sala, você conversa com reações prontas.',
    botao: 'Cancelar o pedido',
    cor: 'bg-teal-700 text-white',
  },
  'nao-deu': {
    titulo: 'Desta vez não deu',
    frase:
      'Você não vai entrar nesta sala agora. Pode jogar sozinho ou chamar alguém da sua família.',
    apoio: 'Se quiser, peça outro convite mais tarde.',
    botao: 'Voltar para o meu jogo',
    cor: 'bg-amber-800 text-white',
  },
}

/**
 * Multiplayer na escola (proposta de 23/12/2026, prancha "Aluno: salas da turma"): as mesmas janelas
 * na sala da turma. Colega da turma não espera responsável: o pedido nasce esperando quem abriu a
 * sala ("Pedido enviado"), e a recusa leva de volta às salas da turma.
 */
const TEXTOS_DA_ESCOLA: Record<
  Exclude<JanelaDoPedido, 'esperando-responsavel'>,
  { titulo: string; frase: string; apoio: string; botao: string; cor: string }
> = {
  'esperando-sala': {
    titulo: 'Pedido enviado',
    frase: `Agora ${QUEM_ABRIU} precisa abrir a porta da sala. Quando abrir, o jogo começa aqui.`,
    apoio: 'Na sala, você conversa com reações prontas.',
    botao: 'Cancelar o pedido',
    cor: 'bg-primary text-primary-foreground',
  },
  'nao-deu': {
    titulo: 'Desta vez não deu',
    frase: 'Você não vai entrar nesta sala agora. Veja as outras salas da turma.',
    apoio: 'Se quiser, peça de novo mais tarde.',
    botao: 'Voltar para as salas da turma',
    cor: 'bg-amber-800 text-white',
  },
}

/** A janela de uma situação (só o desenho; quem acompanha o pedido é `PedidoDeJogoDaCrianca`). */
export function JanelaDoPedidoDeJogo({
  janela,
  onBotao,
  ocupado = false,
  escola = false,
}: {
  janela: JanelaDoPedido
  /** "Cancelar o pedido" nas esperas; "Voltar para o meu jogo" na recusa. */
  onBotao: () => void
  /** O cancelamento está indo ao servidor: o botão espera a resposta. */
  ocupado?: boolean
  /** A sala da turma no tablet da escola (os textos da escola). */
  escola?: boolean
}) {
  // O Esc só fecha a recusa: nas esperas ele não cancela o pedido sem querer.
  const ref = useModalA11y<HTMLDivElement>({
    open: true,
    onClose: janela === 'nao-deu' ? onBotao : () => {},
  })
  const tituloId = useId()
  const texto =
    escola && janela !== 'esperando-responsavel' ? TEXTOS_DA_ESCOLA[janela] : TEXTOS[janela]
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-6"
      role="presentation"
      data-sz-pedido-de-jogo={janela}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="flex w-full max-w-[32.5rem] flex-col items-center gap-3.5 rounded-3xl border-2 border-border bg-card p-8 text-center text-card-foreground shadow-[0_6px_0_#cbd5e1] outline-none max-sm:p-6"
      >
        <span className={cn('grid size-[4.5rem] place-items-center rounded-full', texto.cor)}>
          <Gamepad2 className="size-9" aria-hidden />
        </span>
        <h2 id={tituloId} className="font-black text-[1.75rem] leading-tight tracking-tight">
          {texto.titulo}
        </h2>
        <p className="text-[1.19rem] leading-normal">{texto.frase}</p>
        <p className="text-[1rem] text-muted-foreground leading-normal">{texto.apoio}</p>
        <button
          type="button"
          className="mt-1.5 min-h-[3.25rem] rounded-2xl border-2 border-border bg-card px-6 font-extrabold text-[1.06rem] shadow-[0_4px_0_#cbd5e1] focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2 active:translate-y-0.5 active:shadow-none disabled:opacity-60 motion-reduce:active:translate-y-0"
          onClick={onBotao}
          disabled={ocupado}
          aria-busy={ocupado || undefined}
        >
          {texto.botao}
        </button>
      </div>
    </div>
  )
}

/** Lê a situação do pedido; `null` quando não deu para ler agora (a leitura tenta de novo). */
/** A base das rotas do pedido: a do app (padrão) ou a do convidado (`/api/convidado`, MP-46). */
const BASE_DO_APP = '/api/multiplayer'

export async function lerSituacaoDoPedido(
  requestId: string,
  buscar: BuscarPedido = sessionFetch,
  signal?: AbortSignal,
  base: string = BASE_DO_APP,
): Promise<AdmissionRequestView['request'] | null> {
  try {
    const response = await buscar(`${base}/pedidos/${encodeURIComponent(requestId)}`, {
      cache: 'no-store',
      signal,
    })
    // O pedido que não existe mais (ou que não é desta criança) acabou: "Desta vez não deu".
    if (response.status === 404)
      return {
        id: requestId,
        status: 'expired',
        room: null,
      } satisfies AdmissionRequestView['request']
    if (!response.ok) return null
    const parsed = AdmissionRequestViewSchema.safeParse(await response.json())
    return parsed.success && parsed.data.request.id.toLowerCase() === requestId.toLowerCase()
      ? parsed.data.request
      : null
  } catch {
    return null
  }
}

/**
 * Cancela o pedido no servidor (MP-45). `true` quando o pedido não espera mais (cancelado, já
 * decidido ou que não existe); `false` quando não deu para cancelar agora (a janela continua).
 */
export async function cancelarPedidoDeJogo(
  requestId: string,
  buscar: BuscarPedido = sessionFetch,
  base: string = BASE_DO_APP,
): Promise<boolean> {
  try {
    const response = await buscar(`${base}/pedidos/${encodeURIComponent(requestId)}/cancelar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    if (response.status === 404) return true
    if (!response.ok) return false
    const parsed = AdmissionRequestViewSchema.safeParse(await response.json())
    return parsed.success && situacaoFinal(parsed.data.request.status)
  } catch {
    return false
  }
}

/**
 * Acompanha o pedido e mostra a janela da situação. Lê a cada `intervaloMs` até a situação final;
 * leitura que falha guarda a última situação e tenta de novo na próxima volta.
 */
export function PedidoDeJogoDaCrianca({
  requestId,
  situacaoInicial = 'guardian_pending',
  intervaloMs = 3000,
  buscar = sessionFetch,
  base = BASE_DO_APP,
  onAprovado,
  onCancelar,
  onVoltar,
  escola = false,
}: {
  requestId: string
  /** A situação que o pedido devolveu ao ser feito. */
  situacaoInicial?: SituacaoDoPedido
  intervaloMs?: number
  buscar?: BuscarPedido
  /** A base das rotas (o convidado usa `/api/convidado`). */
  base?: string
  /** A sala do pedido aprovado (o host entra nela). */
  onAprovado: (room: { roomId: string; generation: number }) => void
  /**
   * A criança desistiu de esperar ("Cancelar o pedido"): o pedido foi cancelado no servidor, a
   * leitura parou e a janela fecha.
   */
  onCancelar: () => void
  /** "Voltar para o meu jogo" depois da recusa. */
  onVoltar: () => void
  /** A sala da turma no tablet da escola (os textos da escola). */
  escola?: boolean
}) {
  const [status, setStatus] = useState<SituacaoDoPedido>(situacaoInicial)
  const [cancelando, setCancelando] = useState(false)
  const [desistiu, setDesistiu] = useState(false)
  const aprovado = useRef(onAprovado)
  aprovado.current = onAprovado
  /** O cancelamento em voo: a leitura não troca a janela no meio dele. */
  const cancelandoRef = useRef(false)

  useEffect(() => {
    if (desistiu || situacaoFinal(situacaoInicial)) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const volta = async () => {
      const lido = await lerSituacaoDoPedido(requestId, buscar, controller.signal, base)
      if (controller.signal.aborted) return
      if (lido) {
        if (cancelandoRef.current) return
        setStatus(lido.status)
        if (lido.status === 'approved' && lido.room) aprovado.current(lido.room)
        if (situacaoFinal(lido.status)) return
      }
      timer = setTimeout(() => void volta(), intervaloMs)
    }
    void volta()
    return () => {
      controller.abort()
      if (timer) clearTimeout(timer)
    }
  }, [requestId, situacaoInicial, intervaloMs, buscar, base, desistiu])

  async function cancelar() {
    if (cancelandoRef.current) return
    cancelandoRef.current = true
    setCancelando(true)
    const feito = await cancelarPedidoDeJogo(requestId, buscar, base)
    cancelandoRef.current = false
    setCancelando(false)
    if (!feito) return
    setDesistiu(true)
    onCancelar()
  }

  const janela = desistiu ? null : janelaDoPedido(status)
  if (!janela) return null
  return (
    <JanelaDoPedidoDeJogo
      janela={janela}
      escola={escola}
      ocupado={cancelando}
      onBotao={janela === 'nao-deu' ? onVoltar : () => void cancelar()}
    />
  )
}
