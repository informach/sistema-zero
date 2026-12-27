/**
 * MP-61: o ensaio integral da virada da regra de hospedagem dos jogos INDIVIDUAIS do Mural, num
 * Postgres LOCAL descartável (cópia representativa e anonimizada, gerada). Uso e variáveis no
 * corpo (`packages/members/scripts/rehearse-migration.ts`); runbook em
 * `docs/operacao/multiplayer/migracao.md`.
 *
 *   MP_REHEARSAL_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres \
 *   MP_REHEARSAL_OUTPUT_DIRECTORY=./.cache/mp61 \
 *     bun --no-env-file scripts/multiplayer/rehearse-migration.ts
 */
// O corpo mora no Members: as dependências (postgres, drizzle) resolvem a partir de lá.
const { main } = await import('../../packages/members/scripts/rehearse-migration')
await main()
