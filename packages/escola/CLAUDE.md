# CLAUDE.md — @sistemazero/escola

App do **Sistema Zero Escola** para a equipe de cada escola: gestão, coordenação e professores.
Next.js 16, porta 3018, só no staging por enquanto. Nasceu no lote A1 da frente "Jornada única +
Sistema Zero Escola" (`docs/implantacao/escola/README.md`); as telas da gestão (G1 a G12) chegam
na A2 e as do professor (P1 a P9) na A3, a partir do canvas "Sistema Zero Escola" (04/12/2026).

## O que existe (A1, 05/12/2026)

- **BFF do member-shell.** `src/server/shell.ts` chama
  `createShell({ cookieBase: 'sz_escola', audience: 'adult', app: 'escola' })`. Cookies
  `sz_escola_access`/`sz_escola_refresh` (`__Host-` em produção), separados do Família: quem também
  é pai ou mãe usa o mesmo e-mail nos dois apps, com sessões separadas.
- **Login só da equipe da escola.** `app: 'escola'` vai no login por senha e por código (J4b). O
  Auth só abre a sessão do Escola com vínculo de equipe ativo com uma escola; sem ele devolve 403
  `SCHOOL_STAFF_REQUIRED`, que o formulário mostra com o próximo passo. A renovação confere o
  vínculo de novo e encerra a sessão quando ele acaba.
- **Portão** (`src/lib/escola-session.ts`, puro): a sessão precisa ter `user.app === 'escola'`
  (o member-shell lê a claim `app` pela régua `resolveSessionApp` do core) e um vínculo de equipe
  com escola na claim `inst`. Sessão de suporte, de perfil ou do Kids nunca entra. Vale o vínculo
  de maior alcance (gestão, coordenação, professor). Sem sessão, o login; sessão recusada, a tela
  `EscolaNoAccess` com o motivo e o Sair (nunca redireciona ao login, que voltaria para cá).
- **Menu por função** (`src/lib/escola-menu.ts`, puro, fonte única do menu, do proxy e das
  páginas):
  - gestão: Visão da unidade, Turmas, Alunos e famílias, Atividades, Jornada, Formação e o grupo
    UNIDADE (Equipe, Tablets e crachás, Contrato e vagas, Relatórios);
  - coordenação: o mesmo, menos Equipe e Contrato e vagas (tabela "Quem entra no Escola" do
    canvas);
  - professor: Turmas, Atividades, Jornada e Formação;
  - Ajuda no pé, para todos. A primeira tela é `/unidade` (gestão e coordenação) ou `/turmas`
    (professor).
- **Casca** (`src/components/escola-shell.tsx`): o menu escuro do canvas (marca, cartão da unidade,
  áreas, pé com Ajuda, pessoa e Sair) e a área clara. O cartão da unidade lê
  `GET /institutions/space/:id/school` (E2) e some quando o serviço não responde.
- **Páginas provisórias** em `src/app/(escola)/<área>/page.tsx`: título real e uma frase do que vem
  (`EscolaPlaceholder`). Cada página chama `requireEscolaSection('<área>')`, que manda área de outra
  função para a primeira tela do papel.
- **Marca:** `<html data-sz-system="escola" data-sz-palette="blue">`, folha
  `@sistemazero/ui/system-escola.css` (papéis `--sz-escola-*` sobre a paleta, sem cor própria),
  Baloo 2 e Nunito. `public/marca/` e os favicons saem de
  `bun scripts/marca/gerar-icones.ts escola`; não edite à mão.

## Como trazer uma tela (A2/A3)

1. Troque o `EscolaPlaceholder` da área pela tela, mantendo o `requireEscolaSection`.
2. Leituras de Server Component: `shell.gateway.gatewayFetchReadonly` (não renova token). Mutações:
   um `route.ts` em `src/app/api/...` com `shell.gateway.gatewayFetch` (renova no 401). O serviço
   das escolas autoriza pelo vínculo do cabeçalho `x-auth-institutions`; a tela só esconde.
3. Rota nova de serviço só existe na borda se entrar no gateway
   (`api-gateway/src/infrastructure/config/institutions-routes.ts`).
4. Origem externa nova (imagem, fonte, quadro) entra na CSP do `next.config.ts`, com o motivo.
5. Copy do canvas, em português, sem travessão; estado sempre com texto.

## Armadilhas

- **O `createShell` monta todas as rotas do member-shell**, que importam Estúdio, Pinta, Molda,
  Molda Cenários, Pensa, avatar e Three.js. Por isso o `transpilePackages` repete a lista do
  Família, o build usa 8 GB de heap e o `tsc` deste pacote passa pelo grafo inteiro (tempo parecido
  com o do Família). Não tire pacote da lista sem conferir o build no CI.
- **Sem aula, vídeo ou Estúdio aqui.** A CSP é curta (tudo da própria origem). Se uma tela embutir
  aula, siga a CSP do Família.
- **Sem cookie da cor.** O Escola fixa a paleta azul; o `createMemberProxy` roda sem
  `paletteCookie`.
- O e-mail do código de entrar sai com o contexto adulto do member-shell (`main`); um modelo
  próprio do Escola fica para depois.
- Testes de componente com happy-dom: compare texto e booleanos, nunca o elemento num `expect` que
  pode falhar (regra do monorepo).

## Registros

- Raiz: `dev:escola`, `build:escola`, `start:escola`, `typecheck:escola`, `test:escola`;
  `scripts/dev.ts` (`escola`, 3018).
- Railway (só staging): `.railway/staging-services/escola.json`, `.railway/variables.ts`
  (`escola`), `.railway/staging-sources.ts` (origem literal, como o Institutions) e
  `scripts/ci/railway-config.mjs` (o gate aceita atualizar build/deploy, nunca criar o serviço).
- CI (`ci.yml`): `ESCOLA_SERVICE_ID` vem de `vars.RAILWAY_ESCOLA_SERVICE_ID`; vazia, o app fica
  fora da onda. Com ela, entra no mapa, no `add_escola` dos caminhos (o próprio pacote e as libs
  que o member-shell compila) e na guarda do autodeploy nativo
  (`scripts/ci/staging-native-autodeploy-guard.mjs`). Typecheck e testes entram sozinhos (todo
  pacote com os scripts `typecheck` e `test`).
- Ordem de criação do serviço: `docs/ambientes-e-fluxo.md`, "App Escola".

## Testes

`bun test` (preload happy-dom em `test-setup.ts`):

- `tests/escola-menu.test.ts`: menu por função, áreas fechadas, primeira tela, área aberta e uma
  página por área.
- `tests/escola-session.test.ts`: vínculo escolhido e quem entra (app, suporte, perfil, sem
  vínculo).
- `tests/escola-sidebar.test.tsx`: o menu lateral da gestão, da coordenação e do professor.

Contratos fora do pacote: `ui/tests/system-escola.test.ts` (a folha e o atributo),
`ui/tests/system-brand.test.ts` (marca e favicons do app), `member-shell/tests/session-app-claim.test.ts`
(a claim `app` na sessão) e `scripts/ci/railway-config.test.ts` (Railway do staging).
