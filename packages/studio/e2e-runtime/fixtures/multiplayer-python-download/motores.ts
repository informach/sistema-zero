/**
 * A bancada de cada motor Python (o `?motor=` da página) e o esqueleto de projeto que o servidor de
 * provas entrega (`/project/<modelo>`). Usado pelos jogos do "Baixar o código" (MP-49, `fontes.ts`)
 * e pelos exemplos de referência (MP-51, `python-multiplayer-reference-examples.spec.ts`).
 */
export const MOTORES_PYTHON_DA_BANCADA: Readonly<
  Record<string, { readonly motor: string; readonly bancada: string; readonly modelo: string }>
> = {
  'python-turtle': { motor: 'python-turtle', bancada: 'turtle', modelo: 'classic-turtleDrawing' },
  'python-pgzero': { motor: 'python-pgzero', bancada: 'pgzero', modelo: 'classic-pgzeroGame' },
  'python-pygame': {
    motor: 'python-pygame',
    bancada: 'pygame',
    modelo: 'classic-pygame-update-none',
  },
  'python-raylib-2d': {
    motor: 'python-raylib-2d',
    bancada: 'raylib2d',
    modelo: 'classic-raylibSceneShapes2d',
  },
  'python-raylib-3d': {
    motor: 'python-raylib-3d',
    bancada: 'raylib3d',
    modelo: 'classic-raylibSceneShapes3d',
  },
}
