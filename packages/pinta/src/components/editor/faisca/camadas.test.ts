/**
 * As camadas do Construtor (`camadas.ts`): a lista que o desenho mostra (as guardadas e os grupos
 * sem nome), e cada ação valendo para TODOS os quadros de TODAS as animações num desenho novo, ou
 * o MESMO desenho quando ela não se aplica.
 */
import { describe, expect, test } from 'bun:test'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
} from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import {
  acaoNasCamadas,
  CAMADAS_MAX,
  camadasDoDesenho,
  ordenarQuadro,
  quadrosDoDesenho,
} from './camadas'

function forma(id: string, grupo?: string): VectorShape {
  const rect = { ...makeRect({ x: 0, y: 0 }, { x: 10, y: 10 }, DEFAULT_STYLE), id }
  return grupo ? ({ ...rect, groupId: grupo } as VectorShape) : rect
}

function cenario(shapes: VectorShape[], extra: Partial<VectorBackgroundAsset> = {}) {
  return {
    ...createVectorBackgroundAsset({ name: 'quarto', width: 480, height: 360 }),
    shapes,
    ...extra,
  } as VectorBackgroundAsset
}

/** Um personagem com duas animações: a primeira com dois quadros, a segunda com um. */
function personagem(): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'heroi', frameSize: 64 })
  const [base] = asset.animations
  if (!base) throw new Error('sem animação')
  return {
    ...asset,
    animations: [
      {
        ...base,
        id: 'andar',
        frames: [
          [forma('a1', 'corpo'), forma('b1', 'capa')],
          [forma('a2', 'corpo'), forma('b2', 'capa')],
        ],
      },
      {
        ...base,
        id: 'pular',
        name: 'pular',
        frames: [[forma('a3', 'corpo'), forma('b3', 'capa'), forma('solta')]],
      },
    ],
  }
}

describe('a lista das camadas', () => {
  test('desenho sem vectorLayers: uma linha por grupo, com o nome automático', () => {
    const linhas = camadasDoDesenho(personagem())
    expect(linhas.map((l) => [l.id, l.name, l.semNome, l.guardada])).toEqual([
      ['corpo', 'Camada 1', true, false],
      ['capa', 'Camada 2', true, false],
    ])
  })

  test('as guardadas vêm primeiro, na ordem delas, e os grupos novos depois', () => {
    const asset = cenario([forma('x', 'fundo'), forma('y', 'copia')], {
      vectorLayers: [
        { id: 'fundo', name: 'Fundo', locked: true },
        { id: 'vazia', name: 'Sombra' },
      ],
    })
    const linhas = camadasDoDesenho(asset)
    expect(linhas.map((l) => [l.id, l.name, l.locked, l.guardada])).toEqual([
      ['fundo', 'Fundo', true, true],
      ['vazia', 'Sombra', false, true],
      ['copia', 'Camada 3', false, false],
    ])
  })

  test('abrir não grava nada: a lista só é escrita por uma ação', () => {
    const asset = personagem()
    camadasDoDesenho(asset)
    expect(asset.vectorLayers).toBeUndefined()
  })
})

describe('as ações valem para todos os quadros, num desenho novo', () => {
  test('nome: grava a lista inteira (as automáticas junto) sem mexer nas formas', () => {
    const asset = personagem()
    const next = acaoNasCamadas(asset, { tipo: 'nome', id: 'capa', nome: '  Capa vermelha  ' })
    expect(next).not.toBe(asset)
    expect(next.vectorLayers).toEqual([
      { id: 'corpo', name: 'Camada 1' },
      { id: 'capa', name: 'Capa vermelha' },
    ])
    expect(next.animations).toBe(asset.animations)
    // Vazio ou igual: o mesmo desenho.
    expect(acaoNasCamadas(next, { tipo: 'nome', id: 'capa', nome: '   ' })).toBe(next)
    expect(acaoNasCamadas(next, { tipo: 'nome', id: 'capa', nome: 'Capa vermelha' })).toBe(next)
  })

  test('olho: esconde a camada em todos os quadros e mostrar tira a chave', () => {
    const escondida = acaoNasCamadas(personagem(), { tipo: 'olho', id: 'capa' })
    const capas = quadrosDoDesenho(escondida).flatMap((f) => f.filter((s) => s.groupId === 'capa'))
    expect(capas).toHaveLength(3)
    expect(capas.every((s) => s.hidden === true)).toBe(true)
    expect(camadasDoDesenho(escondida).find((l) => l.id === 'capa')?.hidden).toBe(true)
    const visivel = acaoNasCamadas(escondida, { tipo: 'olho', id: 'capa' })
    expect(
      quadrosDoDesenho(visivel)
        .flat()
        .some((s) => 'hidden' in s),
    ).toBe(false)
  })

  test('cadeado: trava as formas de todos os quadros e a lista; não tira a travada', () => {
    const travada = acaoNasCamadas(personagem(), { tipo: 'cadeado', id: 'corpo' })
    const corpos = quadrosDoDesenho(travada).flatMap((f) => f.filter((s) => s.groupId === 'corpo'))
    expect(corpos.every((s) => s.locked === true)).toBe(true)
    expect(travada.vectorLayers?.[0]).toEqual({ id: 'corpo', name: 'Camada 1', locked: true })
    expect(acaoNasCamadas(travada, { tipo: 'tirar', id: 'corpo' })).toBe(travada)
    const solta = acaoNasCamadas(travada, { tipo: 'cadeado', id: 'corpo' })
    expect(
      quadrosDoDesenho(solta)
        .flat()
        .some((s) => 'locked' in s),
    ).toBe(false)
    expect(solta.vectorLayers?.[0]).toEqual({ id: 'corpo', name: 'Camada 1' })
  })

  test('ordem: subir a de trás reordena todos os quadros; a solta fica no lugar dela', () => {
    const asset = personagem()
    const next = acaoNasCamadas(asset, { tipo: 'ordem', id: 'corpo', passo: 1 })
    expect(next.vectorLayers?.map((l) => l.id)).toEqual(['capa', 'corpo'])
    expect(quadrosDoDesenho(next).map((f) => f.map((s) => s.id))).toEqual([
      ['b1', 'a1'],
      ['b2', 'a2'],
      ['b3', 'a3', 'solta'],
    ])
    // A de cima não sobe mais; a de baixo não desce mais.
    expect(acaoNasCamadas(next, { tipo: 'ordem', id: 'corpo', passo: 1 })).toBe(next)
    expect(acaoNasCamadas(next, { tipo: 'ordem', id: 'capa', passo: -1 })).toBe(next)
  })

  test('tirar: some de todos os quadros e da lista; a única fica', () => {
    const next = acaoNasCamadas(personagem(), { tipo: 'tirar', id: 'capa' })
    expect(quadrosDoDesenho(next).map((f) => f.map((s) => s.id))).toEqual([
      ['a1'],
      ['a2'],
      ['a3', 'solta'],
    ])
    expect(next.vectorLayers).toEqual([{ id: 'corpo', name: 'Camada 1' }])
    expect(acaoNasCamadas(next, { tipo: 'tirar', id: 'corpo' })).toBe(next)
  })

  test('nova: entra em cima de todas, até seis', () => {
    let asset = cenario([])
    for (let n = 1; n <= CAMADAS_MAX; n += 1)
      asset = acaoNasCamadas(asset, { tipo: 'nova', id: `c${n}` })
    expect(asset.vectorLayers?.map((l) => l.name)).toEqual([
      'Camada 1',
      'Camada 2',
      'Camada 3',
      'Camada 4',
      'Camada 5',
      'Camada 6',
    ])
    expect(acaoNasCamadas(asset, { tipo: 'nova', id: 'c7' })).toBe(asset)
  })

  test('camada que não existe: o mesmo desenho', () => {
    const asset = personagem()
    expect(acaoNasCamadas(asset, { tipo: 'olho', id: 'nada' })).toBe(asset)
  })
})

test('ordenarQuadro devolve o mesmo quadro quando a ordem já está certa', () => {
  const frame = [forma('a', 'x'), forma('b', 'y')]
  expect(ordenarQuadro(frame, ['x', 'y'])).toBe(frame)
  expect(ordenarQuadro(frame, ['y', 'x']).map((s) => s.id)).toEqual(['b', 'a'])
})
