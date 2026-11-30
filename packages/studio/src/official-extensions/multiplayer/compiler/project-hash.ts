import { createHash } from 'node:crypto'

/** Input has passed copyStudioProjectJson. Stream canonical JSON without recursive visual-cache traversal. */
export function compilerProjectHash(project: unknown): string {
  const digest = createHash('sha256')
  type Work = { text: string } | { value: unknown }
  const stack: Work[] = [{ value: project }]
  while (stack.length) {
    const item = stack.pop()!
    if ('text' in item) {
      digest.update(item.text)
      continue
    }
    const value = item.value
    if (value === null || typeof value !== 'object') {
      digest.update(JSON.stringify(value))
      continue
    }
    if (Array.isArray(value)) {
      digest.update('[')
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
      digest.update('{')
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
  return digest.digest('hex')
}
