import { MeuComputador } from '@sistemazero/member-shell/components/simulador/meu-computador'
import { FerramentaDireta } from '@/components/familia/criar/ferramenta-direta'
export const dynamic = 'force-dynamic'
export default function ComputadorPage() {
  return (
    <FerramentaDireta
      tool="meu-computador"
      render={(perfil) => <MeuComputador faixa="realizador" perfil={perfil} />}
    />
  )
}
