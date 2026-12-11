---
provider: manual
pr:
round: 15
created_at: 2026-12-10T22:06:42Z
---

## Summary
- Total: 1
- Resolved: 0
- Unresolved: 1

## Escopo e prova

Revisão dirigida do job Firefox nãoWebGL, agregação do check obrigatório e dependências de implantação. Rodadas001–014 deduplicadas. Explorador obrigatório conferiu que production-release.mjs exige o nome studio-e2e-firefox e que o desenho deve manter esse nome no agregador. Nenhuma fonte ou teste alterado pelo revisor.

Log CI11 lido em TEMP/sz-kids-l9-firefox-11.log:77testes/1worker;76sucessos antes do cancelamento no orçamento de20minutos do job. A instalação/preparação consumiu parte desse prazo. Não houve testeFAIL no trecho de execução. Uma execução anterior mais rápida não garante margem nesta árvore; a rodada não atribui defeito ao Firefox, WebDriver ou código de jogo sem prova.

Listagens independentes executadas em packages/studio com bunx playwright test --project=firefox --grep-invert @webgl --list --reporter=json, e as mesmas opções com --shard=1/2 e --shard=2/2. Resultado:77casos,39+38, interseção0, faltantes0, extras0. SHA256 das identidades ordenadas d269ce7e972427960b8e4349df79c41dde6e6e0f3dcea9966d714900e01ee3a3. Arquivos TEMP/sz-kids-firefox-list-all.json, sz-kids-firefox-list-1.json e sz-kids-firefox-list-2.json. Listar não iniciou browser, servidor ou build.

Achado médio pendente da prova remota posterior à implementação revalidada abaixo. O agregador usa always(), aceita somente success da matriz inteira e o deploy depende dos dois jobs. A listagem equivalente não substitui aprovação dos testes executados nos shards. Nenhum gate global é declarado aprovado nesta rodada.

## Rechecagem da implementação local

O delta aplicado preserva o jobkey original com setup/kernel/apt e20minutos por shard, acrescenta matrix[1,2]/fail-fastfalse e somente --shard ao comando anterior. O nome de cada shard e do artefato inclui o índice. O agregadorstudio-e2e-firefox-required usa o nome obrigatório studio-e2e-firefox, needs da matriz inteira, always() e5minutos. Seu shell aceita exclusivamente success. Deploy aguarda os dois jobkeys e conserva sua condição existente, sem continue-on-error. Nenhum teste de browser, filtro WebGL, retry ou timeout individual foi alterado.

Revisor executou bun test scripts/ci/staging-deploy-workflow.test.ts:23pass/0fail/166asserts. A prova executa o shell do próprio workflow e confirma recusa de failure/cancelled/skipped/vazio. Arquivos de produção do Firefox e contrato de produção mantêm seus nomes esperados. Issue001 continua pendente somente da execução remota posterior, necessária para comprovar capacidade e o último cenário WebDriver; a prova --list preserva cobertura mas não substitui essa execução.
