'use client'

import {
  downloadLessonStudioStorageRecovery,
  type LessonStudioStorageIdentity,
  prepareLessonStudioStorage,
} from '@sistemazero/studio/lesson-storage'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useRef, useState } from 'react'

export interface LessonStorageRecoveryCopy {
  version: 'previous' | 'current'
  other?: boolean
  label: string
}
interface Opening {
  ownerId: string
  blockId: string
  signal: AbortSignal
  busy: boolean
}

/** One explicit action at a time, bound to the same profile and opening as its buttons. */
export function LessonStorageRecovery({
  identity,
  copies,
  allowContinueCurrent = false,
  onPrepared,
}: {
  identity: LessonStudioStorageIdentity
  copies: readonly LessonStorageRecoveryCopy[]
  allowContinueCurrent?: boolean
  onPrepared?: () => void
}) {
  const { ownerId, blockId, signal: parentSignal } = identity
  const active = useRef<Opening | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    const signal = parentSignal
      ? AbortSignal.any([parentSignal, controller.signal])
      : controller.signal
    const opening: Opening = { ownerId, blockId, signal, busy: false }
    active.current = opening
    setBusy(null)
    setError(null)
    return () => {
      controller.abort()
      if (active.current === opening) active.current = null
    }
  }, [ownerId, blockId, parentSignal])
  async function perform(
    key: string,
    operation: (signal: AbortSignal) => Promise<unknown>,
    message: string,
    success?: () => void,
  ) {
    const opening = active.current
    if (
      !opening ||
      opening.ownerId !== ownerId ||
      opening.blockId !== blockId ||
      opening.busy ||
      opening.signal.aborted
    )
      return
    opening.busy = true
    setBusy(key)
    setError(null)
    try {
      await operation(opening.signal)
      if (active.current === opening && !opening.signal.aborted) success?.()
    } catch {
      if (active.current === opening && !opening.signal.aborted) setError(message)
    } finally {
      if (active.current === opening && !opening.signal.aborted) {
        opening.busy = false
        setBusy(null)
      }
    }
  }
  const canContinue = allowContinueCurrent && Boolean(onPrepared)
  if (!copies.length && !canContinue) return null
  return (
    <section
      aria-label="Arquivos preservados da aula"
      className="flex w-full max-w-lg flex-col gap-3"
    >
      <p className="text-sm text-muted-foreground">
        Você pode baixar as cópias guardadas antes de tentar novamente.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {copies.map((copy) => {
          const key = copy.version + (copy.other ? '-other' : '-main')
          return (
            <Button
              key={key}
              type="button"
              variant="outline"
              disabled={busy !== null}
              aria-busy={busy === key || undefined}
              onClick={() => {
                void perform(
                  key,
                  (signal) =>
                    downloadLessonStudioStorageRecovery({ ownerId, blockId, signal }, copy),
                  'Não consegui preparar o arquivo. As cópias continuam guardadas. Tente novamente.',
                )
              }}
            >
              {busy === key ? 'Preparando arquivo…' : copy.label}
            </Button>
          )
        })}
      </div>
      {canContinue ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Para continuar, vamos guardar a edição da outra aba como recuperação e manter o projeto
            atualizado.
          </p>
          <Button
            type="button"
            disabled={busy !== null}
            aria-busy={busy === 'continue' || undefined}
            onClick={() => {
              void perform(
                'continue',
                (signal) =>
                  prepareLessonStudioStorage(
                    { ownerId, blockId, signal },
                    { resolveInactiveSource: 'preserve-current' },
                  ),
                'Não consegui continuar agora. As cópias continuam guardadas.',
                onPrepared,
              )
            }}
          >
            {busy === 'continue'
              ? 'Preservando a outra edição…'
              : 'Continuar com o projeto atualizado'}
          </Button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}
