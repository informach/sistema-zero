# Pensa por sujeito — levantamento e plano para revisão

> **For agentic workers:** executar inline somente após o checkpoint de desenho com Root, usando `executing-plans`. Esta entrega é levantamento/plano: nenhuma alteração de implementação, DI, DDL, journal, ambiente ou worker está autorizada por este documento. Sem novos agentes, commit ou push.

**Goal:** preservar todos os fluxos atuais do Pensa, substituindo posse e efeitos por UUID/conta por sujeito discriminado, origem histórica A, geração factual, autorizador B atual e fonte financeira C separada.

**Architecture:** um agregado Pensa qualificado, reutilizando o motor funcional existente. A fonte de ferramentas livres fornece somente identidade/produto/janela; U3 resolve projeto, equipe, IA, operações, arquivos, voz e efeitos aceitos. A fonte histórica é capturada/classificada/verificada antes de ativar leitores e escritores canônicos; não haverá leitura dupla nem progresso ou motor de planejamento paralelo. Snapshots/hashes históricos permanecem verificáveis e não são reescritos para aparentar que já tinham namespace.

**Tech Stack:** Core/Zod4, Members/Drizzle/PostgreSQL, member-shell/Next BFF, Pensa/React, armazenamento R2 existente, provedores pagos substituídos apenas por fronteiras determinísticas nos testes.

**Spec:** `docs/implantacao/fase-1/corte-escritores-remocao.md`; `docs/pensa-planner.md`; `docs/plans/2026-10-16-pensa-reestruturacao-spec.md`; `packages/{pensa,members,member-shell}/CLAUDE.md`; escopo U3 e checkpoint de Root em 03/12/2026.

## 1. Fatos verificados e superfície completa

Os caminhos abaixo são reais do checkout `sistema-zero-fase1-20261129`. Não foram consultados ambientes nem executados testes neste levantamento.

| Área | Caminho e função atual | Consequência para o corte |
|---|---|---|
| Identidade | `core/src/pensa/schemas.ts:16` `PensaActorSchema`: `audience?`, `profileId`, `accountId`, `privileged` | Não prova namespace, geração, SID/papel atual, A/B/C. Audience opcional não pode classificar o sujeito. |
| API/BFF | `member-shell/src/routes/pensa.ts:99` `createPensaRoutes`; ator em135 usa `user.activeProfile?.accountId ?? user.id` | Repassa coordenadas de sessão como posse/finança. Preservar viewer, suporte somente leitura, requestId, navegação e todos os verbos; trocar a autoridade privada, não fabricar Study. |
| Transporte | `member-shell/src/server/pensa-client.ts:55` `createPensaClient`; rotas públicas e HMAC internas | Body interno leva ator/capabilities. HMAC atesta consumer, não atualidade do aluno ou licença; precisa contexto/purpose correlacionado no servidor. |
| Admissão/recursos | `members/src/interfaces/http/routes/pensa.routes.ts:74` `pensaRoutes`, `actor`, `canGenerate` | `accessCheck.execute(who.accountId,...)`, gamificação e controles atuais usam o mesmo accountId. Reads diretos de mensagens/revisões/operação depois de `store.get` saem da TX autorizada. Precisam entrar no mesmo leitor/UOW qualificado. |
| Agregado | `drizzle/pensa-project.repository.ts:88` `load`, `get`, `list`, `create`, `change` | Posse exige project.userId=profileId e project.accountId=accountId; membro também exige accountId. Create/change cercam a conta. Isso perde a criança de A quando B autoriza e confunde proveniência com pagador. |
| Hash/ACK | Mesmo arquivo: `pensaRequestHash:43`, `event:471`; `pensaExecutionEvents.requestId` único | Hash inclui o ator V1 inteiro. Recalcular com B/C/namespace novo invalida recibos históricos. Retomar mesmo comando exige versão de hash e prova original, sem gravar SID. |
| Funcional | `drizzle/pensa-project.commands.ts` `readBase/get/list/create/metadata/message/editDraft/acceptDraft/discardDraft/handoff/mission/milestone` | Reusar cobertura integral, revisão, dependências, disponibilidade e invalidação; não substituir o plano completo por protótipo nem conceder habilidade por concluir. Campos de participantes precisam resolução por sujeito, inclusive entregas. |
| Equipe | `drizzle/pensa-team.repository.ts` `team/context/share/join/setRoles/remove/art/artDownload` | Membership PK(projectId,profileId); papéis e gameProfileId são UUIDs sem kind. `accountOf` retorna snapshot V1, usado para recursos/arquivos dos colegas. `ownStaffProfile` é flag atestada apenas pelo BFF. Contexto de um colega não autoriza inventar sua sessão. |
| IA | `drizzle/pensa-operations.repository.ts` `lock/claim/publish/fail/cancel/retry` | Conta do ator e conta da operação são travadas antes do projeto; ambas são cercadas. `operation.accountId` é pagador persistido; input preserva privilégio/base/manifesto. Manter reservas, unidades, budget, lease e CAS, separando sujeito/autor/pagador. |
| Execução IA | `member-shell/src/server/pensa/planning.ts:1030` `workPensa` | `after` guarda user/actor em memória, claim devolve `work.actor`, há enriquecimento e nova leitura antes de publish. Fonte aceita tem de ser durável; sessão capturada não é autorização de job. Nenhum SID em operação/manifesto. |
| Financeiro IA | `drizzle/pensa-reservations.ts` `lockPensaAccount/reservePensaUsage/commitPensaUsage/release*` | `ai-usage:<accountId>` serializa quota; reservas30min são orçamento, não lease de autoridade. `ai_usage_daily`, `ai_usage_reservations`, `pensa_provider_usage` são razão financeira compartilhada. Não duplicar nem trocar retroativamente o C aceito. |
| Entregas/arte | `pensa-project.repository.ts` `assertExistingAssets/assertDeliveries`; `pensa-team.repository.ts:456` `artDownload` | Consultam `creations` por userId+audience+accountId e revisão. Migrar para graph/contexto nominal qualificado, mantendo slot, revisão salva/fingerprint e autorização do compartilhamento da equipe. |
| Inspeção | `member-shell/src/server/pensa/inspection.ts` `inspectPensaGame` | Bilhete autorizado → documento Studio validado; examina runtime/extensões sem baixar todas as partes. Isso é suficiente para configuração, não prova bytes da migração nem funcionamento do jogo. Não confundir as duas verificações. |
| Checkpoint/restore | `drizzle/pensa-checkpoints.repository.ts` `list/orphan/protect`; `member-shell/src/server/pensa/protection.ts` | Prepare/copy/HEAD/commit/abort, quota, CAS e proteção antes do restore já existem. Keys atuais `creations/<profileId>/pensa/...` não têm namespace. HEAD de cópia não substitui verificação integral do inventário histórico. |
| Voz | `member-shell/src/routes/private-narration.ts`; `drizzle/pensa-narrations.repository.ts:19` `voice` | Hash inclui user.id/audience/ref/modelo/texto, row guarda perfil/conta e lease; fonte tipada, síntese→PUT→commit→releitura→URL. Também atende fala Studio, portanto não cortar esse ramo por engano. |
| Recompensas | `pensa-project.commands.ts:887` `milestone`; `drizzle/pensa-rewards.repository.ts:25` `work` | Evento+intenção são atômicos, prêmio+ACK também, mas destinatário só profileId/accountId e cerca global A. Reusar award qualificado na mesma TX; recibo aceito precisa provar destinatário, não inferir por reward.audience. |
| Limpeza | `pensa-project.repository.ts:782` `deleteData`; `drizzle/creation-cleanup.repository.ts`; `member-shell/src/routes/creation-cleanup.ts` | Deletion job guarda lista de prefixos de pessoas, operações abandonadas e scope:pensa; não finaliza conta. Converter para manifestos exatos aceitos por sujeito, preservando retries/limpeza tardia e guardas Root. |
| Remoção antiga | `drizzle/user-data-purge.repository.ts:429` em diante | Seleciona projetos próprios/membros por userIds OU accountId e cria ator V1 para deleteData; também apaga narração pela conta. Deve sair do caminho canônico na integração Root, nunca apagar projetos infantis por creator A. |
| Relatórios | `drizzle/pensa-funnel.repository.ts`; `admin-subject-tool-usage.reader.ts` | Funnel atual é agregado operacional, sem texto infantil, mas liga fontes por audiência física. Uso individual está explicitamente pendente quando há Pensa V1 sem binding. Após corte deve ler apenas fatos qualificados; zero exige ausência comprovada. |
| Host/UI | `pensa/src/components/usePensaProject.ts`, `PensaApp.tsx`; `member-shell/src/components/creator/pensa-client.tsx`; `use-pensa-mission-session.tsx` | Preservar retomada, todos os estados/telas, suporte, equipe, passos completos, missões nas oficinas, entregas e restore. Cache/chaves e ACK devem incluir kind+ID+geração/projeto, sem PII. |
| Tutor | `member-shell/src/routes/studio-zappy.ts:676` | Extrai pensa-projectId do gameId e chama loadPensaContext com ator V1. É consumidor real de leitura de missão e precisa da mesma fachada autorizada, sem mudar motor/cobrança/tutor geral ou Python. |

Prefixo `drizzle/` acima significa `packages/members/src/infrastructure/persistence/drizzle/`.

### Inventário físico V1

`schema.ts:1589–1883`: `pensaProjects`, `pensaProjectMembers`, `pensaProjectRoles`, `pensaProjectRevisions`, `pensaPlanDrafts`, `pensaMissionProgress`, `pensaProjectMessages`, `pensaExecutionEvents`, `pensaOperations`, `pensaCheckpoints`, `pensaDeletionJobs`, `privateNarrations`, `aiUsageReservations`, `pensaProviderUsage`; `aiUsageDaily` compartilhada. Há órfãos deliberados: evento sobrevive à exclusão do projeto, narração pode perder projectId, cleanup não depende do head vivo. Capturar só projetos atuais é insuficiente.

Não há namespace canônico Pensa encontrado. O classificador de criações atual **não cobre Pensa**: `CREATION_HISTORY_SOURCES` é enum fechado de seis fontes em `domain/creations/creation-history.ts`. Reusar sua forma de captura/prova/bindings/ativação; não acrescentar Pensa silenciosamente a hashes/manifestações já emitidos nem fingir que classificar o jogo `pensa-<id>` classificou mensagens/equipe/operações.

## 2. Desenho proposto para Root

### Identidade, produto e dados são autoridades diferentes

Contrato privado proposto `PensaExecutionContext`: captura nominal, não objeto aceito do browser, contendo CurrentLearningActorContext original, sujeito `adult_account(accountId)` ou `learner_profile(profileId,creatorAccountSnapshotId)`, geração Auth UTC6, janela/latch originais, contexto de criações nominal e decisão da ação. B autoriza a operação; A permanece proveniência. C vem exclusivamente da fonte factual/free-tool. C:null conhecido não vira A/B; indisponibilidade não é negativo comercial nem quota infinita.

O produtor de ferramentas livres de identidade está **em desenho, não aprovado/implementado** neste checkpoint. Seu nome provisório `FreeToolAccessService.authorize` não é dependência pública firmada por este plano. U3 consumirá apenas contrato final de identidade/produto/janela/contexto de criações; IA, estágio, participantes e efeitos aceitos são responsabilidade U3. Não usar `RecordedLearningOrigin`/aula fictícia como licença livre. Preservar AccessCheck V1 real+shadow que Root/identidade definiram.

Read/retomar, alteração, geração IA, narração, compartilhar, salvar checkpoint, restaurar e apagar têm decisões explícitas. Não manter o gate atual de geração adulta para toda leitura nem bloquear uma exclusão legítima só porque a IA acabou. A decisão de continuidade/exportação vem da ação/fonte contratada, sem inventar um novo prazo comercial. Controles parentais aplicam a P, não ao pagador C. Privilégio staff requer prova própria atual autorizada para preview; não elevar `currentRole:'aluno'` por papel de B/A/JWT.

### Um armazenamento canônico qualificado, um motor

Preferência para revisão Root: tabelas **tipadas** `learning_pensa_*` para o agregado canônico, seguindo o corte existente de criações/aprendizagem. Evita alterar PKs V1/classificar snapshots antigos durante uma GET e permite manter os originais auditáveis. Não haverá duas implementações de regras: os métodos funcionais atuais passam a receber contexto/target qualificados e uma única persistência canônica após ativação.

Famílias de estado que a DDL futura precisa representar, sem número reservado neste levantamento:

1. Head de projeto e participantes/papéis: owner/author/recipient qualificados; PK de participante inclui kind+ID, A e geração são invariantes. Project/game/mission IDs existentes permanecem estáveis.
2. Revisões aceitas imutáveis, drafts, progresso e mensagens: FKs de projeto e identidade. Actor de mensagem/aceite e assignee/completedBy são referências explícitas, não UUID por audiência. Origem de projeto não substitui origem do participante.
3. Eventos/recibos e operações: identidade de quem pediu e de quem recebe, C aceito, versão/hash do comando, base de revisão/equipe/progresso, política do efeito e estado/lease. Recibos mínimos sobrevivem à exclusão; narrativa segue retenção/purga apropriada.
4. Checkpoints, narrações e limpeza: manifesto exato e identidade do proprietário do objeto, geração, unidade/claim e estado de publicação/retirada. FKs/recibos permitem provar órfãos legítimos sem depender de head apagado.
5. Captura/classificação/importação/ativação: itens por agregado e artefatos destacados, decisões imutáveis com hash de todos os fatos, prova de identidade e bytes; fontes/versionamento próprios Pensa, separados do enum V1 de criações.

Não copiar a razão financeira para tabelas paralelas: reservas/daily/provider-usage continuam compartilhadas por C e recebem vínculo canônico de propósito/subject/operation. Não usar o simples `accountId` existente como namespace dessas reservas. Reembolso/crédito e motor financeiro fora U3.

Snapshots V1 importados mantêm payload/hash originais. O runtime pode precisar de projeção normalizada versionada com referências por sujeito: nesse caso guardar **hash original + decisão de mapeamento + hash normalizado distintos**, com transformação determinística e verificável. Nunca alterar JSON aceito e continuar dizendo que seu hash antigo o comprova. Novas revisões usam o contrato qualificado; o motor conserva IDs semânticos de requisitos/missões/critério e invalidação seletiva. Bibliotecas reutilizam o motor normal, sem novo progresso Pensa para o mesmo projeto.

### Participantes/equipe: dependência que precisa fechar antes do cutover

Ator atual e colega são sujeitos diferentes. O contexto precisa de `PensaParticipantResourceAuthority` (nome proposto privado), resolvido a partir de participação realmente aceita + papel atual do projeto + lifecycle/geração atuais + direitos atuais daquele participante. Join/share/setRoles registram aceite explícito correspondente; uma operação não pode conceder acesso ao inventário inteiro do colega só por saber seu UUID.

A fonte de ferramentas livres para o ator **não pode ser chamada com Study inventado de colega**. Os produtores existentes de origem V2 usam o ator/session reais; congelar C no join também não prova o C atual. Dependência a Root: definir/reutilizar fonte factual mínima de origem/recursos do participante sob propósito durável de equipe, limitada a participantes efetivamente aceitos. Os fatos de lifecycle existentes já dão geração/custódia, mas não substituem esse direito nem a origem financeira atual. Não ligar o ramo enquanto essa ponte não estiver qualificada; também não retirar equipe como conveniência de implementação.

Capacidades retornam versões/recursos de cada executor, sem somar ferramentas de colegas. Alteração/revogação de papel invalida somente o trabalho afetado e novas leituras indevidas. Arte já incorporada segue licença/contexto da incorporação aceita; baixar nova revisão exige direito atual. Se um legado misto tiver a mesma referência UUID sem prova de qual parte pertence a adulto/perfil, ele vai à classificação explícita, não é resolvido pelo primeiro participante.

## 3. Protocolo de autoridade, concorrência e jobs

### Leitura e escrita interativas

`LearningDeliveryActor` real → fonte livre atual → autorização do projeto/participação → dados/projeto na mesma UOW. RPC antes do SQL e janela original conservada; não fazer HTTP sob row-lock. Read RR readonly, timeout pelo orçamento restante, conferir dentro e depois da TX. Write serializa sujeito/fonte/quota/projeto e guarda final até COMMIT. Erros inesperados privados são sanitizados como em `withPrivateLearningStorage`; nenhum SQL/body/narrativa/URL assinada em log.

Ordem proposta a conferir contra as primitivas finais de criações e a purga Root: barreira inicial de recibos adultos quando requerida pelo protocolo existente → locks dos sujeitos qualificados em ordem estável → fonte → locks financeiros `ai-usage:C` em ordem estável → quota de criação quando necessária → projeto → operação/partes. Nunca acrescentar uma conta descoberta depois do lock do projeto: capturar candidatos antes, reler depois e recusar drift. Reusar a primitiva de criação para reservar/confirmar/restore, em vez de adquirir seus locks em ordem inversa. Fase de desenho precisa confirmar a ordem única com Root/identidade antes do SQL.

Só `adult_account:A` usa cerca terminal adulta de aprendizagem. Criança com P=A ou creator A removido continua por seu contexto atual. Recursos financeiros não viram obras adultas: apagar/cercar C não pode, por coincidência, apagar P ou reatribuir a B. Cancelar nova geração por falta factual de licença é diferente de limpar arquivos/entregar um recibo já aceito.

### Efeitos duráveis aceitos, sem SID

Proposta `PensaAcceptedEffect` privado: versão, effectId/operationId, tipo de efeito, projectId, sujeito destinatário+geração+A, sujeito autor no aceite, versão/hash de comando e hash do payload, base de revisão/equipe/progresso, direitos/recursos congelados quando aplicável, financialOrigin C conhecido (incluindo null), política e estado. Persistido na mesma TX do comando/intenção. SID, JWT, lease Auth e papel copiado não entram como autoridade durável.

Worker de IA/voz/cópia/recompensa/cleanup só aceita um efeito confirmado do próprio ledger. Claim novo revalida lifecycle/geração e finalidade atual do destinatário, fonte/recurso exigidos para aquele efeito e base/CAS. Recibo histórico ACK não dispara novo efeito, nem reabre projeto ou reserva. Operação corrente de provedor tem lease próprio, unidades de custo, chave idempotente e teto externos; isso é distinto da janela de2s que aceitou o efeito. ACK perdido não cria outra operação ou nova cobrança.

Planejamento iniciado por B1 pode ser retomado por B2 autorizado para P, sem reatribuir autor/origem nem C da reserva já aceita. Intenção nova pode ter C novo factual; operação existente não troca C durante retry. Mudança de C sem autorização de custo compatível exige cancelamento/liberação comprovada ou nova intenção explícita, não remendo no accountId. Os limites diários/mensais/providerCalls e manifesto de partes permanecem os atuais; orçamento não cresce no reparo.

Prêmio: evento de marco+efeito aceito atômicos; prêmio qualificado+ACK na mesma TX. Propósito/geração até COMMIT, ledger dedup por sujeito+evento, criança UUID igual preservada, adulto terminal recusado. Usar a primitiva `awardForSubjectInTransaction` já preparada, sem chamar awardInTransaction legado com A.

### Arquivos, restauração, voz e bytes históricos

Não mover/reusar objetos só por prefixo de UUID. Manifesto cobre cada root/parte/áudio/checkpoint e proprietário qualificado, tamanho/hash, formato/revisão, origem e destino imutáveis e efeito que os publicou. Criar/copy em espaço novo por namespace+geração+intenção; verificar cada byte/hash e codec antes de publicar head. Revisões e objetos publicados são imutáveis; parte tardia só pode ser órfã de seu intento, nunca substituir objeto de outro sujeito.

Preservar prepare→copy→verify→commit/abort, proteção antes de restore, CAS da revisão do jogo e do plano, pendências de gravação, quota ocupada durante cópia e limpeza com ACK. HEAD continua útil operacionalmente, mas captura histórica exige GET integral de root e **todas as partes referenciadas**, hashes reais do armazenamento e inventário de referências. Não recalcular contentFingerprint público a partir de mero manifesto e alegar equivalência; usar o codec/qualificador da criação e sua prova de bytes.

Voz mantém ref tipada da fala/revisão, privacidade, hash/cache versionados, preferência/controle e limites6000/dia60000/mês atuais. Claim→provedor→PUT→commit→revalidar fonte→sign originalwindow. Narração Studio que compartilha esse módulo precisa de subject real também, mas não ganha curso/projeto Pensa fictício. URLs só saem sob autorização atual; job de limpar áudio não recebe permissão de leitura humana.

Cleanup lista objetos exatos aceitos por efeito; não varre `creations/A/` para apagar trabalhos infantis. O scope Pensa nunca finaliza uma conta. Root mantém dono da integração de purga/retention/R2; U3 entrega manifests e escritores qualificados para esse corte, incluindo órfãos tardios. WeeklyReport fora desta unidade.

## 4. Classificação, importação e ativação

1. Capturar coorte paginada estável dos projetos **e dos órfãos**: revisões, drafts, equipe, progressos, mensagens, operações/reservas, eventos/prêmios, checkpoints, narrations sem head e deletionJobs. Hash integral de cada row com datas PG6 e conjunto encadeado; arquivos por manifesto exato. Não capturar só count/status.
2. Fonte freeze/drain comprovada fecha todos os writers V1 listados, inclusive BFF after, voz, recompensa, cron e purge antiga; aguardar efeitos/copias em voo. Nenhuma ativação por flag que deixe um writer antigo vivo. Fonte factual/leitura operacional não executa a migração por si.
3. Classificação aprovada por artefato/parte e sujeito explícito com Authfacts+operator atual+expectedSourceHash; namespace/geração não derivados por audience/role atual/UUID/accountId. Project owner não classifica automaticamente cada membro, operação ou voz. Registros sem prova permanecem retidos com causa e resolução operacional explícitas.
4. Importação copia metadados e documentos imutáveis com mapeamento aprovado; faz verificação integral de bytes antes de marcar verificado. Reconfere captura/fonte congelada/heads/decisões/manifesto dentro das mesmas travas ao publicar. Uma captura velha ou objeto divergente reverte; ACK não recopia.
5. Ativação canônica muda uma fonte versionada sob protocolo próprio e aponta para a revisão/coorte verificada. Runtime só lê canônico; desconhecido V1 não é adotado nem somado por existência. Native writes não produzem nova fonte V1.
6. Inventário de legados ambíguos é exposto para Root finalizar retenção/resolução, sem contador escondido que permita falso aceite. Não foi medida coorte real neste levantamento; não afirmar zero. Se houver coorte parcial apta, a política de ativação parcial precisa preservar o bloqueio dos projetos ambíguos e mostrar indisponibilidade adequada, sem bloquear indiscriminadamente os novos projetos qualificados.

## 5. Unidades executáveis após revisão

### U3.1 — contexto/contrato e desenho de storage, antes de gerar qualquer DDL

**Arquivos novos propostos:** `members/src/domain/pensa/pensa-execution-context.ts`, `pensa-accepted-effect.ts`, `pensa-history.ts`; ports próprios em `domain/ports/pensa-*.port.ts`; contrato qualificado privado Core em subpath específico Pensa, mantendo `core/pensa` V1 literal para prova de importação.

**Modificar:** ports atuais Pensa, schemas/projeções de referências por sujeito e interfaces de storage; nenhuma regra funcional duplicada. DDL oficial somente com reserva Root e journal atual, tipos/FKs/índices próprios; não alterar migrations0126–0128, que fizeram reset histórico destrutivo e não são modelo desta migração.

- [ ] Aprovar as fronteiras de fonte livre, participantes sem Study e ordem de locks acima com Root/identidade.
- [ ] Testes Core negativos: body forja B como A/C; subjectKind ausente; snapshot de geração diferente; Cnull conservado; contexto expirado/alterado não cria efeito; namespaces iguais não colapsam; JSON V1/hashes permanecem literais.
- [ ] Produzir schemas tipados das famílias de tabelas e plano de FK/DDL para Root revisar, sem generic JSON ledger substituindo FKs.

### U3.2 — captura/classificação/bytes e armazenamento canônico

**Novos:** `infrastructure/persistence/drizzle/pensa-history-{source,plan,classification,import,verification}.ts` e teste `tests/db/pensa-subject-history.test.ts`; fachada operacional de fonte com o mesmo padrão atual de criações, mas domínio Pensa próprio. `schema.ts` por região aprovada.

- [ ] RED real de coorte com A/P UUID igual e artefatos órfãos; capturar/classificar o head não autoriza evento de outro sujeito.
- [ ] Provar hash de snapshot/command V1 idêntico após import; normalizedHash distinto quando houver transformação; bytes/root/partes/audio completos antes de verified.
- [ ] Provar captura defasada/decisão alterada/referência estrangeira/parte faltante/efeito em voo recusam ativação; repetir ACK não cria/copia/premia.
- [ ] Fonte congelada e writer V1 em ambas as ordens de locks; rollback reabre somente se protocolo permitir e nunca reverte um canônico já publicado para escrita V1.

### U3.3 — agregado, equipe, missões e recursos completos

**Modificar:** `pensa-project.repository.ts`, `pensa-project.commands.ts`, `pensa-team.repository.ts`, `application/pensa/{project,team}.service.ts`, ports e rotas Pensa. Reutilizar helpers de `LearningCreationContext`, source gate e graph com bindings, sem chamar `assertLearningCreationProvenance` como classificador automático do adulto histórico em Kids.

- [ ] RED real A removido/B atual consegue listar/abrir/editar seu P, enquanto outro sujeito do mesmo UUID não vê nada. Prazo vence sob bloqueio antes da escrita e reverte.
- [ ] Provar todos os métodos da tabela1, incluindo paginação mensagens/revisões na mesma UOW, status active/archived/paused e delete independente de geração paga.
- [ ] Provar join/share/unshare/roles/leave, membro removido, recursos diferentes de programador/artista, não somar recursos de pessoas, origem/geração divergente recusada e arte incorporada preservada.
- [ ] Entregas Studio/Pinta/Molda usam referência/revisão real; salvar arte não implica incorporá-la ao jogo. Reabrir/reconferir e alteração de plano invalidam somente dependentes; não duplicar XP.

### U3.4 — operações e orçamento IA, prêmio aceito

**Modificar:** `pensa-operations.repository.ts`, `pensa-reservations.ts`, `pensa-rewards.repository.ts`, `server/pensa/planning.ts`, `pensa-client.ts`; composição somente depois do conjunto qualificado. Logs sem texto privado.

- [ ] Provar C diferente de A/B, Cnull conhecido e fonte indisponível sem fallback; reserva/commit/release/providerUsage preservam seu pagador aceito e não duplicam em ACK perdido.
- [ ] Provar B1→B2 retoma mesma operação de P; revogar ator não fabrica autoridade de outro membro; alvo adulto terminal não recebe publicação tardia; criança continua após cerca/remoção de A.
- [ ] Provar crash antes/depois de claim/provedor/publish, lease zumbi, base/revisão/equipe alterada, reparos cobrindo manifesto completo sem ampliar budget. Provider fake determinístico, nenhum fornecedor vivo.
- [ ] Prêmio+ACK em TX única: falha após ledger/XP reverte; replay uma vez; expiração entre efeitos/recibo reverte; evento histórico sem namespace não vira prêmio para UUID igual.

### U3.5 — checkpoint/restore/voz/cleanup por objeto aceito

**Modificar:** `pensa-checkpoints.repository.ts`, `pensa-narrations.repository.ts`, `creation-cleanup.repository.ts` região Pensa; member-shell `server/pensa/protection.ts`, `routes/private-narration.ts`, `routes/creation-cleanup.ts` região Pensa. Purga Root recebe port/manifesto antes de remover ramo V1.

- [ ] Prepare/copy/verify/commit com bytes reais em storage determinístico local; perda de ACK, cópia parcial e PUT tardio não publicam objeto inválido; abort aguarda cópias em voo.
- [ ] Restore preserva versão anterior, CAS e quota; retirada/alteração da fonte entre prepare e commit bloqueia sem corromper atual. UUID adulto=perfil nunca compartilha destino.
- [ ] Voz de revisão anterior/ator revogado não recebe URL; síntese concluída após cancelamento gera limpeza exata; preferência/controle bloqueiam custo novo, não apagam texto.
- [ ] Cleanup de adulto não atinge criança com UUID igual, nem finaliza conta pelo scope Pensa. Órfãos ambíguos permanecem retidos/resolução, não recebem prefixo amplo inventado.

### U3.6 — BFF/UI/tutor/uso e corte único de composição

**Modificar:** member-shell `routes/pensa.ts`, `server/pensa/{context,inspection,missions}.ts`, `server/pensa-client.ts`, `components/creator/pensa-client.tsx`, hooks de missão/equipe; `routes/studio-zappy.ts` somente sua leitura Pensa; `pensa/src/core/types.ts`, `components/usePensaProject.ts` e componentes afetados por refs/keys. Aliases Kids/adulto mantidos; nenhum Python/jogo/cobrança/gatewayprivacy novo.

- [ ] Preservar todos os caminhos UI: ideia, esclarecimento, plano integral, aceitação/mudança, setup, missões, arte/equipe, pausado/guardado, versões, restore, pronto, voz e suporte só leitura.
- [ ] Perfil troca durante request/worker: chave kind+ID+geração/projeto impede aplicar ACK antigo e não limpa rascunho correto. Browser não persiste SID/frame/PII nova.
- [ ] Native reader de usage e funnel só usa fatos canônicos; legado pendente e erro não viram zero. Não esconder usuário sem compra de C/B nem inventar acesso editor.
- [ ] Mapear cada rota/BFF/job/callsite para a fachada qualificada e provar que nenhum método V1 produtivo foi herdado/injetado por omissão. Fonte modo canonical bloqueia todas as entradas antigas, não só create.

### U3.7 — prova integrada e handoff para revisão Root

**Reusar testes reais:** `tests/db/pensa-native-{project,revision,adult,finance,checkpoint-quota,maintenance,funnel}.test.ts`, `pensa-rewards-transaction.test.ts`; member-shell `pensa-{routes,worker,protection,inspection,privacy,functional-planning}.test.ts`; UI Pensa `usePensaProject.test.tsx`, `PensaApp.functional.test.tsx`, `PensaApp.screens.test.tsx`; Kids `pensa-{client,mission-session,restore-pending}.test*`.

- [ ] Novos SQLs de sujeito em bancosGUID, por janela coordenada Root, migrations completas oficiais. Harness Pensa exige explicitamente `PENSA_TEST_DATABASE_URL` local com nome `pensa_*`; não usar DATABASE_URL nem reproduzir reset0126 em dados reais.
- [ ] Probe novo `auth/tests/proposta/p1-02-pensa-subject.test.ts`: Auth/Members/BFF reais, C/A/B/P distintos, A removido, ator atual trocado/revogado, licença/controle real, read/write/IA determinística/recompensa/arquivo sem dublê de autorização. Storage/provider são fronteiras determinísticas declaradas, não prova de fornecedor vivo.
- [ ] Matriz de paridade por método/callsite e finalização/purga Root, com gates reais. Diagnóstico remoto de tipos, regressões focais e verificação de coorte/bytes antes de qualquer aceite/deploy; nenhuma suíte global simultânea local.

## 6. Checkpoint de decisão

Entregue somente desenho. Root precisa revisar: (a) armazenamento qualificado proposto e envelopes de snapshots V1; (b) produtor factual de recursos/C de participantes sem Study artificial; (c) contrato de efeito aceito e ordem única dos locks; (d) fonte/manifesto de bytes e fronteira de purga/cleanup Root. Nomes novos são propostas deste plano, não APIs existentes. Não gerar DDL/DI nem ampliar fonte Auth antes desse review.

O gate Pensa/U3 do uso individual continua corretamente pendente no código atual; esta leitura não o fecha. A dimensão da coorte operacional ainda é desconhecida. O plano é para terminar o fluxo completo, sem publicar um adapter isolado como conclusão.

### U3.1 preparada após autorização Root

Root autorizou os contratos/contexto e proposta de tabelas isolada, sem DDL/DI/cutover. Código e provas puras estão descritos em `.tmp/pensa-u3-1-schema-review.md`: Core27/59 incluindo regressão funcional V1 e Members9/127 (contexto/imutabilidade/metadata de FK). A fonte FREE aprovada foi consumida pelo contrato nominal atual; a porta de recursos de participantes continua sem implementação, com mínimo Auth explícito no parecer. Revisão Root do schema/FKs ainda antecede qualquer geração; U3.2–U3.7 seguem abertas.

### Refinamento Root e DDL preparada

Reutilizada `creation_subject_generations`222/223, sem segunda âncora Pensa. Extração literal para módulo próprio e UNIQUE(kind,id,A,auth_created_at) nova;16tabelas canônicas Pensa, geração PG6/string. Migrations oficiais225(sóUNIQUE4) e226(16tabelas/FKs) geradas em etapas, sem editar SQL/journal manualmente. Pure9/131 verde. Após revisão Root, journal completo aplicado em GUIDs; prova focada FK/NULL/geração e regressão dos seis stores originais:6/24 verde, `.tmp/pensa-u3-fk-postgres-first.log`. SemDI/runtime/cutover. Detalhes e hashes no parecer U3.1; próximo bloco é U3.2.

### U3.2 — primeiro bloco de captura e próximo checkpoint de persistência

Implementados `domain/pensa/pensa-history.ts` e `drizzle/pensa-history-source.ts`, com provas `unit/pensa-history.test.ts` e `db/pensa-subject-history.test.ts`. Fonte própria de15tabelas: projects/members/roles/revisions/drafts/progress/messages/events/operations/checkpoints/narrations/cleanup/reservations/daily/providerUsage. Cada item contém somente chave física completa, referência de projeto/ausência e SHA da linha inteira produzido no PostgreSQL; não retorna texto, namespace ou licença. Cursor usa ordem C por fonte e partes da PK. O próximo cursor vem do lookahead, não da suposição de fim de catálogo. Reconsulta de chave ausente retorna ausência para o coordenador recusar a importação; não fabrica registro vazio.

As três fontes financeiras são referências à razão existente. Reservations/daily incluem somente features pensa-planning/pensa-help; providerUsage não recebe proprietário aprendiz. Narração com projectIdNULL é compartilhada/ambígua (Studio ou Pensa destacado); cleanup não deduz projeto do id nem proprietário de prefixos. A captura não faz classificação por UUID/audiência/accountId. Plano/decisão, freeze, verificação integral de bytes e ativação ainda não existem neste bloco.

Provas: unit3/14; SQLreal2/13 em5,30s, `.tmp/pensa-u3-history-source-first-sql.log`. Dois heads com o mesmo userId físico continuam separados; eventos sem head, narraçãoNULL e cleanup são capturados; feature Studio não entra nas reservas Pensa. SHA muda por alteração de um microssegundo ou de JSON. GUID removido. Essas provas não são aceite do corte.

Próxima persistência proposta, **sem ordinal reservado e sem gerar DDL antes do checkpoint Root**:

1. Planos e itens imutáveis: pedido/ator/hash, estado de fonte observado, encadeamento after→through/nextCursor e selo da página; item FK(planId,keyHash,rowSha256). Só hashes/referências na projeção operacional; eventual payload de backup possui política privada própria.
2. Decisões e cabeçalhos CAS por artefato: FK exata ao item capturado, hash factual Auth atual, comando/ator/revisão administrativa e mapeamento explícito de cada referência pessoal necessária. O backend deve enumerar os slots semânticos a partir dos schemas V1 e recusar classificação parcial/desconhecida. Classificar o owner do head não autoriza mensagens/recibos de outra pessoa ou autorias internas dos snapshots. Namespace e geração são escolhidos explicitamente e conferidos pelos fatos, não sugeridos como aprovação automática.
3. Fonte e operações imutáveis: legacy→frozen→canonical, operação/hash/versionamento correlacionados; trava exclusiva não enfileirada após quota para evitar a inversão já corrigida na fonte de criações. Triggers de V1 tomam shared e fecham todos os writers Pensa. A fonte de criações219 e seus seis stores não mudam.
4. Compartilhados e dinheiro: não congelar genericamente a razão de IA ou voz Studio. O gate de operações Pensa deve impedir novas reservas/custos Pensa e drenar entregas em voo; narrativas sem linhagem ficam em retenção/resolução explícita. Confirmar por prova de coorte quais itens podem ficar fora do import Pensa sem desaparecer da auditoria/purga. Nenhum `projectId` fictício resolve esse ramo.
5. Importação/bytes/ativação vem depois da captura/classificação verificável: hash original e normalizado separados, fontes e cabeçalhos reconferidos sob as mesmas travas; manifesto exato, GET de cada root/parte/áudio e verificação de tamanho/codec. Fonte canônica não pode ser publicada apenas porque o contador de decisões coincide. Root mantém integração de purga/R2; importador não cria prêmio, chamada de IA ou nova cobrança.

O ordinal0227 está reservado para Root, inventário de objetos/limpeza dos editores. Não foi alterado nenhum journal neste bloco.

Proposta isolada pronta para review: `drizzle/pensa-history-schema.ts` contém as seis tabelas acima e não está importada por `schema.ts`. As FKs de observação e predecessor usam UNIQUEs exatas das próprias tabelas novas; campos JSON críticos rejeitam NULL/ausente com IS TRUE. A projeção do item confere fonte/PK/linha/relação/projeto com as colunas. Source e relation possuem CHECK real, além da tipagem. Auditoria guarda o hash do pedido original; nenhum SID/capacidade atual é persistido nesse novo ledger.

Contrato de decisão inclui referências semânticas explícitas (slot, UUID físico, sujeito/A/geração) e fatos Auth mínimos. O validador recusa trocar pessoa física, duplicar slots/fatos, geração/origem incompatível ou classificar conta financeira como aprendiz. A existência do contrato **não prova** que todos os slots do payload V1 foram enumerados: o compilador/verificador de cobertura é requisito do backend antes de gravar binding/importar. A pausa disponível no contrato é somente legacy0→frozen1; ativação exige protocolo posterior de coorte/importação/bytes, ainda não implementado.

Puras+metadata atuais:7/37 verde em `.tmp/pensa-u3-history-contracts-metadata.log`; com contexto U3.1,11/53 em `.tmp/pensa-u3-final-checkpoint-unit.log`. São provas estruturais, não SQL das seis tabelas propostas. Nenhuma migration foi gerada ou aplicada para elas; Root precisa revisar antes de reservar228.0227 foi gerada e qualificada por Root, fora deste bloco. Após os últimos reforços de key/summary, sourceSQL repetido com migrations0–227:2/13 verde em5,78s, `.tmp/pensa-u3-history-source-final-sql.log`, GUID removido. Isso não é prova de freeze/classificação/importação.
