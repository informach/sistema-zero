export const MATH_BOARD_COLUMNS = 12
export const MATH_BOARD_ROWS = 5
export const MATH_BOARD_LIMIT = 32
export const MATH_BOARD_SHAPES = ['circle', 'square', 'triangle', 'star', 'sun', 'moon'] as const
export const MATH_BOARD_COLORS = ['teal', 'amber', 'blue'] as const
export type MathBoardShape = (typeof MATH_BOARD_SHAPES)[number]
export type MathBoardColor = (typeof MATH_BOARD_COLORS)[number]
export type MathBoardToken = Readonly<{
  id: number
  shape: MathBoardShape
  color: MathBoardColor
  x: number
  y: number
  rotation: number
}>
export type MathBoardAction =
  | Readonly<{ type: 'add'; shape: MathBoardShape; color: MathBoardColor }>
  | Readonly<{ type: 'move'; id: number; x: number; y: number }>
  | Readonly<{ type: 'rotate'; id: number }>
  | Readonly<{ type: 'remove'; id: number }>
  | Readonly<{ type: 'clear' }>

const integer = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n)
/** Rascunho local limitado; nunca contém gabarito nem decide a correção. */
export function readMathBoard(raw: unknown): readonly MathBoardToken[] {
  if (!Array.isArray(raw) || raw.length > MATH_BOARD_LIMIT) return []
  const result: MathBoardToken[] = []
  for (const token of raw) {
    if (
      !token ||
      typeof token !== 'object' ||
      !integer(token.id) ||
      token.id < 1 ||
      token.id > 1_000_000 ||
      !MATH_BOARD_SHAPES.includes(token.shape) ||
      !MATH_BOARD_COLORS.includes(token.color) ||
      !integer(token.x) ||
      token.x < 0 ||
      token.x >= MATH_BOARD_COLUMNS ||
      !integer(token.y) ||
      token.y < 0 ||
      token.y >= MATH_BOARD_ROWS ||
      !integer(token.rotation) ||
      token.rotation < 0 ||
      token.rotation > 7 ||
      result.some((item) => item.id === token.id || (item.x === token.x && item.y === token.y))
    )
      return []
    result.push({
      id: token.id,
      shape: token.shape,
      color: token.color,
      x: token.x,
      y: token.y,
      rotation: token.rotation,
    })
  }
  return result
}

export function changeMathBoard(
  tokens: readonly MathBoardToken[],
  action: MathBoardAction,
): readonly MathBoardToken[] {
  if (action.type === 'clear') return []
  if (action.type === 'add') {
    if (tokens.length >= MATH_BOARD_LIMIT) return tokens
    const free = Array.from({ length: MATH_BOARD_COLUMNS * MATH_BOARD_ROWS }, (_, i) => ({
      x: i % MATH_BOARD_COLUMNS,
      y: Math.floor(i / MATH_BOARD_COLUMNS),
    })).find((p) => !tokens.some((t) => t.x === p.x && t.y === p.y))
    if (!free) return tokens
    return [
      ...tokens,
      {
        id: Array.from({ length: MATH_BOARD_LIMIT + 1 }, (_, i) => i + 1).find(
          (id) => !tokens.some((token) => token.id === id),
        )!,
        shape: action.shape,
        color: action.color,
        ...free,
        rotation: 0,
      },
    ]
  }
  if (action.type === 'remove') return tokens.filter((t) => t.id !== action.id)
  if (action.type === 'rotate')
    return tokens.map((t) => (t.id === action.id ? { ...t, rotation: (t.rotation + 1) % 8 } : t))
  if (!integer(action.x) || !integer(action.y)) return tokens
  const x = Math.max(0, Math.min(MATH_BOARD_COLUMNS - 1, action.x))
  const y = Math.max(0, Math.min(MATH_BOARD_ROWS - 1, action.y))
  if (tokens.some((token) => token.id !== action.id && token.x === x && token.y === y))
    return tokens
  return tokens.map((t) =>
    t.id === action.id
      ? {
          ...t,
          x,
          y,
        }
      : t,
  )
}

export function describeMathBoard(tokens: readonly MathBoardToken[]): string {
  const shapeNames = {
    circle: 'círculo',
    square: 'quadrado',
    triangle: 'triângulo',
    star: 'estrela',
    sun: 'sol',
    moon: 'lua',
  }
  const colorNames = { teal: 'verde-azulado', amber: 'âmbar', blue: 'azul' }
  return tokens
    .map(
      (t) =>
        `${shapeNames[t.shape]} ${colorNames[t.color]} na coluna ${t.x + 1}, linha ${t.y + 1}${t.rotation ? `, girado ${t.rotation * 45} graus` : ''}`,
    )
    .join('; ')
}
