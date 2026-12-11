# Integração Explorador/Construtor durante a revisão Família

Staging avançou dee10bea1fb1 parac04dcc7b7f, com309 arquivos e61009 inserções.
O lote traz telas por faixa, registros do aluno, Mural, Cena Viva e ferramentas. Todos
entram no inventário da revisão integral; integrar não significa validar os requisitos.

A candidata privada anterior éefb6fa584a, preservada pela tag local
qa-familia-pre-explorador-20261211. F57 tem prova nativaGREENf90cdef795/48824680577.
A qualificação global da tage7caa16e2c foi iniciada antes deste lote:
CI48827191675,SQL48827197817,tipos48827207480,UI48827215010. AUI passou; os demais
resultados ainda precisam ser conferidos. Esses recibos não qualificam esta composição.
O QA operacional48827043068 passou navegador,SQL e outros tipos, mas reprovou o tipo
Admin. A correção concreta está em7fb03b1bbe; avisos factuais emefb6fa584a seguem em
qualificação48829186645. Nenhuma dessas candidatas foi promovida por esta revisão.

## Migrações e conflitos

Sonda Members somente-leitura2026-12-11T16:49:43.545Z: fontee10bea1fb1,
deployda81b8d8-a87e-41d8-892c-d2c7e3e99524,322 migrations,último when1796990280724.
Mural0321 ainda ausente; F08 privado também ausente e suas duas colunas não existem.
Preservado o histórico0321_lesson_notes_mural_requests recebido. A mudança privada
family_dependency_allocations foi regenerada oficialmente como0322 sobre o snapshot
recebido, sem editar SQL/meta/journal/when. Conferir encadeamento/hash antes do commit.

Os conflitos de layout preservam o provider único de recados e a nova voz do Zappy.
O player conserva os novos registros/plano/celebração e a continuação real, sem banner
duplicado ou estado repetido. A fixture mantém as novas telas e as provas reais do player.

## F58 — continuação do Construtor por clique no DOM

O componente recebido procurava o botão do rodapé por seletor, fechava o resultado e
simulava click(). Agora recebe a ação real pelo mesmo renderFeedback de LessonSections,
como Faísca/Explorador. RED com o componente originalc04dcc7b7f:0pass/1fail; restaurada
a correção:1pass/5assert, preservando disabled e sem fechar resultado antes da ação.
A prova nativa foi ampliada para as três faixas, com falha de navegação, repetição por
teclado, conclusão travada/liberada e captura320px. Execução remota desta composição
continua pendente. A revisão de todos os arquivos eF08/F17 ainda não terminou.

Qualificação posterior ce858df6b3:interfaces48836989020 e SQL48837004993 aprovados.
A navegação ampliada das três faixas passou. Os três as never recebidos na fixture
Kids foram agora retirados: faltavam a origem/prazo da faixa, o contexto da trilha
dos desafios e os campos reais de identidade/acesso do curso. A vista base das
trilhas foi centralizada no helper existente, sem duplicação; suas sete faixas
passaram pelo schema Core real. Tipos e navegador desta última limpeza ainda
precisam executar. Isso não conclui a revisão dos309 arquivos ou dos avisos CSS.

Tipos e64578e1a1/48842588519/job150186456427 recusaram as duas seleções por índice
de Array: com noUncheckedIndexedAccess, o item pode estar ausente. O helper existente
agora constrói o item tipado e o reutiliza na trilha e nesses dois cartões, sem
assertion, non-null ou inventar item vazio. Validação das sete faixas no schema Core
e Biome passaram novamente; nova tipagem e prova nativa necessárias.

## Inventário ainda em revisão

- [ ] docs/aulas-interativas-tecnico/ESPEC-MANIFESTO.md
- [ ] docs/implantacao/construtor-visual/README.md
- [ ] docs/implantacao/explorador-visual/README.md
- [ ] docs/implantacao/redesenho-por-faixa/README.md
- [ ] docs/voz-do-zappy.md
- [ ] packages/admin/CLAUDE.md
- [ ] packages/admin/src/app/admin/membros/cursos/[courseId]/aulas/[lessonId]/quiz-builder.tsx
- [ ] packages/admin/src/components/editor/cena-viva-previsao-editor.tsx
- [ ] packages/admin/src/lib/lesson-block-import.ts
- [ ] packages/admin/src/lib/types.ts
- [ ] packages/admin/src/lib/voz-zappy-roteiro.ts
- [ ] packages/admin/src/server/voz-zappy.ts
- [ ] packages/admin/tests/lesson-block-import.test.ts
- [ ] packages/admin/tests/quiz-builder-cena-viva.test.tsx
- [ ] packages/api-gateway/gateway.config.ts
- [ ] packages/api-gateway/tests/unit/lesson-learner-notes-routes.test.ts
- [ ] packages/api-gateway/tests/unit/mural-pedidos-routes.test.ts
- [ ] packages/community-kids/CLAUDE.md
- [ ] packages/community-kids/src/app/(app)/certificados/page.tsx
- [ ] packages/community-kids/src/app/(app)/clube-dos-criadores/page.tsx
- [ ] packages/community-kids/src/app/(app)/como-fazer/page.tsx
- [ ] packages/community-kids/src/app/(app)/comunidade/page.tsx
- [ ] packages/community-kids/src/app/(app)/criar/page.tsx
- [ ] packages/community-kids/src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx
- [ ] packages/community-kids/src/app/(app)/cursos/[slug]/aulas/[lessonId]/page.tsx
- [ ] packages/community-kids/src/app/(app)/cursos/[slug]/page.tsx
- [ ] packages/community-kids/src/app/(app)/layout.tsx
- [ ] packages/community-kids/src/app/(app)/mural-dos-criadores/page.tsx
- [ ] packages/community-kids/src/app/(app)/page.tsx
- [ ] packages/community-kids/src/app/(app)/perfil/page.tsx
- [ ] packages/community-kids/src/app/(app)/perfil/profile-client.tsx
- [ ] packages/community-kids/src/app/(app)/ranking/page.tsx
- [ ] packages/community-kids/src/app/(app)/ranking/ranking-hub.tsx
- [ ] packages/community-kids/src/app/(app)/recados/[threadId]/page.tsx
- [ ] packages/community-kids/src/app/(app)/recados/[threadId]/recado-thread-client.tsx
- [ ] packages/community-kids/src/app/(app)/recados/help-center.tsx
- [ ] packages/community-kids/src/app/(app)/recados/page.tsx
- [ ] packages/community-kids/src/app/(app)/recados/recados-client.tsx
- [ ] packages/community-kids/src/app/(app)/trilhas/[id]/page.tsx
- [ ] packages/community-kids/src/app/(app)/trilhas/desafio/page.tsx
- [ ] packages/community-kids/src/app/(app)/trilhas/page.tsx
- [ ] packages/community-kids/src/app/api/members/lessons/[lessonId]/learner-notes/route.ts
- [ ] packages/community-kids/src/app/api/mural/pedidos/route.ts
- [ ] packages/community-kids/src/app/api/voz-zappy/falas/route.ts
- [ ] packages/community-kids/src/app/faisca.css
- [ ] packages/community-kids/src/app/faixa-aula.css
- [ ] packages/community-kids/src/app/globals.css
- [ ] packages/community-kids/src/components/kids/app-sidebar.tsx
- [ ] packages/community-kids/src/components/kids/construtor/comunidade-abas.tsx
- [ ] packages/community-kids/src/components/kids/construtor/construtor-acervo.tsx
- [ ] packages/community-kids/src/components/kids/construtor/construtor-aula.tsx
- [ ] packages/community-kids/src/components/kids/creator-gallery-card.tsx
- [ ] packages/community-kids/src/components/kids/creator-works.tsx
- [ ] packages/community-kids/src/components/kids/explorador/explorador-aprender.tsx
- [ ] packages/community-kids/src/components/kids/explorador/explorador-aula.tsx
- [ ] packages/community-kids/src/components/kids/explorador/explorador-curso.tsx
- [ ] packages/community-kids/src/components/kids/explorador/explorador-home.tsx
- [ ] packages/community-kids/src/components/kids/explorador/explorador-parts.tsx
- [ ] packages/community-kids/src/components/kids/explorador/ja-montou-blocos.tsx
- [ ] packages/community-kids/src/components/kids/explorador/mural-mostrar.tsx
- [ ] packages/community-kids/src/components/kids/faisca/faisca-criar.tsx
- [ ] packages/community-kids/src/components/kids/faisca/faisca-nav.ts
- [ ] packages/community-kids/src/components/kids/faisca/faisca-parts.tsx
- [ ] packages/community-kids/src/components/kids/faisca/faisca-trilha.tsx
- [ ] packages/community-kids/src/components/kids/faixa/aprender-faixa.tsx
- [ ] packages/community-kids/src/components/kids/faixa/curso-faixa.tsx
- [ ] packages/community-kids/src/components/kids/faixa/faixa-na-raiz.tsx
- [ ] packages/community-kids/src/components/kids/help-shortcut.tsx
- [ ] packages/community-kids/src/components/kids/kids-page-header.tsx
- [ ] packages/community-kids/src/components/kids/kids-space-content.tsx
- [ ] packages/community-kids/src/components/kids/kids-space-detail.tsx
- [ ] packages/community-kids/src/components/kids/kids-space-sections.tsx
- [ ] packages/community-kids/src/components/kids/kids-space-view-client.tsx
- [ ] packages/community-kids/src/components/kids/kids-tabs.tsx
- [ ] packages/community-kids/src/components/kids/league-board.tsx
- [ ] packages/community-kids/src/components/kids/main-container.tsx
- [ ] packages/community-kids/src/components/kids/mobile-nav.tsx
- [ ] packages/community-kids/src/components/kids/recados-bell.tsx
- [ ] packages/community-kids/src/components/kids/texto-da-crianca.tsx
- [ ] packages/community-kids/src/lib/band-visual.ts
- [ ] packages/community-kids/src/lib/home-data-read.ts
- [ ] packages/community-kids/src/lib/home-model.ts
- [ ] packages/community-kids/src/lib/league-info.ts
- [ ] packages/community-kids/src/lib/mural-criacoes.ts
- [ ] packages/community-kids/src/server/home-data.ts
- [ ] packages/community-kids/src/server/mural-pedidos.ts
- [ ] packages/community-kids/tests/band-visual.test.ts
- [ ] packages/community-kids/tests/construtor-acervo.test.tsx
- [ ] packages/community-kids/tests/construtor-aula.test.tsx
- [ ] packages/community-kids/tests/construtor-comunidade.test.tsx
- [ ] packages/community-kids/tests/creator-gallery-card.test.tsx
- [ ] packages/community-kids/tests/explorador-aula.test.tsx
- [ ] packages/community-kids/tests/explorador-curso.test.tsx
- [ ] packages/community-kids/tests/explorador-home.test.tsx
- [ ] packages/community-kids/tests/explorador-liga.test.tsx
- [ ] packages/community-kids/tests/explorador-mural.test.tsx
- [ ] packages/community-kids/tests/faisca-home.test.tsx
- [ ] packages/community-kids/tests/fixtures/kids-platform-browser.tsx
- [ ] packages/community-kids/tests/kids-platform-browser.mjs
- [ ] packages/community-kids/tests/recados-faixa.test.tsx
- [ ] packages/community-kids/tests/zappy-ouvir-plataforma.test.tsx
- [ ] packages/core/CLAUDE.md
- [ ] packages/core/package.json
- [ ] packages/core/src/creator-tools/band-visual.ts
- [ ] packages/core/src/creator-tools/pedagogical-presentation.test.ts
- [ ] packages/core/src/creator-tools/pedagogical-presentation.ts
- [ ] packages/core/src/kids-platform/preferences.test.ts
- [ ] packages/core/src/kids-platform/preferences.ts
- [ ] packages/core/src/learning/lesson-learner-notes.ts
- [ ] packages/core/src/learning/manifest-quiz.ts
- [ ] packages/core/src/learning/scene/cena-viva-previsao.ts
- [ ] packages/core/src/learning/scene/voz-sintese.test.ts
- [ ] packages/core/src/learning/scene/voz-sintese.ts
- [ ] packages/core/src/learning/scene/voz.ts
- [ ] packages/core/src/mural/pedidos.ts
- [ ] packages/core/tests/manifest-quiz.test.ts
- [ ] packages/core/tests/mural-pedidos.test.ts
- [ ] packages/familia/src/app/(app)/minha-familia/_components/child-progress.tsx
- [ ] packages/familia/src/app/(app)/minha-familia/_components/guarded-child-progress.tsx
- [ ] packages/familia/src/app/(app)/minha-familia/_components/guardian-lesson-notes-card.tsx
- [ ] packages/familia/src/app/(app)/minha-familia/_components/guardian-mural-pedidos-card.tsx
- [ ] packages/familia/src/app/(app)/minha-familia/crianca/[id]/guarded-child-client.tsx
- [ ] packages/familia/src/app/api/familia/children/[id]/lesson-notes/route.ts
- [ ] packages/familia/src/app/api/familia/children/[id]/mural-pedidos/[pedidoId]/decisao/route.ts
- [ ] packages/familia/src/app/api/familia/children/[id]/mural-pedidos/route.ts
- [ ] packages/familia/src/server/guardian-management.ts
- [ ] packages/familia/tests/guarded-parent-area.test.tsx
- [ ] packages/familia/tests/guardian-lesson-notes-card.test.tsx
- [ ] packages/familia/tests/guardian-mural-pedidos-card.test.tsx
- [ ] packages/member-shell/CLAUDE.md
- [ ] packages/member-shell/package.json
- [ ] packages/member-shell/src/components/creator/studio-full-editor.tsx
- [ ] packages/member-shell/src/components/lesson-player-context.tsx
- [ ] packages/member-shell/src/components/prediction-quiz.tsx
- [ ] packages/member-shell/src/components/quiz-cena-viva-scene.tsx
- [ ] packages/member-shell/src/components/studio/studio-block.tsx
- [ ] packages/member-shell/src/components/use-scene-voice.ts
- [ ] packages/member-shell/src/components/voice-input/voice-input-button.tsx
- [ ] packages/member-shell/src/components/voz-zappy-plataforma.tsx
- [ ] packages/member-shell/src/components/zappy-ouvir-button.tsx
- [ ] packages/member-shell/src/index.ts
- [ ] packages/member-shell/src/lib/cena-viva-band.ts
- [ ] packages/member-shell/src/lib/figura-da-alternativa.ts
- [ ] packages/member-shell/src/lib/types.ts
- [ ] packages/member-shell/src/lib/voz-zappy-plataforma.ts
- [ ] packages/member-shell/src/routes/index.ts
- [ ] packages/member-shell/src/routes/learning.ts
- [ ] packages/member-shell/src/routes/mural-pedidos.ts
- [ ] packages/member-shell/src/routes/parent-lesson-notes.ts
- [ ] packages/member-shell/src/routes/parent-mural-pedidos.ts
- [ ] packages/member-shell/src/routes/studio.ts
- [ ] packages/member-shell/src/routes/voz-zappy-plataforma.ts
- [ ] packages/member-shell/src/server/mural-pedido-gate.ts
- [ ] packages/member-shell/src/server/r2.ts
- [ ] packages/member-shell/tests/cena-viva-band.test.ts
- [ ] packages/member-shell/tests/lesson-learner-notes-route.test.ts
- [ ] packages/member-shell/tests/mural-pedidos.test.ts
- [ ] packages/member-shell/tests/prediction-quiz-explorador.test.tsx
- [ ] packages/member-shell/tests/voz-zappy-plataforma-route.test.ts
- [ ] packages/members/src/application/gamification/get-gamification.service.ts
- [ ] packages/members/src/application/gamification/streak-view.ts
- [ ] packages/members/src/application/get-my-course/get-my-course.service.ts
- [ ] packages/members/src/application/guardians/get-guardian-lesson-notes.service.ts
- [ ] packages/members/src/application/guardians/pedidos-mural-do-responsavel.service.ts
- [ ] packages/members/src/application/learning/learner-course.service.ts
- [ ] packages/members/src/application/learning/lesson-learner-notes.service.ts
- [ ] packages/members/src/application/mappers/views.ts
- [ ] packages/members/src/application/mural/pedidos-mural.service.ts
- [ ] packages/members/src/composition-root.ts
- [ ] packages/members/src/domain/course/lesson-block.ts
- [ ] packages/members/src/domain/course/quiz.ts
- [ ] packages/members/src/domain/learning/lesson-learner-note.errors.ts
- [ ] packages/members/src/domain/mural/pedido-mural.errors.ts
- [ ] packages/members/src/domain/ports/gamification-repository.port.ts
- [ ] packages/members/src/domain/ports/learning-course-state-reader.port.ts
- [ ] packages/members/src/domain/ports/lesson-learner-note-repository.port.ts
- [ ] packages/members/src/domain/ports/pedido-mural-repository.port.ts
- [ ] packages/members/src/domain/profile-merge/members-merge-plan.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/gamification.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learner-removal-coverage.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learner-removal-peer.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/learning-course-state.reader.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/lesson-learner-note.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/0321_lesson_notes_mural_requests.sql
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/meta/0321_snapshot.json
- [ ] packages/members/src/infrastructure/persistence/drizzle/migrations/meta/_journal.json
- [ ] packages/members/src/infrastructure/persistence/drizzle/native-own-gamification.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/pedido-mural.repository.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/schema.ts
- [ ] packages/members/src/infrastructure/persistence/drizzle/user-data-purge.repository.ts
- [ ] packages/members/src/interfaces/http/dtos.ts
- [ ] packages/members/src/interfaces/http/error-handler.ts
- [ ] packages/members/src/interfaces/http/learning.dtos.ts
- [ ] packages/members/src/interfaces/http/routes/guardian-progress.routes.ts
- [ ] packages/members/src/interfaces/http/routes/learning.routes.ts
- [ ] packages/members/src/interfaces/http/routes/mural-pedidos.routes.ts
- [ ] packages/members/src/interfaces/http/server.ts
- [ ] packages/members/tests/db/activity-dates.test.ts
- [ ] packages/members/tests/db/lesson-learner-notes.test.ts
- [ ] packages/members/tests/db/mural-pedidos.test.ts
- [ ] packages/members/tests/fakes/in-memory.ts
- [ ] packages/members/tests/fakes/lesson-learner-notes-in-memory.ts
- [ ] packages/members/tests/fakes/pedidos-mural-in-memory.ts
- [ ] packages/members/tests/unit/lesson-learner-notes.test.ts
- [ ] packages/members/tests/unit/mural-pedidos.test.ts
- [ ] packages/members/tests/unit/quiz.test.ts
- [ ] packages/members/tests/unit/streak-week.test.ts
- [ ] packages/molda/CLAUDE.md
- [ ] packages/molda/src/components/MoldaApp.test.tsx
- [ ] packages/molda/src/components/editor/scene/SceneCanvas.tsx
- [ ] packages/molda/src/components/editor/scene/SceneNodeProperties.tsx
- [ ] packages/molda/src/components/editor/scene/SceneOndeEsta.tsx
- [ ] packages/molda/src/components/editor/scene/SceneTransformSteps.tsx
- [ ] packages/molda/src/components/editor/scene/pedagogicalPresentation.test.tsx
- [ ] packages/molda/src/components/gallery/AssetCard.tsx
- [ ] packages/molda/src/components/gallery/GalleryScreen.tsx
- [ ] packages/molda/src/scene/casasDaMesa.test.ts
- [ ] packages/molda/src/scene/casasDaMesa.ts
- [ ] packages/molda/src/styles/molda.css
- [ ] packages/molda/src/viewport/SceneGroundLabels.test.ts
- [ ] packages/molda/src/viewport/SceneGroundLabels.ts
- [ ] packages/molda/src/viewport/SceneViewport.ts
- [ ] packages/molda/src/viewport/sceneViewportTypes.ts
- [ ] packages/pensa/CLAUDE.md
- [ ] packages/pensa/e2e/board.spec.ts
- [ ] packages/pensa/src/board/PensaBoardApp.gallery.test.tsx
- [ ] packages/pensa/src/board/PensaBoardApp.tsx
- [ ] packages/pensa/src/board/construtorStarterBoard.test.ts
- [ ] packages/pensa/src/board/construtorStarterBoard.ts
- [ ] packages/pensa/src/board/exploradorStarterBoard.test.ts
- [ ] packages/pensa/src/board/exploradorStarterBoard.ts
- [ ] packages/pensa/src/styles/pensa.css
- [ ] packages/pinta/CLAUDE.md
- [ ] packages/pinta/src/components/editor/MapCasaRulers.tsx
- [ ] packages/pinta/src/components/editor/MapStage.tsx
- [ ] packages/pinta/src/components/editor/MapStatusBar.test.tsx
- [ ] packages/pinta/src/components/editor/MapStatusBar.tsx
- [ ] packages/pinta/src/components/editor/PreviewPlayer.tsx
- [ ] packages/pinta/src/components/editor/vector/VectorLayerPanel.tsx
- [ ] packages/pinta/src/components/editor/vector/VectorRightColumn.tsx
- [ ] packages/pinta/src/components/editor/vector/VectorSelectionBar.tsx
- [ ] packages/pinta/src/components/editor/vector/VectorToolbox.tsx
- [ ] packages/pinta/src/components/editor/vector/faiscaVector.test.tsx
- [ ] packages/pinta/src/components/gallery/AssetCard.tsx
- [ ] packages/pinta/src/components/gallery/GalleryScreen.tsx
- [ ] packages/pinta/src/components/gallery/galleryHeaderUi.test.tsx
- [ ] packages/pinta/src/components/ui/icons.ts
- [ ] packages/pinta/src/core/copy.ts
- [ ] packages/pinta/src/export/phaser/regionPlayer.generated.ts
- [ ] packages/pinta/src/state/sessionStore.ts
- [ ] packages/pinta/src/styles/pinta.css
- [ ] packages/studio/CLAUDE.md
- [ ] packages/studio/e2e/pedagogical-presentation.spec.ts
- [ ] packages/studio/e2e/pinta-keyboard-scenes.flow.ts
- [ ] packages/studio/e2e/pinta-level-design-scenes.flow.ts
- [ ] packages/studio/e2e/pinta-library-scenes.flow.ts
- [ ] packages/studio/e2e/pinta-object-scatter-scenes.flow.ts
- [ ] packages/studio/e2e/pinta-terrain-scenes.flow.ts
- [ ] packages/studio/src/components/blocks/BlocklyPanel.tsx
- [ ] packages/studio/src/components/blocks/ZappyDicaDaFaixa.test.tsx
- [ ] packages/studio/src/components/blocks/ZappyDicaDaFaixa.tsx
- [ ] packages/studio/src/components/blocks/faiscaEditor.test.ts
- [ ] packages/studio/src/components/blocks/faiscaEditor.ts
- [ ] packages/studio/src/components/devtools/InvestigatePanel.tsx
- [ ] packages/studio/src/components/devtools/investigateCopy.ts
- [ ] packages/studio/src/components/layout/ClassicDock.tsx
- [ ] packages/studio/src/components/layout/ExploradorVersoes.test.tsx
- [ ] packages/studio/src/components/layout/ExploradorVersoes.tsx
- [ ] packages/studio/src/components/layout/ShareDialog.test.tsx
- [ ] packages/studio/src/components/layout/ShareDialog.tsx
- [ ] packages/studio/src/components/layout/Topbar.tsx
- [ ] packages/studio/src/components/preview/ClassicStage.tsx
- [ ] packages/studio/src/components/preview/ConstrutorConferencia.test.tsx
- [ ] packages/studio/src/components/preview/ConstrutorConferencia.tsx
- [ ] packages/studio/src/components/preview/PreviewIframe.test.tsx
- [ ] packages/studio/src/components/preview/PreviewIframe.tsx
- [ ] packages/studio/src/components/preview/UmaMudancaUmTeste.test.tsx
- [ ] packages/studio/src/components/preview/UmaMudancaUmTeste.tsx
- [ ] packages/studio/src/components/projects/ProjectCard.tsx
- [ ] packages/studio/src/components/tutor/ZappyPanel.tsx
- [ ] packages/studio/src/core/i18n/pro/en.ts
- [ ] packages/studio/src/core/i18n/pro/pt-BR.ts
- [ ] packages/studio/src/core/i18n/shared/en.ts
- [ ] packages/studio/src/core/i18n/shared/pt-BR.ts
- [ ] packages/studio/src/core/projectOrigin.test.ts
- [ ] packages/studio/src/core/projectOrigin.ts
- [ ] packages/studio/src/generators/js.ts
- [ ] packages/studio/src/official-extensions/cena-viva/__tests__/explorador.test.ts
- [ ] packages/studio/src/official-extensions/cena-viva/__tests__/faisca.test.ts
- [ ] packages/studio/src/official-extensions/cena-viva/__tests__/runtime.test.ts
- [ ] packages/studio/src/official-extensions/cena-viva/codec.ts
- [ ] packages/studio/src/official-extensions/cena-viva/faisca.ts
- [ ] packages/studio/src/official-extensions/cena-viva/runtimeEngine.ts
- [ ] packages/studio/src/official-extensions/cena-viva/runtimeStage.ts
- [ ] packages/studio/src/official-extensions/cena-viva/stageHint.ts
- [ ] packages/studio/src/official-extensions/cena-viva/stageRequests.ts
- [ ] packages/studio/src/preview/inputBridge.ts
- [ ] packages/studio/src/projects/ProjectList.tsx
- [ ] packages/studio/src/projects/__tests__/ProjectList.hostChrome.cases.tsx
- [ ] packages/studio/src/state/devtools.test.ts
- [ ] packages/studio/src/state/devtools.ts
- [ ] packages/studio/src/state/highlightStore.ts
- [ ] packages/studio/src/state/uiStore.ts
- [ ] packages/studio/src/studio/StudioCore.tsx
- [ ] packages/studio/src/studio/config.ts
- [ ] packages/studio/src/styles/studio.css
- [ ] packages/ui/src/components/ui/creator-gallery-band.tsx
- [ ] packages/ui/src/styles/tool-chrome.css
- [ ] packages/ui/tests/creator-gallery-band.test.tsx
