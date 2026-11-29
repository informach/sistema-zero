import { institutionWallSlug, wallNavLabel } from '@sistemazero/core/institutions'
import { isUuid } from '@sistemazero/member-shell/lib/institution-enrollment'
import { notFound } from 'next/navigation'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { getCreativeTools } from '@/server/creator-journey'
import { getMyWallsReadonly } from '@/server/hub'
import { loadRemixTier } from '@/server/remix-tier'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * O menu tem o Estúdio? A mesma régua do menu (`menuTools` do layout): a ferramenta aparece salvo
 * `not-included` e `career-locked` (a consulta que falhou entra, para um soluço não sumir com o
 * botão).
 */
async function studioInMenu(): Promise<boolean> {
  try {
    const { tools } = await getCreativeTools()
    return tools.some(
      (tool) =>
        tool.id === 'estudio-completo' &&
        tool.state !== 'not-included' &&
        tool.state !== 'career-locked',
    )
  } catch {
    return false
  }
}

/**
 * O mural de uma instituição (Famílias e Escolas, lote 17, tela C4; contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seção 8). O id na URL só ESCOLHE: o mural
 * precisa estar entre os da criança (`GET /hub/my-walls`, pelo vínculo do token), senão é 404, e o
 * hub confere de novo cada leitura. A leitura dos murais que falha mostra o "tente de novo".
 */
export default async function InstitutionWallPage({
  params,
}: {
  params: Promise<{ instituicao: string }>
}) {
  const { instituicao } = await params
  if (!isUuid(instituicao)) notFound()
  const slug = institutionWallSlug(instituicao)
  const [session, walls, remixTier, studio] = await Promise.all([
    getSession(),
    getMyWallsReadonly(),
    loadRemixTier(),
    studioInMenu(),
  ])
  if (!walls) return <KidsAccessUnavailable title="Mural" />
  const wall = walls.walls.find((item) => item.slug === slug)
  if (!wall) notFound()
  const label = wallNavLabel(wall, walls.walls)
  return (
    <KidsSpaceViewClient
      key={slug}
      slug={slug}
      viewerId={session?.id ?? ''}
      mode="wall"
      unavailableTitle={label}
      remixTier={remixTier}
      challenge={null}
      institutionWall={{ wall, label, publishHref: studio ? '/criar' : null }}
    />
  )
}
