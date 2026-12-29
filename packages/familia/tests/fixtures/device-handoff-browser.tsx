import { createRoot } from 'react-dom/client'
import { FamilyLockListener } from '../../src/components/familia/parents/family-lock-listener'
import { KidsHandoffButton } from '../../src/components/familia/parents/kids-handoff-button'

/** 1.7: o botão real de entregar o aparelho e o ouvinte real das outras abas do Família. */
function Fixture() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <FamilyLockListener />
      <h1 className="sz-h2">Minha família</h1>
      <KidsHandoffButton
        profileId="44444444-aaaa-4444-8444-444444444444"
        childName="Theo"
        next="/cursos/farol"
        shortLabel="Abrir o Kids"
      />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
