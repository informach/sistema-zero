import { CursoView } from '../../src/components/screens/curso-screen'
import { course } from './aula-data'
import { mountEscolaScreen } from './escola-frame'

// A4: o curso no Escola (a trilha da formação): as aulas com o estado e o "Continuar";
// `?estado=recusa` sem a licença do professor.
const recusa = new URLSearchParams(window.location.search).get('estado') === 'recusa'
mountEscolaScreen(
  <CursoView
    data={
      recusa
        ? { section: 'formacao', state: 'forbidden' }
        : { section: 'formacao', state: 'ok', course }
    }
  />,
  { pathname: '/formacao/cursos/mediador-de-criacao', role: 'professor', personName: 'Paula' },
)
