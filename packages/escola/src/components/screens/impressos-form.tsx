'use client'

import { useState } from 'react'
import { CONNECTION_MESSAGE, escolaErrorMessage } from '@/lib/escola-api'
import { plural } from '@/lib/escola-format'

interface Summary {
  tickets: { issued: number; redeemed: number; noProfile: number; failed: boolean } | null
  badges: { issued: number; noProfile: number; failed: boolean } | null
}

/** A frase do que saiu no PDF (as contagens do cabeçalho, nunca um código). */
export function printSummaryText(summary: Summary): string {
  const parts: string[] = []
  if (summary.tickets) {
    if (summary.tickets.failed) parts.push('Os bilhetes não saíram agora: tente de novo.')
    else {
      parts.push(`${plural(summary.tickets.issued, 'bilhete', 'bilhetes')} no PDF.`)
      if (summary.tickets.redeemed)
        parts.push(
          summary.tickets.redeemed === 1
            ? '1 família já fez o primeiro acesso e não precisa de bilhete.'
            : `${summary.tickets.redeemed} famílias já fizeram o primeiro acesso e não precisam de bilhete.`,
        )
    }
  }
  if (summary.badges) {
    if (summary.badges.failed) parts.push('Os crachás não saíram agora: tente de novo.')
    else parts.push(`${plural(summary.badges.issued, 'crachá', 'crachás')} no PDF.`)
  }
  const missing = (summary.tickets?.noProfile ?? 0) + (summary.badges?.noProfile ?? 0)
  if (missing)
    parts.push('Quem ainda espera o acesso fica de fora: abra o acesso em Alunos e famílias.')
  return parts.join(' ')
}

/** G10: a turma, o que imprimir e o botão que emite e baixa o PDF. */
export function ImpressosForm({
  classes,
  classId,
  enrollmentIds,
}: {
  classes: { id: string; name: string; students: number }[]
  classId: string | null
  enrollmentIds: string[]
}) {
  const [turma, setTurma] = useState(classId ?? classes[0]?.id ?? '')
  const [tickets, setTickets] = useState(enrollmentIds.length === 0)
  const [badges, setBadges] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const picked = turma === classId ? enrollmentIds : []

  async function generate(event: React.FormEvent) {
    event.preventDefault()
    if (!tickets && !badges)
      return setMessage({
        tone: 'error',
        text: 'Escolha o que imprimir: bilhetes, crachás ou os dois.',
      })
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/escola/impressos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          classId: turma,
          tickets,
          badges,
          ...(picked.length ? { enrollmentIds: picked } : {}),
        }),
      })
      if (!res.ok || res.headers.get('content-type') !== 'application/pdf') {
        const body = await res.json().catch(() => null)
        setLoading(false)
        return setMessage({
          tone: 'error',
          text: escolaErrorMessage(body, res.status, 'O PDF não saiu agora. Tente de novo.'),
        })
      }
      const blob = await res.blob()
      const name =
        /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ??
        'bilhetes-e-crachas.pdf'
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      let summary: Summary | null = null
      try {
        summary = JSON.parse(res.headers.get('x-escola-impressos') ?? 'null') as Summary | null
      } catch {
        summary = null
      }
      setMessage({ tone: 'ok', text: summary ? printSummaryText(summary) : 'O PDF foi gerado.' })
    } catch {
      setMessage({ tone: 'error', text: CONNECTION_MESSAGE })
    }
    setLoading(false)
  }

  const current = classes.find((c) => c.id === turma)
  return (
    <section className="escola-card" aria-label="O que imprimir">
      <form className="escola-form" onSubmit={generate} noValidate>
        <div className="escola-g3">
          <div className="escola-field">
            <label htmlFor="impressos-turma">Turma</label>
            <select
              id="impressos-turma"
              className="escola-input"
              value={turma}
              onChange={(e) => setTurma(e.target.value)}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {plural(c.students, 'aluno', 'alunos')}
                </option>
              ))}
            </select>
          </div>
          <label className="escola-check">
            <input
              type="checkbox"
              checked={tickets}
              onChange={(e) => setTickets(e.target.checked)}
            />
            <span>Bilhetes das famílias (quem ainda não fez o primeiro acesso)</span>
          </label>
          <label className="escola-check">
            <input type="checkbox" checked={badges} onChange={(e) => setBadges(e.target.checked)} />
            <span>Crachás dos alunos{current ? ` (${current.students})` : ''}</span>
          </label>
        </div>
        {picked.length ? (
          <p className="escola-sm">
            Só para {plural(picked.length, 'aluno escolhido', 'alunos escolhidos')} em Alunos e
            famílias.
          </p>
        ) : null}
        <div className="escola-spread">
          <p className="escola-sm escola-sub">
            Imprimir de novo cancela o bilhete ou o crachá anterior daquele aluno.
          </p>
          <button
            type="submit"
            className="escola-btn"
            data-tone="brand"
            disabled={loading || !turma}
          >
            {loading ? 'Gerando o PDF...' : 'Gerar PDF para imprimir'}
          </button>
        </div>
        {message ? (
          <p
            className="escola-alert"
            data-tone={message.tone}
            role={message.tone === 'error' ? 'alert' : 'status'}
          >
            {message.text}
          </p>
        ) : null}
      </form>
    </section>
  )
}
