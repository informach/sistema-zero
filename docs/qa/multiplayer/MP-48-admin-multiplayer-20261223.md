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
- **Migration (uma só):** `packages/multiplayer/migrations/0019_supervisao_e_admin.sql`, gerada
  pelo `db:generate` oficial: a tabela `moderation_decisions` (arquivo próprio,
  `schema-moderation.ts`, somado ao `drizzle.config.ts`), a coluna `rooms.title` e o índice
  `rooms_created_at_idx` (as duas últimas em 4 linhas do `schema.ts`). ⚠️ A branch
  `feat/multiplayer-telas-crianca-20261223` também cria migration no mesmo journal: a integração
  regenera depois que as telas da criança entrarem na staging, sem `when` à mão.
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

- **"pela responsável" virou "por Marta Prado, responsável".** Conferi o Auth e o Members: nenhum
  guarda como tratar a pessoa. O nome real da criança de outra família entra entre parênteses depois
  do apelido ("3 Coruja Verde 7 (Bia, criança da Família Prado, …)"), porque a equipe vê os nomes.
- **Frases que a prancha não mostra:** os estados "Voltando" (sala retomando depois de uma queda),
  "Decidida", "Encerrada", as frases de vazio e de decisão gravada, "Muita gente com esse nome…",
  "Os números não contam as N contas de teste marcadas." e as caixas de confirmação.

## Fechamento das pendências (23/12/2026, pedido dela: nenhuma pendência)

- **Nome do jogo: guardado na sala, na criação.** Escolhi a raiz no próprio serviço: ele já lê e
  confere a cópia selada do projeto para compilar as regras, então o nome sai da mesma leitura
  (`SavedProjectResolver` → `ResolvedRoomOrigin.title` → `rooms.title`), sem confiar no navegador
  nem no BFF e sem rota nova no Members. Uma rota S2S no Members custaria uma ida por sala a cada
  lista (e nomes de projetos de crianças circulando por mais um caminho), e o Admin ainda precisaria
  saber o dono de cada projeto. O nome é só exibição (nada decide por ele); sala de publicação e
  salas de antes ficam sem nome e a tela diz "Jogo de Ana".
- **Busca no servidor, em todas as páginas.** A tela manda `q`; o BFF acha no Auth as contas e os
  perfis pelo nome (a busca unificada de perfis, que já acha a criança e a família pelo
  responsável, e a de contas), até 100 de cada, e manda ao serviço só os ids (`people`), o pedaço
  do nome do jogo (`title`, com `%` e `_` como letras) e o começo do código. O serviço filtra em SQL
  (OU entre os três) com o cursor de sempre. Mais de 100 achados: a tela pede para escrever mais.
  Auth fora do ar: 503, nunca uma lista sem filtro.
- **Uso sem as contas de teste.** As contas de teste da plataforma são as marcadas em Negócio (a
  lista de exclusões do Payments, `listMetricsExclusions`; as marcadas só pelo e-mail são achadas no
  Auth), a mesma régua dos Indicadores (`testAccountIds`). O BFF manda os ids
  (`excludeAccountIds`, até 200) e o serviço tira as salas abertas por essas contas e quem jogava
  nelas. Sem conferir a lista, o Uso não sai (503).
- **Índice `rooms_created_at_idx`** para o Uso e a lista pelo intervalo de criação.
- **Ensaio no navegador** com a sala de verdade: ver a MP-47.

## Fica de fora

- **Custos em dinheiro** (MP-54), como diz o post-it.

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
| `packages/multiplayer/tests/unit/room-title.test.ts` | 1 pass |
| `packages/multiplayer/tests/db/admin-rooms.test.ts` (busca e uso) | só no CI (`ci-multiplayer`) |

Negativos cobertos: Admin sem papel (cliente, professor, estudante) recusado no BFF, na borda e no
serviço (antes de tocar o banco); a equipe sem administração lê e não age; sessão em nome de outro
recusada; proxy recusa caminho fora da lista (`internal/grant-entitlement`), id que não é UUID e
chave de busca desconhecida; motivo vazio ou com identidade no corpo não chega à borda; a criança
e o convidado não alcançam as rotas do Admin.

## CI completo

O run do SHA final da ref de QA (`qa/multiplayer-familia-admin-20261223-e`) fica no relatório da
entrega.

## Fechamento contra o plano (24/12/2026)

Conferência da MP-48 do subplano 07 com o que está na staging, na branch
`feat/multiplayer-mp45-48-fechar-20261224` (worktree `D:/sz-mp-mp56-20261224`, base `origin/staging`
`bdac6e7a47`, com a `origin/staging` `30c011fbf9` juntada). O CI completo da entrega original ficou
verde no run [51357744356](https://github.com/informach/sistema-zero/actions/runs/51357744356) (ref
`qa/multiplayer-familia-admin-20261223-f`, SHA `6707469914`; o run `-e` citado acima foi cancelado
e superado por ele). O CI desta rodada está no fim.

Nesta rodada entrou um teste novo, `multiplayer/tests/db/admin-rooms.test.ts` "muitas salas no mesmo
instante": 48 salas, três por instante, percorridas de 7 em 7 pelo cursor `(created_at, id)`; todas
aparecem uma vez só e o total não muda entre as páginas (Postgres real, no CI).

| O plano pede | Onde está a prova | Situação |
| --- | --- | --- |
| Teste: o proxy só deixa as operações cadastradas | `admin/tests/multiplayer-admin-bff.test.ts` (`internal/grant-entitlement` recusado) | Feito |
| Endpoint por operação, motivo obrigatório, ator/data/correlação, idempotente | `admin-rooms.service.ts`, `moderation_decisions`; `tests/db/admin-rooms.test.ts` | Feito |
| Padding, vazio, carregando, erro, busca e filtros | `admin/tests/multiplayer-admin-tela.test.tsx`; pranchas `Admin-*` | Feito |
| Uso sem fixtures de QA | as contas de teste marcadas em Negócio ficam de fora (`excludeAccountIds`) | Feito |
| Autor, host, publicação/revisão, causa de fim e direito resolvido; PII restrita; denúncia com referência mínima; acesso excepcional auditado | a prancha `Admin-Salas` aprovada mostra sala, jogo, quem abriu, pessoas, aberta e estado; a denúncia mostra quem estava na sala e como entrou; nada de payload privado; decisões na Auditoria | **Parcial, seguindo a proposta:** a publicação/revisão, a causa de fim (a lista é das salas abertas) e o direito resolvido não estão nas pranchas aprovadas |
| Sem edição livre do banco | o proxy só tem as cinco operações | Feito |
| Nav, permissões, encerramento real pelo Admin | `admin/tests/nav.test.ts`; papéis no BFF, na borda e no serviço; `supervisao.spec.ts` encerra pelo Admin com a sala de verdade | Feito |
| Acessibilidade | papéis e nomes acessíveis conferidos em `multiplayer-admin-tela.test.tsx` | **Parcial:** sem Axe no navegador para o Admin (o pacote do ensaio não tem o `@axe-core/playwright`; pôr a dependência mexia no lockfile de vários pacotes e na versão do Playwright do Família, então ficou de fora) |
| Paginação com alta cardinalidade | o teste novo acima | Feito |

**Caixa da matriz:** fica aberta. Falta a ela decidir se o Admin deve mostrar publicação/revisão,
causa de fim e direito resolvido (prancha nova) e a acessibilidade automática no navegador do Admin.
Custos em dinheiro ficam na MP-54, como diz o post-it.

### Decisões tomadas pela recomendação (24/12)

1. Onde o plano pede colunas que as pranchas aprovadas não mostram, vale a proposta.
2. O teste de cardinalidade usa o serviço de verdade (48 salas), sem inserir linhas à mão no banco.

### CI desta rodada (24/12/2026)

Run completo [51585597997](https://github.com/informach/sistema-zero/actions/runs/51585597997), ref
`qa/multiplayer-mp45-48-20261224-f`, SHA `9507b75a7563da59656fee16e229813d340db56a`: **verde na
primeira tentativa** (34 jobs; `deploy-staging` pulado fora da staging). O ensaio
`familia/e2e-multiplayer/supervisao.spec.ts` passou nos quatro casos no Chromium e no WebKit, e o
teste novo "muitas salas no mesmo instante" passou no `ci-multiplayer` (Postgres real).

