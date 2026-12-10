'use client'

import { useEffect, useState } from 'react'
import { TICKET_STORAGE_KEY, ticketCodeFromHash } from '@/lib/school-ticket'

/**
 * Sem a sessão, o código que veio no QR (depois de `#`) fica guardado só nesta aba até a pessoa
 * entrar e voltar ao bilhete. Sai do endereço na hora; a data de nascimento nunca é guardada.
 */
export function BilheteCodeKeeper() {
  const [kept, setKept] = useState(false)
  useEffect(() => {
    const code = ticketCodeFromHash(window.location.hash)
    if (window.location.hash) window.history.replaceState(window.history.state, '', '/bilhete')
    if (!code) return
    try {
      window.sessionStorage.setItem(TICKET_STORAGE_KEY, code)
      setKept(true)
    } catch {
      // Sem armazenamento: a pessoa digita o código depois de entrar.
    }
  }, [])
  return kept ? (
    <p role="status" className="text-muted-foreground text-sm">
      O código deste bilhete fica guardado nesta aba até você voltar aqui.
    </p>
  ) : null
}
