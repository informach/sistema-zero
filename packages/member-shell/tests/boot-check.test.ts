import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/boot-check.mjs', import.meta.url))

/** Sobe o launcher como o CMD da imagem, sem nenhuma env do app: a validação recusa e sai. */
function boot(...args: string[]) {
  const child = spawnSync('node', [script, ...args], {
    encoding: 'utf8',
    timeout: 10_000,
    windowsHide: true,
    env: {
      PATH: process.env.PATH,
      ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      NODE_ENV: 'production',
    },
  })
  return { status: child.status, stderr: child.stderr }
}

/**
 * O fail-fast de produção dos apps do member-shell (Família, Kids e Escola) diz qual app recusou a
 * env. O nome vem do CMD do Dockerfile; sem ele, o nome histórico do Família.
 */
describe('boot-check: o nome do app na recusa', () => {
  test('o Escola se identifica pelo argumento do CMD', () => {
    const result = boot('--app=@sistemazero/escola')
    expect(result.status).toBe(1)
    expect(result.stderr.startsWith('@sistemazero/escola: env de boot inválida')).toBe(true)
  })

  test('sem o argumento, ou com um nome fora do formato, a saída do Família não muda', () => {
    for (const args of [[], ['--app=@sistemazero/familia'], ['--app=qualquer coisa; rm -rf /']]) {
      const result = boot(...args)
      expect(result.status).toBe(1)
      expect(result.stderr.startsWith('@sistemazero/familia: env de boot inválida')).toBe(true)
    }
  })

  test('cada Dockerfile passa o próprio nome ao launcher', () => {
    for (const app of ['familia', 'escola']) {
      const dockerfile = readFileSync(new URL(`../../${app}/Dockerfile`, import.meta.url), 'utf8')
      expect(dockerfile).toContain(
        `CMD ["node","scripts/release/start.mjs","packages/${app}/boot-check.mjs","--app=@sistemazero/${app}"]`,
      )
    }
  })
})
