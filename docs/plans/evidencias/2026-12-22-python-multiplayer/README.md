# Release Python com Multiplayer na staging (22/12/2026)

A dona do produto autorizou em 22/12/2026: publicar **só na staging** uma release Python do
Estúdio que declare a extensão `multiplayer` (versão `MULTIPLAYER_AUTHORING_VERSION`, hoje
`1.0.0`), para o Turtle online funcionar no app. **Produção não muda.**

Branch do código: `qa/python-multiplayer-release-20261222` (sem push, sem publicação). Ela muda:

- `packages/studio-runtime/scripts/python-promotion-plan.ts`: campo opcional
  `release.multiplayer: true`. Só com ele, e só se a distribuição traz
  `python-multiplayer-turtle-v1`, o manifesto ganha `{ id: 'multiplayer', versions: ['1.0.0'] }`
  e a política do Members aprova os blocos `PYTHON_MULTIPLAYER_CODECS`. Sem o campo, o plano é
  idêntico ao de antes.
- `scripts/release/objectives-python-releases.json`: a identidade por ambiente. Staging
  `2026-12-22-multiplayer-1` com Multiplayer, política anterior `fb64348b…`; produção
  `2026-12-12-objectives-1`, política anterior `1d2224e2…` (iguais às de antes).
- `scripts/release/prepare-objectives-python-runtime.ts`: lê a tabela e prepara só os ambientes
  pedidos (`RUNTIME_TARGET` no publicador; input `environments`, padrão `staging`, no workflow).
- `scripts/release/objectives-python-baselines/staging.json`: o estado ativo hoje (Worker
  `ed5bd7f7…`, política `fb64348b…`, os 7 hosts de `configuration.hosts` do plano de 12/12).
- `runtime-python-release-config.mjs`: o `releaseId` esperado e o Multiplayer vêm da tabela.

## Estado de partida (conferido em 22/12/2026)

| Peça | Valor |
| --- | --- |
| Seletor do Worker de staging | `ed5bd7f7fbfaaf04e4de9ea9423a0874d3fb315a2f74e7f7be7c573d9e9ab03d` |
| Release ativa | `python-browser / 2026-12-12-objectives-1` |
| Manifesto | `b874614b18aa03e1b0b6de520395440b6c3549982810cc20e7cc8285ab2c10c8` |
| Distribuição | `a0ab217cc42052ae44b6a758a6cdba1c747cd2e78b350176bea9bcb5b34c4888` (já traz `python-multiplayer-turtle-v1`, sem declarar a extensão) |
| Members `STUDIO_AUTHORING_POLICY_SHA256` | `fb64348b44f6c0e23b840829e9345e1474482b4d7594d3531122e1b4c3d4dafc` |
| Members `STUDIO_RUNTIME_HOSTS_JSON` | `configuration.hosts` do plano de 12/12 (run 49045177507), 7 entradas |

⚠️ Entre integrar esta branch e commitar o descritor novo (passo 5), **não rode
`deploy-qualified-runtime.yml target=staging`**: o publicador recompõe o plano com a tabela nova
e para antes de qualquer mutação porque o descritor commitado ainda é o da `objectives-1`.

## Roteiro

1. **Integrar** esta branch na staging (CI completo verde no SHA integrado).
2. **Imagem**: `studio-runtime-image.yml` no SHA da staging (o push na staging o dispara quando o
   perfil de validação muda; senão `gh workflow run studio-runtime-image.yml --ref staging`). O job
   `image` tem de passar. Anote o **run** e o **SHA**. Confira no artefato
   `studio-runtime-image-<sha>` que `python/<dist>/distribution.json` lista
   `python-multiplayer-turtle-v1` (sem ele a preparação recusa).
3. **Gameplay**: `objectives-gameplay-diagnostics.yml` com `image_run`/`image_sha` do passo 2,
   `native_image=true`, `qualification=true`. Os cinco jobs verdes: correto 20, renomeada 3,
   sem-memoria 3, sem-decisao 3, sem-movimento 3. Anote o **run**.
4. **Candidato**: preencher `scripts/release/objectives-python-candidate.json` com
   `{"qualificationRun": "<run do passo 2>", "qualifiedSource": "<sha do passo 2>"}`.
5. **Preparar**: `objectives-python-promotion-prepare.yml` (push do candidato numa branch `qa/**`
   ou `gh workflow run … -f qualification_run=… -f qualification_sha=…`; `environments` padrão
   `staging`). Do artefato `objectives-python-promotion-<run>`:
   - confira em `staging-descriptor.json`: `beforeSha256 = ed5bd7f7…`,
     `beforePolicySha256 = fb64348b…`, `previousRuntimeSha256 = b874614b…`;
   - `staging-descriptor.json` → `scripts/release/objectives-python-staging.json` (bytes iguais);
   - `<afterPolicySha256>.json` → `packages/members/src/infrastructure/config/studio-authoring-catalogs/`
     (não reformatar: o nome é o hash dos bytes);
   - `packages/studio-runtime/wrangler.jsonc`, `env.staging.vars.STUDIO_PYTHON_DISTRIBUTIONS_SHA256`
     = `afterSha256`;
   - guarde `staging-plan.json`: o `configuration.hosts` dele (8 entradas) é o hosts novo do
     Members.
   - Registre o catálogo em `docs/operations/studio-authoring-catalog.md` ("Catálogos empacotados").
   - Rode `bun test packages/members/tests/unit/studio-policy-configuration.test.ts` e
     `bun --no-env-file test scripts/ci/staging-sdk-publication.test.ts`; commite na staging.
6. **CI**: `ci.yml` completo verde no SHA da staging com esses arquivos (o Members precisa estar
   implantado com o arquivo da política antes de selecioná-la).
7. **Worker**: `deploy-qualified-runtime.yml` na ref `staging`, `target=staging`,
   `expected_sha` = SHA do passo 6, `qualification_run`/`qualification_sha` = passo 2,
   `gameplay_run` = passo 3, `expected_worker_version` = versão ativa do Worker de staging lida
   antes (guarde-a para o rollback). Ele sobe SDK, `complete.json` e catálogo ao R2 de staging e
   só então troca o seletor (`ed5bd7f7…` → `afterSha256`).
8. **Members** (staging): com `variable set --skip-deploys`, juntos,
   `STUDIO_AUTHORING_POLICY_SHA256=<afterPolicySha256>` e `STUDIO_RUNTIME_HOSTS_JSON=<hosts do
   staging-plan novo>`. Releia os dois e implante o Members (rodada completa do CI com
   `services=members,auth`, como em 12/12; não repetir só o job de deploy). Confira saúde e o
   ambiente carregado.
9. **Aceite** (contas de teste, nunca projetos de crianças): projeto Python novo abre na
   `2026-12-22-multiplayer-1`; o laboratório do Multiplayer oferece o Turtle online
   (`pythonReleaseOpensMultiplayer`); sala online com dois jogadores; um projeto salvo na
   `objectives-1` continua abrindo e rodando (release `retired`, bytes servidos); objetivos Python
   de uma aula continuam passando. Medir os fluxos afetados (abrir o editor, rodar, entrar na sala)
   antes e depois, como pede `docs/ambientes-e-fluxo.md`.

## Rollback

Na ordem: Members primeiro (ninguém mais escolhe a release nova), depois o Worker.

1. **Members**: com `--skip-deploys`, juntos, `STUDIO_AUTHORING_POLICY_SHA256=fb64348b44f6c0e23b840829e9345e1474482b4d7594d3531122e1b4c3d4dafc`
   e `STUDIO_RUNTIME_HOSTS_JSON` = os 7 hosts de hoje (`configuration.hosts` do
   `staging-plan.json` do run 49045177507). Releia e implante o Members.
2. **Worker**: voltar à versão anotada no passo 7 (seletor `ed5bd7f7…`). Os objetos do R2 são
   imutáveis e ficam; não apagar.
3. Projetos criados na `2026-12-22-multiplayer-1` durante a janela ficam sem abrir até a release
   voltar (a política `fb64348b…` não a conhece). Não apague esses projetos; reativar a release
   nova devolve o acesso.
