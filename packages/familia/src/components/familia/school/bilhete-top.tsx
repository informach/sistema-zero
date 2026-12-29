'use client'

import { SystemLogo } from '@sistemazero/ui/system-logo'
import Link from 'next/link'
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

/**
 * A barra do bilhete (Mesa da família, lote 7, prancha `Bilhete`): marinho, com a logo, quem está
 * na conta ("não sou eu") e "Voltar para a Conta", de onde vem o "Tenho um código".
 */
export function BilheteTopo({ name }: { name: string }) {
  return (
    <header className="sz-palco">
      <div className="sz-page flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
        <Link
          href="/"
          aria-label="Sistema Zero Família"
          className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          <SystemLogo
            system="familia"
            surface="escuro"
            label="Sistema Zero Família"
            className="w-32 sm:w-40"
          />
        </Link>
        <div className="flex flex-wrap items-center gap-x-5">
          <BilheteWho name={name} />
          <Link href="/conta" className="sz-link inline-flex min-h-11 items-center text-xs">
            Voltar para a Conta
          </Link>
        </div>
      </div>
    </header>
  )
}
