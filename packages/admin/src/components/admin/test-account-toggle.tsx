'use client'

import type { MetricsExclusionView } from '@sistemazero/core/business-metrics'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

type Load =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'ready'; data: MetricsExclusionView[] }

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

/** Todas as marcações que valem para a conta: pela conta ou pelo e-mail. */
export function exclusionsFor(
  exclusions: readonly MetricsExclusionView[],
  target: { accountUserId: string | null; email: string | null },
): MetricsExclusionView[] {
  const email = target.email?.trim().toLowerCase() ?? null
  return exclusions.filter(
    (row) =>
      (target.accountUserId !== null && row.accountUserId === target.accountUserId) ||
      (email !== null && row.email === email),
  )
}

/** A marcação que vale para a conta (a primeira), para mostrar quem marcou e por quê. */
export function exclusionFor(
  exclusions: readonly MetricsExclusionView[],
  target: { accountUserId: string | null; email: string | null },
): MetricsExclusionView | null {
  return exclusionsFor(exclusions, target)[0] ?? null
}

/**
 * "Conta de teste" (proposta de melhoria do admin, Lote 12): a conta marcada fica fora de toda
 * leitura de negócio (receita, coorte, saídas e conversões). A administração marca e desmarca,
 * sempre com o motivo; quem só lê vê a situação e os botões apagados.
 */
export function TestAccountToggle({
  accountUserId,
  email,
  canWrite,
}: {
  accountUserId: string | null
  email: string | null
  canWrite: boolean
}) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const [marking, setMarking] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<{ exclusions: MetricsExclusionView[] }>('/api/admin/business/exclusions', {
      signal: controller.signal,
    })
      .then((data) => setLoad({ state: 'ready', data: data.exclusions }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])
  const reload = useCallback(() => setTick((value) => value + 1), [])

  if (accountUserId === null && email === null) return null
  if (load.state === 'loading')
    return <p className="text-sm text-muted-foreground">Conferindo se é conta de teste…</p>
  if (load.state === 'error')
    return (
      <p role="alert" className="text-sm text-destructive">
        Não conseguimos conferir se é conta de teste.{' '}
        <button type="button" className="underline" onClick={reload}>
          Tentar de novo
        </button>
      </p>
    )

  const marked = exclusionFor(load.data, { accountUserId, email })
  // A mesma conta pode ter sido marcada pela conta e pelo e-mail: desmarcar tira as duas.
  const allMarks = exclusionsFor(load.data, { accountUserId, email })
  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await work()
      toast.success(done)
      setMarking(false)
      setReason('')
      reload()
    } catch (error) {
      toast.error(message(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 text-sm">
      {marked ? (
        <p className="flex flex-wrap items-center gap-2">
          <Badge variant="warning">Conta de teste</Badge>
          <span>
            Fora dos números de negócio. Marcada por {marked.markedBy.name} em{' '}
            {new Date(marked.markedAt).toLocaleDateString('pt-BR')}: {marked.reason}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={!canWrite || busy}
            onClick={() =>
              run(
                () =>
                  Promise.all(
                    allMarks.map((row) =>
                      apiSend(`/api/admin/business/exclusions/${row.id}`, 'DELETE'),
                    ),
                  ),
                'A conta voltou a contar nos números.',
              )
            }
          >
            Desmarcar
          </Button>
        </p>
      ) : marking ? (
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Por que é conta de teste" htmlFor="conta-teste-motivo">
            <Input
              id="conta-teste-motivo"
              value={reason}
              placeholder="Conta da equipe para testar a compra"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          <Button
            size="sm"
            disabled={busy || reason.trim().length < 3}
            onClick={() =>
              run(
                () =>
                  apiSend('/api/admin/business/exclusions', 'POST', {
                    accountUserId,
                    email,
                    reason: reason.trim(),
                  }),
                'Conta marcada como teste: ela sai dos números de negócio.',
              )
            }
          >
            Marcar
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setMarking(false)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Esta conta entra nos números de negócio.</span>
          <Button size="sm" variant="outline" disabled={!canWrite} onClick={() => setMarking(true)}>
            Marcar como conta de teste
          </Button>
        </p>
      )}
      {canWrite ? null : (
        <p className="text-xs text-muted-foreground">Só a administração marca contas de teste.</p>
      )}
    </div>
  )
}
