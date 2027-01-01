'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  USAGE_HEARTBEAT_MS,
  type UsageBeatAction,
  type UsageStatus,
} from '@sistemazero/core/usage-time'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { studyDocumentEnded } from '@/lib/study-document'
import { FaixaDaAula } from './moldura/faixa'
import { type OndeContinua, TempoAcabando, TempoAcabou } from './moldura/tempo'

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
 */
export function UsageGuard({
  initial,
  profileId,
  faixa = null,
  continua = null,
}: {
  initial: UsageStatus
  profileId: string
  /** Vem do servidor: esta tela também abre fora da moldura (a página de um jogo do Mural). */
  faixa?: AgeBand | null
  /** De onde continua amanhã; `null` quando não deu para ler. */
  continua?: OndeContinua | null
}) {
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
      setAviso(Math.max(1, Math.ceil(remainingSeconds / 60)))
    },
    [profileId],
  )

  // Uma pausa ou retomada pode chegar antes da resposta do batimento anterior.
  const sequence = useRef(0)
  const applied = useRef(0)
  const ended = useRef(false)
  useLearningRequestInstance(`usage:${profileId}`, () => {
    ended.current = true
  })
  useEffect(
    () => () => {
      applied.current = ++sequence.current
    },
    [],
  )
  const send = useCallback((action: UsageBeatAction) => {
    if (ended.current || studyDocumentEnded()) return
    const request = ++sequence.current
    // Uma pausa invalida os batimentos anteriores. Entre batimentos lentos, vale
    // o mais novo já respondido, mesmo se outro ainda estiver na rede.
    if (action === 'pause') applied.current = request - 1
    fetch('/api/usage/heartbeat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, tabId: tabId.current }),
      // Em navegação rápida a entrada ainda pode estar em voo quando a pausa sai.
      // Preservar os dois pedidos pequenos sem reenviar nem trocar a sessão.
      keepalive: true,
    })
      .then(async (res) => {
        // A página pública de jogar também pode montar o relógio sem a janela de sessão.
        if (res.status === 401) ended.current = true
        return res.ok ? ((await res.json()) as unknown) : null
      })
      .then((body) => {
        if (ended.current || studyDocumentEnded()) return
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
      <FaixaDaAula band={faixa}>
        <div data-band={faixa ?? undefined}>
          <TempoAcabando minutos={aviso} onCerto={() => setAviso(null)} />
        </div>
      </FaixaDaAula>
    )
  return (
    <FaixaDaAula band={faixa}>
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="tempo-de-hoje-acabou"
        aria-describedby="tempo-de-hoje-acabou-texto"
        // Esc não fecha: o tempo de hoje acabou de verdade.
        onCancel={(event) => event.preventDefault()}
        data-band={faixa ?? undefined}
        className="kz-boa-noite"
      >
        <TempoAcabou
          tituloId="tempo-de-hoje-acabou"
          textoId="tempo-de-hoje-acabou-texto"
          tituloRef={headingRef}
          continua={continua}
        />
      </dialog>
    </FaixaDaAula>
  )
}
