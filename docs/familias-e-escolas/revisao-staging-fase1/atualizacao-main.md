# Atualização da main após o plano original

Consulta final de 29/11/2026: a referência original do plano é 7fe1073a8f918782aa55369b885a5bfe5d4441fe; origin/main está em f45209fca800525e6e819ce1102ead68dc14278d; a staging consultada para esta comparação está em 2442ab49d0b0c6532f633c60f4036f1a1a6b245d. A consulta é somente leitura.

A main recebeu a entrega LG07 da prévia isolada do Studio. São 27 caminhos alterados desde a referência do plano, dos quais 6 diferem da staging examinada. Essa diferença não é achado dos 19 lotes. Os contratos propostos e a baseline histórica permanecem preservados. O inventário estruturado está em [comparacao-main.json](comparacao-main.json).

Os 21 caminhos equivalentes incluem os arquivos de execução, rotas, políticas, testes e configuração Next da entrega observada. As seis diferenças são o registro `.railway/variables.ts` e cinco documentos; não há nova implementação LG07 a refazer. Diferente não significa ausente: a staging também contém as adições institucionais que não estão na main. A reconciliação deve preservar a união correta e as evidências de cada frente.

## Trabalho adicional de P1-01

- Reconciliar a main produtiva atual e a staging corrigida em uma base única antes de liberar a nova fase 1 ou promover estas mudanças para produção. Conferir novamente os SHAs no início da implementação.
- Preservar as duas alterações da configuração compartilhada: IDENTITY_SYNC_INTERVAL_MS, da correção institucional, e STUDIO_CLASSIC_SHELL_ENABLED para community/community-kids, da LG07. Evitar substituir o arquivo inteiro pela versão de um ramo.
- Preservar as rotas públicas e políticas CSP da página fixa da prévia, a seleção por navegador, o tratamento de foco e os contratos imutáveis do executor. Incorporar os testes da main e qualificar os aplicativos sobre a árvore reconciliada.
- Preservar as regras de fontes Ubuntu e sua prova de CI, já equivalentes, e reconciliar a documentação de liberação. Não usar o resultado de um ramo como homologação da árvore consolidada.
- Manter o marco de conteúdo, identidade visual e dispositivos da nova proposta. LG07 não conclui as tarefas de biblioteca, oficinas, grants ou comércio da fase 1.

A análise dos lotes e a correção dos seus achados continuam baseadas na staging. Esta revisão não incorpora a entrega de outra frente como se fosse autoria própria e não executa promoção de produção. P1-01 deve consolidar a base antes das demais dependências.

## Caminhos observados

| Caminho alterado na main | Comparação com a staging revisada |
|---|---|
| .railway/variables.ts | Diferente |
| docs/estudio-evolucao/isolamento-da-previa.md | Igual |
| docs/plans/2026-11-23-plano-de-liberacao-gradual.md | Diferente |
| docs/qa/2026-11-28-lg06-molda-cenarios.md | Igual |
| docs/qa/2026-11-29-lg07-previa-isolada.md | Diferente |
| docs/superpowers/plans/2026-11-28-lg06-molda-cenarios.md | Igual |
| docs/superpowers/plans/2026-11-29-lg07-previa-isolada.md | Diferente |
| packages/community-kids/next.config.ts | Igual |
| packages/community-kids/src/app/layout.tsx | Igual |
| packages/community-kids/src/app/v1/classic-shell/1.html/route.ts | Igual |
| packages/community-kids/src/components/providers.tsx | Igual |
| packages/community-kids/tests/classic-shell-csp.test.ts | Igual |
| packages/community/next.config.ts | Igual |
| packages/community/src/app/layout.tsx | Igual |
| packages/community/src/app/v1/classic-shell/1.html/route.ts | Igual |
| packages/community/src/components/providers.tsx | Igual |
| packages/member-shell/CLAUDE.md | Diferente |
| packages/member-shell/src/lib/studio-classic-shell-host.ts | Igual |
| packages/member-shell/tests/studio-classic-shell-host.test.ts | Igual |
| packages/studio/CLAUDE.md | Diferente |
| packages/studio/src/components/preview/PreviewIframe.regional.test.tsx | Igual |
| packages/studio/src/components/preview/PreviewIframe.tsx | Igual |
| packages/studio/src/studio/observation.tsx | Igual |
| packages/studio/src/studio/preview-shell.ts | Igual |
| packages/studio/src/studio/types.ts | Igual |
| scripts/ci/configure-ubuntu-apt.mjs | Igual |
| scripts/ci/configure-ubuntu-apt.test.ts | Igual |
