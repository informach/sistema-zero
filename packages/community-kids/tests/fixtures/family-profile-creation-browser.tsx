import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FamilyProfileCreationClient } from '../../src/app/pais/familia/nova/family-profile-creation-client'

/** Remontagem controlada só na prova: nenhum hook de teste no produto. */
function Fixture() {
  const [instance, setInstance] = useState(0)
  return (
    <>
      <button type="button" onClick={() => setInstance((value) => value + 1)}>
        Reabrir a tela da prova
      </button>
      <FamilyProfileCreationClient key={instance} parentName="Ana" />
    </>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
