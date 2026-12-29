# Manifesto de entrega — conversas, Help, broadcast e purga V3

Checkout: `sistema-zero-fase1-20261129`. WIP para revisão da coordenação; nenhum commit, stage, push, deploy, gate ou worker ativado por este agente. Não usar `git add` global. Os arquivos compartilhados abaixo precisam de revisão por região, preservando os outros donos. Nenhuma lista implica aceite completo de P1-02/046002.

## V3: arquivos próprios

- `packages/core/src/account-removal/peer-destination.ts`
- `packages/core/tests/adult-removal-destination.test.ts`
- `packages/members/src/domain/account-removal/conversation-erasure.ts`
- `packages/members/src/domain/ports/adult-removal-peer.port.ts`
- `packages/members/src/application/account-removal/adult-removal-peer.service.ts`
- `packages/members/src/infrastructure/persistence/drizzle/adult-removal-peer.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-adult-erasure.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-adult-erasure-record.ts`
- `packages/members/src/infrastructure/persistence/drizzle/adult-contact-erasure.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-plan.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-import-record.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-import.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-backup-record.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-backup.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-classification.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-reconciliation.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-case.reader.ts`
- `packages/members/src/domain/conversations/conversation-history-case.ts`
- `packages/members/tests/support/conversation-erasure-fixture.ts`
- `packages/members/tests/db/conversation-adult-erasure.test.ts`
- `packages/members/tests/db/adult-removal-peer.test.ts`
- `docs/superpowers/plans/2026-12-02-corte-conversas-canonicas-e-purga-v3.md`
- `docs/superpowers/plans/2026-12-02-resolucao-legado-conversas.md`

## Help nativo: persistência, leitura e ciclo

- `packages/members/src/support-routing.composition.ts`
- `packages/members/src/infrastructure/support-routing/help-conversation-writer.ts`
- `packages/members/src/infrastructure/persistence/drizzle/help-request-context.ts`
- `packages/members/src/infrastructure/persistence/drizzle/support-routing.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/guardian-conversation.reader.ts`
- `packages/members/src/application/support-routing/guardian-help.service.ts`
- `packages/members/src/application/support-routing/help-routing-staff.service.ts`
- `packages/members/src/domain/ports/guardian-conversation-reader.port.ts`
- `packages/members/tests/db/support-routing.test.ts`
- `packages/members/tests/proposta/p1-14.test.ts`
- `packages/community-kids/src/app/pais/ajuda/children-help.tsx`
- `packages/community-kids/tests/support-routing.test.tsx`

## Broadcast: runtime e consumidor legado privado

- `packages/members/src/application/teacher-threads/system-team-broadcast.service.ts`
- `packages/members/src/domain/conversations/system-team-broadcast.ts`
- `packages/members/src/domain/conversations/system-team-broadcast-query.ts`
- `packages/members/src/domain/conversations/broadcast-eligibility.ts`
- `packages/members/src/domain/conversations/broadcast-legacy-profiles.ts`
- `packages/members/src/domain/ports/system-team-broadcast-repository.port.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast-delivery.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast-record.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast.reader.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast-counts.ts`
- `packages/members/src/infrastructure/persistence/drizzle/broadcast-eligibility.reader.ts`
- `packages/core/src/conversations/broadcasts.ts`
- `packages/admin/src/server/conversation-broadcasts.ts`
- `packages/admin/src/app/admin/professor/recados/broadcast-panel.tsx`
- `packages/admin/src/app/api/members/teacher-broadcasts/[[...path]]/route.ts`
- `packages/admin/tests/teacher-broadcast-panel.test.tsx`
- `packages/members/tests/unit/system-team-broadcast.service.test.ts`
- `packages/members/tests/unit/broadcast-legacy-profiles.test.ts`
- `packages/members/tests/db/system-team-broadcast.test.ts`

## Ativação e runtime canônico: núcleo próprio para integrar junto

- `packages/members/src/conversation-history.composition.ts`
- `packages/members/src/application/teacher-threads/conversation-history-admin.service.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-source-activation.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-source-control.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-source-control.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/conversation-history-context.ts`
- `packages/members/src/domain/conversations/conversation-source-control.ts`
- `packages/members/src/interfaces/http/routes/conversation-history-admin.routes.ts`
- `packages/members/src/interfaces/http/routes/canonical-conversation.routes.ts`
- `packages/members/src/application/teacher-threads/learner-conversations.service.ts`
- `packages/members/src/application/teacher-threads/system-team-conversations.service.ts`
- `packages/members/src/infrastructure/persistence/drizzle/staff-conversation.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/staff-conversation-context.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-conversation-target.reader.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-conversation-inbox.reader.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-conversation-read.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/system-team-conversation-context.ts`
- `packages/members/tests/canonical-conversation-routes.test.ts`
- `packages/members/tests/conversation-history-admin-routes.test.ts`
- `packages/members/tests/fakes/native-conversations-in-memory.ts`
- `packages/members/tests/support/conversation-cutover-fixture.ts`
- `packages/members/tests/db/conversation-source-activation.test.ts`
- `packages/members/tests/db/canonical-conversation-runtime.test.ts`
- `packages/members/tests/db/conversation-submission-target.test.ts`

## Regiões compartilhadas — não selecionar como arquivo integral sem coordenação

| Arquivo | Região deste recorte | Preservar outros donos |
|---|---|---|
| `packages/members/src/infrastructure/persistence/drizzle/schema.ts` | `conversationAdultPurgeIntents`, `conversationAdultPurgeRoots`, `adultNamespacePurgeArtifacts`; união/CHECK `systemTeamBroadcastRecipients.cancellationReason` | P1-10, ratings/certificados, fontes, todo o restante do schema |
| `packages/members/src/infrastructure/persistence/drizzle/migrations/` | 0211 motivos; 0212 intento/raiz; 0213 custom guard; 0214 UNIQUE5; 0215 artefato/FK5; snapshots/journal correspondentes gerados oficialmente | 0208 Help, 0209 rating, 0210 certificado e histórico anterior intactos |
| `packages/members/src/domain/ports/support-routing.port.ts` | portas nativas create/start/cancel/keep e leituras com contexto, writer `deliver(requestId)`, `listStalled` readonly/defer | Source affiliations e contratos de aceite/captura atuais do Root; política P1-14 |
| `packages/members/src/domain/support-routing/support-route.ts` | `nextDeliveryAttempt`, tipos de recuperação nativa | `HelpAcceptedLearningSourceSchema`/lifecycle Root; cursor/UTF16 P1-14 |
| `packages/members/src/application/support-routing/help-request.service.ts` | integra o protocolo nativo, mas captura/origem/affiliations e alterações finais são do Root | NÃO sobrescrever byte a byte nem atribuir autoria integral a este agente |
| `packages/members/src/conversations.composition.ts` | runtime nativo e broadcast; nova `eventLifecycle` no eligibility reader | facadas privadas/progress/evidence/viewer do comércio; preservar composição conjunta |
| `packages/members/src/infrastructure/persistence/drizzle/learning-conversation.repository.ts` | gates/leituras/unread/markRead nativos | primitiva `postLearningConversationInTransaction`/nonce e wrapper privado extraídos com identidade/E5 |
| `packages/members/src/application/learning/learning-execution.service.ts` | `helpOrigin` factual; guard mínimo em `help` recusando learner_profile antes de efeitos | demais métodos E1–E8, recorded source e recompensas de identidade/comércio; NÃO formatar inteiro |
| `packages/members/src/infrastructure/persistence/drizzle/gamification.repository.ts` e port/fake | `awardForSubject`, invariantes de coordenadas e reuso SQL | `awardForSubjectInTransaction` e atomicidade certificado/rating do comércio; demais mudanças E1–E8 |
| `packages/members/tests/helpers.ts` | fake `nativeConversations`, callback anchored devolve `{accountId:row.accountId??null,lessonId,courseId}`, integração nativa da nota | regiões E1–E8, lifecycle e fakes de identidade; não aplicar arquivo de backup antigo |
| `packages/members/tests/integration/learning.test.ts` | três casos Help: replay409+contexto nativo; criança factual403+zero efeitos; voz nativa | assert draftstate404 do Root e os demais testes preservados |
| `packages/admin/tests/kids-review-regressions.test.tsx` | três fixtures broadcast com contrato/cursor atuais; helpers tipados desses casos | dois casos evidence por conversationId modificados pelo Root |
| Members composição/servidor/rotas + Gateway + member-shell routes/clients | montagem/remover DI/rotas TeacherThreads antigas e expor conversas/Help/broadcast/viewer canônicos | Auth, finanças, aprendizagem E1–E8 e P1-14 externo; integrar em conjunto pelos donos |
| Admin recados/viewer/BFF e Kids/Community recados | ramo conversationId + cabeçalho/sujeito factual, paginação e nonce/voz | HelpCenter/P1-14 externo e retirada das rotas de evidência antiga pelo Root |

## Provas atuais (logs locais; não versionar como dado de produto)

Os caminhos `Members/.tmp` abaixo significam `packages/members/.tmp/p102-conversations/`.

| Recorte | Resultado atual | Prova |
|---|---|---|
| V3 purga/OLD/mixed capture/writers/purpose/contatos | **6/83 GREEN** | `Members/.tmp/purge-v3-final.log` |
| Namespace e recibo V2 histórico | **14/85 GREEN** | `Members/.tmp/purge-v3-namespace-final.log` |
| Migrations 0–215 e FK5 real | **1/11 GREEN** | `Members/.tmp/purge-v3-migration-contact-green.log`; também todas as SQL finais abrem banco novo |
| Core destino V2/V3 | **4/11 GREEN** | `bun test tests/adult-removal-destination.test.ts` em core |
| Help qualificado, original windows e rollback | **27/161 GREEN** | `Members/.tmp/help-qualified-origins-green.log` |
| P1-14 probe composição nativa | **1/4 GREEN** | `Members/.tmp/p1-14-native-probe.log` (produtores Auth são dublês de protocolo rotulados) |
| Help Auth real, guarda/Study/cutover | **1/17 GREEN** | `.tmp/p102-help-native-fourth.log` do Root; prova separada real de três DBs |
| Broadcast privado legado | **RED0/1 → focal6/28 → final34/142 GREEN** | `Members/.tmp/broadcast-legacy-red.log`, `broadcast-legacy-green.log`, `broadcast-legacy-regression-final.log` |
| Broadcast orquestração/51 privados em lotes/geração | **11/51 GREEN** | `bun test tests/unit/broadcast-legacy-profiles.test.ts tests/unit/system-team-broadcast.service.test.ts` |
| Guard ajuda infantil nativa | **RED200 → GREEN403+zero efeitos; arquivo15/94** | `.tmp/native-help-guard-red.log`, `.tmp/native-help-guard-green.log` na raiz |
| Admin regressões editor/broadcast/evidências | **8/27 GREEN** | `bun test tests/kids-review-regressions.test.tsx` |
| Members HTTP/admin/broadcast/Pinta | **19/98 GREEN** | três arquivos `conversation-history-admin-routes`, `system-team-broadcast.service`, `integration/pinta-recovery-help` |
| Pinta BFF/nonce | **7/35 GREEN** | member-shell `tests/pinta-recovery-help.test.ts`; helper parse corrigido em conjunto com identidade |
| Kids parent-courses e support-routing | **31/105 GREEN** | dois arquivos focais; warnings de act herdados, sem falhas |

A bateria SQL de broadcast executa ledger, licença, locks e rollback reais; o Auth novo é um dublê de protocolo rotulado através do adaptador HTTP real. Provas do produtor Auth `registrationKind` são separadas, entregues por identidade. Não chamar esses testes de integração Auth real. O consumidor novo não altera `ConversationDeliveryLifecycle v1`, não cria Study/family, não persiste prova transitória e só aceita `legacy_private` correlacionado para custódia nula. `unproven` não envia; recibo já entregue continua histórico.

## Dependências e limites para o gate

1. Revisão final Root de V3, recibos/policy e checksum do produtor, seguida de CI novo. Tipos diagnósticos foram corrigidos nos arquivos próprios; não houve tsc/build global local. Branches diagnósticas de tipos não são staging nem deploy.
2. `legacy_broadcast_author_unknown` positivo continua `requires_resolution`. Não há classificador/endpoint de autor V1 nesta entrega; há procedimento/contrato operacional explícito no runbook. Inventário real vazio não exige inventar intervenção humana. Dado positivo não pode ser zerado ou declarado resolvido sem fonte/efeito revisados.
3. Outras categorias ambíguas de ferramentas/armazenamento da remoção adulta mantêm suas regras e bloqueios; este leaf não fecha a remoção inteira.
4. Ativar `legacy → frozen → canonical` requer operação administrativa e manifesto completos sob Auth atual. Nenhum cutover foi executado em dados operacionais por este agente. API/runbook servem à migração; não foi inventada GUI one-off.
5. Source/licença/contexto nativos precisam entrar juntos aos BFFs/UI. Não liberar uma rota antiga como fallback enquanto um consumidor ainda usa contrato V1 sem namespace.
6. Root assume publicação integrada, gate staging e decisão de aceite. Nenhum green isolado aqui aceita P1-02, P1-14, 046002 ou a oferta inteira.

## Revisão independente Root Hub (somente leitura)

Sem novo achado concreto no recorte de terminal + bindings0031 + origem A/autorizador B dos cinco writers nativos e leitura por sourceKey. Conferidos namespace/geração/curso/target, criação atômica, recusa de V1 sem prova, chave estável entre B1/B2, origem A persistida e prova B transitória. Não cobre cleanup/R2 externo/jobs/outras rotas, que continuam com Root. Nenhum arquivo Hub foi editado por este agente neste checkpoint.
