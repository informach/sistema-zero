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

const NOMES: Readonly<Record<string, string>> = {
  apple: 'a maçã',
  juice: 'o suco',
  cake: 'o bolo',
  bread: 'o pão',
  bus: 'a volta',
  pig: 'o cofrinho',
}
const nome = (icon: string) => NOMES[icon] ?? 'essa parte'
/** “o suco” → “no suco”. */
const no = (icon: string) => nome(icon).replace(/^a /, 'na ').replace(/^o /, 'no ')
const fichas = (n: number) => (n === 1 ? 'uma ficha' : n === 2 ? 'duas fichas' : `${n} fichas`)

/** O “Conferir” fica ligado e diz o que falta na mesa, com o nome da coisa. */
export function faltaNaDecisao(s: CenaDecisao, counts: ContagemDecisao): string | null {
  if (prontaDecisao(s, counts)) return null
  const [a, b, c] = counts
  switch (s.mode) {
    case 'bag': {
      const fora = s.products.filter((_, i) => !counts[i])
      if (s.reserve === null)
        return `Falta colocar ${fora.map(({ icon }) => nome(icon)).join(' e ')} na cesta.`
      const n = a + b + c
      if (n === 0) return 'Falta colocar duas coisas na cesta.'
      if (n === 1) return 'Falta colocar mais uma coisa na cesta.'
      if (n === 3) return 'Tem três coisas na cesta. Tire uma.'
      const sobra = s.balance - custoCesta(s.products, counts)
      return sobra < s.reserve
        ? `Não ficou ${fichas(s.reserve)} para a volta. Troque uma coisa da cesta.`
        : `Sobrou mais do que ${fichas(s.reserve)}. Troque uma coisa da cesta.`
    }
    case 'pay': {
      const falta = s.products.find((_, i) => !counts[i])
      return falta ? `Falta passar o cartão ${no(falta.icon)}.` : null
    }
    case 'split': {
      const i = a === s.goals[0] ? 1 : 0
      const falta = s.goals[i] - (i ? b : a)
      if (falta < 0) return 'Passou da marca. Tire uma ficha.'
      return `Falta separar ${fichas(falta)} para ${nome(s.icons[i])}.`
    }
    case 'goal':
      return `Falta guardar ${fichas(s.target - s.initial - a * s.step)} no cofrinho.`
    case 'need':
      return a || b ? `Falta abrir a pista ${a ? 2 : 1}.` : 'Falta abrir as duas pistas.'
    case 'deal':
      return `Falta juntar a entrega na barraca ${a ? 'B' : 'A'}.`
    case 'pack':
      return `Falta completar o pedido na barraca ${
        a < limitePacotes(s.order, s.offers[0].quantity) ? 'A' : 'B'
      }.`
    case 'hold':
      if (a) return 'Falta abrir a caixa.'
      return s.deposit ? 'Falta guardar as duas fichas na caixa.' : 'Falta tocar no relógio.'
    case 'time':
      if (a && b) return `Falta separar ${fichas(2 - c)} para a volta. Toque no ônibus.`
      return `Falta tocar na caixa ${a ? 'B' : 'A'}.`
    case 'loan':
      return `Falta tocar no papel ${a ? 'B' : 'A'}.`
    case 'route':
      return `Falta levar a ficha para o ${s.recipient === 'bank' ? 'governo' : 'banco'}.`
    case 'path':
      return `Falta descobrir ${a ? 'o segundo caminho' : 'o primeiro caminho'}.`
    case 'trade':
      return a ? 'Falta ver o novo preço da ação.' : 'Falta fazer a troca na bolsa.'
    case 'pair':
      return a ? 'Falta ver os caminhos da ação.' : 'Falta ver o combinado do empréstimo.'
  }
}

/**
 * O número da mesa que já responde à pergunta da rodada. Ele fica em “?” até a criança acertar; as
 * fichas continuam à vista, para contar.
 */
export type SegredoDaDecisao = 'resto' | 'soma' | 'falta' | 'total' | 'chegada'
const SEGREDOS: Readonly<Record<string, SegredoDaDecisao>> = {
  '1.1': 'falta',
  '1.2': 'resto',
  '1.3': 'soma',
  '2.1': 'resto',
  '2.2': 'resto',
  '2.3': 'resto',
  '3.2': 'resto',
  '3.3': 'falta',
  '5.2': 'total',
  '5.3': 'total',
  '8.1': 'resto',
  '9.1': 'resto',
  '9.2': 'resto',
  '9.3': 'resto',
  '14.3': 'chegada',
  '17.1': 'soma',
  '17.2': 'resto',
  '17.3': 'resto',
}
export function segredoDaDecisao(game: number, round: number): SegredoDaDecisao | null {
  return SEGREDOS[`${game}.${round}`] ?? null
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
