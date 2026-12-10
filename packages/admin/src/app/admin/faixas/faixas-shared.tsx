'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView } from '@sistemazero/core/band-authoring'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { FaixasTabs } from '@/components/admin/section-tabs'
import { type ApiError, apiGet } from '@/lib/api'
import { bandName } from '@/lib/band-tracks-admin'
import { cn } from '@/lib/cn'

/** As partes comuns das abas de Faixas e trilhas (trilhas por faixa, U4). */

export const FAIXAS_TITLE = 'Faixas e trilhas'
export const FAIXAS_DESCRIPTION =
  'As sete faixas, as áreas e as trilhas de cada faixa. Uma só organização para o Kids, o Família e o Escola.'
/** O selo neutro ao lado do título: a tela não segue o filtro de público. */
export const FAIXAS_COMMUNITY = 'Kids, Família e Escola'

export function FaixasHeader({ action }: { action?: React.ReactNode }) {
  return (
    <>
      <AdminHeader
        title={FAIXAS_TITLE}
        description={FAIXAS_DESCRIPTION}
        community={FAIXAS_COMMUNITY}
        action={action}
      />
      <FaixasTabs />
    </>
  )
}

export type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

export function errorMessage(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

/**
 * Uma leitura do BFF com carregando, erro e "tentar de novo". `path = null` não lê (espera a
 * escolha de quem chama). Trocar de endereço cancela a leitura anterior.
 */
export function useRead<T>(path: string | null) {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<T>(path, { signal: controller.signal })
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [path, tick])
  const reload = useCallback(() => setTick((value) => value + 1), [])
  const replace = useCallback((data: T) => setLoad({ state: 'ready', data }), [])
  return { load, reload, replace }
}

export function Loading({ what }: { what: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
      <Spinner /> Carregando {what}…
    </div>
  )
}

/** O selo da faixa com a cor que a criança vê (as cores da autoria têm contraste com o branco). */
export function BandBadge({
  band,
  bands,
  className,
}: {
  band: AgeBand
  bands: readonly AgeBandSettingsView[] | null
  className?: string
}) {
  const color = bands?.find((item) => item.band === band)?.color
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-bold',
        color ? 'text-white' : 'bg-muted text-foreground',
        className,
      )}
      style={color ? { backgroundColor: color } : undefined}
    >
      {bandName(bands, band)}
    </span>
  )
}

/** O painel branco das pranchas, com o título em `font-display`. */
export function Panel({
  title,
  titleId,
  action,
  children,
  className,
}: {
  title?: string
  titleId?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={cn(
        'min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5 md:p-7',
        className,
      )}
    >
      {title || action ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title ? (
            <h2 id={titleId} className="font-display text-xl font-bold">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {action ?? null}
        </div>
      ) : null}
      {children}
    </section>
  )
}
