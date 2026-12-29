# Etapa 6.1: base do serviço de salas e reserva atômica (MP-17)

Primeiro lote da ordem revisada em 07/12/2026 (servidor online primeiro). Branch
`feat/multiplayer-etapa6-servidor-20261207`, worktree `D:/sz-mp-servidor-20261207`, base `922ca1034c`
(staging local). Sem integração na staging local e sem push na staging.

## O que entrou

- **Base do serviço** (`b0070659da`), trazida byte a byte da branch
  `feat/multiplayer-familia-integracao-20261203`, conferida arquivo por arquivo com `git rev-parse`:
  - esquema e persistência do schema próprio `multiplayer`, com as migrations 0000 a 0004 e o
    histórico em `drizzle.multiplayer_migrations`;
  - sala de qualificação do transporte (Colyseus 0.18.30 com Redis descartável);
  - rig de banco e os testes de banco que não dependem do financeiro: integridade, ciclo de vida
    das migrations, repositórios, esquema, nós do rig e a qualificação;
  - `scripts/multiplayer/{test-env,test-database,disposable-services,qualify}.ts`.
  - O `package.json` ganhou só `module` e o script `start`; o `bun.lock` ganhou só a entrada do
    pacote e as dependências que já estavam fixadas.
- **MP-17, reserva atômica** (`8878d83482`): `RoomService` em
  `packages/multiplayer/src/application/rooms/room.service.ts`.
  - Três salas por perfil autor, uma sala por anfitrião e quatro lugares por sala. Reservas e
    reconexões contam entre os quatro. Tudo numa transação com os locks do autor e dos anfitriões,
    nunca contar e depois inserir.
  - O reenvio com a mesma `Idempotency-Key` devolve a mesma sala. A mesma chave com outro pedido é
    recusada.
  - Só a revisão ativa abre sala. Pedido de revisão antiga é recusado com `PROTOCOL_MISMATCH`.
  - Sala só reservada, sem processo dono, vence em 30 s (`seatReservationMs`) e devolve o slot do
    autor e a vaga do anfitrião, na criação seguinte do mesmo autor ou na varredura (a cada 5 s).
  - A reserva de lugar ganhou prazo gravado: migration 0005, gerada pelo `db:generate` oficial
    (`when` 1796674058822, acima da 0004), com `reservation_id`, `reservation_until` e a forma
    conferida no banco.
- **Ponto único da regra de quem pode jogar:** a porta `HostingPolicy`.
  - Na construção, `ConstructionTeamPolicy`: só `superadmin`, `admin` e `staff`, falando por si
    mesmos (sessão de perfil de criança, suporte, Kids e computador da equipe são recusadas). É a
    mesma regra do laboratório do editor (`isPrivilegedRole`).
  - Recusa ao criar: `HOSTING_UNAVAILABLE`. Recusa ao entrar: `SPACE_FORBIDDEN`.
- **Fonte da publicação:** a porta `PublicationResolver`. Até o laboratório online (6.4), a
  implementação recusa tudo com `OWNERSHIP_UNRESOLVED`; nenhuma sala abre com o vínculo do cliente.
- **Serviço que sobe** (`3e069211e4`): porta 3019, `/healthz`, `/readyz` (banco),
  `POST /v1/rooms`, `POST /v1/rooms/:id/seats` e `POST /v1/rooms/:id/close`.
  - A identidade vem só dos `x-auth-*` da borda e do `x-internal-token`.
  - As recusas saem com o código de `MULTIPLAYER_ERRORS` e o status dele, sem detalhe interno.
  - Em produção, `INTERNAL_API_TOKEN` e `APP_ENV` são obrigatórios. O banco é só `MP_DATABASE_URL`.
  - Dockerfile com Bun 1.3.11.
- **Railway e CI** (`7fcfdf229f`):
  - `.railway/staging-services/multiplayer.json` atrás do portão `RAILWAY_MULTIPLAYER_SERVICE_ID`
    (`.railway/staging-gates.mjs`), variáveis em `.railway/variables.ts`, origem qualificada em
    `.railway/staging-sources.ts`, nome no gate do plano (`scripts/ci/railway-config.mjs`);
  - deploy: `MULTIPLAYER_SERVICE_ID`, `add_multiplayer` e os caminhos do pacote, do cliente, do
    kernel e do core no `ci.yml`;
  - a conferência do autodeploy nativo trata o Escola e o Multiplayer pela mesma regra;
  - as suítes do serviço rodam no passo próprio `scripts/multiplayer/test-foundation.ts`, com Postgres
    e Redis descartáveis, fora da seleção genérica e do CI focado.
- **Plano** (`08b39b303e`): seção "Ordem de execução revisada em 07/12/2026" no plano principal.

Nenhum contrato ou export do Core mudou.

## Provas

- Negativos primeiro em `packages/multiplayer/tests/db/room-concurrency.test.ts` (Postgres real):
  - vinte criações concorrentes de anfitriões distintos, por duas conexões, ocupam só três salas;
  - um anfitrião não abre duas salas, nem de autores diferentes;
  - reenvio idempotente e chave reaproveitada;
  - revisão antiga e publicação sem fonte;
  - quem não é da equipe e sessão em nome de outro;
  - cinco entradas concorrentes por duas conexões: quatro lugares e uma `PLAYER_LIMIT`;
  - quem volta conserva o lugar; a reserva vencida libera o lugar e a época avança;
  - geração antiga e sala inexistente;
  - sala reservada abandonada devolve o slot e a vaga do anfitrião;
  - a varredura fecha a sala abandonada de qualquer autor (banco isolado);
  - encerramento pelo anfitrião, repetido sem efeito, e lugar recusado depois.
- `packages/multiplayer/tests/unit/http-api.test.ts`: identidade da borda, regra da construção,
  token interno, corpo, recusas e configuração (9 casos, passou aqui).
- `scripts/ci/railway-config.test.ts` e `scripts/ci/staging-native-autodeploy-guard.test.ts`, com os
  casos do portão do Multiplayer (passaram aqui, um arquivo por processo).
- Biome sem erros nos arquivos mexidos.
- **Revisão por agente (code-review, nível alto):** dez achados, quatro importantes, todos corrigidos em `f2db03cc45`:
  - quem já jogava e pedia o lugar de novo era rebaixado a reserva e saía da sala 30 s depois. Agora a reserva de troca de conexão não tira ninguém do lugar (0005 regenerada pelo `db:generate`, nunca aplicada antes);
  - uma sala que falhasse na varredura travava as outras. Agora cada uma tem a própria transação e as falhas são contadas;
  - o anfitrião preso numa sala vencida de outro autor esperava a varredura. Agora sai na hora, na transação do autor dela;
  - o Redis descartável não esperava o servidor aceitar conexão;
  - menores: chave de idempotência com outra revisão, conta do responsável na sessão de perfil, testes de banco opt-in (`dbTest`), CLAUDE.md do pacote e desligamento esperando a varredura.
  - Ficou em aberto, registrado no CLAUDE.md: a aplicação usa direto os repositórios transacionais; as portas de unidade de trabalho vêm quando a 6.2 precisar de outra implementação.
- **CI completo:** run 47928251165 (ref `qa/multiplayer-etapa6-1-d`), sobre `e413adaa3e` mais um commit só de QA (o passo dos pacotes com `continue-on-error`, que não entra na branch, porque a falha do app Família pulava os passos seguintes).
  - Verdes: os quatro grupos de tipos, o kernel, o passo `Multiplayer (kernel, regras, cliente e paridade)` e o passo novo `Multiplayer (serviço de salas, banco e transporte reais)`, com 55 testes passando e nenhum pulado. Também passaram os e2e do Estúdio, o Molda Cenários, o Kids e os demais jobs (17 verdes).
  - Vermelhos de outras frentes, já na base `922ca1034c`: `packages/familia/tests/guarded-parent-pages.test.ts` (três casos) e o teste de banco do Members `Regression: recorder reconciliation on local PostgreSQL > failed stop is retried after recorder recovery` (gravador das oficinas). O lote não mexe em `packages/familia` nem em `packages/members`.
  - Rodadas anteriores: 47908350737 (`-a`, um erro de tipo no helper de teste, cancelada), 47910650203 (`-b`, o passo do serviço foi pulado pela falha do Família), 47918073088 (`-c`, dois testes meus passavam `Date` ao SQL cru; corrigido em `e413adaa3e`).

## O que ficou de fora

- **Do financeiro (fica na branch de integração até a adequação):** os testes de hosting do members
  (`members-hosting`, `hosting-*`, `entitlement-*`, `financial-*`, `effective-access-*`,
  `independent-entitlement-access`, `provider-review-normalization`, `purchase-contract`,
  `publication-*`, `native-publication-*`, `members-*`, `payments-remote-upgrade`, `rig-hosting`),
  os helpers `hosting-facts`, `hosting-rig`, `members-history`, `publication-binding`,
  `published-owner-prefix`, a fixture do sandbox Efí e os scripts de benefícios, inventário e
  compra (`catalog-benefits-plan`, `plan-catalog-benefits`, `inventory-publications`,
  `publication-inventory`, `qualify-purchase-sandbox`, `family-migration-integration`).
- **Recibo de esquema** (`schema-report.ts`, `schema-receipt*`): incluía as tabelas de hosting do
  members. Volta quando os direitos entrarem.
- `tests/native-readiness.test.ts`: usava uma fixture do studio-runtime sem relação com as salas.
- **Da MP-17, para os próximos lotes:**
  - a saga com o processo dono do Colyseus, com compensação, e a prova com duas réplicas matando o
    processo entre cada etapa (6.2 e 6.5);
  - a fonte confiável da publicação e da revisão ativa (6.4);
  - a regra dos direitos de verdade pela porta `HostingPolicy` (passo 2 da nova ordem). Por isso a
    caixa da MP-17 na matriz continua aberta;
  - a sala abandonada de um anfitrião sob outro autor só é liberada pela varredura (até 5 s), não
    na hora da criação, para nunca trancar locks fora de ordem.
- Rotas na borda (`gateway.config.ts`): lote 6.3.
- O serviço não foi criado no Railway. Isso é feito pelo CLI, com aviso a ela.

## O que a 6.2 reaproveita

- O `fetch` HTTP (`createHttpApi`) para montar no servidor do Colyseus (`@colyseus/bun-websockets`).
- `RoomService.reserveSeat` como a entrada da sala: a conexão consome a reserva (`reservation_id`)
  e passa o participante a `connected`.
- O `processId` do processo e o `lease_until` da sala para o processo dono assumir e renovar.
- `upgrade_ticket_uses`, os gatilhos de geração e o diário (`room_commands`, `room_checkpoints`),
  já no esquema.
- A qualificação de transporte (`src/qualification/network.ts`) como base da sala real com o kernel.
