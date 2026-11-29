'use client'

import { wallRemovedByPhrase } from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Textarea } from '@sistemazero/ui/textarea'
import { ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { sessionFetch as fetch } from '../../lib/session-fetch'
import type { HubMyModerationView } from '../../lib/types'

type Removed = HubMyModerationView['removed'][number]
type Report = HubMyModerationView['reports'][number]

/** O desfecho da denúncia para quem a fez (Famílias e Escolas, lote 7; ECA Digital). */
export const REPORT_OUTCOME_TEXT: Record<Report['outcome'], string> = {
  open: 'A equipe ainda está olhando.',
  removed: 'A equipe tirou do ar. Obrigado por avisar.',
  handled: 'A equipe olhou e cuidou do assunto.',
  kept: 'A equipe olhou e a publicação não vai contra as regras.',
}

const STATUS_TEXT: Partial<Record<Removed['status'], string>> = {
  hidden: 'Tirada do ar',
  rejected: 'Recusada',
  deleted: 'Apagada',
  visible: 'Voltou ao ar',
}

const day = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

/**
 * Quem tirou do ar, quando foi a instituição dona do mural (lote 17): "A escola tirou do ar.",
 * "A clínica tirou do ar.", "O projeto tirou do ar." A equipe (ou o hub de antes, sem o campo)
 * fica com o texto de sempre: `null`.
 */
export function removedByText(item: Pick<Removed, 'removedBy'>): string | null {
  return item.removedBy ? wallRemovedByPhrase(item.removedBy) : null
}

/** A forma mínima que a janela lê (as duas listas); o resto vem do hub como sempre. */
function isModerationView(value: unknown): value is HubMyModerationView {
  if (typeof value !== 'object' || value === null) return false
  const view = value as { reports?: unknown; removed?: unknown }
  return Array.isArray(view.reports) && Array.isArray(view.removed)
}

/**
 * "Avisos da equipe" (lote 7): o botão abre as denúncias da pessoa com o desfecho e as publicações
 * dela que a equipe tirou do ar, com o motivo e o pedido de revisão. Some quando não há nada a
 * mostrar ou quando a leitura falha (o Clube e o Mural nunca quebram por causa dele). A bolinha diz
 * que há aviso novo desde a última vez que a janela foi aberta.
 */
export function ModerationNotices({ buttonClassName }: { buttonClassName?: string }) {
  const [view, setView] = useState<HubMyModerationView | null>(null)
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/hub/my-moderation', { cache: 'no-store' })
      if (!res.ok) return
      const body: unknown = await res.json()
      // Resposta fora do formato (hub antigo, um proxy no meio) = leitura falha: o botão some, e o
      // Clube e o Mural nunca quebram por causa dele.
      if (!isModerationView(body)) return
      setView(body)
    } catch {
      // Sem os avisos, o botão só não aparece.
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openNotices = () => {
    setOpen(true)
    if (!view?.unseen) return
    void fetch('/api/hub/my-moderation/seen', { method: 'POST' })
      .then((res) => {
        if (res.ok) setView((current) => (current ? { ...current, unseen: 0 } : current))
      })
      .catch(() => {})
  }

  if (!view || (view.reports.length === 0 && view.removed.length === 0)) return null
  return (
    <>
      <button
        type="button"
        onClick={openNotices}
        className={
          buttonClassName ??
          'relative inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-border bg-card px-3 py-1.5 font-bold text-foreground text-sm transition-colors hover:border-primary'
        }
      >
        <ShieldCheck className="size-4" aria-hidden />
        Avisos da equipe
        {view.unseen > 0 ? (
          <>
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-destructive"
            />
            <span className="sr-only">
              {view.unseen === 1 ? ', 1 aviso novo' : `, ${view.unseen} avisos novos`}
            </span>
          </>
        ) : null}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Avisos da equipe"
        description="O que a equipe decidiu sobre os seus avisos e as suas publicações."
      >
        <div className="flex flex-col gap-6">
          {view.removed.length > 0 ? (
            <section aria-labelledby="avisos-publicacoes" className="flex flex-col gap-3">
              <h3 id="avisos-publicacoes" className="font-bold">
                Suas publicações que a equipe tirou do ar
              </h3>
              <ul className="flex flex-col gap-3">
                {view.removed.map((item) => (
                  <RemovedItem
                    key={`${item.targetType}:${item.targetId}`}
                    item={item}
                    onDone={load}
                  />
                ))}
              </ul>
            </section>
          ) : null}
          {view.reports.length > 0 ? (
            <section aria-labelledby="avisos-denuncias" className="flex flex-col gap-3">
              <h3 id="avisos-denuncias" className="font-bold">
                Seus avisos para a equipe
              </h3>
              <ul className="flex flex-col gap-3">
                {view.reports.map((report) => (
                  <li key={report.id} className="rounded-xl border border-border p-3 text-sm">
                    <p>
                      Você avisou em {day(report.createdAt)}: “{report.reason}”
                    </p>
                    <p className="mt-1 font-bold">{REPORT_OUTCOME_TEXT[report.outcome]}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </Dialog>
    </>
  )
}

function RemovedItem({ item, onDone }: { item: Removed; onDone: () => Promise<void> }) {
  const [writing, setWriting] = useState(false)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fieldId = useId()
  const byInstitution = removedByText(item)

  const send = async () => {
    const text = message.trim()
    if (!text || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/hub/${item.targetType === 'thread' ? 'threads' : 'comments'}/${encodeURIComponent(item.targetId)}/appeal`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: text }),
        },
      )
      if (res.ok) {
        setWriting(false)
        setMessage('')
        await onDone()
        return
      }
      const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null
      setError(
        body?.error?.code === 'APPEAL_EXISTS'
          ? 'Você já pediu a revisão desta publicação.'
          : 'Não consegui enviar agora. Tente de novo.',
      )
    } catch {
      setError('Não consegui enviar agora. Tente de novo.')
    } finally {
      setSending(false)
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border p-3 text-sm">
      <p className="font-bold">
        {STATUS_TEXT[item.status] ?? 'Publicação'} em {day(item.moderatedAt)}
      </p>
      <p className="text-muted-foreground">“{item.excerpt}”</p>
      {byInstitution ? <p>{byInstitution}</p> : null}
      {item.reason ? (
        <p>
          <strong>Motivo:</strong> {item.reason}
        </p>
      ) : byInstitution ? null : (
        <p>A equipe não escreveu um motivo.</p>
      )}
      {item.appeal ? (
        <p>
          {item.appeal.status === 'open'
            ? 'Você pediu a revisão. A equipe vai olhar.'
            : item.appeal.status === 'accepted'
              ? 'A equipe aceitou o seu pedido e a publicação voltou.'
              : 'A equipe olhou o seu pedido e manteve a decisão.'}
          {item.appeal.note ? (
            <>
              {' '}
              <strong>Recado da equipe:</strong> {item.appeal.note}
            </>
          ) : null}
        </p>
      ) : null}
      {item.canAppeal && !writing ? (
        <div>
          <Button type="button" variant="outline" size="sm" onClick={() => setWriting(true)}>
            Pedir revisão
          </Button>
        </div>
      ) : null}
      {writing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={fieldId} className="font-bold">
            Conte para a equipe por que a publicação deveria voltar
          </label>
          <Textarea
            id={fieldId}
            value={message}
            maxLength={1000}
            rows={3}
            onChange={(event) => setMessage(event.target.value)}
          />
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={!message.trim() || sending} onClick={send}>
              {sending ? 'Enviando…' : 'Enviar pedido'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setWriting(false)
                setError(null)
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  )
}
