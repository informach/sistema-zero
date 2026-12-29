import { sha256Hex } from '@sistemazero/core/security/sha256'

/** Input has passed copyStudioProjectJson. Stream canonical JSON without recursive visual-cache traversal. */
export function compilerProjectHash(project: unknown): string {
  const parts: string[] = []
  type Work = { text: string } | { value: unknown }
  const stack: Work[] = [{ value: project }]
  while (stack.length) {
    const item = stack.pop()!
    if ('text' in item) {
      parts.push(item.text)
      continue
    }
    const value = item.value
    if (value === null || typeof value !== 'object') {
      parts.push(JSON.stringify(value))
      continue
    }
    if (Array.isArray(value)) {
      parts.push('[')
      stack.push({ text: ']' })
      for (let i = value.length - 1; i >= 0; i--) {
        stack.push({ value: value[i] })
        if (i > 0) stack.push({ text: ',' })
      }
    } else {
      const record = value as Record<string, unknown>
      const names = Object.keys(record)
        .filter((key) => record[key] !== undefined)
        .sort()
      // JSON emits integer indexes before other keys, even after sorted insertion.
      const indexes = names.filter(
        (key) =>
          String(Number(key)) === key &&
          Number.isInteger(Number(key)) &&
          Number(key) >= 0 &&
          Number(key) < 0xffff_ffff,
      )
      const indexed = new Set(indexes)
      const keys = [
        ...indexes.sort((a, b) => Number(a) - Number(b)),
        ...names.filter((key) => !indexed.has(key)),
      ]
      parts.push('{')
      stack.push({ text: '}' })
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i]!
        stack.push({ value: record[key] })
        stack.push({ text: ':' })
        stack.push({ text: JSON.stringify(key) })
        if (i > 0) stack.push({ text: ',' })
      }
    }
  }
  // Mesmo texto que o fluxo incremental anterior; o SHA-256 portátil roda também no navegador.
  return sha256Hex(new TextEncoder().encode(parts.join('')))
}
