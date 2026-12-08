/**
 * Virada, lote V7a (o CI da combinação): `order by 1 collate "C"` não é a primeira coluna, é a
 * expressão `1 collate "C"`, e o Postgres recusa (collations are not supported by type integer).
 * Dentro de `withPrivateLearningStorage` o erro vira "indisponível" e esconde a causa: a impressão
 * nativa da ativação caiu assim. O SQL do Members ordena pela expressão, nunca por um número com
 * collate.
 */
import { expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(ts|sql)$/.test(name) ? [path] : []
  })
}

test('nenhum ORDER BY por número de coluna com collate no SQL do Members', () => {
  const ordinal = /order\s+by\s+[\d\s,]*\d+\s+collate\b/i
  const offenders = files(join(import.meta.dir, '../../src'))
    .flatMap((path) =>
      readFileSync(path, 'utf8')
        .split('\n')
        .map((line, index) => ({ path, line: index + 1, text: line })),
    )
    .filter((entry) => ordinal.test(entry.text))
    .map((entry) => `${entry.path}:${entry.line}`)
  expect(offenders).toEqual([])
})
