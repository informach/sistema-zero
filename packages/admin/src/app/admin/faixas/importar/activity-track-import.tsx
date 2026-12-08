'use client'

import {
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
  type ActivityTrackImportIndex,
  ActivityTrackImportIndexSchema,
  type ActivityTrackImportPreview,
  ActivityTrackImportPreviewSchema,
  type ActivityTrackImportResult,
  ActivityTrackImportResultSchema,
  type ApplyActivityTrackImportCommand,
} from '@sistemazero/core/activity-manifests'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export function ActivityTrackImport({ canWrite }: { canWrite: boolean }) {
  const [index, setIndex] = useState<ActivityTrackImportIndex | null>(null)
  const [libraries, setLibraries] = useState<string[] | null>(null)
  const [preview, setPreview] = useState<ActivityTrackImportPreview | null>(null)
  const [result, setResult] = useState<ActivityTrackImportResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const pending = useRef<ApplyActivityTrackImportCommand | null>(null)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  async function readFile(file: File | undefined) {
    if (!file || busy) return
    setBusy(true)
    setMessage(null)
    setIndex(null)
    setPreview(null)
    setResult(null)
    setLibraries(null)
    pending.current = null
    try {
      if (file.size > ACTIVITY_TRACK_IMPORT_MAX_BYTES)
        throw new Error('O índice deve ter até 256 KiB.')
      const parsed = ActivityTrackImportIndexSchema.parse(JSON.parse(await file.text()))
      if (active.current) setIndex(parsed)
    } catch {
      if (active.current) setMessage('Escolha o arquivo trilhas.json do acervo, com até 256 KiB.')
    } finally {
      if (active.current) setBusy(false)
    }
  }
  async function send(action: 'preview' | 'apply') {
    if (!index || busy || (action === 'apply' && (!canWrite || !preview?.canApply))) return
    if (action === 'apply' && !pending.current) {
      pending.current = {
        index,
        libraryIds: libraries,
        operationId: crypto.randomUUID(),
        expectedFingerprint: preview!.fingerprint,
      }
    }
    const body = action === 'preview' ? { index, libraryIds: libraries } : pending.current
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/activity-library/tracks/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const value = await response.json()
      if (!active.current) return
      if (!response.ok) {
        if (value?.error?.code === 'ACTIVITY_MANIFEST_PREVIEW_STALE') {
          pending.current = null
          setPreview(null)
        }
        throw new Error(value?.error?.message ?? 'Não foi possível confirmar. Tente novamente.')
      }
      if (action === 'preview') {
        setPreview(ActivityTrackImportPreviewSchema.parse(value))
        pending.current = null
      } else {
        setResult(ActivityTrackImportResultSchema.parse(value))
        pending.current = null
      }
    } catch (error) {
      if (active.current)
        setMessage(
          error instanceof Error ? error.message : 'Não foi possível confirmar. Repita o pedido.',
        )
    } finally {
      if (active.current) setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Importar trilhas do acervo</CardTitle>
        <CardDescription>
          Primeiro importe as bibliotecas. Depois escolha o índice trilhas.json para criar trilhas
          editáveis em rascunho, usando as atividades já importadas. As avaliações reservadas
          continuam fora da sequência de prática.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          Índice de trilhas
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy || Boolean(pending.current)}
            onChange={(event) => void readFile(event.target.files?.[0])}
          />
        </label>
        {index ? <p>{index.tracks.length} trilhas no índice.</p> : null}
        {message ? <p role="alert">{message}</p> : null}
        {preview?.libraries.length ? (
          <fieldset disabled={busy || Boolean(pending.current)}>
            <legend>Bibliotecas de destino</legend>
            <p className="text-sm text-muted-foreground">
              Se uma atividade foi importada em dois destinos, selecione o conjunto desejado e
              confira novamente.
            </p>
            {preview.libraries.map((l) => (
              <label key={l.id} className="flex gap-2 items-center min-h-11">
                <input
                  type="checkbox"
                  checked={libraries ? libraries.includes(l.id) : l.selected}
                  onChange={(event) => {
                    const ids =
                      libraries ?? preview.libraries.filter((v) => v.selected).map((v) => v.id)
                    setLibraries(
                      event.target.checked ? [...ids, l.id] : ids.filter((id) => id !== l.id),
                    )
                    setResult(null)
                    setPreview({ ...preview, canApply: false })
                  }}
                />
                {l.title}
              </label>
            ))}
          </fieldset>
        ) : null}
        <Button
          variant="outline"
          disabled={!index || busy || Boolean(pending.current)}
          onClick={() => void send('preview')}
        >
          Conferir referências
        </Button>
        {preview ? (
          <>
            <ul className="flex flex-col gap-3">
              {preview.tracks.map((t) => (
                <li key={t.key} className="border rounded-lg p-3">
                  <h3 className="font-semibold">{t.title}</h3>
                  {t.existingTitle ? (
                    <p>
                      Trilha atual: {t.existingTitle}. As edições da equipe, inclusive a faixa,
                      serão mantidas.
                    </p>
                  ) : null}
                  <p>
                    {t.itemCount} referências no índice ·{' '}
                    {t.status === 'create'
                      ? 'Novo rascunho'
                      : t.status === 'existing'
                        ? 'Trilha existente será mantida'
                        : 'Precisa de ajuste'}
                  </p>
                  <p className="text-sm">
                    Complementos preservados no índice:{' '}
                    {index?.tracks.find((source) => source.id === t.key)?.recoveryActivityKeys
                      .length ?? 0}{' '}
                    atividades de retomada,{' '}
                    {index?.tracks.find((source) => source.id === t.key)?.deepChallengeKeys
                      .length ?? 0}{' '}
                    investigações, diagnóstico e simulado.
                  </p>
                  <p>
                    Faixa para um novo rascunho:{' '}
                    {t.ageBand
                      ? AGE_BAND_DEFINITIONS[t.ageBand].defaultName
                      : 'Livre, com atividades de mais de uma faixa'}
                    .
                  </p>
                  {t.differentBandKeys.length ? (
                    <p className="text-sm">
                      A sugestão da fonte era {AGE_BAND_DEFINITIONS[t.suggestedBand].defaultName}. A
                      trilha respeita as faixas das atividades importadas; nenhum conteúdo será
                      reclassificado.
                    </p>
                  ) : null}
                  {t.missingKeys.length ? (
                    <p>Atividades que faltam importar: {t.missingKeys.join(', ')}.</p>
                  ) : null}
                  {t.ambiguousKeys.length ? (
                    <p>Escolha um único destino para: {t.ambiguousKeys.join(', ')}.</p>
                  ) : null}
                  {t.reservedKeys.length ? (
                    <p>Bancos reservados não entram na prática: {t.reservedKeys.join(', ')}.</p>
                  ) : null}
                  {t.status === 'blocked' &&
                  !t.missingKeys.length &&
                  !t.ambiguousKeys.length &&
                  !t.reservedKeys.length ? (
                    <p>
                      Confira se a biblioteca está em uso e se a área Matemática atende as faixas.
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
            {!result ? (
              <Button
                disabled={!canWrite || !preview.canApply || busy}
                onClick={() => void send('apply')}
              >
                {pending.current ? 'Confirmar o mesmo pedido' : 'Criar trilhas em rascunho'}
              </Button>
            ) : null}
          </>
        ) : null}
        {result ? (
          <section role="status">
            <h3 className="font-semibold">Trilhas conferidas e guardadas</h3>
            <ul>
              {result.tracks.map((t) => (
                <li key={t.key}>
                  <Link className="underline" href={`/admin/faixas/trilhas/${t.trackId}`}>
                    {t.key}: {t.status === 'created' ? 'rascunho criado' : 'trilha mantida'}
                  </Link>
                </li>
              ))}
            </ul>
            <p>Revise cada trilha no editor antes de publicar.</p>
          </section>
        ) : null}
      </CardContent>
    </Card>
  )
}
