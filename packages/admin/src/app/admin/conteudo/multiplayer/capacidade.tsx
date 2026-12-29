'use client'

import type { AdminCapacity } from '@sistemazero/core/multiplayer/admin-rooms'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/admin/empty-state'
import { type ApiError, apiGet } from '@/lib/api'
import {
  baseDaCapacidade,
  CAPACITY_CAUSE_LABELS,
  CAPACITY_LEVEL_TEXT,
  porcento,
} from '@/lib/multiplayer-admin'

/** A capacidade é lida de novo sozinha, como a lista de salas. */
const REFRESH_MS = 30_000

type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; value: AdminCapacity }
  | { state: 'desligado' }
  | { state: 'falhou' }

/**
 * MP-54: a capacidade global das salas na aba Uso. Conta todas as salas abertas (inclusive as das
 * contas de teste: capacidade é física). O aviso diz o que fazer; nenhum aviso fecha sala aberta.
 * O custo em dinheiro fica em Negócio › Custos de uso.
 */
export function Capacidade() {
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  const ler = useCallback(async (signal?: AbortSignal) => {
    try {
      const value = await apiGet<AdminCapacity>('/api/admin/multiplayer/capacity', { signal })
      setLeitura({ state: 'ok', value })
    } catch (error) {
      if (signal?.aborted) return
      setLeitura(
        (error as ApiError | null)?.status === 404 ? { state: 'desligado' } : { state: 'falhou' },
      )
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal)
    const timer = setInterval(() => void ler(controller.signal), REFRESH_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [ler])
  // Sem o serviço no ambiente, a aba Uso já diz que o Multiplayer não está ligado.
  if (leitura.state === 'desligado') return null
  if (leitura.state === 'falhou')
    return <LoadError what="a capacidade das salas" onRetry={() => void ler()} />
  if (leitura.state === 'lendo')
    return <p className="text-sm text-muted-foreground">Abrindo a capacidade…</p>
  const capacidade = leitura.value
  const uso = Math.min(1, capacidade.utilization)
  return (
    <section
      aria-labelledby="uso-capacidade"
      className="flex flex-col gap-4 rounded-[18px] border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="uso-capacidade" className="text-[17px] font-bold">
          Capacidade das salas
        </h2>
        <span className="text-[13px] text-muted-foreground">{baseDaCapacidade(capacidade)}</span>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm">
          <strong className="text-[22px] font-bold tabular-nums">
            {capacidade.openRooms} de {capacidade.activeRooms}
          </strong>{' '}
          salas abertas agora ({porcento(capacidade.utilization)}), contando as contas de teste.
        </p>
        <div
          role="meter"
          aria-label="Capacidade ocupada"
          aria-valuemin={0}
          aria-valuemax={capacidade.activeRooms}
          aria-valuenow={capacidade.openRooms}
          className="h-3.5 overflow-hidden rounded-[7px] bg-muted"
        >
          <span
            className={`block h-full rounded-[7px] ${
              capacidade.level === 'normal' ? 'bg-primary' : 'bg-destructive'
            }`}
            style={{ width: `${uso * 100}%` }}
          />
        </div>
      </div>
      {capacidade.level !== 'normal' ? (
        <div role="status" className="rounded-[12px] border border-destructive/40 p-3 text-sm">
          <p className="font-semibold">{CAPACITY_LEVEL_TEXT[capacidade.level]}</p>
          <p className="text-muted-foreground">Nenhuma sala aberta é encerrada por este aviso.</p>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Servidores</h3>
          <ul className="flex list-none flex-col gap-1.5 p-0 text-sm">
            {capacidade.nodes.map((node) => (
              <li key={node.code} className="flex justify-between gap-3">
                <span>
                  <span className="font-mono">{node.code}</span>
                  {node.self ? ' (respondeu agora)' : ''}
                  {node.state === 'draining' ? ' · saindo do ar' : ''}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {node.rooms} de {node.slots} lugares
                </span>
              </li>
            ))}
          </ul>
          {capacidade.nodesKnown ? null : (
            <p className="text-[13px] text-muted-foreground">
              A lista dos outros servidores não respondeu agora.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Salas novas recusadas nas últimas 24 horas</h3>
          {capacidade.refusalsLast24h.length ? (
            <ul className="flex list-none flex-col gap-1.5 p-0 text-sm">
              {capacidade.refusalsLast24h.map((row) => (
                <li key={row.cause} className="flex justify-between gap-3">
                  <span>{CAPACITY_CAUSE_LABELS[row.cause]}</span>
                  <span className="tabular-nums">{row.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma sala nova foi recusada.</p>
          )}
        </div>
      </div>
      <p className="text-[13px] text-muted-foreground">
        O custo em dinheiro fica em{' '}
        <Link href="/admin/ia" className="underline">
          Negócio › Custos de uso
        </Link>
        .
      </p>
    </section>
  )
}
