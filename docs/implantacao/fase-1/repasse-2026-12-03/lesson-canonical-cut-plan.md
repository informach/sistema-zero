# Armazenamento contextual canônico dos rascunhos de aula — plano para revisão

Data: 03/12/2026. Estado: A congelado/revisado; B preparado e migration0229 aprovada/gerada pela coordenação, com prova de FKs/recusas. Sem montagem ou ativação.

**Objetivo:** incluir `lesson-studio`, `lesson-pinta` e `lesson-molda` no mesmo corte completo da fonte de criações protegido pela migration 0219, conservando recuperação das obras próprias, autorização curricular, arquivos, conflitos e fatos de aprendizagem.

**Arquitetura:** identidade/geração Auth, autorização curricular e aceite de arquivo são três provas distintas. Reutilizar `CreationSqlStore`, seleção explícita de tabelas, validadores dos editores e admissão de bytes existentes. Não usar `FreeToolAccessService` para conceder armazenamento de aula; não remapear ferramenta de aula para ferramenta livre.

**Stack:** TypeScript/Bun, Core/Zod, Members/Elysia/Drizzle/Postgres, member-shell/Next, R2 privado. As etapas de implementação e seus nomes novos abaixo são propostas, não contratos já existentes.

**Referências:** `docs/superpowers/plans/2026-12-02-criacoes-livres-por-sujeito.md`; `packages/members/src/domain/creations/learning-creation-context.ts`; `packages/members/src/application/learning/learning-lesson-authorization.ts`; `packages/members/src/infrastructure/persistence/drizzle/migrations/0219_creation_source_guards.sql`.

## 1. Fatos encontrados e fronteira

- `CREATION_TOOLS` já contém as seis ferramentas; `LESSON_CREATION_BLOCK_KIND` mantém o mapeamento literal. Item da aula é o UUID do bloco, não um ID livre nem o ID do documento interno do editor.
- `learning-execution.composition.ts` e `learning-gallery.composition.ts` injetam `DrizzleLearningLessonDraftReader`. Este recebe `LearningStorageContext`; chama `readCreationDraftStateRows` sem seleção. `learning-section-facts.reader.ts` faz a mesma leitura; o default da primitiva é `LEGACY_CREATION_STORE`.
- `DrizzleLearningCreationReader`, composto em `learning-gallery.composition.ts`, também usa `readCreationRecord`/`readCommittedPintaItem` sem seleção canônica. O corte precisa alcançar os itens livres selecionados para entrega e os rascunhos de aula; não basta trocar o autosave.
- `composition-root.ts` monta `DrizzleCreationsRepository` kids/adult, `ReserveCreationUploadService` com `LessonDraftAccessService`, `CommitCreationUploadService`, `PintaLessonDraftService`, Studio seal e o `SectionProgressionService` legado. `interfaces/http/server.ts` monta as rotas antigas.
- `member-shell/src/index.ts` monta `createCreationsRoutes`, `createPintaLessonDraftCommit`, `createPintaCausalRoutes` e `createStudioSealedWrites` antigos. `lib/lesson-draft-transport.ts` usa `createCreationsCloud` por ferramenta; os três blocos usam esse coordenador real.
- `DrizzleCanonicalLearningCreationsRepository`/seu port aceitam só `studio|pinta|molda`. A reserva canônica em `creations.repository.ts` recusa outra ferramenta ao inventariar objetos. `canonicalCreationObjectKey` e o contrato/fila de retirement também só admitem as três livres.
- Antes disso, a mesma reserva canônica chama `assertFreeToolReservationOn` com `FreeToolSchema.parse(input.tool)`. Portanto nem ampliar o enum do adapter basta: o store precisa receber autorização nominal discriminada de reserva curricular, em vez de encaminhar lesson-* ao validador de licença FREE ou simplesmente suprimir esse gate.
- O Studio da aula hoje usa manifesto + partes no fluxo numerado de criações. `studio-sealed-writes.routes.ts` fixa `tool: 'studio'`; seus heads não têm dimensão de ferramenta. Não reutilizar o head livre para `lesson-studio` nem colidir IDs livres/blocos.
- O Pinta da aula formato 8 usa `pinta-lesson-sealed-v1` e `sealVerifiedPintaLessonFile`, um documento completo e imutável. Seu ticket V1 contém coordenadas antigas e não contém geração Auth, nonce ou prazo de intenção; seus hashes/chaves V1 permanecem históricos.
- `numberedCreationIntents` atual é estritamente `pinta|molda`; não representa aula nem Studio multipart por simples chamada do adapter.
- 0219 cerca INSERT/UPDATE/DELETE/TRUNCATE dos seis stores legados completos, inclusive todas as ferramentas em `creations`. Não existe corte FREE isolado. `CreationSourceRepository` hoje implementa leitura e freeze, não importação/ativação.
- `LessonDraftRepository`/`lesson-draft.repository.ts` são autoria editorial da aula, não o rascunho pessoal do aluno. Não converter essa API para o storage de criações.
- Não encontrei módulos/símbolos `JourneyProject`/`project-mutations` neste checkout; os chamadores efetivos são os serviços de learner project-check/submission, section facts e o transporte acima.

## 2. Contratos de autoridade propostos

### 2.1 Fonte de identidade e geração

Novo `application/creations/lesson-creation-access.service.ts`, com contexto nominal em `domain/creations/lesson-creation-context.ts`.

Entrada privada: sessão original construída no BFF; seleção estrita de operação + ferramenta de aula + bloco; para reserva, `lessonId` esperado quando o caller já o conhece. O servidor resolve e compara a associação real bloco/aula/curso. Nenhum `userId/accountId/role/privileged`, generation, licença ou proof fornecido pelo navegador vira autoridade.

Para Study/Regular: reutilizar a fonte `CurrentLearningActorContext` atual (Study/OwnRegular + lifecycle + origem V2), original JWT, latch monotônico, identidade P/A, geração UTC6, B autorizador e C financeiro factual. Correlacionar exatamente com a sessão e o `LearningStorageContext` da autorização de aula: mesmo sujeito, criador, ator/SID, authorizationVersion/family quando aplicável. Não substituir uma janela por uma segunda captura mais longa; usar a interseção e ambas as funções assertCurrent.

**Compatibilidade OwnParent:** `LearningLessonAuthorization`/`LearningOwnIdentityService` já admitem sessão parental própria em curso para pais. `LearningDeliveryActor`/`CurrentLearningActorContext` só representam Regular/Study. Portanto o transporte contextual precisa de ramo privado explícito `own_parent`, validado pelo produtor OwnParent já existente + lifecycle adulto atual para geração UTC6, correlacionado à mesma sessão parental da autorização. Não enviar o Parent SID ao produtor OwnRegular; não fabricar Study. Proposta de extensão interna de `LearningCreationContext`: construtor nomeado de origem de aula qualificada, com qualificador privado que reutiliza os frames/schemas existentes; não aceitar objeto estrutural bruto como contexto. Esse ramo exige revisão específica antes do código compartilhado, sem novo produtor Auth ou alteração literal dos contratos V1.

### 2.2 Matriz por operação

| Operação | Autoridade |
|---|---|
| Reservar nova revisão | Identidade/geração atual + autorização real da aula + bloco de ferramenta exata + parte/aula destravadas + regras de formato/galeria. |
| Listar/baixar/remover obra própria | Identidade atual e origem/geração/binding persistidos; não exigir compra nem curso ainda publicado para recuperar histórico. Não inventar aula existente se o bloco foi removido. |
| Consultar intenção/ticket já aceito | Identidade atual, geração e alvo exatos; retorno privado do aceite imutável, sem conceder nova reserva. |
| Confirmar revisão aceita | Nova janela curta de identidade atual + geração/nonce/CAS/aceite/prova exatos; sem reutilizar lease Auth da reserva. Preservar a reautorização curricular específica do PintaLesson prepare/commit atual; não fazer replay de ACK pagar ou recriar licença. |
| Submission/check | Autorizações nativas existentes de aula/seção, binding/publicação e sujeito; ler somente estado confirmado do store canônico. Rascunho não é entrega nem conclusão. |

O branch de confirmação Pinta hoje reautoriza aula no prepare e commit, enquanto Studio/Molda genéricos só autorizam a reserva. A implementação deve registrar/testar essa matriz explicitamente, conservando os comportamentos aprovados; não uniformizar por conveniência via FREE ou reintroduzir o cache comercial de 60s. Safety/publicação incompatível deve usar a regra curricular real e erro correspondente, nunca licença FREE substituta.

Reutilizar `LearningLessonAuthorization.lesson` e a lógica de unlock da fachada `LearningExecutionService.authorize`. Extrair literalmente o gate comum para função/serviço estreito, se necessário, em vez de copiar as regras. Reutilizar seções nativas (`sections.assertSection`/fatos) para encontrar o bloco na parte real. Conservar: publicado/acessível, sem “Em breve”, ferramenta exata, fora da galeria de entrega, curso para o namespace correto, modalidade/vaga real, parents-course, precedência de aulas e parte aberta. Prévia staff continua conteúdo; não tratar prévia como matrícula nem como fato infantil. Não ampliar por papel; comparar com o comportamento efetivo já aprovado antes de compor escrita de prévia.

## 3. Duas janelas e aceite de arquivo

Novo contrato aditivo `Core/creations/lesson-creation-intent` (nome proposto). Não alterar hash, shape, prefixo ou significado dos protocolos históricos existentes.

- Frame privado de RPC: início medido antes da fonte/pool, teto 2s, JWT original e menor prazo Auth/comercial/curricular; asserts antes/depois de consulta, assinatura e SQL/COMMIT. Recaptura na mesma operação nunca renova o original.
- Aceite durável: sujeito qualificado + A + geração UTC6 + operationId + ferramenta `lesson-*` + bloco/aula/curso e revisões/publicação reais + revisão/base + metadados/parts/format/fingerprint/quotas + hash independente do pedido + ticketHash + acceptedAt/expiresAt; sem SID/JWT/frame usado como licença permanente.
- Seguir o padrão accepted de 600s já existente para trabalho de bytes, em contrato aditivo de aula. Ticket por si não autoriza uma nova escrita/edição. Byte verification pode ultrapassar 2s/JWT após captura válida, limitada pelo ticket e aborto original; assinatura/captura não pode. Confirmação é RPC nova.
- O BFF calcula requestHash a partir do comando validado e limites compartilhados, antes de comparar a resposta; não usa o hash retornado como expected.
- ACK e proofHash ficam na mesma TX da promoção do índice/quota/retirement. Replay confirma exatamente o aceite anterior, não outra revisão/publicação e não duplica efeito.

### Persistência proposta para revisão de DDL posterior

Índice e pisos continuam `learning_creations` e `learning_creation_inventory_floors`, cujas chaves já incluem subjectKind/id/tool/item e aceitam o enum completo. A âncora permanece `creation_subject_generations`, FK exata kind+id+A+auth_created_at UTC6 para o aceite; sem segunda tabela de identidade.

Proposta inicial de **duas tabelas aditivas** (sem ordinal reservado):

1. `lesson_creation_intents`: PK(kind,id,operationId), UNIQUE(kind,id,tool,blockId,revision), FK geração tuple4; pedido/ticket/ACK e seus hashes, proofHash, acceptedAt/expiresAt, snapshots de contexto/publicação. CHECKs fechados inclusive NULL ausente, `tool` das três aulas, SHA, janela, identidade adulta A=id. Contexto editorial é snapshot correlacionado, não FK CASCADE que apaga recibo quando bloco/curso some.
2. `learning_lesson_creation_objects`: uma fila/inventário para as três aulas, com ferramenta explícita, sujeito/A/geração, intenção/revisão, chave/hash exatos, due/lease/attempts. Unicidade da chave; correlação forte ao aceite; metadados sem documentos/SID. Não inserir objeto lesson na fila Molda/Pinta livre nem no head Studio livre.

Reutilizar as primitivas de aceite/ACK e claim/fail/complete e retirement por chave exata após extração literal; conservar a cerca monotônica `attempts>0` contra promoção depois de DELETE incerto. Root é dono da revisão/integração dos workers, purga, R2 e recibos. Esta proposta precisa incluir os novos artefatos no inventário/policy de remoção antes do corte; não implementar worker paralelo nem apagar criança por creator A.

## 4. Unidade de implementação, arquivos e motores

### A. Contexto e autorização (primeiro gate independente)

Criar os dois arquivos de contexto/acesso acima e `domain/ports/learning-lesson-creations-repository.port.ts`. Comandos só contêm seleção/metadados; o port recebe contexto nominal, nunca coordenadas alternativas. Não ampliar `LearningCreationsRepository` de FREE para aceitar aula por enum genérico.

Revisar/extrair somente regiões necessárias de:

- `domain/creations/learning-creation-context.ts` (origem qualificada OwnParent, sem enfraquecer nominalidade);
- `application/learning/learning-lesson-authorization.ts` e `learning-execution.service.ts` (gate curricular literal compartilhado, sem G3);
- `application/creations/lesson-draft-access.service.ts` (mapa de compatibilidade, retirar do caminho produtivo nativo no corte, manter histórico/testes que ainda o exercitam);
- `interfaces/http/learner-subject.ts` e `learning-storage-request.ts` como fontes existentes, sem criar Study.

Provas: Study P/A com B distinto e A removido; UUID adulto=perfil; C distinto/null; origem/geração/SID divergem; Parent próprio em curso para pais; Regular, suporte e impersonation não ganham ramo indevido; expiry e retrocesso de relógio durante gate/espera SQL.

### B. Store e protocolos contextualizados (segundo gate)

Criar `drizzle/learning-lesson-creations.repository.ts` como adapter da **mesma** `CreationSqlStore`, selecionando store canônico pelo contexto nominal. Alterações cirúrgicas em `creations.repository.ts`, `creation-sql-store.ts` e primitivas de reserva/commit: suporte explícito ao aceite contextual e inventário de objetos lesson; não remover a recusa atual sem protocolo equivalente completo. A origem interna do store distingue `free_tool` de `lesson_draft` por objetos nominais produzidos pelos serviços correspondentes; cada ramo exige seu guard SQL/fatos reais. Não é um booleano de bypass e nenhum parâmetro público escolhe ou constrói a autorização.

Criar contrato/SQL helper do aceite e os schemas isolados propostos; apresentar diffs de tabelas/FKs e combinar ordinal antes de gerar. Não alterar 0219 ou disparar DDL nesta etapa de desenho.

Reaproveitamento por ferramenta:

| Ferramenta | Reutilizar literalmente | Adapter contextual necessário |
|---|---|---|
| lesson-studio | `buildStudioCloudSnapshot`, resolução manifesto/partes, gzip/hash/format validator e continuidade/baseline já existentes | Aceite de manifesto + partes e chave por namespace/tool/block/revisão; não converter para `studio` nem usar head sealed livre. |
| lesson-pinta 8 | `readVerifiedPintaLessonGzip` e `sealVerifiedPintaLessonFile` em `server/pinta-lesson-file.ts`, fingerprint e codec completo nativo | Chaves staged/final derivadas do aceite canônico; envelope/prova novos correlacionam sujeito/geração/contexto. V1 permanece interpretado somente na importação/compatibilidade anterior ao corte. |
| lesson-molda | `sceneToJson`/`readSceneDocument`, fingerprint Molda, validação gzip/bytes e shared resolveParts quando aplicável | Aceite contextual completo, prefixo lesson-molda e inventário/fila próprios; não fingir ticket `tool:molda`. |

Preservar formatos antigos legíveis e recusar futuro sem overwrite; não converter Pinta8 em formato FREE. `server/native-numbered-creation-files.ts` e `native-studio-*.ts` são referências de captura/cancelamento/duas janelas, mas seus contratos aceitam tools livres; extrair apenas primitivas comuns quando literal e útil. O motor da aula não precisa adquirir licença FREE ou programming Pro livre para continuar o projeto curricular.

### C. Leitores, submission/check e fatos (mesma unidade funcional)

Modificar:

- `drizzle/creation-draft-state-store.ts`: seleção explícita no consumidor novo; conservar primitiva SQL;
- `drizzle/learning-lesson-draft.reader.ts`: ler somente canônico após gate de fonte, com sujeito/binding/âncora correlacionados; não retornar [] por falta de importação;
- `drizzle/learning-section-facts.reader.ts`: mesma seleção canônica para os três workspaces antes do cálculo de seção;
- `drizzle/learning-creation.reader.ts`: seleção canônica de `get`/Pinta head para itens de galeria e assets; biblioteca de obras e rascunho contextual permanecem namespaces distintos;
- `application/learning/learner-project-check.service.ts` e `learner-submission.service.ts`: preservar os adapters de owner/current context, rejeição de Pinta inline quando já houve documento8, fingerprint, binding Studio e revisão/publicação. Só mudar a fonte de drafts correlacionados; não mexer em G3/rewards;
- `learning-execution.composition.ts` e `learning-gallery.composition.ts`: troca conjunta apenas no gate final;
- `composition-root.ts`: retirar `SectionProgressionService`/`getDraftStates` legado dos caminhos produtivos atingidos ou fazê-los delegar ao adapter qualificado real; não deixar leitura oculta pelo antigo repository.

Leituras internas já autorizadas em TX podem manter `LearningStorageContext`: usar seleção canônica explícita + identidade/binding/âncora persistidos, sem recapturar Study sob lock. Histórico staff/guardião conserva sua própria autoridade atual e geração factual persistida; não pede uma sessão falsa do aluno. Nas escritas/aceites, `LearningCreationContext` continua obrigatório.

`learning-lesson-assets.reader.ts` lê carryover/art-slots de submissions/bindings e não deve ser reescrito como leitura de autosave. `learning-gallery-copy.repository.ts` e `learning-submission-delivery.repository.ts` continuam copiando/aceitando entregas com seus próprios snapshots, publication guards e TXs. Verificar seus callers contra os novos readers; não migrar cópias imutáveis de entrega por coincidirem com o draft e não duplicar nota/evidência/recompensa.

### D. Transporte privado e BFF público com os callers existentes

Criar controller/DTO/client privados contextuais em arquivos separados; prefixo proposto `/members/internal/lesson-creations/{learner|adult|parent}/<op>` com operações literais. `parent` é modalidade de sessão, sujeito permanece adult_account; schema não aceita trocar kind. HMAC member-shell, token e consumer estritos, sem Bearer/x-auth alternativos, cache private/no-store inclusive erros; body cap medido e quotas por sujeito/namespace. Assinatura/captura só no servidor; bytes/provas medidos pelo BFF, nunca pelo navegador.

Novos arquivos propostos: `interfaces/http/dtos/native-lesson-creations.ts`, `routes/native-lesson-creations.routes.ts`, `member-shell/server/native-lesson-creations-client.ts` e helpers de arquivos contextuais, `member-shell/routes/native-lesson-creations.ts`. Gateway recebe factory literal por kind/op; produção só monta depois dos gates.

Compatibilidade pública:

- Adaptar a ramificação **lesson** de `member-shell/routes/creations.ts`; manter aliases públicos existentes em Kids/Community e o contrato observável necessário a `createCreationsCloud`, ou mudar o caller e o BFF na mesma unidade com teste do transporte real.
- `routes/pinta-lesson-draft.ts`: retirar o cálculo A a partir de `activeProfile.accountId` e a chamada antiga prepare/commit; usar ator de sessão original + aceite contextual. `server/pinta-lesson-seal.ts` passa a receber apenas chaves do aceite correlacionado via adapter, mantendo `pinta-lesson-file.ts` como motor. Não liberar chaves antigas via cleanup/after; retirement durável é dono.
- `lib/lesson-draft-transport.ts`/`creations-cloud.ts`: conservar `tool`, bloco, baseRevision, operação estável por tentativa/retry, fingerprint, tombstones e conflito entre aparelhos. Se o novo aceite exigir operationId, ele nasce uma vez no producer e sobrevive retry; não sorteá-lo a cada consulta/commit.
- Preservar `components/studio/lesson-studio-draft.ts`, `components/pinta/lesson-pinta-draft.ts`, `components/molda/lesson-molda-draft.ts`, seus canais/bancos capturados, seed, outra versão, formato e estados. Não usar audiência como namespace Auth nem mudar banco local durante callback tardio.
- Não modificar a rota Studio sealed livre para resolver aula; public reserve Studio da aula continua pelo transporte contextual de manifesto/partes.
- Cadastro/editor, APIs de conteúdo/modelos didáticos e `activity-materials` ficam fora deste corte. Arquivos de entrega Pinta/galeria permanecem nas suas fontes qualificadas.

## 5. Locks, fronteira SQL e concorrência

Fontes Auth/comerciais/curriculares resolvidas antes de abrir TX; nenhuma RPC dentro de lock. O contexto contém snapshot original e assertCurrent, não renovação.

Extrair primitiva transacional de reserva/commit se necessário, em vez de chamar repository que abre outra TX. A ordem já concreta de `withLearningStorageWrite` é `members-account:A` → `learner-profile:P` (child) → `creation-quota:P` (ou `creation-quota:A` adulto) → estado/lifecycle local; a âncora de geração vem depois desses locks. Proposta para a operação contextual: continuar com fonte/control compartilhado → curso SHARE → estrutura da aula → aula SHARE → intenção/item/objetos em ordem determinística. A subordem curso→estrutura→aula já é a de `withLearningLessonWrite`; não adquirir quota depois de guardar curso por uma TX externa. Na extração, conferir callers de autoria/remoção contra essa ordem e provar por barreiras as duas ordens de escrita/retirada e freeze/escrita antiga. O freeze continua try-lock/recomparação e nunca toma quota depois da fonte; não usar exclusive enfileirado contra writer que já guarda quota.

Na TX final, reler os fatos locais de publicação/binding e versão exigidos pela operação, conferir nonce/CAS/hash e geração; deadline/checkpoint antes/depois de cada await e do recibo final. Nenhuma janela nova pelo tempo de lock. Sanitizar exceções com `withPrivateLearningStorage`, sem SQL/body/params em resposta/log.

Índice confirmado, ACK, quota e inventário/retirement são atômicos. Bytes externos são imutáveis; ACK perdido não permite promover outra intenção. DELETE incerto retém inventário/attempts e impede posterior promoção. Tombstone mantém CAS e não ressuscita em PUT tardio.

## 6. Histórico e ativação conjunta — gate operacional obrigatório

1. Preparar todos os caminhos novos sem DI; elaborar manifesto de callsites antigo→novo, incluindo free, aula, galeria, facts, section evaluator, jobs/R2 e purga. Cobertura não é apenas contagem de rotas.
2. Captura/prévia pelos mecanismos `creation-history-plan.repository.ts`, `creation-history-preview.reader.ts`, fonte Auth factual e decisões administrativas atuais. Abrange as seis fontes e seis tools, pisos/tickets órfãos, pending, tombstones e referências imutáveis; não deriva sujeito de audience.
3. Pausar admissões/escritores antigos e drenar producers/PUT/DELETE/limpeza externos. Persistir manifesto e prova de drenagem; aguardar cron não é prova. Freeze global sob protocolo219, comparar novamente limite superior, chaves completas e hashes.
4. Classificação final e importação idempotente por chave/hash/decisão para o namespace e geração corretos. Conferir bytes reais e fechamento das partes/documentos completos; conservar original, mapeamento antigo→canônico e recibos/hashes de transformação separados. Não fingir que o hash antigo descreve conteúdo/referências alterados.
5. Bloco/curso removido não apaga obra nem altera a classificação. Expor pendência/recuperação de órfãos; sem []/0 falsos. Não inventar curso para satisfazer FK. Unknown/divergência/arquivo ausente impedem aprovação global até resolução revisável.
6. Operação de ativação ainda a implementar: purpose administrativo atual, CAS de versão de fonte, manifesto exato/sem resíduos, imports/bytes/gerações/recibos íntegros, `activatedAt` durável e hash. Comparar tudo sob as mesmas travas; replay não refaz importação nem libera antigo writer. Não usar booleano FREE ou GUC para ignorar219.
7. Somente então montagem conjunta de writers/readers/consumers e workers/retirement compatíveis; desligamento verificável dos caminhos antigos. Sem dual-write/fallback de leitura. Rollback operacional não reabre fonte antiga sobre novos efeitos; necessita procedimento revisado de recuperação.

## 7. Provas e sequência de execução proposta

Nenhum teste executado nesta tarefa de desenho. Rodar futuros SQLs só com janela Root, banco GUID próprio e journal estável; sem suíte global/build/tsc/browser local.

- [ ] Unitários novos `tests/unit/lesson-creation-access.test.ts` e Core do aceite: matriz Study/Regular/Parent, contexto cruzado, janela/latch, target/hash estritos, licença FREE nunca consultada. Teste OwnParent é obrigatório antes de compor esse ramo.
- [ ] SQL novo `tests/db/learning-lesson-creations.test.ts`: journal fresco; três ferramentas; A removido/B atual/C distinto; adulto UUID=perfil; geração errada; quota/CAS/retry/ACK; falha de prazo no INSERT final reverte tudo; objeto já claimed/fail não promove.
- [ ] SQL reader/submission/check: estagiar legado distinto do canônico e provar que cada consumidor usa o canônico; falta de importação gera indisponível/pendência, não zero. Pinta8 rejeita inline, multipart Studio preserva hashes e baseline, Molda preserva formato/triângulos, nenhum prêmio extra (G3 fora do hunk).
- [ ] BFF/arquivo: adaptar regressões `pinta-lesson-draft.test.ts`, `pinta-lesson-draft-document.test.ts`, `studio-cloud-transport.test.ts`, `lesson-draft-{coordinator,persistence,outdated}.test.ts` mais novo `native-lesson-creation-files.test.ts`; usar gzip/codecs reais, R2 double rotulado, requestHash independente, PUT parcial, immutable winner, operação estável, troca de perfil/aba, captura/sign expiry2s/JWT e bytes aceitos além2s, cancelamento original.
- [ ] Probe real novo `member-shell/tests/proposta/p1-02-native-lesson-files.test.ts`, explicitamente no workflow da unidade: Auth/Study e OwnParent reais → Gateway/TCP → Members/PG → BFF/codecs; R2/signing double nomeado. Provar licença de curso factual de C, não FREE; fingerprint lido pelo check e Pinta8 confirmado antes de submission. Reutilizar harness atual sem importar UI no backend Auth.
- [ ] Cutover SQL/operacional dedicado: writer antigo nas duas ordens versus freeze, órfão/µs/upperBound/hash, pending PUT e DELETE externos, importação completa, tentativa de ativação parcial negada, replay, readers fora de canonical indisponíveis, leitura histórica com curso removido.
- [ ] Checkpoint Root do contexto/Parent e da matriz de confirmação; checkpoint de schema/FKs/worker/policy antes de qualquer DDL; revisão final do manifesto e actual probes antes de qualquer montagem. Não stage/commit/push/env/deploy por esta unidade.

## 8. Primeira reserva de código após aprovação

Começar somente com novos arquivos isolados de contexto/acesso/port/contrato e testes puros; devolver suas interfaces para revisão. Não editar de imediato composition-root, learning-execution, geração/âncora, schema, G3, policy/purga, Root R2/cron/Auth ou o gateway compartilhado. Os adapters/store/transportes entram por unidades completas depois de fixadas essas fronteiras e reservadas as regiões correspondentes.

## 9. Implementação delimitada B aprovada pela coordenação

Esta unidade prepara o backend, sem montar qualquer caller produtivo. A fonte deve estar em `canonical` com seu ledger válido: os novos reads e writes recusam `legacy`/`frozen`, inclusive em vez de devolver lista vazia. A mudança de modo, a classificação, a importação e a drenagem são da unidade conjunta posterior; nenhum flag FREE substitui esse gate.

### Contratos e arquivos efetivos

- Core leaf `creations/lesson-creation-intent.ts`: Request/Ticket/Proof/Ack/View strict e chave `subject-lesson-creations/v1/{kind}/{generationUTC6}/creations/.../{lesson-tool}/{block}/...`. Os contratos e hashes V1/FREE permanecem intactos. Metadados de atualização usam o mesmo instante `Date` do índice; a geração Auth continua string UTC6 sem conversão para Date.
- `domain/creations/lesson-creation-protocol.ts`: origem nominal `LessonCreationStoreOrigin`, criação de ticket, hash independente, prova e ACK. Só recebe `AuthorizedLessonCreationContext` real; nunca booleano de dispensa curricular.
- `domain/ports/learning-lesson-creations-repository.port.ts`: list/get/usage/reserve/intent/confirm/remove com contexto nominal, sem owner alternativo. Confirm e remove devolvem efeito `lesson_creation_objects_v1` com identidade/geração/tool/bloco; o efeito informa fila durável, não autoriza DELETE.
- `application/creations/native-lesson-creations.service.ts`: resolve A por operação e reaproveita `prepareCreationUpload` para regras de formato, miniatura e quota. Resultado privado nominal; não é DTO público. Reserva e confirmação não compartilham lease. Captura/assinatura futura usa a autoridade original; bytes já aceitos usam o ticket600s, sem relógio autorizador renovado.
- `drizzle/learning-lesson-creations.repository.ts`: adapter do mesmo `CreationSqlStore`, sem chamada HTTP sob lock, FREE license, duplicação de engine ou fallback V1.
- `drizzle/lesson-creation-intent.schema.ts`: somente as duas tabelas isoladas descritas abaixo; não exportadas no schema principal e sem migrations.
- `drizzle/lesson-creation-intent.ts`: leitura/correlação de ledger, admissão e ACK na TX de índice/quota. Consulta de ACK precede expiração do aceite; replay não promove de novo.
- `drizzle/lesson-creation-objects.ts`: registro idempotente de objetos, comprovação de seu aceite original e aposentadoria na mesma TX; nenhum worker/DELETE externo. Promoção trava objetos em ordem de chave e recusa attempts não zero mesmo após liberar lease.
- `drizzle/lesson-creation-sql-context.ts`: gate da fonte, curso SHARE→estrutura→aula SHARE e revalidação de versão/namespace/publicação da fonte A. Somente reserva e confirmação Pinta requerem snapshot curricular atual, conforme matriz aprovada.

Compartilhados autorizados: `creation-sql-store.ts` (seleção/chaves lesson por origem nominal), `creations.repository.ts` (dispatch de admissão/prova/ACK/fila na engine existente), `learning-lesson-context.ts` (exports literais de lockLessonCourse/assertLessonSubject e callback beforeSql opcional em cada SELECT/lock de publicação), uma linha leaf no Core package.json. Sem alteração de contratos FREE, G3, binding, schema principal, journal, DI, R2, purga ou transportes.

### Delta das duas tabelas para revisão antes de ordinal

1. `lesson_creation_intents`: PK `(subject_kind,subject_id,operation_id)`; UNIQUE `(kind,id,tool,block_id,revision)`; UNIQUE da proveniência9 para FK de objetos; FK4 para `creation_subject_generations(kind,id,A,auth_created_at)`. UTC6 em `mode:string`. Request/ticket/ACK e hashes, proofHash e acceptedAt/expiresAt600s. CHECKs NULL-fechados ligam protocolo/tool/bloco/revisão/identidade/geração à linha. Curso/aula/bloco são snapshots, sem cascata editorial.
2. `learning_lesson_creation_objects`: id, objectKey UNIQUE, identidade/A/geração, op/tool/bloco/revisão/ticketHash, role staged/main/part, hash gzip/bytes, due/lease/attempts, conclusão/hash de recibo. FK9 para a intenção e FK4 para a âncora, ambas sem cascade. Prefixo verificado contra geração/namespace/tool/bloco/revisão; staged só Pinta, part só Studio. Sem request/ticket/documento/SID/token na fila. Partes reutilizadas conservam a referência ao aceite que criou a cópia e não são reparentadas.

A coordenação revisou as duas tabelas e reservou0229. `0229_slimy_mikhail_rasputin` foi gerada oficialmente, sem DML:2tabelas/3FKs/3índices, zero drift existente no snapshot228→229. GUID fresco0–229 aplicado pelo harness oficial:3/19 verdes para FKs/µs/JSON ausente e recusa da engine em legacy/frozen com zero efeito. Nenhuma ativação foi fabricada. Os positivos de reserva/ACK/CAS/get/export/check/retirada aguardam o ativador/importador íntegro descrito em `.tmp/creation-canonical-source-activation-plan.md`; não foram provados por esses três casos. Próximo ordinal exige nova reserva.

### Formatos e gates remanescentes

Pinta: envelope `pinta-lesson`1, galeria nativa8, staged/final separados; reutilizar `readVerifiedPintaLessonGzip`/`sealVerifiedPintaLessonFile` em D, sem converter em FREE. Studio: manifesto multipart/requisitos Core existentes, partes por hash+revisão, sem head sealed livre. Molda: documento/gzip único e fingerprint existentes. Os hashes de bytes são privados, medidos pelo BFF futuro; o browser não emite prova de admissão.

Continuam abertos C (draft readers/facts/submission/check canônicos), D (controller/BFF/callers/codecs reais), histórico completo/órfãos/bytes, ativação219, inventário/purga e ligação da fila ao worker/recibo existente. Nenhum teste dessa unidade afirma R2/Auth/PG ou corte produtivo concluído.
