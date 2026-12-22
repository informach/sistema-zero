// Os laboratórios do Realizador (Educação financeira, 18 anos ou mais) usam as calculadoras do Arquiteto
// com o dinheiro numa escala própria por jogo (revisão de 22/12/2026), como o Visionário
// (visionario-laboratorios.ts). Os controles guardam os mesmos valores (o gabarito e a avaliação não
// mudam); cada R$ da tela, da fala e do retorno vale `escala` vezes o do Arquiteto. A escala do Realizador
// é de dinheiro de adulto (aluguel, salário, MEI, primeira aplicação) e nunca a do Visionário, para os
// números não repetirem nem o Arquiteto nem o Visionário. Percentuais, prazos e quantidades não mudam.
// Quem lê: o player (member-shell, `escala-do-dinheiro.js`), o retorno (`arquiteto-retorno.ts`) e os
// registros em docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/.
// Jogo fora da tabela = escala 1. Os de `SEM_ESCALA_DO_REALIZADOR` ficam fora de propósito, com o motivo.

export type NivelDoRealizador = 'basico' | 'intermediario' | 'avancado'

// Básico do Realizador: jogo → escala. Nenhuma coincide com a do Visionário no mesmo jogo
// (visionario-laboratorios.ts); os valores são de adulto (aluguel, salário, rotativo, primeira aplicação).
const ESCALA_BASICO: Readonly<Record<number, number>> = {
  1: 5,
  4: 10,
  5: 3,
  6: 10,
  7: 20,
  8: 10,
  9: 4,
  10: 4,
  11: 10,
  12: 20,
  14: 20,
  18: 5,
  23: 20,
  25: 30,
  26: 25,
  40: 5,
  43: 3,
  44: 5,
  45: 25,
  47: 6,
}
// Intermediário do Realizador: jogo → escala. Nenhuma coincide com a do Visionário no mesmo jogo
// (visionario-laboratorios.ts); o jogo 4 já parte de R$ 1.520, então a escala 3 leva a R$ 4.560.
const ESCALA_INTERMEDIARIO: Readonly<Record<number, number>> = {
  1: 4,
  4: 3,
  5: 20,
  6: 50,
  8: 25,
  9: 15,
  10: 15,
  11: 20,
  12: 30,
  23: 20,
  25: 20,
  26: 25,
  28: 25,
  40: 25,
  43: 5,
  44: 5,
  47: 3,
  48: 4,
}
// Avançado do Realizador: jogo → escala.
// Nunca 2, 5 ou 10 onde o Visionário usou essa escala no mesmo jogo (visionario-laboratorios.ts): o mesmo
// laboratório do Arquiteto daria os mesmos reais. O jogo 4 já tinha base própria (R$ 1.520) e também escala.
const ESCALA_AVANCADO: Readonly<Record<number, number>> = {
  1: 5,
  3: 4,
  4: 5,
  5: 8,
  6: 25,
  8: 25,
  9: 40,
  10: 50,
  11: 8,
  14: 4,
  18: 5,
  23: 4,
  25: 40,
  26: 25,
  30: 4,
  31: 20,
  43: 3,
  44: 8,
  46: 8,
  47: 4,
  48: 6,
}

export const ESCALA_DOS_LABORATORIOS_DO_REALIZADOR: Record<
  NivelDoRealizador,
  Readonly<Record<number, number>>
> = { basico: ESCALA_BASICO, intermediario: ESCALA_INTERMEDIARIO, avancado: ESCALA_AVANCADO }

// Básico do Realizador: laboratórios que mantêm os números do Arquiteto, e por quê.
const SEM_ESCALA_BASICO: Readonly<Record<number, string>> = {
  42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
  46: 'O laboratório só conta meses de carência e de crédito.',
}
// Intermediário do Realizador: laboratórios que mantêm os números do Arquiteto, e por quê.
const SEM_ESCALA_INTERMEDIARIO: Readonly<Record<number, string>> = {
  7: 'O laboratório só conta peças e percentuais.',
  18: 'O laboratório só usa percentuais do CDI.',
  41: 'A regra da poupança usa a meta Selic e o corte de 8,5% ao ano.',
  42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
  45: 'O laboratório só usa taxas mensais e meses.',
  46: 'O laboratório só conta meses de liberação e de vencimento.',
}
// Avançado do Realizador: laboratórios que mantêm os números do Arquiteto, e por quê.
const SEM_ESCALA_AVANCADO: Readonly<Record<number, string>> = {
  7: 'O laboratório só conta peças e percentuais.',
  12: 'O laboratório só usa percentuais de ganho e de inflação.',
  22: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
  37: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
  41: 'O laboratório compara taxas mensal e anual da poupança.',
  42: 'Os limites do FGC são valores da regra (R$ 250 mil por grupo, R$ 1 milhão na janela).',
  45: 'O laboratório só usa pesos e variações percentuais da cesta.',
}

/** Os laboratórios que mantêm os números do Arquiteto, e por quê (só a situação do enunciado muda). */
export const SEM_ESCALA_DO_REALIZADOR: Record<
  NivelDoRealizador,
  Readonly<Record<number, string>>
> = {
  basico: SEM_ESCALA_BASICO,
  intermediario: SEM_ESCALA_INTERMEDIARIO,
  avancado: SEM_ESCALA_AVANCADO,
}

/** O nível do Realizador pelo `tier` da configuração do jogo (o básico não tem `tier`). */
export function nivelDoRealizador(tier: string | undefined | null): NivelDoRealizador {
  if (tier === 'intermediario' || tier === 'realizador-intermediario') return 'intermediario'
  if (tier === 'avancado' || tier === 'realizador-avancado') return 'avancado'
  return 'basico'
}

export function escalaDoLaboratorioDoRealizador(nivel: NivelDoRealizador, jogo: number): number {
  return ESCALA_DOS_LABORATORIOS_DO_REALIZADOR[nivel][jogo] ?? 1
}
