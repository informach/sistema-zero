import { createHash } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import {
  activateFamilySale,
  familySaleTerms,
  inFamilySale,
} from '../src/infrastructure/persistence/drizzle/family-staging-activation'

const [confirm, ...ids] = process.argv.slice(2)
if (
  !inFamilySale(process.env) ||
  !process.env.DATABASE_URL ||
  confirm !== '--ativar-venda' ||
  ids.length !== 4 ||
  new Set(ids).size !== 4 ||
  !ids.every((id) => IdentityUuidSchema.safeParse(id).success)
)
  throw new Error(
    'Exige o Catálogo em produção, versão dos termos, --ativar-venda e quatro revisões distintas.',
  )
const response = await fetch(familySaleTerms.documentUrl, {
  redirect: 'error',
  signal: AbortSignal.timeout(10000),
})
if (
  !response.ok ||
  createHash('sha256')
    .update(new Uint8Array(await response.arrayBuffer()))
    .digest('hex') !== familySaleTerms.sha256
)
  throw new Error('Documento de contratação indisponível ou divergente.')
const connection = createDbConnection(process.env.DATABASE_URL, { max: 1 })
try {
  console.log(await activateFamilySale(connection.db, ids, new Date()))
} finally {
  await connection.close()
}
