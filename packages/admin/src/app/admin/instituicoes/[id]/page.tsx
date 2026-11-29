import { notFound } from 'next/navigation'
import { getEnv } from '@/lib/env'
import { getSession } from '@/server/session'
import { InstitutionDetailClient } from './institution-detail-client'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A página de uma instituição (Instituições; Famílias e Escolas, lote 11). Lote 19 (regra adotada
 * 109): o `COMMUNITY_URL` que o Admin já tem (opcional) vira o link "Abrir o espaço na comunidade"
 * depois de registrar a entrada; sem ele, o link não aparece.
 */
export default async function InstitutionPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()])
  // O BFF só aceita uuid; sem isto, um endereço torto ficava no "carregando".
  if (!UUID.test(id)) notFound()
  return (
    <InstitutionDetailClient
      institutionId={id}
      currentRole={session?.role ?? ''}
      communityUrl={getEnv().COMMUNITY_URL ?? null}
    />
  )
}
