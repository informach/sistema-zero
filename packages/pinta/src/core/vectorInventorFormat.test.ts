/**
 * Formato do Inventor no personagem e no cenário vetoriais (17/12/2026): grupos de camadas
 * (`vectorLayerGroups`, `PintaVectorLayer.groupId`), até 12 camadas lidas, plano, registro,
 * créditos e conferências (`@sistemazero/core/creations/inventor-work`), o "por quê" das versões,
 * o carimbo 2 e o envelope 11. E os créditos da foto trazida no pixel.
 */
import { expect, test } from 'bun:test'
import { assetFromJson, assetToJson } from '../export/assetJson'
import { envelopeVersionFor, importPintaJson } from '../export/projectJson'
import { DEFAULT_STYLE, makeRect } from '../vector/shapes'
import {
  createPixelBackgroundAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  PINTA_VECTOR_INVENTOR_SCHEMA,
  PINTA_VECTOR_SCHEMA,
  pintaAssetSchema,
  sanitizePintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
  withPintaSchemaStamp,
} from './project'
import { restoreVectorVersion, saveVectorVersion } from './vectorVersions'

const rect = (groupId?: string) => ({
  ...makeRect({ x: 2, y: 2 }, { x: 10, y: 10 }, DEFAULT_STYLE),
  ...(groupId ? { groupId } : {}),
})

function cenario(): VectorBackgroundAsset {
  const asset = createVectorBackgroundAsset({ name: 'quarto', width: 64, height: 48, now: 1 })
  return { ...asset, shapes: [rect('ceu'), rect('casa')] }
}

function personagem(): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'robo', frameSize: 32, now: 1 })
  const [first] = asset.animations
  return { ...asset, animations: [{ ...first!, frames: [[rect('corpo'), rect('braco')]] }] }
}

const IMPRESSAO = `v1:${'a'.repeat(64)}`

/** Um desenho com todos os campos do Inventor. */
function inventor(base: VectorSpriteAsset | VectorBackgroundAsset = personagem()) {
  return {
    ...base,
    vectorLayerGroups: [{ id: 'corpo-g', name: 'Corpo', locked: true as const }],
    vectorLayers: [
      { id: 'corpo', name: 'Tronco', groupId: 'corpo-g' },
      { id: 'braco', name: 'Braço' },
    ],
    plan: [
      {
        id: 'p1',
        name: 'Braços num grupo',
        state: 'fazendo' as const,
        dependsOn: null,
        check: 'O grupo mexe inteiro',
        estimate: 2,
        took: null,
      },
    ],
    testLog: [
      {
        id: 't1',
        text: 'Acho que some de noite.',
        status: 'aberta' as const,
        seen: '',
        checkId: 'visivel' as const,
        at: 5,
      },
    ],
    credits: [{ id: 'c1', kind: 'reuso' as const, text: 'Ideia da antena: aula 4.' }],
    checks: { tamanho: IMPRESSAO },
  }
}

const roundTrip = (asset: unknown) => sanitizePintaAsset(structuredClone(asset))

test('sem os campos do Inventor: o desenho continua byte a byte (carimbo 1 ou nenhum)', () => {
  for (const asset of [cenario(), personagem()]) {
    const lido = roundTrip(asset)
    expect(lido).toEqual(asset)
    // Nenhuma chave nova: o JSON lido de novo é o mesmo, sem carimbo nem campos vazios.
    expect(JSON.stringify(roundTrip(lido))).toBe(JSON.stringify(lido))
    for (const chave of [
      'schema',
      'vectorLayers',
      'vectorLayerGroups',
      'versions',
      'plan',
      'testLog',
      'credits',
      'checks',
    ])
      expect(lido !== null && chave in lido).toBe(false)
    expect(pintaAssetSchema(asset)).toBe(0)
    expect(envelopeVersionFor([asset])).toBe(1)
  }
  // Só camadas com nome (o Construtor): continua 1 e envelope 10.
  const construtor = { ...cenario(), vectorLayers: [{ id: 'ceu', name: 'Céu' }] }
  expect(pintaAssetSchema(construtor)).toBe(PINTA_VECTOR_SCHEMA)
  expect(envelopeVersionFor([construtor])).toBe(10)
  expect(roundTrip(construtor)).toEqual({ ...construtor, schema: PINTA_VECTOR_SCHEMA })
})

test('ida e volta: os campos do Inventor sobrevivem ao structuredClone e ao envelope 11', () => {
  for (const base of [personagem(), cenario()]) {
    const asset = inventor(base)
    const read = roundTrip(asset)
    expect(read).toEqual({ ...asset, schema: PINTA_VECTOR_INVENTOR_SCHEMA })
    expect(roundTrip(read)).toEqual(read)
    expect(envelopeVersionFor([asset])).toBe(11)
    const text = assetToJson(asset)
    expect(JSON.parse(text).version).toBe(11)
    const back = assetFromJson(text)
    expect(back.warnings).toEqual([])
    expect(back.asset).toEqual({ ...asset, schema: PINTA_VECTOR_INVENTOR_SCHEMA })
    // O leitor do Construtor (até 10) recusaria o arquivo inteiro; aqui, um número além do 13
    // (o 12 é o do Arquiteto, 17/12/2026; o 13, o do Visionário, 18/12/2026).
    expect(importPintaJson(text.replace('"version": 11', '"version": 14')).assets).toEqual([])
  }
})

test('cada campo do Inventor sozinho já pede o carimbo 2', () => {
  const base = personagem()
  const casos: Array<Record<string, unknown>> = [
    { vectorLayerGroups: [{ id: 'g', name: 'G' }] },
    {
      vectorLayerGroups: [{ id: 'g', name: 'G' }],
      vectorLayers: [{ id: 'corpo', name: 'C', groupId: 'g' }],
    },
    { plan: inventor().plan },
    { testLog: inventor().testLog },
    { credits: inventor().credits },
    { checks: { contato: IMPRESSAO } },
    {
      vectorLayers: Array.from({ length: 7 }, (_, i) => ({ id: `l${i}`, name: `Camada ${i}` })),
    },
  ]
  for (const extra of casos) {
    const read = roundTrip({ ...base, ...extra }) as VectorSpriteAsset
    expect(read.schema).toBe(PINTA_VECTOR_INVENTOR_SCHEMA)
    expect(withPintaSchemaStamp({ ...base, ...extra } as VectorSpriteAsset).schema).toBe(
      PINTA_VECTOR_INVENTOR_SCHEMA,
    )
  }
})

test('carimbo 5 ou mais (mais novo que o Visionário): recusa, não corta', () => {
  for (const asset of [inventor(personagem()), inventor(cenario()), personagem()]) {
    // O 3 é o do Arquiteto (17/12/2026) e o 4 o do Visionário (18/12/2026): conhecidos, ver
    // `vectorArquitetoFormat.test.ts` e `vectorVisionarioFormat.test.ts`.
    expect(roundTrip({ ...asset, schema: PINTA_VECTOR_INVENTOR_SCHEMA + 3 })).toBeNull()
    expect(roundTrip({ ...asset, schema: 5 })).toBeNull()
    expect(roundTrip({ ...asset, schema: 2.5 })).toBeNull()
  }
  // O 2 é conhecido: sem os campos, o carimbo some (acompanha o conteúdo).
  const vazio = cenario()
  expect(roundTrip({ ...vazio, schema: PINTA_VECTOR_INVENTOR_SCHEMA })).toEqual(vazio)
})

test('grupos tortos caem; groupId que não aponta para grupo existente some; até 8 grupos', () => {
  const read = roundTrip({
    ...personagem(),
    vectorLayerGroups: [
      { id: 'g1', name: '  Corpo  ', hidden: true, locked: 'sim' },
      { id: 'g1', name: 'Repetido' },
      { id: 'com espaço', name: 'Ruim' },
      { id: 'g2', name: '   ' },
      ...Array.from({ length: 10 }, (_, i) => ({ id: `x${i}`, name: `G${i}` })),
    ],
    vectorLayers: [
      { id: 'corpo', name: 'Tronco', groupId: 'g1' },
      { id: 'braco', name: 'Braço', groupId: 'sumiu' },
    ],
  }) as VectorSpriteAsset
  expect(read.vectorLayerGroups?.length).toBe(8)
  expect(read.vectorLayerGroups?.[0]).toEqual({ id: 'g1', name: 'Corpo', hidden: true })
  expect(read.vectorLayers).toEqual([
    { id: 'corpo', name: 'Tronco', groupId: 'g1' },
    { id: 'braco', name: 'Braço' },
  ])
})

test('o trabalho do Inventor passa pelos saneadores do núcleo (o que não serve sai)', () => {
  const read = roundTrip({
    ...personagem(),
    plan: [
      { id: 'p 1', name: 'id ruim' },
      { id: 'p2', name: 'Boa', state: 'feito', took: 3, estimate: 9 },
    ],
    testLog: [{ id: 't1', text: '' }],
    credits: [{ id: 'c1', kind: 'outro', text: 'x' }],
    checks: { tamanho: 'nao-e-impressao' },
  }) as VectorSpriteAsset
  expect(read.plan).toEqual([
    {
      id: 'p2',
      name: 'Boa',
      state: 'feito',
      dependsOn: null,
      check: '',
      estimate: 1,
      took: 3,
    },
  ])
  expect('testLog' in read).toBe(false)
  expect('credits' in read).toBe(false)
  expect('checks' in read).toBe(false)
})

test('versões: o "por quê" e os grupos no retrato; voltar a uma versão não apaga o trabalho', () => {
  const asset = inventor(personagem())
  const salvo = saveVectorVersion(asset, {
    name: 'Braços laranja',
    now: 10,
    id: 'v1',
    why: '  O verde sumia   no gramado.  ',
  })
  expect(salvo).not.toBeNull()
  const versao = salvo?.versions?.[0]
  expect(versao?.why).toBe('O verde sumia no gramado.')
  expect(versao?.snapshot.vectorLayerGroups).toEqual(asset.vectorLayerGroups)
  expect(versao?.snapshot).not.toHaveProperty('plan')
  // Ida e volta do "por quê".
  const read = roundTrip(salvo) as VectorSpriteAsset
  expect(read.versions?.[0]?.why).toBe('O verde sumia no gramado.')
  expect(read.schema).toBe(PINTA_VECTOR_INVENTOR_SCHEMA)
  // Voltar: os grupos voltam do retrato; o plano, o registro e os créditos ficam.
  const mudado: VectorSpriteAsset = {
    ...(salvo as VectorSpriteAsset),
    vectorLayerGroups: undefined,
  }
  const voltou = restoreVectorVersion(mudado, 'v1', { now: 20, newId: 'v2' })
  expect(voltou?.vectorLayerGroups).toEqual(asset.vectorLayerGroups)
  expect(voltou?.plan).toEqual(asset.plan)
  expect(voltou?.credits).toEqual(asset.credits)
  // Uma versão sem "por quê" de um desenho do Construtor continua 1.
  const construtor = saveVectorVersion(personagem(), { name: 'A', now: 1, id: 'v9' })
  expect(construtor?.versions?.[0]).not.toHaveProperty('why')
  expect(construtor && pintaAssetSchema(construtor)).toBe(PINTA_VECTOR_SCHEMA)
})

test('o crédito da foto trazida no pixel: ida e volta com envelope 11; sem ele, como antes', () => {
  const foto = createPixelBackgroundAsset({ name: 'foto', width: 8, height: 8, now: 1 })
  expect(roundTrip(foto)).toEqual(foto)
  expect(envelopeVersionFor([foto])).toBe(1)
  const comCredito = {
    ...foto,
    credits: [{ id: 'c1', kind: 'reuso' as const, text: 'Foto do livro de bichos' }],
  }
  expect(roundTrip(comCredito)).toEqual(comCredito)
  expect(envelopeVersionFor([comCredito])).toBe(11)
  const back = assetFromJson(assetToJson(comCredito))
  expect(back.asset).toEqual(comCredito)
  // Crédito torto sai e leva o campo junto.
  expect(roundTrip({ ...foto, credits: [{ id: 'c1', kind: 'nada', text: 'x' }] })).toEqual(foto)
})
