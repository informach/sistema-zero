import { describe, expect, it } from 'bun:test'
import { createHash } from 'node:crypto'
import { compilerProjectHash } from './project-hash'

/** Referência: o SHA-256 do Node sobre o mesmo JSON canônico (chaves ordenadas, índices antes). */
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const record = value as Record<string, unknown>
  const names = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
  const isIndex = (key: string) =>
    String(Number(key)) === key && Number.isInteger(Number(key)) && Number(key) >= 0
  const keys = [
    ...names.filter(isIndex).sort((a, b) => Number(a) - Number(b)),
    ...names.filter((key) => !isIndex(key)),
  ]
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`).join(',')}}`
}

describe('hash do projeto no compilador', () => {
  it('é o mesmo SHA-256 do Node para o JSON canônico, com acentos, emoji e chaves numéricas', () => {
    const projects = [
      { programmingLanguage: 'javascript', files: { 'main.js': 'console.log("olá")' } },
      { b: [1, 'dois', { c: null, a: true }], a: 'ação 🎮', 10: 'x', 2: 'y', z: undefined },
      { nested: { deep: [[[]], {}, ''] }, number: 1.5, negative: -3 },
    ]
    for (const project of projects)
      expect(compilerProjectHash(project)).toBe(
        createHash('sha256').update(canonical(project)).digest('hex'),
      )
  })
})
