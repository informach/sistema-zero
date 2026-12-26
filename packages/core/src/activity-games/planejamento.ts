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
  onibus: 'Passagem de ônibus',
  moto: 'Entrega',
  capa: 'Capa',
  guardachuva: 'Guarda-chuva',
  carteira: 'Carteira',
  cofrinho: 'Cofrinho',
  moeda: 'Moedinha',
  cesta: 'Cesta',
  acao: 'Ação',
  ingresso: 'Entrada',
  emprestimo: 'Empréstimo',
  bolsa: 'Bolsa de ações',
  loja: 'Lojinha',
  governo: 'Governo',
  conta: 'Conta',
  cartao: 'Cartão',
  dia: 'Dia',
  lia: 'Debinha',
  leo: 'Dedé',
  protegida: 'Debinha com capa',
  chuva: 'Chuva',
  saquinho: 'Saquinho com duas maçãs',
  sim: 'Sim',
  nao: 'Não',
  ninguem: 'Ninguém',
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
      'onibus',
      'moto',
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
      'loja',
      'governo',
      'conta',
      'cartao',
      'dia',
      'lia',
      'leo',
      'protegida',
      'chuva',
      'saquinho',
      'sim',
      'nao',
      'ninguem',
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
    /** Um recado por opção, quando a parte é escolher uma. Na falta dele, vale o `hint`. */
    enganos: z.array(texto).max(5).readonly().optional(),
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
/** Marca da conferência: a parte está certa e falta outra. É avanço, não engano. */
export const PARTE_CERTA = 'parte-certa'
/** O pedaço que a criança já pode conferir: a parte aberta e as anteriores a ela. */
export function parteProntaNoPlano(
  steps: readonly EtapaDoPlano[],
  play: Pick<JogadaDoPlano, 'step' | 'moves'>,
) {
  return steps.slice(0, play.step + 1).every((step, i) => {
    const move = play.moves[i]
    return !!move && prontoNoPlano(step, move)
  })
}
/** O que ainda falta para conferir esta parte, dito para a criança. `null` quando está pronta. */
export function faltaNoPlano(step: EtapaDoPlano, m: Movimento): string | null {
  if (prontoNoPlano(step, m)) return null
  switch (step.mode) {
    case 'cesta':
      if (!m.picks.length) return 'Falta pôr uma fruta e um doce na cesta.'
      return m.picks.some((i) => i < 2)
        ? 'Falta pôr um doce na cesta.'
        : 'Falta pôr uma fruta na cesta.'
    case 'plano':
      if (!m.picks.length) return 'Falta escolher um brinquedo e um lanche.'
      return m.picks.some((i) => i < 2)
        ? 'Falta escolher um lanche.'
        : 'Falta escolher um brinquedo.'
    case 'comparar':
      return m.trials.length
        ? 'Falta testar a outra. Toque nela.'
        : 'Falta testar. Toque em cada uma.'
    case 'dividir':
      return 'Falta moedinha. Encha todos os espaços vazios.'
    case 'transferir':
      return 'Falta levar. Toque no lugar que vai receber.'
    default:
      return 'Falta escolher. Toque em uma figura.'
  }
}
