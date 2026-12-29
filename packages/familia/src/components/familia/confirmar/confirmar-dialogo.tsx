'use client'

import { ShieldCheck } from 'lucide-react'
import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { cn } from '@/lib/cn'
import {
  type AcaoDeConfirmar,
  AGORA_NAO_CLASSE,
  aquiAgora,
  CONFIRMAR_TEXTOS,
  oQueFoiPedido,
  PEDIDO_GERAL,
  type PedidoDeConfirmacao,
} from '@/lib/confirmar'

/** O escudo da prancha `Confirmar`: o ladrilho no azul suave da Conta, com o traço marinho. */
export function ConfirmarIcone({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('sz-ico sz-parte-conta size-12 rounded-[14px]', className)}>
      <ShieldCheck className="size-6!" />
    </span>
  )
}

/**
 * O miolo comum ao diálogo e à página reserva: por que a gente pede, o que a pessoa pediu, a senha
 * ou o código (`ConfirmIdentityForm`), "Agora não" e quanto tempo a confirmação vale.
 */
export function ConfirmarConteudo({
  pedido,
  next,
  onConfirmed,
  cancelar,
}: {
  pedido: PedidoDeConfirmacao
  next: string
  onConfirmed?: () => void
  cancelar: ReactNode
}) {
  const acao = oQueFoiPedido(pedido)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground">{CONFIRMAR_TEXTOS.porque}</p>
        <p className="sz-flat px-3.5 py-2.5 text-[0.95rem]">
          {acao ? (
            <>
              Você pediu: <b>{acao}</b>.
            </>
          ) : (
            PEDIDO_GERAL
          )}
        </p>
      </div>
      <ConfirmIdentityForm next={next} onConfirmed={onConfirmed} cancelar={cancelar} />
      <p className="text-center text-[0.95rem] text-muted-foreground">
        {CONFIRMAR_TEXTOS.validade}
      </p>
    </div>
  )
}

/**
 * A página reserva (`/minha-familia/confirmar`, sem JavaScript, link antigo ou outra aba): o mesmo
 * miolo do diálogo num cartão centrado, com "Agora não" levando de volta ao `next`. Mora aqui para a
 * página e a prova de navegador montarem o mesmo desenho.
 */
export function ConfirmarPagina({ acao, next }: { acao: AcaoDeConfirmar | null; next: string }) {
  return (
    <div className="sz-page flex justify-center pt-8 pb-16 md:pt-14">
      <section
        aria-labelledby="confirmar-titulo"
        className="sz-card flex w-full max-w-[32.5rem] flex-col gap-5 p-8 max-sm:p-5"
      >
        <ConfirmarIcone />
        <h1 id="confirmar-titulo" className="sz-h2 sm:text-[1.75rem]">
          {CONFIRMAR_TEXTOS.titulo}
        </h1>
        <ConfirmarConteudo
          pedido={{ tipo: acao }}
          next={next}
          cancelar={
            <a
              href={next}
              className={`${AGORA_NAO_CLASSE} inline-flex items-center justify-center`}
            >
              {CONFIRMAR_TEXTOS.agoraNao}
            </a>
          }
        />
      </section>
    </div>
  )
}

/**
 * "Confirme que é você" por cima da tela (Mesa da família, lote 7, prancha `Confirmar`). Com
 * `pedido` nulo fica fechado. Confirmado, avisa `onConfirmado`; fechar não chama nada.
 */
export function ConfirmarDialogo({
  pedido,
  onFechar,
  onConfirmado,
}: {
  pedido: PedidoDeConfirmacao | null
  onFechar: () => void
  onConfirmado: () => void
}) {
  return (
    <MesaDialogo
      open={pedido !== null}
      onClose={onFechar}
      title={CONFIRMAR_TEXTOS.titulo}
      icon={<ConfirmarIcone />}
      // O título grande da prancha (28 px) só onde cabe numa linha com o escudo.
      className="sm:[&_h2]:text-[1.75rem]"
    >
      {pedido ? (
        <ConfirmarConteudo
          pedido={pedido}
          next={aquiAgora()}
          onConfirmed={onConfirmado}
          cancelar={
            <button type="button" className={AGORA_NAO_CLASSE} onClick={onFechar}>
              {CONFIRMAR_TEXTOS.agoraNao}
            </button>
          }
        />
      ) : null}
    </MesaDialogo>
  )
}

const FOCAVEL =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * O gancho das telas que recebem `PARENT_REAUTH_REQUIRED`: `pedir(acao, onConfirmado)` abre o
 * diálogo e `dialogo` vai em qualquer lugar da árvore (ele é fixo por cima da tela). Confirmado: o
 * diálogo fecha, o foco volta ao botão que pediu, aparece "Pronto, pode continuar." e
 * `onConfirmado` roda (quem chama decide: repetir a ação pela mesma chave ou só devolver o botão).
 * Se o botão que pediu saiu da tela (o aviso some quando a confirmação dá certo), o foco vai ao
 * primeiro alvo do pedaço da tela que continua lá.
 */
export function useConfirmarQueEVoce(): {
  pedir: (acao: PedidoDeConfirmacao, onConfirmado?: () => void) => void
  dialogo: ReactNode
} {
  const [pedido, setPedido] = useState<PedidoDeConfirmacao | null>(null)
  const depois = useRef<(() => void) | undefined>(undefined)
  const caminho = useRef<HTMLElement[]>([])
  const [volta, setVolta] = useState(0)
  // O diálogo vai direto no <body> (portal): quem chama pode estar dentro de um <form> ou de outro
  // diálogo, e o formulário da confirmação não pode nascer dentro de outro formulário.
  const [noNavegador, setNoNavegador] = useState(false)
  useEffect(() => setNoNavegador(true), [])

  const pedir = useCallback((acao: PedidoDeConfirmacao, onConfirmado?: () => void) => {
    const gatilho = document.activeElement
    const ancestrais: HTMLElement[] = []
    for (
      let el = gatilho instanceof HTMLElement ? gatilho : null;
      el && el !== document.body;
      el = el.parentElement
    )
      ancestrais.push(el)
    caminho.current = ancestrais
    depois.current = onConfirmado
    setPedido({ tipo: acao.tipo, crianca: acao.crianca ?? null })
  }, [])
  const fechar = useCallback(() => {
    depois.current = undefined
    setPedido(null)
  }, [])
  const confirmado = useCallback(() => {
    const seguir = depois.current
    depois.current = undefined
    setPedido(null)
    setVolta((n) => n + 1)
    toast.success(CONFIRMAR_TEXTOS.pronto)
    seguir?.()
  }, [])

  // Roda depois da limpeza do diálogo (que devolve o foco ao gatilho, se ele ainda existe).
  useEffect(() => {
    if (!volta) return
    const ativo = document.activeElement
    if (ativo && ativo !== document.body && ativo.isConnected) return
    for (const el of caminho.current) {
      if (!el.isConnected) continue
      const alvo = el.matches(FOCAVEL) ? el : el.querySelector<HTMLElement>(FOCAVEL)
      alvo?.focus()
      return
    }
  }, [volta])

  const dialogo = useMemo(
    () =>
      noNavegador
        ? createPortal(
            <ConfirmarDialogo pedido={pedido} onFechar={fechar} onConfirmado={confirmado} />,
            document.body,
          )
        : null,
    [noNavegador, pedido, fechar, confirmado],
  )
  return { pedir, dialogo }
}

/**
 * O "Confirmar que é você" dos avisos: um link para a página reserva (sem JavaScript, ou aberto em
 * outra aba) que, com o clique de sempre, abre o diálogo no lugar.
 */
export function ConfirmarLink({
  href,
  onAbrir,
  className,
  children = CONFIRMAR_TEXTOS.abrir,
}: {
  href: string
  onAbrir: () => void
  className?: string
  children?: ReactNode
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
          return
        event.preventDefault()
        onAbrir()
      }}
    >
      {children}
    </a>
  )
}
