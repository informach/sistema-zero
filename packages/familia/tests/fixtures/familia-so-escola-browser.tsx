import { createRoot } from 'react-dom/client'
import { SchoolOnlyHome } from '../../src/components/familia/school/school-only-home'
import { lido } from '../../src/lib/home-data'
import { school, THEO, threads } from './school-family-data.mjs'

const note = threads[0]?.messages[0]

/**
 * F7: o Início da família que só tem o acesso da escola (o componente real do Início; prancha
 * InicioEscola). O recado já vem lido do servidor, como `readHome` entrega.
 */
function Fixture() {
  return (
    <SchoolOnlyHome
      apelido="Joana"
      now={new Date('2027-03-10T15:00:00.000Z')}
      items={[
        {
          id: THEO,
          name: 'Bruno Tavares',
          photoUrl: null,
          band: 'inventor',
          school: school as never,
          recado: lido(
            note ? { body: note.body, createdAt: note.createdAt, className: '5º ano B' } : null,
          ),
        },
      ]}
    />
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
