# Unidade A — contexto e acesso de criações de aula

03/12/2026. Código preparado e congelado para revisão Root. Não é aceite do corte219, protocolo de bytes ou armazenamento canônico de aulas.

## Arquivos/regiões

Novos isolados:

- `packages/members/src/domain/creations/own-parent-lesson-creation-origin.ts`: origem nominal OwnParent + lifecycle adulto reais; eco/hash, geração UTC6, menor janela2s/JWT, monotonic latch; papel null; nenhuma representação fictícia de CurrentActor/OwnRegular/Study.
- `packages/members/src/domain/creations/lesson-creation-context.ts`: pedido/seleção estritos por operação e contexto nominal AuthorizedLessonCreationContext; snapshot curricular privado, capacidade de operação exata, sqlWindow preservando callback/budget original. Não é prova de existência/posse de uma linha nem recibo de arquivo aceito.
- `packages/members/src/domain/ports/lesson-creation-access.port.ts`: fonte contextual e contrato do checkpoint SQL futuro; sem implementação de store.
- `packages/members/src/application/creations/lesson-creation-access.service.ts`: CurrentActor atual ou origem Parent nominal, correlação com autorização real de aula, leitura readonly de seção. Reutiliza `LearningExecutionService.authorizeLesson` público; não alterou autorização/execução/G3.

Hunks compartilhados liberados Root:

- `domain/creations/learning-creation-context.ts`: união privada de origens CurrentActor/Parent nominal; `capture` original continua exclusivo de CurrentActor; construtor nomeado `captureOwnParent`; storage Parent explícito; `restrictBy` só reduz prazo e anexa callback original capturado, sticky, antes/depois do clock/Auth. Nenhuma concessão FREE→aula.
- `application/learning/learner-section-progression.service.ts`: extração literal da validação final de `assertBlock` para helper comum; novo `assertBlockReadOnly` calcula a mesma elegibilidade com os fatos existentes sem settle/save. Comportamento do método antigo preservado.
- `infrastructure/gateways/own-parent-session-http.gateway.ts`: **uma linha** `redirect: 'error'`, após RED real307 autorizado separadamente; token/endpoint/esquemas/janela/cancelamento intactos.

Testes novos:

- `packages/members/tests/unit/lesson-creation-access.test.ts`.
- `packages/members/tests/unit/own-parent-lesson-creation-origin.test.ts`.
- `packages/members/tests/unit/own-parent-session-redirect.test.ts`.
- `packages/auth/tests/proposta/p1-02-lesson-creation-access.test.ts`.

O último probe ainda precisa ser incluído explicitamente no workflow pelo Root ao selecionar a unidade. Não alterei workflows.

## Matriz implementada

- `reserve`: gate curricular real + ferramenta/bloco/publicação + leitura readonly de elegibilidade da seção.
- `confirm_accepted` PintaLesson: preserva gate curricular prepare/commit existente. Não confirma índice nem documento nesta unidade.
- `read_own`, `export_own`, `remove_own`, `inspect_accepted`, `confirm_accepted` das outras ferramentas: fonte atual de identidade/geração, sem exigir curso ainda existente ou licença FREE; **não comprova linha própria, intenção ou autorização de nova reserva**. Isso será obrigação do port de persistência nominal com binding/aceite real.
- Parent: sessão parental própria factual e lifecycle adulto, currentRole=null, C=self factual adulto; não herda perfil infantil nem privilégios.
- Child: P, creator A, authorizer B e financial C exatos do CurrentActor publicado; Cnull permanece null. Nenhuma derivação por audiência ou UUID.

## Evidências executadas

1. Redirect real, dois listeners loopback: RED0pass/1fail; gateway seguia307 e aceitava a resposta do segundo destino. Após uma linha, GREEN1pass/3asserts. Logs `.tmp/lesson-own-parent-redirect-red.log` e `.tmp/lesson-own-parent-redirect-green.log`.
2. Final unitário: `bun test packages/members/tests/unit/lesson-creation-access.test.ts packages/members/tests/unit/own-parent-lesson-creation-origin.test.ts packages/members/tests/unit/own-parent-session-redirect.test.ts packages/members/tests/unit/free-tool-access.service.test.ts`, cwd raiz: **19pass/0fail/99asserts**,775ms. Inclui7 regressões FREE existentes e12 novos casos. `.tmp/lesson-creation-access-unit-final.log`.
3. Regressão estreita do hunk comum: `bun test tests/integration/section-progression.test.ts -t 'conserva a parte escolhida'`, cwd Members: **2pass/0fail/14asserts**,3,35s. `.tmp/lesson-creation-access-section-regression.log`.
4. Fontes Auth reais: `P102_TEST_REQUIRED=1`, URL local15480/fase1_auth autorizada, `bun test tests/proposta/p1-02-lesson-creation-access.test.ts`, cwd Auth: **1pass/0fail/13asserts**,14,54s. `.tmp/lesson-creation-access-auth-real.log`. Harness montou Auth HTTP/PG e serviços reais em bancos GUID, encerrados pelo teardown. Prova Parent nominal sem role e Study B/P/A/C após remover A, com revogação factual403. Operação read_own não consulta currículo; ports curriculares são sentinelas declaradas e não são prova de licença curricular/PG de criações.
5. Biome estreito nos11TS da unidade passou; nenhuma compilação/build/browser/suíte global executada.

Durante desenvolvimento, import incorreto de isGalleryBlock foi corrigido para Core; a fixture de seção foi ajustada ao contrato editorial real (preparação interativa válida antes da atividade), e o erro esperado de expiração da fonte sintética usa a classe Core que ela realmente emite. Esses primeiros ensaios não são REDs de produto e não foram usados como prova de regressão.

## Invariantes da persistência futura / gates abertos

- O port curricular continua recebendo AuthorizedLessonCreationContext nominal; getter storage ou LearningCreationContext sozinho não concede reserva de aula. Guard original acompanha o contexto e sqlWindow; validar antes/depois de cada SQL/recibo e atéCOMMIT.
- Revalidar binding de aula/sujeito, âncora kind+id+A+auth_created_atUTC6, fonte canonical, curso/estrutura/aula/bloco/publicação e versões exigidas pela operação. Conta A é origem histórica, não fence adulto sobre criança.
- Ordem proposta preserva A→perfil→quota e a subordem curso→estrutura→aula de publicação, antes de item/intenção/objetos; provar as duas ordens e freeze antes de implementação.
- **Reader de fatos ainda legado:** `assertBlockReadOnly` reutiliza o mesmo reader injetado atualmente; esta unidade não o converte nem alega prontidão canônica. Troca conjunta dos readers/writers/submission/check continua requisito219.
- Não há DDL, port de escrita de aula implementado, intenção accepted600s, ponte BFF de bytes, importação/cópia histórica, retirement de aula, DI, freeze ou ativação nesta unidade.
- Nenhum arquivo de cron/Auth materialização/Core admission, foto/R2, G3/gamificação, schema/journal ou policy/purga alterado. Sem stage/commit/push/env/deploy. SQL liberada ao Root após o probe.
