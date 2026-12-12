# Integração Conheça a aula durante a revisão Família

A candidata7f54d2d73a passou CI48793702983, SQL48793710067, tipos48793715811 e
interfaces48793722220, todos no mesmo SHA. Enquanto rodavam, staging avançou para
81a85e558e com63 arquivos do Conheça a aula. O merge preserva as duas frentes e exige
qualificação nova da árvore combinada; estes recibos anteriores não qualificam o merge.

Conferir controles e escopo do passeio no player real, teclado/foco, telas pequenas, gravação
idempotente de temas sem virar critério de conclusão, isolamento de identidade, consultas e
custo de observação/renderização. Os testes recebidos usam componentes do passeio com
transporte e controles de demonstração; não substituem a composição com o player real.

A migration Members0320_conheca_block entrou no histórico de staging. A continuidade ainda
isolada usava esse número para F08: antes de integrá-la, sondar o banco atual, preservar o
histórico integrado e gerar oficialmente a mudança adicional sobre ele. Sem editar SQL,
journal, snapshot ou when à mão. Nenhuma ativação de F08 é autorizada por este merge.

## Inventário ainda em revisão

Qualificação do merge d7da555ca4: tipos48802118231 e interfaces48802125978 passaram.
SQL48802111034 reprovou em dois casos: a fixture do Conheça incluía as321 migrations
no prazo de5s do caso; a de crédito avulso sintetizava uma tabela parcial e dependia de
defaults que não existem no schema oficial (`product_id` nulo). O ajuste separa a
preparação60s da leitura5s e usa banco descartável com migrations oficiais no crédito,
sem alterar a DDL do produto nem aumentar prazo de comandos. Nova qualificação pendente.

Ao retirar os casts da fixture do Conheça, o check de tipos69f258102f/48808335544
apontou o `videoId` legado que não pertence ao contrato VideoBlock. Corrigido para
`src`, mantendo o caso de progresso que não é Conheça. A árvore09997d9d7d tem novas
execuções48809767626/48809773485/48809779381/48809785641; recibos ainda pendentes.

Acrescentada prova com LessonSections, ConhecaBlockView, ajuda e navegação reais, em
Faísca/Explorador/Realizador e1280×900,390×900,320×900,320×568. Confere posição completa
do cartão, clique no controle real, uma gravação do tema, navegação recebida e preservação
da trava de conclusão. Roda no passo já contratado do CI e na bateria de interfaces.
Sintaxe, formatação e os dez casos do contrato/reachability do CI passaram; a prova nativa
nova ainda precisa de execução remota. Não substitui login, Auth, SQL nem staging.

- [ ] .github/workflows/ci.yml
- [ ] packages/admin/CLAUDE.md
- [ ] packages/admin/src/app/admin/membros/cursos/[courseId]/aulas/[lessonId]/lesson-editor-client.tsx
- [ ] packages/admin/src/app/globals.css
- [ ] packages/admin/src/components/editor/conheca-tema-picker.tsx
- [ ] packages/admin/src/components/editor/lesson-block-kind.tsx
- [ ] packages/admin/src/components/editor/lesson-content-catalog.tsx
- [ ] packages/admin/src/components/editor/lesson-section-authoring.tsx
- [ ] packages/admin/src/lib/lesson-authoring.ts
- [ ] packages/admin/src/lib/lesson-block-form.ts
- [ ] packages/admin/src/lib/lesson-manifest-export.ts
- [ ] packages/admin/src/lib/types.ts
- [ ] packages/admin/tests/conheca-block-authoring.test.ts
- [ ] packages/community-kids/src/app/globals.css
- [ ] packages/community-kids/tests/conheca-browser.mjs
- [ ] packages/community-kids/tests/fixtures/conheca-browser.tsx
- [ ] packages/core/CLAUDE.md
- [ ] packages/core/src/learning/authoring-manifest-projection.ts
- [ ] packages/core/src/learning/conheca.test.ts
- [ ] packages/core/src/learning/conheca.ts
- [ ] packages/core/src/learning/index.ts
- [ ] packages/core/src/learning/requirements.ts
- [ ] packages/core/src/learning/section-progression.ts
- [ ] packages/escola/src/app/globals.css
- [ ] packages/escola/src/app/globals.generated.css
- [ ] packages/familia/src/app/globals.css
- [ ] packages/familia/src/app/globals.generated.css
- [ ] packages/member-shell/CLAUDE.md
- [ ] packages/member-shell/src/components/conheca/conheca-block.tsx
- [ ] packages/member-shell/src/components/conheca/conheca-tour.tsx
- [ ] packages/member-shell/src/components/lesson-blocks.tsx
- [ ] packages/member-shell/src/components/lesson-ui/blocks.tsx
- [ ] packages/member-shell/src/lib/conheca-alvos.ts
- [ ] packages/member-shell/src/lib/lesson-block-content.ts
- [ ] packages/member-shell/src/lib/types.ts
- [ ] packages/member-shell/src/styles/conheca.css
- [ ] packages/member-shell/tests/conheca.test.ts
- [ ] packages/member-shell/tests/fixtures/conheca.fixture.tsx
- [ ] packages/members/CLAUDE.md
- [ ] packages/members/src/application/content-admin/content-admin.service.ts
- [ ] packages/members/src/application/get-lesson/lesson-detail-projection.ts
- [ ] packages/members/src/application/learning/learner-lesson-view.service.ts
- [ ] packages/members/src/application/learning/learning-import.service.ts
- [ ] packages/members/src/application/learning/learning.service.ts
- [ ] packages/members/src/application/mappers/views.ts
- [ ] packages/members/src/domain/course/lesson-block.ts
- [ ] packages/members/src/domain/learning/activity-preparation.ts
- [ ] packages/members/src/domain/ports/learning-repository.port.ts
- [ ] packages/members/src/domain/ports/learning-section-facts-reader.port.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learning-activity-store.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learning-section-facts.reader.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learning.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/0320_conheca_block.sql
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/meta/0320_snapshot.json
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/meta/_journal.json
- [ ] packages/members/src/infrastructure/persistence/drizzle/schema.ts
- [ ] packages/members/src/interfaces/http/dtos.ts
- [ ] packages/members/tests/db/conheca-temas-feitos.test.ts
- [ ] packages/members/tests/fakes/learning-in-memory.ts
- [ ] packages/members/tests/fakes/native-learning-in-memory.ts
- [ ] packages/members/tests/integration/learning.test.ts
- [ ] packages/members/tests/unit/conheca-block.test.ts
- [ ] packages/members/tests/unit/molda-block.test.ts
