import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { perguntaDeOnde } from './perguntar-onde'

test('a pergunta dita lista as escolhas, com "Outro jogo" só quando ele aparece', () => {
  expect(perguntaDeOnde(false)).toBe('Onde vai ser o seu jogo? No palco ou Na mesa 3D?')
  expect(perguntaDeOnde(true)).toBe('Onde vai ser o seu jogo? No palco, Na mesa 3D ou Outro jogo?')
})

test('a galeria não traz de cara os jogos prontos nem o palco de jogar', () => {
  const importados = (arquivo: string) =>
    [
      ...readFileSync(join(import.meta.dir, arquivo), 'utf8').matchAll(
        /^import (?!type)[^;]*?from '([^']+)'/gm,
      ),
    ].map((achado) => achado[1] as string)
  const galeria = importados('galeria-de-jogos.tsx')
  expect(galeria).toContain('./figuras')
  for (const pesado of ['./comecar-um-jogo', './jogos-prontos', './jogar'])
    expect(galeria).not.toContain(pesado)
  expect(importados('perguntar-onde.ts')).toEqual(['../../core/deviceSpeech'])
})
