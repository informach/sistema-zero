# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Monorepo Bun + TypeScript (ESM) do Sistema Zero. Visão geral, portas e tabela de pacotes: `README.md`.
Cada pacote tem o seu `CLAUDE.md` (alguns com milhares de linhas): ele é a fonte do "como funciona
por dentro" e das armadilhas daquele pacote. Leia o do pacote antes de editar nele. A documentação e
o texto de tela são em português; a copy segue os guias de cada app.

## Comandos

```bash
bun install                                   # workspace inteiro (packages/*)
bun run check | check:fix                     # Biome (lint + format) no monorepo
bun run ci                                    # biome ci . (o que o CI roda)
bun run --filter @sistemazero/<pacote> test   # testes de um pacote
bun run --filter @sistemazero/<pacote> typecheck
cd packages/<pacote> && bun test caminho/do/arquivo.test.ts -t "nome do teste"   # um teste só
bun run dev:up [servicos...] | dev:status | dev:logs <svc> | dev:down   # orquestrador local (scripts/dev.ts)
bun run --filter @sistemazero/<servico> db:generate | db:migrate         # Drizzle por serviço
```

- Não use `bun x tsc` (baixa um TypeScript global errado): use o script `typecheck` do pacote.
- O CI usa **Bun 1.3.11**. Vários arquivos gerados (runtimes do Estúdio, bundles do studio-runtime)
  só batem byte a byte quando gerados nessa versão.
- As suítes passam **sem nenhum `.env`** (fakes). Teste novo não pode depender de env local.
- Testes de banco real (`tests/db/`) são opt-in: rodam só com a variável `*_TEST_DATABASE_URL` do
  pacote apontando para um banco local descartável e se pulam calados sem ela. Pulado não qualifica SQL.
- `bun test` multi-arquivo pode travar sob o sandbox do agente: rode com o sandbox desligado.

## CI (`.github/workflows/ci.yml`)

Tipos globais são divididos em quatro runners independentes pelo
`scripts/ci/typecheck-workspaces.mjs`, com um compilador por runner e heap8GB.
A descoberta inclui todo workspace com script typecheck, mesmo sem duração
medida. Os custos só balanceiam. As suítes rodam em seis partes paralelas, que
começam junto com o typecheck: `ci-estudio` (só a suíte do Estúdio, com a CPU do
runner inteira), `ci-pacotes` (pacotes web e serviços, gravador e kits do Estúdio),
`ci-banco` (PostgreSQL real, na ordem original), `ci-multiplayer` (kernel, cliente e
paridade), `ci-sandbox` (imagem do Studio Pro e objetivos Python/3D sem rede) e
`ci-demais` (lint, barreira de manutenção, arquivos gerados, Molda, aulas). O Estúdio e o
Multiplayer leem o kernel certificado (`.cache/multiplayer-sim`, pelo `qualified-kernel.ts`,
direto ou pelas fixtures de `multiplayer-client/tests/support`), então as duas esperam o job
`multiplayer-kernel` e baixam o artefato; teste novo que leia o kernel vai para uma delas. O check
obrigatório `ci` só agrega: precisa do typecheck, do kernel e de todas as partes e
falha explicitamente se algum falhar/cancelar/pular; não transformar isso em skip
bem-sucedido. Passo novo vai para a parte dos passos de que depende e também entra em
`scripts/ci/ci-paralelo-passos.json`: `scripts/ci/ci-paralelo.test.ts` reprova passo
sumido, repetido, fora da parte das suas dependências ou com outro Python.
Demais suítes/deploy/concurrency permanecem obrigatórios. As provas do Multiplayer
(`productionMultiplayerProofs` em `scripts/ci/production-release.mjs`: contratos, SQL de direitos,
WSS e retomada, paridade do kernel, navegadores, pacote local e artefatos) seguram a produção na
mesma tentativa do PR e também o `deploy-staging`; job novo que prove o Multiplayer entra no mapa.

Roda em push na `staging` e em PR para a `main`: `biome ci`, `bun test` e `typecheck` de todos os
pacotes, mais e2e Playwright (Kids, Estúdio em Chromium/Firefox/WebKit, Molda Cenários e outros).
`scripts/ci/test-service-packages.mjs` roda as suítes de dois em dois pacotes; Estúdio, Molda,
`agent-runtime` e `marketing-desktop` têm passos próprios. O **CI focado**
(`.github/workflows/ci-focado.yml`) roda sozinho em push nas branches `qa/**`. Ele cobre só o que a
mudança alcança: o lint, os tipos e os testes dos pacotes mexidos desde a staging e dos que dependem
deles, e o banco do members. Leva minutos. Não substitui o completo, que roda no push da staging.
Mudança que alcança mais de 10 pacotes pede `gh workflow run ci.yml --ref <branch>`. Conferências de arquivos gerados
reprovam o CI quando alguém esquece de regenerar, por exemplo:

```bash
bun run --cwd packages/studio-runtime check:validation-profile   # muda com qualquer arquivo de runtime/, src/ ou core/src/studio
bun run --cwd packages/studio check:scene3d-runtime
bun run --cwd packages/studio check:pinta-region-runtime
bun run --cwd packages/studio check:pro-engine-copies   # muda com qualquer motor JS do Estúdio ou o Multiplayer (MP-44)
bun run --cwd packages/studio check:adapter-support    # MP-33: muda com adaptador, ponte, runtime/camada de motor, kernel ou regras da família; gen:adapter-support grava (CPython 3.14.2)
bun run --cwd packages/molda-cenarios conferir:runtime
bun run --cwd packages/pinta check:region-phaser
bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2>   # MP-53: muda com o SDK do navegador (multiplayer-client e o Core que ele usa), o pacote local Python, o kernel ou o lock; --gravar atualiza o manifesto
```

## Arquitetura

- **Borda única:** frontends (funnel em Astro; admin, familia, community-kids, marketing-app e
  helpdesk-app em Next.js 16) nunca chamam serviços direto. Os Next.js são **BFFs**: as rotas
  `/api/*` chamam o `@sistemazero/api-gateway`, que autentica (HMAC entre serviços, JWT de usuário),
  aplica RBAC por rota, remove `X-Auth-*` de entrada e repassa a identidade confiável ao upstream.
  Rota nova num serviço só existe na borda se entrar em `packages/api-gateway/gateway.config.ts`
  (config declarativa validada por Zod no boot); o `kids-access-policy.ts` decide o que o perfil
  infantil alcança.
- **Serviços** (Elysia, DDD/hexagonal: `domain` → `application` → `infrastructure` → `interfaces`,
  com um `composition-root.ts`): payments, auth (IdP), catalog, members (matrícula + cursos/aulas +
  gamificação + Estúdio/Pinta/Molda do lado servidor), messaging, fiscal, hub, marketing, helpdesk,
  referrals, arquipelago-api. Os serviços exigem um `x-internal-token` injetado pelo gateway.
- **Um Postgres, um schema por serviço** (`pgSchema` no Drizzle) e um journal de migrations próprio
  por pacote. O carimbo `when` da migration é **relógio, não numeração**: migration com `when`
  abaixo da maior já aplicada é **pulada em silêncio** (`db:migrate` verde e coluna ausente em
  runtime). Nunca escreva `when` à mão no futuro. Detalhes e incidentes: `packages/members/CLAUDE.md`.
- **Bibliotecas consumidas como TS source** (sem build, via `exports` + `transpilePackages`):
  - `core`: base framework-free, importada por todos e que **não importa nenhum pacote de
    serviço/app**; use os subpaths (`@sistemazero/core/security`, `/learning`, ...);
  - `member-shell`: route handlers, proxy anti-CSRF e componentes de aula compartilhados por
    familia e community-kids. Os `route.ts` dos apps são atalhos de 1 a 3 linhas
    (`export const { POST } = shell.routes.x`);
  - `ui`: componentes e temas. O design system do Kids nas sete faixas é `ui/src/kids` (régua e peças
    `kz-*`): tela do Kids só se monta com essas peças, e a trava
    `community-kids/tests/design-system` reprova desenho novo por fora. Ver "As peças do Kids" em
    `packages/ui/CLAUDE.md`;
  - os editores infantis `studio` (IDE de blocos/código), `pinta` (arte 2D), `molda` (modelos 3D),
    `pensa` (planejamento) e `molda-cenarios`.

  Os apps precisam do `@source`/`@import` do CSS de cada lib no `globals.css` (sem isso as
  utilitárias somem). Detalhes nos `CLAUDE.md` de cada lib.
- **`studio-runtime`**: Worker Cloudflare com Cloudflare Containers (`@cloudflare/sandbox`). Compila
  projetos Pro, roda os objetivos de aula num Chromium sem internet (`/v1/check`) e serve as
  distribuições do motor Python. O deploy não passa pelo Railway (`bun run deploy:staging` no
  pacote, que monta a imagem com o Docker). A política do catálogo de autoria fica no members
  (`STUDIO_AUTHORING_POLICY_SHA256`); ver `docs/operations/studio-authoring-catalog.md`.
- **Arquipélago:** o jogo 3D é um pacote compilado à parte (`arquipelago`), carregado pela página
  da plataforma; a única dependência que a plataforma pode importar dele é
  `arquipelago-contracts`.
- **App Escola** (`packages/escola`, porta 3018, só no staging): BFF Next.js do member-shell para a equipe da escola (login `app=escola`, menu por função); ver o `CLAUDE.md` do pacote.

## Ambientes e entrega

- **`packages/familia` é o antigo `packages/community`** (renomeado em 03/12/2026, proposta Família).
  Por compatibilidade de infraestrutura ficaram com o nome antigo: a chave de serviço `community` no
  Railway e no CI (`.railway/services/community.json`, `service.community`), as variáveis
  `COMMUNITY_URL`/`KIDS_COMMUNITY_URL`/`ADULT_BFF_BASE_URL` e os cookies `sz_member_*`. Documentos
  datados em `docs/` citam o caminho antigo.

- `staging` é a branch de integração e publica no ambiente `staging` do Railway. A `main` é
  protegida: só entra por PR com os checks verdes, sempre com **merge commit**. Produção sai pelo
  workflow `deploy-production.yml` depois do merge. Fluxo completo e URLs:
  `docs/ambientes-e-fluxo.md`.
- **Desempenho em toda entrega:** medir os fluxos afetados em staging e antes/depois da promoção,
  incluindo editor/livro utilizáveis e tempo até liberar a próxima ação. Regressão sem resolução
  bloqueia promoção. Seguir "Desempenho como critério de entrega" em `docs/ambientes-e-fluxo.md`;
  perfis e testes pesados somente no GitHub ou nos serviços remotos.
- **Responsividade (decisão de 01/01/2027):** na Família, em todas as ferramentas e em todas as
  atividades de aula, funcionar bem no celular, no tablet e no computador é requisito, e não acabamento.
  Quem tem filho usa quase sempre o celular. Conferir em 320, 360, 390, 768, 1024 e 1440 px: nada
  passa da largura, palavra não quebra no meio, alvo de toque tem 44 px e o principal da tela aparece
  sem rolar em 360 × 640. Proposta e pedido para outra frente levam as telas dos três tamanhos.
- **Cursos:** publicar um curso (Kids de staging com vídeo provisório → vídeos finais com capa e
  base do Zappy → adulto → produção) e trocar vídeos: `docs/operations/cursos-passo-a-passo.md`.
  A troca de vídeos é `bun scripts/cursos/trocar-videos.ts` e a base do Zappy (caderno do aluno,
  transcrições), sem navegador, é `bun scripts/cursos/base-do-zappy.ts`. Leia antes de pesquisar o código.
- **Conteúdo dos cursos e bibliotecas de Matemática, Educação financeira e Computação (decisão de
  24/12/2026):** o programa da olimpíada (OBMEP e Canguru em Matemática, OLITEF em Educação financeira) e
  as habilidades da BNCC do ano da criança (em Computação, a BNCC Computação) são cobertos por inteiro, e
  o curso prepara de verdade para a prova. O Guia de Perfis Pedagógicos orienta o jeito de ensinar; ele não tira
  conteúdo nem termo cobrado na prova. A plataforma é digital: tudo o que a criança faz acontece na
  tela, sem depender de papel, inclusive o que a BNCC pede para desenhar, montar ou inventar, e no Kids a criança faz tudo sozinha, sem
  depender de um adulto. Por enquanto nenhum curso usa o bloco "Conheça a aula". Regra completa: `docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md`.
- **Vídeos das aulas (decisão de 24/12/2026):** antes de gravar CADA curso, conferir tudo de novo e ajustar na fonte: artes, jogo
  funcionando, passo a passo igual ao jogo, didática clara e simplicidade para a criança. No vídeo, a aula vai com calma: depois de cada
  passo a fala para (2 s; 3 s em bloco novo), com a mão e o resultado na tela. Não é falar devagar. Critérios e tempos em
  "Conferir tudo antes de gravar, e o ritmo do vídeo" de `docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md`; a lista de revisão é
  `scripts/cursos/estudio/REVISAO-DAS-AULAS.md`.
- Configuração do Railway em `.railway/` (Dockerfile, preDeploy e healthcheck por serviço em
  `services/*.json`). Variável nova criada no painel precisa entrar em `.railway/variables.ts`.
  O preDeploy do serviço roda `db:migrate`.

## Armadilhas que valem para vários pacotes

- Testes de componente usam happy-dom. Dentro de `waitFor`, não passe elemento do DOM para um
  `expect` que pode falhar (`expect(el).toBeNull()`): para escrever a falha o Bun formata o elemento
  com o documento inteiro (segundos e gigabytes por checagem). Compare com `null` e afirme o booleano.
- `canvas`/`getContext` e `createImageBitmap` não funcionam no happy-dom: o que depende de pixel é
  conferido em navegador de verdade (Playwright), não no `bun test`.
- Arquivos Python e fixtures gerados no Windows saem com CRLF: os arquivos da galeria e os gerados
  são LF.
