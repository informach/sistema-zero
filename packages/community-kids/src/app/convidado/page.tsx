import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EntradaDoConvidado } from '@/components/kids/multiplayer/entrada-do-convidado'
import { multiplayerOpenForFamilies } from '@/server/multiplayer-kids'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Entrar como convidado · Sistema Zero',
  robots: { index: false, follow: false },
}

/**
 * MP-46: a página pública do convidado gratuito do Multiplayer. Só a sala: cursos, Estúdio e
 * criações não existem para a sessão de convidado. Nada aparece enquanto o Multiplayer não estiver
 * aberto para as famílias.
 */
export default function ConvidadoPage() {
  if (!multiplayerOpenForFamilies()) notFound()
  return <EntradaDoConvidado />
}
