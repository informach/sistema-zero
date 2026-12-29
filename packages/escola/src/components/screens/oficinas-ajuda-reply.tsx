'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

const MAX = 8000

/**
 * E-7: a resposta da educadora a um pedido de ajuda. Abrir a conversa com recado novo marca como
 * lida (uma vez); o id do recado nasce no navegador e é o mesmo nas novas tentativas do mesmo
 * texto, então repetir não duplica.
 */
export function HelpReply({ id, unread }: { id: string; unread: boolean }) {
  const router = useRouter()
  const fieldId = useId()
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const replyId = useRef<string | null>(null)
  const marked = useRef(false)

  useEffect(() => {
    if (!unread || marked.current) return
    marked.current = true
    void escolaFetch(`/api/oficinas/ajuda/${id}/lida`)
  }, [id, unread])

  async function send() {
    const body = text.trim()
    if (!body) return setError('Escreva a resposta antes de enviar.')
    setLoading(true)
    setError(null)
    setSent(false)
    replyId.current ??= crypto.randomUUID()
    const result = await escolaFetch(`/api/oficinas/ajuda/${id}/responder`, {
      body: { id: replyId.current, body },
    })
    setLoading(false)
    if (!result.ok)
      return setError(resultMessage(result, 'A resposta não foi enviada. Tente de novo.'))
    replyId.current = null
    setText('')
    setSent(true)
    router.refresh()
  }

  return (
    <div className="escola-form" style={{ gap: 8 }}>
      <label className="escola-sm escola-b" htmlFor={fieldId}>
        Sua resposta
      </label>
      <textarea
        id={fieldId}
        className="escola-input"
        rows={3}
        maxLength={MAX}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          replyId.current = null
        }}
      />
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
      {sent ? (
        <p className="escola-alert" data-tone="ok" role="status">
          Resposta enviada. A criança vê nos Recados.
        </p>
      ) : null}
      <div className="escola-wrap">
        <button type="button" className="escola-btn2" disabled={loading} onClick={send}>
          {loading ? 'Enviando…' : 'Enviar resposta'}
        </button>
      </div>
    </div>
  )
}
