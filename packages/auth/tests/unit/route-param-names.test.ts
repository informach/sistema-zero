import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * O roteador do Elysia (memoirist) só monta a árvore no PRIMEIRO pedido e falha quando o mesmo
 * trecho do caminho recebe nomes de parâmetro diferentes (`/auth/profiles/:id/...` e
 * `/auth/profiles/:profileId/...`). Com isso, o Auth sobe e TODO pedido quebra. Esta varredura
 * lê os caminhos de todas as rotas e recusa a divergência antes do deploy.
 */
const dir = path.join(import.meta.dir, '../../src/interfaces/http/routes')
const METHOD = /\.(?:get|post|put|patch|delete|all)\(\s*'([^']+)'/g
const PREFIX = /new Elysia\(\{\s*prefix:\s*'([^']+)'/

function routePaths() {
  const paths: { file: string; path: string }[] = []
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.ts'))) {
    const source = readFileSync(path.join(dir, file), 'utf8'),
      prefix = PREFIX.exec(source)?.[1] ?? ''
    for (const match of source.matchAll(METHOD)) {
      const value = match[1]
      if (!value?.startsWith('/')) continue
      paths.push({ file, path: `${prefix}${value}` })
    }
  }
  return paths
}

test('a varredura encontra as rotas do Auth', () => {
  const paths = routePaths().map((item) => item.path)
  expect(paths).toContain('/auth/profiles/:id/select')
  expect(paths.length).toBeGreaterThan(50)
})

test('nenhum trecho do caminho tem dois nomes de parâmetro', () => {
  const seen = new Map<string, { name: string; where: string }>(),
    conflicts: string[] = []
  for (const { file, path: route } of routePaths()) {
    const segments = route.split('/')
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i] ?? ''
      if (!segment.startsWith(':')) continue
      const key = segments.slice(0, i).join('/'),
        name = segment.slice(1),
        previous = seen.get(key)
      if (!previous) seen.set(key, { name, where: `${file} ${route}` })
      else if (previous.name !== name)
        conflicts.push(`${file} ${route} usa :${name}; ${previous.where} usa :${previous.name}`)
    }
  }
  expect(conflicts).toEqual([])
})
