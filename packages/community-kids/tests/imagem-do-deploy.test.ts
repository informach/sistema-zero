import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const kids = resolve(import.meta.dirname, '..')

// O `.dockerignore` deixa `tests`, `qa` e `e2e-*` fora da imagem, e o `next build` confere os tipos
// de tudo o que sobra. Um import dessas pastas passa no CI, onde elas existem, e derruba o deploy.
test('o que vai para a imagem não importa de tests, qa nem e2e', async () => {
  const fora = /(?:^|\/)(?:tests|__tests__|qa|e2e(?:-[^/]*)?)\//
  const nomes: string[] = []
  for await (const nome of new Bun.Glob('{src,scripts}/**/*.{ts,tsx,mjs}').scan(kids))
    nomes.push(nome.replaceAll('\\', '/'))
  const erros = await Promise.all(
    nomes
      .filter((nome) => !fora.test(nome) && !/\.(?:test|spec|cases)\./.test(nome))
      .map(async (nome) => {
        const texto = await readFile(resolve(kids, nome), 'utf8')
        return [...texto.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)]
          .map(([, de = '']) => de)
          .filter((de) => /^(?:\.|@\/)/.test(de) && fora.test(de))
          .map((de) => `${nome}: ${de}`)
      }),
  )
  expect(nomes.length).toBeGreaterThan(500)
  expect(erros.flat()).toEqual([])
}, 30_000)
