# MP-48: Admin › Conteúdo › Multiplayer, 23/12/2026

Segue a proposta aprovada `docs/propostas/multiplayer-mp45-48-2026-12-23/` (pranchas
`Admin-Salas`, `Admin-Denuncias` e `Admin-Uso`, com os post-its de `notas.json`) e a MP-48 do
subplano [`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md).
Vem depois da MP-47 ([`MP-47-salas-da-crianca-no-familia-20261223.md`](MP-47-salas-da-crianca-no-familia-20261223.md)).

- **Onde:** branch `feat/multiplayer-familia-admin-20261223`, worktree `D:/sz-mp-mundo3d-20261223`.
- **Commits:** `28e44bab3f` (contratos no Core), `4f130857d4` (serviço e migration),
  `7c14ea6de5` (Biome fora das pranchas geradas), `0cc1a15073` (borda), `d66f5552d1` (BFF do
  Admin), `dfc1e678d5` (tela do Admin), `e997e10b66` (recibo), `e3230ea9ec` e `a056071073`
  (tipos que o typecheck do CI apontou no Admin).
- **Fora do Multiplayer, para o CI ficar verde:** `9a9b42e3b0` conserta a bomba de tempo do teste
  `packages/auth/tests/db/sponsored-play.test.ts` (dia fixo 22/12; o token do convidado é
  conferido no relógio de verdade e o teste falhava desde 23/12/2026 12h UTC, também na staging).
- **Core (aprovado por ela):** arquivo novo `core/src/multiplayer/admin-rooms.ts`, subpath
  `@sistemazero/core/multiplayer/admin-rooms`. Nenhum outro contrato novo. O editor não importa.
- **Migration:** `packages/multiplayer/migrations/0019_moderation_decisions.sql`, gerada pelo
  `db:generate` oficial (tabela num arquivo próprio, `schema-moderation.ts`, somado ao
  `drizzle.config.ts`). ⚠️ A branch `feat/multiplayer-telas-crianca-20261223` também cria migration
  no mesmo journal: quem integrar por último regenera a sua com o `db:generate`, sem `when` à mão.
- **Variável nova:** nenhuma.

## O que funciona

- **Serviço de salas** (`application/admin/admin-rooms.service.ts`, rotas em
  `interfaces/http/supervision-api.ts`):
  - `GET /v1/admin/rooms`: as salas abertas agora, com filtros fechados (estado, motor, começo do
    código), cursor por `(created_at, id)`, até 100 por página, o total com os filtros, quantas
    pessoas ocupam lugar e quantas denúncias abertas cada uma tem.
  - `POST /v1/admin/rooms/:id/close` `{ reason }`: encerra (`close_reason = admin-closed`), grava a
    decisão `room-close` na mesma transação e avisa a sala aberta. Já fechada: `alreadyClosed`, sem
    gravar outra decisão.
  - `GET /v1/admin/reports`: as denúncias (abertas, decididas ou todas; por motivo; pelo código da
    sala), com a sala, quem estava nela (lugar, conta, público, apelido, como entrou e quem
    aprovou), quem denunciou e a decisão. `openCount` alimenta a aba e o chip do menu.
  - `POST /v1/admin/reports/:id/decision` `{ decision, reason }`: `resolve` fecha a denúncia;
    `close-room` encerra a sala e fecha a denúncia na mesma transação. Uma decisão por denúncia
    (índice único): quem chega depois recebe a gravada (`alreadyDecided`).
  - `GET /v1/admin/usage`: salas e pessoas agora, horas de sala hoje e ontem (dia de São Paulo),
    o pico de salas ao mesmo tempo hoje e as horas por motor nos últimos 7 dias. Sem dado de pessoa.
  - Papel conferido no serviço antes de ler o banco: ler é `TEAM_ROLES`, agir é
    `TEAM_ADMIN_ROLES`; sessão em nome de outro (suporte, perfil, Kids) nunca.
  - `moderation_decisions` (só inserção): tipo, sala, denúncia, conta e papel de quem decidiu,
    motivo (3 a 500), correlação e hora.
- **Borda** (`multiplayer-supervision-routes.ts`): as cinco operações, sem curinga. Leitura com
  `TEAM_ROLES`, ação com `TEAM_ADMIN_ROLES` e `audit: {}` (a Auditoria do Admin registra quem e
  quando; o alvo é a sala ou a denúncia). A criança e o convidado não alcançam (teste).
- **Admin:** item "Multiplayer" em Conteúdo, com o chip das denúncias abertas; três abas em rotas
  (`/admin/conteudo/multiplayer`, `/denuncias`, `/uso`); o proxy
  `/api/admin/multiplayer/[...path]` só com as operações cadastradas
  (`lib/multiplayer-admin-route-policy.ts`, o teste do plano); nomes reais pelo Auth em lote
  (`people`: "Ana · Família Souza"); a caixa de motivo ao encerrar pela aba Salas e o motivo na
  própria denúncia; faixa "Só leitura" e botões apagados para a equipe sem moderação; estados de
  carregando, vazio, erro e "O Multiplayer não está ligado neste ambiente." (a borda sem o serviço
  responde 404). A Auditoria ganhou os rótulos "Encerrou uma sala de jogo" e "Decidiu uma
  denúncia de jogo".

## Diferenças conscientes da prancha

- **O nome do jogo.** A sala guarda só o id do projeto salvo, e o Admin não tem rota para ler o
  nome do projeto de uma criança. A coluna "Jogo" mostra "Jogo de Ana" e o motor embaixo. Para o
  nome de verdade, falta a sala guardar o título na criação ou uma rota de leitura no Members
  (fora do escopo; nenhuma das duas sem aprovação).
- **"pela responsável" virou "por Marta Prado, responsável".** A tela não sabe o gênero de quem
  aprovou. O nome real da criança de outra família entra entre parênteses depois do apelido
  ("3 Coruja Verde 7 (Bia, criança da Família Prado, …)"), porque a equipe vê os nomes reais.
- **A busca** filtra a página carregada (até 100 salas, ou as 50 denúncias mais novas, com os
  filtros do servidor). Os nomes moram no Auth, não no serviço de salas.
- **Frases que a prancha não mostra:** os estados "Voltando" (sala retomando depois de uma queda),
  "Decidida", "Encerrada", as frases de vazio e de decisão gravada, e as caixas de confirmação.

## Fica de fora

- **Fixtures de QA no Uso.** O serviço de salas não sabe quais contas são de teste; os números
  contam todas as salas.
- **Índice por `created_at` nas salas.** O uso varre as salas do intervalo pelo `created_at` sem
  índice próprio. Criar o índice mexe em `schema.ts`, que a outra branch também muda; fica para a
  integração, se a medição pedir.
- **Custos em dinheiro** (MP-54), como diz o post-it.
- **E2E Playwright:** o Admin não tem e2e no repositório e precisa da sessão da equipe e do serviço
  de salas. A tela tem teste de componente (happy-dom) com a decisão, o motivo e o só leitura.

## Testes

Aqui, um arquivo por vez (sandbox desligado):

| Arquivo | Resultado |
| --- | --- |
| `packages/core/src/multiplayer/admin-rooms.test.ts` | 3 pass |
| `packages/multiplayer/tests/unit/supervision-api.test.ts` | 8 pass |
| `packages/multiplayer/tests/unit/admin-rooms-roles.test.ts` | 3 pass |
| `packages/multiplayer/tests/db/admin-rooms.test.ts` | 5 skip aqui (sem banco); roda no CI (`ci-banco`) |
| `packages/api-gateway/tests/unit/multiplayer-supervision-routes.test.ts` | 5 pass |
| `packages/admin/tests/multiplayer-admin-bff.test.ts` | 8 pass |
| `packages/admin/tests/multiplayer-admin-tela.test.tsx` | 4 pass |
| `packages/admin/tests/nav.test.ts` | 23 pass |

Negativos cobertos: Admin sem papel (cliente, professor, estudante) recusado no BFF, na borda e no
serviço (antes de tocar o banco); a equipe sem administração lê e não age; sessão em nome de outro
recusada; proxy recusa caminho fora da lista (`internal/grant-entitlement`), id que não é UUID e
chave de busca desconhecida; motivo vazio ou com identidade no corpo não chega à borda; a criança
e o convidado não alcançam as rotas do Admin.

## CI completo

O run da versão anterior (`-b`) passou em `ci-multiplayer` (com os testes de banco desta entrega:
`guardian-rooms.test.ts` 8 pass e `admin-rooms.test.ts` 5 pass no PostgreSQL real), `ci-pacotes`,
`ci-demais` e nos e2e; o `typecheck-1` apontou os tipos do Admin e o `ci-banco` a bomba de tempo do
Auth, os dois consertados. O run do SHA final da ref de QA fica no relatório da entrega.
