'use client'

import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  USAGE_HEARTBEAT_MS,
  type UsageBeatAction,
  type UsageStatus,
} from '@sistemazero/core/usage-time'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import {
  type OndeContinua,
  TempoAcabouDoExplorador,
  TempoAvisoDoExplorador,
} from './explorador/tempo'
import { KidsMascot } from './mascot'

/** Com a tela fechada, confere a cada minuto se o dia virou (a pausa não conta tempo). */
const BLOCKED_RECHECK_MS = 60_000
/** De quanto em quanto a tela confere o relógio local entre os batimentos. */
const LOCAL_TICK_MS = 1_000

function isUsageStatus(value: unknown): value is UsageStatus {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.todaySeconds === 'number' &&
    typeof v.blocked === 'boolean' &&
    typeof v.warn === 'boolean' &&
    (v.remainingSeconds === null || typeof v.remainingSeconds === 'number')
  )
}

/**
 * MP-45: a sala de jogo ouve o relógio do dia (`sz:usage-tempo`) para avisar 2 minutos antes e
 * tirar só a criança da sala quando o tempo acaba. O detalhe é o prazo local e se fechou.
 */
function anunciarTempo(deadline: number | null, blocked: boolean) {
  try {
    window.dispatchEvent(new CustomEvent('sz:usage-tempo', { detail: { deadline, blocked } }))
  } catch {}
}

/** Uma por página aberta: o servidor só deixa a pausa da aba que bateu por último parar o relógio. */
function newTabId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `aba-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  }
}

/**
 * O tempo de uso da área da criança (Famílias e Escolas, lote 4; tela B12). Manda um batimento a
 * cada 15 s com a área visível e uma pausa quando ela some; o members soma e diz se o limite dos
 * pais chegou. Avisa uma vez por dia quando faltam poucos minutos (se os pais pediram) e, quando o
 * tempo acaba, abre por cima de tudo "O tempo de hoje acabou" até o dia seguinte. A tela de baixo
 * fica montada: os editores salvam sozinhos e o que estava sendo salvo termina de salvar.
 *
 * No Explorador (24/12/2026), o aviso é um cartão que fica até o "Certo", e a tela do fim diz de
 * onde a criança continua amanhã.
 */
export function UsageGuard({
  initial,
  profileId,
  explorador = null,
}: {
  initial: UsageStatus
  profileId: string
  /** A criança do Explorador, com a etapa em que ela está (`continua: null` quando não deu para ler). */
  explorador?: { continua: OndeContinua | null } | null
}) {
  const noExplorador = explorador !== null
  const [aviso, setAviso] = useState<number | null>(null)
  const [blocked, setBlocked] = useState(initial.blocked)
  const blockedRef = useRef(initial.blocked)
  const tabId = useRef<string>('')
  if (!tabId.current) tabId.current = newTabId()
  const deadline = useRef<number | null>(
    initial.remainingSeconds === null ? null : Date.now() + initial.remainingSeconds * 1000,
  )
  const dialogRef = useRef<HTMLDialogElement>(null)
  /** O `apply` de agora (o batimento usa a versão mais nova sem refazer o `send`). */
  const applyRef = useRef<(next: UsageStatus) => void>(() => {})
  const headingRef = useRef<HTMLHeadingElement>(null)

  const warn = useCallback(
    (remainingSeconds: number) => {
      const key = `sz:usage-warned:${profileId}:${saoPauloDayKey()}`
      try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, '1')
      } catch {
        // Sem armazenamento (aba privada): avisa mesmo assim, no máximo uma vez por batimento.
      }
      const minutes = Math.max(1, Math.ceil(remainingSeconds / 60))
      if (noExplorador) {
        setAviso(minutes)
        return
      }
      toast(
        minutes === 1
          ? 'Falta 1 minuto para o tempo de hoje acabar.'
          : `Faltam ${minutes} minutos para o tempo de hoje acabar.`,
        { description: 'Seu trabalho fica guardado.', duration: 15_000 },
      )
    },
    [profileId, noExplorador],
  )

  // Uma pausa ou retomada pode chegar antes da resposta do batimento anterior.
  const sequence = useRef(0)
  const applied = useRef(0)
  useEffect(
    () => () => {
      applied.current = ++sequence.current
    },
    [],
  )
  const send = useCallback((action: UsageBeatAction) => {
    const request = ++sequence.current
    // Uma pausa invalida os batimentos anteriores. Entre batimentos lentos, vale
    // o mais novo já respondido, mesmo se outro ainda estiver na rede.
    if (action === 'pause') applied.current = request - 1
    fetch('/api/usage/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, tabId: tabId.current }),
      // A pausa sai também quando a aba está fechando.
      keepalive: action === 'pause',
    })
      .then(async (res) => (res.ok ? ((await res.json()) as unknown) : null))
      .then((body) => {
        if (request <= applied.current || !isUsageStatus(body)) return
        applied.current = request
        applyRef.current(body)
      })
      .catch(() => {
        // Rede fora: o próximo batimento acerta. O relógio do servidor não conta o buraco.
      })
  }, [])

  const block = useCallback(
    (value: boolean) => {
      const was = blockedRef.current
      blockedRef.current = value
      setBlocked(value)
      if (value) anunciarTempo(deadline.current, true)
      // Fechou agora: para o relógio no servidor (sem isso, a conferência seguinte contaria mais
      // uns segundos além do limite).
      if (value && !was) send('pause')
    },
    [send],
  )

  const apply = useCallback(
    (next: UsageStatus) => {
      deadline.current =
        next.remainingSeconds === null ? null : Date.now() + next.remainingSeconds * 1000
      block(next.blocked)
      if (!next.blocked) anunciarTempo(deadline.current, false)
      if (next.warn && next.remainingSeconds !== null) warn(next.remainingSeconds)
    },
    [block, warn],
  )
  applyRef.current = apply

  // Batimento enquanto a área está visível; pausa quando some.
  useEffect(() => {
    if (blocked) return
    const visible = () => document.visibilityState === 'visible'
    // Na saída, pagehide e visibilitychange podem chegar em qualquer ordem.
    // Uma única pausa encerra o período visível e preserva a cota de batimentos.
    let paused = !visible()
    const onPageHide = () => {
      if (paused) return
      paused = true
      send('pause')
    }
    const onVisibility = () => {
      if (!visible()) return onPageHide()
      // pageshow e visibilitychange também podem anunciar a mesma retomada.
      if (!paused) return
      paused = false
      send('beat')
    }
    const onPageShow = () => {
      if (paused && visible()) onVisibility()
    }
    if (!paused) send('beat')
    const beat = window.setInterval(() => {
      if (visible() && !paused) send('beat')
    }, USAGE_HEARTBEAT_MS)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.clearInterval(beat)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [blocked, send])

  // Entre os batimentos, o relógio local fecha a tela na hora certa (o servidor confirma depois).
  // Só com a aba à vista: escondida, o servidor não conta tempo e o prazo local ficaria velho.
  useEffect(() => {
    if (blocked) return
    const tick = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (deadline.current !== null && Date.now() >= deadline.current) block(true)
    }, LOCAL_TICK_MS)
    return () => window.clearInterval(tick)
  }, [blocked, block])

  // Fechada: um diálogo do topo (acima de qualquer janela aberta, com o resto da página inerte),
  // que sai da tela cheia e confere o dia a cada minuto e na volta da aba (a pausa não conta tempo).
  // Aplique e retire inert na mesma atualização visual do diálogo, antes da pintura.
  useLayoutEffect(() => {
    if (!blocked) return
    const dialog = dialogRef.current
    const open = () => {
      if (!dialog || dialog.open) return
      try {
        if (typeof dialog.showModal === 'function') dialog.showModal()
        else dialog.setAttribute('open', '')
      } catch {
        dialog.setAttribute('open', '')
      }
    }
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {})
    open()
    headingRef.current?.focus()
    // Reserva para navegador sem diálogo modal: a área de baixo fica inerte do mesmo jeito.
    const app = document.querySelector('.kids-shell-row')
    app?.setAttribute('inert', '')
    // O navegador fecha o diálogo depois de alguns Esc seguidos: abre de novo enquanto valer.
    const onClose = () => {
      if (blockedRef.current) open()
    }
    dialog?.addEventListener('close', onClose)
    const recheck = window.setInterval(() => send('pause'), BLOCKED_RECHECK_MS)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') send('pause')
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(recheck)
      document.removeEventListener('visibilitychange', onVisibility)
      dialog?.removeEventListener('close', onClose)
      app?.removeAttribute('inert')
      if (dialog?.open) dialog.close?.()
    }
  }, [blocked, send])

  if (!blocked)
    return aviso === null ? null : (
      <TempoAvisoDoExplorador minutos={aviso} onCerto={() => setAviso(null)} />
    )
  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tempo-de-hoje-acabou"
      aria-describedby="tempo-de-hoje-acabou-texto"
      // Esc não fecha: o tempo de hoje acabou de verdade.
      onCancel={(event) => event.preventDefault()}
      className={cn(
        'fixed inset-0 z-[95] m-0 hidden h-full max-h-none w-full max-w-none place-items-center overflow-y-auto p-6 backdrop:bg-transparent open:grid',
        explorador ? 'bg-[#121a30]' : 'bg-background/95',
      )}
    >
      {explorador ? (
        <TempoAcabouDoExplorador
          tituloId="tempo-de-hoje-acabou"
          textoId="tempo-de-hoje-acabou-texto"
          tituloRef={headingRef}
          continua={explorador.continua}
        />
      ) : (
        <div className="kids-carta max-w-md p-7 text-center">
          <KidsMascot expression="sleeping" className="mx-auto size-28" />
          <h2
            id="tempo-de-hoje-acabou"
            ref={headingRef}
            tabIndex={-1}
            className="sz-display mt-4 text-2xl outline-none"
          >
            O tempo de hoje acabou
          </h2>
          <p
            id="tempo-de-hoje-acabou-texto"
            className="mt-2 font-medium text-[0.9375rem] text-muted-foreground"
          >
            Seu trabalho ficou guardado. Amanhã você continua de onde parou.
          </p>
        </div>
      )}
    </dialog>
  )
}
