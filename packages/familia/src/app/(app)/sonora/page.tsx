import { SonoraLivre } from '@sistemazero/member-shell/components/sonora/livre'
import { FerramentaDireta } from '@/components/familia/criar/ferramenta-direta'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

// `?musica=` abre a música escolhida em Criar.
export default async function SonoraPage({
  searchParams,
}: {
  searchParams: Promise<{ musica?: string | string[] }>
}) {
  const [acesso, { musica }] = await Promise.all([
    shell.members.checkCreativeToolsAccessReadonly().catch(() => null),
    searchParams,
  ])
  return (
    <FerramentaDireta
      tool="sonora"
      render={(perfil, viewerId) => (
        <SonoraLivre
          key={perfil}
          faixa="realizador"
          musica={typeof musica === 'string' ? musica : undefined}
          conta={{ viewerId, audience: 'adult', source: acesso?.body?.creationSource }}
          semVoltar
        />
      )}
    />
  )
}
