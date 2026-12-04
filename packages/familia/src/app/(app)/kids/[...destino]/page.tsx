import { ExternalLink } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { PageBand, PageBody } from '@/components/community/page'
import { isKidsBridgePath, safeKidsNext } from '@/lib/kids-bridge'
import { kidsBaseUrl } from '@/server/kids-url'

export const dynamic = 'force-dynamic'

/**
 * A ponte para o Sistema Zero Kids (proposta Família, 1.6). Com o endereço do Kids configurado
 * (`KIDS_COMMUNITY_URL`, o nome que a infraestrutura já usa para o Kids), leva direto ao destino
 * da lista; sem ele, explica onde fica. A sessão do Kids é outra: lá o responsável entra com a
 * mesma conta.
 */
export default async function KidsBridgePage({
  params,
  searchParams,
}: {
  params: Promise<{ destino: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { destino } = await params
  const path = destino.map((part) => decodeURIComponent(part)).join('/')
  if (!isKidsBridgePath(path)) notFound()
  const query = await searchParams
  const next = path === 'login/aluno' ? safeKidsNext(firstOf(query.next)) : null
  const base = kidsBaseUrl()
  if (base) {
    const target = new URL(`/${path}`, base)
    if (next) target.searchParams.set('next', next)
    redirect(target.toString())
  }
  return (
    <>
      <PageBand
        kicker="Sistema Zero Kids"
        title="Isto fica no Sistema Zero Kids"
        lead="Por enquanto, os planos da família, os cursos para pais e a área da criança abrem no Sistema Zero Kids. Entre lá com esta mesma conta."
        compact
      />
      <PageBody>
        <p className="sz-card flex max-w-2xl items-start gap-3 p-6 text-[1.0625rem]">
          <ExternalLink className="mt-1 size-5 shrink-0 text-(--link)" aria-hidden />
          Abra o Sistema Zero Kids no navegador e entre com o seu e-mail. Tudo o que a família já
          tem continua lá.
        </p>
      </PageBody>
    </>
  )
}

function firstOf(value: string | string[] | undefined): string | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null)
}
