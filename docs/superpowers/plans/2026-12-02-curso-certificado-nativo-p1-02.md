# Curso, progresso, materiais e certificado por sujeito — E6/E7

> Execução na sessão atual, com revisão da coordenação por unidade; sem agentes adicionais, commit ou publicação. Usar executing-plans como sequência de implementação e verificação.

**Objetivo:** retirar os consumidores E6/E7 do progresso por UUID indiferenciado e da licença presumida do pagador, preservando cursos de responsáveis, matrícula real e prévia de conteúdo da equipe. Cursos gravados continuam na guarda V1 factual durante a sombra da P1-03; o corte positivo depende do aceite conjunto e da qualificação da coorte.

**Arquitetura:** autorização de curso independente da aula; uma fachada `LearningCourseExecution` e composição própria, sem alterar `LearningLessonAuthorization.lesson`. Leitores nativos recebem identidade/autoridade explícita e conservam sua janela original até o retorno e a transação. Projeção de conteúdo para equipe ou responsável não lê fatos privados por UUID adulto.

**Tecnologias:** TypeScript, Bun 1.3.11, Elysia, Drizzle/PostgreSQL; testes dirigidos e bancos GUID descartáveis.

**Especificação:** `docs/implantacao/fase-1/repasse-p1-02-a1-a2-etapa-2.md`, `persistencia-sujeito.md`, `direitos-acesso.md` e direção da coordenação de 02/12/2026.

## Restrições

- Não editar P1-05 congelada, método `lesson`, Auth/preview/peer da coordenação ou regiões E4/E5/E8.
- Adulto usa matrícula factual. Perfil em curso gravado usa origem V1 factual de `family.legacyOwnerUserId`, atestada pelo Auth; Course/Journey positivos são apenas comparados em sombra. Ao vivo mantém licença positiva e vaga real. Equipe usa prévia atual do conteúdo, sem matrícula virtual.
- Área dos responsáveis não pode depender da fonte own-regular, que recusa sessão parental. Curso parental independente exige fonte atual de sessão parental; alvo infantil específico exige guarda `read_progress`.
- Janela de autoridade de até dois segundos não é período comercial: a projeção de acesso usa os períodos factuais da fonte/alocação/matrícula, sem preencher lacunas.
- Migrations próprias aprovadas e geradas oficialmente: `0209_wealthy_gideon` (opinião por sujeito) e `0210_loud_rhodey` (certificado por sujeito). Sem DML de classificação. Não reservar outra migration sem a coordenação; não reatribuir avaliação antiga por igualdade UUID ou audiência atual.
- Um processo de teste dirigido por vez, coordenado entre frentes; nenhum typecheck/build global local.

## Unidade 1 — leitura privada da aula pela conversa factual

Arquivos: `learning-section-facts.reader.ts`, novo `staff-learner-lesson-progress-reader.port.ts`, novo `staff-learner-lesson-progress.reader.ts`; teste SQL próprio. Serviço/HTTP da conversa pertencem à frente de conversas.

- [x] Escrever caso SQL que lê o progresso do perfil vinculado ao cabeçalho real e recusa conversa de outro sujeito, contexto sem aula e prova vencida.
- [x] Extrair `readQualifiedLearningSectionFacts(tx, identity, lesson)` preservando qualificação do binding, proveniência, publicação, revisões e cálculo atual. `read(context, lesson)` continua com a mesma assinatura.
- [x] Implementar `read(authority, target, conversationId)` sob `withStaffConversationContext`, reler cabeçalho no mesmo snapshot, obter `lessonId` desse cabeçalho, carregar aula real e conferir `courseId`. Sem StudySID, licença presumida ou preview.
- [x] Rodar RED/GREEN SQL dirigido; revisão da frente de conversas integra o port sem enviar alvo público.

## Unidade 2 — curso e período factual

Arquivos novos: `learning-course-authorization.ts`, `learner-course.service.ts`, `learning-course-execution.composition.ts`; portas de período/acesso nativo e testes. Adições pequenas em `members.routes.ts`/`composition-root.ts` e projeções `mappers/views.ts`.

- [x] Provar criador A, Study B e titular V1 C distintos; adulto/perfil com UUID igual continuam separados. Curso gravado conserva matrícula V1 factual em sombra; positivo preparado não fabrica matrícula. Prévia não lê progresso/opinião.
- [x] Autorizar curso por ID/slug real, sem escolher aula aleatória. Aplicar trava Jornada e assentos ao vivo factuais. Manter prazo original até projeção final.
- [x] Ler módulos e progresso no mesmo snapshot nativo. Projetar `AccessView` a partir da fonte real e período comercial; nenhum Entitlement virtual ou prazo de autoridade apresentado como licença.
- [x] Usar fonte parental atual para conteúdo do responsável, inclusive onboarding sem perfil. Guarda explícita para fatos de criança alvo.
- [x] Substituir os handlers de curso/progresso nas rotas e transportar SID original. HTTP e composição reais verdes. Restam construtores/DTOs V1 de fixture/DI sem handlers; a limpeza não altera autoridade e fica explicitada na revisão conjunta.

## Unidade 3 — avaliações com namespace

Desenho aprovado: porta própria e tabela nova com chave `(subject_kind, subject_id, course_id)`, sem retag da tabela antiga. Opinião antiga só entra por classificação factual e conserva referência/proveniência; opinião nativa posterior não é sobrescrita nem contada duas vezes. Legado ambíguo fica em quarentena. Migration0209 gerada oficialmente. Opinião e marco `course_rated` compartilham a mesma transação; curso para pais não recebe marco de jogo.

- [x] Apresentar desenho de persistência/replay/purga à coordenação.
- [x] Provar isolamento de adulto/perfil com UUID igual e uma única opinião por sujeito/curso; provar legado não classificado não vaza.
- [x] Implementar porta/repositório e substituir GET/PUT rating sob autorização nativa atual, com publicação e prazo checados na TX.

## Unidade 4 — certificado e materiais

Arquivos: novo `learner-certificate.service.ts`, portas/repos de certificado/progresso/evidência, wrappers de certificado/attachment/material/ebook, respectivos transportes BFF e testes.

- [x] Certificado: identidade factual, revisão/publicação e pré-requisitos qualificados; replay preserva certificado anterior. Emissão/evidência/conclusão ficam na mesma TX quando o critério exige isso. Nunca concluir por leitura ou prévia.
- [x] Downloads: resolver recurso da aula efetiva, aplicar trava/seção nativa; URL privada só no BFF; registro de material recebe contexto/SID original, não IDs livres de ator.
- [x] Provar revogação/expiração entre autorização e persistência com rollback, adulto/perfil igual e revisão trocada sem efeito parcial.
- [ ] Executar testes SQL/HTTP/BFF dirigidos, Biome nos arquivos próprios e `git diff --check`; registrar limitações de aceite remoto sem alegar fechamento da fase.

## Evidências e coorte retida de premiação

O índice histórico de `xp_events` continua sendo `(user_id, source_type, source_id)`; não foi alterado nem recebeu IDs derivados para contornar uma colisão. `audience` é um campo persistido, obrigatório. A primitiva transacional nativa compara esse fato sob o lock da gamificação. Se a mesma chave existe em outra audiência, retorna `LEARNING_SUBJECT_CLASSIFICATION_REQUIRED`, motivo interno `reward_namespace_conflict`, e reverte a unidade completa. `NULL` ou outro valor divergente também não equivale à audiência esperada. Nenhum evento antigo é reatribuído ao sujeito atual nem ao catálogo retagado. Repetição da mesma chave na mesma audiência conserva a idempotência histórica; isso não é um classificador de todos os registros V1.

Essa coorte está explicitamente retida para qualificação P1-20, antes de um corte que a inclua. O GET de opinião devolve `classificationReasons` (`legacy_rating_unclassified` e/ou `reward_namespace_conflict`) e o detalhe do curso sinaliza `classification_pending`; o texto de uma opinião de outro namespace não é atribuído ao aluno. Certificados/conclusões que colidirem em um marco também ficam sem efeito parcial. Não há aprovação incompleta escondida nem migração universal de XP nesta unidade.

Inventário operacional somente leitura, com contagens e sem nomes, textos privados ou mutações. A linha é uma candidata a colisão de um perfil materializado; não atribui ao perfil os eventos adultos encontrados:

```sql
SELECT e.audience AS audiencia_historica, e.source_type, count(*) AS candidatos
FROM members.canonical_learner_profiles p
JOIN members.xp_events e ON e.user_id = p.profile_id
WHERE p.deleted_at IS NULL AND e.audience IS DISTINCT FROM 'kids'
GROUP BY e.audience, e.source_type;
```

- Conversa privada: SQL `11/53`, incluindo cabeçalho/binding, CAS, Pinta e galeria; signer Pinta `6/31`.
- Certificado permanente: SQL `4/19`, incluindo curso removido, namespaces, revogação e cursor UTC com microssegundos.
- Prêmio atômico do certificado: RED real `0/1` (ledger vazio após emissão) → GREEN SQL `5/30` (ledger/perfil reais, falha do prêmio e expiração com rollback).
- Colisão de premiação: RED real `0/1` (deduplicação silenciosa entre audiências) → GREEN SQL junto à opinião `6/30`; falha do marco reverte a opinião e retry produz somente um evento.
- Origem V1 + gateway + autorização de curso: unidade `16/59`.
- Auth HTTP + Members/Hub reais, bancos GUID: execução final `1/22` (11,60 s), incluindo opinião via HTTP e marco real. O teste separa criador A, Study B e titular V1 C, remove A/C fisicamente, preserva matrícula real e conquista permanente; não usa dublê de autoridade.

Evidências finais desta unidade (logs locais na pasta `.tmp` do checkout original):

- SQL certificado/permanência/opinião/premiação nativos: `15/79`, quatro arquivos, migrations reais em bancos GUID e limpeza; `e6-e7-native-sql-final.log`.
- HTTP de regressão + confirmação de material: `77/310`, oito arquivos; `e6-e7-http-final.log`. O dublê `course-execution-http.ts` só adapta o contrato dos cenários V1 existentes; não é prova de autoridade nem de atomicidade, que usam os testes reais acima.
- BFF certificado/arquivo/curso parental/Pinta: `38/140`, seis arquivos; `e6-e7-bff-final.log`. PDF lento exige nova autorização explícita pelo mesmo registro/ator/SID; o recibo antigo nunca é estendido. Arquivos também conservam SID/namespace/JWT e reconsultam o mesmo alvo quando a preparação esgota o prazo. Confirmação HMAC limita o efeito à janela recebida e à autorização atual.
- Unidade de curso/origem/certificado: `20/71`. Biome dos 63 arquivos próprios passou; `git diff --check` passou. Não executados typecheck/build/browser/global local.
- Os dois workflows canônicos chamam o probe Auth novo com os mesmos `P102_TEST_REQUIRED=1`/banco descartável; SQL novo Members já integra `tests/db` com `ACCESS_RIGHTS_TEST_REQUIRED=1`.

Pendências de integração/aceite, sem esconder bloqueios:

1. UI E6/E7 (frente identidade): união estudo/prévia, avaliação com classificação pendente, certificados próprios e download por ID. O BFF público remove recibo/ator da lista; `readReceipt` é somente transporte privado.
2. Publicação conjunta do produtor Gateway `SESSION_EXPIRATION_HEADER` da coordenação, fontes Auth atuais e consumidores; nenhum fallback para SID/JWT ausentes. Gates remotos completos ainda obrigatórios.
3. P1-20: opiniões/certificados V1 sem namespace e colisões de audiência do ledger precisam coorte factual. Não há DML automático, retag por UUID ou corte positivo de cursos gravados nesta unidade.
4. Leitor administrativo `application/list-member-ratings/list-member-ratings.service.ts` continua dependente de `CourseRatingRepository` V1; a ficha administrativa precisa consumir a projeção por sujeito atual antes de alegar todos os leitores migrados. Os handlers de aluno já escrevem a tabela nativa.
5. Construtores/DI antigos de curso/certificado/download permanecem sem handlers públicos para sustentar o adaptador de regressão V1; remover após revisão conjunta dos consumidores, sem reutilizá-los como autoridade de produção.

Manifesto do recorte em `.tmp/e6-e7-handoff-files.json` do checkout original distingue arquivos próprios e regiões compartilhadas. Nenhuma destas evidências equivale a aceite da fase ou publicação do corte.

## Revisão: coleção inicial de cursos (E6 reaberta)

Bloqueador confirmado por leitura: `GET /members/courses` ainda chamava `ListMyCoursesService`, que procurava matrícula em B, lia progresso só por UUID e inventava chave-mestra para equipe. O detalhe nativo não corrige essa porta inicial. Esta unidade é prioridade anterior à implementação comportamental do catálogo aberto de bibliotecas.

Desenho aprovado pela coordenação e alinhado à UI:

- Resposta pública discriminada `{viewMode:'study',courses:MyCourseView[]}` ou `{viewMode:'content_preview',courses:CourseCollectionPreviewEntry[]}`. Entrada de prévia contém apenas courseId/courseSlug/title/subtitle/description/coverImageUrl/audience/level/track/careerSlot/journeyRole/salesPageUrl/createdAt, sem acesso comercial/progresso/continuar/marcos/opinião simulados.
- Uma resolução OwnRegular/OwnParent/Study por coleção. Equipe usa papel atual da fonte OwnRegular, nunca somente papel do JWT. Criança usa uma consulta factual de origem V1 C, correlacionada com a Study B e criador histórico A; nenhuma chamada Auth por curso.
- A projeção da coleção da equipe contém apenas metadados públicos. OwnRegular atual seleciona essa apresentação, não concede licença nem conteúdo de aula. O clique no detalhe continua exigindo `learning_preview` com o curso/alvo específico. Não criar target de coleção inexistente nem escolher primeiro curso/aula como prova substituta.
- Seleção comercial conserva matrículas reais e a semântica V1 gravada em sombra. Pais usam sessão própria parental/regular adequada e seu namespace adulto, sem criar criança. A coleção gravada não libera oficina ao vivo.
- Reader readonly em uma RR: catálogo/outline em lote, qualificação de bindings e proveniência para todas as aulas, progresso/conclusões/navegação e marcos nativos. Nunca registrar binding nem classificar por igualdade de UUID/audiência na leitura. Fato ambíguo retorna classificação pendente/erro atual, não progresso zero.
- Mesma janela original para a coleção inteira. Relê as fontes comerciais relevantes e versões de catálogo antes da resposta; não renova TTL a cada curso. Nenhum RPC sob TX, prêmio ou Entitlement virtual.
- Nova dependência `courseExecution.collection` obrigatória na rota, fábrica, composição e helper. O serviço legado continua apenas onde outros casos de uso ainda o consomem; não é fallback desta rota.

Arquivos previstos: novo `learner-courses.service.ts`, seleção comercial pura, porta/reader de coleção; extensão coesa de `learner-legacy-recorded-access.service.ts` para a origem compartilhada e lote; extração fiel de facts em `learning-course-progress.reader.ts`; fábrica/rota/composição/helper; teste unitário, SQL nativo e ampliação do probe Auth real existente.

- [x] RED Auth/Members real: lista vazia incorreta depois de remover A/C, apesar de matrícula C válida e detalhe nativo200. Log `e6-courses-list-auth-product-red.log`: 0/1, cinco verificações. A primeira execução foi impedida por migration de outra frente (FK42830); isso NÃO é evidência vermelha da regra.
- [x] GREEN com A/B/C distintos, progresso/continuar reais após conclusão nativa e UUID coincidente com binding divergente recusado. Probe Auth/Members/Hub real: `e6-courses-list-auth-expanded-green.log`, 3/34. Também verifica equipe pelo papel atual e OwnParent sem família/perfil. Unidade com dois cursos prova uma chamada de origem e uma leitura de fatos, sem N+1Auth.
- [x] SQL de coleção prova lote de progresso, continuar e marco, namespace/binding, classificação pendente e janela original vencida durante trava real. `e6-courses-collection-sql-first.log`: 3/11. Nenhum binding ou classificação é escrito no GET.
- [x] HTTP conserva cursos parentais e filtros comerciais; equipe recebe prévia sem matrícula virtual, fatos pessoais ou escritas. As fixtures Kids agora declaram explicitamente perfil e conta; não inferem sujeito pela audiência. `e6-courses-list-http-regression-green.log`: 73/221 em seis arquivos; dublê de transporte, sem alegar autoridade real.
- [x] Unidades dos serviços/autoridades/download: `e6-courses-list-unit-final.log`, 21/93. Os três erros E6 do snapshot remoto intermediário foram corrigidos por narrowing e contrato explícito, sem casts, mudança de guardas ou typecheck local.
- [ ] Revisão independente e gates remotos da unidade conjunta backend/UI, incluindo tipos, obrigatórios antes do aceite. Sem DDL nova, commit/push, classificação de legado ou aceite de fase neste recorte.

Todos os logs citados estão no `.tmp` do checkout original. O SQL novo está em `tests/db`, coberto pelos comandos canônicos com `ACCESS_RIGHTS_TEST_REQUIRED=1`; o probe Auth existente já integra os dois workflows com `P102_TEST_REQUIRED=1`. A seleção de curso gravado continua guardada por V1 factual, com comparação positiva em sombra. Esta correção não ativa o corte P1-03 nem transforma metadados da equipe em licença.
