/** Diário local. A aprovação é sempre explícita e vale só para o filme conferido. */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { read, sha } from './kit'
import { paths, published, root } from './producao'
import type { Entry } from './receita'

const log = (e: Entry) => join(root, 'tempo', e.curso, e.c.clipe + '.jsonl')
const record = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.enum(['acervo', 'autoria', 'revisao']),
    segundos: z.int().min(1).max(86400),
  }),
  z.strictObject({
    tipo: z.enum(['aprovado', 'reabrir']),
    video: z.string().regex(/^[a-f0-9]{64}$/),
  }),
])
export function summary(e: Entry, video?: string) {
  const result = { acervo: 0, autoria: 0, revisao: 0, aprovado: false }
  if (existsSync(log(e)))
    for (const line of read(log(e)).trim().split('\n')) {
      const r = record.parse(JSON.parse(line).registro)
      if ('segundos' in r) result[r.tipo] += r.segundos
      else if (video && r.video === video) result.aprovado = r.tipo === 'aprovado'
    }
  return result
}
export function register(e: Entry, data: unknown) {
  const registro = record.parse(data)
  if ('video' in registro) {
    const dir = published(e)
    if (!dir || sha(readFileSync(join(dir, 'aula.mp4'))) !== registro.video)
      throw Error('Reabra o filme antes de registrar a decisão.')
  }
  mkdirSync(dirname(log(e)), { recursive: true })
  appendFileSync(
    log(e),
    JSON.stringify({
      data: new Date().toISOString(),
      versao: paths(e, false).state?.revisao,
      roteiro: e.hash,
      registro,
    }) + '\n',
  )
}
