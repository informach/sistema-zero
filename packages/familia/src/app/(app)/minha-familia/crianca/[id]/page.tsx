import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { redirect } from 'next/navigation'
import { CriancaPaginaView } from '@/components/familia/crianca/crianca-pagina'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { readChildPage } from '@/server/crianca'
import { homeRequest } from '@/server/home-request'
import { getSession } from '@/server/session'
import { familyHref } from '../../parent-routes'

export const dynamic = 'force-dynamic'

/**
 * A página da criança (Mesa da família, lote 3): só monta. O cabeçalho e as leituras da aba aberta
 * vêm prontos de `server/crianca.ts` (`readChildPage`); o que escreve fica nos componentes.
 */
export default async function ChildPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ aba?: string; onde?: string; aluno?: string; pedido?: string }>
}) {
  const session = await getSession()
  const { id } = await params
  const query = await searchParams
  const aluno = requestedStudyDestination(query.aluno) ?? undefined
  const read = await readChildPage(
    () => homeRequest(session),
    session,
    id,
    { aba: query.aba, onde: query.onde, aluno, pedido: query.pedido },
    { voiceAvailable: isVoiceInputConfigured() },
  )
  if (read.kind === 'login') redirect('/login')
  if (read.kind === 'fora') redirect(familyHref(aluno))
  if (read.kind === 'indisponivel') return <ProfilesUnavailable />
  return <CriancaPaginaView key={read.pagina.crianca.id} pagina={read.pagina} />
}
