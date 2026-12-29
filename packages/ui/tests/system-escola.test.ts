import { describe, expect, it } from 'bun:test'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../../..')
const system = await Bun.file(join(ROOT, 'packages/ui/src/styles/system-escola.css')).text()
const canonical = await Bun.file(
  join(ROOT, 'packages/ui/src/styles/community-kids-theme.css'),
).text()
const escolaCss = await Bun.file(join(ROOT, 'packages/escola/src/app/globals.css')).text()
const escolaLayout = await Bun.file(join(ROOT, 'packages/escola/src/app/layout.tsx')).text()
const pkg = (await Bun.file(join(ROOT, 'packages/ui/package.json')).json()) as {
  exports: Record<string, string>
}

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const declarations = [...withoutComments(system).matchAll(/(--sz-escola-[\w-]+):\s*([^;]+);/g)]

describe('o sistema Escola (data-sz-system="escola")', () => {
  it('só vale sob o atributo do público', () => {
    expect(withoutComments(system).trim().startsWith('[data-sz-system="escola"] {')).toBe(true)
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

  it('tem os papéis do menu escuro, da marca e da ação que a casca do app usa', () => {
    const names = new Set(declarations.map(([, name]) => name))
    for (const name of [
      '--sz-escola-page',
      '--sz-escola-card',
      '--sz-escola-ink',
      '--sz-escola-action',
      '--sz-escola-menu',
      '--sz-escola-menu-2',
      '--sz-escola-menu-text',
      '--sz-escola-menu-icon',
      '--sz-escola-menu-active',
      '--sz-escola-brand',
      '--sz-escola-cta',
    ])
      expect({ name, existe: names.has(name) }).toEqual({ name, existe: true })
  })

  it('o app Escola liga o atributo, fixa a paleta azul e consome a folha', () => {
    expect(pkg.exports['./system-escola.css']).toBe('./src/styles/system-escola.css')
    expect(escolaCss).toContain('@import "@sistemazero/ui/system-escola.css"')
    expect(escolaLayout).toContain('data-sz-system="escola"')
    expect(escolaLayout).toContain('data-sz-palette="blue"')
  })
})
