import { defineConfig } from 'drizzle-kit'

const url = process.env.MP_DATABASE_URL
if (!url) throw new Error('MP_DATABASE_URL é obrigatória; não há fallback para outro serviço.')

export default defineConfig({
  // MP-48: as decisões da equipe moram num arquivo próprio (`schema-moderation.ts`).
  schema: [
    './src/infrastructure/persistence/drizzle/schema.ts',
    './src/infrastructure/persistence/drizzle/schema-moderation.ts',
    // MP-54: o consumo medido por hora (capacidade e custo).
    './src/infrastructure/persistence/drizzle/schema-operations.ts',
    // MP-55: a lápide de quem foi excluído (`schema-privacy.ts`).
    './src/infrastructure/persistence/drizzle/schema-privacy.ts',
  ],
  out: './migrations',
  dialect: 'postgresql',
  casing: 'snake_case',
  schemaFilter: ['multiplayer'],
  migrations: { table: 'multiplayer_migrations' },
  dbCredentials: { url },
  strict: true,
})
