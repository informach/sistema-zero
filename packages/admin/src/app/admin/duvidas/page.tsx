import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { DuvidasClient } from './duvidas-client'

export const dynamic = 'force-dynamic'

/** Caixa › Dúvidas das aulas: a triagem das perguntas por minuto do vídeo e por assunto. */
export default async function DuvidasPage({
  searchParams,
}: {
  searchParams: Promise<{ aula?: string | string[] }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { aula } = await searchParams
  return (
    <DuvidasClient
      initialLessonId={typeof aula === 'string' ? aula : null}
      teaching={session.role === 'professor'}
    />
  )
}
