# Integração posterior: convites, exportação e Construtor

Fonte recebida: 0466ce2f87c636ecebd24b47b98e51d20071c161, posterior a c04dcc7b7f9b1e877e09d90bf8a99af04cb7f927.
Inventário: 158 arquivos, 51910 inserções e297 remoções na leitura inicial.
Inclui Multiplayer, convites, exportação Pinta, Mural e ajustes do Construtor.
Este lote foi incorporado à candidata privada; todos os arquivos abaixo
continuam abertos à revisão de requisitos, qualidade e desempenho. A qualificação
ce858df6b3 das interfaces não cobre este lote. Antes da integração, conferir novamente
as migrations privadas inéditas e as aplicadas em staging para preservar o histórico.

Integração:tag local qa-familia-pre-convites-20261211 preserva e64578e1a1.
Sonda readonly2026-12-11T18:01:30.174Z:Members em e10bea1fb1,
deployda81b8d8-a87e-41d8-892c-d2c7e3e99524,322 migrations;0321 Mural,
0322 exports e0322 privada ausentes, sem colunas F08. Preservados o SQL/meta/journal
0322_creation_exports recebido. A mudança privada inédita foi regenerada pelo comando
db:generate oficial como0323_family_dependency_allocations. SHA256 idêntico:
8ec3ea45a87da928476abcc4dee92de1b3f03d41ee11535a3e190846865701ea.
prevId conferido e when1797012199403 maior que1797008142936, sem edição manual.
Nenhuma migration foi aplicada ao ambiente por esta operação.

A integração automática preservou a ação real de continuar e incorporou o valor
observado na conferência do Construtor. Focal DOM:71 testes/264 asserções,
zero falhas em Construtor e LessonSections. Não qualifica os demais arquivos do lote.

A qualificação5a70094149/48844582673 encontrou erros de tipos no enriquecimento do
primeiro comentário do Mural, em hub-redact.ts (também observado por Kids no
job150193366095). Reatribuir a resposta unknown destruía a prova de objeto/authorId;
o helper genérico tampouco delimitava o objeto que transforma. Agora o helper exige
objeto, lê o campo estreitado sem cast e os enriquecedores preservam esse objeto
numa constante. Retirados casts locais; não foi acrescentada assertion ou supressão.
Os29 testes/67 asserções de privacidade e comentários passaram. Tipos posteriores
continuam necessários; nenhuma regra de visibilidade foi relaxada.

A candidata privada recebeu F59 e a correção de contrato completo da exclusão
própria no Auth. F60 passou SQL em330f006f8d. F61 e a limpeza de fixtures estão
em qualificação e ainda não foram publicados.
Nenhum deploy da candidata privada foi realizado nesta rodada.

## Inventário ainda não revisado

- [ ] `docs/implantacao/construtor-visual/README.md`
- [ ] `docs/implantacao/redesenho-por-faixa/README.md`
- [ ] `docs/qa/multiplayer/ETAPA-5-1-5-2-direitos-20261211.md`
- [ ] `docs/qa/multiplayer/ETAPA-5-3a-convites-20261211.md`
- [ ] `docs/superpowers/plans/2026-11-29-multiplayer-completo.md`
- [ ] `docs/superpowers/plans/2026-11-29-multiplayer-completo/02-dados-direitos-e-identidade.md`
- [ ] `docs/superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md`
- [ ] `docs/superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md`
- [ ] `packages/api-gateway/gateway.config.ts`
- [ ] `packages/api-gateway/src/application/auth/kids-access-policy.ts`
- [ ] `packages/api-gateway/src/infrastructure/config/multiplayer-routes.ts`
- [ ] `packages/api-gateway/tests/integration/studio-publication-provenance.test.ts`
- [ ] `packages/api-gateway/tests/multiplayer-wss.test.ts`
- [ ] `packages/api-gateway/tests/unit/creation-exports-routes.test.ts`
- [ ] `packages/api-gateway/tests/unit/kids-access-policy.test.ts`
- [ ] `packages/community-kids/src/app/(app)/pinta/page.tsx`
- [ ] `packages/community-kids/src/app/api/pinta/exportacoes/route.ts`
- [ ] `packages/community-kids/src/components/kids/construtor/construtor-acervo.tsx`
- [ ] `packages/community-kids/src/components/kids/construtor/construtor-aula.tsx`
- [ ] `packages/community-kids/src/components/kids/kids-space-detail.tsx`
- [ ] `packages/community-kids/src/components/kids/kids-space-view-client.tsx`
- [ ] `packages/community-kids/src/components/kids/mural-sort.ts`
- [ ] `packages/community-kids/src/components/kids/use-thread-pages.ts`
- [ ] `packages/community-kids/src/lib/acervo-marcas.ts`
- [ ] `packages/community-kids/src/lib/home-data-read.ts`
- [ ] `packages/community-kids/src/lib/home-model.ts`
- [ ] `packages/community-kids/src/server/acervo-marcas.ts`
- [ ] `packages/community-kids/src/server/home-data.ts`
- [ ] `packages/community-kids/tests/construtor-acervo.test.tsx`
- [ ] `packages/community-kids/tests/construtor-aula.test.tsx`
- [ ] `packages/community-kids/tests/construtor-comunidade.test.tsx`
- [ ] `packages/community-kids/tests/mural-sort.test.ts`
- [ ] `packages/core/package.json`
- [ ] `packages/core/src/creations/exportacoes.ts`
- [ ] `packages/core/src/learning/project-execution.ts`
- [ ] `packages/core/src/learning/section-progression.ts`
- [ ] `packages/core/src/multiplayer/invitation.test.ts`
- [ ] `packages/core/src/multiplayer/invitation.ts`
- [ ] `packages/core/src/mural/origem.ts`
- [ ] `packages/core/src/mural/primeiro-comentario.ts`
- [ ] `packages/core/src/studio/block-versions.ts`
- [ ] `packages/core/src/studio/project-document.ts`
- [ ] `packages/core/tests/mural-origem.test.ts`
- [ ] `packages/core/tests/mural-primeiro-comentario.test.ts`
- [ ] `packages/core/tests/project-execution-observado.test.ts`
- [ ] `packages/core/tests/studio-block-versions.test.ts`
- [ ] `packages/core/tests/studio-project-document.test.ts`
- [ ] `packages/hub/CLAUDE.md`
- [ ] `packages/hub/src/application/mappers/thread-views.ts`
- [ ] `packages/hub/src/application/showcase/showcase.service.ts`
- [ ] `packages/hub/src/application/threads/thread.service.ts`
- [ ] `packages/hub/src/domain/ports/thread-repository.port.ts`
- [ ] `packages/hub/src/domain/thread/thread.ts`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/general-thread.repository.ts`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/migrations/0043_whole_frog_thor.sql`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/migrations/meta/0043_snapshot.json`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/migrations/meta/_journal.json`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/schema.ts`
- [ ] `packages/hub/src/infrastructure/persistence/drizzle/thread.repository.ts`
- [ ] `packages/hub/src/interfaces/http/dtos.ts`
- [ ] `packages/hub/src/interfaces/http/routes/showcase.routes.ts`
- [ ] `packages/hub/src/interfaces/http/routes/threads.routes.ts`
- [ ] `packages/hub/tests/db/construtor-mural-repository.test.ts`
- [ ] `packages/hub/tests/db/showcase-source-repository.test.ts`
- [ ] `packages/hub/tests/fakes/in-memory.ts`
- [ ] `packages/hub/tests/integration/showcase-update.test.ts`
- [ ] `packages/hub/tests/integration/showcase.test.ts`
- [ ] `packages/hub/tests/integration/threads.test.ts`
- [ ] `packages/member-shell/package.json`
- [ ] `packages/member-shell/src/components/creator/pinta-client.tsx`
- [ ] `packages/member-shell/src/components/creator/use-studio-share.ts`
- [ ] `packages/member-shell/src/components/lesson-player-context.tsx`
- [ ] `packages/member-shell/src/components/live/live-workspace.tsx`
- [ ] `packages/member-shell/src/components/studio/section-project-check.tsx`
- [ ] `packages/member-shell/src/components/studio/studio-block.tsx`
- [ ] `packages/member-shell/src/lib/hub-redact.ts`
- [ ] `packages/member-shell/src/lib/pinta-image-export.ts`
- [ ] `packages/member-shell/src/lib/types.ts`
- [ ] `packages/member-shell/src/routes/creation-exports.ts`
- [ ] `packages/member-shell/src/routes/hub.ts`
- [ ] `packages/member-shell/src/routes/studio.ts`
- [ ] `packages/member-shell/src/server/clients.ts`
- [ ] `packages/member-shell/src/server/gateway.ts`
- [ ] `packages/member-shell/src/server/studio-publication.ts`
- [ ] `packages/member-shell/tests/creation-exports.test.ts`
- [ ] `packages/member-shell/tests/fixtures/section-project-check.fixture.tsx`
- [ ] `packages/member-shell/tests/hub-redact.test.ts`
- [ ] `packages/member-shell/tests/prediction-quiz-explorador.test.tsx`
- [ ] `packages/member-shell/tests/studio-public-block-versions.test.ts`
- [ ] `packages/member-shell/tests/studio-wall-publish.test.ts`
- [ ] `packages/members/CLAUDE.md`
- [ ] `packages/members/src/application/creations/creation-exports.service.ts`
- [ ] `packages/members/src/application/learning/section-progression.service.ts`
- [ ] `packages/members/src/composition-root.ts`
- [ ] `packages/members/src/domain/creations/creation-export.errors.ts`
- [ ] `packages/members/src/domain/ports/creation-export-repository.port.ts`
- [ ] `packages/members/src/domain/profile-merge/members-merge-plan.ts`
- [ ] `packages/members/src/infrastructure/gateways/studio-runtime-checker.ts`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/creation-export.repository.ts`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/learner-removal-coverage.ts`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/learner-removal-peer.repository.ts`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/migrations/0322_creation_exports.sql`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/migrations/meta/0322_snapshot.json`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/migrations/meta/_journal.json`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/schema.ts`
- [ ] `packages/members/src/infrastructure/persistence/drizzle/user-data-purge.repository.ts`
- [ ] `packages/members/src/interfaces/http/error-handler.ts`
- [ ] `packages/members/src/interfaces/http/routes/creation-exports.routes.ts`
- [ ] `packages/members/src/interfaces/http/server.ts`
- [ ] `packages/members/tests/integration/section-objectives-execution.test.ts`
- [ ] `packages/members/tests/unit/creation-exports.test.ts`
- [ ] `packages/members/tests/unit/studio-runtime-checker.test.ts`
- [ ] `packages/multiplayer/migrations/0010_admission_display_label.sql`
- [ ] `packages/multiplayer/migrations/meta/0010_snapshot.json`
- [ ] `packages/multiplayer/migrations/meta/_journal.json`
- [ ] `packages/multiplayer/src/application/invitations/invitation.service.ts`
- [ ] `packages/multiplayer/src/application/rooms/room.service.ts`
- [ ] `packages/multiplayer/src/composition-root.ts`
- [ ] `packages/multiplayer/src/domain/ports/hosting-policy.port.ts`
- [ ] `packages/multiplayer/src/infrastructure/persistence/drizzle/schema.ts`
- [ ] `packages/multiplayer/src/infrastructure/policy/construction-team.policy.ts`
- [ ] `packages/multiplayer/src/infrastructure/policy/members-hosting.policy.ts`
- [ ] `packages/multiplayer/src/interfaces/http/api.ts`
- [ ] `packages/multiplayer/tests/db/invitations.test.ts`
- [ ] `packages/multiplayer/tests/db/room-rights.test.ts`
- [ ] `packages/multiplayer/tests/unit/http-api.test.ts`
- [ ] `packages/multiplayer/tests/unit/members-hosting-policy.test.ts`
- [ ] `packages/pinta/src/components/export/ExportDialog.tsx`
- [ ] `packages/pinta/src/components/export/exportImageNotice.test.tsx`
- [ ] `packages/pinta/src/core/types.ts`
- [ ] `packages/pinta/src/index.ts`
- [ ] `packages/studio-runtime/runtime/python-playtest.generated.mjs`
- [ ] `packages/studio-runtime/runtime/validation-profile.json`
- [ ] `packages/studio-runtime/src/check.ts`
- [ ] `packages/studio-runtime/tests/check.test.ts`
- [ ] `packages/studio/CLAUDE.md`
- [ ] `packages/studio/src/blockly/__tests__/zappyMark.test.ts`
- [ ] `packages/studio/src/blockly/zappyMark.ts`
- [ ] `packages/studio/src/components/blocks/BlocklyPanel.tsx`
- [ ] `packages/studio/src/components/layout/ExploradorVersoes.test.tsx`
- [ ] `packages/studio/src/components/layout/ExploradorVersoes.tsx`
- [ ] `packages/studio/src/components/layout/ShareDialog.test.tsx`
- [ ] `packages/studio/src/components/layout/ShareDialog.tsx`
- [ ] `packages/studio/src/components/preview/ConstrutorConferencia.test.tsx`
- [ ] `packages/studio/src/components/preview/ConstrutorConferencia.tsx`
- [ ] `packages/studio/src/components/tutor/ZappyPanel.tsx`
- [ ] `packages/studio/src/core/i18n/shared/en.ts`
- [ ] `packages/studio/src/core/i18n/shared/pt-BR.ts`
- [ ] `packages/studio/src/core/project.ts`
- [ ] `packages/studio/src/core/projectMetadata.ts`
- [ ] `packages/studio/src/core/projectOrigin.test.ts`
- [ ] `packages/studio/src/core/projectOrigin.ts`
- [ ] `packages/studio/src/state/blockVersions.test.ts`
- [ ] `packages/studio/src/state/highlightStore.ts`
- [ ] `packages/studio/src/state/javaScriptProjectValidation.ts`
- [ ] `packages/studio/src/state/projectStore.ts`
- [ ] `packages/studio/src/state/projectValidation.ts`
- [ ] `packages/studio/src/studio/share.ts`

