import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { arteDoCurso, miniaturaDaFaisca } from '../../src/components/kids/curso/capa'

test('as três matérias têm capa nas sete faixas e preservam a arte do curso', () => {
  for (const faixa of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ] as const) {
    const artes = new Set()
    for (const area of ['matematica', 'computacao', 'educacao-financeira']) {
      const imagem = arteDoCurso(faixa, area, null)
      expect(imagem).toBeTruthy()
      expect(existsSync(join(import.meta.dir, '../../public', imagem ?? 'nao-encontrada'))).toBe(
        true,
      )
      expect(arteDoCurso(faixa, area, '/minha.webp')).toBe('/minha.webp')
      artes.add(imagem)
    }
    expect(artes.size).toBe(3)
  }
  expect(arteDoCurso('inventor', 'outra', null)).toBeNull()
})

test('a miniatura com texto só aparece na aula e matéria correspondentes', () => {
  expect(miniaturaDaFaisca(' Quem vem depois? ', 'computacao')).toBe(
    '/ilustra/cursos/computacao-faisca-1.webp',
  )
  expect(miniaturaDaFaisca('Quem vem depois?', 'matematica')).toBeNull()
  expect(miniaturaDaFaisca('Outra aula', 'computacao')).toBeNull()
})
