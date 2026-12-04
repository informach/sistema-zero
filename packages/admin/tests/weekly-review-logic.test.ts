import { describe, expect, test } from 'bun:test'
import {
  formatSignal,
  missingSentence,
  recentWeeks,
  SIGNAL_ROWS,
  signalChange,
  weekRangeLabel,
} from '../src/lib/weekly-review'

const row = (key: string) => {
  const found = SIGNAL_ROWS.find((item) => item.key === key)
  if (!found) throw new Error(key)
  return found
}
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('as contas da Revisão da semana', () => {
  test('cada tipo de sinal com o seu formato; sem leitura vira texto', () => {
    expect(plain(formatSignal(row('monthlyRevenueCents'), 594_000))).toBe('R$ 5.940,00')
    expect(formatSignal(row('parentActivationRate'), 0.604)).toBe('60%')
    expect(formatSignal(row('childMinutes'), 1200)).toBe('1.200 min')
    expect(formatSignal(row('exits'), null)).toBe('Sem leitura')
  })

  test('o que mudou diz para que lado foi e se é melhor ou pior', () => {
    expect(signalChange(row('activeFamilies'), 22, 20)).toEqual({ text: 'Subiu 2', tone: 'melhor' })
    expect(signalChange(row('overdueItems'), 3, 1)).toEqual({ text: 'Subiu 2', tone: 'pior' })
    expect(signalChange(row('parentActivationRate'), 0.5, 0.6)).toEqual({
      text: 'Caiu 10 pontos',
      tone: 'pior',
    })
    expect(signalChange(row('questions'), 9, 4)).toEqual({ text: 'Subiu 5', tone: 'neutro' })
    expect(signalChange(row('exits'), 1, 1)).toEqual({ text: 'Igual', tone: 'neutro' })
    expect(signalChange(row('exits'), 1, null).text).toBe('Sem comparação')
    // 60,0% e 60,4% aparecem iguais na tela: a mudança também diz "Igual".
    expect(signalChange(row('parentActivationRate'), 0.604, 0.6)).toEqual({
      text: 'Igual',
      tone: 'neutro',
    })
  })

  test('com a semana em andamento, o que soma ao longo dela não compara', () => {
    expect(signalChange(row('childMinutes'), 900, 5000, true)).toEqual({
      text: 'Semana em andamento',
      tone: 'neutro',
    })
    expect(signalChange(row('overdueItems'), 3, 1, true)).toEqual({ text: 'Subiu 2', tone: 'pior' })
  })

  test('semanas da atual para trás, com o intervalo de segunda a domingo', () => {
    const weeks = recentWeeks('2026-11-30', 3)
    expect(weeks.map((week) => week.weekStart)).toEqual(['2026-11-30', '2026-11-23', '2026-11-16'])
    expect(weeks[0]?.label).toBe('Esta semana (30/11 a 06/12)')
    expect(weeks[1]?.label).toBe('Semana passada (23/11 a 29/11)')
    expect(weekRangeLabel('2026-12-28')).toBe('28/12 a 03/01')
  })

  test('as leituras que faltaram numa frase', () => {
    expect(missingSentence([])).toBeNull()
    expect(missingSentence(['custo'])).toBe(
      'Não deu para ler: custo. Esses sinais ficam sem número.',
    )
    expect(missingSentence(['negócio', 'filas', 'custo'])).toBe(
      'Não deu para ler: negócio, filas e custo. Esses sinais ficam sem número.',
    )
  })
})
