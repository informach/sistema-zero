# CLAUDE.md: @sistemazero/multiplayer

Serviço de salas das partidas (porta 3019). Visão geral e deploy no [README](README.md); plano em
`docs/superpowers/plans/2026-11-29-multiplayer-completo.md` (ordem revisada em 07/12/2026).

## Armadilhas

- **Os limites moram no banco, não no código.** Três salas por autor (`author_room_slots`, slots 1
  a 3), uma sala por anfitrião (`host_room_leases`, chave primária do anfitrião) e quatro lugares
  por sala (índice único dos participantes ativos). Nunca contar e depois inserir.
- **Ordem dos locks.** `withRoomTransaction` toma o lock consultivo do AUTOR e depois o de cada
  anfitrião do escopo, em ordem de id, e trava as linhas de sala em ordem de id (`lockRoom`). Nunca
  tome os locks de dois autores na mesma transação: a sala vencida de outro autor sai na transação
  própria (`closeIfAbandoned`), antes. Uma sala fora do escopo (autor ou anfitrião) volta `null`.
- **Gatilhos de guarda (migration 0002, `--custom`).** O vínculo da publicação na sala é imutável,
  sala fechada não muda, troca de processo exige geração nova, só transições válidas de estado
  (`reserved` → `lobby`/`draining`/`closed`, …), posições duráveis e versões de direito não voltam.
  O diário (`room_commands`, `room_checkpoints`, `room_input_batches`, `room_events`,
  `upgrade_ticket_uses`) é só de inserção e confere a geração atual da sala.
- **Migrações.** Só pelo `db:generate` oficial (as custom com `--custom`), com `MP_DATABASE_URL`
  definida (para gerar, qualquer URL serve; não conecta). O `migrate.ts` próprio confere a ordem do
  journal e o HASH de cada migration já aplicada em `drizzle.multiplayer_migrations`: mudar o corpo
  de uma migration aplicada trava o deploy. Nunca escrever `when` à mão.
- **Reserva de lugar com prazo.** `reserved` exige `reservation_id` e `reservation_until`; vencida,
  a pessoa sai (`left`) e o lugar volta. Quem já joga (`connected`) pode ter uma reserva de troca de
  conexão; vencida, só a reserva some, nunca o jogador. Novo ocupante avança a época do lugar.
- **Sala só reservada vence em 30 s** sem processo dono: fecha na criação seguinte do mesmo autor,
  na criação do mesmo anfitrião ou na varredura (5 s). Uma sala que falha na varredura não para as
  outras.
- **Quem pode jogar** é só a porta `HostingPolicy`. Na construção, `ConstructionTeamPolicy` (só a
  equipe, falando por si mesma). Não espalhe regra de direito pelos serviços.
- **Identidade** só dos `x-auth-*` da borda e do `x-internal-token`. Na sessão de perfil,
  `x-auth-account-id` é a conta do responsável e `x-auth-user-id` o perfil que ocupa o lugar.

## Testes

- `bun run test`: unitários, sem banco nem `.env`. Os de banco (`tests/db/`) e a qualificação usam
  `dbTest` e pulam calados sem `MP_TEST_DATABASE_URL`.
- `bun --no-env-file scripts/multiplayer/test-foundation.ts` (o passo do CI): sobe Postgres e Redis
  descartáveis em containers desta execução, exige o kernel qualificado e roda tudo, sem pular.
- `bun run test:db`: o mesmo, sem a exigência do kernel.

## Em aberto

- A camada de aplicação (`RoomService`) usa direto os repositórios transacionais de
  `infrastructure/persistence`, porque as invariantes são os locks e as restrições do Postgres.
  Separar portas de unidade de trabalho fica para quando a sala do Colyseus (6.2) precisar de outra
  implementação.
