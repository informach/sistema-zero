'use client'

import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'
import { EntrarDeNovo, PerfilMudou } from './moldura/janelas-da-sessao'

/** Cobre a tela quando a sessão desta página venceu ou não é mais a do navegador. */
export function SessionBoundary() {
  return (
    <DocumentSessionBoundary
      checkUrl="/api/study/session"
      janela={(motivo) => (motivo === 'entrar' ? <EntrarDeNovo /> : <PerfilMudou />)}
    />
  )
}
