'use client'

import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'

/**
 * O que a criança lê quando a sessão desta página não é mais a do navegador: o botão volta à
 * escolha de perfis. (A versão do responsável saiu com a área dos pais, proposta Família #32.)
 */
const COPY = {
  student: {
    title: 'O perfil mudou em outra aba',
    text: 'Para não misturar as criações, abra de novo com o seu perfil. O que já foi guardado continua guardado.',
    action: 'Continuar com meu perfil',
    href: '/perfis',
  },
} as const

export function SessionBoundary({ kind }: { kind: 'student' }) {
  return <DocumentSessionBoundary copy={COPY[kind]} checkUrl="/api/study/session" />
}
