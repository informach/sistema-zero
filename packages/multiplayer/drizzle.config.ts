import { defineConfig } from 'drizzle-kit'

const url = process.env.MP_DATABASE_URL
if (!url) throw new Error('MP_DATABASE_URL é obrigatória; não há fallback para outro serviço.')

export default defineConfig({
  schema: './src/infrastructure/persistence/drizzle/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: { url },
  strict: true,
})
