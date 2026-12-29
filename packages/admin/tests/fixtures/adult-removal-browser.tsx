import { Button } from '@sistemazero/ui/button'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AdultRemovalDialog } from '../../src/app/admin/usuarios/adult-removal-dialog'
import { AdultRemovalRecoveryClient } from '../../src/app/admin/usuarios/adult-removal-recovery-client'

const operatorId = '22222222-2222-4222-8222-222222222222'
const accounts = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Conta A da prova',
    email: 'a@example.invalid',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Conta B da prova',
    email: 'b@example.invalid',
  },
]
function Fixture() {
  const [account, setAccount] = useState<(typeof accounts)[number] | null>(null)
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <h1 className="font-display text-2xl font-semibold">Retomada administrativa</h1>
      <p>
        Prova com componente, fontes e identidade visual reais. Somente o transporte é simulado.
      </p>
      <div className="flex flex-wrap gap-3">
        {accounts.map((item) => (
          <Button key={item.id} onClick={() => setAccount(item)}>
            Abrir {item.name}
          </Button>
        ))}
      </div>
      <AdultRemovalDialog
        key={account?.id ?? 'closed'}
        account={account}
        operatorId={operatorId}
        onClose={() => setAccount(null)}
      />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
const reference = location.pathname.match(
  /^\/admin\/usuarios\/remocao\/(11111111-1111-4111-8111-111111111111)$/,
)?.[1]
createRoot(root).render(
  reference ? (
    <main className="mx-auto max-w-5xl p-6">
      <AdultRemovalRecoveryClient targetId={reference} operatorId={operatorId} />
    </main>
  ) : (
    <Fixture />
  ),
)
