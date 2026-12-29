# Geração factual antes da aprendizagem e dos controles

Desenho para checkpoint Root. Sem código de fonte nova, Core/export ou DDL neste bloco. Fix da primeira âncora está congelado em `.tmp/first-subject-generation-guard-manifest.json`; handoff/provas em `.tmp/first-subject-generation-guard-handoff.md`.

## Estado e invariantes

O guard comum agora impede FREE de criar222 sobre carteira/conquistas/segurança sem geração. O RED real mostrou XP777 e saldo333 passando a ser lidos depois de uma reserva; GREEN3/17 recusa READ/WRITE antes222, preserva histórico e isola perfil/adultoUUIDigual. V2 reutiliza o predicate e mantém o registry extra. Não retirar controles do guard para fazer admissão passar.

Há duas dependências de produção: um adulto pode aprender antes de me/persona/FREE inicializarem222; e a autorização parental atual aceita profile active ainda pending, logo controles de segurança podem existir antes da primeira materialização. A solução deve aceitar a geração ANTES desses efeitos, não adotar depois por UUID, data, role ou compra. C permanece fonte comercial separada, nunca origem da geração. Readers não inserem222.

## 1. Escritores E1/E5/E7

Fonte regular: reutilizar `CurrentLearningActorAuthority`/capturador nominal existentes. Eles já correlacionam OwnRegular atual com lifecycle factual, identidade A e `Auth.createdAtUTC6`; não precisam de outro endpoint Auth para conta regular. Capturar antes de SQL, interseccionar com a janela original do pedido/JWT e da autorização da aula/curso. Readonly/preview não inicializa e não recebe licença ou prêmio.

A extensão mínima é um contexto privado de escrita nominal no resultado autorizado, não novos campos de prova aceitos do browser. Reutilizar `LearningCreationContext` para OwnRegular/Study; ele já conserva origem, geração, sourceFrameHash e mínimo de validade. No ramo OwnParent de curso para pais, que `LearningDeliveryActor` deliberadamente não aceita, capturar contexto nominal próprio combinando a fonte REAL OwnParentSession existente com o lifecycle factual da própria conta. Não fabricar regularSID, Study, nem emprestar `OwnParentLessonCreationOrigin` de arquivos como autorização de certificado. Essa combinação atesta somente identidade/geração; licença do curso continua a existente.

`AuthorizedLearningLesson`/`AuthorizedLearningCourse` carregam esse contexto privadamente para os writers. Os ports de escrita exigem contexto qualificado; os leitores/DTOs públicos podem conservar `LearningStorageContext`. Não serializar a classe ou prova no browser. Propagar o mesmo contexto através da operação; não recapturar nem renovar depois de esperar.

Ponto SQL: imediatamente após A→perfil→quota/lifecycle, ANTES de `bindLearningLessonSubject`, progresso, entrega, certificado ou XP, chamar a qualificação222 na MESMA TX. A âncora e primeiro efeito revertem juntos. Não basta uma TX de inicialização separada antes de outra TX de prêmio. `withLearningLessonWrite` é o ponto comum; pode receber o contexto nominal e delegar ao wrapper atual de storage, sem motor novo. Callers sem a fonte necessária falham fechado, sem fallback adulto. Budget explícito recebe o menor prazo antes de cada SQL e o guard final conserva o mesmo mínimo.

Arquivos/callers: `application/learning/learning-lesson-authorization.ts`, `learning-course-authorization.ts`, `learning-execution.service.ts`; `learning-section-progress-repository.port.ts`, ports de completion/quiz/submission e `learning-certificate-issuance.port.ts` usados; `infrastructure/persistence/drizzle/learning-lesson-context.ts`, `learning-section-progress.repository.ts`, `learning-submission-delivery.repository.ts`, `learning-certificate-issuance.repository.ts` e os demais callers reais de `withLearningLessonWrite`. `learning-certificate.repository.ts` permanece leitor/compatibilidade onde adequado; não confundir seu issue antigo com o issuance atômico ligado em E7. Factories de lesson/gallery/course recebem a fonte capturada real. Recompensas/ledger/V1+sombra não mudam.

Provas: primeiro efeito de adulto limpo sem visitar me cria geração e efeito1x; falha do efeito reverte ambos; dois primeiros efeitos concorrentes conservam uma geração; AuthUTC6 divergente e tombstone negam; Study/UUIDigual não entra no adulto; pai OwnParent funciona sem regularSID; preview não escreve; prazo/SQL bloqueado revertem. Probe Auth real com geração exata, sem factory nominal forjada em prova de aceite.

## 2. Controles parentais antes de admissão

Fonte nova privada `guardian_subject_context_v1`, consumida somente por Members. Request estrito: operationId, ator parental próprio `{userId,sessionId}`, profileId, ação fechada `read_controls|write_controls`, janela original `{checkedAt,validUntil}` e expiração JWT verificada pelo Gateway. Permissão é literal `manage_consents`, não arbitrária escolhida pelo cliente. Hash/eco cobrem o pedido inteiro. Não enviar role como autorização, C, Study, licença ou nome/birth civil.

Auth resolve em uma RR: sessão parent própria atual/refresh vivo (sem suporte/desktop/impersonação), conta ativa, profile active com admissão pending/ready preservada, guarda vigente+permissão/versão/autoridade e P/A/createdAtUTC6/custódia/registro atuais. Reutilizar literalmente `parent-session-state`, `guardianAuthorityMatchesActivation` e o predicado A7 genuine legacy_private (custodyNULL + sem qualquer história de guarda + proprietário atual ativo), mantendo seu callerID. Family/recovery pode conservar A histórico removido e B atual; legacy_private não vira legado só por custodyNULL. Não pedir Study: isso criaria ciclo de admissão.

Resposta resolved/denied tipada com request, identidade learner P/A, AuthUTC6 em string SQL `to_char(...US...)`, estado de admissão/registro/custódia, versão da autorização e checkedAt/validUntil/snapshotHash. Zero DateJS para birth. MIN da janela do pedido, início local+2s, expiração JWT, SID/refresh/guarda. Observer monotônico e timeout restante antes de cada SQL/fim. O hash é integridade/correlação, não assinatura autossuficiente. Token configurado+consumer Members exato, no-store, redirect:error, cache:no-store; recusar Bearer/headers de identidade na rota interna. Falha503 nunca vira ausência ou permissão.

Members captura classe nominal `GuardianSubjectContext` para essa finalidade. Não construir CurrentActor/VerifiedActor/Study a partir do DTO. No write: locks A→P→quota e depois a trava `parent-controls:P`; validar fonte/geração, aceitar primeira222 SOMENTE se sujeito vazio e salvar controles na mesma TX. Não criar registry/earned por causa de configurar segurança. Uma fonte parental válida prova a geração atual, mas não autoriza adotar controles antigos sem geração. V2 posterior encontra a mesma222 e a origem/birth exatos, preserva os controles já aceitos e conclui sua materialização normal.

Read usa a mesma fonte e qualificação sem criar âncora; perfil vazio pode ler defaults. Sem fonte nova, mutação nativa503, jamais fallback para GuardianAuthorizationV1. DTOs V1 publicados e as outras finalidades de guarda permanecem intactos. `readParentControls` continua primitiva factual para callers já qualificados.

Arquivos: Core leaf/subpath `guardian-subject-context` (exports a coordenar com comércio, não editar agora); Auth novos port/service/repository/rota privados e hunks mínimos de DI/server; Members novo port/gateway/capturador e adaptação de `ParentControlsService`/port/repository/composição. `resolveParentActor` continua extrator real; a rota acrescenta expiração original do header confiável ao pedido privado, sem inventar valor ausente. Wrapper SQL compartilhado recebe os fatos SOMENTE da classe nominal e reutiliza o guard; nenhuma flag de bypass.

Provas: responsável configura antes da primeira admissão sem Study; controls+222 atômicos e sem registry/earned; V2 completa depois e conserva configuração; SID/guarda revogados, companion sem permissão, suporte, A/geração divergentes e legacy_private não comprovado negam. B após A removido conserva controles familiares. Two-order concorrente controle×V2 termina sem adoção, perda de segurança ou deadlock. Auth/SQL/prazo indisponíveis não produzem default permissivo. Probe Auth+Members real com parentSID/JWT original.

## 3. Revisão explícita de históricos

O importador de arquivos só possui decisão sobre seus seis stores; não pode usar essa decisão para atribuir carteira, XP, preferências, currículo ou maestrias. Não inserir222 de `current createdAt` sobre esses dados e não usar accepted_at/updated_at como prova de geração. Nem C, role atual ou audiência de catálogo provam autoria/namespace antigos.

Criar protocolo próprio de revisão de geração, reaproveitando o padrão de captura/prévia/hash/nonce/CAS/auditoria já existente, com finalidade e contrato próprios. Um alvo é kind/id/A/AuthUTC6 esperado. A prévia precisa inventário COMPLETO de todos os domínios tocados pelo guard (e registry/materialização), contagens e hashes versionados das projeções brutas, não só quantidade ou dados normalizados. Guard/coleção devem compartilhar o mapa de tabelas para não divergir. Limite/paginação nunca podem emitir “completo” sobre prefixo. Auth atesta operador superadmin regular próprio atual e fatos do alvo; não atesta que um wallet antigo nasceu naquela geração.

Cada domínio deve ter disposição explícita: comprovado para a geração por evidência original imutável; comprovado de outro sujeito/geração e preservado no destino correto sem sobrescrever; ou requires_resolution. Ausência de evidência não vira geração confirmada. Se qualquer domínio permanece sem destino/prova, não há selo global que permita bootstrap222. Preservar acesso de segurança já comprovado; não apagar progresso ou chamar quarentena de anonimização.

O aceite é durável, idempotente e auditável, com requestHash/previewHash/resultHash e vínculo EXATO das disposições aos fatos. Registro sem SID/JWT infantil/pai e sem conteúdo de obras. A execução revalida Auth atual fora dos locks, toma A→P→quota e as cercas reais dos writers, reconfere o mesmo snapshot, aplica disposições e222 atomicamente. Uma finalidade SQL específica/recibo controla isso; não `allowHistorical`, GUC, UPDATE de hash ou reaproveitamento da decisão file-only. Recibo aplicado permite recuperar ACK exato, nunca aceitar payload alterado.

Será necessário ledger próprio ou extensão versionada de um protocolo cujo propósito abranja TODOS esses domínios; os atuais ledgers de arquivo/aula não bastam. Isso exige checkpoint de schema/migration oficial, ainda NÃO autorizado aqui. Durante a captura/confirmação, writers legados fora das travas continuam bloqueio do corte; o guard atual não promete protegê-los após commit. Anchors preexistentes em cada ambiente exigem inventário Root antes de qualquer ativação.

Provas: decisão só de arquivos não libera wallet777; payload/preview alterados ou revisão parcial não inserem222; dois operadores/CAS/replay; geração trocada e contraparteUUIDigual não se misturam; falha no meio reverte disposições/anchor/recibo; escritores nas duas ordens são observados por locks reais. Arquivo recuperado só é declarado recuperado após seu protocolo R2 próprio, não após uma classificação de metadados.

## Sequência proposta

1. Congelar fix central e regressões (concluído, sem rollout).
2. Implementar fonte parental e write atômico de segurança antes da admissão; provar controle×V2. Não bloquear onboarding nem remover controles do guard.
3. Propagar contexto nominal aos writers E1/E5/E7 e inicializar geração na mesma TX, incluindo OwnParent legítimo de cursos para pais. Reads não adotam.
4. Qualificar protocolo de revisão de geração para legado e o inventário/retention; só depois integrar importação e liberar o corte global com ranking/coorte e demais escritores.

Nenhuma API/tabela nova foi implementada por este plano. Root coordena reservas Core/DI/schema e checkpoints; não há permissão de deploy por estes documentos.
