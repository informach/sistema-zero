import { expect, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  antesDeVoltarA,
  appendNamedVersion,
  CONSTRUTOR_FORMATO,
  CREATION_VERSION_LIMITS,
  creationEditorBand,
  INVENTOR_FORMATO,
  type NamedVersion,
  namedVersionsChars,
  restoreNamedVersion,
  VISIONARIO_FORMATO,
} from './named-versions'

const versao = (id: string, snapshot = id, name = id): NamedVersion<string> => ({
  id,
  name,
  createdAt: 1,
  snapshot,
})

test('os tetos do Construtor: 12 versões, nome de 60 e 4 milhões de caracteres', () => {
  expect(CREATION_VERSION_LIMITS).toEqual({ max: 12, nameMax: 60, maxChars: 4 * 1024 * 1024 })
})

test('acima da quantidade, saem as mais antigas primeiro', () => {
  let lista: NamedVersion<string>[] = []
  for (let i = 0; i < 14; i++) {
    const next = appendNamedVersion(lista, versao(`v${i}`), CREATION_VERSION_LIMITS)
    expect(next).not.toBeNull()
    lista = next ?? lista
  }
  expect(lista.map((item) => item.id)).toEqual(Array.from({ length: 12 }, (_, i) => `v${i + 2}`))
})

test('acima do tamanho somado, saem as mais antigas até caber', () => {
  const limites = { max: 12, maxChars: namedVersionsChars([versao('a', 'x'.repeat(100))]) * 2 }
  const lista = [versao('a', 'x'.repeat(100)), versao('b', 'x'.repeat(100))]
  const next = appendNamedVersion(lista, versao('c', 'x'.repeat(100)), limites)
  expect(next?.map((item) => item.id)).toEqual(['b', 'c'])
})

test('uma versão sozinha maior que o teto não é guardada', () => {
  const limites = { max: 12, maxChars: 50 }
  expect(appendNamedVersion([], versao('grande', 'x'.repeat(100)), limites)).toBeNull()
  // A lista de antes fica intacta.
  const antes = [versao('a')]
  expect(appendNamedVersion(antes, versao('grande', 'x'.repeat(100)), limites)).toBeNull()
  expect(antes).toEqual([versao('a')])
})

test('voltar a uma versão guarda antes o agora como "Antes de voltar a …"', () => {
  const lista = [versao('a', 'retrato a', 'Com chapéu'), versao('b', 'retrato b', 'Sem chapéu')]
  const result = restoreNamedVersion(lista, 'a', 'agora', { now: 99, newId: 'c' })
  expect(result?.snapshot).toBe('retrato a')
  expect(result?.versions.map((item) => item.id)).toEqual(['a', 'b', 'c'])
  expect(result?.versions.at(-1)).toEqual({
    id: 'c',
    name: 'Antes de voltar a Com chapéu',
    createdAt: 99,
    snapshot: 'agora',
  })
})

test('o nome "Antes de voltar a …" respeita o teto do nome', () => {
  const longo = 'x'.repeat(60)
  expect(antesDeVoltarA(longo)).toHaveLength(CREATION_VERSION_LIMITS.nameMax)
  expect(antesDeVoltarA(longo).startsWith('Antes de voltar a ')).toBe(true)
})

test('versão que não existe não volta nada', () => {
  expect(restoreNamedVersion([versao('a')], 'zzz', 'agora', { now: 1, newId: 'c' })).toBeNull()
})

test('o retrato de agora grande demais recusa a volta, sem mexer na lista', () => {
  const lista = [versao('a', 'retrato a')]
  const result = restoreNamedVersion(lista, 'a', 'x'.repeat(200), {
    now: 1,
    newId: 'c',
    limits: { max: 12, nameMax: 60, maxChars: 150 },
  })
  expect(result).toBeNull()
  expect(lista).toEqual([versao('a', 'retrato a')])
})

test('quem guarda pode medir do seu jeito (o Molda conta os pixels como base64)', () => {
  const porQuantidade = (versions: readonly unknown[]) => versions.length * 10
  const limites = { max: 12, maxChars: 25 }
  const next = appendNamedVersion([versao('a'), versao('b')], versao('c'), limites, porQuantidade)
  expect(next?.map((item) => item.id)).toEqual(['b', 'c'])
  const volta = restoreNamedVersion([versao('a')], 'a', 'agora', {
    now: 1,
    newId: 'c',
    limits: { ...limites, nameMax: 60 },
    measure: porQuantidade,
  })
  expect(volta?.versions.map((item) => item.id)).toEqual(['a', 'c'])
})

test('Pinta e Molda só abrem as telas que conseguem gravar o trabalho da faixa', () => {
  const flags = [CONSTRUTOR_FORMATO, INVENTOR_FORMATO, ARQUITETO_FORMATO, VISIONARIO_FORMATO]
  const saved = flags.map((flag) => flag.grava)
  try {
    for (let mask = 0; mask < 16; mask++) {
      flags.forEach((flag, i) => {
        flag.grava = Boolean(mask & (1 << i))
      })
      expect(creationEditorBand('faisca')).toBe('faisca')
      expect(creationEditorBand('explorador')).toBe('explorador')
      expect(creationEditorBand('construtor')).toBe(mask & 1 ? 'construtor' : null)
      expect(creationEditorBand('inventor')).toBe(mask & 2 ? 'inventor' : null)
      expect(creationEditorBand('arquiteto')).toBe((mask & 6) === 6 ? 'arquiteto' : null)
      // O Visionário grava também o trabalho do Arquiteto e o do Inventor por baixo.
      expect(creationEditorBand('visionario')).toBe((mask & 14) === 14 ? 'visionario' : null)
      for (const band of ['realizador', null, undefined] as const) {
        expect(creationEditorBand(band)).toBeNull()
      }
    }
  } finally {
    flags.forEach((flag, i) => {
      flag.grava = saved[i]!
    })
  }
})
