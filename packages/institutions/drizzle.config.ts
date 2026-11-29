import { defineConfig } from 'drizzle-kit'

// Mesmo padrão dos outros serviços: schema isolado `institutions` no Postgres compartilhado e
// journal de migrations PRÓPRIO (journal compartilhado faz o drizzle-kit pular migrations).
// ⚠️ As políticas de linha (RLS) e os papéis do banco ficam em migrations escritas à mão
// (`db:generate --custom`): o drizzle-kit não escreve `FORCE ROW LEVEL SECURITY`. Ver o CLAUDE.md.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/infrastructure/persistence/drizzle/schema.ts',
  out: './src/infrastructure/persistence/drizzle/migrations',
  casing: 'snake_case',
  schemaFilter: ['institutions'],
  migrations: { table: 'institutions_migrations' },
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  verbose: true,
  strict: true,
})
