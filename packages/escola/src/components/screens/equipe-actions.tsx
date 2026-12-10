'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

/** G6: convidar uma pessoa (a função e o e-mail). Depois, a lista é lida de novo. */
export function EquipeInviteForm({ teachersFree }: { teachersFree: number | null }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('professor')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setMessage({ tone: 'error', text: 'Digite um e-mail como nome@escola.com.br.' })
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch<{ emailSent?: boolean }>('/api/escola/equipe/convites', {
      body: { email: email.trim(), role },
    })
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não foi possível enviar o convite. Tente de novo.'),
      })
    setMessage({
      tone: 'ok',
      text: result.body?.emailSent
        ? `Convite enviado para ${email.trim()}.`
        : `Convite criado para ${email.trim()}, mas o e-mail não saiu. Use Reenviar na lista daqui a pouco.`,
    })
    setEmail('')
    router.refresh()
  }

  return (
    <section className="escola-card" aria-labelledby="equipe-convidar">
      <h2 id="equipe-convidar">Convidar pessoa</h2>
      <form className="escola-form" onSubmit={submit} noValidate>
        <div className="escola-field">
          <label htmlFor="convite-email">E-mail</label>
          <input
            id="convite-email"
            className="escola-input"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="convite-funcao">Função</label>
          <select
            id="convite-funcao"
            className="escola-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="professor">Professor</option>
            <option value="coordenacao">Coordenação</option>
            <option value="gestao">Gestão</option>
          </select>
          {role === 'professor' && teachersFree === 0 ? (
            <span className="escola-hint">
              O plano já tem os professores que cabem. Para mais, fale com a equipe do Sistema Zero.
            </span>
          ) : null}
        </div>
        <p className="escola-sm escola-sub">
          A turma de cada professor é escolhida em Turmas, depois que a pessoa aceita o convite.
        </p>
        {message ? (
          <p
            className="escola-alert"
            data-tone={message.tone}
            role={message.tone === 'error' ? 'alert' : 'status'}
          >
            {message.text}
          </p>
        ) : null}
        <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
          {loading ? 'Enviando...' : 'Enviar convite'}
        </button>
        <p className="escola-xs escola-sub">
          O convite vale 14 dias. A pessoa aceita com a conta que já tem, ou cria uma com este
          e-mail.
        </p>
      </form>
    </section>
  )
}

/** G6: reenviar ou cancelar o convite; tirar da equipe (com a confirmação na própria linha). */
export function PersonActions({
  invitationId,
  name,
  pending,
}: {
  invitationId: string
  name: string
  pending: boolean
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  async function run(action: 'reenviar' | 'tirar') {
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch<{ emailSent?: boolean }>(
      `/api/escola/equipe/convites/${invitationId}/${action}`,
    )
    setLoading(false)
    setConfirming(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não deu certo agora. Tente de novo.'),
      })
    if (action === 'reenviar')
      setMessage({
        tone: 'ok',
        text: result.body?.emailSent
          ? 'Convite reenviado.'
          : 'Convite renovado; o e-mail não saiu.',
      })
    router.refresh()
  }

  return (
    <div className="escola-wrap">
      {confirming ? (
        <>
          <span className="escola-sm">
            {pending ? `Cancelar o convite de ${name}?` : `Tirar ${name} da equipe agora?`}
          </span>
          <button
            type="button"
            className="escola-link"
            data-tone="danger"
            disabled={loading}
            onClick={() => run('tirar')}
          >
            {pending ? 'Sim, cancelar' : 'Sim, tirar'}
          </button>
          <button type="button" className="escola-link" onClick={() => setConfirming(false)}>
            Voltar
          </button>
        </>
      ) : (
        <>
          {pending ? (
            <button
              type="button"
              className="escola-link"
              disabled={loading}
              onClick={() => run('reenviar')}
            >
              Reenviar
            </button>
          ) : null}
          <button
            type="button"
            className="escola-link"
            data-tone="danger"
            onClick={() => setConfirming(true)}
          >
            {pending ? 'Cancelar convite' : 'Tirar da equipe'}
          </button>
        </>
      )}
      {message ? (
        <span
          className="escola-xs"
          role={message.tone === 'error' ? 'alert' : 'status'}
          style={{ flexBasis: '100%' }}
        >
          {message.text}
        </span>
      ) : null}
    </div>
  )
}
