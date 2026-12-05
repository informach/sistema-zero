'use client'

import { formatSchoolDeviceCode } from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { formatTime } from '@/lib/escola-format'

/** G11: preparar um tablet. O código vale 10 minutos e uma vez só; gerar outro cancela o anterior. */
export function DeviceCodeForm() {
  const [label, setLabel] = useState('')
  const [location, setLocation] = useState('')
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (label.trim().length < 2) return setError('Dê um nome ao tablet, como "Tablet 13".')
    setLoading(true)
    setError(null)
    const result = await escolaFetch<{ code?: string; expiresAt?: string }>(
      '/api/escola/tablets/codigo',
      {
        body: { label: label.trim(), location: location.trim() || null },
      },
    )
    setLoading(false)
    if (!result.ok || !result.body?.code || !result.body.expiresAt)
      return setError(resultMessage(result, 'O código não saiu agora. Tente de novo.'))
    setCode({ code: result.body.code, expiresAt: result.body.expiresAt })
  }

  return (
    <section className="escola-card" aria-labelledby="tablets-preparar">
      <h2 id="tablets-preparar">Preparar um tablet</h2>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        <li className="escola-step">
          <span className="escola-dot" data-state="now" aria-hidden="true">
            1
          </span>
          <p className="escola-sm escola-grow">
            No tablet, abra o Sistema Zero Kids e toque em <b>Tablet da escola</b>.
          </p>
        </li>
        <li className="escola-step">
          <span className="escola-dot" data-state="now" aria-hidden="true">
            2
          </span>
          <form className="escola-form escola-grow" onSubmit={submit} noValidate>
            <div className="escola-field">
              <label htmlFor="tablet-nome">Nome do tablet</label>
              <input
                id="tablet-nome"
                className="escola-input"
                placeholder="Tablet 13"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="escola-field">
              <label htmlFor="tablet-lugar">Onde fica</label>
              <input
                id="tablet-lugar"
                className="escola-input"
                placeholder="Sala de informática"
                maxLength={60}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            {error ? (
              <p className="escola-alert" data-tone="error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
              {loading ? 'Gerando...' : code ? 'Gerar outro código' : 'Gerar o código'}
            </button>
          </form>
        </li>
        <li className="escola-step">
          <span className="escola-dot" data-state="now" aria-hidden="true">
            3
          </span>
          <div className="escola-grow" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {code ? (
              <>
                <p className="escola-sm">Digite este código no tablet:</p>
                <span
                  className="escola-code"
                  role="status"
                  aria-label={`Código ${formatSchoolDeviceCode(code.code)}`}
                >
                  {formatSchoolDeviceCode(code.code)}
                </span>
                <p className="escola-xs escola-sub">
                  Vale 10 minutos e uma vez só, até {formatTime(code.expiresAt)}.
                </p>
              </>
            ) : (
              <p className="escola-sm escola-sub">
                O código aparece aqui. Ele vale 10 minutos e uma vez só.
              </p>
            )}
          </div>
        </li>
      </ol>
    </section>
  )
}

/** G11: desligar o tablet (com a confirmação na linha). */
export function RevokeDeviceButton({ deviceId, label }: { deviceId: string; label: string }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function revoke() {
    setLoading(true)
    setError(null)
    const result = await escolaFetch(`/api/escola/tablets/${deviceId}/desligar`)
    setLoading(false)
    setConfirming(false)
    if (!result.ok) return setError(resultMessage(result, 'Não foi possível desligar agora.'))
    router.refresh()
  }

  return (
    <div className="escola-wrap">
      {confirming ? (
        <>
          <span className="escola-sm">Desligar {label}?</span>
          <button
            type="button"
            className="escola-link"
            data-tone="danger"
            disabled={loading}
            onClick={revoke}
          >
            Sim, desligar
          </button>
          <button type="button" className="escola-link" onClick={() => setConfirming(false)}>
            Voltar
          </button>
        </>
      ) : (
        <button
          type="button"
          className="escola-link"
          data-tone="danger"
          onClick={() => setConfirming(true)}
        >
          Desligar
        </button>
      )}
      {error ? (
        <span className="escola-xs" role="alert" style={{ flexBasis: '100%' }}>
          {error}
        </span>
      ) : null}
    </div>
  )
}
