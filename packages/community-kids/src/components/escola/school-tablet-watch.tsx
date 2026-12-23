'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { schoolIdleStep } from '@/lib/school-tablet'
import { resetSchoolWork } from '@/lib/school-tablet-work'
import { useSchoolActivity, useSchoolApi } from './school-session'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'] as const

/**
 * Lote K (K6): o relógio do tablet da escola. Com atividade, renova a sessão do crachá (cada
 * renovação dá mais 10 minutos, até as 4 horas). Aos 8 minutos parado, pergunta se a criança ainda
 * está aí; aos 10, sai sozinho: encerra a sessão no Auth, esquece o que estava na memória da página
 * e volta para o crachá (a página carrega de novo), para o próximo colega não ver nada.
 *
 * Atividade é o toque, a tecla e a rolagem na janela e o sinal da sessão (`markActivity`, o vídeo
 * da aula dentro do iframe). Com `renew={false}` (o "Sair", revisão do K) o relógio só sai sozinho:
 * ali ninguém está trabalhando, e a sessão não ganha mais tempo.
 *
 * `now`, `tickMs` e `navigate` existem para o teste; a página usa os de sempre.
 */
export function SchoolTabletWatch({
  renew = true,
  now = Date.now,
  tickMs = 15_000,
  navigate = (href: string) => window.location.assign(href),
}: {
  renew?: boolean
  now?: () => number
  tickMs?: number
  navigate?: (href: string) => void
}) {
  const { call } = useSchoolApi()
  const { onActivity } = useSchoolActivity()
  const lastActivity = useRef(now())
  const lastRenew = useRef(now())
  const busy = useRef(false)
  const done = useRef(false)
  const [warning, setWarning] = useState(false)

  const leave = useCallback(
    async (reason: 'parado' | 'fim') => {
      if (done.current) return
      done.current = true
      if (reason === 'parado') await call('/api/escola/sair', { method: 'POST' })
      resetSchoolWork()
      navigate(`/escola/entrar?saiu=${reason}`)
    },
    [call, navigate],
  )

  const tick = useCallback(async () => {
    if (done.current || busy.current) return
    const step = schoolIdleStep({
      now: now(),
      lastActivity: lastActivity.current,
      lastRenew: lastRenew.current,
    })
    if (step === 'exit') return leave('parado')
    setWarning(step === 'warn')
    if (step !== 'renew' || !renew) return
    busy.current = true
    const renewed = await call<{ session?: { endsAt?: string } }>('/api/escola/sessao/renovar', {
      method: 'POST',
    })
    busy.current = false
    if (renewed.status === 200) {
      lastRenew.current = now()
      // Multiplayer na escola: o fim do tempo do tablet vai para a sala de jogo (aviso 2 minutos
      // antes, como o tempo do dia na família).
      const endsAt = Date.parse(renewed.body?.session?.endsAt ?? '')
      if (Number.isFinite(endsAt))
        window.dispatchEvent(
          new CustomEvent('sz:usage-tempo', { detail: { deadline: endsAt, blocked: false } }),
        )
    }
    // A sessão acabou no servidor (encerrada pela escola, ou outro crachá entrou neste tablet).
    else if (renewed.status === 401 || renewed.code === 'SESSION_CHANGED') await leave('fim')
  }, [call, leave, now, renew])

  useEffect(() => {
    const mark = () => {
      lastActivity.current = now()
    }
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, mark, { passive: true })
    const stopSignal = onActivity(mark)
    const timer = window.setInterval(() => void tick(), tickMs)
    return () => {
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, mark)
      stopSignal()
      window.clearInterval(timer)
    }
  }, [now, onActivity, tick, tickMs])

  if (!warning) return null
  return (
    <div
      role="alertdialog"
      aria-labelledby="escola-parado-titulo"
      aria-describedby="escola-parado-texto"
      className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-3xl border-2 border-(--sz-kids-amarelo) bg-card p-6 shadow-xl sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1">
        <p id="escola-parado-titulo" className="sz-display text-2xl">
          Você ainda está aí?
        </p>
        <p id="escola-parado-texto" className="text-muted-foreground">
          O tablet sai sozinho daqui a pouco, para guardar a sua vez.
        </p>
      </div>
      <button
        type="button"
        className="kids-marca min-h-12 rounded-2xl px-5 font-bold"
        onClick={() => {
          lastActivity.current = now()
          setWarning(false)
        }}
      >
        Continuar aqui
      </button>
    </div>
  )
}
