import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { creatorGalleryLook } from './band-visual'
import {
  CreatorPedagogicalPresentationSchema,
  creatorBandArquitetoMais,
  creatorBandDeProjeto,
  creatorBandIsConstrutor,
  creatorBandIsInventor,
  creatorBandLayout,
  creatorBandVisual,
  creatorPedagogicalPresentation,
  PEDAGOGICAL_CREATOR_TOOLS,
  partitionCreatorActions,
} from './pedagogical-presentation'

describe('apresentação pedagógica das quatro ferramentas', () => {
  test('o instrumento selecionado continua alcançável sem conceder comandos', () => {
    const p = creatorPedagogicalPresentation('pinta', 'faisca')
    expect(partitionCreatorActions(p, ['pencil', 'select', 'line', 'line'], 'line')).toEqual({
      primary: ['pencil', 'line'],
      additional: ['select'],
    })
    expect(partitionCreatorActions(p, [], 'line')).toEqual({ primary: [], additional: [] })
  })
  test('faixa desconhecida conserva simplicidade sem inventar uma faixa', () => {
    const p = creatorPedagogicalPresentation('molda', null)
    expect(p.band).toBeNull()
    expect(p.supports.largeControls).toBe(true)
    expect(p.supports.narration).toBe(false)
  })
  test('apoios explícitos valem também para adulto e não mudam as operações', () => {
    const before = creatorPedagogicalPresentation('studio', 'realizador')
    const after = creatorPedagogicalPresentation('studio', 'realizador', {
      largeControls: true,
      reducedMotion: true,
      narration: true,
    })
    expect(after.primaryActions).toEqual(before.primaryActions)
    expect(after.supports.largeControls).toBe(true)
    expect(after.supports.reducedMotion).toBe(true)
    expect(Object.isFrozen(after.supports)).toBe(true)
  })
  test('Realizador começa com as oficinas completas e conserva o Pensa redesenhado', () => {
    for (const tool of PEDAGOGICAL_CREATOR_TOOLS) {
      expect(creatorPedagogicalPresentation(tool, 'realizador').detail).toBe(
        tool === 'pensa' ? 'initial' : 'expanded',
      )
      expect(creatorPedagogicalPresentation(tool, 'realizador', {}, 'initial').detail).toBe(
        'initial',
      )
      for (const band of AGE_BANDS.filter((entry) => entry !== 'realizador')) {
        expect(creatorPedagogicalPresentation(tool, band).detail).toBe('initial')
      }
    }
  })
  for (const tool of PEDAGOGICAL_CREATOR_TOOLS) {
    for (const band of AGE_BANDS) {
      test(`${tool}/${band}: contrato válido, isolado e sem tokens visuais`, () => {
        const first = creatorPedagogicalPresentation(tool, band)
        expect(CreatorPedagogicalPresentationSchema.safeParse(first).success).toBe(true)
        expect(Object.isFrozen(first.primaryActions)).toBe(true)
        expect(new Set(first.primaryActions).size).toBe(first.primaryActions.length)
        expect(first.additionalActions.some((id) => first.primaryActions.includes(id))).toBe(false)
        expect(first.supports.words).toBe(true)
        expect(first.supports.narration).toBe(false)
        expect(creatorPedagogicalPresentation(tool, band)).toEqual(first)
        expect(
          CreatorPedagogicalPresentationSchema.safeParse({ ...first, tokens: {} }).success,
        ).toBe(false)
      })
    }
  }
})

test('o jeito de tela próprio vale só para a Faísca e o Explorador', () => {
  expect(creatorBandLayout('faisca')).toBe('faisca')
  expect(creatorBandLayout('explorador')).toBe('explorador')
  expect(creatorBandLayout('construtor')).toBeNull()
  expect(creatorBandLayout('realizador')).toBeNull()
  expect(creatorBandLayout(null)).toBeNull()
  expect(creatorBandLayout(undefined)).toBeNull()
})

test('o Construtor tem a pergunta própria e não o jeito das faixas pequenas', () => {
  expect(creatorBandIsConstrutor('construtor')).toBe(true)
  expect(creatorBandIsConstrutor('explorador')).toBe(false)
  expect(creatorBandIsConstrutor('inventor')).toBe(false)
  expect(creatorBandIsConstrutor(null)).toBe(false)
  expect(creatorBandLayout('construtor')).toBeNull()
})

test('o Inventor tem a pergunta própria e recebe o jeito de projeto do Construtor', () => {
  expect(creatorBandIsInventor('inventor')).toBe(true)
  expect(creatorBandIsInventor('construtor')).toBe(false)
  expect(creatorBandIsInventor(null)).toBe(false)
  expect(creatorBandLayout('inventor')).toBeNull()
  expect(creatorBandDeProjeto('construtor')).toBe(true)
  expect(creatorBandDeProjeto('inventor')).toBe(true)
  expect(creatorBandDeProjeto('explorador')).toBe(false)
  expect(creatorBandDeProjeto('arquiteto')).toBe(false)
  expect(creatorBandDeProjeto(undefined)).toBe(false)
})

test('Arquiteto, Visionário e Realizador ganham a janela "Trazer materiais"', () => {
  expect(creatorBandArquitetoMais('arquiteto')).toBe(true)
  expect(creatorBandArquitetoMais('visionario')).toBe(true)
  expect(creatorBandArquitetoMais('realizador')).toBe(true)
  expect(creatorBandArquitetoMais('inventor')).toBe(false)
  expect(creatorBandArquitetoMais(null)).toBe(false)
  expect(creatorBandArquitetoMais(undefined)).toBe(false)
})

test('a tela inicial das ferramentas tem apresentação própria até o Construtor', () => {
  expect(creatorBandVisual('faisca')).toBe('faisca')
  expect(creatorBandVisual('explorador')).toBe('explorador')
  expect(creatorBandVisual('construtor')).toBe('construtor')
  // O Inventor usa a galeria do Construtor.
  expect(creatorBandVisual('inventor')).toBe('construtor')
  for (const band of AGE_BANDS.filter(
    (b) => b !== 'faisca' && b !== 'explorador' && b !== 'construtor' && b !== 'inventor',
  )) {
    expect(creatorBandVisual(band)).toBeNull()
  }
  expect(creatorBandVisual(null)).toBeNull()
  expect(creatorBandVisual(undefined)).toBeNull()
  // O trilho do Pinta/Molda não muda por causa da galeria.
  expect(creatorBandLayout('construtor')).toBeNull()
})

test('a galeria tem um desenho em cada uma das 7 faixas (e nenhum sem faixa)', () => {
  expect(AGE_BANDS.map((band) => creatorGalleryLook(band))).toEqual([
    'faisca',
    'explorador',
    'construtor',
    'construtor',
    'arquiteto',
    'visionario',
    'realizador',
  ])
  expect(creatorGalleryLook(null)).toBeNull()
  expect(creatorGalleryLook(undefined)).toBeNull()
})
