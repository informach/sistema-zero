/**
 * Formato do Arquiteto no Pinta (17/12/2026, proposta "Pinta e Molda para o Arquiteto"): o campo
 * `arquiteto` no personagem e no cenário vetoriais (carimbo 3), os campos das telas de faixa no
 * pixel (`plan`, `testLog`, `checks`, `arquiteto`), o envelope 12, os tetos de leitura (3 e 12) e
 * os dois passos do rollout nos gravadores (`ARQUITETO_FORMATO.grava`, `FAIXA_NO_PIXEL.liga`).
 */
import { afterEach, beforeEach, expect, test } from 'bun:test'
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import { ARQUITETO_FORMATO, FAIXA_NO_PIXEL } from '@sistemazero/core/creations/named-versions'
import { MAX_LESSON_GALLERY_VERSION } from '../assets/lesson'
import { pintaAssetToWire } from '../assets/wire'
import { conteudoParaConferir } from '../components/editor/faisca/inventor'
import { assetFromJson, assetToJson } from '../export/assetJson'
import {
  canReadPintaBackupEnvelope,
  envelopeVersionFor,
  galleryBackupByteLength,
  galleryToPintaJson,
  importPintaJson,
  MAX_PINTA_BACKUP_ENVELOPE_VERSION,
} from '../export/projectJson'
import { DEFAULT_STYLE, makeRect } from '../vector/shapes'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  PINTA_VECTOR_ARQUITETO_SCHEMA,
  PINTA_VECTOR_INVENTOR_SCHEMA,
  PINTA_VECTOR_MAX_SCHEMA,
  type PixelSpriteAsset,
  pintaAssetSchema,
  sanitizePintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
  withPintaSchemaStamp,
} from './project'
import { restoreVectorVersion, saveVectorVersion } from './vectorVersions'

const IMPRESSAO = `v1:${'b'.repeat(64)}`

let gravaAntes = ARQUITETO_FORMATO.grava
let pixelAntes = FAIXA_NO_PIXEL.liga
beforeEach(() => {
  gravaAntes = ARQUITETO_FORMATO.grava
  pixelAntes = FAIXA_NO_PIXEL.liga
})
afterEach(() => {
  ARQUITETO_FORMATO.grava = gravaAntes
  FAIXA_NO_PIXEL.liga = pixelAntes
})

/** Liga os dois gravadores (o passo B). */
function passoB(): void {
  ARQUITETO_FORMATO.grava = true
  FAIXA_NO_PIXEL.liga = true
}
/** Desliga os dois (o passo A, o publicado hoje). */
function passoA(): void {
  ARQUITETO_FORMATO.grava = false
  FAIXA_NO_PIXEL.liga = false
}

const rect = (groupId: string) => ({
  ...makeRect({ x: 2, y: 2 }, { x: 10, y: 10 }, DEFAULT_STYLE),
  groupId,
})

function cenario(): VectorBackgroundAsset {
  const asset = createVectorBackgroundAsset({ name: 'torre', width: 64, height: 48, now: 1 })
  return { ...asset, shapes: [rect('ceu'), rect('torre')] }
}

function personagem(): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 32, now: 1 })
  const [first] = asset.animations
  return { ...asset, animations: [{ ...first!, frames: [[rect('capa'), rect('lanca')]] }] }
}

/** Um trabalho do Arquiteto com todas as partes que o Pinta usa (já no formato saneado). */
const TRABALHO: ArquitetoWork = {
  criterios: [
    {
      id: 'k1',
      nome: 'A capa aparece na fase da noite',
      contexto: 'noite',
      estado: 'conferido',
      evidencia: 'Contraste de 3,5 : 1 no contexto noite.',
      impressao: IMPRESSAO,
    },
    {
      id: 'k2',
      nome: 'Lê-se no tamanho de ícone',
      contexto: 'icone',
      estado: 'hipotese',
      evidencia: '',
      impressao: null,
    },
  ],
  comparacao: { a: 'v1', b: 'agora', notas: { k1: 'B', k2: 'E' }, escolhida: null },
  decisoes: [
    {
      id: 'd1',
      decidi: 'Testar a capa curta',
      criterio: 'k2',
      vi: 'No ícone a capa longa vira mancha.',
      aberto: 'Se a lança atrapalha o contato.',
      em: '2026-12-17T10:00:00.000Z',
    },
  ],
  pendencias: [
    { id: 'p1', texto: 'Parado e Andando', lado: 'minima' },
    { id: 'p2', texto: 'Pulando', lado: 'depois' },
  ],
  referencias: [{ id: 'r1', nome: 'Contorno claro', tipo: 'zappy', como: 'Testei e não usei.' }],
  cores: [
    { id: 'pele', nome: 'Pele', cor: '#e9b48c' },
    { id: 'capa', nome: 'Capa', cor: '#d9462e' },
  ],
  variacoes: [{ id: 'sombra', nome: 'Sombra', cores: { pele: '#a47e68', capa: '#7b2f8e' } }],
  variacao: 'sombra',
}

const comTrabalho = <A extends object>(asset: A) => ({
  ...asset,
  arquiteto: structuredClone(TRABALHO),
})

const roundTrip = (asset: unknown) => sanitizePintaAsset(structuredClone(asset))

test('sem o trabalho do Arquiteto: o desenho e o arquivo continuam como antes', () => {
  passoB()
  for (const asset of [cenario(), personagem()]) {
    const lido = roundTrip(asset)
    expect(lido).toEqual(asset)
    expect(lido !== null && 'arquiteto' in lido).toBe(false)
    expect(lido !== null && 'schema' in lido).toBe(false)
    expect(pintaAssetSchema(asset)).toBe(0)
    expect(envelopeVersionFor([asset])).toBe(1)
  }
  for (const pixel of [
    createPixelSpriteAsset({ name: 'p', frameSize: 8, now: 1 }),
    createPixelBackgroundAsset({ name: 'f', width: 8, height: 8, now: 1 }),
  ]) {
    const lido = roundTrip(pixel)
    expect(lido).toEqual(pixel)
    for (const chave of ['plan', 'testLog', 'checks', 'arquiteto', 'credits'])
      expect(lido !== null && chave in lido).toBe(false)
    expect(envelopeVersionFor([pixel])).toBe(1)
  }
})

test('o leitor aceita o carimbo 3 e o envelope 12; recusa o 5 e o 14 (o 4 e o 13 são do Visionário)', () => {
  passoB()
  for (const base of [personagem(), cenario()]) {
    const asset = comTrabalho(base)
    const lido = roundTrip(asset)
    expect(lido).toEqual({ ...asset, schema: PINTA_VECTOR_ARQUITETO_SCHEMA })
    expect(roundTrip(lido)).toEqual(lido)
    expect(roundTrip({ ...asset, schema: 3 })).toEqual(lido)
    expect(PINTA_VECTOR_MAX_SCHEMA).toBe(4)
    expect(roundTrip({ ...asset, schema: 5 })).toBeNull()
    expect(roundTrip({ ...base, schema: 5 })).toBeNull()
    const texto = assetToJson(asset)
    expect(JSON.parse(texto).version).toBe(12)
    expect(JSON.parse(texto).assets[0].schema).toBe(3)
    const volta = assetFromJson(texto)
    expect(volta.warnings).toEqual([])
    expect(volta.asset).toEqual({ ...asset, schema: PINTA_VECTOR_ARQUITETO_SCHEMA })
    expect(importPintaJson(texto).assets).toHaveLength(1)
    expect(importPintaJson(texto.replace('"version": 12', '"version": 14')).assets).toEqual([])
  }
})

test('as setas dos Estados voltam de uma recarga e entram no carimbo 3 e no envelope 12', () => {
  passoB()
  const base = personagem()
  const parado = base.animations[0]?.id ?? ''
  const asset = {
    ...base,
    animations: [...base.animations, { ...base.animations[0]!, id: 'andando', name: 'Andando' }],
    arquiteto: {
      setas: [
        { id: 's1', de: parado, para: 'andando', quando: 'quando anda' },
        { id: 's2', de: 'andando', para: parado, quando: 'quando para' },
      ],
    },
  }
  // Só as setas já levam o carimbo 3 e o envelope 12.
  const lido = roundTrip(asset)
  expect(lido).toEqual({ ...asset, schema: PINTA_VECTOR_ARQUITETO_SCHEMA })
  expect(withPintaSchemaStamp(asset).schema).toBe(3)
  expect(envelopeVersionFor([asset])).toBe(12)
  const texto = assetToJson(asset)
  expect(JSON.parse(texto).version).toBe(12)
  const volta = assetFromJson(texto)
  expect(volta.warnings).toEqual([])
  expect(volta.asset !== null && 'arquiteto' in volta.asset ? volta.asset.arquiteto : null).toEqual(
    asset.arquiteto,
  )
  // O saneador do núcleo: a seta de um estado para ele mesmo sai; sem nenhuma, o campo some.
  const torta = {
    ...base,
    arquiteto: { setas: [{ id: 's3', de: parado, para: parado, quando: 'x' }] },
  }
  const limpo = roundTrip(torta)
  expect(limpo !== null && 'arquiteto' in limpo).toBe(false)
  expect(limpo !== null && 'schema' in limpo).toBe(false)
  // Passo A: o gravador tira as setas com o resto do trabalho.
  passoA()
  expect('arquiteto' in withPintaSchemaStamp(asset)).toBe(false)
})

test('o 3 vence o 2: Inventor e Arquiteto juntos levam o carimbo 3', () => {
  passoB()
  const asset = {
    ...comTrabalho(personagem()),
    credits: [{ id: 'c1', kind: 'mim' as const, text: 'Desenhei a capa.' }],
  }
  expect(pintaAssetSchema(asset)).toBe(PINTA_VECTOR_ARQUITETO_SCHEMA)
  expect(roundTrip(asset)).toEqual({ ...asset, schema: PINTA_VECTOR_ARQUITETO_SCHEMA })
})

test('o trabalho passa pelo saneador do núcleo: o que não serve sai, vazio leva o campo junto', () => {
  passoB()
  const lido = roundTrip({
    ...personagem(),
    arquiteto: {
      criterios: [{ id: 'k 1', nome: 'id ruim' }],
      cores: [{ id: 'capa', nome: 'Capa', cor: 'vermelho' }],
    },
  }) as VectorSpriteAsset
  expect('arquiteto' in lido).toBe(false)
  expect('schema' in lido).toBe(false)
  const metade = roundTrip({
    ...cenario(),
    arquiteto: { cores: [{ id: 'capa', nome: '  Capa  ', cor: '#D9462E' }], lixo: 1 },
  }) as VectorBackgroundAsset
  expect(metade.arquiteto).toEqual({ cores: [{ id: 'capa', nome: 'Capa', cor: '#d9462e' }] })
  expect(metade.schema).toBe(PINTA_VECTOR_ARQUITETO_SCHEMA)
})

test('passo A: o gravador tira o trabalho do Arquiteto e o arquivo sai byte a byte como antes', () => {
  passoA()
  for (const base of [personagem(), cenario()]) {
    const asset = comTrabalho(base)
    // O leitor entende já (e o carimbo do que leu é o 3).
    expect((roundTrip(asset) as VectorSpriteAsset).arquiteto).toEqual(TRABALHO)
    // O gravador não escreve.
    const gravado = withPintaSchemaStamp(asset)
    expect('arquiteto' in gravado).toBe(false)
    expect('schema' in gravado).toBe(false)
    expect(assetToJson(asset)).toBe(assetToJson(base))
    expect(JSON.stringify(pintaAssetToWire(asset))).toBe(JSON.stringify(pintaAssetToWire(base)))
    expect(envelopeVersionFor([asset])).toBe(1)
    expect(galleryToPintaJson([asset])).toBe(galleryToPintaJson([base]))
  }
  // Com campos do Inventor, o arquivo sai no formato do Inventor (carimbo 2, envelope 11).
  const inventor = {
    ...comTrabalho(personagem()),
    credits: [{ id: 'c1', kind: 'mim' as const, text: 'Desenhei a capa.' }],
  }
  expect(withPintaSchemaStamp(inventor).schema).toBe(PINTA_VECTOR_INVENTOR_SCHEMA)
  expect(envelopeVersionFor([inventor])).toBe(11)
})

test('passo B: o gravador escreve o trabalho do Arquiteto com o carimbo 3', () => {
  passoB()
  const asset = comTrabalho(cenario())
  const gravado = withPintaSchemaStamp(asset)
  expect(gravado.arquiteto).toEqual(TRABALHO)
  expect(gravado.schema).toBe(PINTA_VECTOR_ARQUITETO_SCHEMA)
  const wire = pintaAssetToWire(asset) as Record<string, unknown>
  expect(wire.arquiteto).toEqual(TRABALHO)
  expect(wire.schema).toBe(3)
  // Tirar o trabalho tira o carimbo junto.
  const { arquiteto: _fora, ...sem } = gravado
  expect('schema' in withPintaSchemaStamp(sem)).toBe(false)
})

test('pixel: plano, registro, conferências e Arquiteto lidos; gravados só com FAIXA_NO_PIXEL', () => {
  const base = createPixelSpriteAsset({ name: 'heroi', frameSize: 8, now: 1 })
  const campos = {
    plan: [
      {
        id: 'p1',
        name: 'Andar',
        state: 'fazendo' as const,
        dependsOn: null,
        check: 'Volta ao começo',
        estimate: 2,
        took: null,
      },
    ],
    testLog: [
      {
        id: 't1',
        text: 'Some de noite?',
        status: 'aberta' as const,
        seen: '',
        checkId: 'visivel' as const,
        at: 5,
      },
    ],
    checks: { visivel: IMPRESSAO },
    arquiteto: structuredClone(TRABALHO),
  }
  const asset: PixelSpriteAsset = { ...base, ...campos }
  // O leitor entende nos dois passos.
  passoA()
  expect(roundTrip(asset)).toEqual(asset)
  // Passo A: o arquivo sai como antes (sem os campos e no envelope 1).
  expect(assetToJson(asset)).toBe(assetToJson(base))
  expect(envelopeVersionFor([asset])).toBe(1)
  // Com o crédito da foto (Inventor), o pixel continua no 11 e o crédito fica.
  const comCredito = {
    ...asset,
    credits: [{ id: 'c1', kind: 'reuso' as const, text: 'Foto do livro' }],
  }
  expect(envelopeVersionFor([comCredito])).toBe(11)
  expect((withPintaSchemaStamp(comCredito) as PixelSpriteAsset).credits).toEqual(comCredito.credits)
  expect('plan' in withPintaSchemaStamp(comCredito)).toBe(false)
  // Passo B: envelope 12 e ida e volta inteira.
  passoB()
  expect(envelopeVersionFor([asset])).toBe(12)
  const texto = assetToJson(asset)
  expect(JSON.parse(texto).version).toBe(12)
  expect(assetFromJson(texto).asset).toEqual(asset)
  // Cada campo sozinho já pede o 12; campo torto sai sozinho.
  for (const chave of ['plan', 'testLog', 'checks', 'arquiteto'] as const)
    expect(envelopeVersionFor([{ ...base, [chave]: campos[chave] }])).toBe(12)
  expect(roundTrip({ ...base, checks: { visivel: 'nao' }, arquiteto: { cores: 1 } })).toEqual(base)
  const fundo = createPixelBackgroundAsset({ name: 'fase', width: 8, height: 8, now: 1 })
  expect(roundTrip({ ...fundo, arquiteto: TRABALHO })).toEqual({ ...fundo, arquiteto: TRABALHO })
})

test('o retrato das versões nunca guarda o trabalho; voltar a uma versão não apaga decisões', () => {
  passoB()
  const asset = comTrabalho(personagem())
  const salvo = saveVectorVersion(asset, { name: 'Capa longa', now: 10, id: 'v1' })
  expect(salvo).not.toBeNull()
  expect(salvo?.versions?.[0]?.snapshot).not.toHaveProperty('arquiteto')
  const lido = roundTrip(salvo) as VectorSpriteAsset
  expect(lido.versions?.[0]?.snapshot).not.toHaveProperty('arquiteto')
  // Um retrato com `arquiteto` vindo de fora é limpo pelo leitor.
  const torto = structuredClone(salvo) as VectorSpriteAsset
  ;(torto.versions?.[0]?.snapshot as unknown as Record<string, unknown>).arquiteto = TRABALHO
  expect((roundTrip(torto) as VectorSpriteAsset).versions?.[0]?.snapshot).not.toHaveProperty(
    'arquiteto',
  )
  // Mexe nas decisões depois da versão e volta: as decisões de agora ficam.
  const depois: VectorSpriteAsset = {
    ...(salvo as VectorSpriteAsset),
    arquiteto: { ...TRABALHO, decisoes: [] },
  }
  const voltou = restoreVectorVersion(depois, 'v1', { now: 20, newId: 'v2' })
  expect(voltou?.arquiteto).toEqual({ ...TRABALHO, decisoes: [] })
})

test('as conferências ignoram o trabalho do Arquiteto (marcar não muda o desenho)', () => {
  passoB()
  const base = personagem()
  expect(conteudoParaConferir(comTrabalho(base))).toEqual(conteudoParaConferir(base))
})

test('o medidor do backup conta o dígito a mais dos envelopes 11 e 12', () => {
  passoB()
  const galerias = [
    [comTrabalho(cenario())],
    [
      createPixelSpriteAsset({ name: 'p', frameSize: 8, now: 1 }),
      {
        ...createPixelBackgroundAsset({ name: 'f', width: 8, height: 8, now: 1 }),
        credits: [{ id: 'c1', kind: 'reuso' as const, text: 'Foto' }],
      },
    ],
  ]
  for (const galeria of galerias) {
    const json = galleryToPintaJson(galeria)
    expect(galleryBackupByteLength(galeria)).toBe(new TextEncoder().encode(json).byteLength)
  }
})

test('o teto do envelope é um número só: o backup e o bloco de aula leem até 13 (Visionário)', () => {
  expect(MAX_PINTA_BACKUP_ENVELOPE_VERSION).toBe(13)
  expect(MAX_LESSON_GALLERY_VERSION).toBe(MAX_PINTA_BACKUP_ENVELOPE_VERSION)
  expect(canReadPintaBackupEnvelope(12)).toBe(true)
  expect(canReadPintaBackupEnvelope(13)).toBe(true)
  expect(canReadPintaBackupEnvelope(14)).toBe(false)
})
