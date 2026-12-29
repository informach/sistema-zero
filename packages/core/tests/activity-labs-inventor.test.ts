import { expect, test } from 'bun:test'
import { activityLabChoices } from '../src/activity-labs/catalog'
import {
  casoDoInventor,
  type EstadoDaLista,
  PESSOAS_DA_FILA,
  paresDaLista,
  pistaQueFalta,
} from '../src/activity-labs/client/inventor'
import { createActivityLabInteraction } from '../src/activity-labs/editorial'
import { evaluateActivityLab } from '../src/activity-labs/evaluate'
import { createActivityLabState } from '../src/activity-labs/schemas'
import type { ToolLaunch } from '../src/activity-labs/types'

type Pessoa = (typeof PESSOAS_DA_FILA)[number]
const permutar = (nomes: readonly Pessoa[]): Pessoa[][] =>
  nomes.length < 2
    ? [[...nomes]]
    : nomes.flatMap((nome) =>
        permutar(nomes.filter((outro) => outro !== nome)).map((resto) => [nome, ...resto]),
      )
const lancar = (family: 'L12' | 'L15', mode: string, variant: 0 | 1, grade = 8): ToolLaunch => ({
  family,
  mode,
  grade,
  variant,
})
const completar = (config: Parameters<typeof createActivityLabState>[0]) => ({
  ...createActivityLabState(config),
  stage: 'transfer' as const,
  prediction: 'Vou seguir uma pista de cada vez.',
  observation: 'Cada pista tirou alguns lugares.',
  explanation: 'Só uma ordem segue todas.',
})

test('cada fila de cinco amigos tem uma ordem só, e as quatro pistas são necessárias', () => {
  const esperado: Record<string, [Pessoa[], Pessoa[]]> = {
    'pistas-com-desenho': [
      ['Júlio', 'Helena', 'Zappy', 'Debinha', 'Dedé'],
      ['Dedé', 'Júlio', 'Debinha', 'Zappy', 'Helena'],
    ],
    'pistas-e-eliminacao': [
      ['Helena', 'Zappy', 'Júlio', 'Dedé', 'Debinha'],
      ['Debinha', 'Júlio', 'Dedé', 'Zappy', 'Helena'],
    ],
  }
  for (const [mode, ordens] of Object.entries(esperado))
    for (const variant of [0, 1] as const) {
      const caso = casoDoInventor(lancar('L15', mode, variant))
      if (caso?.kind !== 'order') throw new Error('Fila ausente.')
      const servem = (pistas: typeof caso.pistas) =>
        permutar(PESSOAS_DA_FILA).filter((ordem) => !pistaQueFalta({ ...caso, pistas }, ordem))
      expect(servem(caso.pistas)).toEqual([ordens[variant]])
      expect(pistaQueFalta(caso, caso.inicio)).toBeDefined()
      expect(caso.pistas).toHaveLength(4)
      for (const pista of caso.pistas)
        expect(servem(caso.pistas.filter((outra) => outra !== pista)).length).toBeGreaterThan(1)
    }
})

test('as listas com condição contam 5, 10, 9 e 14', () => {
  const contar = (mode: string, variant: 0 | 1, first: number, second: number) => {
    const estado: EstadoDaLista = { kind: 'tree', first, second, selected: [] }
    return paresDaLista(lancar('L12', mode, variant), estado).filter((par) => par.allowed).length
  }
  expect(contar('combinacoes-visuais', 0, 2, 3)).toBe(2 * 3 - 1)
  expect(contar('combinacoes-visuais', 1, 3, 4)).toBe(3 * 4 - 2)
  // 5 moedas: com o chaveiro de 1, 4 adesivos; de 2, 3; de 3, 2.
  expect(contar('listar-sem-repetir', 0, 3, 4)).toBe(4 + 3 + 2)
  expect(contar('listar-sem-repetir', 1, 4, 5)).toBe(5 + 4 + 3 + 2)
})

test('o servidor confere a ordem e a lista, não só a resposta', () => {
  const fila = createActivityLabInteraction(lancar('L15', 'pistas-com-desenho', 0))
  const montada = {
    ...completar(fila.config),
    toolState: { kind: 'order', order: ['Júlio', 'Helena', 'Zappy', 'Debinha', 'Dedé'] },
    answer: 'Zappy',
    transferState: { kind: 'order', order: ['Dedé', 'Júlio', 'Debinha', 'Zappy', 'Helena'] },
    transferAnswer: 'Debinha',
  }
  const conferir = (estado: unknown) => evaluateActivityLab(fila.config, fila.solution, estado)
  expect(conferir(montada).result).toBe('recorded')
  expect(conferir({ ...montada, answer: 'Helena' }).result).toBe('not_yet')
  const fora = conferir({
    ...montada,
    toolState: { kind: 'order', order: ['Helena', 'Júlio', 'Zappy', 'Debinha', 'Dedé'] },
  })
  expect(fora.result).toBe('not_yet')
  expect(fora.feedback).toContain('Helena chegou em 2º lugar.')
  expect(() =>
    conferir({
      ...montada,
      toolState: { kind: 'order', order: ['Júlio', 'Júlio', 'Zappy', 'Debinha', 'Dedé'] },
    }),
  ).toThrow()

  const lista = createActivityLabInteraction(lancar('L12', 'combinacoes-visuais', 0))
  const marcada = {
    ...completar(lista.config),
    toolState: {
      ...lista.config.initialState,
      selected: ['1,1', '1,3', '2,1', '2,2', '2,3'],
    },
    answer: '5',
    transferState: {
      ...lista.config.transfer.initialState,
      selected: ['1,1', '1,3', '1,4', '2,1', '2,2', '2,3', '2,4', '3,1', '3,2', '3,4'],
    },
    transferAnswer: '10',
  }
  const contar = (estado: unknown) => evaluateActivityLab(lista.config, lista.solution, estado)
  expect(contar(marcada).result).toBe('recorded')
  expect(contar({ ...marcada, transferAnswer: '12' }).result).toBe('not_yet')
  expect(
    contar({
      ...marcada,
      toolState: { ...marcada.toolState, selected: ['1,1', '1,2', '2,1', '2,2', '2,3'] },
    }).result,
  ).toBe('not_yet')
})

test('os anos até o 7º continuam com o caso da fonte', () => {
  expect(casoDoInventor(lancar('L15', 'pistas-e-eliminacao', 0, 7))).toBeUndefined()
  expect(activityLabChoices(lancar('L15', 'pistas-e-eliminacao', 0, 7))).toEqual([
    'Gato',
    'Panda',
    'Raposa',
  ])
  expect(activityLabChoices(lancar('L15', 'pistas-e-eliminacao', 0))).toEqual([...PESSOAS_DA_FILA])
  const lista = createActivityLabInteraction(lancar('L12', 'listar-sem-repetir', 0, 7))
  expect(lista.config.initialState).toEqual({ kind: 'tree', first: 2, second: 3, selected: [] })
})
