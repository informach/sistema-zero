'use client'

import { useState } from 'react'

/**
 * "Mariana Costa · não sou eu" no topo do bilhete (F1 e F2): quem está na conta e a saída. Sair
 * troca os cookies HttpOnly, então volta ao login com uma navegação de documento.
 */
export function BilheteWho({ name }: { name: string }) {
  const [busy, setBusy] = useState(false)
  async function leave() {
    setBusy(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      window.location.replace('/login')
    }
  }
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground text-sm">
      <span>{name}</span>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={() => void leave()}
        disabled={busy}
        className="sz-link inline-flex min-h-11 items-center bg-transparent disabled:opacity-60"
      >
        não sou eu
      </button>
    </p>
  )
}
