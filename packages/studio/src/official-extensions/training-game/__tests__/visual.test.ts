import { expect, test } from 'bun:test'
import { trainingEngine } from '../runtime'

type Lookup = { id?: string; size: number; colour?: string; project?: string }
test('Nomes inteiros e artes pessoais têm precedência', () => {
  const shell = { __SZGAME_ASSETS: { 'Mochila pequena': 'data:image/png,abc' } } as {
    __SZGAME_ASSETS: Record<string, string>
    __szTreinoInternals?: { ART: { pieceName: (value: string) => Lookup } }
  }
  new Function('window', trainingEngine())(shell)
  const find = shell.__szTreinoInternals!.ART.pieceName
  expect(find('MÁLAS grandes').id).toBe('viagem')
  expect(find('malinha vermelha')).toMatchObject({ id: 'viagem', colour: '#eb524b' })
  expect(find('mala pequenininha').size).toBe(0.56)
  expect(find('Mochila pequena').project).toBe('Mochila pequena')
  expect(find('aviões de papel').id).toBe('aviaopapel')
  expect(find('avião').id).toBe('aviao')
  expect(find('mochilas pequenas').size).toBe(0.56)
  for (const word of ['malabarismo', 'bota', 'manga', 'banco', '12'])
    expect(find(word).id).toBeUndefined()
})

test('Os 24 desenhos comuns são do Estúdio. Nome, cor e tamanho são independentes', () => {
  const shell = {} as { __szTreinoInternals: { ART: { pieceName: (value: string) => Lookup } } }
  new Function('window', trainingEngine())(shell)
  const find = shell.__szTreinoInternals.ART.pieceName
  for (const name of 'banana maçã laranja uva morango melancia abacaxi pera vaca porco galinha pato ovelha coelho sapo macaco pão leite queijo bolo pizza sorvete cenoura milho'.split(
    ' ',
  )) {
    const id = name.normalize('NFD').replace(/[^a-z]/g, '')
    expect(find(name)).toMatchObject({ id, size: 0.82 })
    expect(find(name === 'pão' ? 'PÃES' : name + 's').id).toBe(id)
  }
  for (const name of ['passarinho', 'cozinha', 'galinhas']) expect(find(name).size).toBe(0.82)
  for (const [name, id] of Object.entries({
    malinha: 'viagem',
    carrinho: 'carro',
    ratinho: 'ratinho',
    vaquinha: 'vaca',
    porquinho: 'porco',
    macaquinho: 'macaco',
  }))
    expect(find(name)).toMatchObject({ id, size: 0.56 })
  expect(find('laranja grande')).toMatchObject({ id: 'laranja', size: 1, colour: '' })
  expect(find('mala laranja')).toMatchObject({ id: 'viagem', colour: '#ff9449' })
  for (const name of ['suco de laranja', 'bolo de laranja']) {
    expect(find(name).id).toBeUndefined()
    expect(find(name).colour).toBeFalsy()
  }
  for (const name of [
    'cacho de uva',
    'cacho de banana',
    'fatia de melancia',
    'fatia de pizza',
    'pedaço de bolo',
    'pedaço de queijo',
    'caixa de leite',
    'copo de leite',
    'pão francês',
    'espiga de milho',
  ])
    expect(find(name).id).toBeDefined()
})
