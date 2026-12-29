'use client'

import { useState } from 'react'
import { EscolaIcon } from './escola-icon'

/**
 * Sair do Escola: encerra a sessão no Auth (pelo BFF) e volta ao login por navegação de
 * DOCUMENTO (o cookie HttpOnly muda; o full load garante que o servidor veja a sessão nova).
 * Se o Auth não confirmar o fim da sessão, a pessoa fica sabendo e tenta de novo.
 */
export function LogoutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function logout() {
    setPending(true)
    setFailed(false)
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' })
      if (res.ok) return window.location.replace('/login')
      setFailed(true)
    } catch {
      setFailed(true)
    }
    setPending(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        className={className ?? 'escola-logout'}
      >
        <EscolaIcon name="sair" className="escola-icon escola-icon-sm" />
        {pending ? 'Saindo...' : 'Sair'}
      </button>
      {failed ? (
        <p role="alert" className="escola-logout-error">
          Não foi possível sair agora. Tente de novo.
        </p>
      ) : null}
    </>
  )
}
