import { ImportarView } from '../../src/components/screens/importar-screen'
import * as data from './escola-data'
import { mountEscolaScreen } from './escola-frame'

// G8 Importar alunos: sem planilha (mandar) e com a prévia aberta (`?planilha=`).
const params = new URLSearchParams(window.location.search)
const aberta = params.get('planilha') === data.importBatch.id
mountEscolaScreen(
  <ImportarView
    data={{
      hasYear: true,
      batch: aberta ? data.importBatch : null,
      batchRead: true,
      ignored: params.get('ignoradas')?.split('|') ?? [],
      seats: { contracted: 88, used: 86, reserved: 2, free: 0 },
    }}
  />,
  { pathname: '/alunos/importar' },
)
