'use client'

import type {
  ConversationBroadcastCursor,
  ConversationBroadcastDetail,
  ConversationBroadcastPage,
  ConversationBroadcastSummary,
  ConversationRecipientPageSchema,
} from '@sistemazero/core/conversations'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { z } from 'zod'
import { RichTextEditor } from '@/components/editor/rich-text-editor'
import { ReplyTemplatesMenu } from '@/components/professor/reply-templates'
import { apiGet, apiSend } from '@/lib/api'
import { COMMUNITY_NAMES } from '@/lib/platform'
import type { CourseView } from '@/lib/types'
import { ThreadDialog } from './thread-dialog'

type Recipient = z.infer<typeof ConversationRecipientPageSchema>['items'][number]
type Broadcast = ConversationBroadcastDetail
const CANCELLATION_LABELS: Record<
  NonNullable<Broadcast['items'][number]['cancellationReason']>,
  string
> = {
  profile_missing: 'Perfil não está mais disponível.',
  profile_archived: 'Perfil arquivado.',
  admission_pending: 'A entrada do perfil ainda não foi concluída.',
  custody_changed: 'A guarda do perfil mudou.',
  identity_changed: 'A identidade do destinatário mudou.',
  profile_erased: 'Perfil removido.',
  author_removed: 'A conta de quem enviou foi removida.',
  cancelled_by_author: 'Envio cancelado por quem preparou.',
  license_ended: 'O acesso a este público terminou.',
  course_unavailable: 'O curso não está disponível para crianças.',
  learning_locked: 'O curso está bloqueado no percurso atual.',
}
const base = '/api/members/teacher-broadcasts'
function errorMessage(error: unknown, fallback: string): string {
  return typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
    ? error.message
    : fallback
}

export function BroadcastPanel({
  courses,
  initialProfileId,
}: {
  courses: CourseView[]
  initialProfileId?: string
}) {
  const [compose, setCompose] = useState(Boolean(initialProfileId))
  const [sentOpen, setSentOpen] = useState(false)
  const [sent, setSent] = useState<ConversationBroadcastSummary[]>([])
  const [sentPages, setSentPages] = useState(1)
  const [sentCursor, setSentCursor] = useState<ConversationBroadcastCursor | null>(null)
  const [historyState, setHistoryState] = useState<'confirmed' | 'draft' | 'cancelled'>('confirmed')
  const [kind, setKind] = useState('student')
  const [courseId, setCourseId] = useState('')
  const [q, setQ] = useState('')
  const [students, setStudents] = useState<Recipient[]>([])
  const [searchCursor, setSearchCursor] = useState<string | null>(null)
  const [searchBusy, setSearchBusy] = useState(false)
  const searchGeneration = useRef(0)
  const [searchError, setSearchError] = useState('')
  const [student, setStudent] = useState<Recipient | null>(
    initialProfileId
      ? {
          subject: { kind: 'learner_profile', profileId: initialProfileId },
          displayName: 'Criança escolhida na ficha',
        }
      : null,
  )
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<Broadcast | null>(null)
  const [detail, setDetail] = useState<Broadcast | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [detailPages, setDetailPages] = useState(1)
  const [detailBusy, setDetailBusy] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [reading, setReading] = useState<{ id: string; name: string } | null>(null)
  const request = useRef<{ fingerprint: string; id: string } | null>(null)

  useEffect(() => {
    if (!compose || kind !== 'student' || student) return
    let active = true
    searchGeneration.current += 1
    setSearchCursor(null)
    setStudents([])
    const timer = setTimeout(() => {
      setSearchError('')
      void apiGet<z.infer<typeof ConversationRecipientPageSchema>>(
        `${base}/recipients?q=${encodeURIComponent(q)}`,
      )
        .then((r) => {
          if (active) {
            setStudents(r.items)
            setSearchCursor(r.nextCursor)
          }
        })
        .catch(() => {
          if (active)
            setSearchError('Não conseguimos buscar as crianças. Mude a busca para tentar de novo.')
        })
    }, 250)
    return () => {
      active = false
      searchGeneration.current += 1
      clearTimeout(timer)
    }
  }, [q, compose, kind, student])

  useEffect(() => {
    if (!sentOpen) return
    let active = true,
      refreshing = false
    const refresh = async () => {
      if (refreshing) return
      refreshing = true
      try {
        const items: ConversationBroadcastSummary[] = []
        let before: ConversationBroadcastCursor | null = null
        for (let page = 0; page < sentPages; page++) {
          const result: ConversationBroadcastPage = await apiGet(
            `${base}?state=${historyState}${before ? `&before=${encodeURIComponent(JSON.stringify(before))}` : ''}`,
          )
          items.push(...result.items)
          before = result.nextCursor
          if (before === null) break
        }
        if (active) {
          setSent([...new Map(items.map((row) => [row.id, row])).values()])
          setSentCursor(before)
        }
      } catch {
        if (active) toast.error('Não conseguimos atualizar os recados enviados.')
      } finally {
        refreshing = false
      }
    }
    void refresh()
    const timer = setInterval(() => {
      if (!document.hidden) void refresh()
    }, 5000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [sentOpen, sentPages, historyState])

  useEffect(() => {
    if (!sentOpen || !detailId) return
    let active = true
    let refreshing = false
    const refresh = async () => {
      if (refreshing) return
      refreshing = true
      setDetailBusy(true)
      try {
        let after: string | null = null,
          first: Broadcast | null = null
        const items: Broadcast['items'] = []
        for (let page = 0; page < detailPages; page++) {
          const result: Broadcast = await apiGet(
            `${base}/${detailId}${after ? `?after=${encodeURIComponent(after)}` : ''}`,
          )
          first ??= result
          items.push(...result.items)
          after = result.nextCursor
          if (after === null) break
        }
        if (active && first) {
          setDetail({
            ...first,
            items: [...new Map(items.map((row) => [row.subject.profileId, row])).values()],
            nextCursor: after,
          })
          setDetailError('')
        }
      } catch {
        if (active)
          setDetailError(
            'Não conseguimos atualizar quem recebeu. Vamos tentar de novo sozinhos em instantes.',
          )
      } finally {
        refreshing = false
        if (active) setDetailBusy(false)
      }
    }
    void refresh()
    const timer = setInterval(() => {
      if (!document.hidden) void refresh()
    }, 5000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [sentOpen, detailId, detailPages])

  async function moreStudents() {
    if (!searchCursor || searchBusy) return
    const generation = searchGeneration.current
    setSearchBusy(true)
    try {
      const next = await apiGet<z.infer<typeof ConversationRecipientPageSchema>>(
        `${base}/recipients?q=${encodeURIComponent(q)}&after=${encodeURIComponent(searchCursor)}`,
      )
      if (generation !== searchGeneration.current) return
      setStudents((current) => [
        ...new Map([...current, ...next.items].map((row) => [row.subject.profileId, row])).values(),
      ])
      setSearchCursor(next.nextCursor)
    } catch {
      if (generation === searchGeneration.current)
        setSearchError('Não conseguimos carregar mais crianças. Tente novamente.')
    } finally {
      setSearchBusy(false)
    }
  }

  async function prepare() {
    setBusy(true)
    try {
      const audience =
        kind === 'student'
          ? { kind, profileId: student?.subject.profileId }
          : kind === 'course'
            ? { kind, courseId }
            : { kind }
      const fingerprint = JSON.stringify({ audience, title, body })
      if (request.current?.fingerprint !== fingerprint)
        request.current = { fingerprint, id: crypto.randomUUID() }
      const result = await apiSend<Broadcast>(base, 'POST', {
        id: request.current.id,
        audience,
        title,
        body,
      })
      setPreview(await apiGet<Broadcast>(`${base}/${result.id}`))
    } catch (error) {
      toast.error(errorMessage(error, 'Não conseguimos preparar o recado. Tente de novo.'))
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (!preview) return
    setBusy(true)
    try {
      await apiSend(`${base}/${preview.id}/confirm`, 'POST', {
        expectedManifestHash: preview.manifestHash,
        expectedRecipients: preview.recipients,
      })
      setCompose(false)
      setPreview(null)
      setTitle('')
      setBody('')
      request.current = null
      setHistoryState('confirmed')
      setSentPages(1)
      setSentOpen(true)
      toast.success('Recado enviado. Acompanhe quem já recebeu em Recados enviados.')
    } catch (error) {
      toast.error(errorMessage(error, 'O recado não foi enviado. Tente de novo.'))
    } finally {
      setBusy(false)
    }
  }

  async function more(target: Broadcast, update: Dispatch<SetStateAction<Broadcast | null>>) {
    if (!target.nextCursor) return
    try {
      const next = await apiGet<Broadcast>(
        `${base}/${target.id}?after=${encodeURIComponent(target.nextCursor)}`,
      )
      update((current) =>
        current?.id === target.id
          ? {
              ...next,
              items: [
                ...new Map(
                  [...current.items, ...next.items].map((row) => [row.subject.profileId, row]),
                ).values(),
              ],
            }
          : current,
      )
    } catch {
      toast.error('Não conseguimos carregar mais crianças da lista.')
    }
  }

  function recipientList(
    target: Broadcast,
    update: Dispatch<SetStateAction<Broadcast | null>>,
    live = false,
  ) {
    return (
      <div className="space-y-2">
        <ul className="max-h-56 space-y-2 overflow-auto text-sm">
          {target.items.map((r) => (
            <li key={r.subject.profileId} className="rounded border p-2">
              <strong>{r.displayName}</strong>
              {target.confirmedAt && (
                <span className="block">
                  {r.status === 'delivered'
                    ? r.read
                      ? 'Leu'
                      : 'Recebeu'
                    : r.status === 'cancelled'
                      ? r.cancellationReason
                        ? CANCELLATION_LABELS[r.cancellationReason]
                        : 'Atualize para conferir o motivo.'
                      : 'Enviando'}
                </span>
              )}
              {target.confirmedAt && r.status === 'delivered' && r.conversationId && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (r.conversationId) {
                      setReading({ id: r.conversationId, name: r.displayName })
                      setSentOpen(false)
                    }
                  }}
                >
                  Abrir o recado
                </Button>
              )}
            </li>
          ))}
        </ul>
        {target.nextCursor && (
          <Button
            variant="outline"
            disabled={live && detailBusy}
            onClick={() =>
              live ? setDetailPages((pages) => pages + 1) : void more(target, update)
            }
          >
            Ver mais crianças
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="flex gap-2">
        <Button className="min-h-11 px-4" onClick={() => setCompose(true)}>
          Novo recado
        </Button>
        <Button variant="outline" className="min-h-11 px-4" onClick={() => setSentOpen(true)}>
          Recados enviados
        </Button>
      </div>
      <Dialog
        open={compose}
        onClose={() => {
          if (!busy) setCompose(false)
        }}
        title={preview ? 'Conferir antes de enviar' : `Novo recado para a ${COMMUNITY_NAMES.kids}`}
        className="max-w-2xl"
      >
        {preview ? (
          <div className="space-y-4">
            <p>
              <strong>{preview.title}</strong>
            </p>
            <div className="prose prose-sm max-w-none">{renderMarkdown(preview.body)}</div>
            <p>
              {preview.recipients === 1
                ? '1 criança vai receber este recado em Recados da equipe.'
                : `${preview.recipients} crianças vão receber este recado em Recados da equipe, cada uma só o seu.`}{' '}
              A lista ficou fixa agora e vale por 30 minutos. O acesso e a situação do perfil serão
              conferidos na entrega; mudanças aparecem com o motivo na lista.
            </p>
            {recipientList(preview, setPreview)}
            <div className="flex gap-2">
              <Button
                disabled={busy || !preview.preparation.complete || preview.recipients === 0}
                onClick={() => void confirm()}
              >
                {busy ? 'Enviando…' : `Enviar para ${preview.recipients}`}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  request.current = null
                  setPreview(null)
                }}
              >
                Voltar e editar
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1">
              Público
              <Select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="student">Uma criança</option>
                <option value="course">Crianças de um curso</option>
                <option value="kids">Toda a {COMMUNITY_NAMES.kids}</option>
              </Select>
            </label>
            {kind === 'course' && (
              <label className="block">
                Curso
                <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                  <option value="">Selecione um curso</option>
                  {courses
                    .filter(
                      (c) =>
                        c.audience === 'kids' && c.learner !== 'parents' && c.status !== 'draft',
                    )
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </Select>
              </label>
            )}
            {kind === 'student' && (
              <div className="space-y-2">
                {student ? (
                  <p>
                    {student.displayName}{' '}
                    <Button variant="ghost" onClick={() => setStudent(null)}>
                      Trocar criança
                    </Button>
                  </p>
                ) : (
                  <>
                    <label className="block">
                      Nome da criança
                      <Input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Nome da criança"
                      />
                    </label>
                    {searchError && <p role="alert">{searchError}</p>}
                    <ul className="max-h-44 overflow-auto">
                      {students.map((r) => (
                        <li key={r.subject.profileId}>
                          <button
                            type="button"
                            className="w-full rounded p-2 text-left hover:bg-muted"
                            onClick={() => setStudent(r)}
                          >
                            <strong>{r.displayName}</strong>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {searchCursor ? (
                      <Button
                        variant="outline"
                        disabled={searchBusy}
                        onClick={() => void moreStudents()}
                      >
                        {searchBusy ? 'Buscando…' : 'Ver mais crianças da busca'}
                      </Button>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      Digite mais do nome para achar a criança. O acesso dela é conferido antes do
                      envio.
                    </p>
                  </>
                )}
              </div>
            )}
            <label className="block">
              Assunto
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
            </label>
            <div>
              <p className="mb-1">Mensagem</p>
              <RichTextEditor content={body} onChange={setBody} compact />
              <ReplyTemplatesMenu value={body} onChange={setBody} />
            </div>
            <p className="text-xs text-muted-foreground">
              Só recebem as crianças com acesso em dia ao público escolhido.
            </p>
            <Button
              disabled={
                busy ||
                !title.trim() ||
                !body.trim() ||
                (kind === 'student' && !student) ||
                (kind === 'course' && !courseId)
              }
              onClick={() => void prepare()}
            >
              {busy ? 'Conferindo quem vai receber…' : 'Conferir antes de enviar'}
            </Button>
          </div>
        )}
      </Dialog>
      <Dialog
        open={sentOpen}
        onClose={() => {
          setSentOpen(false)
          setDetailId(null)
          setDetail(null)
        }}
        title="Recados enviados"
        className="max-w-2xl"
      >
        <div className="mb-3 flex gap-2" role="group" aria-label="Situação dos envios">
          {(['confirmed', 'draft', 'cancelled'] as const).map((state) => (
            <Button
              key={state}
              variant={historyState === state ? 'default' : 'outline'}
              onClick={() => {
                setHistoryState(state)
                setSentPages(1)
                setDetailId(null)
                setDetail(null)
              }}
            >
              {state === 'confirmed' ? 'Enviados' : state === 'draft' ? 'Prévias' : 'Cancelados'}
            </Button>
          ))}
        </div>
        {detailId ? (
          <div className="space-y-3">
            <Button
              variant="ghost"
              onClick={() => {
                setDetailId(null)
                setDetail(null)
              }}
            >
              Voltar aos recados enviados
            </Button>
            {detailError && <p role="alert">{detailError}</p>}
            {detailBusy && <p role="status">Atualizando quem recebeu…</p>}
            {detail && (
              <>
                <p>
                  <strong>{detail.title}</strong>
                </p>
                {recipientList(detail, setDetail, true)}
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {sent.map((item) => (
              <li key={item.id} className="space-y-2 rounded border p-3">
                <strong>{item.title}</strong>
                <p className="text-sm">
                  {item.delivered} de {item.recipients} receberam · {item.read} leram
                  {item.cancelled > 0 ? ` · ${item.cancelled} entregas canceladas` : ''}
                  {item.pending > 0 ? ' · Ainda enviando' : ''}
                </p>
                {item.state === 'draft' && item.isAuthor ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      void apiGet<Broadcast>(`${base}/${item.id}`)
                        .then(async (draft) => {
                          setBusy(true)
                          try {
                            const prepared = await apiSend<Broadcast>(base, 'POST', {
                              id: draft.id,
                              title: draft.title,
                              body: draft.body,
                              audience: draft.audience,
                            })
                            setPreview(prepared)
                            setCompose(true)
                            setSentOpen(false)
                          } finally {
                            setBusy(false)
                          }
                        })
                        .catch((error) =>
                          toast.error(errorMessage(error, 'Não conseguimos retomar a prévia.')),
                        )
                    }
                  >
                    Retomar prévia
                  </Button>
                ) : null}
                {item.state !== 'cancelled' &&
                item.isAuthor &&
                (item.state === 'draft' || item.pending > 0) ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      void apiSend(`${base}/${item.id}/cancel`, 'POST', {})
                        .then(() => {
                          setDetailId(null)
                          setHistoryState('cancelled')
                          setSentPages(1)
                        })
                        .catch(() => toast.error('Não conseguimos cancelar o envio.'))
                    }
                  >
                    Cancelar entregas pendentes
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  onClick={() => {
                    setDetail(null)
                    setDetailError('')
                    setDetailPages(1)
                    setDetailId(item.id)
                  }}
                >
                  Ver quem recebeu
                </Button>
                {item.pending > 0 && item.isAuthor && item.state === 'confirmed' && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      void apiSend(`${base}/${item.id}/retry`, 'POST', {})
                        .then(() => toast.success('Vamos tentar de novo onde não chegou.'))
                        .catch(() => toast.error('Não conseguimos tentar de novo agora.'))
                    }
                  >
                    Retomar entregas pendentes
                  </Button>
                )}
              </li>
            ))}
            {sent.length === 0 && <li>Nenhum envio nesta situação.</li>}
            {sentCursor ? (
              <li>
                <Button variant="outline" onClick={() => setSentPages((pages) => pages + 1)}>
                  Ver mais envios
                </Button>
              </li>
            ) : null}
          </ul>
        )}
      </Dialog>
      {reading && (
        <ThreadDialog
          threadId={reading.id}
          studentName={reading.name}
          onClose={() => {
            setReading(null)
            setSentOpen(true)
          }}
        />
      )}
    </>
  )
}
