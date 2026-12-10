import { createRoot } from 'react-dom/client'
import { SchoolOnlyHome } from '../../src/components/familia/school/school-only-home'
import { school, THEO } from './school-family-data.mjs'

/** F7: o Início da família que só tem o acesso da escola (o componente real do Início). */
function Fixture() {
  return (
    <SchoolOnlyHome
      greeting="Olá, Joana"
      items={[{ id: THEO, name: 'Bruno Tavares', photoUrl: null, school: school as never }]}
    />
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
