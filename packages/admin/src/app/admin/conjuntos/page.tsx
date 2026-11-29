import { getSession } from '@/server/session'
import { LessonSetsClient } from './lesson-sets-client'

export const dynamic = 'force-dynamic'

/**
 * Conteúdo › Conjuntos (Famílias e Escolas, lote 18): os conjuntos de aulas que a equipe monta e
 * que viram tarefa na escola e plano combinado na clínica e no projeto. O papel só decide a tela (a
 * equipe lê, Admin monta e publica); quem confere cada escrita é a borda.
 */
export default async function LessonSetsPage() {
  const session = await getSession()
  return <LessonSetsClient currentRole={session?.role ?? ''} />
}
