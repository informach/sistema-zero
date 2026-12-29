/**
 * MP-61: o plano (`plano`) e a conferência dos lotes (`conferir`) da virada da regra de hospedagem
 * dos jogos INDIVIDUAIS do Mural. Somente leitura nos bancos; ver o uso no corpo e o runbook em
 * `docs/operacao/multiplayer/migracao.md`.
 *
 *   bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts plano
 *   bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts conferir
 */
// O corpo mora no Members: as dependências (postgres, drizzle) resolvem a partir de lá.
await import('../../packages/members/scripts/hosting-rule-migration-cli')
