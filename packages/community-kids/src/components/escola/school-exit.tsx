'use client'

import { Check, CircleAlert, Info } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  flushSchoolWork,
  pendingSchoolWork,
  resetSchoolWork,
  SCHOOL_WORK_LABELS,
  type SchoolWorkItem,
  schoolWorkSnapshot,
  subscribeSchoolWork,
} from '@/lib/school-tablet-work'
import { SchoolFullFrame } from './school-full-frame'
import { useSchoolApi } from './school-session'

type ExitState =
  | { kind: 'checking' }
  | { kind: 'pending'; items: SchoolWorkItem[] }
  | { kind: 'leaving' }
  | { kind: 'done'; items: SchoolWorkItem[] }
  | { kind: 'offline' }

const CARD = 'flex flex-col gap-5 rounded-3xl border border-border bg-card p-8 shadow-sm'

/** Espera as gravações em andamento voltarem (até `limitMs`; sem prazo, decide na hora). */
function settled(limitMs: number): Promise<void> {
  return new Promise((resolve) => {
    const busy = () => schoolWorkSnapshot().some((item) => item.state === 'saving')
    if (!busy() || limitMs <= 0) return resolve()
    const timer = setTimeout(finish, limitMs)
    const stop = subscribeSchoolWork(() => {
      if (!busy()) finish()
    })
    function finish() {
      clearTimeout(timer)
      stop()
      resolve()
    }
  })
}

/**
 * Lote K (K6): sair do tablet da escola. Antes de encerrar, confere o que a criança fez nesta vez:
 * o que ainda está gravando espera um pouco; o que não salvou ou não foi mandado aparece com o
 * estado em texto, e a criança volta para terminar ou sai mesmo assim. Com tudo salvo, encerra a
 * sessão do crachá no Auth, mostra o que ficou guardado e devolve o tablet para o próximo colega
 * (a página carrega de novo, sem nada da vez anterior na memória).
 *
 * `now` (o relógio do prazo) e `navigate` existem para o teste; a página usa os de sempre.
 */
export function SchoolExit({
  nickname,
  institutionName,
  deviceLabel,
  waitMs = 5_000,
  now = Date.now,
  navigate = (href: string) => window.location.replace(href),
}: {
  nickname: string
  institutionName: string | null
  deviceLabel: string | null
  waitMs?: number
  now?: () => number
  navigate?: (href: string) => void
}) {
  const { call } = useSchoolApi()
  const router = useRouter()
  const [state, setState] = useState<ExitState>({ kind: 'checking' })
  const started = useRef(false)

  /**
   * "Voltar e terminar" (revisão do K). Com a sessão viva, volta sem carregar a página: a lista e os
   * rascunhos da memória da página continuam para a criança terminar, e a volta renova a sessão (o
   * "Sair" não renova). Com a sessão encerrada, o Início levaria ao crachá sem carregar, e a
   * `Permissions-Policy` desta página (sem câmera) continuaria valendo lá: o crachá abre como
   * documento novo.
   */
  const backToWork = useCallback(async () => {
    const renewed = await call('/api/escola/sessao/renovar', { method: 'POST' })
    if (renewed.status === 401 || renewed.code === 'SESSION_CHANGED') {
      resetSchoolWork()
      return navigate('/escola/entrar?saiu=fim')
    }
    router.push('/escola')
  }, [call, navigate, router])

  const leave = useCallback(async () => {
    setState({ kind: 'leaving' })
    const items = schoolWorkSnapshot().filter(
      (item) => item.state === 'saved' || item.state === 'sent',
    )
    const result = await call('/api/escola/sair', { method: 'POST' })
    // Outra sessão já está no tablet (página antiga): esta já acabou, só volta ao crachá.
    if (result.code === 'SESSION_CHANGED') {
      resetSchoolWork()
      return navigate('/escola/entrar')
    }
    if (result.status !== 200) return setState({ kind: 'offline' })
    setState({ kind: 'done', items })
  }, [call, navigate])

  useEffect(() => {
    if (started.current) return
    started.current = true
    // C2: o rascunho do editor da aula sobe antes de conferir. Revisão: um prazo só para subir e
    // para esperar as gravações em andamento (nunca o dobro).
    const deadline = now() + waitMs
    void flushSchoolWork(waitMs)
      .then(() => settled(Math.max(0, deadline - now())))
      .then(() => {
        const pending = pendingSchoolWork()
        if (pending.length) setState({ kind: 'pending', items: pending })
        else void leave()
      })
  }, [leave, now, waitMs])

  return (
    <SchoolFullFrame institutionName={institutionName} deviceLabel={deviceLabel}>
      {state.kind === 'checking' || state.kind === 'leaving' ? (
        <p role="status" aria-busy="true" className={CARD}>
          Conferindo se está tudo salvo
        </p>
      ) : state.kind === 'pending' ? (
        <section className={CARD} aria-labelledby="k6-falta">
          <span
            aria-hidden
            className="flex size-20 items-center justify-center self-center rounded-full bg-(--band-amarelo)"
          >
            <CircleAlert className="size-10" />
          </span>
          <h1 id="k6-falta" className="sz-display text-center text-[clamp(2rem,4vw,2.75rem)]">
            Ainda não está tudo salvo
          </h1>
          <ul className="flex flex-col gap-2">
            {state.items.map((item) => (
              <li
                key={item.key}
                className="flex items-center gap-3 rounded-2xl bg-(--band-creme) px-4 py-3"
              >
                <span className="flex-1">{item.label}</span>
                <span className="font-bold">{SCHOOL_WORK_LABELS[item.state]}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/escola"
              prefetch={false}
              onClick={(event) => {
                event.preventDefault()
                void backToWork()
              }}
              className="kids-marca inline-flex min-h-14 flex-1 items-center justify-center rounded-2xl px-6 font-bold text-lg"
            >
              Voltar e terminar
            </Link>
            <button
              type="button"
              onClick={() => void leave()}
              className="inline-flex min-h-14 flex-1 items-center justify-center rounded-2xl border-2 border-border px-6 font-bold"
            >
              Sair mesmo assim
            </button>
          </div>
        </section>
      ) : state.kind === 'offline' ? (
        <section className={CARD} aria-labelledby="k6-internet">
          <h1 id="k6-internet" className="sz-display text-center text-3xl">
            A internet caiu
          </h1>
          <p className="text-center text-lg">
            O tablet não conseguiu sair agora. Tente de novo ou chame a professora.
          </p>
          <button
            type="button"
            onClick={() => void leave()}
            className="kids-marca inline-flex min-h-14 items-center justify-center rounded-2xl px-6 font-bold text-lg"
          >
            Tentar de novo
          </button>
        </section>
      ) : (
        <section className={`${CARD} items-center text-center`} aria-labelledby="k6-pronto">
          <span
            aria-hidden
            className="flex size-24 items-center justify-center rounded-full bg-(--band-menta)"
          >
            <Check className="size-12" />
          </span>
          <h1 id="k6-pronto" className="sz-display text-[clamp(2rem,4vw,2.75rem)]">
            {`Tudo salvo, ${nickname}!`}
          </h1>
          <p className="text-lg text-muted-foreground">
            Seu trabalho está guardado na nuvem. Na próxima aula ele estará aqui, em qualquer tablet
            da escola.
          </p>
          <ul className="flex w-full flex-col gap-2 text-left">
            {state.items.length ? (
              state.items.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center gap-3 rounded-2xl bg-(--band-ceu) px-4 py-3"
                >
                  <Check className="size-5 shrink-0" aria-hidden />
                  <span className="flex-1">{item.label}</span>
                  <span className="font-bold">{SCHOOL_WORK_LABELS[item.state]}</span>
                </li>
              ))
            ) : (
              <li className="rounded-2xl bg-(--band-ceu) px-4 py-3">Nada ficou pela metade.</li>
            )}
          </ul>
          <button
            type="button"
            onClick={() => {
              resetSchoolWork()
              navigate('/escola/entrar')
            }}
            className="kids-marca inline-flex min-h-14 w-full items-center justify-center rounded-2xl px-6 font-bold text-lg"
          >
            Pronto, pode passar o tablet
          </button>
        </section>
      )}
      <p className="flex items-start gap-2 rounded-2xl bg-card px-4 py-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Se a internet cair, o tablet avisa antes de sair. O próximo colega não vê nada seu.
      </p>
    </SchoolFullFrame>
  )
}
