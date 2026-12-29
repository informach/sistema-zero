# Multiplayer: infraestrutura por ambiente (MP-59)

Inventário do que o serviço de salas usa em cada ambiente, de onde vem cada configuração e como
implantar, conferir e voltar atrás. Sem valor de segredo: só nomes, ids e onde o valor mora. O
plano é a MP-59 de
[`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md);
o recibo é [MP-59-INFRA-20261227](../../qa/multiplayer/MP-59-INFRA-20261227.md).

## Ambientes e ids do Railway

Projeto `sistema-zero` `415d5a1c-5f75-432c-8445-b395d0977ce3`. Lidos no Railway em 27/12/2026.

| Peça | Staging (`f634cff6-aafb-4804-8b69-172fad4e946e`) | Produção (`19c212a5-85c0-493c-9630-a7a0569e8412`) |
| --- | --- | --- |
| Serviço `multiplayer` | `b17a9c56-af5d-47d6-b931-b68270c9fd16`, 2 réplicas em `us-west2`, sem domínio público e sem proxy TCP (só `multiplayer.railway.internal:3019`) | Não existe (decisão: só staging até a abertura; ver "Produção") |
| Redis `redis-multiplayer` | `fc39f624-0adf-4e0d-bab0-0496b2791a79`, `redis:8.2` com `--requirepass`, só rede privada (`redis.railway.internal`), sem proxy TCP, volume com backup diário/semanal/mensal | Não existe |
| Postgres | `Postgres` `6c5d1cb9-3756-443a-a352-06068d34ca30`, schema `multiplayer` com journal de migrations próprio | O mesmo serviço, quando o Multiplayer existir |
| Bucket dos checkpoints (Cloudflare R2, privado) | `sz-multiplayer-checkpoints-staging`, token só deste bucket | Não existe |
| Borda pública (api-gateway) | `2b7748bc-d3e3-4aff-bd94-3f514b53c44f`, `https://api-gateway-staging-9fa3.up.railway.app` (o único caminho público da staging) | Mesmo id, sem `MULTIPLAYER_URL` (sem rotas do Multiplayer) |
| Quem fala com o serviço | Members `aa282801-ffba-477c-af6d-394b2f4f9af9` (quem hospeda, avisos), Auth `8c57d71d-3a8e-48f1-9627-63f1528b9a48` (avisos), Hub `00b27b18-0587-460b-ba90-b6b24c423e45` (publicação retirada), institutions `3c791a84-6eff-49a1-b282-8953447eab9b` (escola), Kids `fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f` e Família (`community`) `9df1b493-4cea-4b36-bec8-7299f054c17d` (socket) | — |
| Variável de repositório do portão | `RAILWAY_MULTIPLAYER_SERVICE_ID` (o id acima) | `RAILWAY_PRODUCTION_MULTIPLAYER_SERVICE_ID` (vazia; o controller recusa o nome `multiplayer` enquanto vazia) |

A definição de build/deploy mora em [`.railway/staging-services/multiplayer.json`](../../../.railway/staging-services/multiplayer.json)
e só entra na IaC com o portão (`.railway/staging-gates.mjs`). O que está no Railway bate com ela:
Dockerfile `packages/multiplayer/Dockerfile`, `preDeployCommand` com o `db:migrate`, `healthcheckPath
/readyz` (120 s), `overlapSeconds 30`, `drainingSeconds 60`, `restartPolicyMaxRetries 3`. A origem do
serviço é o repositório **sem branch**: um `railway redeploy --from-source` pega a `main`. Na staging,
implantar sempre pelo SHA completo (abaixo).

## Configuração: o que o plano pediu e o nome real

Todos os nomes reais estão em [`.railway/variables.ts`](../../../.railway/variables.ts) (lista
`multiplayer` e os portões dos outros serviços) e são conferidos no boot por
[`env.ts`](../../../packages/multiplayer/src/infrastructure/config/env.ts). `pendente` conta como
ausente.

| Nome no plano | Nome real | Onde | Observação |
| --- | --- | --- | --- |
| `MP_DATABASE_URL` | `MP_DATABASE_URL` | multiplayer | Só este banco; o de outro serviço é recusado. |
| `MP_REDIS_URL` | `MP_REDIS_URL` | multiplayer | `${{redis-multiplayer.REDIS_URL}}`. **Obrigatória com `APP_ENV`** (MP-59). |
| `MP_PUBLIC_WSS_ORIGIN` | `MULTIPLAYER_SOCKET_URL` | community-kids, community | A base https pública da borda; o socket sai por ela. |
| `MP_ALLOWED_WEB_ORIGINS` | `MULTIPLAYER_SOCKET_ORIGINS` | api-gateway | Origens https exatas por ambiente; inválida desliga o Multiplayer na borda. |
| `MP_TICKET_PRIVATE_KEY`, `MP_TICKET_PUBLIC_KEYS` | Substituídas: anel HMAC com `kid` (MP-59), `MP_SOCKET_TICKET_KEYS`; sem ele, a chave derivada por finalidade do `INTERNAL_API_TOKEN` (`legado`) | multiplayer (`MP_SOCKET_TICKET_KEYS`) e api-gateway (`MULTIPLAYER_SOCKET_TICKET_KEYS`, o mesmo valor) | Quem emite e quem confere o bilhete são só o serviço e a borda; não há terceiro que precise de chave pública. Bilhete de 15 s, prova da borda de 10 s, `jti` usado uma vez no banco. A primeira chave do anel assina, todas conferem. |
| `MP_INTERNAL_HMAC_KEY` | `INTERNAL_API_TOKEN` e um token por par | multiplayer | `MP_MEMBERS_HOSTING_TOKEN`, `MP_REVOCATION_TOKEN`, `MP_SCHOOL_TOKEN`, `MP_WORLD_MAP_SECRET`: cada par com o seu, nunca reaproveitado. |
| `MP_MEMBERS_BASE_URL` | `MP_MEMBERS_URL` | multiplayer | Endereço privado (`*.railway.internal`). |
| `MP_RUNTIME_BASE_URL` | `MP_WORLD_MAP_RUNTIME_URL` | multiplayer | https em produção. |
| `MP_MAX_ACTIVE_ROOMS` | `MP_MAX_ACTIVE_ROOMS` | multiplayer | Só baixa o teto (provisório 21). Staging: `2` desde 25/12; voltar = `21`. |
| `MP_SIMULATION_PROCESS_COUNT` | Constante `KERNEL_PROCESSES_PER_NODE = 4` | código (`process-pool.ts`) | Limite explícito do pool; faz parte do escopo do certificado de carga (MP-60). |
| `MP_NODE_ID` | `processId` de cada processo e `MP_NODE_ADDRESS=auto` | multiplayer | Derivado por instância no boot. |
| `MP_RELEASE_SHA` | `RAILWAY_GIT_COMMIT_SHA` (injetada pelo Railway) e `MP_RELEASE` | multiplayer | SHA completo validado no boot; o nó o diz em `/internal/v1/node` (`commit`) e no `app.started`. |
| `MP_ARTIFACT_MANIFEST_URL`, `MP_ARTIFACT_VERIFY_KEY` | Substituídas: manifesto MP-53 versionado e kernel pelo hash | repositório | O serviço carrega o kernel versionado (`COMMITTED_KERNEL_HASH`) e confere o hash; publicar os artefatos num endereço definitivo é passo de lançamento. |
| `MP_CHECKPOINT_R2_ENDPOINT` | Derivado de `R2_ACCOUNT_ID` | multiplayer | — |
| `MP_CHECKPOINT_R2_BUCKET` | `MP_CHECKPOINT_R2_BUCKET` | multiplayer | Bucket privado, separado dos artefatos públicos. **Obrigatória com `APP_ENV`** (MP-59). |
| `MP_CHECKPOINT_R2_ACCESS_KEY_ID`, `..._SECRET_ACCESS_KEY` | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | multiplayer | Token só do bucket dos checkpoints. |
| `MP_CHECKPOINT_ENCRYPTION_KEYS` | `MP_JOURNAL_KEYS` | multiplayer | Anel `id:base64` (32 bytes): a primeira cifra, as outras decifram. |

Outras do serviço: `APP_ENV`, `NODE_ENV`, `PORT`, `HOST`, `DATABASE_POOL_MAX`, `MP_HOSTING_POLICY`
(`members` na staging), `MP_INSTITUTIONS_URL`, `MP_SAVED_PROJECT_STORAGE_BASE_URL`,
`MP_NODE_REGISTRY_KEY`, `MP_NODE_ADDRESS`, `MP_MONTHLY_BUDGET_BRL` (`150` na staging), `R2_ACCOUNT_ID`.
Em 27/12/2026 a staging tinha todas com valor real (conferido só o nome e se é vazio/`pendente`).

Anéis com `kid` (MP-59, declarados em `.railway/variables.ts`; ausentes, vazios ou `pendente`
valem como só `legado`, o comportamento de antes): `MP_SOCKET_TICKET_KEYS` no `multiplayer` com o
MESMO valor em `MULTIPLAYER_SOCKET_TICKET_KEYS` no `api-gateway` (bilhete do socket e prova da
borda), e `MP_NODE_REGISTRY_KEYS` no `multiplayer` (anúncio dos nós). Formato e passos em
[rotação de chaves](rotacao-chaves.md).

### O que o boot recusa (fail-fast)

Com `NODE_ENV=production` (também na staging): sem `INTERNAL_API_TOKEN` (16+), sem `APP_ENV`,
diretório local de checkpoint, studio-runtime da foto do mundo em http. Com `APP_ENV` (staging ou
produção, sempre várias réplicas): sem `MP_REDIS_URL` (cada réplica viraria a única rota) ou sem
`MP_CHECKPOINT_R2_BUCKET` (a drenagem fecharia a sala em vez de retomá-la); e as dependências de cada
um (registro e endereço dos nós; conta, credencial e anel do diário). Commit que não é SHA completo.
Anel do bilhete ou do registro em formato inválido, ou com `legado` sem o segredo de antes
(`INTERNAL_API_TOKEN` ou `MP_NODE_REGISTRY_KEY`). Na borda, o anel inválido desliga o Multiplayer
(com aviso no registro, sem o valor).
Teste: `packages/multiplayer/tests/unit/deployed-config.test.ts`.

## Imagem e processo

- Bases fixadas por digest (`oven/bun:1.3.11`, `uv:0.13.7`); o `uv` sai da imagem depois de instalar
  o CPython 3.14.2 do analisador; `.dockerignore` tira `.env`, `.git` e `node_modules`.
- `USER bun` (sem privilégio); o Bun é o PID 1, então o SIGTERM do Railway chega e o nó drena.
- `/healthz` (vivo) e `/readyz` (banco, kernel, lápides, relógio alinhado ao banco e anúncio aceito
  no registro; drenando = 503).
- Limites no serviço: capacidade global (`MP_MAX_ACTIVE_ROOMS`), 4 processos de kernel por nó, sala
  nova recusada com 90% da memória do contêiner, corpo de 4 KiB (256 KiB só na criação), pool do
  banco (`DATABASE_POOL_MAX`). O limite de CPU/memória do contêiner no Railway (`limitOverride`) não
  está declarado: entra com a certificação de carga no tamanho da abertura (MP-58/MP-62), e mudar
  qualquer um desses números invalida o certificado (MP-60).

## Implantar na staging

1. Só depois do push na `staging` com o CI verde (ou com a qualificação manual da coordenação).
2. Pelo SHA completo, nunca `railway redeploy --from-source` (pega a `main`):
   `serviceInstanceDeployV2(serviceId: "b17a9c56-af5d-47d6-b931-b68270c9fd16", environmentId:
   "f634cff6-aafb-4804-8b69-172fad4e946e", commitSha: "<SHA completo>")`, que é o que o
   `deploy-staging` faz.
3. O `preDeploy` roda as migrations; o `/readyz` só fica verde com o anúncio aceito. As réplicas
   antigas drenam (60 s) e soltam as salas para a retomada.

## Conferir o deploy (commit dentro do contêiner)

- Nos logs de cada réplica do deploy novo, o `app.started` traz `commit` (o SHA), `release` (o id do
  deploy) e `processId` (o id da réplica). As duas réplicas precisam dizer o SHA pedido, com
  `processId` diferentes. Antes da correção da MP-63 o redator dos registros escondia o SHA
  (`commit="[redigido]"`); desde ela, o campo `commit` sai quando é um SHA de 40 hexadecimais.
- Dentro do contêiner (`railway ssh` no serviço), sem imprimir o token:
  `bun -e "const r=await fetch('http://127.0.0.1:'+process.env.PORT+'/internal/v1/node',{headers:{'x-internal-token':process.env.INTERNAL_API_TOKEN}});const j=await r.json();console.log(j.processId,j.commit,j.state,j.ready,j.capacity)"`
  Esperado: o `processId` do `app.started` daquela réplica, o SHA pedido, `ready true`.
  `commit null` reprova (deploy que não veio do GitHub). O id da réplica também vem em `node`
  (o mesmo valor); não existe campo `nodeId`.
- Borda pública, sem conta (fumaça de 27/12/2026 15:47 UTC): upgrade sem bilhete → 401; bilhete falso
  → 401; origem fora da lista ou sem origem → 403; `/readyz` da borda 200. Com conta de teste, a prova
  longa é a do recibo [MP-20/24](../../qa/multiplayer/MP-20-24-STAGING-20261225.md)
  (`scripts/multiplayer/prova-staging-sala.ts`).

## Voltar atrás

- Código: redeploy do deployment anterior do `multiplayer` (id na lista de deployments), que drena
  as réplicas novas; a sala volta pelo diário (N/N-1 provado na MP-58). Deploy novo que não fica
  pronto (configuração recusada no boot) nunca recebe tráfego: o anterior continua.
- Capacidade: `MP_MAX_ACTIVE_ROOMS` só baixa o teto; o valor de volta na staging é `21`.
- Banco: migrations só aditivas; a volta de código não desfaz migration.

## Rotação de segredos

- `MP_JOURNAL_KEYS`: pôr a chave nova na frente do anel (`novo:base64,antigo:base64`), implantar;
  tirar a antiga depois de passar o prazo de retenção do diário.
- `MP_SOCKET_TICKET_KEYS` (= `MULTIPLAYER_SOCKET_TICKET_KEYS` da borda) e `MP_NODE_REGISTRY_KEYS`
  (MP-59): anéis com `kid`, girados em três passos (aceitar a nova, assinar com a nova, tirar a
  antiga depois de 1 minuto), cada passo nos dois lados em qualquer ordem, sem nenhum upgrade
  recusado nem réplica escondida. Roteiro em [rotação de chaves](rotacao-chaves.md).
- `INTERNAL_API_TOKEN` (= `MULTIPLAYER_INTERNAL_TOKEN` da borda): trocar nos dois e implantar os
  dois; até os dois estarem no ar, as rotas do Multiplayer na borda respondem 401. Com o anel do
  bilhete sem `legado`, o socket não depende dele. Sem o anel (ou com `legado`), o bilhete e a
  prova ainda derivam dele: o upgrade novo é recusado nessa janela (bilhete de 15 s) e a pessoa
  tenta de novo; quem já está na sala não cai.
- `MP_NODE_REGISTRY_KEY` sozinho (sem o anel): trocar e implantar; enquanto as réplicas antigas
  drenam, o anúncio delas é recusado e as salas delas voltam pelo diário. Prefira o anel.
- Tokens de par (`MP_MEMBERS_HOSTING_TOKEN`, `MP_REVOCATION_TOKEN`, `MP_SCHOOL_TOKEN`,
  `MP_WORLD_MAP_SECRET`): trocar nos dois lados do par e implantar os dois.
- Nunca o mesmo valor em staging e produção.

## Alarmes (o que olhar e onde)

Nos logs do serviço `multiplayer` no Railway (JSON por linha, redigidos):

| Evento | O que quer dizer | O que fazer |
| --- | --- | --- |
| `capacity.alert` (`warn`) | Capacidade ou orçamento passou de 70/85/95% (MP-54) | Ver o painel do Admin; decidir capacidade e orçamento ([capacidade e custos](capacidade-e-custos.md)). |
| `capacity.refused` | Sala nova recusada por capacidade | Esperado no teto; se for `node-memory`, olhar a memória da réplica. |
| `room.recovery_failed`, `room.recovery_closed` | A sala sem dono não voltou pelo diário | Conferir o R2 e o anel do diário; a sala fecha sem resultado. |
| `room.checkpoint_failed` | Checkpoint recusado | Se repetir, o R2 está fora; com 60 s sem durabilidade a sala fecha (`durability-lost`). |
| `node.drain_handoff_failed`, `node.drain_peers_unavailable` | A drenagem não passou a sala ao par | A sala volta pela retomada; repetido, olhar o registro (Redis). |
| `/readyz` 503 fora de deploy | Banco, Redis, relógio ou lápides | O nó não recebe sala nova; ver o motivo no log anterior. |

## Produção

O Multiplayer ainda não existe na produção. A abertura é a MP-62 (com a decisão da dona) e pede, na
ordem: criar o Redis e o bucket privado de produção; criar o serviço com a mesma definição de
build/deploy da staging (sem deploy nativo); criar as variáveis com valores próprios de produção;
declarar o serviço na IaC de produção atrás de um portão (hoje o `railway.ts` de produção lê só
`services/`, e o plano de produção precisa ficar vazio para a onda); preencher
`RAILWAY_PRODUCTION_MULTIPLAYER_SERVICE_ID`; incluir o id na lista literal de primeira implantação do
controller; e implantar pela onda do controller, que já põe o Multiplayer depois do Members e do
Auth e antes da borda e dos apps (MP-60). Só depois a borda ganha `MULTIPLAYER_URL`,
`MULTIPLAYER_INTERNAL_TOKEN` e as origens https de produção.
