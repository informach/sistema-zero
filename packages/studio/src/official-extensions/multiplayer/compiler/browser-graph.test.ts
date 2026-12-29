import { describe, expect, it } from 'bun:test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

/**
 * Decisão de 06/12/2026: as regras dos motores JavaScript são compiladas no navegador do editor.
 * O grafo de imports do compilador (com os pacotes do monorepo) não pode alcançar módulos do Node
 * nem o parser Python do servidor, que abre um processo CPython.
 */
const studio = resolve(import.meta.dir, '../../../..')
const packages = resolve(studio, '..')
const transpilers = {
  ts: new Bun.Transpiler({ loader: 'ts' }),
  tsx: new Bun.Transpiler({ loader: 'tsx' }),
}

function asFile(path: string) {
  for (const candidate of [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`])
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  return undefined
}
function packageOf(file: string) {
  const match = file.match(/^(.*[\\/]packages[\\/][^\\/]+)/)
  return match?.[1]
}
function resolveSpecifier(specifier: string, from: string): string | undefined {
  if (specifier.startsWith('.')) return asFile(resolve(dirname(from), specifier))
  if (specifier.startsWith('#')) {
    const root = packageOf(from)
    if (!root) return undefined
    const target = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).imports?.[
      specifier
    ]
    return target ? asFile(resolve(root, target)) : undefined
  }
  const match = specifier.match(/^@sistemazero\/([^/]+)(\/.*)?$/)
  if (!match) return undefined
  const root = resolve(packages, match[1]!)
  const exportsMap = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).exports ?? {}
  const target = exportsMap[match[2] ? `.${match[2]}` : '.']
  return typeof target === 'string' ? asFile(resolve(root, target)) : undefined
}

function walk(entry: string) {
  const seen = new Set<string>()
  const nodeImports: string[] = []
  const nodeGlobals: string[] = []
  const stack = [entry]
  while (stack.length) {
    const file = stack.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    const loader = file.endsWith('.tsx') ? 'tsx' : file.endsWith('.ts') ? 'ts' : null
    // JSON e outros dados importados não trazem código; o scanImports já ignora imports só de tipo.
    if (!loader) continue
    const text = readFileSync(file, 'utf8')
    // Globais do Node não aparecem como import: `Buffer` e `process` quebram só no navegador.
    const code = transpilers[loader].transformSync(text)
    for (const global of ['Buffer', 'process', '__dirname', 'require'])
      if (new RegExp(String.raw`(?<![.\w$])${global}\s*[.(]`).test(code))
        nodeGlobals.push(`${file.slice(packages.length + 1)} -> ${global}`)
    for (const { path } of transpilers[loader].scanImports(text)) {
      if (path.startsWith('node:') || ['fs', 'path', 'crypto', 'child_process'].includes(path))
        nodeImports.push(`${file.slice(packages.length + 1)} -> ${path}`)
      const next = resolveSpecifier(path, file)
      if (next) stack.push(next)
    }
  }
  return { seen, nodeImports, nodeGlobals }
}

describe('compilador de regras no navegador', () => {
  it('não alcança módulos do Node nem o parser Python do servidor', () => {
    const { seen, nodeImports, nodeGlobals } = walk(resolve(import.meta.dir, 'index.ts'))
    expect(seen.size).toBeGreaterThan(20)
    expect(nodeImports).toEqual([])
    expect(nodeGlobals).toEqual([])
    expect([...seen].some((file) => /python[\\/]language[\\/]server\.ts$/.test(file))).toBe(false)
    // Nem por tipo: o `tsc` dos apps carrega o arquivo importado só por tipo, e o server.ts usa
    // os tipos do Node, que os apps do navegador não declaram.
    const typeOnly = [...seen].filter((file) =>
      /from '[^']*python\/language\/server'/.test(readFileSync(file, 'utf8')),
    )
    expect(typeOnly).toEqual([])
  })
})
