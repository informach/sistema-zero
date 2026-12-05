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
  - A sessão é lida pela verificação ESTRITA (`readEscolaAccessFrom(shell.session)`, com
    `verifyAccessTokenLocally`). Nunca use o `getSession` aqui: ele aceita o token vencido, e o
    portão decidiria por claims velhas quando o proxy não renova. Access vencido vira
    `unavailable`: "Não foi possível confirmar o seu acesso agora", com Tentar de novo e Sair.
- **Login com destino.** O proxy roda com `loginNext: true`: sem sessão, o `/login` recebe a página
  pedida em `next`. As páginas mandam a própria área (`sectionGate`). O login confere o `next` em
  `src/lib/escola-next.ts` (`safeEscolaNext`: uma barra só, sem barra invertida nem caractere de
  controle, e só a raiz ou as áreas do menu) e volta para ele depois de entrar.
- **Senha.** `/senha` ("Criar ou recuperar senha") pede o código de `password_reset` e grava a
  senha nova pelas rotas do member-shell que o Família usa (`/api/auth/otp/request` e
  `/api/auth/password/reset-otp`). O login leva até lá no modo senha e no aviso de
  `PASSWORD_NOT_SET`.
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
- Portão da IaC: `.railway/staging-gates.mjs`. O `railway.ts` só declara o `escola` com o id em
  `ESCOLA_SERVICE_ID`; sem ele o serviço fica fora da IaC e o plano não pede criação.
- CI (`ci.yml`): `ESCOLA_SERVICE_ID` vem de `vars.RAILWAY_ESCOLA_SERVICE_ID`; vazia, o app fica
  fora da IaC e da onda. Com ela, entra na IaC, no mapa, no `add_escola` dos caminhos (o próprio
  pacote e as libs que o member-shell compila) e na guarda do autodeploy nativo
  (`scripts/ci/staging-native-autodeploy-guard.mjs`). O `check-plan` da jornada Kids recusa
  build, deploy e origem do `escola` no apply. Typecheck e testes entram sozinhos (todo pacote com
  os scripts `typecheck` e `test`).
- O Dockerfile passa `--app=@sistemazero/escola` ao `boot-check` do member-shell.
- Ordem de ativação do serviço: `docs/implantacao/escola/README.md` (A1) e
  `docs/ambientes-e-fluxo.md`, "App Escola".

## Testes

`bun test` (preload happy-dom em `test-setup.ts`):

- `tests/escola-menu.test.ts`: menu por função, áreas fechadas, primeira tela, área aberta e uma
  página por área.
- `tests/escola-session.test.ts`: vínculo escolhido, quem entra (app, suporte, perfil, sem
  vínculo) e a leitura estrita do access (vencido vira acesso não confirmado).
- `tests/escola-next.test.ts`: o `next` do login (o que vale e o que cai) e a página sem sessão
  mandando a própria área.
- `tests/escola-login.test.tsx`: o caminho para criar ou recuperar a senha, o aviso de
  `PASSWORD_NOT_SET`, a volta ao `next` depois de entrar e os dois passos da `/senha`.
- `tests/escola-sidebar.test.tsx`: o menu lateral da gestão, da coordenação e do professor.

Contratos fora do pacote: `ui/tests/system-escola.test.ts` (a folha e o atributo),
`ui/tests/system-brand.test.ts` (marca e favicons do app), `member-shell/tests/session-app-claim.test.ts`
(a claim `app` na sessão), `member-shell/tests/proxy-login-next.test.ts` (o `next` do proxy),
`member-shell/tests/boot-check.test.ts` (o nome do app na recusa da env),
`scripts/ci/railway-config.test.ts` (Railway do staging e o portão da IaC) e
`scripts/ci/staging-native-autodeploy-guard.test.ts` (a guarda do autodeploy).
