import postgres from 'postgres'
import { migrateMultiplayer } from './migrate'

const url = process.env.MP_DATABASE_URL
if (!url) throw new Error('MP_DATABASE_URL é obrigatória; não há fallback para outro serviço.')
const client = postgres(url, {
  max: 1,
  onnotice() {},
  connection: { application_name: 'multiplayer-migrations' },
})
try {
  await migrateMultiplayer(client)
} finally {
  await client.end({ timeout: 5 })
}
