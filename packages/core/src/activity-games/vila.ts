import { z } from 'zod'
import advanced from './vila-avancado.json'
import games from './vila-cenas.json'
import intermediate from './vila-intermediario.json'

/** Dados imutáveis da edição 3. Somente a cena pública viaja com o player. */
export const VILA_MISSOES = games
export const VILA_INTERMEDIARIO = intermediate
export const VILA_AVANCADO = advanced
export type VilaTier = 'basico' | 'intermediario' | 'avancado'
export const vilaTitle = (title: string, tier: VilaTier = 'basico') =>
  tier === 'avancado'
    ? `${title} · Vila das Moedas · Avançado`
    : tier === 'intermediario'
      ? `${title} · Vila das Moedas · Intermediário`
      : `${title} · Vila das Moedas`
export const vilaConfig = z
  .strictObject({
    mechanic: z.literal('vila'),
    tier: z.enum(['intermediario', 'avancado']).optional(),
    game: z.number().int().min(1).max(games.length),
    round: z.number().int().min(1).max(3),
    card: z.never().optional(),
  })
  .readonly()
export type VilaConfig = z.infer<typeof vilaConfig>
export function vilaScene(c: VilaConfig) {
  const catalogue =
    c.tier === 'avancado' ? advanced : c.tier === 'intermediario' ? intermediate : games
  const scene = catalogue[c.game - 1]?.rounds[c.round - 1]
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
    why: z.number().int().min(0).max(1).optional(),
    proving: z.boolean().optional(),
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
    p.why === q.why &&
    p.links.every((n, i) => n === q.links[i])
  )
}
export function vilaSteps(scene: ReturnType<typeof vilaScene>) {
  const [x = 0, y = 0, z = 0] = scene.p
  switch (scene.mode) {
    case 'bag':
      return y === 3 || y === 0 ? 2 : 1
    case 'notes':
      return x + y
    case 'change':
      return 2
    case 'order':
      return x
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
    case 'ledger':
    case 'discount':
      return scene.p.length - 1
    case 'pack':
      return Math.ceil(x / 2) + x
    default:
      return 2
  }
}
/**
 * Separa o que cabe na mesa do que resolve a pergunta. Dá para salvar uma tentativa incompleta.
 * `decided`: a resposta já pode ser conferida. `ready`: a rodada toda, com a pista que explica.
 */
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
  const middle = config.tier === 'intermediario'
  const advancedTier = config.tier === 'avancado'
  const explain = (middle || advancedTier) && third
  const pair = mode === 'match' || mode === 'stamp'
  const steps = vilaSteps(scene)
  let valid =
    (play.why === undefined || (explain && answer >= 0)) &&
    (play.proving === undefined || (play.proving && explain && answer >= 0)) &&
    answer < opts.length &&
    idea < opts.length &&
    (idea === -1 || (third && !['bag', 'offer', 'file', 'proof', 'read', 'path'].includes(mode)))
  if (pair) {
    // Do intermediário em diante uma frase sobra: `c` guarda a placa posta nela (1 ou 2).
    const sobra = mode === 'match' && config.tier !== undefined ? 2 : 0
    const postas = [left, right, c - 1].filter((placa) => placa >= 0)
    valid =
      valid && a + b === 0 && c <= sobra && answer === -1 && new Set(postas).size === postas.length
    const matched = valid && postas.length === 2
    return { valid, decided: matched, ready: matched }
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
    case 'notes':
      valid = valid && a <= x && b <= y
      ready = a === x && b === y
      break
    case 'change': {
      // Troco com notas: `z` é o valor da nota pequena e `p[3]`, o da grande.
      const troco = a * z + b * (p[3] ?? 0)
      valid = valid && troco <= x
      ready = troco === x - y
      break
    }
    case 'order':
      valid = valid && b === 0 && a <= x
      ready = a === x
      break
    case 'split':
      valid =
        valid && a + b <= x && a <= (third ? (middle || advancedTier ? 5 : 4) : y + 1) && b <= z + 1
      ready = third ? a + b === steps && a >= 3 && b >= 3 : a === y && b === z
      break
    case 'pack':
      valid = valid && a <= Math.ceil(x / 2) && b <= x
      ready = a + b === steps
      break
    case 'ledger':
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
      valid =
        valid &&
        a <= 1 &&
        b <= 1 &&
        (!(advancedTier ? ['budget'] : middle ? ['trade', 'offer'] : ['cash', 'income']).includes(
          mode,
        ) ||
          b <= a)
      ready = a + b === 2
  }
  valid = valid && (answer === -1 || ready)
  const decided = valid && ready && answer !== -1
  return { valid, decided, ready: decided && (!explain || play.why !== undefined) }
}
