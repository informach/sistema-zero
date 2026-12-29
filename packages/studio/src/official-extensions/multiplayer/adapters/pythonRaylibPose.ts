import type { AuthorizedEntityView } from '../adapter-runtime-contract'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from './pythonRaylibPresentation'

type Pose = Pick<AuthorizedEntityView, 'position' | 'rotation'>

/**
 * A pose confirmada para o struct real da criança no Raylib 2D: pixels da janela a partir do
 * centro, com o y para baixo como nas coordenadas da tela (o mesmo que a camada da partida
 * desenha). O Python soma o centro da janela aberta e escreve no `Vector2` (ou no centro do
 * `Rectangle`). O giro vai junto, só conferido: um vetor do pyray não tem ângulo.
 */
export function raylib2dNativePose(current: Pose) {
  const scale = PYTHON_RAYLIB2D_PRESENTATION.unitsPerKernelUnit
  return {
    x: current.position[0] * scale + 0,
    y: -current.position[1] * scale + 0,
    qz: current.rotation[2],
    qw: current.rotation[3],
  }
}

/**
 * Raylib 3D: a posição do mundo (unidades, y para cima, como o kernel) que o Python escreve no
 * `Vector3`, e o quaternion inteiro, só conferido (o giro do modelo é do jogo da criança).
 */
export function raylib3dNativePose(current: Pose) {
  const scale = PYTHON_RAYLIB3D_PRESENTATION.unitsPerKernelUnit
  return {
    x: current.position[0] * scale + 0,
    y: current.position[1] * scale + 0,
    z: current.position[2] * scale + 0,
    qx: current.rotation[0],
    qy: current.rotation[1],
    qz: current.rotation[2],
    qw: current.rotation[3],
  }
}
