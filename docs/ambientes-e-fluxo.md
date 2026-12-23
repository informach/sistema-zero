# Ambientes & fluxo de desenvolvimento

> Fonte da verdade operacional de **git → CI → staging → produção**. Atualize este
> documento quando o fluxo ou a topologia mudarem.

## Fluxo de git (desde 06/2026)

A `main` é **protegida por ruleset** no GitHub (`protege-main`): push direto é
rejeitado, force-push e deleção bloqueados, e **todo merge exige PR com os sete
checks de CI verdes**: `ci`, `community-kids-e2e`, os três shards
`studio-e2e-chromium-1/2/3`, `studio-e2e-firefox` e `studio-e2e-webkit`.
Também exige `railway-config-plan`, que valida o plano de infraestrutura de produção.
O ruleset permite apenas merge commit em main, sem squash ou rebase
(0 aprovações exigidas — time solo; o GitHub não permite aprovar o
próprio PR). A branch **`staging`** é a integração contínua do dia a dia.

```
feature/minha-coisa          (a partir da staging)
   │  PR → staging           (CI roda no push da staging — canário)
   ▼
staging                      → deploy no AMBIENTE staging do Railway → testar
   │  PR → main              (checks de aplicação e infraestrutura)
   ▼
main                         → deploy em PRODUÇÃO
   │  sincronização automática (fast-forward)
   └──→ staging              → mesmo commit após a promoção
```

Regras práticas:

- **Merge de `staging` → `main` SEMPRE com merge commit** (`gh pr merge --merge`).
  Squash faria a staging (branch longa) divergir da main e os commits antigos
  reapareceriam no diff do PR seguinte.
- Após o merge, o workflow **Sincronizar staging** avança staging para o commit
  de main. Não usa force push. Se staging já contiver main e trabalho mais novo,
  preserva esse trabalho; se houver divergência, falha sem alterar a branch.
  Nesse caso, integrar main em staging com merge e resolver os conflitos antes
  da próxima promoção.
- Se só o histórico mudou, sem mudança nos arquivos, a sincronização não repete
  o deploy de staging. Se recebeu código diferente, como um hotfix de produção,
  dispara o CI com `services=auto` e o SHA anterior de staging.
- O CI (`.github/workflows/ci.yml`) roda `biome ci` + `bun test` + `typecheck` de
  **todos** os pacotes (bun 1.3.11) e os cenários Playwright focados do Jogo 2D
  e Jogo 2D Avançado em Chromium, em PR para a main e em push na staging.
  ⚠️ As suítes passam **sem nenhum `.env`** (fakes; `tests/db` do auth se auto-pulam
  sem banco) — teste novo não pode depender de env local.

## Preservação das funcionalidades existentes em toda promoção

**Antes da primeira promoção com a regra de 23/12/2026**, executar e registrar o
[checklist de cursos avulsos](cursos-avulsos.md). A venda vale por seis meses e a decisão
inclui compras passadas. O deploy do Catálogo não corrige sozinho as matrículas antigas.
Conferir os termos já aceitos e a continuidade do acesso por assinatura.


Toda promoção de funcionalidade ou correção deve comprovar que os fluxos existentes continuam
funcionando. Esta exigência vale para todas as entregas, inclusive hotfixes. CI verde, build pronto
e healthcheck aprovado são necessários, mas não substituem a verificação dos fluxos do produto.

Antes da implantação, registrar no plano da entrega:

1. O SHA candidato, os serviços que serão implantados, as dependências compartilhadas alteradas
   e os fluxos existentes que podem ser afetados. Preservar os commits de outras frentes já em
   produção e integrar o código também em staging.
2. As evidências de regressão da candidata exata. Para mudanças nos editores, armazenamento,
   aulas ou publicação de projetos, conferir abrir trabalho anterior, editar, salvar, reabrir,
   continuar entre aulas e partes, enviar e compartilhar, preservando código, blocos e materiais.
   Incluir troca de perfil e conflitos entre abas quando a mudança atravessar essas fronteiras.
3. O resultado dos testes automatizados e da conferência funcional em staging, com dados de teste
   e versões anteriores representativas. Uma falha não resolvida em fluxo afetado bloqueia a
   promoção; não remover testes nem enfraquecer validações para liberar a candidata.
4. A recuperação prevista para código e dados. Preservar o estado anterior antes de reparos e
   distinguir rollback de aplicativo da recuperação de trabalhos de alunos: um não desfaz o outro.
5. A conferência após a implantação, no artefato realmente publicado, e o acompanhamento de erros.
   Só declarar a entrega concluída depois dessa conferência; registrar qualquer limite pendente.

Builds, suítes de testes, processamento de mídia e outras operações pesadas rodam nos workflows
do GitHub ou nos serviços remotos apropriados. A máquina local fica com edição, consultas
limitadas e conferências leves. Nenhum conjunto de testes prova ausência absoluta de falhas;
o registro deve indicar o que foi exercitado e a evidência obtida, sem prometer risco zero.

## Desempenho como critério de entrega

Toda melhoria em staging e toda promoção para produção deve preservar a rapidez dos fluxos
existentes. Para aulas, medir abertura das partes, editor pronto para uso, primeira página legível
do livro, verificar objetivos e resposta recebida até liberar a próxima ação. Comparar a candidata
exata antes/depois em condições equivalentes, distinguindo primeira abertura e uso aquecido.

Registrar no plano as medidas, condições de CPU/rede, bytes e memória, além da preservação dos
projetos e dos veredictos. Healthcheck e build não qualificam experiência rápida. Regressão de
desempenho sem resolução em fluxo afetado bloqueia promoção; não reduzir validações ou remover
funcionalidade para aparentar melhora. Executar testes e perfis pesados no GitHub/serviço remoto.
A investigação urgente e as metas iniciais estão em
[desempenho das aulas](superpowers/plans/2026-12-05-aulas-desempenho.md).

## Ambientes no Railway (projeto `sistema-zero`)

Dois environments, **Postgres separado em cada um** (1 schema por serviço em ambos):

| | `production` | `staging` |
|---|---|---|
| Código | branch `main` | branch `staging` |
| Postgres | próprio | próprio (isolado; migrations via preDeploy; seed do catálogo idempotente) |
| Efí Pay | **produção** (`EFI_SANDBOX=false`) | **homologação** (`EFI_SANDBOX=true`; payments roda `NODE_ENV=development` — o fail-fast dele recusa sandbox em production) |
| Webhook Pix Efí | registrado p/ `payments-production-…` | registrado p/ `payments-staging-…` (conta sandbox) |
| JWT (auth) | chave RS256 de prod | **chave RS256 própria** (`auth-key-staging-1`) — token de staging NÃO vale em prod |
| R2/Vimeo (admin/community) | buckets `comunidade-sistema-zero[-privado|-ugc]`, pasta Vimeo de prod | buckets `testes`/`testes-privado`/`testes-ugc`, pasta Vimeo "Testes" |
| SendGrid | chave de prod | chave de dev |
| WhatsApp (Evolution) | instância `principal` pareada | instância `principal` própria, pareada |
| Sentry | ligado (1 projeto por serviço) | **desligado** (`SENTRY_DSN` removido — staging não polui as issues) |

URLs públicas:

| App | Produção | Staging |
|---|---|---|
| Funil (site de vendas) | `https://sistemazero.com.br` (apex — domínio Railway: `funnel-production-5525.up.railway.app`) | `https://funnel-staging-c4a5.up.railway.app` |
| Admin | `https://admin-production-aeb0.up.railway.app` | `https://admin-staging-f8fe.up.railway.app` |
| Área do aluno | `https://comunidade.sistemazero.com.br` | `https://community-staging-66f2.up.railway.app` |
| API Gateway (borda) | `https://api-gateway-production-592a.up.railway.app` | `https://api-gateway-staging-9fa3.up.railway.app` |
| Atendimento (helpdesk-app) | `https://atendimento.sistemazero.com.br` | domínio gerado pelo Railway |
| Marketing (marketing-app) | `https://marketing.sistemazero.com.br` | `https://marketing-app-staging-cb28.up.railway.app` |

Os três consoles da equipe (admin, atendimento e marketing) se apontam pelo menu do avatar, em
nova aba, e cada um continua com login próprio. As URLs são envs OPCIONAIS de cada app, por
ambiente: admin `HELPDESK_APP_URL` + `MARKETING_APP_URL`; helpdesk-app `ADMIN_APP_URL` +
`MARKETING_APP_URL`; marketing-app `ADMIN_APP_URL` + `HELPDESK_APP_URL`. Ausente, o link some.
O menu também traz sempre os Bastidores da Informach (`https://admin.informach.com.br/`, fixo).
As seis estão criadas nos dois ambientes e registradas em `.railway/variables.ts`.

> Login no admin/community de **staging**: superadmin próprio (mesmo e-mail de
> prod, senha separada — gerada no setup e entregue fora do repo).

### Anexos UGC na moderação

O Admin precisa de `R2_UGC_BUCKET` com o mesmo bucket usado pelos apps de comunidade
(`testes-ugc` em dev/staging; `comunidade-sistema-zero-ugc` em produção). A tela de
moderação pede autorização ao Hub e só então gera um GET pré-assinado de curta duração;
`storageRef` nunca chega ao navegador.

No CORS desses dois buckets, mantenha `GET`/`HEAD` liberados para
`http://localhost:3005`, `https://admin-staging-f8fe.up.railway.app`,
`https://admin-production-aeb0.up.railway.app` e `https://admin.sistemazero.com.br`,
além das origens já usadas pelos apps de comunidade. A ordem segura de rollout é:
Hub + migration `0008_moderation_reporter_snapshot`; depois Admin com
`R2_UGC_BUCKET` e o CORS já atualizado.

### Limpeza durável das criações excluídas

O `community-kids` precisa de `CREATION_CLEANUP_CRON_SECRET` (mínimo 24 caracteres) em staging e
produção. Configure um scheduler para fazer `POST /api/internal/creation-cleanups` a cada 5
minutos, com `Authorization: Bearer <segredo>`. A rota reivindica jobs duráveis no Members via
gateway HMAC e remove do `R2_UGC_BUCKET` os blobs de contas excluídas depois de expirarem as URLs
PUT pré-assinadas. Resposta `200 {completed,failed}` é execução normal; `401` indica segredo
divergente, `503` configuração ausente e `502` falha ao reivindicar no upstream.

Ordem de rollout: migration Members `0068_account_deletion_cleanup` → Members → gateway →
community-kids com a env e o scheduler configurados → Admin/Auth. Não publique o novo fluxo de
exclusão antes de a fila e o worker estarem disponíveis.

**O scheduler É o Worker `packages/creation-cleanup-cron`** (Cloudflare, cron `*/5 * * * *`,
publicado 19/08/2026 como `sistemazero-creation-cleanup-cron`): um Worker só, que bate nos DOIS
ambientes em paralelo com o segredo de cada um em Secret do Worker (`STAGING_SECRET`/
`PRODUCTION_SECRET` = o `CREATION_CLEANUP_CRON_SECRET` do app correspondente; as URLs são `vars`
no `wrangler.jsonc`). Alvo sem URL/segredo é pulado com aviso; status ≠ 200 e erro de rede viram
log (`wrangler tail`), nunca exceção. ⚠️ Como o `studio-runtime`, **merge NÃO publica**: mudou o
Worker → `bun run deploy` dentro do pacote; rotacionou o segredo no Railway → `wrangler secret
put` do lado correspondente (os dois precisam bater, senão 401 a cada 5 min).

## Deploys

### Promoção comum

1. Integrar o trabalho na branch staging e aguardar **todo o workflow CI**,
   incluindo os testes de navegador e `deploy-staging`.
2. Conferir a mudança no ambiente staging.
3. Abrir o PR `staging` → `main`, aguardar todos os checks e usar **Create a merge
   commit**. Pela CLI: `gh pr create --base main --head staging`, seguido de
   `gh pr merge --merge <número-do-PR>` após os checks.
4. O workflow de configuração aplica o plano de produção salvo no PR. O Railway
   aguarda os workflows de main (**Wait for CI**) e publica automaticamente os serviços afetados. Acompanhar
   os deployments até `SUCCESS` e conferir os healthchecks do que mudou.
5. Conferir o workflow **Sincronizar staging**. Ao terminar, sem trabalho novo
   concorrente, main e staging apontam para o mesmo commit.

Para atualizar a cópia local, com a árvore de trabalho limpa:

```bash
git fetch origin
git switch staging
git pull --ff-only origin staging
git rev-list --left-right --count origin/main...origin/staging
git diff --exit-code origin/main origin/staging
```

Logo após uma promoção completa, a contagem esperada é `0 0` e o diff é vazio.
Novas funcionalidades fazem staging avançar normalmente até a próxima promoção.

Se o dispatch do CI falhar **depois** de staging avançar, use o SHA `before`
registrado no log da sincronização para recuperar a publicação:
`gh workflow run ci.yml --ref staging -f services=auto -f before_sha=<SHA-anterior>`.
Reexecutar apenas a sincronização não repete um dispatch que já falhou.

### Mudanças que precisam de sequência própria

Conversões de dados e alterações incompatíveis de contrato/banco precisam de
plano de rollout. O merge comum não executa importações de cursos ou tutoriais,
conversões de jogos nem publica Workers Cloudflare. Migrações normais continuam
no preDeploy do serviço; devem ser compatíveis com a versão ainda em execução.

Para consultar a promoção ampla de staging para produção de 27/09/2026, usar o
[plano completo de promoção](superpowers/plans/2026-09-27-promocao-producao.md), com
[diagnóstico dos ambientes e dos dados](plans/2026-09-27-promocao-producao-design.md).
Ele atualiza a ordem das releases, a conversão dos jogos, a preservação dos cursos legados e
os gates de infraestrutura. O caminho do runbook de 19/09 foi preservado, mas seu conteúdo foi
substituído pela sequência vigente em 27/09.

A sequência operacional da promoção está no
[runbook de produção atualizado](runbooks/promocao-producao-aulas-2026-09-19.md), com preparação A
até `0090`, transição B até `0098`, conversor com destino explícito e evidências das correções de
CORS e anexos do Admin. Um merge direto com todos os serviços em paralelo não cumpre essa ordem.

- **Staging — AUTOMÁTICO via GitHub Actions**: push/merge na branch `staging` roda
  o CI e, **se verde**, o job `deploy-staging` (no próprio `ci.yml`) dispara o
  deploy **só dos serviços afetados pelo diff** (mapa que espelha os
  `watchPatterns` de `.railway/services/*.json`; `.railway/`, `bun.lock` e
  `package.json` → todos; `core` →
  backends+funnel+fiscal; `ui` → admin/community/community-kids/funnel;
  `member-shell` → community/community-kids). O mapa já cobre **community-kids** e
  **fiscal**, **hub**, **referrals**, **marketing** e **marketing-app**. Helpdesk e
  Helpdesk App usam os IDs das variáveis do repositório. As bibliotecas Studio,
  Pinta, Pensa, Molda e Helpdesk Contracts acionam seus consumidores; scripts de
  manutenção acionam Members, Hub e os três apps que os empacotam.
  Antes dos deployments, aplica o plano de configuração de staging. O secret
  `RAILWAY_TOKEN` é passado à CLI como `RAILWAY_API_TOKEN`, com projeto e ambiente
  explícitos. Para publicar as aplicações, usa o mesmo secret `RAILWAY_TOKEN`
  (token de conta do Railway) e espera os healthchecks convergirem. Forçar um
  deploy: `gh workflow run CI --ref staging -f services=all` (ou CSV:
  `-f services=funnel,auth`). Em staging, os gatilhos nativos do Railway ficam
  desligados, e a origem dos serviços aponta para a branch staging, inclusive
  para deployments iniciados pelo apply de uma alteração de configuração.
  Os três remanescentes de Hub e Helpdesk foram removidos em
  27/09/2026 para evitar deploy duplicado ou anterior à conclusão dos testes.
- **Produção**: merge na `main` → aplicação do plano IaC salvo no PR → deploy
  nativo do Railway com **Wait for CI**, conforme os
  `watchPatterns` de cada serviço. Estão ligados à main: api-gateway, auth,
  catalog, payments, members, messaging, funnel, admin, community,
  community-kids, hub, referrals, marketing, marketing-app, helpdesk e
  helpdesk-app. A configuração foi conferida e corrigida em 27/09/2026:
  Helpdesk deixou de acompanhar staging em produção; Indicações e Marketing
  receberam os gatilhos que faltavam. Fiscal permanece fora deste ajuste.
  Todos os 17 serviços da aplicação usam `.railway/railway.ts` e as definições
  em `.railway/services/`, incluindo o Fiscal sem mudar seu gatilho manual.
  O workflow `railway-config.yml` aplica o plano exato do PR com
  o token existente e destino production explícito; não deve ser cancelado. Mudanças de estado remoto
  ou da árvore de configuração invalidam o plano e interrompem a publicação.
- **Deploy de produção por ondas ou recuperação**: o workflow manual
  `deploy-production.yml` exige CSV explícito e o SHA completo de main:
  `gh workflow run deploy-production.yml --ref main -f services=members -f expected_sha=<SHA-completo>`.
  Não aceita `all`, não publica serviço sem deployment ativo saudável e confere
  o SHA efetivamente ativado. Não execute junto de um deploy nativo do mesmo
  serviço. Em rollout incompatível, siga o runbook para suspender e restaurar
  os gatilhos durante as ondas.
- ⚠️ Gotcha de build: o Railway **só passa variáveis ao build do Dockerfile quando
  declaradas como `ARG`** (ver o Dockerfile do funnel — envs `PUBLIC_*`/
  `FUNNEL_PUBLIC_URL` são inlined no `astro build`).

### Configuração Railway em IaC

A migração antecipada do formato que será encerrado em **01/12/2026** usa
`.railway/railway.ts`. Os arquivos legados e seus vínculos foram removidos,
preservando comandos de migração, healthchecks e infraestrutura dos ambientes.
Segredos continuam no Railway; o repositório registra apenas seus nomes com
`preserve()`. O apply automático recusa exclusões e alterações em variáveis,
domínios, bancos, volumes e serviços externos.

Consulte [as instruções de infraestrutura](../.railway/README.md) e o
[plano da migração](superpowers/plans/2026-09-27-railway-iac.md) para manutenção,
validação e recuperação. Promover staging para main continua sendo o fluxo normal.

### Palco de gravação (só no staging)

`palco-gravacao` (01/11/2026) mostra as aulas do Kids como a criança vê, para o robô de gravação
do EdiAula gravar, e não salva nada: progresso, rascunho, envio e conclusão ficam só na tela.
Entra com a conta da equipe. Só a conferência do projeto vai ao members, como equipe, e o members
não guarda progresso nem prêmio da equipe. A definição fica em `.railway/staging-services/`, que
o `railway.ts` lê apenas no staging, então a produção não ganha o serviço. As variáveis têm os
mesmos valores do `community-kids` do staging (ver `.railway/variables.ts`). O CI só faz o deploy
dele depois que o id do serviço entra no mapa `SVC_ID` de `ci.yml`. O serviço é criado antes do
merge que o declara (o gate do staging recusa criar), na ordem do
`packages/palco-gravacao/README.md`.

### Instituições (só no staging, por enquanto)

`institutions` (28/11/2026, porta 3016, schema `institutions`) segue o mesmo caminho: definição em
`.railway/staging-services/institutions.json`, variáveis do serviço em `.railway/variables.ts` e as
do gateway (`INSTITUTIONS_URL`, `INSTITUTIONS_INTERNAL_TOKEN`) só na lista do staging. A produção
não ganha o serviço nem as variáveis, e o gateway sem `INSTITUTIONS_URL` fica como era. Ordem: criar
o serviço no painel do staging (repositório na branch `staging`, sem diretório raiz) com as
variáveis listadas, criar as duas variáveis no `api-gateway` do staging e a variável de repositório
`RAILWAY_INSTITUTIONS_SERVICE_ID` com o id do serviço, e só então integrar o commit que o declara.
Desde o lote 11 (28/11/2026) o serviço também chama a borda como consumidor HMAC `institutions`
(vínculos no auth e e-mail do convite): `GATEWAY_URL`, `INSTITUTIONS_HMAC_SECRET` e `COMMUNITY_URL`
no serviço, e `INSTITUTIONS_HMAC_SECRET` (o mesmo valor) no `api-gateway` do staging, criadas antes
do push.
Com a variável de repositório vazia, o CI não faz deploy do serviço.

### App Escola (só no staging, por enquanto)

`escola` (05/12/2026, porta 3018, `packages/escola`) é o app da gestão e dos professores do Sistema
Zero Escola. Não tem banco: é o BFF do member-shell, como o Família. Segue o caminho do
Institutions:

- Definição em `.railway/staging-services/escola.json` (Dockerfile `packages/escola/Dockerfile`,
  healthcheck `/api/healthz`). A produção não ganha o serviço.
- Variáveis em `.railway/variables.ts`, com os valores do `community` do staging: `GATEWAY_URL`,
  `JWT_AUDIENCE`, `JWT_ISSUER`, `JWT_JWKS_URL`, `MEMBER_SHELL_HMAC_SECRET`, `NODE_ENV` e `PORT`
  (3018). Desde a A4 (a aula da professora), também as da aula do Família: as `R2_*`, as
  `STUDIO_PRO_RUNTIME_*` e `STUDIO_PYTHON_*`, mais `STUDIO_CLASSIC_SHELL_ENABLED` (só staging). Sem
  elas o app sobe, mas os anexos, os envios e os runtimes do Estúdio na aula não funcionam. As
  origens do Python e do Pro entram na CSP no build (o `Dockerfile` as declara como `ARG`). Revisão
  da A4: a `APP_PUBLIC_URL` é a URL pública do Família (que serve `/validar`), a base do QR do
  certificado; `ELEVENLABS_*` e `STUDIO_EXAMPLES_ORIGIN` saíram com as rotas da voz e do Estúdio
  livre.
- Origem literal em `.railway/staging-sources.ts`, a mesma do Institutions.
- Portão em `.railway/staging-gates.mjs`: a IaC só declara o `escola` com o id do serviço em
  `RAILWAY_ESCOLA_SERVICE_ID`. Com a variável vazia, o app fica fora da IaC e da onda, e o código
  pode chegar ao staging antes do serviço existir.
- Ordem (detalhe em `docs/implantacao/escola/README.md`, A1):
  1. Criar o serviço no painel do staging (repositório na branch `staging`, sem diretório raiz,
     `us-west2`) e desligar o autodeploy nativo dele.
  2. Criar as variáveis listadas, deixar build e deploy iguais ao `escola.json` e gerar o domínio
     público.
  3. Criar a `ESCOLA_URL` no `institutions` do staging com esse domínio (o link do e-mail do convite
     da equipe, `/convite/instituicao`). Ela entra na IaC com o portão do `escola`.
  4. Conferir `ESCOLA_SERVICE_ID=<id> railway config plan`: nenhuma mudança do `escola` nem do
     `institutions`.
  5. Criar a variável de repositório `RAILWAY_ESCOLA_SERVICE_ID` com o id do serviço.
  6. Disparar o CI na `staging` com `services=escola` para o primeiro deploy.
- Entre o passo 1 e o passo 5 a onda do staging para com o aviso do passo que falta: fazer a
  ativação de uma vez.
- O login pede ao Auth uma sessão do Escola (`app=escola`), que só abre para quem tem vínculo de
  equipe ativo com uma escola.
- A2 (telas da gestão, 05/12/2026), depois da revisão: nenhuma variável nova antes do push.
  - A `ESCOLA_URL` do `institutions` faz parte da ativação acima (passo 3). Sem ela, o link segue na
    `COMMUNITY_URL`, onde não há aceite.
  - A `FAMILIA_URL` do `escola` (o QR do bilhete da família) chega com o `/bilhete` do Família, no
    lote F. Até lá, o bilhete sai sem QR e diz o caminho da Conta no app.

## Custo do staging

O staging roda 24/7 (≈ dobra o uso do Railway). O recurso nativo de economia
("Serverless", ex-App Sleeping) adormece um serviço após **10 min sem pacotes de
SAÍDA** — como nossos serviços mantêm pool/polling no Postgres (outbox, workers,
crons de retenção), **eles nunca ficam ociosos nesse critério** e o sleeping não
dispara. Opções reais:

1. Deixar ligado e acompanhar o billing (serviços Bun ociosos consomem pouco CPU;
   o custo dominante é RAM).
2. "Desligar/ligar" manual: remover o deployment ativo de cada serviço de staging
   e redeployar quando for usar (~2 min p/ voltar). Sob demanda — pedir ao agente
   ou fazer no dashboard.

## Smokes rápidos

```bash
# produção
curl https://sistemazero.com.br/readyz            # funil (via domínio apex)
curl https://api-gateway-production-592a.up.railway.app/readyz

# staging
curl https://funnel-staging-c4a5.up.railway.app/readyz
curl https://funnel-staging-c4a5.up.railway.app/oferta | grep '37,00'
```
