'use client'

import { SCHOOL_MESSAGE_MAX } from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

/**
 * P8: o recado da professora para o aluno (na atividade aberta e na encerrada) e a marca de lido nos
 * recados do aluno quando a professora abre a conversa (ler a conversa no serviço não marca nada).
 */
export function MessageForm({
  activityId,
  enrollmentId,
  studentName,
}: {
  activityId: string
  enrollmentId: string
  studentName: string
}) {
  const router = useRouter()
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const tooLong = [...body].length > SCHOOL_MESSAGE_MAX

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!body.trim()) return setError('Escreva o recado antes de enviar.')
    if (tooLong) return setError('O recado cabe em até 2.000 caracteres.')
    setLoading(true)
    setError(null)
    const result = await escolaFetch(
      `/api/escola/atividades/${activityId}/recados/${enrollmentId}`,
      { body: { body } },
    )
    setLoading(false)
    if (!result.ok) return setError(resultMessage(result, 'O recado não foi enviado agora.'))
    setBody('')
    setSent(true)
    router.refresh()
  }

  return (
    <form className="escola-form" onSubmit={submit} noValidate>
      <div className="escola-field">
        <label htmlFor="p8-recado">Seu recado</label>
        <textarea
          id="p8-recado"
          className="escola-input"
          value={body}
          placeholder={`Escreva para ${studentName}.`}
          aria-invalid={tooLong ? 'true' : undefined}
          onChange={(e) => {
            setBody(e.target.value)
            setSent(false)
          }}
        />
      </div>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
      {sent ? (
        <p className="escola-alert" data-tone="ok" role="status">
          Recado enviado. Ele aparece para o aluno na atividade.
        </p>
      ) : null}
      <div className="escola-wrap">
        <button type="submit" className="escola-btn" data-size="sm" disabled={loading}>
          {loading ? 'Enviando...' : 'Enviar recado'}
        </button>
      </div>
    </form>
  )
}

/** Marca como lidos os recados do aluno, uma vez, quando a conversa abre com recado novo. */
export function MarkThreadRead({
  activityId,
  enrollmentId,
  unread,
}: {
  activityId: string
  enrollmentId: string
  unread: number
}) {
  const done = useRef(false)
  useEffect(() => {
    if (done.current || unread <= 0) return
    done.current = true
    void escolaFetch(`/api/escola/atividades/${activityId}/recados/${enrollmentId}/lidos`)
  }, [activityId, enrollmentId, unread])
  return null
}
