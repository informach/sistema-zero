'use client'

import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'
import type { MotivoDaSessao } from '@sistemazero/member-shell/lib/session-fetch'
import { useLayoutEffect } from 'react'
import { endStudyDocument } from '@/lib/study-document'
import { EntrarDeNovo, PerfilMudou } from './moldura/janelas-da-sessao'

function JanelaDaSessao({ motivo }: { motivo: MotivoDaSessao }) {
  useLayoutEffect(endStudyDocument, [])
  return motivo === 'entrar' ? <EntrarDeNovo /> : <PerfilMudou />
}

/** Cobre a tela quando a sessão desta página venceu ou não é mais a do navegador. */
export function SessionBoundary() {
  return (
    <DocumentSessionBoundary
      checkUrl="/api/study/session"
      janela={(motivo) => <JanelaDaSessao motivo={motivo} />}
    />
  )
}
