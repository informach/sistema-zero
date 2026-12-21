import { z } from 'zod'
/** Os desenhos vêm do player. O manifesto só escolhe peças, preços e falas. */
export const NOMES_DO_PLANO = {
  maca: 'Maçã',
  banana: 'Banana',
  bolo: 'Bolo',
  sorvete: 'Sorvete',
  pao: 'Pão',
  suco: 'Suco',
  pipa: 'Pipa',
  bola: 'Bola',
  carrinho: 'Transporte',
  capa: 'Capa',
  guardachuva: 'Guarda-chuva',
  carteira: 'Carteira',
  cofrinho: 'Cofrinho',
  moeda: 'Moeda',
  cesta: 'Cesta',
  acao: 'Ação',
  ingresso: 'Entrada',
  emprestimo: 'Empréstimo',
  bolsa: 'Bolsa',
  governo: 'Governo',
  conta: 'Conta',
  cartao: 'Cartão',
  dia: 'Dia',
  lia: 'Lia',
  leo: 'Léo',
  protegida: 'Lia com capa',
  bau: 'Caixa',
  relogio: 'Relógio',
} as const
const numero = z.number().int().min(0).max(6)
const texto = z.string().trim().min(1).max(200)
export const pecaDoPlano = z
  .strictObject({
    icon: z.enum([
      'maca',
      'banana',
      'bolo',
      'sorvete',
      'pao',
      'suco',
      'pipa',
      'bola',
      'carrinho',
      'capa',
      'guardachuva',
      'carteira',
      'cofrinho',
      'moeda',
      'cesta',
      'acao',
      'ingresso',
      'emprestimo',
      'bolsa',
      'governo',
      'conta',
      'cartao',
      'dia',
      'lia',
      'leo',
      'protegida',
      'bau',
      'relogio',
    ]),
    value: numero.optional(),
  })
  .readonly()
const item = z
  .strictObject({
    pieces: z.array(pecaDoPlano).min(1).max(3).readonly(),
    label: texto,
    effect: texto,
    speech: texto,
  })
  .readonly()
export const etapaDoPlano = z
  .strictObject({
    mode: z.enum(['cesta', 'dividir', 'escolha', 'comparar', 'prever', 'transferir', 'plano']),
    ask: texto,
    scene: z.array(pecaDoPlano).max(4).readonly(),
    coins: numero.optional(),
    options: z.array(item).min(1).max(5).readonly(),
  })
  .readonly()
export type EtapaDoPlano = z.infer<typeof etapaDoPlano>
const indices = z
  .array(numero)
  .max(5)
  .refine((xs) => new Set(xs).size === xs.length)
  .readonly()
export const jogadaDoPlano = z
  .strictObject({
    mechanic: z.literal('planejamento'),
    step: z.number().int().min(0).max(3),
    moves: z
      .array(
        z
          .strictObject({
            picks: indices,
            trials: indices,
            amounts: z.array(numero).max(3).readonly(),
          })
          .readonly(),
      )
      .min(1)
      .max(4)
      .readonly(),
  })
  .readonly()
export type JogadaDoPlano = z.infer<typeof jogadaDoPlano>
export type Movimento = JogadaDoPlano['moves'][number]
export const movimentoVazio = (): Movimento => ({ picks: [], trials: [], amounts: [] })
export const regraDoPlano = z
  .strictObject({
    accepted: z.array(z.array(numero).min(1).max(4).readonly()).min(1).max(8).readonly(),
    hint: texto,
  })
  .readonly()

export function gastoDoPlano(step: EtapaDoPlano, picks: readonly number[]) {
  return picks.reduce((sum, i) => sum + (step.options[i]?.pieces[0]?.value ?? 0), 0)
}
export function movimentoInvalido(step: EtapaDoPlano, m: Movimento) {
  if ([...m.picks, ...m.trials].some((i) => !step.options[i])) return true
  if (step.mode === 'dividir') {
    return (
      m.picks.length > 0 ||
      m.trials.length > 0 ||
      m.amounts.length > step.options.length ||
      m.amounts.some((n, i) => n > (step.options[i]?.pieces[0]?.value ?? 0)) ||
      m.amounts.reduce((a, b) => a + b, 0) > (step.coins ?? 0)
    )
  }
  if (m.amounts.length || (step.mode !== 'comparar' && m.trials.length)) return true
  if (step.mode === 'comparar' && m.picks.some((i) => !m.trials.includes(i))) return true
  if (step.mode === 'cesta' || step.mode === 'plano') {
    const groups = m.picks.map((i) => Number(i >= 2))
    return new Set(groups).size !== groups.length || gastoDoPlano(step, m.picks) > (step.coins ?? 0)
  }
  return m.picks.length > 1
}
export function respostaDoPlano(step: EtapaDoPlano, m: Movimento) {
  return step.mode === 'dividir' ? m.amounts : [...m.picks].sort((a, b) => a - b)
}
export function prontoNoPlano(step: EtapaDoPlano, m: Movimento) {
  switch (step.mode) {
    case 'comparar':
      return m.trials.length >= 2 && m.picks.length === 1
    case 'cesta':
    case 'plano':
      return m.picks.length === 2
    case 'dividir':
      return step.options.every((item, i) => m.amounts[i] === item.pieces[0]?.value)
    default:
      return m.picks.length === 1
  }
}
