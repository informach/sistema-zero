'use client'

import { useState } from 'react'
import { cn } from '@/lib/cn'
import { useInterativo } from '@/lib/use-interativo'

/** "Sair" fora do menu do perfil (a página Você do celular). Mesma navegação de documento. */
export function LogoutButton({ className }: { className?: string }) {
  const pronto = useInterativo()
  const [busy, setBusy] = useState(false)
  async function logout() {
    setBusy(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      // Navegação de DOCUMENTO: o logout muda cookies HttpOnly e descarta o cache do roteador.
      window.location.replace('/login')
    }
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={!pronto || busy}
      className={cn('sz-btn-outline', className)}
    >
      {pronto ? 'Sair' : 'Preparando a saída…'}
    </button>
  )
}
