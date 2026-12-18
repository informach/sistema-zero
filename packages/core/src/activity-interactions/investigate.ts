import { z } from 'zod'

/**
 * O "Investigue" da correção do Visionário: um valor da questão para mexer e ver a resposta mudar
 * (o guia pede relacionar parâmetros a mudanças observáveis e comparar o modelo com dados). É um
 * registro FECHADO de tipos: o conteúdo escolhe o tipo e os números; a conta mora aqui. Nunca se
 * executa fórmula vinda do conteúdo. Puro e sem I/O: o player e o gerador das provas usam o mesmo.
 */
export const ACTIVITY_INVESTIGATE_KINDS = [
  'linear-vs-factor',
  'fence-area',
  'compound-doubling',
  'sine-period',
  'model-vs-data',
] as const
export type ActivityInvestigateKind = (typeof ACTIVITY_INVESTIGATE_KINDS)[number]

const inteiro = z.number().int().min(-1_000_000).max(1_000_000)
const positivo = z.number().finite().positive().max(1e9)
const rotulo = z.string().trim().min(1).max(40)
const comum = {
  /** O nome do valor que a pessoa mexe ("meses", "largura (m)"). */
  label: rotulo,
  min: inteiro,
  max: inteiro,
  /** Onde o controle começa: o valor da questão. */
  value: inteiro,
}

export const ActivityInvestigateSchema = z
  .discriminatedUnion('kind', [
    /** Acréscimo fixo contra fator fixo (planos A e B); o valor é o número de meses. */
    z
      .strictObject({
        ...comum,
        kind: z.literal('linear-vs-factor'),
        params: z
          .strictObject({
            start: positivo,
            add: positivo,
            ratePercent: positivo.max(1_000),
            names: z.tuple([rotulo, rotulo]),
          })
          .readonly(),
      })
      .readonly(),
    /** Cerca em três lados: largura × (cerca − 2·largura); o valor é a largura em metros. */
    z
      .strictObject({
        ...comum,
        kind: z.literal('fence-area'),
        params: z.strictObject({ fence: positivo.max(10_000) }).readonly(),
      })
      .readonly(),
    /** Quando uma dívida passa do dobro a juros compostos; o valor é a taxa ao mês, em %. */
    z
      .strictObject({
        ...comum,
        kind: z.literal('compound-doubling'),
        params: z.strictObject({}).readonly(),
      })
      .readonly(),
    /** Altura = centro + raio · sen(πt/v): uma volta leva 2v; o valor é o v. */
    z
      .strictObject({
        ...comum,
        kind: z.literal('sine-period'),
        params: z.strictObject({ center: positivo.max(1_000) }).readonly(),
      })
      .readonly(),
    /** A previsão que multiplica a cada dia, os dados e um modelo com teto; o valor é o dia. */
    z
      .strictObject({
        ...comum,
        kind: z.literal('model-vs-data'),
        params: z
          .strictObject({
            start: positivo,
            factor: z.number().finite().gt(1).max(10),
            cap: positivo,
            data: z.array(z.number().finite().nonnegative().max(1e12)).min(1).max(60).readonly(),
          })
          .readonly(),
      })
      .readonly(),
  ])
  .superRefine((spec, ctx) => {
    if (spec.min > spec.max || spec.value < spec.min || spec.value > spec.max)
      ctx.addIssue({
        code: 'custom',
        path: ['value'],
        message: 'O valor fica entre o mínimo e o máximo.',
      })
    if (spec.max - spec.min > 200)
      ctx.addIssue({ code: 'custom', path: ['max'], message: 'Até 200 passos no controle.' })
    const minimo = {
      'linear-vs-factor': 0,
      'fence-area': 1,
      'compound-doubling': 1,
      'sine-period': 1,
      'model-vs-data': 0,
    }[spec.kind]
    if (spec.min < minimo)
      ctx.addIssue({ code: 'custom', path: ['min'], message: `O mínimo deste tipo é ${minimo}.` })
    if (spec.kind === 'fence-area' && spec.max * 2 >= spec.params.fence)
      ctx.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'A largura não pode usar a cerca toda.',
      })
  })
  .readonly()
export type ActivityInvestigate = z.infer<typeof ActivityInvestigateSchema>

/** Uma barra da conta: `share` de 0 a 1 da largura; `beyond` quando o valor passa da escala. */
export type ActivityInvestigateBar = Readonly<{
  label: string
  value: string
  share: number
  beyond: boolean
  /** A cor da série (o player escolhe a paleta): a primeira, a segunda ou a terceira. */
  series: 0 | 1 | 2
}>
export type ActivityInvestigateView = Readonly<{
  value: number
  lines: readonly string[]
  bars: readonly ActivityInvestigateBar[]
}>

/** Inteiro com espaço nos milhares, como nas provas ("102 400"). */
export function formatInvestigateNumber(value: number): string {
  const inteiro = Math.round(value)
  const sinal = inteiro < 0 ? '−' : ''
  return sinal + String(Math.abs(inteiro)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

const decimal = (value: number) =>
  (Math.round(value * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const parte = (value: number, max: number) => (max > 0 ? Math.max(0, Math.min(1, value / max)) : 0)

/** A conta do Investigue para um valor do controle (preso entre o mínimo e o máximo). */
export function investigateActivity(
  spec: ActivityInvestigate,
  raw: number,
): ActivityInvestigateView {
  const v = Math.max(
    spec.min,
    Math.min(spec.max, Math.round(Number.isFinite(raw) ? raw : spec.value)),
  )
  switch (spec.kind) {
    case 'linear-vs-factor': {
      const { start, add, ratePercent, names } = spec.params
      const a = start + add * v
      const b = Math.round(start * (1 + ratePercent / 100) ** v)
      const max = Math.max(a, b)
      return {
        value: v,
        lines: [
          `Com ${v} ${v === 1 ? 'mês' : 'meses'}: ${names[0]} ${formatInvestigateNumber(a)}, ${names[1]} ${formatInvestigateNumber(b)}.`,
          a >= b
            ? 'Por enquanto, o acréscimo fixo ganha.'
            : `O fator passou o acréscimo: daqui em diante, ${names[1]} se afasta.`,
        ],
        bars: [
          {
            label: names[0],
            value: formatInvestigateNumber(a),
            share: parte(a, max),
            beyond: false,
            series: 0,
          },
          {
            label: names[1],
            value: formatInvestigateNumber(b),
            share: parte(b, max),
            beyond: false,
            series: 1,
          },
        ],
      }
    }
    case 'fence-area': {
      const { fence } = spec.params
      const comprimento = fence - 2 * v
      const area = v * comprimento
      const melhor = fence / 4
      return {
        value: v,
        lines: [
          `Largura ${v} m e comprimento ${formatInvestigateNumber(comprimento)} m: área ${formatInvestigateNumber(area)} m².`,
          v === melhor
            ? 'Este é o máximo.'
            : v < melhor
              ? 'Aumente a largura: a área ainda cresce.'
              : 'Passou do ponto: a área diminui.',
        ],
        bars: [
          {
            label: 'área',
            value: `${formatInvestigateNumber(area)} m²`,
            share: parte(area, (fence * fence) / 8),
            beyond: false,
            series: 0,
          },
        ],
      }
    }
    case 'compound-doubling': {
      let meses = 0
      let divida = 1
      while (divida <= 2 && meses < 1_000) {
        divida *= 1 + v / 100
        meses++
      }
      return {
        value: v,
        lines: [
          `A ${v}% ao mês, a dívida passa do dobro no mês ${meses}.`,
          `A regra dos 70 dá cerca de ${decimal(70 / v)} ${decimal(70 / v) === '1' ? 'mês' : 'meses'}.`,
        ],
        bars: [
          {
            label: 'meses',
            value: String(meses),
            share: parte(meses, 72),
            beyond: meses > 72,
            series: 0,
          },
        ],
      }
    }
    case 'sine-period': {
      const { center } = spec.params
      return {
        value: v,
        lines: [
          `Com sen(πt/${v}), uma volta leva ${2 * v} minutos.`,
          `Meia volta, da altura ${formatInvestigateNumber(center)} de volta à ${formatInvestigateNumber(center)} descendo: ${v} minutos.`,
        ],
        bars: [
          {
            label: 'volta',
            value: `${2 * v} min`,
            share: parte(2 * v, 2 * spec.max),
            beyond: false,
            series: 0,
          },
        ],
      }
    }
    case 'model-vs-data': {
      const { start, factor, cap, data } = spec.params
      const previsto = start * factor ** v
      const dado = v < data.length ? (data[v] ?? null) : null
      const comTeto = cap / (1 + (cap / start - 1) * factor ** -v)
      // O dia em que a previsão deixa de acompanhar os dados (passa de 10% acima).
      const separa = data.findIndex((valor, dia) => start * factor ** dia > valor * 1.1)
      const ultimoDado = data.length - 1
      const escala = cap
      return {
        value: v,
        lines: [
          dado === null
            ? `O vídeo tem ${ultimoDado} dias de dados. Daqui em diante, a previsão só cresce; o teto diz que ele para perto de ${formatInvestigateNumber(cap)}.`
            : separa === -1 || v < separa
              ? `Até o dia ${separa === -1 ? ultimoDado : separa - 1}, a previsão e os dados andam juntos: o modelo serve.`
              : `Depois do dia ${separa - 1}, os dados desaceleram e se afastam da previsão. O modelo com teto acompanha os dados.`,
        ],
        bars: [
          {
            label: 'pela previsão',
            value: formatInvestigateNumber(previsto),
            share: parte(previsto, escala),
            beyond: previsto > escala,
            series: 0,
          },
          {
            label: 'os dados',
            value: dado === null ? 'ainda sem dados' : formatInvestigateNumber(dado),
            share: dado === null ? 0 : parte(dado, escala),
            beyond: false,
            series: 1,
          },
          {
            label: 'com teto',
            value: formatInvestigateNumber(comTeto),
            share: parte(comTeto, escala),
            beyond: false,
            series: 2,
          },
        ],
      }
    }
  }
}
