import { expect, test } from 'bun:test'
import { activityLabChoices } from '../src/activity-labs/catalog'
import { hanoiTowers } from '../src/activity-labs/client/algebra/advanced-sequences'
import { proofScene, truthValue } from '../src/activity-labs/client/reasoning/logic'
import { casoDoVisionario, cenaDoVisionario } from '../src/activity-labs/client/visionario'
import { createActivityLabInteraction } from '../src/activity-labs/editorial'
import { getActivityLabEngine } from '../src/activity-labs/engine/registry'
import { parseActivityLabToolState } from '../src/activity-labs/state-value'
import type { ToolFamilyId, ToolLaunch } from '../src/activity-labs/types'

const lancar = (
  family: ToolFamilyId,
  mode: string,
  grade: number,
  variant: 0 | 1 = 1,
): ToolLaunch => ({ family, mode, grade, variant })
const torre = lancar('L09', 'torres-de-hanoi', 12)
const mesmaCor = lancar('L13', 'uniao-complemento-independencia', 12)
const premio = lancar('L13', 'valor-esperado-e-risco', 12)
const contarLinhas = lancar('L15', 'auto-referencia', 11)
const falacia = lancar('L15', 'validade-falacias', 11)
const quemMente = lancar('L15', 'verdade-mentira', 11)
const conferir = (launch: ToolLaunch, estado: Record<string, unknown>, resposta: string) =>
  getActivityLabEngine(launch.family).assess(launch, estado, resposta).correct
const urna = (red: number, blue: number, replacement: boolean) => ({
  red,
  blue,
  replacement,
  trials: 0,
  seed: 1837,
  prizeCents: 1200,
  ticketCents: 150,
})
const linha = (p: boolean, q: boolean) => ({ kind: 'truth', p, q, r: false })

/** O menor número de movimentos, procurado passo a passo. */
function menorCaminho(discos: number, vizinhas: boolean) {
  const fim = '2'.repeat(discos)
  let fila = ['0'.repeat(discos)]
  const vistos = new Set(fila)
  for (let passos = 0; ; passos++) {
    if (fila.includes(fim)) return passos
    fila = fila.flatMap((estado) =>
      [0, 1, 2].flatMap((de) => {
        const disco = estado.indexOf(String(de))
        if (disco < 0) return []
        return [0, 1, 2]
          .filter((para) => para !== de && (!vizinhas || Math.abs(para - de) === 1))
          .filter((para) => !estado.slice(0, disco).includes(String(para)))
          .map((para) => estado.slice(0, disco) + para + estado.slice(disco + 1))
          .filter((novo) => !vistos.has(novo) && vistos.add(novo))
      }),
    )
  }
}

test('a torre com a haste do lado pede 3ⁿ − 1 movimentos, e não 2ⁿ − 1', () => {
  for (const discos of [1, 2, 3, 4]) {
    const estado = { kind: 'hanoi', disks: discos, moves: [] }
    expect(menorCaminho(discos, true)).toBe(3 ** discos - 1)
    expect(menorCaminho(discos, false)).toBe(2 ** discos - 1)
    expect(conferir(torre, estado, String(3 ** discos - 1))).toBe(true)
    expect(conferir(torre, estado, String(2 ** discos - 1))).toBe(false)
    expect(conferir({ ...torre, variant: 0 }, estado, String(2 ** discos - 1))).toBe(true)
  }
  const pulo = { kind: 'hanoi' as const, disks: 2, moves: [{ from: 0, to: 2 }] }
  expect(hanoiTowers(pulo)[2]).toEqual([1])
  expect(() => parseActivityLabToolState(torre, pulo)).toThrow('haste do lado')
  expect(() => parseActivityLabToolState({ ...torre, variant: 0 }, pulo)).not.toThrow()
  expect(() => parseActivityLabToolState(torre, { ...pulo, disks: 5, moves: [] })).toThrow()
})

test('a urna do segundo caso pergunta outra coisa: a mesma cor e o prêmio justo', () => {
  // Sem repor, com 3 vermelhas e 2 azuis: 3 × 2 + 2 × 1 pares da mesma cor em 5 × 4.
  expect(conferir(mesmaCor, urna(3, 2, false), '2/5')).toBe(true)
  expect(conferir(mesmaCor, urna(3, 2, false), '0,9')).toBe(false)
  expect(conferir(mesmaCor, urna(3, 2, true), '13/25')).toBe(true)
  // A chance de duas vermelhas é 3/10. O prêmio justo é 1,50 ÷ 3/10.
  expect(conferir(premio, urna(3, 2, false), '5')).toBe(true)
  expect(conferir(premio, urna(3, 2, false), 'R$ 5,00')).toBe(true)
  expect(conferir(premio, urna(3, 2, false), '2,10')).toBe(false)
  expect(conferir(premio, urna(1, 4, false), '5')).toBe(false)
})

test('os três quadros de lógica têm a resposta que as quatro linhas dão', () => {
  const linhas = [true, false].flatMap((p) => [true, false].map((q) => [p, q] as const))
  const boas = (launch: ToolLaunch) => linhas.filter(([p, q]) => truthValue(launch, p, q, false))
  expect(boas(contarLinhas)).toEqual([
    [true, false],
    [false, true],
  ])
  expect(conferir(contarLinhas, linha(false, true), '2')).toBe(true)
  expect(conferir(contarLinhas, linha(false, true), '1')).toBe(false)
  expect(boas(quemMente)).toEqual([[false, false]])
  expect(conferir(quemMente, linha(false, false), 'Os dois')).toBe(true)
  expect(conferir(quemMente, linha(false, false), 'Só Helena')).toBe(false)
  expect(conferir(quemMente, linha(false, true), 'Os dois')).toBe(false)
  expect(linhas.filter(([p, q]) => !truthValue(falacia, p, q, false))).toEqual([[true, true]])
  expect(conferir(falacia, linha(true, true), 'Falso')).toBe(true)
  expect(conferir(falacia, linha(true, false), 'Falso')).toBe(false)
  expect(activityLabChoices(quemMente)).toEqual(['Só Helena', 'Só Júlio', 'Os dois', 'Ninguém'])
  expect(activityLabChoices(contarLinhas)).toBeUndefined()
})

test('as provas próprias têm texto, rubrica e exemplo para todo n, e a rubrica fica no servidor', () => {
  const modos = [
    'argumento-completo',
    'base-e-passo',
    'casos-e-absurdo',
    'escrever-prova',
    'inducao',
    'inducao-quadrados',
    'inducao-somas-desigualdades',
    'justificar',
    'prova',
    'provas-geometricas',
    'revisar-prova',
  ]
  for (const mode of modos) {
    const { config, solution } = createActivityLabInteraction(lancar('L15', mode, 12, 0))
    expect(solution.rubric.every((parte) => parte.endsWith('?'))).toBe(true)
    expect(config.activity.prompt).not.toBe(config.transfer.activity.prompt)
    for (const variant of [0, 1] as const) {
      const launch = lancar('L15', mode, 12, variant)
      const cena = proofScene(launch)
      expect(cena).not.toHaveProperty('rubric')
      expect(cena.claim).toBe(cenaDoVisionario(launch)?.claim ?? '')
      expect(cena.cards.length).toBeLessThanOrEqual(6)
      for (let n = 1; n <= 12; n++) expect(cena.example(n).length).toBeGreaterThan(5)
    }
  }
})

test('nos outros anos, e no acervo Missão Saber, vale o caso da fonte', () => {
  for (const launch of [torre, mesmaCor, premio]) {
    expect(casoDoVisionario({ ...launch, grade: 11 })).toBeUndefined()
    expect(casoDoVisionario({ ...launch, variant: 0 })).toBeUndefined()
  }
  for (const launch of [contarLinhas, falacia, quemMente]) {
    expect(casoDoVisionario({ ...launch, grade: 12 })).toBeUndefined()
    expect(activityLabChoices({ ...launch, grade: 12 })).toEqual(['Verdadeiro', 'Falso'])
  }
  for (const grade of [10, 11])
    expect(proofScene(lancar('L15', 'justificar', grade, 0)).claim).toContain('2x + 3 = 13')
})
