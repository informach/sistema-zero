'use client'

import type { PintaLessonDelivery } from '@sistemazero/core/learning'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useRef, useState } from 'react'
import {
  downloadPintaReviewDocument,
  loadPintaReviewDocumentURL,
  type PintaReviewScope,
  pintaReviewURL,
} from '@/lib/pinta-lesson-review'
import { FaixaWorkPanel } from '../professor/faixa-work-panel'
import { PintaEmbed } from './pinta-embed'

export function PintaSubmissionDocument({
  snapshot,
  scope,
}: {
  snapshot: PintaLessonDelivery
  scope: PintaReviewScope
}) {
  // `root` = o desenho de cima já lido: o trabalho da faixa mora no topo dele (`FaixaWorkPanel`).
  const [loaded, setLoaded] = useState<{ identity: string; json: string; root: unknown } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const ref = useRef<PintaHandle | null>(null)
  const url = pintaReviewURL(scope, snapshot)
  const userId = scope.userId,
    blockId = snapshot.source.itemId
  const identity = url + ':' + userId + ':' + blockId
  const current = loaded?.identity === identity ? loaded : null
  const document = current?.json ?? null
  useEffect(() => {
    const controller = new AbortController()
    setLoaded(null)
    setError(null)
    void loadPintaReviewDocumentURL(url, { userId, blockId }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setLoaded({ identity, json: value.json, root: value.root })
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Não consegui abrir o desenho completo. Tente novamente.')
      })
    return () => controller.abort()
  }, [url, userId, blockId, identity, attempt])
  return (
    <div className="space-y-3">
      {document ? (
        <>
          <Button
            variant="outline"
            size="sm"
            disabled={downloading}
            onClick={async () => {
              setDownloading(true)
              setError(null)
              try {
                await downloadPintaReviewDocument(scope, snapshot)
              } catch {
                setError('Não consegui baixar o desenho. Tente novamente.')
              } finally {
                setDownloading(false)
              }
            }}
          >
            {downloading ? 'Baixando…' : 'Baixar o desenho enviado'}
          </Button>
          <PintaEmbed
            key={identity}
            initialDocument={document}
            handleRef={ref}
            className="h-[36rem]"
            features={{ resize: false, export: false }}
          />
          <FaixaWorkPanel document={current?.root} />
        </>
      ) : (
        <p role={error ? 'alert' : 'status'}>{error ?? 'Abrindo o desenho completo…'}</p>
      )}
      {error && document && <p role="alert">{error}</p>}
      {error && (
        <Button variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
          Tentar novamente
        </Button>
      )}
    </div>
  )
}

/** History can contain many large drawings; load one only after an explicit opening. */
export function PintaEvidencePreview(props: {
  snapshot: PintaLessonDelivery
  scope: PintaReviewScope
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="my-3 space-y-3">
      <Button variant="outline" size="sm" onClick={() => setOpen((value) => !value)}>
        {open ? 'Fechar desenho' : 'Abrir desenho enviado'}
      </Button>
      {open && <PintaSubmissionDocument {...props} />}
    </div>
  )
}
