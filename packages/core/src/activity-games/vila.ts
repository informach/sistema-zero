import { z } from 'zod'
import games from './vila-cenas.json'

/** Dados imutáveis da edição 3. Somente a cena pública viaja com o player. */
export const VILA_MISSOES = games
export const vilaTitle = (title: string) => `${title} · Vila das Moedas`
export const vilaConfig = z
  .strictObject({
    mechanic: z.literal('vila'),
    game: z.number().int().min(1).max(games.length),
    round: z.number().int().min(1).max(3),
    card: z.never().optional(),
  })
  .readonly()
export type VilaConfig = z.infer<typeof vilaConfig>
export function vilaScene(c: VilaConfig) {
  const scene = games[c.game - 1]?.rounds[c.round - 1]
  if (!scene) throw new Error('Missão desconhecida.')
  return scene
}
const n = z.number().int().min(0).max(16)
const slot = z.number().int().min(-1).max(1)
const option = z.number().int().min(-1).max(4)
export const vilaPlay = z
  .strictObject({
    mechanic: z.literal('vila'),
    a: n,
    b: n,
    c: n,
    links: z.tuple([slot, slot]).readonly(),
    answer: option,
    idea: option,
  })
  .readonly()
export type VilaPlay = z.infer<typeof vilaPlay>
export const emptyVilaPlay = (): VilaPlay => ({
  mechanic: 'vila',
  a: 0,
  b: 0,
  c: 0,
  links: [-1, -1],
  answer: -1,
  idea: -1,
})
export const vilaSolution = z
  .strictObject({
    mechanic: z.literal('vila'),
    accepted: z.array(vilaPlay).min(1).max(4).readonly(),
    explanation: z.string().trim().min(1).max(800),
    hint: z.string().trim().min(1).max(800),
    card: z.never().optional(),
  })
  .readonly()
export function vilaMatch(p: VilaPlay, q: VilaPlay) {
  return (
    p.a === q.a &&
    p.b === q.b &&
    p.c === q.c &&
    p.answer === q.answer &&
    p.links.every((n, i) => n === q.links[i])
  )
}
export function vilaSteps(scene: ReturnType<typeof vilaScene>) {
  const [x = 0, y = 0, z = 0] = scene.p
  switch (scene.mode) {
    case 'bag':
      return y === 3 ? 2 : 1
    case 'change':
      return x - y
    case 'split':
      return y + z
    case 'half':
      return x / 2
    case 'pix':
      return z
    case 'goal':
      return (y - x) / z
    case 'parts':
    case 'grow':
      return y
    case 'discount':
      return scene.p.length - 1
    case 'pack':
      return Math.ceil(x / 2) + x
    default:
      return 2
  }
}
/** Separa o que cabe na mesa do que resolve a pergunta. Dá para salvar uma tentativa incompleta. */
export function vilaBoard(config: VilaConfig, play: VilaPlay) {
  const scene = vilaScene(config)
  const {
    a,
    b,
    c,
    links: [left, right],
    idea,
    answer,
  } = play
  const { mode, p, opts } = scene
  const [x = 0, y = 0, z = 0] = p
  const third = config.round === 3
  const pair = mode === 'match' || mode === 'stamp'
  const steps = vilaSteps(scene)
  let valid =
    answer < opts.length &&
    idea < opts.length &&
    (idea === -1 || (third && !['bag', 'offer', 'file', 'read', 'path'].includes(mode)))
  if (pair) {
    valid = valid && a + b + c === 0 && answer === -1 && (left < 0 || left !== right)
    return { valid, ready: valid && left >= 0 && right >= 0 }
  }
  valid = valid && left === -1 && right === -1 && (c === 0 || mode === 'bag')
  let ready = false
  switch (mode) {
    case 'bag':
      valid = valid && a <= 1 && b <= 1 && c <= 1 && (third || c === 0)
      ready = third
        ? a + b + c === 2 && a * z + b * (p[3] ?? 0) + c * (p[4] ?? 0) <= x - 2
        : a + 2 * b === y
      break
    case 'change':
      valid = valid && a <= 3 && a + 2 * b <= 4
      ready = a + 2 * b === steps
      break
    case 'split':
      valid = valid && a + b <= x && a <= (third ? 4 : y + 1) && b <= z + 1
      ready = third ? a + b === steps && a >= 3 && b >= 3 : a === y && b === z
      break
    case 'pack':
      valid = valid && a <= Math.ceil(x / 2) && b <= x
      ready = a + b === steps
      break
    case 'half':
    case 'pix':
    case 'parts':
    case 'goal':
    case 'discount':
    case 'grow':
      valid = valid && b === 0 && a <= (mode === 'half' ? x : steps)
      ready = a === steps
      break
    default:
      valid = valid && a <= 1 && b <= 1 && (!['cash', 'income'].includes(mode) || b <= a)
      ready = a + b === 2
  }
  valid = valid && (answer === -1 || ready)
  return { valid, ready: valid && ready && answer !== -1 }
}
