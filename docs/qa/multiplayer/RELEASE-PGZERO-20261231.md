# Release Python de staging 2026-12-31-multiplayer-pgzero-1 (31/12/2026)

## Publicação concluída em staging em 01/01/2027 UTC

A [execução oficial 53056664981](https://github.com/informach/sistema-zero/actions/runs/53056664981)
terminou com `ROLLOUT_VERIFIED` na tentativa 4. **Não é preciso repetir a implantação desta versão.**
O recibo de preparação abaixo registra outra candidata que chegou ao repositório após a publicação.

- O deploy usou a [imagem 53044830217](https://github.com/informach/sistema-zero/actions/runs/53044830217)
  do commit `1bd100a22ce`, com MP-44, e o [diagnóstico 53048363384](https://github.com/informach/sistema-zero/actions/runs/53048363384).
  A imagem de origem do SDK e a imagem usada pelo Worker têm funções distintas.
- O recibo de envio confirma 131 arquivos, 28.997.369 bytes e a distribuição `dec5ba6b…`.
  A Cloudflare confirmou o seletor `2b3a6dd0…` em 100% do Worker de staging e os 13 marcadores
  de conclusão no R2. As duas modalidades de aquecimento rodaram.
- Versão anterior observada imediatamente antes da troca: `6feafa93-019c-4b1f-b704-243421aa4346`.
  Versão instalada: `357c6225-c730-4fdf-9657-66f672f79e56`. Antes de qualquer reversão, verificar
  o histórico atual, pois a versão informada no plano inicial era anterior à de origem real.
- Depois da confirmação do Worker, o Members recebeu em conjunto a política `78711deb…` e os
  [13 hosts](RELEASE-PGZERO-20261231.hosts.json). O deploy `dec72a835ca` terminou com sucesso.
  A preparação de `1397fbd8920` mantém a mesma distribuição, manifesto, seletor, política e hosts.
- O aceite pela tela permanece separado do rollout. Na [execução 53063371811](https://github.com/informach/sistema-zero/actions/runs/53063371811),
  anterior à ativação do catálogo, o perfil de admin não recebeu `teamPreview`.
  A prévia do Kids requer uma conta de teste staff e perfil próprio. Não ampliar os privilégios
  de um perfil de admin para passar no teste.
- Depois disso, com a preparação de `1397fbd8920`, o Worker foi publicado de novo
  ([execução 53076292306](https://github.com/informach/sistema-zero/actions/runs/53076292306), ref
  `qa/runtime-pgzero-20270101-a` com o [CI 53067181901](https://github.com/informach/sistema-zero/actions/runs/53067181901)).
  Ele usou a [imagem 53044958473](https://github.com/informach/sistema-zero/actions/runs/53044958473)
  (`3f731d412ee`, também com MP-44) e manteve o mesmo seletor, sem transição. A republicação não
  era necessária, porque a imagem anterior já tinha o MP-44. Ela ficou registrada para a reversão.
  Versão anterior: `357c6225-c730-4fdf-9657-66f672f79e56`. Versão instalada:
  `760475c8-8b09-4332-9583-22ab9a72b8b8`. Fumaça: `/healthz` 200, manifestos `3d9d41cc…` e
  `083c08fe…` 200, `POST /v1/build` 401 e rota inexistente 404 com `no-store`. O Members não mudou.
- O aceite pela tela na [execução 53077918093](https://github.com/informach/sistema-zero/actions/runs/53077918093)
  parou antes do navegador, porque o segredo `SZ_STAGE_TEST_STAFF` ainda não existe no repositório.

## Histórico da preparação

Leva para a staging o [redesenho do Pygame Zero na sala](PGZERO-REDESENHO-20261231.md) (MP-40), que
mora na distribuição Python (`pgzero/py`, `interpreter.py`, `worker.mjs`). O Worker só serve uma
distribuição nova pelo seletor `STUDIO_PYTHON_DISTRIBUTIONS_SHA256` e pelo catálogo do Members, por
isso é uma release nova. A imagem também leva o MP-44 (`1bd100a22c`: `world3d-map.mjs`,
`src/index.ts`, `src/world3d-map.ts` e o perfil de validação), para um deploy só do Worker levar as
duas coisas. **A produção não muda.**

- **Onde:** worktree `D:/sz-release-pgzero-20261231`, branch `release/python-pgzero-redesenho-20261231`,
  a partir da origin/staging `fae07076ee` (que já traz o conserto), com a origin/staging juntada por
  merge em `3f731d412e` (a `1bd100a22c`, com o MP-44) e de novo no fim.
- **Roteiro:** os passos 2 a 6 de [`2026-12-22-python-multiplayer`](../../plans/evidencias/2026-12-22-python-multiplayer/README.md),
  com o estado de hoje.
- **Outra frente fez a mesma preparação em paralelo** e a integrou na staging (`4a2bf9e425` e
  `3503865b5a`, 31/12 18:52 e 19:00 -03): a mesma versão, a mesma baseline, a mesma política
  `78711deb…` e o mesmo seletor `2b3a6dd0…` (bytes iguais aos daqui), mas com a imagem
  [53039523687](https://github.com/informach/sistema-zero/actions/runs/53039523687) (`5db653acf6`),
  que **não contém o MP-44**. Depois de juntar a staging, o que esta branch muda nela é só a imagem
  fixada: a candidata, o `qualificationRun`/`qualifiedSource` do descritor, o teste que fixa a imagem
  de staging, o registro do catálogo e este recibo (com os hosts). O seletor e a política não mudam,
  porque a distribuição Python das duas imagens é a mesma (`dec5ba6b…`).
- **Na preparação desta candidata não houve implantação.** Nenhum push na `staging`, nenhuma PR, nenhum deploy do Worker, nenhuma
  variável do Railway, nenhum `deploy-qualified-runtime.yml`.

## Estado de partida (o que está commitado na staging)

| Peça | Valor |
| --- | --- |
| Release ativa | `python-browser / 2026-12-29-multiplayer-escola-1` (manifesto `083c08fe…`) |
| Seletor do Worker de staging (`wrangler.jsonc`) | `35900195a6c0b7bc4e1733dde5b0436113b215add2752fd680a21f5bee4e71f0` |
| Política do Members | `0b3c18bbeba54fb0d53ac0f3ee5750bfa68dd7532003e8cd01337a4c708fe572` |
| Hosts do Members | os 12 de `configuration.hosts` do plano da Escola (run [52574922324](https://github.com/informach/sistema-zero/actions/runs/52574922324)) |
| Versão ativa do Worker de staging (informada em 31/12) | `45c7eff7-1600-4e1c-8414-cd7f463e3ff2` |

A baseline commitada (`scripts/release/objectives-python-baselines/staging.json`) ainda era a de
antes da Escola (Worker `a070f74e…`, política `d03d8503…`). Ela passou a ser a configuração do plano
da Escola (Worker `35900195…`, os 12 hosts e a política `0b3c18bb…`), formatada pelo Biome como a
anterior. A preparação conferiu: `beforeSha256 = 35900195…`, `beforePolicySha256 = 0b3c18bb…`,
`previousRuntimeSha256 = 083c08fe…`.

## O que mudou

- `scripts/release/objectives-python-releases.json`: staging `2026-12-31-multiplayer-pgzero-1`, as
  mesmas marcas (`multiplayer`, `multiplayerPgzero`, `multiplayerPygame`, `multiplayerRaylib2d`,
  `multiplayerRaylib3d`, `schoolOrigin`) e `beforePolicySha256 = 0b3c18bb…`. Produção igual.
- `scripts/release/objectives-python-baselines/staging.json`: o estado ativo de hoje (acima).
- `scripts/release/objectives-python-candidate.json` e `objectives-python-staging.json`: a imagem
  e o descritor novos (abaixo), bytes iguais aos do artefato.
- `packages/members/src/infrastructure/config/studio-authoring-catalogs/78711deb….json`: a política
  nova, bytes do artefato (o nome é o hash).
- `packages/studio-runtime/wrangler.jsonc`: `env.staging.vars.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 =
  2b3a6dd0…`. O seletor de produção não muda.
- `docs/operations/studio-authoring-catalog.md`: o catálogo registrado.
- `RELEASE-PGZERO-20261231.hosts.json` (13 hosts novos) e `.hosts-anteriores.json` (os 12 de hoje,
  para a reversão), ao lado deste recibo.
- Dois testes acompanham o estado novo (decisões 3 e 4).

## Imagem, cenários e preparação

| Passo | Run | SHA | Resultado |
| --- | --- | --- | --- |
| Imagem (`studio-runtime-image.yml`, ref `qa/release-pgzero-c`) | [53044958473](https://github.com/informach/sistema-zero/actions/runs/53044958473) | `3f731d412ee9a00ec5b5798cad2cc4aa0552f1ba` | job `image` verde; artefato `studio-runtime-image-3f731d41…` vence em **03/01/2027 22:30 UTC** |
| Cenários (`objectives-gameplay-diagnostics.yml`, `native_image=true`, `qualification=true`) | [53048818013](https://github.com/informach/sistema-zero/actions/runs/53048818013) | `3f731d412e` | os cinco verdes: correto 20, renomeada 3, sem-memoria 3, sem-decisao 3, sem-movimento 3 |
| Preparação (`objectives-python-promotion-prepare.yml`, push da candidata na `qa/release-pgzero-d`) | [53048865482](https://github.com/informach/sistema-zero/actions/runs/53048865482) | `53f28e3143` | descritor abaixo |

A primeira imagem ([53041252377](https://github.com/informach/sistema-zero/actions/runs/53041252377),
`ef5f46fdc9`, verde) ficou de fora porque não continha o MP-44; a jogabilidade dela foi cancelada.
A distribuição Python saiu igual nas duas (`dec5ba6b…`), logo o descritor também.

### Descritor de staging

| Campo | Valor |
| --- | --- |
| `beforeSha256` | `35900195a6c0b7bc4e1733dde5b0436113b215add2752fd680a21f5bee4e71f0` |
| `afterSha256` | `2b3a6dd0f2b993990ebef8aea0b23e8aec86deeb04954c8e8d8c262a062d528c` |
| `beforePolicySha256` | `0b3c18bbeba54fb0d53ac0f3ee5750bfa68dd7532003e8cd01337a4c708fe572` |
| `afterPolicySha256` | `78711debd458a921c8e3ccd8c4a34830cfbc3473f4786d409265dfc93ddc9d78` |
| `previousRuntimeSha256` | `083c08fe76cc89875617b73c1e8f5945f25b8f29af8169454c01eb90cdba782a` |
| `runtimeManifestSha256` | `3d9d41cc4794112f5a97b37e3efa940a61b984128d95489d4861e16ff9ed5c06` |
| `distributionSha256` | `dec5ba6b87e1119fececad668f943d63f8697dfe2f23a625fca7358bc8788993` |

A distribuição declara `python-multiplayer-turtle-v1`, `-pgzero-v1`, `-pygame-v1`, `-raylib2d-v1` e
`-raylib3d-v1`; o manifesto declara as cinco extensões Python e `multiplayer 1.0.0`. O plano tem 13
hosts: os 12 de hoje, na mesma ordem, e o da release nova.

## Testes

- `bun --no-env-file test scripts/ci/staging-sdk-publication.test.ts`: 8 de 8 (aqui, depois da
  fusão). A versão de 29/12 do arquivo reprova 1 de 8 com o estado novo (`Expected:
  "53044958473"`, `Received: "52366301479"`: exigia a mesma imagem nos dois ambientes), e a da
  staging de hoje reprova com a imagem que contém o MP-44 (fixava `53039523687`).
- `packages/members/tests/unit/studio-policy-configuration.test.ts` e
  `packages/studio-runtime/tests/python-promotion.test.ts`: no CI completo (a worktree não tem
  `node_modules`, e instalar não é leve).

## CI

CI completo na ref `qa/release-pgzero-e`, SHA `dab0975afa498a104073114122041bd3b42fa921` (com a
origin/staging `38f40384b4` juntada), run
[53051132776](https://github.com/informach/sistema-zero/actions/runs/53051132776):

- **Tentativa 1** (31/12 22:46 UTC): 57 jobs verdes; só o `ci-pacotes` reprovou, em dois testes de
  tempo do `api-gateway` (recusa cedo do upstream, 5 s), e com ele o agregador `ci`.
- **Tentativa 2** (rerun só do que falhou, depois da meia-noite UTC): o `api-gateway` passou; o
  `ci-pacotes` reprovou em `members` (`multiplayer-s2s-contract.test.ts:170`, MP-24, a prévia Kids
  com `policyVersion` 2 em vez de 3) e em `member-shell` (`mural-pedidos.test.ts:201`, "dos 13 aos
  17", 403 em vez de 200; o teste monta a idade com o ano corrente). **Nenhum pacote difere da
  origin/staging `38f40384b4`** nesse SHA (a branch só muda descritor, candidata, um teste de
  `scripts/ci` e documentos), logo as duas falhas são do código da staging. Nenhum CI da staging
  terminou o `ci-pacotes` nessa janela (todos cancelados pelo push seguinte) para citar.
- **A porta do deploy** (`stagingRuntimeCiJobs`, que não inclui `ci` nem `ci-pacotes`): os 42 jobs
  exigidos estão verdes na tentativa 2, inclusive `ci-estudio`, `ci-demais`, `ci-banco`,
  `ci-multiplayer` e `multiplayer-kernel`. No `ci-pacotes`, `studio-policy-configuration.test.ts`
  passou (7 de 7).

O commit seguinte ao `dab0975afa` só corrige este recibo (a ordem dos passos, abaixo), sem código.

## Roteiro original de preparação e ativação (histórico)

1. **Integrar** a branch na staging (merge; sem conflito com a `dec72a835c`). O push da staging não
   mexe no Worker. **Precisa vir antes do deploy do Worker**: a porta
   (`staging-runtime-source.mjs`) só aceita candidata igual ou à frente da staging, ou atrás dela
   contendo a origem do último deploy do runtime; uma ref que divergiu (a `qa/release-pgzero-e`
   está 6 à frente e 45 atrás) é recusada com "Candidate omits current staging". Conferir também
   que o Members de staging roda um SHA com o `78711deb….json` (ele já está na staging desde
   `4a2bf9e425`). Não trocar as variáveis antes do Worker.
2. **Fixar um SHA da staging com a branch dentro numa ref e rodar o CI completo nela**, como em
   28/12 (os pushes da staging cancelam o CI anterior):
   `git push origin <sha>:refs/heads/qa/runtime-pgzero-<data>`, cancelar o CI focado e
   `gh workflow run ci.yml --ref qa/runtime-pgzero-<data>`. Os 42 jobs da porta precisam ficar
   verdes (o `ci` e o `ci-pacotes` não entram nela).
3. **Ler a versão ativa do Worker de staging** e guardar para a reversão (em 31/12 era
   `45c7eff7-1600-4e1c-8414-cd7f463e3ff2`).
4. **Deploy qualificado do Worker** na ref do passo 2 (o artefato da imagem vence em 03/01/2027
   22:30 UTC; depois disso é preciso imagem nova):

   ```sh
   gh workflow run deploy-qualified-runtime.yml --ref qa/runtime-pgzero-<data> \
     -f target=staging \
     -f expected_sha=<SHA do passo 2> \
     -f qualification_run=53044958473 \
     -f qualification_sha=3f731d412ee9a00ec5b5798cad2cc4aa0552f1ba \
     -f gameplay_run=53048818013 \
     -f expected_worker_version=<versão do passo 3>
   ```

   Sobe a distribuição, o `complete.json` e o catálogo ao R2 de staging e só então troca o seletor
   (`35900195…` → `2b3a6dd0…`). O `validation-profile.json` do SHA tem de ser o da imagem; se a
   staging mudar o perfil ou o studio-runtime antes do deploy, é preciso imagem nova (até a
   `dec72a835c` nada mudou em `packages/studio-runtime/runtime`, `src` nem no `Dockerfile` desde a
   imagem). Em 31/12 23:55 UTC o deploy de outra frente (run 53056664981, a imagem com o MP-44)
   parou neste passo com "Distribuição não publicada integralmente (authentication)", antes de
   mudar qualquer seletor: vale conferir o segredo `SZ_RUNTIME_EPHEMERAL_TOKEN` antes.
5. **Conferir o Worker** (público):

   ```sh
   curl -s https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/healthz
   curl -s -o /dev/null -w "%{http_code}\n" https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtime-deployments/3d9d41cc4794112f5a97b37e3efa940a61b984128d95489d4861e16ff9ed5c06
   curl -s -o /dev/null -w "%{http_code}\n" https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtime-deployments/083c08fe76cc89875617b73c1e8f5945f25b8f29af8169454c01eb90cdba782a
   ```

   Esperado: `{"ok":true}`, `200` (release nova) e `200` (a da Escola, agora `retired`).
6. **Members de staging**, os dois juntos e sem deploy no meio (da raiz do repositório):

   ```sh
   railway variable set STUDIO_AUTHORING_POLICY_SHA256=78711debd458a921c8e3ccd8c4a34830cfbc3473f4786d409265dfc93ddc9d78 --skip-deploys -s members -e staging
   node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync('docs/qa/multiplayer/RELEASE-PGZERO-20261231.hosts.json','utf8'))))" | railway variable set STUDIO_RUNTIME_HOSTS_JSON --stdin --skip-deploys -s members -e staging
   railway variable list -s members -e staging --kv | grep -E "^STUDIO_(AUTHORING_POLICY_SHA256|RUNTIME_HOSTS_JSON)="
   railway variable list -s members -e staging --kv | grep -c "^STUDIO_AUTHORING_POLICY_JSON="
   railway redeploy -s members -e staging -y
   ```

   Esperado na releitura: as duas linhas com os valores novos (13 hosts) e `0`. Esperar a saúde do
   Members.
7. **Aceite**: o da sala pela tela do Pygame Zero (`qa/aceite-staging-sala-tela-mp40-*`); projeto
   Python novo abre na `2026-12-31-multiplayer-pgzero-1`; um projeto salvo na
   `2026-12-29-multiplayer-escola-1` abre e roda; medir abrir o editor, rodar e entrar na sala antes
   e depois.

## Reversão

Na ordem: Members primeiro, depois o Worker.

1. **Members**:

   ```sh
   railway variable set STUDIO_AUTHORING_POLICY_SHA256=0b3c18bbeba54fb0d53ac0f3ee5750bfa68dd7532003e8cd01337a4c708fe572 --skip-deploys -s members -e staging
   node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync('docs/qa/multiplayer/RELEASE-PGZERO-20261231.hosts-anteriores.json','utf8'))))" | railway variable set STUDIO_RUNTIME_HOSTS_JSON --stdin --skip-deploys -s members -e staging
   railway redeploy -s members -e staging -y
   ```

2. **Worker**: voltar à versão do passo 3 (`wrangler rollback <versão> --env staging` no pacote, ou
   o painel). O seletor volta a `35900195…`. Os objetos do bucket são imutáveis e ficam. Atenção: a
   versão anterior do Worker também não tem o MP-44.
3. Projetos criados na `2026-12-31-multiplayer-pgzero-1` durante a janela ficam sem abrir até a
   release voltar (a política `0b3c18bb…` não a conhece). Não apague esses projetos.

## O que a produção vai precisar

Nada agora. Quando a staging for promovida, a `main` recebe estes arquivos, mas a produção continua
fixada na imagem de 28/12 (`objectives-python-production.json` e o seletor de produção do
`wrangler.jsonc` não mudaram). Levar o conserto à produção é outra release com o ambiente
`production`, depois do aceite na staging.

## Decisões tomadas pela recomendação

1. **Imagem, cenários e preparação nas refs `qa/release-pgzero-*`; o deploy, depois da
   integração.** A imagem e a jogabilidade aceitam `workflow_dispatch` em qualquer ref, e a porta do
   deploy de staging (`scripts/ci/staging-runtime-source.mjs`) aceita uma ref interna com CI
   completo no mesmo SHA, desde que ela contenha a staging ou esteja só atrás dela contendo a origem
   do último deploy do runtime (hoje `e008e400fe`). A staging andou 45 commits durante o CI, e uma
   ref com commits próprios fora da staging diverge e é recusada. Por isso o deploy sai de um SHA
   da staging com esta branch dentro (passos 1 e 2); ele contém a imagem e a jogabilidade
   (`3f731d412e`), e o `e008e400fe`.
2. **A baseline foi refeita do plano da Escola**, e não lida do Railway nem do Worker: o artefato da
   preparação de 29/12 (run 52574922324) tem o catálogo do Worker `35900195…` com os bytes exatos e
   os 12 hosts; a política `0b3c18bb…` já estava commitada. O hash de cada parte foi conferido antes
   do commit e de novo pela preparação.
3. **O teste das duas imagens fixadas.** Ele exigia a mesma imagem e a mesma distribuição em
   staging e produção (a decisão de 28/12), o que deixa de valer numa release só de staging. A
   versão que ficou é a da outra frente (já na staging), que fixa a produção na imagem de 28/12 e a
   staging na imagem e na distribuição exatas; aqui só troquei a imagem de staging pela que contém
   o MP-44 (`53044958473`/`3f731d41…`).
4. **O teste da baseline acrescenta a origem da Escola uma vez só**, como o preparador
   (`new Set`): a baseline nova já traz a Escola nas origens.
5. **`releaseId` `2026-12-31-multiplayer-pgzero-1`**: a data de hoje evita repetir a candidata
   substituída de 23/12 (`2026-12-23-multiplayer-pgzero-1`).
6. **A imagem foi refeita depois do MP-44**, a pedido, para um único deploy do Worker levar as
   duas coisas. A primeira imagem e a preparação dela ficaram só como registro.
7. **Na fusão com a staging, ficou a imagem com o MP-44.** A da outra frente (`5db653acf6`) é
   anterior ao `1bd100a22c`; com ela, o deploy do Worker não levaria o MP-44. Os demais arquivos
   da release já eram iguais byte a byte e ficaram como na staging.
8. **Os hosts ficam também no repositório** (como na release de 28/12), além do arquivo temporário:
   são públicos (origem e manifestos), e o comando do Members os lê de lá.
