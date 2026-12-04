'use client'

import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'

/**
 * O que a pessoa lê quando a sessão desta página não é mais a do navegador. O botão diz para
 * onde vai: a criança volta à escolha de perfis; o responsável reabre a área dos pais, que
 * pede o login de novo se a sessão adulta acabou.
 */
const COPY = {
  student: {
    title: 'O perfil mudou em outra aba',
    text: 'Para não misturar as criações, abra de novo com o seu perfil. O que já foi guardado continua guardado.',
    action: 'Continuar com meu perfil',
    href: '/perfis',
  },
  parent: {
    title: 'O perfil mudou em outra aba',
    text: 'A área dos pais desta página foi trocada ou encerrada. Abra de novo para continuar com os seus dados.',
    action: 'Abrir a área dos pais',
    href: '/pais',
  },
} as const

export function SessionBoundary({ kind }: { kind: 'parent' | 'student' }) {
  return <DocumentSessionBoundary copy={COPY[kind]} checkUrl="/api/study/session" />
}
