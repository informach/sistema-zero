/**
 * MP-28: a prévia (dry-run) do que a regra de hospedagem dos jogos individuais do Mural
 * (T + 12 meses) muda nas contas existentes. SOMENTE LEITURA: as duas conexões abrem com
 * `default_transaction_read_only`, então qualquer escrita falha no próprio Postgres.
 *
 * Uso (variáveis explícitas, sem cair em `DATABASE_URL` nem em token de outra aplicação):
 *
 *   MP_PREVIEW_HUB_DATABASE_URL=postgres://...      (leitura do schema `hub`)
 *   MP_PREVIEW_MEMBERS_DATABASE_URL=postgres://...  (leitura do schema `members`)
 *   MP_PREVIEW_OUTPUT_DIRECTORY=./.cache/mp28        (criado se faltar; os arquivos são novos)
 *   MP_PREVIEW_NOW=2027-01-01T00:00:00Z              (opcional; padrão: agora)
 *   bun --no-env-file scripts/multiplayer/preview-hosting-rule.ts
 *
 * Usa a MESMA `HostedPlayService` do `/jogar`, com a regra ligada, sobre cada jogo do Mural. Saída:
 * `previa-regra-hospedagem-<carimbo>.json` e `.md` (criação exclusiva) e o SHA-256 no terminal.
 * Ninguém é avisado, nada é apagado, nenhuma regra é ligada por este comando.
 */
// O corpo mora no Members: as dependências (postgres, drizzle) resolvem a partir de lá.
await import('../../packages/members/scripts/preview-hosting-rule')
