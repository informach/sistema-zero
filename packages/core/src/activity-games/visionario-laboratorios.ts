// Os laboratórios do Visionário (Educação financeira, 15 a 17 anos) usam as calculadoras do Arquiteto
// com o dinheiro numa escala própria por jogo (revisão de 22/12/2026). Os controles guardam os mesmos
// valores (o gabarito e a avaliação não mudam); o que muda é o valor em reais que a tela, a fala e o
// retorno mostram: cada R$ vale `escala` vezes o do Arquiteto. Percentuais, prazos e quantidades não
// mudam. Quem lê: o player (member-shell, `escala-do-dinheiro.js`), o retorno (`arquiteto-retorno.ts`)
// e o registro `docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_laboratorios_20261222.ts`.
// Jogo fora da tabela = escala 1. Os de `SEM_ESCALA` ficam fora de propósito, com o motivo.

export type NivelDoVisionario = 'basico' | 'intermediario' | 'avancado'

export const ESCALA_DOS_LABORATORIOS: Record<
  NivelDoVisionario,
  Readonly<Record<number, number>>
> = {
  basico: {
    1: 2,
    4: 5,
    5: 2,
    6: 5,
    7: 10,
    8: 2,
    9: 10,
    10: 10,
    11: 5,
    12: 10,
    14: 5,
    18: 2,
    23: 5,
    25: 10,
    26: 10,
    40: 10,
    43: 2,
    44: 2,
    45: 10,
    47: 5,
  },
  intermediario: {
    1: 5,
    4: 2,
    5: 10,
    6: 10,
    8: 10,
    9: 10,
    10: 10,
    11: 5,
    12: 10,
    23: 5,
    25: 10,
    26: 10,
    28: 10,
    40: 5,
    43: 2,
    44: 2,
    47: 5,
    48: 2,
  },
  avancado: {
    1: 10,
    3: 5,
    4: 2,
    5: 5,
    6: 10,
    8: 10,
    9: 10,
    10: 10,
    11: 5,
    14: 5,
    18: 2,
    23: 5,
    25: 10,
    26: 10,
    30: 2,
    31: 10,
    43: 2,
    44: 2,
    46: 2,
    47: 5,
    48: 2,
  },
}

/** Os laboratórios que mantêm os números do Arquiteto, e por quê (só a situação do enunciado muda). */
export const SEM_ESCALA: Record<NivelDoVisionario, Readonly<Record<number, string>>> = {
  basico: {
    42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
    46: 'O laboratório só conta meses de carência e de crédito.',
  },
  intermediario: {
    7: 'O laboratório só conta peças e percentuais.',
    18: 'O laboratório só usa percentuais do CDI.',
    41: 'A regra da poupança usa a meta Selic e o corte de 8,5% ao ano.',
    42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
    45: 'O laboratório só usa taxas mensais e meses.',
    46: 'O laboratório só conta meses de liberação e de vencimento.',
  },
  avancado: {
    7: 'O laboratório só conta peças e percentuais.',
    12: 'O laboratório só usa percentuais de ganho e de inflação.',
    22: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
    37: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
    41: 'O laboratório compara taxas mensal e anual da poupança.',
    42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
    45: 'O laboratório só usa pesos e variações percentuais da cesta.',
  },
}

/** O nível do Visionário pelo `tier` da configuração do jogo (o básico não tem `tier`). */
export function nivelDoVisionario(tier: string | undefined | null): NivelDoVisionario {
  if (tier === 'intermediario' || tier === 'visionario-intermediario') return 'intermediario'
  if (tier === 'avancado' || tier === 'visionario-avancado') return 'avancado'
  return 'basico'
}

export function escalaDoLaboratorio(nivel: NivelDoVisionario, jogo: number): number {
  return ESCALA_DOS_LABORATORIOS[nivel][jogo] ?? 1
}

const reais = (x: number) =>
  (Math.abs(x) < 0.005 ? 0 : x)
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/,00$/, '')
    .replace(/\u00a0/g, ' ')

const VALOR_EM_REAIS = /R\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g

/** Multiplica por `k` cada valor escrito como "R$ 1.234,50" no texto (o "mil" depois fica). */
export function reaisNaEscala(texto: string, k: number): string {
  if (k === 1) return texto
  return texto.replace(VALOR_EM_REAIS, (_, inteiro: string, centavos?: string) => {
    const valor = Number(inteiro.replace(/\./g, '')) + (centavos ? Number(`0.${centavos}`) : 0)
    return reais(Math.round(valor * k * 100) / 100)
  })
}
