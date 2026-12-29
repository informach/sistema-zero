import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/boot-check.mjs', import.meta.url))

/** Sobe o launcher como o CMD da imagem, sem nenhuma env do app: a validação recusa e sai. */
function boot(...args: string[]) {
  return bootWithEnv({}, ...args)
}

function bootWithEnv(environment: Record<string, string>, ...args: string[]) {
  const child = spawnSync('node', [script, ...args], {
    encoding: 'utf8',
    timeout: 10_000,
    windowsHide: true,
    env: {
      PATH: process.env.PATH,
      ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      NODE_ENV: 'production',
      ...environment,
    },
  })
  return { status: child.status, stderr: child.stderr }
}

/**
 * O fail-fast de produção dos apps do member-shell (Família, Kids e Escola) diz qual app recusou a
 * env. O nome vem do CMD do Dockerfile; sem ele, o nome histórico do Família.
 */
describe('boot-check: o nome do app na recusa', () => {
  test('a exigência do portão é um booleano; a chave continua sendo uma configuração separada', () => {
    const missing = bootWithEnv({ PARENT_GATE_REQUIRED: '1' })
    expect(missing.status).toBe(1)
    expect(missing.stderr.includes('PARENT_GATE_HMAC_SECRET com pelo menos 32 chars')).toBe(true)
    const supplied = bootWithEnv({
      PARENT_GATE_REQUIRED: '1',
      PARENT_GATE_HMAC_SECRET: 'chave-sintetica-do-teste-sem-servidor'.padEnd(40, 'x'),
    })
    expect(supplied.status).toBe(1)
    expect(supplied.stderr.includes('PARENT_GATE_HMAC_SECRET com pelo menos 32 chars')).toBe(false)
  })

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

test('a preparação do standalone carrega layouts e páginas sem executar os componentes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sz-boot-'))
  try {
    const launcher = join(dir, 'boot-check.mjs')
    copyFileSync(script, launcher)
    writeFileSync(
      join(dir, 'server.js'),
      `const assert = require('node:assert/strict')
      const load = globalThis[Symbol.for('@sistemazero/member-shell:preload')]
      globalThis.entries = []
      if (process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging') assert.equal(load, undefined)
      else load(process.env.AREA).then(() => {
        assert.deepEqual(globalThis.entries, ['layout', process.env.PAGE, 'layout', 'page', 'layout', process.env.EXTRA])
      })`,
    )
    for (const [area, page, extra] of [
      ['kids', 'trilhas/page', 'perfil/page'],
      ['familia', 'minha-familia/criancas/page', 'criar/page'],
    ] as const) {
      for (const entry of [page, 'page', extra]) {
        const file = join(dir, '.next/server/app/(app)', `${entry}.js`)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(
          file,
          `const component = (part) => [async () => {
            globalThis.entries.push(part)
            return { default() { throw Error('Não pode renderizar') } }
          }]
          const leaf = ['', {}, { page: component('${entry}') }]
          const loaderTree = ['', {children: leaf}, {layout: component('layout')}]
          module.exports = {routeModule:{userland:{loaderTree}}}`,
        )
      }
      for (const stage of ['production', 'staging']) {
        const result = spawnSync(
          'node',
          [launcher, `--app=@sistemazero/${area === 'kids' ? 'community-kids' : 'familia'}`],
          {
            encoding: 'utf8',
            env: {
              PATH: process.env.PATH,
              NODE_ENV: 'production',
              RAILWAY_ENVIRONMENT_NAME: stage,
              GATEWAY_URL: 'https://gateway.invalid',
              JWT_JWKS_URL: 'https://gateway.invalid/jwks',
              JWT_ISSUER: 'teste',
              JWT_AUDIENCE: 'teste',
              MEMBER_SHELL_HMAC_SECRET: 'teste-de-inicializacao',
              AREA: area,
              PAGE: page,
              EXTRA: extra,
            },
          },
        )
        expect(result.status, result.stderr).toBe(0)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
