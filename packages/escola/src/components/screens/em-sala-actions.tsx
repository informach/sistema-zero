'use client'

import type { SchoolActivityView } from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { teacherActivityLabel } from '@/lib/teaching'

/**
 * P6 Em sala: começar a aula (a duração, a atividade da turma e a janela do Zappy onde a regra da
 * turma é "quando o professor liga"), ligar e desligar o Zappy durante a aula e encerrar.
 */

const DURATIONS = [30, 45, 50, 60, 90, 120] as const

export function StartSessionForm({
  classId,
  activities,
  zappyWindowAllowed,
}: {
  classId: string
  activities: SchoolActivityView[]
  zappyWindowAllowed: boolean
}) {
  const router = useRouter()
  const [minutes, setMinutes] = useState(50)
  const [activityId, setActivityId] = useState(activities[0]?.id ?? '')
  const [zappy, setZappy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/turmas/${classId}/aula`, {
      body: {
        durationMinutes: minutes,
        ...(activityId ? { assignmentId: activityId } : {}),
        ...(zappyWindowAllowed ? { zappyWindow: zappy } : {}),
      },
    })
    setLoading(false)
    if (!result.ok)
      return setError(resultMessage(result, 'A aula não começou agora. Tente de novo.'))
    router.refresh()
  }

  return (
    <form className="escola-card escola-form" onSubmit={submit} aria-labelledby="p6-comecar">
      <h2 id="p6-comecar">Começar a aula</h2>
      <div className="escola-g2">
        <div className="escola-field">
          <label htmlFor="p6-duracao">Duração</label>
          <select
            id="p6-duracao"
            className="escola-input"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {value < 60 ? `${value} minutos` : value === 60 ? '1 hora' : `${value / 60} horas`}
              </option>
            ))}
          </select>
        </div>
        <div className="escola-field">
          <label htmlFor="p6-atividade">Atividade da aula</label>
          <select
            id="p6-atividade"
            className="escola-input"
            value={activityId}
            onChange={(e) => setActivityId(e.target.value)}
          >
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {teacherActivityLabel(activity.content)}
              </option>
            ))}
            <option value="">Sem atividade marcada</option>
          </select>
        </div>
      </div>
      {zappyWindowAllowed ? (
        <label className="escola-check">
          <input type="checkbox" checked={zappy} onChange={(e) => setZappy(e.target.checked)} />
          <span>Ligar a conversa com o Zappy desde o começo</span>
        </label>
      ) : null}
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="escola-wrap">
        <button type="submit" className="escola-btn" disabled={loading}>
          {loading ? 'Começando...' : 'Começar a aula'}
        </button>
      </div>
    </form>
  )
}

/** O interruptor do Zappy durante a aula (só onde a regra da turma deixa a professora ligar). */
export function ZappySwitch({ sessionId, on }: { sessionId: string; on: boolean }) {
  const router = useRouter()
  const [value, setValue] = useState(on)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggle() {
    const next = !value
    setLoading(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/aulas/${sessionId}`, {
      method: 'PATCH',
      body: { zappyWindow: next },
    })
    setLoading(false)
    if (!result.ok)
      return setError(resultMessage(result, 'O Zappy não mudou agora. Tente de novo.'))
    setValue(next)
    router.refresh()
  }

  return (
    <>
      <div className="escola-spread">
        <p className="escola-b" id="p6-zappy-rotulo">
          {`Conversa com o Zappy: ${value ? 'ligada' : 'desligada'}`}
        </p>
        <button
          type="button"
          role="switch"
          className="escola-switch"
          aria-checked={value}
          aria-labelledby="p6-zappy-rotulo"
          disabled={loading}
          onClick={toggle}
        />
      </div>
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}

/** Encerrar a aula (a janela do Zappy desliga junto). */
export function CloseSessionButton({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function close() {
    setLoading(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/aulas/${sessionId}/encerrar`)
    setLoading(false)
    if (!result.ok)
      return setError(resultMessage(result, 'A aula não foi encerrada agora. Tente de novo.'))
    router.refresh()
  }

  return (
    <div className="escola-wrap" style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
      {confirming ? (
        <div className="escola-wrap">
          <button
            type="button"
            className="escola-btn2"
            data-tone="danger"
            disabled={loading}
            onClick={close}
          >
            Sim, encerrar a aula
          </button>
          <button type="button" className="escola-btn2" onClick={() => setConfirming(false)}>
            Continuar a aula
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="escola-btn2"
          data-tone="danger"
          onClick={() => setConfirming(true)}
        >
          Encerrar a aula
        </button>
      )}
      {error ? (
        <p className="escola-alert" data-tone="error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
