'use client'

import { Check } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { SALVO_DURACAO_MS } from '@/lib/estados'

/** O aviso que está na tela. */
export interface AvisoSalvo {
  /** Muda a cada aviso: o mesmo texto duas vezes conta o prazo de novo. */
  id: number
  mensagem: ReactNode
  /** Onde o aviso aparece, quando a tela tem mais de um lugar (o cartão que mudou). */
  onde?: string
  /**
   * Grava de novo o valor anterior pela mesma rota. `false` = não deu (o aviso fica, e quem chama
   * já disse o porquê); qualquer outra resposta fecha o aviso. Sem ele, o aviso só confirma.
   */
  desfazer?: () => Promise<boolean | undefined> | boolean | undefined
  /** O rótulo da ação (padrão "Desfazer"). */
  rotulo?: string
}

export type NovoAvisoSalvo = Omit<AvisoSalvo, 'id'>

/**
 * O "Salvo, com Desfazer" (prancha `Estados`, padrão 5): o aviso dura 8 segundos, para enquanto o
 * foco ou o mouse estão nele (o Tab alcança o "Desfazer" sem o aviso sumir no caminho) e volta a
 * contar o que faltava quando saem. Depois de desfazer, o foco volta para onde estava quando o
 * aviso apareceu (o interruptor, o botão do limite).
 */
export function useSalvoComDesfazer(duracao = SALVO_DURACAO_MS) {
  const [aviso, setAviso] = useState<AvisoSalvo | null>(null)
  const [comMouse, setComMouse] = useState(false)
  const [comFoco, setComFoco] = useState(false)
  const pausado = comMouse || comFoco
  const [desfazendo, setDesfazendo] = useState(false)
  const restante = useRef(duracao)
  const origem = useRef<HTMLElement | null>(null)
  const proximo = useRef(0)
  const devolverFoco = useRef<HTMLElement | null>(null)
  /**
   * O último controle que recebeu o foco. O botão que grava fica desligado enquanto grava, e o
   * navegador tira o foco dele (vai ao `body`): quando o aviso aparece, o foco de agora já não diz
   * quem fez a mudança.
   */
  const ultimoFoco = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const lembrar = (event: FocusEvent) => {
      const alvo = event.target
      if (alvo instanceof HTMLElement && !alvo.closest('[data-sz-salvo]')) ultimoFoco.current = alvo
    }
    document.addEventListener('focusin', lembrar)
    return () => document.removeEventListener('focusin', lembrar)
  }, [])

  const fechar = useCallback(() => {
    proximo.current += 1
    setAviso(null)
    setComMouse(false)
    setComFoco(false)
    setDesfazendo(false)
  }, [])

  const mostrar = useCallback(
    (novo: NovoAvisoSalvo) => {
      restante.current = duracao
      proximo.current += 1
      const agora =
        typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      origem.current = agora && agora !== document.body ? agora : ultimoFoco.current
      setDesfazendo(false)
      setAviso({ ...novo, id: proximo.current })
    },
    [duracao],
  )

  // O prazo corre só enquanto o aviso está na tela e ninguém está nele.
  const id = aviso?.id
  useEffect(() => {
    if (id === undefined || pausado || desfazendo) return
    const inicio = Date.now()
    const timer = setTimeout(() => setAviso(null), restante.current)
    return () => {
      clearTimeout(timer)
      // Um aviso novo já zerou o prazo (`mostrar`): só desconta o que passou deste mesmo aviso.
      if (proximo.current === id)
        restante.current = Math.max(1_000, restante.current - (Date.now() - inicio))
    }
  }, [id, pausado, desfazendo])

  // Depois de o React tirar o aviso, devolver o foco antes da pintura.
  // Só aguardar outro quadro se o controle ainda estiver desabilitado.
  useLayoutEffect(() => {
    const alvo = devolverFoco.current
    devolverFoco.current = null
    if (!alvo || aviso) return
    let frame = 0
    let tentativas = 20
    const focar = () => {
      if (!alvo.isConnected) return
      alvo.focus()
      if (document.activeElement !== alvo && --tentativas > 0) frame = requestAnimationFrame(focar)
    }
    focar()
    return () => cancelAnimationFrame(frame)
  }, [aviso])

  const desfazer = useCallback(async () => {
    if (!aviso?.desfazer || desfazendo) return
    setDesfazendo(true)
    let resultado: boolean | undefined
    try {
      resultado = await aviso.desfazer()
    } catch {
      resultado = false
    }
    // Uma gravação mais recente já pode ter seu próprio aviso na tela.
    if (aviso.id !== proximo.current) return
    if (resultado === false) {
      setDesfazendo(false)
      return
    }
    devolverFoco.current = origem.current
    fechar()
  }, [aviso, desfazendo, fechar])

  return {
    aviso,
    desfazendo,
    mostrar,
    fechar,
    desfazer,
    setComMouse,
    setComFoco,
  }
}

export type SalvoComDesfazerControle = ReturnType<typeof useSalvoComDesfazer>

/**
 * O aviso do "Salvo, com Desfazer": a faixa marinha com o certo na cor da estrela e o "Desfazer"
 * branco (`role="status"`, que entra com o texto). Fica no lugar em que foi posto, logo depois do
 * controle que mudou, para o Tab chegar nele. Com `onde`, só aparece o aviso daquele lugar.
 */
export function SalvoComDesfazer({
  controle,
  onde,
  className,
}: {
  controle: SalvoComDesfazerControle
  onde?: string
  className?: string
}) {
  const { aviso, desfazendo } = controle
  const visivel = aviso && (onde === undefined || aviso.onde === onde) ? aviso : null
  if (!visivel) return null
  return (
    <div
      role="status"
      data-sz-salvo=""
      onMouseEnter={() => controle.setComMouse(true)}
      onMouseLeave={() => controle.setComMouse(false)}
      onFocus={() => controle.setComFoco(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          controle.setComFoco(false)
      }}
      className={cn(
        'flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[14px] bg-(--parte-conta) py-2 pr-2 pl-4 text-(--pen-cartao) shadow-(--sombra-cartao)',
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 basis-[12rem] items-center gap-2.5 py-1.5">
        <Check className="size-5 shrink-0 text-(--estrela)" aria-hidden />
        <span className="[overflow-wrap:anywhere]">{visivel.mensagem}</span>
      </span>
      {visivel.desfazer ? (
        <button
          type="button"
          disabled={desfazendo}
          aria-busy={desfazendo || undefined}
          onClick={() => void controle.desfazer()}
          className="sz-btn-white min-h-11 shrink-0 px-4 text-(--parte-conta) text-[0.85rem]"
        >
          {desfazendo ? 'Desfazendo…' : (visivel.rotulo ?? 'Desfazer')}
        </button>
      ) : null}
    </div>
  )
}
