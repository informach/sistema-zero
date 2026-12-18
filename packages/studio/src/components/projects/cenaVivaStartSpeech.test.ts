import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cenaVivaStartQuestionSpeech } from './cenaVivaStartSpeech'

test('a pergunta dita lista as escolhas, com "Outro jogo" só quando ele aparece', () => {
  expect(cenaVivaStartQuestionSpeech(false)).toBe(
    'Onde vai ser o seu jogo? No palco ou Na mesa 3D?',
  )
  expect(cenaVivaStartQuestionSpeech(true)).toBe(
    'Onde vai ser o seu jogo? No palco, Na mesa 3D ou Outro jogo?',
  )
})

test('a janela da nova criação é leve: nada do catálogo, do codec nem da IR da Cena Viva', () => {
  const read = (path: string) => readFileSync(join(import.meta.dir, path), 'utf8')
  const imports = (source: string) =>
    [...source.matchAll(/from '([^']+)'/g)].map((match) => match[1] as string)
  const dialog = imports(read('CenaVivaStartDialog.tsx'))
  expect(dialog.filter((path) => path.includes('cena-viva/'))).toEqual([
    '../../official-extensions/cena-viva/art',
    '../../official-extensions/cena-viva/stageGrid',
  ])
  // As duas folhas não importam nada além da arte pura do core (desde 15/12/2026 as artes moram
  // em `@sistemazero/core/cena-art`, que o Pensa também lê; ela também não importa nada).
  expect(imports(read('../../official-extensions/cena-viva/stageGrid.ts'))).toEqual([
    '@sistemazero/core/cena-art/defaults',
  ])
  expect(imports(read('../../../../core/src/cena-art/defaults.ts'))).toEqual([])
  // O Zappy da figura (16/12/2026): só o desenho, sem o material do projeto (`zappy.ts`).
  expect(imports(read('../../official-extensions/cena-viva/zappyArt.ts'))).toEqual([])
  expect(imports(read('../../official-extensions/cena-viva/art.ts'))).toEqual([
    '@sistemazero/core/cena-art',
    './zappyArt',
  ])
  expect(imports(read('../../../../core/src/cena-art/index.ts'))).toEqual([])
  expect(imports(read('cenaVivaStartSpeech.ts'))).toEqual(['../../core/deviceSpeech'])
})
