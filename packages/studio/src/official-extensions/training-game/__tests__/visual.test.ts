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
