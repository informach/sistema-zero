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

- **A sala online segue a sala local.** A montagem do frame (`room-authority.ts`) é a mesma de
  `studio/.../simulator/controller.ts`; mudar uma sem a outra quebra a paridade
  (`tests/integration/local-room-parity.test.ts`). Os prazos do kernel (`watchdog.ts`) são
  conferidos contra `roomDeadlines.ts` no mesmo teste.
- **O kernel nunca roda na thread do Colyseus.** Só pelo `KernelProcessPool` (processo filho,
  quadros com tamanho na frente). O processo nasce com `kernelProcessEnvironment()`: nenhuma
  variável do serviço. Resposta fora do pedido em voo derruba o processo.
- **Quem cria sala é só o `RoomGateway`.** `matchMaker.controller.exposedMethods = []`; a sala nasce
  com o runtime montado (kernel e regras conferidos) e um segredo de criação de uso único. O
  matchmaker do Colyseus é global por processo: um servidor por processo, inclusive nos testes.
- **Posse.** A sala renova `lease_until` a cada `processLeaseRenewMs`; sem renovar além de
  `processLeaseMs`, ela se cerca sozinha. A sala cercada não fecha nem altera a linha no banco.

## Testes

- `bun run test`: unitários, sem banco nem `.env`. Os de banco (`tests/db/`) e a qualificação usam
  `dbTest` e pulam calados sem `MP_TEST_DATABASE_URL`.
- Os testes do pool sobem processos filhos de verdade; os de prazo usam processos de teste
  (`tests/fixtures/kernel-*-process.ts`) que travam ou dizem ter passado do orçamento.
- `bun --no-env-file scripts/multiplayer/test-foundation.ts` (o passo do CI): sobe Postgres e Redis
  descartáveis em containers desta execução, exige o kernel qualificado e roda tudo, sem pular.
- `bun run test:db`: o mesmo, sem a exigência do kernel.

## Em aberto

- A camada de aplicação (`RoomService`, `RoomRuntimeStore`) usa direto os repositórios
  transacionais de `infrastructure/persistence`, porque as invariantes são os locks e as restrições
  do Postgres. A 6.2 não precisou de outra implementação; as portas de unidade de trabalho ficam
  para quando precisar.
- Publicação resolvida de verdade (6.4), borda/WSS (6.3), journal e checkpoint duráveis (6.5) e
  várias réplicas com Redis (6.6). Até a 6.6, a sala roda no processo que criou a reserva.
