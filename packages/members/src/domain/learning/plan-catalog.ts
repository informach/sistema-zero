import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Band, bandOf, type Catalog, type Topic } from '@sistemazero/core/course-tools/plan'

type Versions<T> = Record<Band, Record<'ele' | 'ela', T>>
const files = new Map<string, unknown>()

// Os arquivos são privados do servidor. A chave do arquivo é um índice do mapa, nunca texto livre.
function read<T>(file: string): Versions<T> {
  if (!files.has(file)) {
    const contents = readFileSync(join(import.meta.dir, 'plan-data', file + '.json'), 'utf8')
    files.set(file, JSON.parse(contents))
  }
  return files.get(file) as Versions<T>
}

export function planCatalog(ids: readonly number[], age: number, pronoun: 'ele' | 'ela'): Catalog {
  const band = bandOf(age)
  const general = read<Omit<Catalog, 'topics'>>('geral')[band][pronoun]
  const topics: Record<number, Topic> = {}
  for (const id of ids) {
    if (!Number.isInteger(id) || id < 0 || id > 85 || id === 8)
      throw new RangeError('Escolha um interesse.')
    topics[id] = read<Topic>(String(id))[band][pronoun]
  }
  return { ...general, topics }
}
