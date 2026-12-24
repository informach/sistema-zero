import { notFound, redirect } from 'next/navigation'
import { origemDaAtividade } from '@/components/kids/explorador/volta-ao-mapa'
import { getSession } from '@/server/session'
import { ActivitySheet } from './activity-sheet'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AtividadePage({
  params,
  searchParams,
}: {
  params: Promise<{ activityId: string }>
  searchParams: Promise<{ revisao?: string; biblioteca?: string; variante?: string; de?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { activityId } = await params
  const { revisao, biblioteca, variante, de } = await searchParams
  if (
    !UUID.test(activityId) ||
    !revisao ||
    !UUID.test(revisao) ||
    !biblioteca ||
    !UUID.test(biblioteca) ||
    (variante !== undefined && !UUID.test(variante))
  )
    notFound()
  const origin = origemDaAtividade(de)
  // As bandas e o cabeçalho ficam na ficha: o jogo da Faísca abre em tela de jogo, na cor da ilha.
  return (
    <ActivitySheet
      key={`${session.id}:${activityId}:${revisao}`}
      subjectKey={session.id}
      activityId={activityId}
      revisionId={revisao}
      libraryId={biblioteca}
      initialVariantId={variante ?? null}
      from={origin}
    />
  )
}
