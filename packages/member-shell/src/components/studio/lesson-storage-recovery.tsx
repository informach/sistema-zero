'use client'

import {
  downloadLessonStudioStorageRecovery,
  type LessonStudioStorageIdentity,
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

/** Uses the same buttons and spacing as the lesson error state. One explicit download at a time. */
export function LessonStorageRecovery({
  identity,
  copies,
}: {
  identity: LessonStudioStorageIdentity
  copies: readonly LessonStorageRecoveryCopy[]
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
  async function download(copy: LessonStorageRecoveryCopy) {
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
    const key = copy.version + (copy.other ? '-other' : '-main')
    setBusy(key)
    setError(null)
    try {
      await downloadLessonStudioStorageRecovery({ ownerId, blockId, signal: opening.signal }, copy)
    } catch {
      if (active.current === opening && !opening.signal.aborted)
        setError('Não consegui preparar o arquivo. As cópias continuam guardadas. Tente novamente.')
    } finally {
      if (active.current === opening && !opening.signal.aborted) {
        opening.busy = false
        setBusy(null)
      }
    }
  }
  if (!copies.length) return null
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
                void download(copy)
              }}
            >
              {busy === key ? 'Preparando arquivo…' : copy.label}
            </Button>
          )
        })}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}
