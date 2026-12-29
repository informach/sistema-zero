import { SonoraLivre } from '@sistemazero/member-shell/components/sonora'
import { FerramentaDireta } from '@/components/familia/criar/ferramenta-direta'
import { shell } from '@/server/shell-context'
export const dynamic = 'force-dynamic'
export default async function SonoraPage() {
  const acesso = await shell.members.checkCreativeToolsAccessReadonly().catch(() => null)
  return (
    <FerramentaDireta
      tool="sonora"
      render={(perfil, viewerId) => (
        <SonoraLivre
          key={perfil}
          faixa="realizador"
          perfil={perfil}
          conta={{ viewerId, audience: 'adult', source: acesso?.body?.creationSource }}
        />
      )}
    />
  )
}
