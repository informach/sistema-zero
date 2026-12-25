import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const kids = resolve(import.meta.dirname, '..')

// O `.dockerignore` deixa `tests`, `qa` e `e2e-*` fora da imagem, e o `next build` confere os tipos
// de tudo o que sobra. Um import dessas pastas passa no CI, onde elas existem, e derruba o deploy.
test('o que vai para a imagem não importa de tests, qa nem e2e', async () => {
  const fora = /(?:^|\/)(?:tests|__tests__|qa|e2e(?:-[^/]*)?)\//
  const erros: string[] = []
  for await (const nome of new Bun.Glob('{src,scripts}/**/*.{ts,tsx,mjs}').scan(kids)) {
    const arquivo = nome.replaceAll('\\', '/')
    if (fora.test(arquivo) || /\.(?:test|spec|cases)\./.test(arquivo)) continue
    const texto = await readFile(resolve(kids, nome), 'utf8')
    for (const [, de = ''] of texto.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g))
      if (/^(?:\.|@\/)/.test(de) && fora.test(de)) erros.push(`${arquivo}: ${de}`)
  }
  expect(erros).toEqual([])
})
