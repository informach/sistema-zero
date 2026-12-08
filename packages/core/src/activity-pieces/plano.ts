// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import type { Acao } from './mesa-estado'
/** Teclas que a mesa entende quando o foco está numa peça. */
export type Tecla =
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'PageUp'
  | 'PageDown'
  | 'r'
  | 'e'
  | 'f'
  | 'x'
  | 'y'

export function teclaParaAcao(tecla: string): Acao | null {
  switch (tecla) {
    case 'ArrowLeft':
      return { tipo: 'mover', dx: -1, dy: 0 }
    case 'ArrowRight':
      return { tipo: 'mover', dx: 1, dy: 0 }
    case 'ArrowUp':
      return { tipo: 'mover', dx: 0, dy: 1 }
    case 'ArrowDown':
      return { tipo: 'mover', dx: 0, dy: -1 }
    case 'PageUp':
      return { tipo: 'mover', dx: 0, dy: 0, dz: 1 }
    case 'PageDown':
      return { tipo: 'mover', dx: 0, dy: 0, dz: -1 }
    case 'r':
    case 'R':
      return { tipo: 'girar', sentido: 1 }
    case 'e':
    case 'E':
      return { tipo: 'girar', sentido: -1 }
    case 'f':
    case 'F':
      return { tipo: 'virar' }
    case 'x':
    case 'X':
      return { tipo: 'girarEixo', eixo: 'x' }
    case 'y':
    case 'Y':
      return { tipo: 'girarEixo', eixo: 'y' }
    default:
      return null
  }
}
