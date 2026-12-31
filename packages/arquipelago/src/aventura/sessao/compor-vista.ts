import { prepararAnimacaoDasIlhas } from './animar-ilhas'
import { prepararBussola } from './bussola'
import { prepararCorpoVisual } from './corpo-visual'
import { prepararCamera } from './enquadramento'
import { prepararIluminacao } from './luz-e-agua'
import { prepararRenderizacao } from './renderizar'
import { prepararVistaLocal } from './vista-local'

type Dependencias = Parameters<typeof prepararAnimacaoDasIlhas>[0] &
  Parameters<typeof prepararCorpoVisual>[0] &
  Parameters<typeof prepararBussola>[0] &
  Parameters<typeof prepararCamera>[0] &
  Parameters<typeof prepararIluminacao>[0] &
  Parameters<typeof prepararVistaLocal>[0] &
  Parameters<typeof prepararRenderizacao>[0]
export function comporVista(dependencias: Dependencias) {
  return {
    ...prepararAnimacaoDasIlhas(dependencias),
    ...prepararCorpoVisual(dependencias),
    ...prepararBussola(dependencias),
    ...prepararCamera(dependencias),
    ...prepararIluminacao(dependencias),
    ...prepararVistaLocal(dependencias),
    ...prepararRenderizacao(dependencias),
  }
}
