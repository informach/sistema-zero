/**
 * MP-58: a saída da sala online dos jogos da família, com deltas (`projectRoomOutput`), pela mesma
 * conta da recusa na publicação (`ROOM_OUTPUT_EXCEEDED`, `savedProjectRules`). Os exemplos da MP-51
 * são conferidos pelo executor de referência (a checagem `saida-da-sala`).
 *
 * Cada linha é o jogo das fixtures dos adaptadores, em cada modo: a coleta da família (o Jogo 2D),
 * o 2D avançado, o Jogo 3D e o avançado, as naves (Pygame Zero, pygame-ce e Raylib 2D usam as mesmas
 * regras), o Turtle de desenho e o Mundo 3D. Dois jogos ainda passam do teto com deltas e ficam aqui
 * como medida, relatados no recibo (`docs/qa/multiplayer/MP-58-DELTAS-SOAK-20261229.md`), sem subir o
 * teto nem afrouxar a conta: o Jogo 3D Avançado (os heróis renascem por regra automática, então
 * podem chegar inteiros em todo delta, e as balas e moedas nascem por ação) e a corrida 3D do kernel
 * (`multiplayer-sim/tests/fixtures/3d-race.json`, 15 corpos que se mexem em 3D, com 13 números da
 * física cada um, em todo delta).
 */
import { expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { projectRoomOutput } from '@sistemazero/core/multiplayer/output-projection'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import { flatWorld3dMap } from '../../src/official-extensions/multiplayer/__tests__/world3dMap'
import { advancedRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/rules'
import { game3dRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/rules'
import { game3dAdvancedRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/rules'
import { pgzeroRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { turtleRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import { world3dRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/rules'
import { familyRules } from './fixtures'

const MODES = ['cooperative', 'turn-based', 'competitive-action'] as const

function checked(raw: unknown): RulesArtifact {
  const result = validateRules(raw)
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  return result.value
}

const families: [string, (mode: (typeof MODES)[number]) => unknown][] = [
  ['coleta da família (Jogo 2D)', (mode) => familyRules(mode, 'game-2d')],
  ['Jogo 2D Avançado', (mode) => advancedRules(mode)],
  ['Jogo 3D', (mode) => game3dRules(mode)],
  ['Jogo 3D Avançado', (mode) => game3dAdvancedRules(mode)],
  ['naves (Pygame Zero, pygame-ce, Raylib 2D)', (mode) => pgzeroRules(mode)],
  ['Turtle de desenho', (mode) => turtleRules(mode)],
  ['Mundo 3D', (mode) => world3dRules(mode, flatWorld3dMap())],
]

const kib = (bytes: number) => Math.ceil(bytes / 1024)

test('os jogos da família cabem na sala online com deltas, em cada modo (menos o 3D Avançado)', () => {
  const rows: string[] = []
  const over: string[] = []
  for (const [name, rulesOf] of families)
    for (const mode of MODES) {
      const projection = projectRoomOutput(checked(rulesOf(mode)))
      rows.push(
        `${name} / ${mode}: ${kib(projection.bytesPerSecond)} KiB/s com deltas (${kib(projection.fullBytesPerSecond)} com o retrato inteiro)`,
      )
      if (!projection.fits) over.push(`${name} / ${mode}: ${kib(projection.bytesPerSecond)} KiB/s`)
    }
  console.log(rows.join('\n'))
  expect(over).toEqual([
    'Jogo 3D Avançado / cooperative: 284 KiB/s',
    'Jogo 3D Avançado / turn-based: 284 KiB/s',
    'Jogo 3D Avançado / competitive-action: 284 KiB/s',
  ])
})

test('as corridas do kernel: a 2D (a coleta) cabe; a 3D, teste de estresse da física, passa do teto', () => {
  const coleta = projectRoomOutput(checked(race2d))
  const corrida3d = projectRoomOutput(checked(race3d))
  console.log(
    `corrida 2D: ${kib(coleta.bytesPerSecond)} KiB/s (${kib(coleta.fullBytesPerSecond)} antes); corrida 3D: ${kib(corrida3d.bytesPerSecond)} KiB/s (${kib(corrida3d.fullBytesPerSecond)} antes)`,
  )
  expect(coleta.fits).toBe(true)
  // Relatado no recibo (MP-58-DELTAS-SOAK-20261229.md): 22 entidades, 15 com corpo que se mexe em
  // 3D (13 números da física cada uma, em todo delta). Não se sobe o teto nem se afrouxa a conta.
  expect(corrida3d.fits).toBe(false)
  expect(corrida3d.bytesPerSecond).toBeLessThan(corrida3d.fullBytesPerSecond)
})
