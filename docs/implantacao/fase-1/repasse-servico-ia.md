# Repasse: serviço de IA único (`@sistemazero/ai`)

Frente de 05/12/2026. O código está na `staging`. **A implantação fica com a frente de
implantação**: este documento lista o que criar no Railway, em que ordem e como conferir.

## Duas etapas (decisão da dona, 05/12/2026)

**Etapa 1 (já na `staging`):** nada muda para quem usa a plataforma.
- **Serviço novo `ai`** (`packages/ai`, porta 3017, schema `ai`, journal `ai_migrations`).
  - É o único que chama OpenAI, Anthropic e OpenRouter.
  - Guarda a fila por uso, os preços, o contador central e o teto mensal por fornecedor.
  - A configuração é editável no Admin (Configuração → Fornecedores de IA).
- **api-gateway:** rotas `/ai/*` **só existem com `AI_URL`** (`aiGatewayFromEnv`). Sem a
  variável, a borda segue idêntica.
- **members:** migration aditiva `0258_studio_ai_attempt_provider` (duas colunas nulas e um CHECK
  em `studio_ai_attempts`). Roda sozinha no preDeploy do members.
- **admin:** página nova `/admin/ia-fornecedores` e rotas BFF `/api/ai/settings` e
  `/api/ai/spend`. Sem o serviço no ar, a página avisa que a configuração não carregou.
- **Consumidores seguem no OpenRouter, como hoje.**

**Etapa 2 (só depois do serviço no ar, passos 1 e 2 abaixo):** os consumidores passam a pedir IA
ao `ai` pelo gateway, com o HMAC que já têm.
- **Quem muda:**
  - helpdesk e marketing;
  - member-shell, ou seja, os apps `familia` e `community-kids`: Zappy, montador, descrição,
    Pensa, voz e a conferência de custo do Estúdio.
- Eles deixam de ler `OPENROUTER_*`.
- **Como pedir:** avise a frente do serviço de IA quando o `ai` responder pelo gateway
  (`/ai/internal/status`). O código da etapa 2 está pronto na branch `feat/ia-servico-20261205`.

### Estado atualizado pela coordenação (05/12)

O lote788e4e30c criou o serviço **ai** somente em staging
(`f8d45a72-17da-4c04-aef5-ffa2baf2e770`) e declarou `.railway/staging-services/ai.json`.
A coordenação acrescentou `GATEWAY_URL` no AI e `AI_HMAC_SECRET` pareado AI/Gateway,
sem disparar deploy e sem alterar chaves de fornecedores. A implantação continua
condicionada ao CI completo. Não recriar serviço ou sobrescrever segredo existente.

A correção coordenada acrescenta as migrations oficiais AI0001–0002 após0000:
bounds monetários seguros e versão da configuração. Members0258 permanece intacta.
A existência do serviço não autoriza antecipar a etapa2: o corte dos consumidores
exige entrega própria e revisão. Os contadores centrais ainda não incluem os clientes
antigos. Nenhuma chamada real de fornecedor foi usada na qualificação desta rodada.

## 1. Criar o serviço `ai` na staging

Arquivo `.railway/staging-services/ai.json`, no mesmo molde do `institutions.json`:

```json
{
  "build": {
    "builder": "DOCKERFILE",
    "dockerfilePath": "packages/ai/Dockerfile",
    "watchPatterns": [
      "/packages/ai/**",
      "/packages/ai-contracts/**",
      "/packages/core/**",
      "/bun.lock",
      "/package.json",
      "/.dockerignore",
      "/.railway/**"
    ]
  },
  "deploy": {
    "preDeployCommand": ["bun run --filter @sistemazero/ai db:migrate"],
    "startCommand": "bun run --filter @sistemazero/ai start",
    "healthcheckPath": "/readyz",
    "restartPolicyMaxRetries": 3
  }
}
```

**Variáveis do `ai`** (criar no painel antes e declarar em `.railway/variables.ts`, na lista do
ambiente):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | referência ao Postgres (como os outros serviços) |
| `INTERNAL_API_TOKEN` | segredo novo (≥ 16 caracteres) |
| `GATEWAY_URL` | `http://api-gateway.railway.internal:3000` (fonte Auth existente) |
| `AI_HMAC_SECRET` | mesmo segredo forte no AI e Gateway; consumidor exclusivo `ai` |
| `REQUIRE_STAFF` | padrão `true`; obrigatório em execução production do serviço |
| `HOST` / `PORT` / `NODE_ENV` | `::` / `3017` / `production` |
| `OPENAI_API_KEY` | chave da conta de API; vazio/`pendente` significa ausente |
| `ANTHROPIC_API_KEY` | chave da Anthropic (opcional; sem ela a Claude fica fora) |
| `OPENROUTER_API_KEY` | a mesma de hoje dos apps (reserva) |
| `OPENROUTER_REFERER` | opcional, como hoje |
| `SENTRY_DSN` | opcional |

**Modelos: copiar os valores atuais**, para nada mudar de modelo no dia:

| Variável nova (no `ai`) | Vem de (hoje) |
|---|---|
| `AI_MODEL_DEFAULT` | `OPENROUTER_MODEL` (community-kids; padrão `openai/gpt-4o-mini`) |
| `AI_MODEL_PENSA` | `OPENROUTER_PENSA_SYNTHESIS_MODEL`, senão `OPENROUTER_PENSA_MODEL` |
| `AI_MODEL_ZAPPY` | `OPENROUTER_ZAPPY_MODEL` (⚠️ preencher: sem ela o Zappy cai no modelo do Pensa) |
| `AI_MODEL_STUDIO_BUILDER` | `OPENROUTER_STUDIO_BUILDER_MODEL` (community) |
| `AI_MODEL_STUDIO_DESCRIPTION` | igual ao Zappy (era `OPENROUTER_ZAPPY_MODEL`) |
| `AI_MODEL_HELPDESK` | `OPENROUTER_HELPDESK_MODEL` (helpdesk) |
| `AI_MODEL_MARKETING` | `OPENROUTER_MARKETING_MODEL` (marketing) |
| `AI_MODEL_VOICE` / `AI_MODEL_VOICE_FALLBACK` | `OPENROUTER_TRANSCRIBE_*` (padrão já igual) |

**Opcionais:** `AI_MONTHLY_LIMIT_USD_OPENAI` (ex.: `190`), `AI_CREDIT_RESET_DAY_OPENAI` e iguais
para `ANTHROPIC`/`OPENROUTER`, `AI_DEFAULT_ORDER`. Tudo isso a dona também ajusta na tela.

⚠️ **Hoje `common.ai` declara só** as chaves, o banco, os tokens e `AI_MODEL_HELPDESK`,
`AI_MODEL_MARKETING`, `AI_MODEL_PENSA` e `AI_MODEL_ZAPPY` (os quatro modelos que existem na staging).
Qualquer outra desta lista criada no painel precisa entrar em `common.ai` no push seguinte: até lá o
plano do Railway mostra uma exclusão e o passo "Aplicar configuração de staging" do CI falha para
todos os serviços. **Prefira a tela do Admin** para modelos, ordem e tetos: não exige variável.
Na staging (05/12) não existe `OPENROUTER_STUDIO_BUILDER_MODEL`, então o montador segue no modelo do
Pensa, como antes, sem precisar de `AI_MODEL_STUDIO_BUILDER`.

## 2. Gateway

No `api-gateway` da staging:
- `AI_URL=http://ai.railway.internal:3017` (rede privada);
- `AI_INTERNAL_TOKEN` com o MESMO valor do `INTERNAL_API_TOKEN` do `ai`.

Declarar os nomes em `.railway/variables.ts`, incluindo `AI_HMAC_SECRET` no Gateway
e `GATEWAY_URL`/`AI_HMAC_SECRET` no AI. Essa identidade serviço→Auth só pode consultar
`/auth/internal/own-regular-session`; não recebe acesso genérico às rotas Auth.
Leitura exige papel atual de equipe; escrita, admin/superadmin. Revogação/rebaixamento
vale sem relogin. Prazo original de até2s, reduzido pelo JWT/Auth, não renova após RPC/SQL.
Salvar exige `{settings, expectedVersion}`;409 preserva rascunho e requer recarga explícita.

Confirmar que os consumidores HMAC já existem na staging: `HELPDESK_HMAC_SECRET`,
`MARKETING_HMAC_SECRET` e `MEMBER_SHELL_HMAC_SECRET` (no gateway e nos serviços). As rotas `/ai/*`
aceitam só esses três.

## Avisos de comportamento (conferir com a dona antes da produção)

- **IA do helpdesk:**
  - Antes ela ligava só com a chave e o modelo do OpenRouter. Agora liga com `GATEWAY_URL` e
    `HELPDESK_HMAC_SECRET`, que o boot já exige.
  - Ou seja, chamado novo entra com `ai_status='pending'` em todo ambiente com essas duas
    variáveis, **inclusive a produção, que já as tem**, com ou sem o serviço `ai` no ar.
  - No boot, enquanto a fila do serviço de IA não foi lida, os jobs do piloto esperam o próximo
    ciclo (não vão para humano).
- **Piloto da automação do helpdesk:**
  - A avaliação passa a conferir `fornecedor:modelo`, o 1º elo da fila do helpdesk (ex.:
    `anthropic:claude-sonnet-4-5`). Antes era só o slug.
  - Avaliação antiga não vale mais: se o piloto estiver ligado, ele para até rodar
    `scripts/evaluate-knowledge.ts` de novo, já pelo serviço.
  - A automação, a sombra e a avaliação usam só o elo avaliado (`pin`), sem reserva para outro
    modelo.
- **Botões de IA:** a copy do marketing, a voz e o Pensa aparecem ligados assim que existe o HMAC
  de cada consumidor. Sem o serviço `ai`, o pedido falha com "indisponível" (sem quebrar a tela).
- **Preço da voz:**
  - O `gpt-transcribe` entrou na tabela embutida (US$ 0,0045 por minuto, tabela da OpenAI de 12/2026).
    Ele não devolve a duração; o custo sai da mesma estimativa pelo tamanho do áudio usada na
    reserva (marcado como estimado).
  - Direto na OpenAI, o idioma vai em `languages` para o `gpt-transcribe` (os outros usam
    `language`). Conferir na primeira fala real da staging.
  - O `gpt-4o-mini-transcribe` e o `gpt-4o-transcribe` já tinham preço.
- **Chamada sem custo conhecido** (modelo sem preço que respondeu sem informar uso): aparece no
  cartão do fornecedor no Admin. Com teto ligado, segura novas reservas daquele fornecedor até o
  mês do contador virar (não dá para provar que cabe). Por isso: modelo novo, só com preço.
- **Limites na borda:**
  - `/ai/internal/complete`: 6000 por minuto por consumidor. O member-shell é um consumidor só
    para todas as crianças.
  - Voz: 2000 por minuto.
  - Antes não havia limite na borda. Se houver pico, subir em `ai-routes.ts`.

## 3. Watch patterns e CI

`"/packages/ai-contracts/**"` está nos watch patterns de helpdesk, marketing, community (Família),
community-kids e admin, e o `ci.yml` (`packages/ai-contracts/*)`) publica os mesmos serviços;
`scripts/ci/railway-config.test.ts` confere os dois lados.

## ⚠️ Produção

A etapa 2 liga a IA dos consumidores só pela existência do HMAC de cada um, que a produção já tem.
Se ela chegar à `main` antes do serviço `ai` de produção (com as chaves) e de `AI_URL` /
`AI_INTERNAL_TOKEN` no gateway de produção, toda chamada recebe 404 e cai: Zappy, Pensa, montador,
descrição, voz, rascunho do helpdesk e copy do marketing. Ordem obrigatória: serviço `ai` de
produção no ar e conferido → gateway com `AI_URL` → só então a promoção que leva a etapa 2.

## 4. Conferência na staging

1. `GET /readyz` do `ai` = ok (banco). No log de boot, `app.started` com as chaves presentes.
2. Admin → Fornecedores de IA: aparecem as chaves, a fila de cada uso e o gasto zerado.
3. Uma chamada real por uso:
   - Zappy numa aula;
   - "Descrever com IA" no Mural;
   - uma mensagem no Pensa;
   - uma fala gravada;
   - "Sugerir legenda" no marketing;
   - um rascunho no helpdesk.

   No Admin, o gasto do fornecedor sobe e a tabela "Gasto por uso" mostra o modelo.
4. Estúdio: em "Custos de uso", a tabela "Quanto custou no Estúdio" passa a mostrar o modelo que
   respondeu (ex.: `openai:gpt-4.1-mini`).
5. Teto: pôr um teto baixo na OpenAI (ex.: US$ 0,01). A chamada seguinte vai ao OpenRouter, e o
   cartão mostra o gasto no teto. Depois voltar o teto.

## 5. Depois de estável

- **Remover as `OPENROUTER_*`** dos apps (helpdesk, marketing, familia, community-kids, admin)
  no painel e em `.railway/variables.ts`. Até lá elas ficam, porque são o caminho de volta: um
  revert dos commits dos consumidores volta a usar o OpenRouter direto.
- **Produção:** mover o `ai.json` para `.railway/services/`, com origem em
  `production-sources.ts`, e repetir os passos 1, 2 e 4 com as chaves de produção.

## Fora desta frente

- O agente de terminal (`agent-runtime`/TUI) segue com o OpenRouter próprio (decisão da dona).
- O login dos pais no OpenRouter (OAuth, `members/.../openrouter-oauth.ts`) segue igual. A
  chamada com a chave do responsável passa pelo `ai`, fora do teto da plataforma.


## Limites qualificados da revisão

O teto é controle de admissão por estimativa/custo conhecido, não leitura do saldo
nem garantia da fatura do fornecedor. Conferir crédito e cobrança da conta de API;
assinatura de aplicativo de chat não prova crédito de API. Configuração, reserva ou
fonte de pausa indisponível bloqueia despacho, inclusive com chave familiar. Custo
incerto sem estimativa impede gasto adicional sob teto finito até resolução factual.
Sem duração de áudio não se inventa custo confirmado a partir dos bytes.

Reservas e settlement serializam por fornecedor. Resultado terminal não aceita
replay divergente; ACK factual tardio de reserva expirada conserva a correlação.
HTTP novo continua sendo chamada nova, sem deduplicação por prompt. A borda não
repete automaticamente a chamada de IA. Não há conciliação externa automática nova.

Provas locais: motor/provider/HTTP com fornecedores simulados; ledger PostgreSQL real
com GUID próprio; Auth/login/sessão/Gateway HMAC reais com downstream AI declarado.
Nenhuma delas é chamada de fornecedor ou aprovação comercial. Linux/browser, tipos,
SQL e CI global da composição final devem passar antes do aceite de implantação.
