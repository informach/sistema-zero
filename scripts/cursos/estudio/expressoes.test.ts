import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { comRostos, emOrdem, rostos, silencios } from './expressoes'
import { art, read } from './kit'

test('Todo o elenco tem as sete expressões, com a pele e o lábio do próprio personagem', () => {
  const nomes = JSON.parse(read(join(art, 'prototipos.json')))
    .assets.map((a: { id: string }) => a.id)
    .filter((s: string) => s !== 'zappy')
  for (const nome of nomes) {
    const svg = comRostos(read(join(art, 'prototipos', nome + '.svg')), nome, Object.keys(rostos))
    for (const pose of Object.keys(rostos))
      expect(svg.includes(`data-part="${pose}"`), nome + ' ' + pose).toBe(true)
    expect(svg.includes('data-part="cara-triste-palpebra"'), nome).toBe(true)
  }
})
test('Sem expressão no vídeo, o desenho do personagem não muda', () => {
  expect(comRostos('<svg/>', 'helena', ['escuta', 'palma'])).toBe('<svg/>')
})
test('Duas expressões seguidas emendam sem voltar ao sorriso', () => {
  const [triste, brava] = emOrdem([
    { at: 2, pose: 'cara-brava', seconds: 1 },
    { at: 1, pose: 'cara-triste', seconds: 0.8 },
    { at: 1.2, pose: 'palma' },
  ])
  expect(triste).toMatchObject({ pose: 'cara-triste', end: 2, emenda: true })
  expect(brava).toMatchObject({ pose: 'cara-brava', end: 3, emenda: false })
  expect(() =>
    emOrdem([
      { at: 1, pose: 'cara-triste', seconds: 1 },
      { at: 1.1, pose: 'cara-brava', seconds: 1 },
    ]),
  ).toThrow('Duas expressões')
})
test('A boca da expressão só aparece quando o personagem não está falando, salvo pedido', () => {
  const fala = [{ from: 1.5, to: 2 }]
  expect(silencios({ at: 1, end: 3 }, fala)).toEqual([
    [1, 1.5],
    [2, 3],
  ])
  expect(silencios({ at: 1, end: 3, boca: 0.4 }, fala)).toEqual([[1.4, 3]])
})
