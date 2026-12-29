import { expect, test } from 'bun:test'
import {
  CASA_DO_JOGO_DO_REALIZADOR,
  JOGO_DA_AULA_DO_REALIZADOR,
  JOGOS_DO_REALIZADOR,
  jogoDaAulaDoRealizador,
  paradaDoJogoDoRealizador,
  realizadorLessonOf,
} from '../src/activity-games/realizador-basico'

test('as 68 aulas do curso levam a um jogo do Básico do Realizador, e todo jogo é alcançado', () => {
  expect(Object.keys(JOGOS_DO_REALIZADOR)).toHaveLength(25)
  expect(Object.keys(JOGO_DA_AULA_DO_REALIZADOR)).toHaveLength(68)
  const alcancados = new Set<number>()
  for (let aula = 1; aula <= 68; aula += 1) {
    const jogo = jogoDaAulaDoRealizador(aula)
    expect(jogo !== null && jogo >= 1 && jogo <= 25).toBe(true)
    if (jogo !== null) alcancados.add(jogo)
  }
  expect([...alcancados].sort((a, b) => a - b)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1))
  expect(jogoDaAulaDoRealizador(69)).toBeNull()
  expect(jogoDaAulaDoRealizador(null)).toBeNull()
})

test('realizadorLessonOf lê realizador-aula-NN de 1 a 68', () => {
  expect(realizadorLessonOf('realizador-aula-01')).toBe(1)
  expect(realizadorLessonOf('realizador-aula-68')).toBe(68)
  expect(realizadorLessonOf('realizador-aula-69')).toBeNull()
  expect(realizadorLessonOf('realizador-aula-00')).toBeNull()
  expect(realizadorLessonOf('visionario-aula-12')).toBeNull()
  expect(realizadorLessonOf(null)).toBeNull()
})

test('uma ideia para o dia a dia por jogo, e a parada junta título e ideia', () => {
  expect(Object.keys(CASA_DO_JOGO_DO_REALIZADOR)).toHaveLength(25)
  for (let jogo = 1; jogo <= 25; jogo += 1)
    expect((CASA_DO_JOGO_DO_REALIZADOR[jogo] ?? '').length > 0).toBe(true)
  expect(paradaDoJogoDoRealizador(22)).toEqual({
    number: 22,
    title: 'Áreas circulares',
    home: 'compare a área de uma pizza grande com a de duas médias, pelo raio.',
  })
  expect(paradaDoJogoDoRealizador(26)).toBeNull()
})

test('as aulas da prova intermediária caem nos jogos que a prova indica', () => {
  // (aula, jogo) das questões da prova intermediária. Ficam de fora as quatro em que o tema da aula
  // leva a outro jogo pelas chaves das rodadas: 25 (equações → 17), 35 (funções → 16),
  // 41 (recorrências → 20) e 52 (extremos → 1).
  const pares: ReadonlyArray<readonly [number, number]> = [
    [49, 3],
    [21, 8],
    [20, 7],
    [8, 10],
    [14, 6],
    [31, 13],
    [36, 8],
    [34, 7],
    [50, 6],
    [17, 9],
    [51, 5],
    [58, 10],
    [66, 24],
    [37, 23],
    [26, 20],
    [45, 13],
  ]
  for (const [aula, jogo] of pares)
    expect([aula, jogoDaAulaDoRealizador(aula)]).toEqual([aula, jogo])
})
