import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { redirect } from 'next/navigation'
import { SpaceViewClient } from '@/components/familia/community/space-view-client'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export default async function SpacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ canal?: string | string[] }>
}) {
  const [{ slug }, query, session] = await Promise.all([params, searchParams, getSession()])
  // `?canal=` vem das linhas de canal da Comunidade: abre o espaço já naquele canal.
  const initialChannel = typeof query.canal === 'string' ? query.canal : null
  // O fórum dos adultos é a própria página da Comunidade: um endereço só para ele.
  if (slug === CREATOR_CLUB_SLUGS.adult)
    redirect(
      initialChannel ? `/comunidade?canal=${encodeURIComponent(initialChannel)}` : '/comunidade',
    )
  return (
    <SpaceViewClient
      key={`${slug}:${initialChannel ?? ''}`}
      slug={slug}
      viewerId={session?.id ?? ''}
      initialChannel={initialChannel}
    />
  )
}
