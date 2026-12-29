/** Enquadramentos em espaço de cena. Nenhuma coordenada altera o rig original. */
import { z } from 'zod'
import { clipId } from './catalogo'

export const composicao = z.strictObject({
  ids: z.array(clipId).min(1),
  dx: z.number().default(0),
  dy: z.number().default(0),
  escala: z.number().min(0.1).max(4).default(1),
  ocultar: z.boolean().default(false),
  // Com ocultar: some e volta num corte, mesmo quando a câmera entra ou sai devagar.
  firme: z.literal(true).optional(),
})
export const tipos = [
  'medio-da-professora',
  'medio',
  'proximo',
  'detalhe',
  'comparacao',
  'conjunto',
  'superior',
] as const
export type Shot = {
  de: number
  ate: number
  entrada: number
  saida: number
  zoom: number
  x: number
  y: number
  alvo: string
  plano: (typeof tipos)[number]
  compor: z.output<typeof composicao>[]
}

type Key = [number, number]

/**
 * Os pontos de uma peça que aparece e some inteira, num quadro só. Conta em quadros inteiros:
 * `fim - 1/fps` podia arredondar para o MESMO quadro do fim, e a peça se apagava devagar desde a
 * entrada (no Oi, Gato!, a meia sumia assim que chegava ao pé).
 */
export function trocaSeca(start: number, end: number, duration: number, fps: number): Key[][] {
  const entra = Math.round(fps * start)
  const sai = Math.round(fps * end)
  return [
    ...(start > 0
      ? [
          [
            [0, 0],
            [(entra - 1) / fps, 0],
            [entra / fps, 100],
          ] as Key[],
        ]
      : []),
    ...(end < duration
      ? [
          [
            [(sai - 1) / fps, 100],
            [sai / fps, 0],
          ] as Key[],
        ]
      : []),
  ]
}
export function cameraKeys(shots: Shot[], fps: number, frames: number, layer?: string) {
  const keys = new Map<number, number[]>()
  const base = [0, 0, 1, 1, 100]
  let free = 0
  let previous = base
  for (const shot of shots) {
    const first = Math.round(shot.de * fps)
    const last = Math.round(shot.ate * fps)
    const start = Math.round((shot.de - shot.entrada) * fps)
    const end = Math.round((shot.ate + shot.saida) * fps)
    if (start < free || first >= last || end > frames)
      throw Error('Transições sobrepostas ou fora do clipe em ' + shot.alvo)
    const block = shot.compor.find((c) => layer && c.ids.includes(layer))
    const values = !layer
      ? [(960 - shot.x) * shot.zoom, (540 - shot.y) * shot.zoom, shot.zoom, shot.zoom, 100]
      : block
        ? [block.dx, block.dy, block.escala, block.escala, block.ocultar ? 0 : 100]
        : base
    // Um corte troca o quadro inteiro sem interpolação e sem um flash do geral.
    // Quem está `firme` some e volta num corte: não aparece aos poucos enquanto a câmera anda.
    const firme = block?.firme
    if (firme && start && !keys.has(start - 1)) keys.set(start - 1, base)
    // Em dois planos contíguos, um movimento começa no enquadramento que acabou de ser visto.
    // Só há volta ao conjunto se o plano anterior pediu saída ou deixou um intervalo.
    const origin = start === free ? previous : base
    if (start < first) keys.set(start, firme ? values : origin)
    else if (first && !keys.has(first - 1)) keys.set(first - 1, base)
    keys.set(first, values)
    keys.set(last === end ? last - 1 : last, values)
    if (firme && end > last) {
      keys.set(end - 1, values)
      if (end < frames) keys.set(end, base)
    } else if (end < frames || end > last) keys.set(end, base)
    previous = last === end ? values : base
    free = end
  }
  const result = new Map<string, Key[]>()
  for (const [i, prop] of ['x', 'y', 'sx', 'sy', 'opacity'].entries()) {
    if (![...keys.values()].some((v) => v[i] !== base[i])) continue
    result.set(
      prop,
      [...keys].map(([f, v]) => [f / fps, v[i]!]),
    )
  }
  return result
}
