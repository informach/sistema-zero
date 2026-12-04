import { ExternalLink } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { familiaPathFor, familiaUrlFor } from '@/lib/familia-handoff'
import { familiaBaseUrl } from '@/server/familia-url'
import { KidsBand } from './kids-band'
import { KidsLogo } from './kids-logo'

/**
 * O endereço da área dos pais que mudou para o Sistema Zero Família (proposta de 03/12/2026, 1.6).
 * Com o endereço do Família configurado (`COMMUNITY_URL`), leva direto à página nova; sem ele,
 * explica onde fica. A sessão do Família é outra: lá o responsável entra com a mesma conta.
 */
export function FamiliaHandoff({
  segments,
  query,
}: {
  segments: readonly string[]
  query: Readonly<Record<string, string | string[] | undefined>>
}) {
  const path = familiaPathFor(segments)
  if (!path) notFound()
  const target = familiaUrlFor(familiaBaseUrl(), path, query)
  if (target) redirect(target)
  return (
    <main id="main-content" className="flex min-h-dvh flex-col bg-(--chao)">
      <KidsBand tone="creme" innerClassName="flex flex-col items-start gap-6">
        <KidsLogo />
        <div className="kids-carta flex max-w-2xl flex-col gap-3 p-6 sm:p-8">
          <h1 className="sz-display text-2xl sm:text-3xl">
            A área dos pais agora fica no Sistema Zero Família
          </h1>
          <p className="flex items-start gap-3 text-muted-foreground">
            <ExternalLink className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
            Abra o Sistema Zero Família no navegador e entre com o mesmo e-mail. Seus filhos, os
            acessos nos aparelhos e os responsáveis continuam lá, em Minha família.
          </p>
        </div>
      </KidsBand>
    </main>
  )
}
