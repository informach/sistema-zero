# Checkpoint — identidade atual e origem por domínio

Estado: contratos e schema Members isolados, sem persistência/main/migration. A nova fonte Auth readonly está implementada e ligada como dependência opcional. Provas puras: 20 testes / 58 verificações. Fonte Auth SQL/HTTP: 6 testes / 28 verificações em GUID limpo. Import real do schema Drizzle confirmou duas FKs (4 e 10 colunas) e UNIQUE inline de 7/10 colunas; o schema novo ainda não tem prova PostgreSQL.

## Fonte parental

`packages/core/src/guardian-subject-context/index.ts`: finalidade nova `guardian_subject_context_v1`, operação UUID, ator parental próprio, perfil, ação exata, expiração JWT e janela original. Resposta Auth ecoa o pedido inteiro, estado negado ou perfil atual com A/UTC6/custódia/admissão e autoridade específica. `manage_consents` conserva a regra dos controles V1; papel não a substitui. Guarda admite `pending`; a ponte `legacy_private` exige ready, custódia nula, A próprio e o predicado factual A7 no produtor.

`packages/members/src/domain/parent-controls/guardian-subject-context.ts`: contexto nominal privado, sem Study/C/licença, hash completo e correlação do pedido; janela MIN original/JWT/2s local/fonte. Observer monotônico atravessa RPC, com latch; recusa comprovada difere de indisponibilidade. Uma ação não pode ser reutilizada para outra.

`packages/auth/src/infrastructure/persistence/drizzle/guardian-subject-context.repository.ts` reutiliza readCurrentParentSession, lifecycle, registration e guardianAuthorityMatchesActivation no mesmo RR readonly. Budget é rearmado antes de cada SQL; mínimo inclui JWT/RF/guarda/authority, com guard final após TX. Rota nova Members-only rejeita Bearer/x-auth/cookies/query e marca no-store no onRequest antes do parse. Somente imports/serviço/dependência opcionais e status503 foram acrescentados aos compartilhados Auth liberados. Fonte real: `.tmp/guardian-subject-context-third.log`, 6/28; anteriores são falhas de fixture preservadas.

## Domínios

`packages/core/src/subject-domain-origin/index.ts`: chave `{identity, authCreatedAtUTC6, domain}`; `gamification` inclui carteira/coins/XP/missões/league. Demais domínios propostos: persona, curriculum, learning, certificates, parent_controls, usage_time, creations, pensa, conversations. Cada domínio exige inventário próprio. A âncora 222 não é prova de nenhum deles.

`packages/members/src/infrastructure/persistence/drizzle/subject-domain-origin.schema.ts` NÃO está exportado no schema principal.

- `subject_domain_origins`: PK (kind,id,A,AuthUTC6,domain), FK4 para 222, receipt UUID único, source/hash/snapshot e hash integral. UNIQUE inline de sete colunas **(subject_kind, subject_id, creator_account_snapshot_id, auth_created_at, domain, receipt_ref, origin_hash)**, export `subjectDomainOrigins`, para a FK da foto com domain=persona. `auth_created_at` é timestamptz(6), mode:string.
- `subject_domain_review_receipts`: revisão específica por domínio/geração/operação, com **record JSONB fechado subject-domain-review-record-v1 e recordHash**, ligado ao receiptHash. O registro preserva comando/disposição integral/evidência original estruturada, before/after completos de metadados (tabelas/contagens/origens/digests/escopo), frame factual Auth existente **LearningEventDeliveryLifecycle**, e auditoria administrativa sem SID/JWT/documentos. Não depende de 222: requires_resolution é registrável sem atribuição. UNIQUE inline de dez colunas liga a origem à geração/domínio/recibo/hash/disposição/snapshot/fonte exatos; inconclusivo não satisfaz a FK. Ambas as tabelas têm checks isfinite em AuthUTC6/aceite e aceite não anterior à geração.

`subject-domain-origin-records.ts` rejeita JSON bruto extra/alterado antes de usar a projeção; reconstrói recordHash, hash da fonte factual Auth, comando, escopo, before/after, disposição e receiptHash. Os testes alteram JSON e recompõem apenas hashes externos para provar que isso não mascara alterações internas. O futuro produtor ainda deve confrontar o snapshot integral SQL atual sob locks com o registro original; este parser não concede autoridade nem aceita hashes declarados como captura real.

Ambas precisam proteção INSERT-only, incluindo TRUNCATE, antes de qualquer uso; ainda não há custom migration ou ordinal. Os hashes verificam integridade/correlação, não são assinatura nem substituem fonte privada/admin atual. A revisão não é um INSERT administrativo genérico: deverá reconstruir snapshot específico, conferir escopo/autoridade original e disposição integral na mesma TX.

## Produtores e leitor a implementar após revisão

Inicialização vazia: sob locks A → perfil → quota existentes, consultar âncora, verificar inventário do domínio, inserir origem vazia ANTES do primeiro efeito na mesma TX. Fonte aceita é nominal atual (CurrentActor, guarda ou materialização V2); DTO/hash fornecido pelo chamador não cria autoridade. Origem persistida sem efeito pode existir somente se o protocolo já admite preparação durável; COMPLETE mantém suas garantias.

Adultos E1/E5/E7: usar prova factual da própria conta antes dos bindings/fatos/prêmios, dentro da mesma TX e janela original. OwnParent continua OwnParent: `LearningOwnIdentityService.resolve` já usa OwnParentSessionAuthority para curso; `OwnParentLessonCreationOrigin.resolve` → `LearningCreationContext.captureOwnParent` já existe para arquivos de aula. SourceKinds separados: own_parent_learning_v1 admite somente adulto + curriculum/learning/certificates/gamification; own_parent_lesson_creation_v1 admite somente adulto + creations. A futura classe nominal da aprendizagem não pode ser construída a partir de contexto de arquivos. Persona compra usa recibos persona + gamification; foto somente persona. Não relaxar o guard global pré-âncora até os consumidores pertinentes exigirem recibo por domínio.

Leitor compartilhado previsto `drizzle/subject-domain-origin.ts::readSubjectDomainOriginsOn(tx, keys, beforeSql)`, até 200 chaves `{physicalAudience,userId,accountId}`. Na mesma RR, valida hash canônico, FK4, namespace/A/geração e vínculo histórico; retorna identidade, AuthUTC6 e originHash ou pendência/erro tipado. Sem prova ausente → zero. Audiência é compatibilidade após namespace comprovado. Adulto histórico na Kids precisa disposição/migração explícita: ter recibo não faz a linha física virar namespace adulto.

## Limites desta entrega

Ainda não há produtor SQL de origem/leitor SQL, inicialização E1/E5/E7, contexto OwnParent de aprendizagem, revisão histórica operável, integração em coorte/persona/G3, immutable triggers, main schema ou DDL. O init dos controles na mesma TX aguarda esse ledger aprovado; não está declarado como provado. Nenhum corte foi habilitado. As correções record/SourceKind aguardam review final Root antes de persistência/ordinal.
