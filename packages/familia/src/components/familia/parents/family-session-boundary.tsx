'use client'

import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

const COPY = {
  title: 'A sua sessão mudou em outra aba',
  text: 'Esta página foi aberta com outra sessão, que foi encerrada ou trocada. Abra de novo para continuar com os dados da sua família.',
  action: 'Abrir Minha família de novo',
  href: FAMILIA_ROUTES.minhaFamilia,
} as const

/** A área da família confere se a sessão que abriu a página ainda é a deste navegador. */
export function FamilySessionBoundary() {
  return (
    <DocumentSessionBoundary
      copy={COPY}
      checkUrl="/api/familia/sessao"
      storageKey="sz:familia:session-change"
    />
  )
}
