import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import { PYTHON_PYGAME_PRESENTATION } from './pythonPygamePresentation'

type Pose = Pick<AuthorizedEntityView, 'position' | 'rotation'>

/**
 * A pose confirmada para o Sprite real da criança no pygame-ce: pixels da tela do jogo a partir do
 * centro, com o y para baixo como nas coordenadas do `rect` (o mesmo que a camada da partida
 * desenha). O Python soma o centro da tela aberta e escreve o `rect.center`. O giro vai junto, só
 * conferido: um Sprite do pygame-ce não tem ângulo (girar a imagem é do jogo da criança).
 */
export function pygameNativePose(current: Pose) {
  const scale = PYTHON_PYGAME_PRESENTATION.unitsPerKernelUnit
  return {
    x: current.position[0] * scale + 0,
    y: -current.position[1] * scale + 0,
    qz: current.rotation[2],
    qw: current.rotation[3],
  }
}
