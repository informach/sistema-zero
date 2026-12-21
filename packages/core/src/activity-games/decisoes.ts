import { z } from 'zod'
import type { CenaDecisao } from './cenas-decisoes'

const option = z.number().int().min(0).max(4).nullable()
export const jogadaDecisao = z
  .strictObject({
    mechanic: z.literal('decisoes'),
    moves: z.array(z.number().int().min(0).max(2)).max(32).readonly(),
    answer: option,
    prediction: option,
  })
  .readonly()

export type ContagemDecisao = readonly [number, number, number]
export function custoCesta(products: readonly { price: number }[], counts: ContagemDecisao) {
  return products.reduce((sum, item, i) => sum + item.price * (counts[i] ?? 0), 0)
}
export function limitePacotes(order: number, quantity: number) {
  return Math.ceil(order / quantity)
}

/** Reconstrói a mesa tanto no player como na conferência. Só aceitamos ações possíveis. */
export function mesaDecisao(
  scene: CenaDecisao,
  moves: readonly number[],
): { counts: ContagemDecisao; error?: string } {
  const counts: [number, number, number] = [0, 0, 0]
  const invalid = (error = 'Experimente no desenho.') => ({ counts, error })
  for (const i of moves) {
    const n = counts[i]
    if (n === undefined) return invalid()
    const [a, b] = counts
    if (i === 2 && scene.mode === 'time' && scene.trip) {
      if (!a || !b) return invalid('Teste as duas caixas primeiro.')
      if (n >= 2) return invalid('As duas fichas já estão separadas.')
      counts[2]++
      continue
    }
    if (i === 2 && scene.mode !== 'bag') return invalid()
    switch (scene.mode) {
      case 'bag':
        if (!scene.products[i]) return invalid()
        counts[i] = 1 - n
        continue
      case 'split': {
        const goal = scene.goals[i]
        if (!goal) return invalid()
        if (n > goal) return invalid('Você passou da marca. Tire uma ficha e veja o que muda.')
        if (a + b >= scene.balance)
          return invalid('Não há mais fichas livres. Devolva uma para mudar.')
        break
      }
      case 'pack':
      case 'deal': {
        const offer = scene.offers[i]
        if (!offer || n >= limitePacotes(scene.order, offer.quantity))
          return invalid('O pedido já está completo aqui. Veja a outra barraca.')
        break
      }
      case 'goal':
        if (i !== 0 || scene.initial + a * scene.step >= scene.target)
          return invalid('Você já chegou à meta.')
        break
      default:
        if (scene.mode === 'route' && scene.recipient !== ['bank', 'branch'][i])
          return invalid('Siga a seta do pedido. Tente o outro destino.')
        if (scene.mode === 'pay' && !scene.products[i]) return invalid()
        if (i === 1 && !a) {
          if (scene.mode === 'trade') return invalid('Primeiro, faça a troca na bolsa.')
          if (scene.mode === 'pay') return invalid('Pague primeiro o suco.')
          if (scene.mode === 'hold')
            return invalid(
              scene.deposit
                ? 'Guarde as duas fichas antes de abrir.'
                : 'Primeiro, toque no relógio.',
            )
        }
        if (n) return invalid('Para desfazer, toque na seta curva.')
    }
    counts[i] = n + 1
  }
  return { counts }
}

export function prontaDecisao(s: CenaDecisao, counts: ContagemDecisao): boolean {
  const [a, b, c] = counts
  switch (s.mode) {
    case 'bag':
      return s.reserve === null
        ? a + b === s.products.length
        : a + b + c === 2 && s.balance - custoCesta(s.products, counts) === s.reserve
    case 'pay':
      return a + b === s.products.length
    case 'split':
      return a === s.goals[0] && b === s.goals[1]
    case 'goal':
      return s.initial + a * s.step === s.target
    case 'pack':
    case 'deal':
      return s.offers.every((o, i) => counts[i] === limitePacotes(s.order, o.quantity))
    case 'route':
      return a + b === 1
    case 'time':
      if (s.trip) return !!(a && b && c === 2)
      return !!(a && b)
    default:
      return !!(a && b)
  }
}
export function decisaoValida(
  scene: CenaDecisao,
  play: z.infer<typeof jogadaDecisao>,
  round: number,
) {
  const { counts, error } = mesaDecisao(scene, play.moves)
  if (error || (play.prediction !== null && (round !== 3 || !scene.options[play.prediction])))
    return false
  return play.answer === null || (!!scene.options[play.answer] && prontaDecisao(scene, counts))
}
