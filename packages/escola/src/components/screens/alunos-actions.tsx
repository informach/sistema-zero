'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

/** G9: o filtro da turma (troca o endereço). */
export function ClassFilter({
  classes,
  value,
  baseHref,
}: {
  classes: { id: string; name: string }[]
  value: string | null
  baseHref: string
}) {
  const router = useRouter()
  if (!classes.length) return null
  return (
    <div className="escola-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <label htmlFor="alunos-turma" style={{ fontWeight: 800, fontSize: 14 }}>
        Turma
      </label>
      <select
        id="alunos-turma"
        className="escola-input"
        style={{ width: 180, height: 44 }}
        value={value ?? ''}
        onChange={(e) => {
          const turma = e.target.value
          const join = baseHref.includes('?') ? '&' : '?'
          router.push(turma ? `${baseHref}${join}turma=${turma}` : baseHref)
        }}
      >
        <option value="">Todas as turmas</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  )
}

type Message = { tone: 'ok' | 'error'; text: string } | null

/** G9: abrir o acesso, reimprimir o crachá, mudar de turma e encerrar a matrícula. */
export function StudentActions({
  enrollmentId,
  status,
  name,
  classId,
  classes,
}: {
  enrollmentId: string
  status: 'solicitada' | 'ativa'
  name: string
  classId: string
  classes: { id: string; name: string }[]
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'idle' | 'mudar' | 'encerrar'>('idle')
  const [target, setTarget] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  async function run(action: 'ativar' | 'encerrar' | 'mudar', ok: string) {
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch(
      `/api/escola/matriculas/${enrollmentId}/${action}`,
      action === 'mudar' ? { body: { classId: target } } : {},
    )
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não deu certo agora. Tente de novo.'),
      })
    setMode('idle')
    setMessage({ tone: 'ok', text: ok })
    router.refresh()
  }

  return (
    <div className="escola-form" style={{ gap: 10 }}>
      <div className="escola-wrap">
        {status === 'solicitada' ? (
          <button
            type="button"
            className="escola-btn"
            data-size="sm"
            disabled={loading}
            onClick={() => run('ativar', `O acesso de ${name} foi aberto.`)}
          >
            Abrir o acesso
          </button>
        ) : (
          <a
            className="escola-btn2"
            data-size="sm"
            href={`/alunos/impressos?turma=${classId}&alunos=${enrollmentId}`}
          >
            Reimprimir crachá
          </a>
        )}
        {classes.length ? (
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            onClick={() => setMode(mode === 'mudar' ? 'idle' : 'mudar')}
          >
            Mudar de turma
          </button>
        ) : null}
      </div>
      {mode === 'mudar' ? (
        <div className="escola-wrap">
          <label className="escola-sr" htmlFor="aluno-nova-turma">
            Nova turma de {name}
          </label>
          <select
            id="aluno-nova-turma"
            className="escola-input"
            style={{ flex: '1 1 160px', height: 44 }}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Escolha a turma</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            disabled={!target || loading}
            onClick={() => run('mudar', `${name} mudou de turma e levou tudo junto.`)}
          >
            Mudar
          </button>
        </div>
      ) : null}
      {mode === 'encerrar' ? (
        <div className="escola-wrap">
          <span className="escola-sm">Encerrar a matrícula de {name} e liberar a vaga hoje?</span>
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            data-tone="danger"
            disabled={loading}
            onClick={() => run('encerrar', `A matrícula de ${name} foi encerrada.`)}
          >
            Sim, encerrar
          </button>
          <button type="button" className="escola-link" onClick={() => setMode('idle')}>
            Voltar
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="escola-btn2"
          data-size="sm"
          data-tone="danger"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => setMode('encerrar')}
        >
          Encerrar matrícula
        </button>
      )}
      {message ? (
        <p
          className="escola-alert"
          data-tone={message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  )
}
