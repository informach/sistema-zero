import { SonoraLivre } from '@sistemazero/member-shell/components/sonora'
import { FerramentaDireta } from '@/components/familia/criar/ferramenta-direta'
export const dynamic = 'force-dynamic'
export default function SonoraPage() {
  return (
    <FerramentaDireta
      tool="sonora"
      render={(perfil) => <SonoraLivre key={perfil} faixa="realizador" perfil={perfil} />}
    />
  )
}
