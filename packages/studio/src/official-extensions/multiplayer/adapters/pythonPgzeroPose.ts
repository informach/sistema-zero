import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'

type Pose = Pick<AuthorizedEntityView, 'position' | 'rotation'>

/**
 * A pose confirmada para o Actor real da criança: pixels do jogo a partir do centro da tela, com
 * o y para baixo como nas coordenadas do Actor (o mesmo que a camada da partida desenha). O Python
 * soma o centro da tela aberta e lê o giro do quaternion como o `Actor.angle`.
 */
export function pgzeroNativePose(current: Pose) {
  const scale = PYTHON_PGZERO_PRESENTATION.unitsPerKernelUnit
  return {
    x: current.position[0] * scale + 0,
    y: -current.position[1] * scale + 0,
    qz: current.rotation[2],
    qw: current.rotation[3],
  }
}
