# MP-22: release Python de staging de 28/12/2026 e deploy do Worker que não quebra quando o artefato vence

Branch `feat/multiplayer-mp22-release-20261228`, refs de CI `qa/multiplayer-mp22-20261228-*`.
Nada foi publicado, implantado nem trocado no Railway por esta frente. **Produção não muda.**

## O que aconteceu

O deploy qualificado do Worker de staging (run
[52362874288](https://github.com/informach/sistema-zero/actions/runs/52362874288)) parou antes
de publicar qualquer coisa: o passo que baixa o SDK fixado em
`scripts/release/objectives-python-staging.json` (imagem 51509846580, fonte `6f89786614…`, de
24/12) não achou o artefato `studio-runtime-image-6f89786614…`. O workflow
`studio-runtime-image.yml` guarda a imagem só por três dias. Enquanto o SDK fixado fosse de uma
imagem vencida, nenhum deploy do Worker de staging passava.

## A correção pela causa

Escolha: **ler os bytes do SDK fixado de onde a primeira publicação já os deixou imutáveis, o
bucket de staging**, e só quando o artefato não existe mais.

- Por que não guardar o SDK por mais tempo: o máximo do repositório é 90 dias
  (`artifact-and-log-retention`), então o deploy continuaria dependendo de algo que vence, só
  mais tarde. Uma release de staging pode ficar fixada por mais tempo que isso.
- Por que o bucket serve: o publicador grava cada arquivo em `runtimes/<manifesto>/files/…` com
  escrita condicional e checksum nativo, só depois grava `complete.json` e, por último, o
  catálogo `runtime-configs/<sha>.json`. Esses endereços nunca são sobrescritos.

Como ficou (`deploy-qualified-runtime.yml`, alvos `staging` e `qualification`):

1. `scripts/ci/python-release-source.mjs` continua exigindo o run da imagem verde, o job `image`
   verde e a fonte incluída na candidata, e agora diz de onde ler os bytes: `origin=artifact` se
   o artefato com o nome exato existe e não venceu no próprio run; senão `origin=bucket`.
2. Com `artifact`, nada muda. Com `bucket`, o passo novo roda
   `packages/studio-runtime/scripts/restore-objectives-python-sdk.ts` (empacotado para Node, como
   o publicador, porque o binding remoto do R2 exige Node). Ele só lê:
   - o catálogo fixado no descritor (`afterSha256`), com tamanho, checksum e hash dos bytes
     recebidos (o mesmo leitor do Worker);
   - exatamente uma release com o manifesto fixado; distribuição e marcador iguais aos do
     descritor;
   - o `complete.json` byte a byte (prova de que a publicação original terminou);
   - cada arquivo da distribuição, com o tamanho declarado e o sha256 calculado sobre o que
     chega (o checksum do provedor não basta);
   - por fim, a mesma conferência offline do artefato (`verifyPythonDistributionFiles`: gzip e
     arquivos obrigatórios).
   O destino tem o mesmo formato do artefato e não pode existir antes.
3. O publicador não mudou: ele remonta o plano inteiro a partir desses bytes, exige o descritor
   igual e o `planSha256` igual, e só então grava (no bucket, tudo já existe; nada é escrito).

Sem o artefato e sem a publicação anterior no bucket, o deploy para antes de qualquer mutação.

Testes (o novo primeiro falhou sem a correção, depois passou):

| Teste | Sem a correção | Com a correção |
| --- | --- | --- |
| `scripts/ci/python-release-source.test.mjs` (3 casos novos: artefato vivo, vencido/ausente, listagem ambígua) | falha (export ausente) | 6 de 6 |
| `scripts/ci/staging-sdk-publication.test.ts` (fallback nos dois alvos, ordem e entradas) | falha | 7 de 7 |
| `packages/studio-runtime/tests/python-promotion.test.ts`: restaurar reproduz o mesmo plano; recusa byte trocado sob o mesmo checksum, marcador ausente, arquivo ausente, catálogo, release, distribuição e marcador diferentes, destino existente e bucket de outro ambiente | falha | 2 de 2 |

## A release Python de staging (MP-22)

Mesmo roteiro de 22 a 24/12 ([roteiro](../../plans/evidencias/2026-12-22-python-multiplayer/README.md)).

| Peça | Valor |
| --- | --- |
| Estado ativo conferido em 28/12 | Worker de staging serve `2026-12-24-multiplayer-raylib-1` (manifesto `5b2c9971…`), `/healthz` `{"ok":true}` |
| Baseline nova (`objectives-python-baselines/staging.json`) | `configuration` do plano de 24/12 (run [51542058451](https://github.com/informach/sistema-zero/actions/runs/51542058451)): catálogo do Worker `b41386a9…`, política `8320724a…`, dez hosts |
| Imagem qualificada | run [52375807743](https://github.com/informach/sistema-zero/actions/runs/52375807743), fonte `f23a92f09baaf7541d11a3c2b282e734c3a5a903` (push da staging), artefato até 31/12/2026 20:42 UTC |
| Identidade (`objectives-python-releases.json`) | `2026-12-28-multiplayer-sdk-1`, com Multiplayer, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D |
| Plano aprovado no CI | run [52402824992](https://github.com/informach/sistema-zero/actions/runs/52402824992) (preparação pela candidata) e run [52406254806](https://github.com/informach/sistema-zero/actions/runs/52406254806) (repetição no SHA com a staging juntada) |
| Distribuição | `a2885bf484bf86e03b22d97f4d3d71198904ec152d98cc48c7b4245ccf236a08` (a de 24/12 era `979f8a35…`) |
| Manifesto da release | `036f7caa6e34e135d8709436efe6472bd3d6a65c74c0307f3b4fc767a05045db` |
| Seletor do Worker (`wrangler.jsonc`, staging) | `b41386a9…` → `a070f74ed4502d3ff68e69304cb9c62574348384fb912302e3a68310cd0795f3` |
| Política do Members | `8320724a…` → `d03d85039b6e6402f6ef2dbf1ccbabffaf7a4c90a8ae9b8e85d974197cb78665` (arquivo empacotado byte a byte) |
| Hosts do Members | onze: os dez de antes e a release nova ([novos](MP-22-RELEASE-STAGING-20261228.hosts.json), [anteriores](MP-22-RELEASE-STAGING-20261228.hosts-anteriores.json)) |
| Marcador / plano | `83d30ea9c67ce1ab62a7f7a20f33af97a28fb5ea2e13e9f116ac3026f71cc46d` / `d9a6f353db0dc9165b1e1a56ec4bc3e6353874ae174398543ed7472524628b5e` |
| Jogabilidade da imagem | run [52406259156](https://github.com/informach/sistema-zero/actions/runs/52406259156) (cinco cenários, imagem nativa, qualificação) |

As releases antigas continuam no catálogo do Worker como `retired` e nos hosts: projetos salvos
com qualquer uma das dez versões anteriores continuam abrindo.

## Matriz do que foi provado

| Item | Estado |
| --- | --- |
| Restauração do bucket recusa qualquer divergência e reproduz o mesmo plano (bucket simulado) | provado nos testes |
| Fallback do workflow só com o artefato vencido, antes do publicador, nos dois alvos | provado nos testes do workflow |
| Plano de staging 2026-12-28-multiplayer-sdk-1 aprovado no CI, reproduzido no SHA final | provado (runs acima) |
| Leitura real do bucket de staging pelo deploy | **não exercida**: o primeiro deploy usa a própria imagem fixada; o caminho do bucket entra no primeiro deploy depois de 31/12 com outra imagem |
| Worker e Members de staging com a release nova | pendente da dona (passo a passo abaixo) |
| Aceite (Python novo e antigo, Turtle e Raylib online) | pendente, depois da ativação |

## CI e o que hoje segura o deploy

O deploy de staging só aceita uma candidata com o CI completo verde em todos os jobs de
`stagingRuntimeCiJobs` (`scripts/ci/staging-runtime-source.mjs`), inclusive o agregador `ci`,
`ci-demais` e `community-kids-telas-*`. Em 28/12 a própria staging reprova nesses jobs, sem
nenhuma relação com esta entrega:

- `ci-demais`: o `biome ci` acusa formatação em 26 JSON das receitas e cenas do Construtor
  (`art/aulas/receitas/computacao-construtor/*.json` e
  `docs/aulas-interativas/construtor/computacao/producao-flat2d/cenas.json`);
- `community-kids-telas-1` e `-2`: medidas da tela do Kids (Explorador, Faísca, Realizador,
  Visionário e Arquiteto), que a staging já começou a corrigir depois de 28/12 23:50.

Prova na staging pura: run [52411324102](https://github.com/informach/sistema-zero/actions/runs/52411324102)
(`088024a882`), com as mesmas falhas e os mesmos 26 arquivos. Enquanto a frente dona não
consertar a staging, nenhuma ref passa na porta do deploy; esta frente não mexe nesses arquivos.

## Passo a passo para a dona (na ordem)

Prazo: o artefato da imagem 52375807743 vence em **31/12/2026 20:42 UTC**. O primeiro deploy do
Worker com este descritor precisa acontecer antes disso (é ele que leva o SDK novo ao bucket).
Depois dele, qualquer deploy com outra imagem lê o SDK do bucket. Se o prazo passar antes do
primeiro deploy, repita a preparação com a imagem mais nova da staging: trocar
`scripts/release/objectives-python-candidate.json` pelo run e SHA dela, dar push numa `qa/**`
(o workflow de preparação roda sozinho), copiar o descritor, a política e o seletor do artefato
como nos commits desta branch, e rodar a jogabilidade nessa imagem.

1. **Integrar** na staging com merge commit (os commits desta branch precisam virar ancestrais da
   staging) e dar push. Esperar o deploy do Members de staging terminar com esse código: o arquivo
   `d03d8503….json` precisa estar na imagem antes de ser selecionado.
2. **Esperar a staging voltar ao verde** (as falhas da seção anterior) e ter um SHA da staging,
   com esta branch dentro, com o CI completo verde. Como os pushes na staging cancelam o CI
   anterior, o jeito seguro é fixar uma ref: `git push origin <sha>:refs/heads/qa/runtime-mp22-<data>`,
   cancelar o CI focado que ela dispara e rodar `gh workflow run ci.yml --ref qa/runtime-mp22-<data>`.
3. **Ler a versão ativa do Worker de staging** e guardar para a reversão
   (`wrangler deployments list --env staging` no pacote, ou o painel). Em 28/12 era
   `3538b0fe-5b1c-46e2-ae39-895c6a9f0884`.
4. **Deploy qualificado do Worker**, na ref do passo 2:

   ```sh
   gh workflow run deploy-qualified-runtime.yml --ref qa/runtime-mp22-<data> \
     -f target=staging \
     -f expected_sha=<sha do passo 2> \
     -f qualification_run=52375807743 \
     -f qualification_sha=f23a92f09baaf7541d11a3c2b282e734c3a5a903 \
     -f gameplay_run=52406259156 \
     -f expected_worker_version=<versão do passo 3>
   ```

   O `validation-profile.json` desse SHA precisa ser o mesmo da imagem (hoje é); se a staging
   mudar o perfil antes, é preciso imagem nova e a preparação de novo.
5. **Conferir o Worker** (público, sem segredo):

   ```sh
   curl -s https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/healthz
   curl -s -o /dev/null -w "%{http_code}\n" https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtime-deployments/036f7caa6e34e135d8709436efe6472bd3d6a65c74c0307f3b4fc767a05045db
   curl -s -o /dev/null -w "%{http_code}\n" https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtime-deployments/5b2c99712c42dc4d89c3e8d1d082250dd80437d6c21075f63bfa5f4e6d79ce38
   ```

   Esperado: `{"ok":true}`, `200` (release nova) e `200` (a de 24/12, agora `retired`, servida).
6. **Members de staging**, os dois juntos e sem deploy no meio (da raiz do repositório):

   ```sh
   railway variable set STUDIO_AUTHORING_POLICY_SHA256=d03d85039b6e6402f6ef2dbf1ccbabffaf7a4c90a8ae9b8e85d974197cb78665 --skip-deploys -s members -e staging
   node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync('docs/qa/multiplayer/MP-22-RELEASE-STAGING-20261228.hosts.json','utf8'))))" | railway variable set STUDIO_RUNTIME_HOSTS_JSON --stdin --skip-deploys -s members -e staging
   ```

   Reler só as duas, sem imprimir as outras variáveis, e confirmar que a origem JSON não existe:

   ```sh
   railway variable list -s members -e staging --kv | grep -E "^STUDIO_(AUTHORING_POLICY_SHA256|RUNTIME_HOSTS_JSON)="
   railway variable list -s members -e staging --kv | grep -c "^STUDIO_AUTHORING_POLICY_JSON="
   ```

   Esperado: as duas linhas com os valores acima e `0`. Então implantar:
   `railway redeploy -s members -e staging -y`. Esperar a saúde do Members.
7. **Aceite** (contas de teste): projeto Python novo abre na `2026-12-28-multiplayer-sdk-1`;
   projeto Python salvo antes (por exemplo na `2026-12-24-multiplayer-raylib-1`) abre e roda;
   Turtle online com duas pessoas na sala; Raylib online (2D e 3D) abre a sala; objetivos Python
   de uma aula continuam passando; medir abrir o editor, rodar e entrar na sala antes e depois.

## Reversão

Na ordem: Members primeiro, depois o Worker.

1. **Members**: os dois juntos, com `--skip-deploys`, e depois `railway redeploy`:

   ```sh
   railway variable set STUDIO_AUTHORING_POLICY_SHA256=8320724a3bed1a7421bdad769b134b0f84725073e68eecf2dfc9c89480240a88 --skip-deploys -s members -e staging
   node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync('docs/qa/multiplayer/MP-22-RELEASE-STAGING-20261228.hosts-anteriores.json','utf8'))))" | railway variable set STUDIO_RUNTIME_HOSTS_JSON --stdin --skip-deploys -s members -e staging
   railway redeploy -s members -e staging -y
   ```

2. **Worker**: voltar à versão anotada no passo 3 (`wrangler rollback <versão> --env staging` no
   pacote, ou o painel). O seletor volta a `b41386a9…`. Os objetos do bucket são imutáveis e
   ficam; não apagar.
3. Projetos criados na `2026-12-28-multiplayer-sdk-1` durante a janela ficam sem abrir até a
   release voltar (a política `8320724a…` não a conhece). Não apague esses projetos.
