import { describe, expect, it } from 'bun:test'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../../..')
const system = await Bun.file(join(ROOT, 'packages/ui/src/styles/system-familia.css')).text()
const canonical = await Bun.file(
  join(ROOT, 'packages/ui/src/styles/community-kids-theme.css'),
).text()
const familiaCss = await Bun.file(join(ROOT, 'packages/familia/src/app/globals.css')).text()
const familiaLayout = await Bun.file(join(ROOT, 'packages/familia/src/app/layout.tsx')).text()
const pkg = (await Bun.file(join(ROOT, 'packages/ui/package.json')).json()) as {
  exports: Record<string, string>
}

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const declarations = [...withoutComments(system).matchAll(/(--sz-familia-[\w-]+):\s*([^;]+);/g)]

describe('o sistema Família (data-sz-system="familia")', () => {
  it('só vale sob o atributo do público', () => {
    expect(withoutComments(system).trim().startsWith('[data-sz-system="familia"] {')).toBe(true)
  })

  it('não tem cor: todo token aponta para um da paleta que existe', () => {
    expect(withoutComments(system)).not.toMatch(/#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\(/i)
    expect(declarations.length).toBeGreaterThan(20)
    for (const [, name, value] of declarations) {
      const target = value?.match(/^var\((--sz-community-[\w-]+)\)$/)?.[1]
      expect({ name, target: Boolean(target) }).toEqual({ name, target: true })
      expect({ name, existe: canonical.includes(`${target}:`) }).toEqual({ name, existe: true })
    }
  })

  it('o app Família liga o atributo e consome a folha', () => {
    expect(pkg.exports['./system-familia.css']).toBe('./src/styles/system-familia.css')
    expect(familiaCss).toContain('@import "@sistemazero/ui/system-familia.css"')
    expect(familiaLayout).toContain('data-sz-system="familia"')
  })
})
