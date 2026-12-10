'use client'

import { useState } from 'react'
import { usePlatformSupports } from './platform-supports'

export function AgeContinuationNotice({ adultHref }: { adultHref: string | null }) {
  const { preferences, readOnly, save } = usePlatformSupports()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  if (preferences?.age25NoticeDismissed) return null
  async function dismiss() {
    setPending(true)
    try {
      await save({ age25NoticeDismissed: true })
    } catch {
      setError('Não conseguimos guardar sua escolha. Você pode continuar usando a plataforma.')
    } finally {
      setPending(false)
    }
  }
  return (
    <aside
      className="kids-carta mb-6 flex flex-col gap-3 p-5"
      aria-label="Continuidade do seu perfil"
    >
      <h2 className="sz-display text-xl">Seu perfil continua aqui</h2>
      <p>
        A partir dos 25 anos, você pode conhecer a experiência adulta do Sistema Zero. Seu acesso e
        seus trabalhos neste perfil continuam disponíveis. Você decide quando conhecer outro
        percurso.
      </p>
      <div className="flex flex-wrap gap-3">
        {adultHref ? (
          <a href={adultHref} className="inline-flex min-h-11 items-center font-bold underline">
            Conhecer a experiência adulta
          </a>
        ) : null}
        <button
          type="button"
          disabled={pending || readOnly}
          onClick={() => void dismiss()}
          className="sz-btn-gradient min-h-11 px-5"
        >
          Continuar por aqui
        </button>
      </div>
      {error ? <p role="status">{error}</p> : null}
    </aside>
  )
}
