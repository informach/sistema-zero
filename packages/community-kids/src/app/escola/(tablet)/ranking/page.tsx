import { SchoolClassRankingView } from '@/components/escola/school-class-ranking-view'
import { readSchoolClassRanking } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o ranking da turma no tablet da escola. A escola liga em
 * cada turma; quem a família tirou do ranking não vê a posição de ninguém (o serviço das escolas
 * devolve `{enabled: false}`).
 */
export default async function SchoolClassRankingPage() {
  return <SchoolClassRankingView ranking={await readSchoolClassRanking()} />
}
