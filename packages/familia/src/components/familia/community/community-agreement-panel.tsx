'use client'
import { useEffect, useState } from 'react'
import type { AgreementPhase } from './use-community-agreement'
export function CommunityAgreementPanel({
  phase,
  onAccept,
  onRetry,
}: {
  phase: AgreementPhase
  onAccept: () => void
  onRetry: () => void
}) {
  const [checked, setChecked] = useState(false)
  useEffect(() => {
    if (phase !== 'accepting') setChecked(false)
  }, [phase])
  if (phase === 'accepted')
    return (
      <p role="status" className="m-0 text-sm text-muted-foreground">
        Você aceitou os combinados atuais.
      </p>
    )
  if (phase === 'session_changed')
    return (
      <p role="status" className="m-0 text-sm">
        A sessão mudou.{' '}
        <a className="sz-link" href="/comunidade">
          Abra a Comunidade novamente.
        </a>
      </p>
    )
  if (phase === 'loading')
    return (
      <p role="status" className="m-0 text-sm text-muted-foreground">
        Conferindo seu aceite…
      </p>
    )
  if (phase === 'unavailable')
    return (
      <div className="flex flex-col gap-2">
        <p role="status" className="m-0 text-sm">
          Não foi possível conferir seu aceite agora. Você pode continuar lendo e denunciar.
        </p>
        <button type="button" className="sz-btn-quiet self-start" onClick={onRetry}>
          Tentar novamente
        </button>
      </div>
    )
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-sm">
        Antes de publicar, comentar ou reagir pela primeira vez, leia os combinados e confirme seu
        aceite.
      </p>
      <label className="flex min-h-11 items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-5 flex-none"
          checked={checked}
          disabled={phase === 'accepting'}
          onChange={(event) => setChecked(event.target.checked)}
        />
        Li e concordo com os combinados da Comunidade.
      </label>
      <button
        type="button"
        className="sz-btn self-start"
        disabled={!checked || phase === 'accepting'}
        onClick={onAccept}
      >
        {phase === 'accepting' ? 'Confirmando…' : 'Aceitar os combinados'}
      </button>
    </div>
  )
}
