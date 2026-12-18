import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { falaDaRodada } from '../src/components/activity-library/games/faisca-fala'

test('o balão e a leitura dos jogos publicados usam a mesma pergunta em primeira pessoa', () => {
  const anterior =
    'O Zappy diz: a fila de cima é mais comprida, então tem mais crianças. Ligue os pares e mostre se ele acertou.'
  const atual =
    'A fila de cima é mais comprida, então tem mais crianças. Acertei? Ligue os pares para conferir.'
  expect(falaDaRodada(anterior)).toBe(atual)
  expect(falaDaRodada(atual)).toBe(atual)
  expect(
    falaDaRodada(
      'O Zappy diz: achei todas as fotos diferentes! Tire as fotos que faltam no álbum dele.',
    ),
  ).toBe('Achei todas as fotos diferentes! Acertei? Tire as fotos que faltam no meu álbum.')
  expect(falaDaRodada('Ligue os pares.')).toBe('Ligue os pares.')
})

// HappyDOM só no processo filho, como nos outros jogos da Faísca.
test('Avançado, jogos 01–04: as 12 rodadas jogam só com toques, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/faisca-av-a-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 40_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b12 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 45_000)
