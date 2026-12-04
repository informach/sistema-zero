import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FamilyProfileCreationClient } from '../../src/app/(app)/minha-familia/criancas/nova/family-profile-recovery-client'

/** Remontagem controlada só na prova: nenhum hook de teste no produto. */
function Fixture() {
  const [instance, setInstance] = useState(0)
  return (
    <>
      <button type="button" onClick={() => setInstance((value) => value + 1)}>
        Reabrir a tela da prova
      </button>
      <FamilyProfileCreationClient
        key={instance}
        parentId="11111111-1111-4111-8111-111111111111"
        parentName="Ana"
      />
    </>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
