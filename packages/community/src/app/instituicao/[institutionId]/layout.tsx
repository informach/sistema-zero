import { institutionAreaLinks } from '@sistemazero/core/institutions'
import { isUuid } from '@sistemazero/member-shell/lib/institution-space'
import { notFound } from 'next/navigation'
import { ForbiddenScreen, ReadFailedScreen } from '@/components/institution/institution-choice'
import { InstitutionFrame } from '@/components/institution/institution-frame'
import { readAreaSpace } from '@/server/institution-area'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * A moldura de uma instituição (lote 19, seção 3.2). A URL só escolhe; quem autoriza é o serviço
 * (o vínculo do token e o convite aceito no banco, ou a visita registrada da equipe). Id que não é
 * uuid = 404; a recusa do serviço mostra a frase dele, com "Voltar"; a leitura que falhou, "Não foi
 * possível abrir agora." com "Tentar de novo".
 */
export default async function InstitutionLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ institutionId: string }>
}) {
  const { institutionId } = await params
  if (!isUuid(institutionId)) notFound()
  const read = await readAreaSpace(institutionId)
  if (read.kind === 'not-found') notFound()
  if (read.kind === 'forbidden') return <ForbiddenScreen message={read.message} backHref="/" />
  if (read.kind === 'unavailable') return <ReadFailedScreen />
  const session = await getSession()
  return (
    <InstitutionFrame
      space={read.value}
      canSwitch={institutionAreaLinks(session?.institutions).length > 1}
    >
      {children}
    </InstitutionFrame>
  )
}
