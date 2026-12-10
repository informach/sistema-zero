import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

test('leituras dos três apps conservam a entrada leve do shell', () => {
  const repository = resolve(import.meta.dirname, '../..')
  const compilers = {
    ts: new Bun.Transpiler({ loader: 'ts' }),
    tsx: new Bun.Transpiler({ loader: 'tsx' }),
  }
  const violations: string[] = []
  for (const app of ['familia', 'community-kids', 'escola']) {
    const directory = join(repository, 'packages', app, 'src')
    let inspected = 0
    const visit = (folder: string) => {
      for (const item of readdirSync(folder, { withFileTypes: true })) {
        const path = join(folder, item.name)
        if (item.isDirectory()) {
          visit(path)
          continue
        }
        if (!/\.tsx?$/.test(path)) continue
        inspected++
        const compiler = path.endsWith('.tsx') ? compilers.tsx : compilers.ts
        const code = compiler.transformSync(readFileSync(path, 'utf8'))
        const fullShell = compiler
          .scanImports(code)
          .some(({ path: imported }) =>
            ['@/server/shell', './shell', '@sistemazero/member-shell'].includes(imported),
          )
        const local = relative(directory, path).replaceAll('\\', '/')
        if (
          fullShell &&
          local !== 'server/shell.ts' &&
          !/\bshell(?:\.|\?\.)(?:routes|media)\b/.test(code)
        )
          violations.push(`${app}/${local}`)
      }
    }
    visit(directory)
    expect(inspected).toBeGreaterThan(0)
  }
  expect(violations).toEqual([])
})
