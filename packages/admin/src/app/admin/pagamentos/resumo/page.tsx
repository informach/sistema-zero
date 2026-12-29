import { AdminHeader } from '@/components/admin/admin-header'
import { PaymentsTabs } from '@/components/admin/section-tabs'
import { SalesPanel } from '../../sales-panel'

export const dynamic = 'force-dynamic'

/** Vendas › Resumo: recebido, estornos, cobranças e assinaturas do público escolhido. */
export default function VendasResumoPage() {
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Vendas"
        description="O que entrou, o que voltou e como estão as assinaturas do público escolhido."
      />
      <PaymentsTabs />
      <SalesPanel />
    </div>
  )
}
