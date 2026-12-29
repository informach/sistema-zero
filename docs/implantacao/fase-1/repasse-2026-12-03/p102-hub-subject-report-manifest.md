# Handoff — agregados privados Hub por sujeito

Checkpoint de 03/12/2026 no checkout `sistema-zero-fase1-20261129`. Código entregue para revisão Root; sem commit, push, nova DDL, ambiente ou deploy desta frente. Não representa aceite de P1-02 nem do job semanal.

## Fluxos entregues

| Entrada | Autoridade atual e propósito | Leitura | Consumidor |
|---|---|---|---|
| Admin BFF `/api/members/:id/tool-usage?subjectKind=...` → Members `GET /members/admin/learners/:subjectKind/:subjectId/tool-usage` | OwnRegular atual, `TEAM_ROLES`, finalidade nomeada `team_tool_usage`; lifecycle do sujeito explícito | Fatos locais qualificados + Hub POST `/hub/internal/subject-report` (HMAC + revalidação Auth atual) | Overview do sujeito selecionado; seis cartões históricos, estados conhecido/pendente/indisponível |
| Kids BFF `/api/parents/children/:id/games` → Members `GET /members/parents/children/:profileId/games` | Sessão parental atual + `read_progress` e lifecycle atual; sem exigir compra, sem fabricar Study | Mesmo transporte Hub, finalidade `guardian_read_progress`, apenas showcase do perfil, SZ, visível e qualificado | `GuardianGamesCard` no progresso parental nativo, cursor `(createdAt UTC6,id)` |
| Inspeção administrativa preexistente | Wrapper `resolveAdminLearningInspection` continua `TEAM_ADMIN_ROLES` | Extração comum literal, sem ampliar certificados/avaliações para staff | Root AdminHistory permanece separado |
| Job/ChildrenStats legado | Nenhuma autoridade privada nova inventada | RPC agregado por UUID retirado; `games:null`, `gamesState:unavailable` | WeekCard/e-mail explicitam indisponibilidade; propósito durável do job continua gate Root |

Janela inicial vem do servidor autorizado, nunca de query/UI; prazo ≤2s e limites originais JWT/Auth. Hub recaptura sem renovar, compara namespace, origem A, geração e versão; Members conserva também o prazo reduzido pelo recibo Hub. Checkpoints monotônicos fecham permanentemente em regressão/expiração. SQL readonly RR aplica orçamento antes das queries e verificação final. Conta financeira C e autorizador B não viram donos dos fatos.

Endpoints Hub antigos `/activity-by-authors` e `/showcase-by-authors` foram retirados, inclusive DTO/serviço/gateway/port consumidos por Members. Repositório geral recusa os dois métodos herdados. Métodos V1 remanescentes no repositório base estão sem consumidor produtivo desses agregados; preservados para compatibilidade histórica e fronteira Root. `/showcase-by-author` público singular, estatísticas/publicação/reservas Root continuam fora desta unidade.

## Arquivos novos

- Core: `src/hub-subject-report/index.ts`, `src/learning-identity/tool-usage.ts`, `src/family-identity/parent-games.ts`, `tests/hub-subject-report.test.ts`.
- Hub: `src/domain/ports/subject-report-repository.port.ts`, `src/application/reports/subject-report.service.ts`, `src/infrastructure/gateways/subject-report-authority-http.gateway.ts`, `src/infrastructure/persistence/drizzle/subject-report.reader.ts`, `src/interfaces/http/routes/subject-report.routes.ts`, `tests/unit/subject-report-authority.test.ts`, `tests/db/subject-report.test.ts`.
- Members: `src/application/learning/resolve-admin-learning-inspection.ts`, `src/application/guardians/get-guardian-games.service.ts`, `src/domain/ports/admin-subject-tool-usage-reader.port.ts`, `src/domain/ports/hub-subject-report.port.ts`, `src/infrastructure/gateways/hub-subject-report-http.gateway.ts`, `src/infrastructure/persistence/drizzle/admin-subject-tool-usage.reader.ts`, `src/interfaces/http/team-tool-usage-actor.ts`, `src/subject-tool-usage.composition.ts`, `tests/unit/subject-tool-usage.test.ts`, `tests/unit/guardian-games.test.ts`, `tests/unit/hub-subject-report-http.gateway.test.ts`, `tests/db/admin-subject-tool-usage.test.ts`.
- Member-shell: `src/routes/parent-games.ts`, `tests/parent-games-route.test.ts`.
- Kids: `src/app/pais/_components/guardian-games-card.tsx`, `src/app/api/parents/children/[id]/games/route.ts`, `tests/guardian-games-card.test.tsx`.
- Admin: `tests/subject-tool-usage.test.ts`, `tests/fixtures/subject-tool-usage.fixture.tsx`.
- Auth prova real: `tests/proposta/p1-02-hub-subject-report.test.ts`.
- Plano: `docs/superpowers/plans/2026-12-03-agregados-privados-hub-por-sujeito.md`.

## Arquivos compartilhados — selecionar apenas estas regiões

- `packages/core/package.json`: três subpaths novos acima. Não substituir subpaths simultâneos Root.
- Hub `composition-root.ts` e `interfaces/http/server.ts`: `subjectReport` opcional/dependência/montagem privada; não mudar `ReportService`, outbox ou publicadores Root.
- Hub `general-subject-activity.reader.ts`: fronteira não institucional em threads/comentários antes de agregação. `general-thread.repository.ts`: dois overrides recusando agregados crus herdados.
- Hub `interfaces/http/routes/internal.routes.ts`: remover somente dois handlers agregados e parse-window sem uso; `interfaces/http/dtos.ts`: remover seus dois bodies; `application/showcase/showcase.service.ts`: remover somente dois wrappers. `domain/ports/thread-repository.port.ts`: retirar somente os dois métodos privados e comentário obsoleto. Nenhuma edição dos cinco writers Root em `thread.repository.ts` nesta unidade.
- Hub testes `integration/internal-activity.test.ts` e bloco agregado privado de `integration/showcase.test.ts`: antigos endpoints agora 404 com HMAC válido. SQL novo preserva cobertura positiva de comentários, visibilidade, namespace e páginas.
- Members `domain/learning/admin-learning-inspection.ts`: captura privada comum e wrappers nomeados admin/team. `application/learning/admin-learning-history.service.ts`: só delegação de `inspect` à extração aprovada; sem ampliar autoridade Root.
- Members `application/tool-usage/get-member-tool-usage.service.ts`: serviço coeso por sujeito. `interfaces/http/routes/admin.routes.ts`: endpoint novo + ator próprio; `interfaces/http/routes/guardian-progress.routes.ts`: jogos parentais. `composition-root.ts`: somente instâncias/dados de `getMemberToolUsage` e `guardianGames`; `interfaces/http/server.ts`: tipos/montagem correspondentes, preservando demais WIP.
- Members `domain/ports/hub-gateway.port.ts` e `infrastructure/gateways/hub-http.gateway.ts`: retirar somente os dois RPCs agregados; manter público singular/play/notificações.
- Members `application/children-stats/get-children-stats.service.ts`: retirar agregado cru e tornar jogos explicitamente indisponíveis. `application/parent-report/send-parent-reports.service.ts`: não declarar semana sem atividades quando jogos são desconhecidos.
- Members `creation-history-records.ts`: parâmetros `current` de `readCreationHistoryDecisionRecords/readCreationSourceOperationRecord` estreitados para `Pick<CreationHistoryContext,'beforeSql'>`. `creation-source-control.ts`: mesma mudança só em `readCreationSourceState`. SQL/corpos inalterados, autorizado por identidade. `creationSubjectBindingHashSql` foi exportado pela própria identidade e deve ser preservado.
- Members `tests/helpers.ts`: dependência de uso por sujeito/dublê indisponível, retirar agregados Hub crus dos fakes. `tests/unit/parent-report.test.ts`: fake sem agregados crus + assert de jogos indisponíveis. `tests/integration/member-tool-usage.test.ts`: protocolo novo, sem licença/Study falso.
- API Gateway `gateway.config.ts`: regra usage por namespace/ID + regra parental games; private Hub report não é endpoint público.
- Admin `server/members.ts`, `lib/member-tool-usage-bff.ts`, BFF `app/api/members/[userId]/tool-usage/route.ts`: somente uso por sujeito, retorno correlacionado e no-store. `lib/tool-usage.ts`: nomes históricos/oficiais dos seis cartões. `components/members/usage-cards.tsx`: DTO novo/estados sem zeros artificiais. `member-detail-client.tsx`: somente seção Overview usage e lookup de `profile` exige `learner.kind==='child'` (adulto UUID igual não recebe nome infantil). `tests/member-tool-usage-bff.test.ts` acompanha protocolo novo.
- Member-shell `package.json`: export da rota games. `src/routes/parent-report-source.ts`: resolver recebe Request e allowlist opcional de query vazia por padrão; leitores antigos preservam filtros proibidos.
- Kids `server/guardian-management.ts`: factory games; `guarded-child-progress.tsx`: card novo com chave do perfil. `child-progress.tsx`/`tests/parent-surfaces.test.tsx`: games:null é indisponível, não zero/sem novidades.

Bootstrap Auth/Members/Hub, reserva de porta isolada e helper de spawn foram corrigidos/qualificados por Root durante esta unidade. Não substituir esses arquivos por versões anteriores desta frente. Nenhuma regra Auth produtiva nova foi necessária aqui.

## Provas executadas

| Escopo | Resultado | Log |
|---|---|---|
| Core contrato, schema estrito/purpose/janela | 5/17 | `.tmp/hub-subject-contract-final.log` |
| Hub autoridade + endpoints crus retirados | 7/20 | `.tmp/hub-subject-authority-retired-final.log` |
| Showcase: somente negativo endpoint retirado | 1/2 | `.tmp/hub-showcase-retired-final.log` |
| Hub SQL real, migrations 0–32, GUID fresco | 6/15 | `.tmp/hub-subject-report-sql-final.log` |
| Members SQL real, GUID fresco; inclui classificação histórica real e lock de expiração | 6/15 | `.tmp/admin-subject-tool-usage-sql-green.log` |
| Auth+Members+Hub reais, três DBs/GUID/processos limpos | 1/18 | `.tmp/p102-hub-subject-report-real-first.log` |
| Gateways/serviços Members, resumo semanal e checkpoint remoto | 21/70 | `.tmp/hub-subject-members-units-final.log` |
| Members HTTP usage + regressão Root AdminHistory/captura | 9/48 | `.tmp/subject-usage-admin-regression-final.log` |
| Admin BFF/helpers/wrapper de página produtiva | 11/27 | `.tmp/subject-usage-admin-ui-final.log` |
| Parent BFF sessão/privacidade/cursor/alvo | 3/15 | `.tmp/parent-games-bff-final.log` |
| Kids paginação/revogação/lateACK/legado indisponível | 7/36 | `.tmp/parent-games-ui-final.log` |
| Biome, 37 arquivos próprios + 4 de apresentação + 3 finais | sem erro | `.tmp/hub-subject-report-biome-final.log`, `.tmp/subject-report-presentation-biome.log`, `.tmp/subject-report-last-biome.log` |

Página Admin é wrapper de processo isolado com **três casos internos**. Última ampliação depois da tabela acima acrescenta assert de heading adulto/perfil igual: RED produtivo `.tmp/subject-usage-overview-label-red.log` → GREEN `.tmp/subject-usage-overview-label-green.log` (3 casos internos/13 asserts; wrapper 1/1). Não somar wrapper e casos como testes diferentes.

WeekCard indisponível foi reproduzido antes da correção: `.tmp/parent-games-legacy-ui-red.log` 0/1 → `.tmp/parent-games-legacy-ui-green.log` 4/21. Teste de redirect307 usa dois destinos loopback reais e confirma zero encaminhamento ao segundo. Provas unitárias não são substitutas de Auth/DB.

O probe real demonstra B sem compra e A fisicamente removido, jogos por guarda atual, staff limitado a usage, certificados/ratings recusados para staff mesmo alegando superadmin, responsável estranho/guarda revogada 404 e staff rebaixado 403. O post foi criado pelo caminho Hub qualificado real; metadata de vitrine/playId é fixture explícita, **não prova o fluxo de publicação/R2**. Não faz pagamento, licença nova nem aceita worker.

Comandos: `bun test <arquivos da tabela>` nos respectivos pacotes. SQL Hub usa `HUB_GENERAL_TEST_DATABASE_URL` loopback15480 e harness GUID próprio; SQL Members usa o env/harness do arquivo. Probe usa `P102_TEST_DATABASE_URL` (conforme `p102DatabaseUrl`) e stack real. Cada execução SQL foi serial e coordenada; nenhuma está ativa neste handoff. Não houve build/typecheck/suíte global/browser.

## Gates e limites explícitos

1. **Parental legacy_private/custodyNULL qualificado pelo percurso existente.** A inspeção corrigiu a hipótese anterior de ausência de produtor: `DrizzleGuardianAuthorizationRepository.authorize` já contém a ponte OwnParent atual, conta própria do perfil, custódia nula e nenhuma guarda histórica. O serviço e a autoridade Hub não exigem custódia. O probe Auth/Members/Hub real preserva o caso B/A removido e acrescenta perfil privado V1: Study real grava o binding, OwnParent real lê o jogo, estranho e creator removido recebem404. Resultado2/26 verde, `.tmp/p102-hub-subject-report-legacy-private-real.log`, três GUIDs/processos removidos. Sem mudar política ou inferir guarda do creator. A quantidade real da coorte permanece desconhecida; os probes são sintéticos e não medem ambiente.
2. **Job semanal ainda aberto:** autoridade durável de entrega/guarda/destinatário é unidade Root. Tirar RPC cru e mostrar games indisponíveis não conclui o job nem autoriza reenviar fatos a creator antigo.
3. **Pensa U3 ainda aberto:** rows sem binding produzem `classification_pending`; ausência total comprovada permite zero. Fonte canônica de criação apenas preparada não ativa leitura nem soma V1 por existência.
4. **Institucional fora desta autoridade SZ:** não inferir acesso institucional atual nem agregar sua atividade. F2 mantém finalidade própria.
5. **Histórico não concede ferramenta:** UI não inventa matrícula/owned ou botão editor; compra está na seção existente. A/B/C não viram chave de autorização por coincidência de UUID.
6. **Outras frentes Root permanecem separadas:** publicação/reservas/R2, purga, bindings/retention, outbox moderação e aprovação do corte geral/P1-02 não são aceitos por esta entrega.

## Pós snapshot remoto6

Snapshot6 Root foi capturado antes dos últimos acabamentos. Novos deltas: `guardian-games-card.test.tsx`, `hub-subject-report-http.gateway.test.ts`; caso adicional de comentários em `hub/tests/db/subject-report.test.ts`; WeekCard/parent-surfaces + frase/assert do resumo semanal; assert/lookup de heading qualificado no Overview/fixture; comentários e plano/manifesto. Produção de autoridade permaneceu sem mudança após o probe real.

Correção focal posterior de tipos: o snapshot6 revelou TS2345 no array de patches de headers de `packages/members/tests/integration/member-tool-usage.test.ts`. O array agora declara `Record<string,string>[]`, compatível com os campos definidos reais da fixture, sem casts/supressões ou mudança produtiva. Teste focal 4/19 verde em `.tmp/subject-tool-usage-header-types-focal.log`. Sem SQL ou compilação local.

Segundo resíduo de tipos6: BFF Admin `app/api/members/[userId]/tool-usage/route.ts` agora anota o sujeito como `LearningSubject`, preservando o guard existente. `tests/usage-cards.test.tsx` usa fixtures validadas por `SubjectToolUsageSchema`, com subject/states e deliveries explícitos; o caso compatível antigo permanece apenas no cartão isolado que ainda o aceita. Focal 8/24 verde em `.tmp/subject-usage-admin-contract-types-focal.log`; Biome2 sem erros em `.tmp/subject-usage-admin-contract-types-biome.log`. Nenhuma mudança de comportamento, SQL ou tipos locais pesados.
