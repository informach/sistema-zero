# Etapa 6.6: várias réplicas, roteamento e drenagem de releases (MP-24), 10/12/2026

Lote do plano do Multiplayer (servidor online primeiro). Branch
`feat/multiplayer-etapa6-replicas-20261210`, worktree `D:/sz-mp-servidor-20261207`, base `075fadf9bd`
(staging local com as Etapas 6.1 a 6.5). Sem integrar, sem push na staging, sem PR, sem deploy e
nada criado no Railway nem no Cloudflare. Subplano: `03-servidor-borda-e-recuperacao.md`, seção
MP-24; contratos em `00-contratos-e-decisoes.md` ("Gateway resolve `nodeBinding` opaco em registro
interno permitido"; "Redis perdido não redefine slots, direitos ou resultados; [...] admite novas
salas só depois de estabilizar o registro"). Nenhum contrato ou export do Core mudou.

## O que funciona

### Registro dos nós (`NodeRegistry.resolve(binding): Promise<TrustedNodeRoute>`)

- `src/infrastructure/presence/node-registry.ts`. Cada processo do serviço é um nó e anuncia, a
  cada 5 s e com prazo de 15 s:
  - o id do serviço (o `process_id` das salas no banco) e o `nodeBinding` (o `processId` do Colyseus,
    o que vai no bilhete e no caminho do socket);
  - o endereço interno, só `http://<IP privado>:<porta>` (RFC 1918, CGNAT ou IPv6 ULA; loopback só
    fora da produção; nome de host nunca);
  - release, kernel, versões do checkpoint e do diário, estado (`ready`/`draining`), salas abertas
    e capacidade.
- O anúncio é ASSINADO (HMAC, `MP_NODE_REGISTRY_KEY`, só deste uso). Quem escreve no Redis sem o
  segredo não consegue mandar a borda para outro lugar: anúncio adulterado, de outra chave, vencido
  ou com endereço fora da régua não vira rota.
- Redis atrás da porta `PresenceStore` (`domain/ports/presence-store.port.ts`). Produção:
  `infrastructure/presence/redis.ts`, com o cliente do próprio Bun, prazo de 1 s por operação e
  sem fila offline (comando nunca fica guardado para ser aplicado depois). Testes de unidade:
  `tests/helpers/memory-presence.ts`. Integração: o Redis real do CI.
- A batida (`node-heartbeat.ts`) relê o estado verdadeiro a cada vez (salas abertas no Colyseus do
  processo, capacidade do pool): depois de o Redis voltar vazio ou de o nó reiniciar, a capacidade
  livre se reconstrói do que existe, nunca de um contador guardado.
- `MP_NODE_ADDRESS=auto`: o IP privado do contêiner (o IPv6 ULA da rede privada do Railway; sem
  ele, o único IPv4 privado). Mais de um da mesma família, ou nenhum, recusa.

### O socket vai ao processo dono, não a uma réplica ao acaso

- A borda, com o upgrade autorizado, pergunta ao serviço (qualquer réplica, pelo upstream;
  `POST /internal/v1/socket-route` com o token interno e só `binding`, sala e geração do bilhete)
  onde está o dono (`api-gateway/src/infrastructure/ws/multiplayer-node-resolver.ts`).
- O serviço (`application/operations/node-routing.service.ts`) confere o BANCO e o REGISTRO juntos:
  sala aberta, geração do bilhete igual à da sala, posse no prazo, e o nó do `binding` é o
  `process_id` da sala. Depois de uma eleição, o binding velho não leva a lugar nenhum
  (`room-moved`, 409), nem com o nó velho ainda vivo no registro.
- A borda só aceita `{ self: true }` (o próprio upstream) ou `http://<IP privado>:<porta>`; tudo o
  mais recusa ANTES do túnel. O motivo fica no log `gateway.socket_route_refused`, nunca na resposta.
  Nada é guardado entre upgrades: não existe rota fantasma.
- A resposta externa não expõe endereço interno: a admissão e o bilhete só levam o `binding`.
- Sem sticky session por cookie: a rota vem do registro a cada upgrade.

### As rotas que só o dono atende

- `connect` (reserva de socket + bilhete), `artifact` (o jogo da sala, na memória do dono) e o aviso
  de fim chegam a qualquer réplica e são repassados ao dono pelo registro, com a mesma identidade da
  borda (`x-mp-forwarded`; repasse não repassa de novo). A criação fica no nó que a recebeu (ele vira
  o dono).

### Geração nova depois de uma eleição

- Quem tem lugar pede `seats` com a geração que conhecia e recebe a reserva com a `generation` nova
  (sala voltando ainda: `SERVICE_UNAVAILABLE`, passageiro). Sem lugar, geração velha continua
  `STALE_GENERATION`.
- O BFF (`member-shell`) segue no `connect` com a geração que o lugar devolveu e a inclui na
  admissão.
- O host do navegador (`multiplayer-client/host.ts`): `fenced` (posse perdida) deixa de ser fim de
  sessão; ele pede admissão nova. Se a sala tiver acabado, a admissão diz (`ended`).

### Drenagem (`drainNode(nodeId): Promise<DrainReport>`)

- `application/operations/drain-node.service.ts`; disparada pelo SIGTERM (`src/index.ts`) e por
  `POST /internal/v1/drain`. Drenar outro nó é recusado.
- Primeiro o nó para de criar e de trocar reserva por bilhete (anúncio `draining`; `readyz` 503).
- Com durabilidade (6.5), cada sala sai pelo diário e checkpoint: `AuthoritativeRoom.transfer`
  confirma o que esperava, grava o diário e um checkpoint, solta a posse no banco
  (`RoomRuntimeStore.release`, sem fechar nada) e tira os jogadores com `fenced`. O nó compatível
  de mais vaga (de pé, mesmo kernel, mesmos formatos, com capacidade) a retoma na hora
  (`/internal/v1/rooms/:id/recover`, a eleição normal com geração nova). Sem nó compatível, a posse
  fica solta e a varredura de um nó do mesmo kernel a retoma no prazo da retomada.
- Sem durabilidade, as salas seguem até `MP_DRAIN_GRACE_MS` (20 s); as que sobram fecham com
  `node-drained` (slot e vaga voltam).
- `DrainReport`: `finished`, `transferred` (sala, nó, geração), `released` e `closed`. Nenhuma sala
  some sem estar numa lista.
- Drenando, o nó não varre: não pega nem fecha sala de ninguém.

### Versões retidas (rollout N/N-1)

- A sala é presa ao kernel (`rooms.kernel_hash`). A eleição recusa sala de outro kernel
  (`PROTOCOL_MISMATCH`, antes de qualquer escrita): ela fica para um nó da mesma versão. Se nenhum
  aparecer no prazo, fecha com `recovery-expired`. Estado em andamento nunca é convertido.
- A drenagem só entrega a sala a nó do mesmo kernel e dos mesmos formatos de checkpoint e diário.
- Releases diferentes com o mesmo kernel se passam salas normalmente (provado na integração).

### Saúde

- `/healthz`: vivo. `/readyz`: banco respondendo, versão (kernel) carregada, servidor de pé e, com
  várias réplicas, o último anúncio aceito no registro ainda no prazo; drenando, 503.
- Redis fora: o nó não fica pronto, não abre sala nem admite, e a rota de outro nó recusa com
  `registry-unavailable`. As salas já abertas seguem (o Redis é auxiliar).

### Railway (só código; portão `RAILWAY_MULTIPLAYER_SERVICE_ID`)

- `.railway/staging-services/multiplayer.json`: `replicas: 2` (lido pelo `railway.ts`; os outros
  serviços seguem com 1), healthcheck `/readyz` com 120 s, `overlapSeconds: 30` (a release nova
  fica pronta antes de a velha receber o SIGTERM) e `drainingSeconds: 60` (a drenagem cabe antes
  do SIGKILL). preDeploy continua `db:migrate`.
- `.railway/railway.ts`: com o portão aberto, só no staging, declara o Redis
  `redis('redis-multiplayer', { region: 'us-west2' })`.
- `.railway/variables.ts`: `MP_NODE_ADDRESS`, `MP_NODE_REGISTRY_KEY`, `MP_REDIS_URL` na lista do
  serviço (que só entra na IaC com o portão). Produção não muda.

## Decisões técnicas deste lote

1. **O Colyseus continua com presença e driver locais.** O subplano cita `RedisPresence`/
   `RedisDriver`. Não usei: com eles, o matchmaker vira global e o Redis entra no caminho quente da
   sala (cada entrada, saída e atualização de listagem). Redis fora pararia salas que estão
   jogando, contra o contrato ("Redis é auxiliar"). O dono de uma sala já é fixado pelo banco
   (`process_id` + geração); o roteamento é o registro próprio assinado, e as rotas do dono são
   repassadas. O pacote continua qualificando os dois (MP-01), sem usá-los.
2. **Repasse HTTP entre réplicas** para `connect`, `artifact` e o aviso de fim, em vez de a borda
   adivinhar o dono pelo caminho HTTP.
3. **`fenced` não é fim de sessão no cliente**: a pessoa volta e o servidor diz a verdade.
4. **Segredo próprio do registro** (`MP_NODE_REGISTRY_KEY`), nada derivado do token interno, como o
   anel do diário na 6.5.

## Testes (negativos primeiro)

| Caso | Onde |
| --- | --- |
| Anúncio adulterado, de outra chave, vencido, endereço público/nome de host/loopback em produção | `multiplayer/tests/unit/node-registry.test.ts` |
| Redis fora: `registry-unavailable` no resolve, no dono e na lista, nunca rota velha | idem |
| Nó que sai do registro deixa de ser rota na hora; capacidade anunciada | idem |
| Geração velha, sala fechada, sala voltando, binding de outro nó (inclusive o próprio): nenhuma rota | idem |
| Rollout N/N-1 na drenagem: só nó do mesmo kernel e formatos, de pé e com vaga; o de mais vaga | idem |
| Sem nó compatível: posse solta (nunca convertida nem fechada); sem durabilidade: espera e fecha | idem |
| Anúncio sem Redis: nó não pronto; Redis volta vazio: capacidade reconstruída; drenando; saída | idem |
| `MP_NODE_ADDRESS=auto`: IPv6 privado primeiro, IPv4 sozinho, ambíguo e vazio recusados | idem |
| Rotas internas só com o token; sem token configurado, nada; réplica única é `self` | `multiplayer/tests/unit/http-api.test.ts` |
| Drenando: sem criar nem trocar bilhete; o dono remoto recebe o repasse; repasse não repassa | idem |
| A borda pergunta pelo dono e abre o túnel no nó do registro, não no upstream | `api-gateway/tests/multiplayer-wss.test.ts` |
| 409 (geração velha, sala mudou de dono) e 503 (registro fora, serviço fora) antes do túnel | idem |
| Endereço público, nome de host, https, caminho, credencial, sem porta, IPv6 público: nunca destino | idem |
| `fenced` volta com admissão nova (falhou antes do conserto, 14/15) | `multiplayer-client/tests/host.test.ts` |
| O BFF segue a geração nova que o lugar devolveu (falhou antes do conserto, 0/2) | `member-shell/tests/multiplayer-routes.test.ts` |
| Réplicas, drenagem, Redis e variáveis só com o portão; produção sem nada | `scripts/ci/railway-config.test.ts` |
| **Integração com dois nós e duas bordas reais** (abaixo) | `multiplayer/tests/integration/multi-node.test.ts` |

Integração (`multi-node.test.ts`): dois processos do serviço (`tests/fixtures/multiplayer-node-process.ts`,
releases `n` e `n-1`, mesmo kernel), duas bordas reais (`api-gateway` com a config real; a borda A
só conhece o nó A como upstream e a B só o nó B), o mesmo Postgres, o Redis real e o mesmo
armazenamento privado. Cada teste confere só a própria sala.

1. **"a conexão resolve o processo dono, não uma réplica aleatória"** (o do subplano): a sala nasce
   no nó B; outra pessoa entra pela borda A; o bilhete aponta o nó B na geração da sala, o socket
   chega a B, há uma cópia só da sala nos nós e a admissão não leva endereço interno. Fechada pela
   borda A, a sala sai de B (aviso repassado) e o slot volta.
2. **Redis indisponível:** o nó C (Redis apontado para uma porta fechada) não fica pronto, recusa
   criar (503) e recusa a rota de outro nó com `registry-unavailable`.
3. **Drenagem e nó reiniciando (rollout):** SIGTERM no nó B (`n-1`); o jogador sai com `fenced`; a
   sala abre no nó A com geração +1; o bilhete do nó velho não abre socket nem na geração velha nem
   na nova (sem rota fantasma); o jogador pede com a geração que conhecia, recebe a nova e o socket
   vai ao nó A; uma cópia, um slot. O nó B volta (processo novo, binding novo, release `n`) sem sala
   herdada e pronto. Fechada a sala, o slot volta.
4. **Desligamento forçado:** SIGKILL no nó B; a posse vence e a varredura do nó A retoma com
   geração +1; o binding velho não abre socket; o jogador volta na geração nova; uma cópia, um slot;
   fechada, o slot volta.

Locais (um arquivo por vez, Bun 1.3.11, sem banco): `node-registry.test.ts` 12/12,
`http-api.test.ts` 16/16, `api-gateway/tests/multiplayer-wss.test.ts` 29/29, `host.test.ts` 15/15,
`member-shell/tests/multiplayer-routes.test.ts` 22/22, `scripts/ci/railway-config.test.ts` 66/66.
O `multi-node.test.ts` precisa de Postgres, Redis e kernel: só no CI (`ci-multiplayer`).

Observação honesta: no serviço e na borda, os testes negativos foram escritos junto com a
implementação (não houve commit só com eles reprovando). Cada um discrimina o defeito: o túnel
antigo ia sempre ao upstream (o primeiro teste da borda reprovaria), e a rota sem conferir o banco
abriria o binding velho (o caso `room-moved`). No cliente e no BFF, a reprovação antes do conserto
foi observada (acima).

## Execução (CI)

- **Run `48540523796`** (ref `qa/multiplayer-etapa6-6-a`, `d74218844a`): vermelho e cancelado
  depois dos jobs que importam. Defeitos do lote, corrigidos em `c80fc4c678`:
  - tipos: recusa do destino no túnel estreitada dentro de um `||` com `closing` (o TS não
    estreita), o corpo da pergunta de rota no teste da borda, o ambiente do `rooms-app` sem os
    padrões novos e `toBe` com `string | null` na prova de várias réplicas;
  - `ci-multiplayer`: a geração lida do banco veio como texto (`"1"`, agora `::int`) e a pergunta de
    rota com o Redis fora usava sala só reservada (resposta certa, `room-moving`; agora a sala abre
    antes). Nessa mesma rodada a drenagem já tinha levado a sala ao nó A na geração 2.
- **Run `48543810326`** (ref `qa/multiplayer-etapa6-6-b`, SHA
  `c80fc4c678052eb6660cc4aabb1d5e962d82f207`), sem rerun: `ci` (agregador) verde; tipos
  (`typecheck-0` a `-3`), `ci-multiplayer`, `ci-pacotes` (com o `api-gateway`), `ci-banco`,
  `ci-demais`, `ci-sandbox`, `ci-estudio` e os demais e2e verdes.
  - `ci-multiplayer`: 23/23 (kernel e paridade), 164/164 (cliente e regras), **214/214** (serviço com
    Postgres, Redis e kernel reais), inclusive os quatro casos de `multi-node.test.ts`.
  - Fora do lote: `studio-e2e-chromium-2` terminou `cancelled` no passo do E2E (shard 2/3; os
    outros shards do Chromium, Firefox e WebKit passaram). Não mexe em nada do Estúdio; registrado,
    sem rerun.
- O CI focado foi cancelado nas duas refs.

## Ativação na staging (passo a passo, para quem coordena)

Pré-requisito: este lote integrado e publicado na staging. Com o portão fechado, nada muda no plano
(o serviço, o Redis e as variáveis novas só entram na IaC com o id).

⚠️ **Fazer tudo de uma vez.** Do passo 3 ao passo 11, o painel tem recursos que a IaC ainda não
declara (o serviço, o Redis, as variáveis da borda e dos apps): qualquer onda do staging nesse
intervalo para no plano (exclusão recusada) e precisa ser repetida depois. Avise antes de começar e
não integre nada na staging até o passo 11. Se precisar abortar, apague no painel o que criou (na
ordem inversa) e o staging volta a passar.

1. **Cloudflare (R2): o bucket privado dos checkpoints.** Criar `sz-multiplayer-checkpoints-staging`
   sem domínio público e sem acesso público. Criar um token de API do R2 com "Object Read & Write"
   restrito a esse bucket. Anotar o Account ID, o Access Key ID e o Secret Access Key.
2. **Gerar os segredos** (fora do repositório; cada um numa variável do painel):
   - `MP_JOURNAL_KEYS`: `k1:` seguido de `openssl rand -base64 32` (32 bytes). Girar depois = pôr a
     nova na frente, separada por vírgula, e manter a antiga até as salas abertas acabarem.
   - `MP_NODE_REGISTRY_KEY`: `openssl rand -base64 48`.
   - `INTERNAL_API_TOKEN` do serviço: `openssl rand -base64 48`.
3. **Railway staging: o Redis.** "+ New → Database → Redis", região `us-west2`, renomear o serviço
   para `redis-multiplayer` (o nome que o `railway.ts` declara).
4. **Railway staging: o serviço `multiplayer`.** A partir do repositório `informach/sistema-zero`,
   branch `staging`, sem diretório raiz, região `us-west2`, **2 réplicas**. Desligar o autodeploy
   nativo logo em seguida (a guarda do CI exige `enabled=false`). Sem domínio público: o serviço só
   é alcançado pela rede privada.
5. **Build e deploy iguais a `.railway/staging-services/multiplayer.json`:** construtor Dockerfile,
   `packages/multiplayer/Dockerfile`, os caminhos vigiados do arquivo, preDeploy
   `bun run --filter @sistemazero/multiplayer db:migrate`, start
   `bun packages/multiplayer/src/index.ts` (direto: ver "Ativação feita"), healthcheck `/readyz` com 120 s, overlap 30 s,
   draining 60 s e até 3 reinícios.
6. **Variáveis do `multiplayer`** (só estas; nome a mais vira exclusão no plano):
   - `NODE_ENV=production`, `APP_ENV=staging`, `PORT=3019`, `HOST=::`, `DATABASE_POOL_MAX=10`;
   - `MP_DATABASE_URL`: o mesmo Postgres do staging, por referência (`${{Postgres.DATABASE_URL}}`;
     o serviço usa o schema `multiplayer`, criado pelo preDeploy);
   - `INTERNAL_API_TOKEN`: o do passo 2;
   - `MP_SAVED_PROJECT_STORAGE_BASE_URL`: o mesmo valor de `STUDIO_GALLERY_STORAGE_BASE_URL` do
     `members` do staging;
   - `MP_CHECKPOINT_R2_BUCKET=sz-multiplayer-checkpoints-staging`, `R2_ACCOUNT_ID`,
     `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (passo 1) e `MP_JOURNAL_KEYS` (passo 2);
   - `MP_REDIS_URL=${{redis-multiplayer.REDIS_URL}}` (o endereço privado com senha);
   - `MP_NODE_REGISTRY_KEY` (passo 2) e `MP_NODE_ADDRESS=auto`.
7. **`api-gateway` do staging:** `MULTIPLAYER_URL=http://${{multiplayer.RAILWAY_PRIVATE_DOMAIN}}:3019`,
   `MULTIPLAYER_INTERNAL_TOKEN=${{multiplayer.INTERNAL_API_TOKEN}}` e `MULTIPLAYER_SOCKET_ORIGINS`
   com as origens https exatas do staging que abrem o socket (Kids e Família; decisão dela, abaixo),
   separadas por vírgula, sem barra no fim.
8. **`community-kids` e `community` do staging:** `MULTIPLAYER_SOCKET_URL` com a URL pública do
   `api-gateway` do staging (`https://…`, sem barra no fim).
9. **Conferir o plano à mão**, com o staging vinculado (Node 24, CLI 5.62.1, `npm ci --prefix
   .railway --ignore-scripts`): `MULTIPLAYER_SERVICE_ID=<id do multiplayer> railway config plan`.
   O plano não pode ter criação, exclusão nem mudança de variável, e nenhuma mudança do
   `multiplayer`, do `redis-multiplayer`, do `api-gateway` nem dos dois apps. O que sobrar de build,
   deploy ou réplicas se acerta no painel até sumir.
   - ⚠️ Ponto não provado daqui: o template do Redis cria um volume. Se o plano mostrar o volume
     (ou a configuração do `redis-multiplayer`) como mudança, PARE: me avise com o trecho do plano
     para declarar o volume com os valores do painel no `railway.ts`. Enquanto isso, apague o Redis e
     o serviço para o staging voltar a passar.
10. **Variável de repositório `RAILWAY_MULTIPLAYER_SERVICE_ID`** com o id do serviço `multiplayer`.
11. **Primeiro deploy:** disparar o CI na `staging` (`workflow_dispatch`) com
    `services=multiplayer,api-gateway,community-kids,community`.
12. **Conferência depois do deploy:**
    - nos logs do `multiplayer`, dois `app.started` com `processId` e `release` diferentes por
      réplica, sem `node.announce_failed` repetido;
    - `MP_NODE_ADDRESS=auto` escolheu o IP: se o log mostrar "achou N IPs privados", o boot falhou
      de propósito (nenhuma réplica fica pronta); avise, para trocar a regra pelo que o contêiner
      do Railway tem;
    - `/readyz` 200 nas duas (pelo healthcheck do deploy);
    - uma sala do laboratório pela borda (Kids ou Família, conta da equipe), com uma segunda pessoa;
    - um redeploy do `multiplayer` com a sala aberta: nos logs, `app.drained` com `transferred` 1 e a
      sala continuando no outro processo (o jogador volta sozinho).

## Ativação feita (11/12/2026)

- Passos 1–2 (10/12): bucket `sz-multiplayer-checkpoints-staging` privado, token R2 restrito a ele,
  segredos gerados fora do repositório.
- Passo 3: `redis-multiplayer` (template Redis 8.2, us-west2, volume `/data`, sem TCP proxy).
- Passos 4–6: `multiplayer` (2 réplicas us-west2, Dockerfile, sem domínio público), configuração do
  arquivo do serviço e as variáveis listadas; os segredos entraram pela CLI (`--stdin`). A origem
  (repositório, branch `staging`) foi ligada por último e já subiu um primeiro deploy nativo; o
  autodeploy nativo foi desligado logo depois (`serviceInstanceAutoDeployUpdate`,
  `enabled=false` conferido).
- Passos 7–8: as três variáveis da borda e `MULTIPLAYER_SOCKET_URL` nos dois apps.
- Passo 9: plano com o id = nada a mudar (o volume do Redis não aparece); contraprova sem o id = 7
  exclusões (as variáveis, o serviço e o Redis).
- Passo 10: `RAILWAY_MULTIPLAYER_SERVICE_ID` posta antes do deploy seguinte.
- Passo 11: CI 48692552295 (`services=auto` desde a61e0cc88e, que inclui o Multiplayer pelo Core):
  guarda do autodeploy e plano verdes; `multiplayer` e `api-gateway` publicados em 4cece7cad0.
- Passo 12: dois `app.started` com `processId` diferentes, sem `node.announce_failed`, sem aviso
  nem erro; `/readyz` pelo healthcheck. **Achado:** na troca de deploy, o Railway mandou o SIGTERM
  e o servidor não registrou nem `app.shutdown`: `bun run --filter … start` não repassa o sinal ao
  processo do servidor, então a drenagem nunca rodava (o Members, com o entrypoint direto,
  registra `app.shutdown signal=SIGTERM`). Conserto: a partida passa a ser
  `bun packages/multiplayer/src/index.ts` (arquivo do serviço e `CMD` do Dockerfile). O mesmo
  defeito vale para os serviços que ainda partem por `bun run --filter` (api-gateway, auth,
  catalog, payments e outros): desligamento sem a rotina deles.

- Conserto da partida integrado em 4b66a87166 (CI 48702540923, onda completa verde). Redeploy do
  `multiplayer` (f8a10710) com a partida nova: as duas réplicas antigas registraram
  `app.shutdown signal=SIGTERM` e `app.drained` (transferred 0, sem sala aberta) em menos de 1 s;
  as novas, dois `app.started` com `processId` diferentes.
- **Achado da onda:** ao aplicar a mudança de configuração do `multiplayer` (o comando de partida),
  o próprio Railway disparou um deploy da origem sem branch, que caiu na cabeça da `main`
  (16a89d7913, sem o pacote: FAILED, "couldn't locate the dockerfile"). O CI publicou o SHA certo
  logo depois. Vale para os serviços de origem sem branch (Institutions, Escola, IA, Multiplayer):
  mudança de build/deploy no arquivo do serviço gera esse deploy extra da `main`; nos que existem na
  `main`, ele pode subir por instantes o código da `main` até a onda do CI chegar.

## Pendências

- A sala pela borda com duas pessoas (conta da equipe) e um redeploy com a sala aberta
  (`transferred` 1).
- O deploy extra da `main` quando a IaC muda a configuração de um serviço de origem sem branch.
- O volume do Redis do template no plano da IaC (passo 9): não dá para provar sem o painel.
- `MP_NODE_ADDRESS=auto` supõe um IP privado por família no contêiner do Railway; conferido no
  passo 12.
- A conexão de 30 minutos e o proxy do Railway continuam para a homologação na staging (6.3).
- Coletor de objetos órfãos e compactação do diário (6.5) continuam abertos.
- O prazo das voltas do host (cerca de 8 s no total) cobre a drenagem (retomada na hora), mas não
  a queda forçada (posse de 10 s + varredura de 5 s): no SIGKILL, a sessão do navegador pode
  acabar como `transport` antes de a sala voltar; a pessoa entra de novo pela tela. Esticar as
  esperas até o prazo da retomada (60 s) é decisão de produto (abaixo).

## Decisões que só ela pode tomar

1. Aceitar o Colyseus sem `RedisPresence`/`RedisDriver` (decisão técnica 1), registrando o desvio
   do texto do subplano.
2. As origens de `MULTIPLAYER_SOCKET_ORIGINS` no staging (Kids, Família, Admin?).
3. Duas réplicas no staging (custo) e os prazos: drenagem de 20 s sem durabilidade, overlap de
   30 s e draining de 60 s.
4. Se a volta do navegador deve insistir até 60 s depois de uma queda forçada (hoje ~8 s).
