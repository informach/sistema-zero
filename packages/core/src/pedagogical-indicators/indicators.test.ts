import { describe, expect, test } from 'bun:test'
import {
  PedagogicalIndicatorFiltersSchema,
  PedagogicalIndicatorMeasureSchema,
  PedagogicalIndicatorsSchema,
  type PedagogicalMeasureCounts,
  type PedagogicalMeasureSpec,
  protectPedagogicalMeasures,
} from '.'

const spec: PedagogicalMeasureSpec = {
  id: 'one',
  label: 'Observações',
  unit: 'observations',
  definition: 'Definição',
  basis: 'Base',
}
const count: PedagogicalMeasureCounts = {
  id: 'one',
  populationPeople: 30,
  filteredPeople: 30,
  outsidePeople: 0,
  value: 20,
  denominator: 40,
  selectedPeople: 20,
  complementPeople: 10,
}
describe('privacidade de indicadores pedagógicos', () => {
  test('muitas linhas de uma pessoa não atingem o piso', () => {
    expect(
      protectPedagogicalMeasures(
        [spec],
        [
          {
            ...count,
            populationPeople: 1,
            filteredPeople: 1,
            value: 100,
            denominator: 100,
            selectedPeople: 1,
            complementPeople: 0,
          },
        ],
      )[0],
    ).toMatchObject({ value: null, denominator: null, participants: null, status: 'small_group' })
  })
  test('o complemento usa donos das unidades restantes, mesmo com sobreposição de pessoas', () => {
    expect(
      protectPedagogicalMeasures([spec], [{ ...count, selectedPeople: 20, complementPeople: 1 }])[0]
        ?.value,
    ).toBeNull()
  })
  test('uma célula pequena oculta toda a partição, evitando total menos outras células', () => {
    const specs = [
      { ...spec, partition: 'states' },
      { ...spec, id: 'two', partition: 'states' },
    ]
    const rows = protectPedagogicalMeasures(specs, [
      count,
      { ...count, id: 'two', value: 1, selectedPeople: 1 },
    ])
    expect(rows.every((r) => r.value === null && r.denominator === null)).toBe(true)
  })
  test('filtro não divulga um complemento pequeno', () => {
    expect(protectPedagogicalMeasures([spec], [{ ...count, outsidePeople: 1 }])[0]?.status).toBe(
      'small_group',
    )
  })
  test('zero factual pode aparecer em uma base segura', () => {
    expect(
      protectPedagogicalMeasures(
        [spec],
        [{ ...count, value: 0, selectedPeople: 0, complementPeople: 30 }],
      )[0],
    ).toMatchObject({ value: 0, status: 'available' })
  })
  test('falta de fonte não é zero', () => {
    expect(protectPedagogicalMeasures([spec], [])[0]).toMatchObject({
      value: null,
      status: 'no_data',
    })
  })
  test('contagem segura conserva sua unidade e denominador', () => {
    expect(protectPedagogicalMeasures([spec], [count])[0]).toMatchObject({
      unit: 'observations',
      value: 20,
      denominator: 40,
      participants: 20,
      status: 'available',
    })
  })
})
describe('recortes civis de indicadores', () => {
  const dates = { from: '2026-12-01', to: '2026-12-11' }
  test('dia impossível é recusado', () => {
    expect(
      PedagogicalIndicatorFiltersSchema.safeParse({ ...dates, to: '2026-02-30' }).success,
    ).toBe(false)
  })
  test('período invertido ou maior que 366 dias é recusado', () => {
    expect(
      PedagogicalIndicatorFiltersSchema.safeParse({ ...dates, to: '2026-11-30' }).success,
    ).toBe(false)
    expect(
      PedagogicalIndicatorFiltersSchema.safeParse({ from: '2025-12-01', to: '2026-12-11' }).success,
    ).toBe(false)
  })
  test('não há faixa, apoio ou dificuldade deduzida por padrão', () => {
    const f = PedagogicalIndicatorFiltersSchema.parse(dates)
    expect(f.band).toBeUndefined()
    expect(f.difficulty).toBeUndefined()
    expect(f.bandBasis).toBe('effective')
  })
  test('identificador de pessoa, nota global e exclusões não entram nos filtros públicos', () => {
    for (const extra of [{ learnerId: '123' }, { score: 10 }, { excludeAccountIds: '123' }])
      expect(PedagogicalIndicatorFiltersSchema.safeParse({ ...dates, ...extra }).success).toBe(
        false,
      )
  })
})

test('o contrato de saída recusa número divulgado com uma pessoa ou proteção com contagem', () => {
  const metric = { ...spec, value: 100, denominator: 100, participants: 1, status: 'available' }
  expect(PedagogicalIndicatorMeasureSchema.safeParse(metric).success).toBe(false)
  expect(
    PedagogicalIndicatorMeasureSchema.safeParse({ ...metric, status: 'small_group' }).success,
  ).toBe(false)
  expect(
    PedagogicalIndicatorMeasureSchema.safeParse({
      ...metric,
      value: null,
      denominator: null,
      participants: null,
      status: 'small_group',
    }).success,
  ).toBe(true)
})

test('resposta de curso ou turma não pode conter estoque global', () => {
  const response = {
    version: 1,
    scope: 'courses',
    generatedAt: '2026-12-11T15:00:00Z',
    window: { from: '2026-12-01', to: '2026-12-11', timeZone: 'America/Sao_Paulo' },
    groups: [],
    stock: { asOf: '2026-12-11T15:00:00Z', description: 'Cadastro global', measures: [] },
    coverage: { testExclusions: 'unavailable', notes: [] },
  }
  expect(PedagogicalIndicatorsSchema.safeParse(response).success).toBe(false)
  expect(PedagogicalIndicatorsSchema.safeParse({ ...response, stock: null }).success).toBe(true)
})
