# 05 · APIs, interfaces, segurança e operação

## 1. Contrato de integração

A área dos responsáveis permanece em Community Kids `/pais`; o aplicativo Community será transformado em portal institucional na F2 e ampliado para escolas na F3. Retirada da área de aluno adulto exige resolver direitos vigentes; não retira guias/cursos para responsáveis nem estrutura compartilhada necessária.

Os caminhos abaixo são a superfície alvo, a registrar no Gateway e nos BFFs durante a implementação. Não afirmam endpoints já existentes. Reutilizar a rota atual quando tiver semântica idêntica, com adaptação compatível; não manter duas autoridades para a mesma operação.

Toda entrada usa schema de runtime e DTO público tipado. UUIDs, enums, datas, centavos, limites de texto e referências são validados. Paginação por cursor, limite padrão 25 e máximo 100, ordenação estável e filtros permitidos explícitos. Nunca retornar schema de banco diretamente.

Comandos que criam efeito recebem `Idempotency-Key`; armazenar `(consumer/actor, ownerScope, operation, key, requestHash, resultRef, state)`, incluindo alvo/contexto da rota no hash. Revalidar autorização antes de entregar um resultado repetido. Repetição de mesmo pedido retorna o resultado/estado; pedido diferente com a mesma chave retorna 409. Operações assíncronas retornam 202 com `operationId` e URL de consulta autorizada ao mesmo owner. Atualizações recebem `expectedVersion`; conflito retorna estado/revisão atual sem sobrescrever. Chaves de efeitos financeiros permanecem no ledger mesmo após expirar um cache HTTP.

Contratos distinguem `userId` autenticável, `familyId` durável, `profileId` beneficiário e comprador/pagador histórico. Resolver família e permissões no Auth; o ID no caminho não autoriza acesso. Portas legadas com `accountId` usam tradução explícita do proprietário antigo para `familyId`, preservando identidade de login e snapshots monetários. Não mudar o significado de cabeçalho antigo silenciosamente nem exigir que família mantenha o login do comprador para usar licença paga. Leitores de perfil, admissão, runtime e criações aceitam a custódia discriminada sem conta adulta fictícia.

Erros usam `{code,message,requestId,retryable,details?}`; não incluem stack, segredo ou dados de outro tenant. Convenção: 400 dado malformado; 401 sessão; 403 falta de ação em recurso conhecido; 404 recurso inexistente ou ocultado por isolamento; 409 versão/idempotência/estado; 422 requisito de domínio; 429 quota; 503 dependência/validação temporariamente indisponível. `Retry-After` quando aplicável. Resultado bancário desconhecido retorna operação pendente, não uma mensagem que incentive nova compra.

## 2. Identidade e administração institucional

| Método/caminho alvo | Comando/resposta | Autorização/invariante |
|---|---|---|
| GET `/auth/families` e GET `/auth/families/:familyId` | Famílias e recorte de membros/perfis permitidos | Relação atual do adulto; membro financeiro não recebe todos os perfis |
| POST `/auth/families/:familyId/member-invitations` | Destinatário/permissões → convite | Administrador autorizado; não concede responsabilidade parental |
| POST `/auth/family-member-invitations/accept` | Token/versão → relação administrativa aceita | Conta destinatária verificada; consumo único, sem ampliar responsabilidade por perfis |
| DELETE `/auth/families/:familyId/members/:memberId` | Revogação administrativa → versão/operação | Não apaga família, perfil ou licença; responsabilidade por criança é outra relação |
| POST `/auth/profile-guardian-invitations` | Perfil, destinatário e permissões → convite | Responsável principal/permissão específica; segredo só na entrega |
| POST `/auth/profile-guardian-invitations/accept` | Token → relação aceita | Conta destinatária verificada; consumo único |
| DELETE `/auth/profiles/:id/guardians/:guardianId` | Revogação → versão atual | Ator não pode elevar papel; invalidar acessos derivados |
| GET/PUT `/auth/profiles/:id/consent-decisions` | Finalidade/contexto/decisão/versão → decisão atual e operação de efeitos | Responsável atual e autenticação recente quando exigida; validar contexto com seu dono; negativa prevalece |
| GET/POST `/auth/identity-assurance/operations` | Finalidade/sujeito/provas mínimas → decisão ou regularização | Política etária/autoridade do guardião aprovada; escopo por operação, sem coleta documental/biométrica universal |
| POST `/auth/identity-assurance/challenges` | Sujeito/finalidade/operação → desafio temporário | Auth escolhe método permitido pela política e vínculo ao solicitante; nenhum provedor é presumido |
| GET `/auth/identity-assurance/challenges/:challengeId` e POST `/auth/identity-assurance/challenges/:challengeId/responses` | Instrução/prova mínima → estado da verificação | Solicitante autorizado, validade/tentativas/consumo; não aceitar resultado “verificado” enviado pelo navegador |
| GET `/auth/identity-assurance/operations/:operationId` | Operação → decisão/regularização e ações permitidas | Retornar faixa/decisão/referência suficientes; sem prova bruta ou documento para outro contexto |
| POST `/auth/families/:familyId/principal-transfers` | Destinatário/provas → operação verificada | Transferência consentida ou caso com dupla aprovação; sem transferir dívida/compras pessoais |
| POST `/institutions/admin/institutions` | Cadastro/contrato inicial → ID | Equipe interna com papel específico |
| GET/PATCH `/institutions/:id/settings` | Configuração pública interna e versão | Coordenação; financeiro não recebe conteúdo pedagógico |
| POST `/institutions/:id/staff-invitations` | E-mail, papel, unidade/escopos → convite | Coordenador autorizado |
| POST `/institutions/invitations/accept` | Token → vínculo/estado de operação | Destinatário autenticado; reconciliação Auth |
| DELETE `/institutions/:id/staff/:memberId` | Revoga → operação | Corte de acesso antes de encerrar operação visual |
| POST `/institutions/:id/imports/preview` | Arquivo validado → linhas/erros | Limite inicial 500 linhas por lote; arquivo privado |
| POST `/institutions/:id/imports/:importId/commit` | Versão da prévia → operação | Dedupe por referência externa/lote |
| POST `/institutions/:id/enrollments` | Perfil/registro, turma, período → matrícula | Sem confirmar pertença por pagamento |
| POST `/institutions/:id/enrollments/:enrollmentId/approve` | Prova de pertença/versão → ativação | Coordenador/papel delegado aprova somente a decisão institucional; não fabrica aceite familiar |
| POST `/institutions/:id/enrollments/:enrollmentId/end` | Data, motivo → encerramento | Gestor autorizado; revogação imediata conforme data efetiva, sem alterar outra fonte |
| POST `/institutions/:id/registrations/:id/claim-tickets` | Destinatário → bilhete | Segredo novo invalida anterior |
| POST `/auth/institution-claims/accept` | Token, escolha de perfil → operação | Sem busca pública por nome/nascimento |
| POST `/institutions/partnership-codes/lookup` | Código → identidade/condições mínimas da parceria | Público com limite por IP; sem alunos, famílias, profissionais ou financeiro individual |
| GET `/institutions/family/enrollments` | Pedidos/vínculos dos perfis autorizados | Família/guardião atual; recorte por perfil, sem acesso geral ao tenant |
| POST `/institutions/family/enrollment-requests` | Código/perfil/finalidade → pedido e referência de política | Perfil autorizado; não cobra nem confirma pertença por esse ato |
| POST `/institutions/family/enrollments/:enrollmentId/decision` | `accepted` ou `declined`, com versão → decisão Auth referenciada | Responsável do perfil; Institutions coordena comando idempotente no Auth e projeta resultado |
| POST `/institutions/family/enrollments/:enrollmentId/withdraw` | Retirada/versão → bloqueio de acompanhamento e operação | Guardião autorizado; Auth confirma negativa atual antes do retorno; reconciliação encerra fontes/sessões, preservando plano familiar pago |
| GET/PUT `/auth/profiles/:profileId/principal-affiliation-preference` | Vínculo ativo escolhido/versão → preferência principal de ajuda geral | Guardião atual escolhe entre vínculos ativos; não ativa/encerra matrícula, não modifica outras licenças e não escolhe programa de preço |

Invites/bilhetes podem ter endpoint público mínimo para verificar validade, com resposta sem identificar a criança e rate limiting. Token nunca entra em log. Aceite autenticado e POST protegido são separados da navegação do link.

Desafio etário/autoridade é temporário e vinculado a operação, sujeito e política. Resposta não muda a decisão sem validação Auth; repetição é idempotente, desafio expirado ou de outro solicitante é negado, e resultado inconclusivo oferece regularização. Workers/adaptadores usam portas de verificação aprovadas, sem presumir fornecedor ou técnica documental/biométrica. Logs e retornos públicos não carregam prova bruta. Um desafio de adulto/responsável pode anteceder perfil infantil, respeitando finalidade e minimização do capítulo02.

Código consulta → pedido familiar → termo/decisão Auth → verificação institucional → ativação é o fluxo comercial completo. A cotação com desconto só usa elegibilidade confirmada, com `familyId`, perfil/vínculo de prova e versão, sem expor dados da outra família. Não habilitar o serviço profissional por pagamento nem usar uma aprovação administrativa como aceite parental. Retirada familiar é distinta de cancelar assinatura e fica disponível mesmo sem plano familiar pago. Recusa/retirada não pode ser revertida pela instituição; novo aceite requer nova decisão válida. Cadastro provisório escolar usa a autorização específica descrita no capítulo02.

O mesmo perfil pode ter vários vínculos institucionais ativos, com aceite e aprovação próprios; Auth aplica unicidade ativa no par `(profileId,institutionId)`, sem restringir globalmente o perfil a uma instituição. Uma preferência principal por perfil, escolhida pela família entre vínculos ativos, resolve somente ajuda geral. Adicionar vínculo ou trocar principal não encerra os demais nem suas licenças. Irmãos podem ter vínculos/principais diferentes; contas profissionais também podem ter vários vínculos. O programa de preço é da família, único por competência e independente da preferência individual, sem contar irmãos/vínculos como duas famílias. Replay e reconciliação comparam versão do vínculo e não reativam matrícula encerrada.

## 3. Pedagogia, bibliotecas e execução

| Método/caminho alvo | Entrada/saída | Regra |
|---|---|---|
| GET `/members/activity-libraries` | Biblioteca/audiência/filtros → acervo publicado e acessível atual | Licença familiar cobre todo o catálogo familiar da biblioteca e adições na vigência; guia reservado exige papel/contexto |
| GET `/members/activities/:id/revisions/:revisionId` | Ficha por papel | Guia profissional exige contexto atual |
| POST/PATCH `/members/admin/activity-drafts` | Documento/revisão esperada → rascunho | Editor de conteúdo; histórico de alterações |
| POST `/members/admin/activity-drafts/:id/reviews` | Etapa, checklist, parecer → revisão | Revisor autorizado; autoria e aprovação rastreadas |
| POST `/members/admin/activity-drafts/:id/publish` | Pareceres/expectedVersion → revisão imutável | Todos os gates editoriais |
| POST `/members/admin/activity-revisions/:id/withdraw` | Motivo/impacto → retirada | Operação de segurança/editorial distinta |
| POST/GET `/institutions/:id/classes` | Turma/período → turma/lista | Coordenador ou professor conforme escopo |
| PUT `/institutions/:id/classes/:classId/members` | Delta de participantes/version → resultado | Não reescrever histórico de participação |
| POST `/institutions/:id/assignments` | ContentRef, destinatários, variante, prazo → rascunho | Autor pode atribuir àqueles destinatários |
| POST `/institutions/:id/assignments/:assignmentId/publish` | Versão → destinatários fixados | Validar conteúdo/licença no publish e no start |
| GET `/institutions/:id/assignments/:assignmentId/report` | Recorte paginado → fatos permitidos | Revalidar relação atual por destinatário |
| POST/PATCH `/institutions/:id/support-plans` | Metas/itens/apoios/revisão → plano | Profissional designado; sem campo diagnóstico |
| POST `/members/activity-attempts` | Revisão/variante/origem referenciada → tentativa | Servidor resolve licença e destinatário |
| GET `/members/activity-attempts/:id` | Tentativa/player normalizado | Proprietário ou recorte de mediação permitido |
| POST `/members/activity-attempts/:id/runtime-authorizations` | Operação/projeto/revisão/hash → decisão curta | Fonte atual + baseline admitido |
| POST `/members/activity-attempts/:id/verifications` | Objetivos/revisão salva → operação/resultados | Sem resultado aprovado enviado pelo browser |
| POST `/members/activity-attempts/:id/participation-records` | Etapa, fonte, ajuda/relato → evidência | Ator real; declaração distinta de check técnico |
| POST `/members/activity-attempts/:id/complete` | Versão → decisão de conclusão | Conferência das etapas daquela variante |
| POST `/members/activity-attempts/:id/restarts` | Motivo → nova tentativa | Não apagar a anterior |
| POST `/members/activity-attempts/:id/variant-successors` | Variante/motivo → tentativa sucessora | Novo baseline; aproveitamento explícito de evidências compatíveis |
| POST `/members/assignment-variations/:recipientId/responses` | Rubrica/revisão e resposta → evidência | Contexto da atribuição; sem nova conclusão global da Jornada |
| POST `/members/shared-learning-sessions` | Sessão/participantes autorizados → projeto compartilhado | Tentativa individual por participante; operador e contribuição identificados |
| POST `/members/activity-attempts/:id/exports` | Formato permitido → job privado | Expiração/publicação não confundidas |
| POST `/members/journey-executions` | Referência de abertura própria ou destinatário de atribuição → execução canônica | Servidor valida origem/perfil/publicação e fixa `executionId`; não infere instituição pelo pagador ou pela principal |
| GET `/members/journey-executions/:executionId` | Execução/player autorizado → DTO contextual | Revalidar origem, relação atual, licença, política e eventual continuidade; sem dados de outra execução |
| POST `/members/project-import-proposals` | Projeto/revisão de origem e seletor de destino → `ProjectImportProposal` | Members resolve perfil/contexto de destino e direito de propor; fixa snapshot/hash da origem e prazo de 24 horas, sem conceder leitura cruzada |
| GET `/members/project-import-proposals/:proposalId` | Proposta → prévia autorizada e estado | Recorte por papel; não revela destino, origem ou dados de outro contexto a quem não está autorizado |
| POST `/members/project-import-proposals/:proposalId/decisions` | `approve` ou `decline`, com versão → decisão/prova | Responsável familiar autorizado ao perfil e à finalidade; criança ou profissional não fabrica aprovação familiar |
| POST `/members/project-import-proposals/:proposalId/revoke` | Versão → revogação antes do consumo | Responsável autorizado; disputa com início do consumo tem decisão atômica e resultado consultável |
| GET `/members/project-import-proposals/:proposalId/operations/:operationId` | Operação → estado/resultado permitido | Revalidar autorização atual e entregar somente referências do contexto permitido |

Criações continuam usando o protocolo existente de reserva/upload/commit; ampliá-lo com referência contextual, sem permitir que o cliente escolha outro owner. O exemplo completo de uso é: professor publica atribuição → aluno solicita tentativa → Members admite baseline → editor salva revisão → servidor verifica revisão confirmada → mediador registra partida → Members conclui → Institutions recebe evento e atualiza projeção. Cada etapa consulta o mesmo `attemptId`.

Curso da Jornada também precisa de execução contextual, inclusive na primeira atribuição e sem variação adicional. `LearningContext.journey` contém `executionId` e origem discriminada: `self_directed` com perfil próprio, ou `course_assignment` com instituição, atribuição, destinatário e revisão publicada do curso. O servidor resolve a referência permitida e persiste sua origem; corpo do navegador e assinatura pagadora não criam autoridade. Abrir a mesma aula por iniciativa própria, pela escola e pela clínica gera execuções/projetos isolados, mantendo conclusão global deduplicada do curso. Não reutilizar o projeto doméstico numa atribuição por coincidência de `lessonId`/`blockId`; importação exige ato explícito e recorte autorizado.

Runtime, assistência/IA, HelpThread, salvamento, verificação e exportação recebem a referência da execução e consultam sua origem atual. Não aceitar apenas curso/bloco ou trocar o contexto de uma execução para contornar política etária, expiração ou leitura do mediador. A principal de ajuda não substitui a origem da atribuição e o pagador não decide qual política escolar aplicar. Em leitura institucional, entregar somente execução/evidência daquele contexto; graça da criança não reabre leitura profissional encerrada.

Importação explícita segue `proposed → approved → consuming → consumed`, com saídas `declined|expired|revoked` antes do consumo. A proposta dura 24 horas para aprovação e início do uso; aprovação não renova esse prazo. ID, prova de decisão e registro idempotente do consumo são duráveis. Members verifica no servidor projeto/revisão de origem, snapshot/hash, ator real, responsável, finalidade, seletor de destino e consentimento aplicável; a prévia não amplia acesso a projeto ou instituição. Mudança da origem, do destino ou da finalidade exige nova proposta, sem reaproveitar aceite anterior.

`StartAttemptCommand.importProposalId` e a abertura de `JourneyExecution` com `importProposalId` opcional referenciam essa mesma operação de consumo. Antes de iniciar, revalidar prazo, aprovação, relações atuais, revisão/hash e direito de copiar para o alvo; a proposta não concede licença para o conteúdo de destino. Transição para `consuming`, reserva do alvo e chave de consumo por proposta/alvo têm decisão atômica: dois comandos concorrentes não criam duas cópias; replay retorna o mesmo alvo/operação. Revogação ou expiração vencedora impede o consumo. Efeitos entre banco e armazenamento usam operação durável, com retomada ou compensação das cópias/reservas incompletas; não publicar referência de projeto parcialmente copiado nem marcar `consumed` antes da confirmação. Consulta/reconciliação não revela a origem a profissional sem autorização. A cópia preserva proveniência e contribuição, sem alterar o projeto fonte, trocar sua autoria ou contabilizar importação como construção nova da criança.

Base escolar/institucional libera todos os cursos da Jornada da audiência e suas ferramentas dentro da aula, inclusive no player doméstico autorizado; não exige uma atribuição para transformar cada curso incluído em novo direito. Seleção do professor define o que acompanha, sem abrir criação livre fora da aula ou uso doméstico geral ao profissional. Biblioteca é adicional por fonte: descoberta acompanha o acervo atual, mas atribuição/tentativa fixa revisão/variante/assets/runtime. Avatar/quarto são nativos do perfil admitido, sem SKU/grant de compra, inclusive no provisório e avulso; controles e estado do perfil continuam obrigatórios.

## 4. Comércio e dispositivos

| Método/caminho alvo | Resultado esperado |
|---|---|
| GET `/members/family-access` | `familyId`, fontes, alocações/perfis permitidos, validade e ações; sem `fullPlan` mágico |
| PUT `/members/licenses/:id/profile-allocations` | Alocação versionada com capacidade transacional |
| POST `/commerce/family-plan-quotes` | Cotação de mudança/componentes; valor e aniversário |
| POST `/commerce/family-plan-changes` | Operação durável com cotação aceita |
| POST `/commerce/library-orders` | Biblioteca/audiência, período, família/perfis → pedido independente e snapshot; acervo familiar total, sem seis itens fixos |
| POST `/payments/:id/refund-operations` | Operação/saldo reservado, nunca recibo antecipado |
| GET `/payments/refund-operations/:operationId` | Estado e comprovante quando confirmado |
| POST `/institutions/:id/contracts` | Contrato/revisão e aceite rastreável |
| POST `/institutions/:id/contracts/:contractId/amendments` | Expansão/alteração com data efetiva |
| GET `/institutions/:id/invoices` | Demonstrativos e pagamentos permitidos ao financeiro |
| POST `/institutions/admin/billing-closures` | Fechamento por competência/contrato, idempotente |
| POST `/members/admin/scholarship-programs` e POST `/members/admin/scholarship-awards` | Programa SZ ou patrocinado, reserva de orçamento e concessão canônica Members |
| POST `/institutions/:id/scholarship-sponsorships` | Pedido autorizado de patrocínio para o programa Members, sem duplicar orçamento/grant |
| POST `/auth/institution-devices` | Registro por adulto autorizado, credencial protegida |
| POST `/auth/institution-study-sessions` | Perfil/crachá, dispositivo e janela → sessão restrita |
| DELETE `/auth/institution-study-sessions/current` | Encerramento e limpeza do contexto infantil |

Criação e aditivos de contrato institucional usam as rotas acima como única superfície de contratação; não criar segundo endpoint de cobrança para a mesma alteração. Validar condições, vigência, reserva, ocupações, mínimos e elegibilidade tanto na cotação/aceite inicial quanto antes do efeito confirmado, fixando versões e instante de corte do capítulo04. Fechamento considera cobertura familiar paga e confirmada no corte: compra pendente e dias de carência não comprovam período pago. Aditivo ou confirmação tardia não reescreve fechamento concluído; produz ajuste rastreável na competência aplicável, sem duplicar licença, linha faturável ou concessão. A operação informa estado pendente quando faltar confirmação, preservando a retomada idempotente.

Nomes finais devem respeitar as convenções existentes do Gateway. Registrar consumidores, upstreams, transformações e caminhos Kids de forma explícita. Não liberar `/institutions/*` para criança por wildcard. Frontends chamam BFF/Gateway; não recebem segredo S2S nem chamam o banco institucional.

Comprador institucional usa grant de pacote cujo beneficiário é a instituição, combinado à delegação atual da conta adulta. Não exigir plano infantil/familiar para acessar o painel de organização. Inscrição da criança, por sua vez, exige fonte educacional compatível com a publicação selecionada; pacote organizador não a substitui. Ingresso oficial Sistema Zero já contém uso local da fonte/ferramentas na sua participação, sem plano base. Preços e capacidades de bibliotecas/pacotes vêm do capítulo09 e do snapshot; nenhuma dessas compras cria moedas, progresso ou acesso global por inferência.

### 4A. Oficinas, consentimentos e mídia

| Método/caminho alvo | Entrada/saída | Autorização/invariante |
|---|---|---|
| POST `/institutions/:id/educator-delegations` e DELETE `/institutions/:id/educator-delegations/:delegationId` | Concessão/revogação versionada → delegação/operação | Coordenador no escopo; ações/unidade/turma/modalidade explícitas, sem papel global de staff |
| GET `/institutions/:id/workshop-content` | Fontes publicadas/compatibilidade → opções | Seleção no pacote; sem editor de conteúdo ou guia de outro papel |
| POST/PATCH `/institutions/:id/workshop-offerings` | Publicações/modalidade/formato/capabilities/capacidade/logística/versão → oferta institucional | Delegação `select_content`; limites atuais do contrato/qualificação; não aceita blocos editáveis ou galeria arbitrária |
| POST `/institutions/:id/workshop-schedules` e POST `/institutions/:id/workshop-schedules/:scheduleId/reschedule` | Seleção/formato/datas/participantes → operação Members/live | Delegação `schedule`, pacote e preflight; presencial40, classroom40 ou guided_group8 conforme contrato; Members é autoridade de reserva |
| POST `/members/institution-workshops/occurrences/:occurrenceId/start` | Versão/operationId → início | Delegação `conduct`, pacote, participantes licenciados e modalidade; presencial sem mídia |
| GET `/members/institution-workshops/occurrences/:occurrenceId/room` | Sala/estado → DTO por papel | Relação atual por ocorrência; sem roster/material de outro contexto |
| GET `/members/official-workshop-offerings` | Ofertas/datas → condição comercial e formação | Catálogo público sem roster; mostra mínimo, cutoff, capacidade, direitos e total |
| POST `/commerce/official-workshop-seat-reservations` | Oferta/encontros/perfil → reserva temporária/pedido | Guardião atual; Members confirma capacidade; pagamento não confirma sozinho a turma |
| POST `/commerce/official-workshop-group-bookings` | Oferta/ocorrência/capacidade do grupo → reserva/pedido com snapshot próprio | Comprador financia o grupo exclusivo; não precisa ser guardião dos convidados; Members é autoridade do grupo e das vagas, até oito participantes online |
| GET `/members/official-workshop-group-bookings/:groupId` | Grupo → estado, vagas/convites e recorte financeiro autorizado | Pagador vê sua compra e ocupação mínima necessária; sem documentos, provas de guarda, consentimentos ou projetos dos convidados |
| POST `/members/official-workshop-group-bookings/:groupId/invitations` | Vaga/destinatário/prazo → convite opaco | Comprador financeiro autorizado; prazo e capacidade resolvidos no servidor, sem cadastrar criança alheia ou atribuir guarda |
| POST `/members/official-workshop-group-invitations/accept` | Token opaco e perfil próprio escolhido → participação/operação | Guardião atual usa admissão Auth existente; fonte local do grupo, sem plano adicional, conta fictícia ou duplicação de perfil/participação |
| POST `/members/official-workshop-group-invitations/:invitationId/revoke` | Versão/motivo → revogação/operação | Comprador autorizado revoga convite pendente; vínculo já aprovado exige encerramento rastreável somente da participação derivada, conforme política, sem revogar guarda ou outras fontes |
| POST `/members/admin/workshop-occurrences/:occurrenceId/confirm` e POST `/members/admin/workshop-occurrences/:occurrenceId/cancel` | Versão/razão → operação de confirmação/cancelamento | Equipe autorizada; aplica mínimo/cutoff do capítulo08 e trata participantes/recursos/reembolso |
| GET/PUT `/members/workshop-occurrences/:occurrenceId/recording-policy` | Finalidade/cena/tracks/audiência/prazos/versão → política | Ator com ação própria de gerir captação; pacote/capacidade não equivale a consentimento Auth |
| POST `/members/workshop-occurrences/:occurrenceId/media-authorizations` | Ação/papel/dispositivo → autorização curta por track/capability | Identidade/relação atual, formato, capacidade, turno e decisões Auth; presencial nega mídia; sem token genérico do provedor |
| POST `/members/workshop-occurrences/:occurrenceId/hand-raises` e DELETE `/members/workshop-occurrences/:occurrenceId/hand-raises/current` | Pedido/retirada da mão → fila versionada | Aluno participante atual, sem publicar áudio por inserir pedido ou ver dados de outra turma |
| POST `/members/workshop-occurrences/:occurrenceId/speaking-turns` e DELETE `/members/workshop-occurrences/:occurrenceId/speaking-turns/:turnId` | Participante/janela/versão → concessão ou revogação | Educador autorizado; janela curta com limite no servidor, uma vez por turno e confirmação de revogação SFU |
| POST `/members/workshop-occurrences/:occurrenceId/recording-commands` | `prepare`, `start`, `pause`, `resume`, `stop` ou `withdraw`, com versão → operação | Ação de captação específica e decisões atuais; recorder confirma efeito, não apenas recebimento |
| POST `/members/workshop-occurrences/:occurrenceId/recording-reviews` | Parecer/versão → revisão | `review_recording` atual no próprio contexto ou equipe autorizada; não concede publicação por inferência |
| POST `/members/workshop-occurrences/:occurrenceId/recording-publications` | Audiência/prazo/parecer/versão → publicação | Permissão explícita distinta de conduzir/revisar; revisão aprovada e decisões válidas |
| GET `/members/workshop-occurrences/:occurrenceId/recording` | Replay/estado autorizado | Revalidar audiência/fonte/consentimentos; entrega por requisição/segmento ou token revogável |
| GET `/members/media-revocations/:operationId` | Estado/recibo mínimo → operação | Solicitante ou operador autorizado ao contexto; não revela roster/canais de outro owner |

Rotas oficiais de condução existentes continuam sob autoridade da equipe Sistema Zero; não são convertidas em rotas de instituição fictícia. Offerings e eventos transportam owner discriminado `platform|institution`; todo caminho com `:id` verifica seu owner. Solicitação institucional de agenda não é segundo escritor de disponibilidade. Oficinas oficiais têm estado comercial `forming → confirmed → in_progress → completed`, com cancelamento/reposição próprios e decisão padrão 72 horas antes da ocorrência; participante pago pode aguardar confirmação coletiva, conforme capítulo08. Cutoff, reembolso e reposição usam operações duráveis e visíveis, não insert manual.

Grupo exclusivo é uma compra de capacidade para a ocorrência, não uma compra por convidado. Valor, vagas e prazos vêm da oferta/snapshot do grupo no capítulo04; aceitar convite não gera nova cobrança do preço integral nem exige plano familiar. A confirmação do grupo depende de seu financiamento e da reserva/condições operacionais da oferta, sem exigir seis compradores independentes ou formação de turma aberta. O comprador pode incluir sua própria família e convidados pelo mesmo fluxo de aceite: cada guardião seleciona o perfil que representa e decide os consentimentos de seu filho; pagar o grupo não concede essa autoridade sobre os demais. Members controla vagas, prazo, consumo único do convite e unicidade da criança por ocorrência, inclusive em corridas, reenvio e sobreposição com ingresso próprio. Convites usam admissão Auth existente e respostas mínimas, sem revelar se uma criança alheia já possui conta.

Revogação de convite, aceite e expiração disputam a mesma vaga de forma atômica e idempotente. Se o aceite já produziu participação, encerrar somente a fonte/participação derivada por operação durável, com autorização e política atuais, preservando histórico, projetos e fontes independentes; não apresentar convite consumido como se nunca tivesse sido aceito. Desistência ou retirada de convidado não cancela os outros participantes nem reembolsa automaticamente o grupo inteiro. Cancelamento financeiro do grupo cabe ao comprador financeiro, segundo capítulo04, com efeitos por fonte confirmados e consulta de operação; guardião continua podendo retirar seu próprio filho e seus consentimentos sem cancelar a compra dos demais.

### Formatos institucionais e capacidade ativa

| Modalidade/formato | Capacidade suportada | Experiência de condução |
|---|---|---|
| Presencial institucional | Até 40 alunos, conforme contrato; tablet como aparelho principal | Professor presente, atividades e salvamento; sem transmissão/câmera/microfone ou gravação |
| Online institucional `classroom` | Até 40 alunos, padrão escolar após qualificação | Palco docente único, câmera do aluno desligada por padrão, mão levantada/fila e áudio em janelas curtas concedidas |
| Online institucional `guided_group` | Até oito alunos, formato próprio contratado | Grupo guiado com capacidades de interação e mídia declaradas; não reduz o classroom escolar a oito |
| Online oficial Sistema Zero | Até oito participantes, segundo sua oferta própria | Educador e ingresso próprios; não herda capacidade40 do pacote institucional |
| Presencial oficial Sistema Zero | Até 20 participantes, segundo sua oferta própria | Educador e ingresso próprios; limite distinto do presencial institucional40 |

Quarenta alunos presenciais e o classroom online de 40 compõem o produto final a qualificar e suportar antes de anunciar, sem etapa comercial de piloto. Modalidade/formato, participantes, educadores, salas simultâneas, capabilities e orçamento de mídia constam da oferta e snapshot e são resolvidos no servidor na reserva, no início e durante a operação. O browser não aumenta lotação nem transforma `guided_group`/oficial em classroom por parâmetro. Capacidade de licença e capacidade de execução são cumulativas; o servidor só admite o que contrato e qualificação permitem.

No classroom, um único palco principal mostra o educador/apresentação; até quatro educadores autorizados podem conduzir/moderar conforme designação, sem virar quatro palcos concorrentes. Aluno entra com câmera e publicação de microfone desligadas; levantar a mão apenas insere pedido na fila. Educador concede um turno de áudio de cada vez, com deadline curto imposto pelo servidor, revogável antes do fim. Fim do turno, saída, perda da identidade ou revogação encerra a permissão e a publicação no SFU; reconectar não renova o turno. Não montar galeria de 40 câmeras ou deixar microfones abertos por padrão. Eventual capacidade adicional de vídeo de aluno depende de política/capability específica e autorização; não é inferida do formato ou da câmera física.

Associar cada entrada, publicação, assinatura e reconexão à identidade/dispositivo, ocorrência, owner, vínculo/participação, papel e versão atuais. Autorizar/atualizar tracks consulta o estado canônico de supervisão e turno, não nomes/IDs fornecidos pelo cliente. Negar publicação/assinatura fora das capabilities mesmo se o navegador chamar o provedor diretamente; limitar credencial emitida às operações admitidas. Reduzir a carga no cliente por assinatura do palco e tracks necessários, sem tratar câmera desligada como custo de mídia zero. A fila e o roster mostram apenas o recorte permitido daquela ocorrência.

Online prioriza computador e funciona em tablets qualificados, sem prometer autoria em binding incompatível; presencial prioriza tablet. Alterar orientação, suspender app ou trocar de rede não muda owner, capacidade ou permissão de mídia. Ajuda, editor, fila e ações de salvar precisam continuar utilizáveis sem a transmissão cobrir controles, conforme capítulo08.

Auth é a fonte da decisão familiar por finalidade/perfil/contexto; o comando de consentimento do §2 aceita ou retira mídia/gravação independentemente de ter comprado ingresso. Members/live resolve decisão vigente antes de captar/retomar e em mudança de participantes, registra recibo/versionamento e executa o plano. Negativa não impede aula: excluir tracks/cena dessa pessoa ou conduzir sem gravação; sem garantia técnica, não captar. Não reutilizar consentimento de voz ou publicação social como autorização de câmera/gravação.

Captação segue `disabled|awaiting_permissions|ready|recording|paused|processing|review|published|withdrawn|purged`. Só recibo confirmado do recorder permite exibir `recording`, `paused` ou término efetivo; estado desconhecido gera reconciliação e nega novos efeitos inseguros. Conduzir não implica poder captar/publicar; delegação de gravação/revisão/publicação tem ações distintas e nunca autoridade parental. Bruto até 30 dias, revisão em sete dias e replay padrão até 30 dias da publicação aprovada seguem a política do capítulo08; prazo de gravação não se confunde com os 90 dias de exportação do projeto.

Revogação de guardião, vínculo, participação ou delegação produz negativa canônica antes da confirmação ao usuário para novas operações. Members/live aciona o mecanismo existente `onPermissionsChanged`, retira sessões SFU/tracks/subscriptions, encerra leases com checkpoint e pausa/interrompe recorder afetado. A operação derivada fica `revoking → confirmed|needs_reconciliation`, com versão, recibo e retry. Meta normal de confirmação de mídia até cinco segundos, a demonstrar em homologação; falha não autoriza continuar silenciosamente e pode exigir fechar a sala para proteção. JWT curto ou expiração não são recibo de desconexão. Bytes já baixados não podem ser desobtidos; retirada corta novos acessos e aciona revisão/recuperação dos destinatários conforme a finalidade.

## 5. Eventos e consistência

Envelope obrigatório: `eventId`, `type`, `schemaVersion`, `aggregateId`, `aggregateVersion`, `occurredAt`, `correlationId`, `causationId` e payload mínimo. Eventos são fatos confirmados, não desejos. Inbox por consumidor/evento; mesma versão do agregado não reaplica efeito. Reordenação é detectada e reconciliada com o dono canônico.

| Evento | Emissor → consumidores | Efeito |
|---|---|---|
| `profile.custody.claimed.v1` | Auth → Institutions/Members | Reindexar relação familiar; manter perfil/projetos |
| `family.membership.changed.v1` | Auth → Members/projeções | Revalidar administração familiar/alocações permitidas, preservando grants da família e pagador histórico |
| `profile.consent.changed.v1` | Auth → Institutions/Members/Hub | Invalidar autorização da finalidade/contexto; derivar corte de mídia/publicação e projetar decisão familiar |
| `institution.membership.revoked.v1` | Auth → consumidores institucionais | Invalidar projeções/sessões; consulta sensível já exige fonte atual |
| `profile.principal_affiliation.changed.v1` | Auth → Institutions/projeções de atendimento | Atualizar preferência principal de ajuda geral entre vínculos ativos, sem encerrar outras matrículas/licenças ou compartilhar histórico |
| `institution.enrollment.activation_requested.v1` | Institutions → Auth/Members | Solicitação durável de vínculo/licença enquanto `activating` |
| `institution.enrollment.activated.v1` | Institutions → projeções/Messaging | Fato confirmado após vínculo, licença e autorizações obrigatórias |
| `institution.enrollment.ended.v1` | Institutions → Auth/Members/Hub | Retirar acompanhamento; abrir continuidade da criança |
| `assignment.published.v1` | Institutions → Members/Messaging | Indexar destinatários e notificar sem duplicação |
| `activity.attempt.completed.v1` | Members → Institutions/projeções | Atualizar tarefa e prática; sem prêmio global implícito |
| `order.fulfillment.requested.v2` | Funnel → Members | Conceder snapshot comprado por operação |
| `order.component_funding.confirmed.v1` | Funnel/coordenação do pedido → Members/Fiscal | Alocações liquidadas e financiamento integral do componente, inclusive 100% crédito, disparam concessão e obrigação fiscal correlacionadas; nenhum `payment.paid` fictício |
| `commercial.component_adjustment.confirmed.v1` | Dono da operação comercial → Fiscal/Payments/Members | Reconciliar ajuste de origem/destino e obrigações mesmo sem refund bancário; snapshot anterior e pagadores preservados |
| `license.activated.v1` | Members → Funnel/Messaging | Confirmar entrega e orientar escolha de perfis |
| `payment.refund.confirmed.v2` | Payments → Funnel/Fiscal | Registrar devolução parcial/integral confirmada |
| `commercial.cancellation.requested.v1` | Funnel → Members/Payments | Encerrar componentes indicados e iniciar devolução vinculada, com confirmações separadas |
| `institution.invoice.closed.v1` | Institutions → Payments/Fiscal | Criar cobrança/fila fiscal única |
| `content.revision.withdrawn.v1` | Members → projeções/Messaging | Parar novos inícios e aplicar plano de impacto |
| `workshop.delegation.revoked.v1` | Institutions → Auth/Members/live | Bloquear novas operações e executar corte confirmado dos canais/leases daquela autoridade |
| `workshop.scheduled.v1` / `workshop.rescheduled.v1` | Members/live → Institutions/projeções | Fato de reserva/ocorrência canônica com owner discriminado; não criar tenant para owner plataforma |
| `workshop.recording.state_changed.v1` | Members/live → projeções/operação | Estado confirmado/política/recibo, sem segredo de mídia ou imagem infantil no payload |
| `workshop.media_revocation.confirmed.v1` | Members/live → solicitante/projeções | Confirmar efeitos externos da revogação por operação/versão; falha permanece em reconciliação |

Na solicitação de ativação, licenças e vínculos são pedidos aos donos por comandos duráveis: só emitir o fato `activated` depois dos resultados obrigatórios. Falha transitória mantém `activating`; recusa definitiva cancela as concessões daquela operação, sem tocar direitos independentes. Encerramento concorrente vence a ativação pendente pela versão do agregado; confirmação tardia provoca revogação compensatória. Inversão de eventos não pode ressuscitar um vínculo encerrado. Comparar versão/data efetiva e estado final, não somente "última mensagem recebida".

Ativação/encerramento usa versão do vínculo e operação estável; seleção de principal usa `expectedPreferenceVersion` separado. Auth valida atomicamente que o vínculo escolhido ainda está ativo e impede duplicidade somente no par perfil/instituição. Encerrar a principal limpa a preferência e marca `needs_selection`, sem encerrar outros vínculos ou escolher programa comercial. Com vários ativos e sem escolha, rascunho/caso geral fica `route_pending`, privado à família até seleção; não é entregue a coordenação aleatória nem ao Sistema Zero. Com um ativo, sugerir/confirmar conforme a regra aceita; após destino definido, coordenação supre falta de docente. Licença preparada não permite leitura antes dos gates; falha é reconciliada por origem, sem revogar fonte independente ou ressuscitar vínculo encerrado. Graça da criança e arquivo escolar não devolvem autoridade ao ex-profissional.

Outbox grava junto da mudança local. Worker usa lease/fencing ou `SKIP LOCKED`, backoff com jitter e dead-letter inspecionável. Entrega é pelo menos uma vez; o efeito é deduplicado pelo destinatário. Não prometer exactly-once entre HTTP, banco e provedor financeiro.

Financiamento é comprovado pelo ledger do Payments. Funnel emite o fato de financiamento integral do componente somente após confirmar suas alocações, inclusive crédito, e usa essa mesma prova no fulfillment. `order.fulfillment.requested.v2` carrega os componentes financiados; os dois gatilhos convergem à mesma operação de concessão, com unicidade por pedido/componente/geração, sem duplicar licença por eventos diferentes. Fiscal consome a chave comercial e as alocações, não a existência de um débito externo. Ajuste sem dinheiro bancário também exige reconciliação fiscal conforme capítulo04.

Quota de oficina é identificada por componente contratado, unidade operacional real, modalidade/formato e período. Reserva/consumo/liberação apontam esse escopo; encontros extras acrescentam saldo somente ali, com origem comprovada. Renovação não transporta saldo implicitamente e reagendamento entre períodos exige reposição autorizada, sem consumir duas quotas ou mudar o preço aceito. Pacote com duas modalidades contém linhas e quotas distintas, não um array de modos com saldo indistinto.

`InstitutionStaffGrant` é a permissão atual da equipe no escopo, inclusive `support_escalate`, independente de comprar pacote de oficina. `EducatorDelegation` delimita condução e funções específicas de oficina; `manage_recording`, `review_recording` e `publish_recording` são ações separadas. Conduzir não concede as demais, e nenhuma delas equivale a consentimento parental.

No classroom, `WorkshopFloorGrant` limita uma fala infantil por ocorrência e conexão autenticada. O servidor impõe prazo curto na política, expira/revoga no SFU e só concede o próximo turno após o corte confirmado do anterior; revogação inconclusiva preserva a aula com microfones fechados. Cada perfil tem uma conexão de mídia efetiva por ocorrência, com retomada que encerra a anterior, sem duplicar vaga ou orçamento. Formato vem do offering verificado em `WorkshopPresentation`, não de seletor arbitrário do aluno.

## 6. Jobs obrigatórios

| Job | Frequência alvo inicial | Dedupe/recuperação |
|---|---|---|
| Admissão de perfil e ativação de matrícula | A cada minuto | OperationId; detectar órfão entre serviços |
| Outbox/inbox/entregas | Contínuo ou polling curto existente | EventId/consumer e versão |
| Licenças/continuidade | Horário + validade verificada no request | Fonte/período; atraso do job não prolonga direito |
| Revogação de mídia/recorder/leases | Contínuo, com reconciliação curta | Operação/versão/recibo; indisponibilidade não ressuscita permissão |
| Formação/cutoff de oficinas oficiais | Agendado por ocorrência + retomada | Reserva/pagamento confirmado e decisão única de formar/cancelar; padrão 72 horas antes |
| Revisão/purga de gravações | Diário e por prazo confirmado | Bruto/revisado/replay separados; bloquear publicação sem parecer/consentimento vigente |
| Atribuição e transferência de atendimento | Na mudança de vínculo/designação e retomada periódica | Thread/versão de rota; retirar ex-responsável antes de transferir, com fallback institucional e sem salto automático ao Sistema Zero |
| Fechamento de vagas | Dia 1 + retomada diária | Contrato/competência únicos |
| Demonstrativo/cobrança | Até dia 3; reconciliação diária | InvoiceId/chargeOperationId |
| Renovação/cancelamento/carência | Diário e antes do débito | Ciclo/contrato/ação |
| Estornos desconhecidos e fiscal | Conforme provedor; varredura diária | Operação externa comprovada antes de repetir |
| Lembretes de fim | Dias 15 e 3 anteriores | Licença/fim/template/versão |
| Purga/anonimização | Diário, após retenção e bloqueios legais | Categoria/data e relatório verificável |
| Limpeza de uploads órfãos | Política atual de armazenamento | Nunca remover blob referenciado por revisão/evidência válida |

Operador pode consultar, retomar e justificar uma operação, sem editar banco por SQL ad hoc como rotina. Toda intervenção registra antes/depois, ator e motivo. Fila morta não é abandono silencioso.

## 7. Interfaces a entregar

| Público | Telas e estados essenciais |
|---|---|
| Equipe interna | Instituições, contratos, capacidade, bolsas, conteúdo/revisão, filas operacionais, permissões, auditoria e suporte |
| Família | Família durável/membros, perfis cobertos, guardiões, pedidos/decisões de vínculo, bibliotecas, consentimentos, Mapa, conversa com responsável institucional ou atendimento avulso elegível, cancelamento e canais de exceção |
| Criança | Avatar/quarto nativos, Jornada incluída, ferramentas locais, Mural/Clube local autorizado, atividades/biblioteca licenciada, projeto/ajuda, partida, retomada e salvamento |
| Professor | Turmas, prévia/guia, atribuições, apoios, aula, relatório, fila das suas dúvidas e escalonamento autorizado ao Sistema Zero |
| Profissional | Crianças designadas, plano combinado adulto-adulto, atividade/sessão, conversa pedagógica visível ao responsável e fila de ajuda do próprio contexto |
| Coordenação | Equipe/substituição, calendário, percurso, acesso/bilhetes, relatórios, formação, atribuição de atendimentos sem responsável e escalonamento autorizado |
| Financeiro institucional | Contrato/reserva, fechamento, contestação, Pix, nota e comprovantes |

Todas as telas distinguem vazio, carregando, falha temporária, falta de direito, licença expirada, operação pendente e dado já encerrado. Falha de backend não exibe upsell. Mostrar contexto e destinatário antes de atribuir/publicar; confirmação de ação em lote inclui contagem e escopo.

Interfaces compartilhadas ficam no member-shell/UI; Community e Kids exportam rotas finas com audiência apropriada. Presencial prioriza tablet, depois computador e celular. Gravado e online priorizam computador, com adaptação para tablet/celular. Qualificar autoria, toque, controles do jogo, teclado virtual e salvamento nos dispositivos anunciados, conforme capítulo08. Navegação por teclado, foco visível, labels, contraste e ausência de dependência exclusiva de cor.

## 8. Suporte, recados e moderação por contexto

### 8.1. Quem atende a conversa normal

O roteamento normal respeita origem e perfil: tarefa/atividade/oficina vai ao seu responsável atual; ajuda geral de perfil com qualquer vínculo ativo vai à instituição principal escolhida pela família. Sem nenhum vínculo ativo, a ajuda geral vai ao Sistema Zero. Pagar R$97 direto, parceria familiar, biblioteca, jogo ou ingresso avulso não altera essa regra nem abre um segundo chat comum. Irmãos podem ter principais diferentes. O servidor verifica a origem/perfil; selecionar outro perfil não autoriza enviar dados da criança vinculada como se fossem do irmão avulso. Cobrança, privacidade e segurança mantêm canais próprios.

| Caso | Primeira linha | Regra de continuidade |
|---|---|---|
| Dúvida sobre aula, tarefa ou tentativa institucional | Professor/profissional responsável atual daquela origem | Preservar owner; a principal de ajuda geral não herda a tarefa de outra instituição |
| Biblioteca familiar, Jornada própria ou criação doméstica sem educador designado | Ajuda geral: principal entre vínculos ativos; sem vínculo, Sistema Zero | Compartilhamento mínimo opcional; não concede guia/catálogo profissional nem impõe compra institucional da biblioteca |
| Dúvida da oficina oficial Sistema Zero | Educador responsável pela ocorrência oficial | Canal pedagógico daquela oficina; não abre conversa genérica irrestrita com a equipe |
| Dúvida geral de perfil com vínculo ativo | Professor/profissional da instituição principal escolhida | Sem responsável, coordenação da principal; principal encerrada exige nova escolha entre vínculos ativos |
| Conversa normal de perfil sem instituição ativa | Atendimento Sistema Zero | Escopo desse perfil; não concede a instituição do irmão acesso à conversa |
| Gestão/profissional institucional precisa de apoio da plataforma | Canal institucional Sistema Zero, com `support_escalate` concedido | Caso derivado com dados mínimos e retorno ao responsável institucional |
| Cobrança, cancelamento ou direito comercial | Canal financeiro/comercial competente do pagador/contrato | Família pode usar canal próprio sem passar pelo professor; escola não recebe seu financeiro |
| Privacidade, acesso/correção/exclusão de dados | Canal próprio de privacidade | Verificação proporcional e recorte por dono/finalidade; não expor o pedido a qualquer docente |
| Denúncia, abuso ou segurança | Canal protegido de segurança/moderação da plataforma ou agente independente autorizado | Não entregar conteúdo/identidade do relato à pessoa denunciada |

Principal de ajuda é preferência individual entre vínculos ativos, distinta de responsável familiar, contato financeiro, programa de preço e autor da tarefa. Não amplia leitura de outro contexto. Com destino já definido e sem docente, sua coordenação organiza substituição. Principal encerrada exige nova escolha: com vários ativos, manter caso/rascunho `route_pending` somente na audiência familiar até a seleção; não há instituição destinatária nem transmissão nessa etapa. Com um ativo, sugerir o destino e obter confirmação ou aplicar apenas regra automática já expressamente aceita. Isso não dispensa validação atual. Não escolher instituição aleatória, fazer broadcast ou usar o Sistema Zero enquanto existir vínculo; somente ausência de todos torna o perfil avulso para ajuda geral.

Biblioteca familiar e Jornada por iniciativa própria não ganham professor de uma instituição por mera matrícula. Sem mediador da origem, a pergunta segue a regra de ajuda geral acima. A família escolhe se compartilha trecho/artefato pertinente, com finalidade e audiência específicas. A principal pode responder no escopo de orientação e usar `support_escalate` se necessário; não precisa comprar o módulo de biblioteca para receber a pergunta, nem recebe por isso guia profissional, projeto completo ou permissão de atribuir o acervo não licenciado. Compartilhar para comentário não converte atividade doméstica em tarefa institucional. Oficina oficial mantém seu educador próprio.

### 8.2. Contrato de roteamento e autorização

O backend resolve `HelpThread` a partir de recurso, tarefa/tentativa/sessão, perfil, vínculos e designação atuais. O navegador pode indicar a referência de origem e o tema; não pode escolher `owner`, instituição, profissional, elegibilidade avulsa ou equipe Sistema Zero como prova de autoridade. Owner e destinatário resolvidos, versão da rota, caso de origem, estado, audiência e referências de permissão ficam persistidos para auditoria. Revalidar antes de abrir, responder, anexar, exportar, assinar eventos e entregar resultado idempotente.

Rota ainda não resolvida é uma variante própria: `route_pending`, sem destinatário/owner institucional e sem fallback de plataforma. Guardar o rascunho/caso privado da família, com política de retenção e acesso do solicitante autorizado; só materializar entrega após a escolha verificada. A origem de tarefa/oficina já válida pode resolver seu próprio destino sem depender da preferência geral. Não tratar `owner=null` como permissão SQL ampla, e não notificar educadores enquanto o destino continuar pendente.

Encerrar um vínculo preserva owner/histórico de suas threads, sem entregá-las automaticamente à principal, a outro vínculo ou ao Sistema Zero. Revogar participação dos ex-profissionais; a família conserva o recorte de consulta/exportação previsto. Outros vínculos ativos seguem com seus próprios responsáveis. Trocar apenas a preferência principal revalida o destino dos casos gerais; não move threads de tarefas nem encerra licenças. Um caso geral que precise mudar de instituição exige recorte/compartilhamento explícitos, sem copiar conversa privada automaticamente. Graça de 30 dias da criança não restaura acompanhamento encerrado.

Institutions possui recados/filas institucionais; o domínio atual de atendimento da plataforma mantém casos avulsos elegíveis, escalonamentos e exceções. O contrato compartilhado usa owner discriminado e referências, sem duplicar a conversa inteira em cada domínio. Mudar atendente não muda sua instituição de origem. Falha de roteamento ou ausência de licença não transforma uma consulta pedagógica em acesso do financeiro ou do suporte global a todo o perfil.

Operações públicas a mapear nas rotas e DTOs canônicos: resolver destino permitido; abrir thread; listar/ler/responder pelo recorte autorizado; atribuir/substituir atendente; escalar para a plataforma; consultar retorno; denunciar em canal protegido. Resolução responde com destino/ações permitidas ou `route_pending` privado, sem catálogo de pessoas de outro tenant. Fila de coordenação exige instituição já resolvida; não é sinônimo de destino desconhecido. Criação/reply/escalonamento usam idempotência, versão esperada e verificação atual da origem. Retenção da conversa e leitura atual são políticas distintas.

Compra B2C por criança vinculada não dá ao profissional acesso automático a seu trabalho doméstico, ao financeiro ou ao arquivo de outra instituição, simultânea ou anterior. Para pedir ajuda com criação privada, a família compartilha somente o artefato/trecho escolhido e pertinente, com finalidade, público e prazo expressos. A concessão é da thread e do material selecionado, nunca do perfil inteiro; não copia recados, observações ou metadados de outra instituição. Dúvida de tarefa institucional ativa usa apenas seus próprios anexos e evidências.

### 8.3. Recados com crianças e transferência de responsável

Professor e profissional da instituição podem trocar mensagens pedagógicas com a criança em contexto autorizado, visíveis aos responsáveis habilitados. Isso vale também para atividade educacional conduzida por profissional de clínica; não é canal clínico secreto. Criança e responsável veem quem participa. Não há modo oculto, mensagem temporária ou conversa privada que permita ao profissional excluir a visibilidade familiar. Negociação do plano combinado, decisões profissionais e orientações destinadas ao adulto continuam em thread adulto-adulto. Coordenação não ganha leitura irrestrita dos planos individuais por administrar contrato ou redistribuir filas.

Revogação do educador, troca de turma ou retirada da designação bloqueia novos acessos do antigo atendente e encerra suas assinaturas/URLs revogáveis. Enquanto aquele vínculo institucional estiver ativo, a thread pode passar por handoff versionado a substituto autorizado da mesma origem; na falta dele, sua coordenação recebe só o recorte operacional para atribuir. Encerrar aquele vínculo termina seu acompanhamento, sem transportar conversa para os demais. Mudar principal de ajuda não altera responsáveis de tarefas/planos dos outros vínculos. Histórico não é aberto ao financeiro; a família vê quando aguarda atribuição. Falta de docente não redireciona ao Sistema Zero.

### 8.4. Escalonamento ao Sistema Zero

Gestores, professores e profissionais podem falar com a equipe Sistema Zero sobre funcionamento e solicitar apoio com casos do próprio contexto se tiverem `support_escalate` concedido pela instituição, além de vínculo/designação atuais. Ter essa ação não concede papel de staff, exportação global ou acesso a planos clínicos de colegas. O Sistema Zero recebe caso derivado com pergunta, evidências selecionadas/sanitizadas, origem e razão; não se torna participante irrestrito da thread da criança. A família é informada quando seu caso recebe apoio da plataforma, conforme a política de tratamento aplicável.

Retorno do Sistema Zero vai ao caso institucional e ao responsável atual. Troca/revogação do educador revalida destino antes de notificar; antigos destinatários não continuam recebendo mensagens ou links. Caso já aberto preserva rastreabilidade e pode ser retomado pela coordenação autorizada, sem permitir novos escalonamentos pelo profissional revogado. Ausência da ação `support_escalate` exige solicitação ao gestor, não um bypass por chat familiar. Os estados distinguem aguardando responsável, encaminhado, aguardando plataforma, retorno disponível e encerrado; resposta automática de recebimento não é solução.

### 8.5. Exceções protegidas e moderação

Cobrança/cancelamento, privacidade e segurança têm portas próprias acessíveis mesmo ao perfil/família vinculados; não ficam condicionadas à presença do professor nem a sua aprovação. Classificação no servidor verifica o tema e restringe a finalidade: selecionar “cobrança” não permite abrir suporte pedagógico direto nem revelar sua conversa ao financeiro da escola. Compra institucional é tratada com financeiro institucional autorizado; compra familiar, com seu pagador/responsável financeiro. Atendimento pode reclassificar com razão e comunicação, preservando canal protegido quando houver risco.

Esses canais não exigem `profileId`: podem anteceder criação/admissão de criança ou ser usados por pagador sem guarda, gestor institucional ou solicitante de privacidade. `SupportSubject` é discriminado por `family|profile|institution|order|account|security_case`; o contexto e a prova de acesso vêm da finalidade correspondente. Pedido sobre compra valida comprador/pagador/representação do pedido, não vínculo escolar; isso não concede ler a criança. Relato protegido pode iniciar com identificação mínima apropriada e regularização, sem fabricar perfil ou revelar identidades de terceiros. Roteamento por principal aplica-se à ajuda geral/pedagógica, não substitui a autorização dos canais formais. Definir operações de abertura, acompanhamento e resposta por esse contrato, com audiência e retenção próprias.

Denúncia de abuso não passa automaticamente pelo acusado, mesmo que ele seja professor responsável, coordenador, guardião ou moderador do espaço. O caso protegido restringe participantes e notificações; a visibilidade familiar comum de recados pedagógicos não é aplicada cegamente ao relato de risco contra um responsável. Conflito de interesse encaminha a equipe independente de segurança da plataforma. Não anexar automaticamente plano, histórico doméstico, denúncia ou identidade do denunciante a uma thread comum de atendimento. Instituição recebe somente medidas e informações necessárias, por operador sem conflito, conforme o procedimento do caso.

Hub mantém Mural/Clube locais separados para cada instituição ativa/licenciada; perfil avulso usa espaço Sistema Zero conforme sua licença. Com vários vínculos, a criança escolhe um espaço permitido antes de postar, com destino/audiência visíveis, e o servidor valida vínculo, licença e consentimento daquele owner. Principal de ajuda não elimina os outros espaços nem recebe sua moderação. Encerrar um vínculo corta participação operacional no espaço correspondente, sem remover os outros ou copiar posts/comentários. Moderador local só atua no próprio owner e não lê planos/conversas ou outro espaço por esse papel. Sistema Zero modera seus espaços; segurança/registros formais do Arquipélago são da plataforma, com instituições como primeira linha de orientação de seus contextos. Restrição protetiva da plataforma exige caso e auditoria, sem conceder leitura geral à equipe comercial ou ao profissional clínico.

Na parceira, participação social nasce desligada e exige decisão/contexto e autorização familiar específica; pode revelar a vinculação institucional. Escolas não têm ranking institucional no lançamento. Publicação é opcional: entrega privada cumpre a atividade. Um projeto possui um destino social ativo por vez; mover exige revalidação/moderação e não transporta comentários clínicos, metadados de acompanhamento ou participantes privados. Comentários permanecem na origem ou são arquivados, nunca copiados cegamente. Avatar/quarto gratuitos não liberam lista pública, visita ou mensagem entre desconhecidos.

Usar Messaging apenas para avisar que há mensagem, com destino revalidado e sem conteúdo sensível no e-mail/WhatsApp. Não enviar mensagem externa real durante desenvolvimento ou QA. Notificações, logs, busca e exportação obedecem ao mesmo owner e à audiência da thread; nem moderador local nem atendente de exceção recebem todo o histórico por conveniência.

## 9. IA, tempo de uso e controles familiares

As restrições seguintes são uma política conservadora de produto, que deve ser confrontada com a norma vigente antes da ativação; não afirmam proibição legal de toda mediação nas séries iniciais. Implementar política no servidor para todas as portas de assistência: chat, botão do editor, geração, análise que envie conteúdo ao modelo e recursos futuros. Até o 5º ano, IA generativa/conversacional desligada no uso escolar; 6º–9º, somente janela mediada de aula; ensino médio conforme política revisada da gestão. Família pode restringir mais. Sem ano escolar confiável, o contexto institucional permanece sem IA até regularização.

O produto completo resolve contextos no servidor: política escolar acompanha a tarefa da escola, inclusive em casa; atividade particular usa política familiar/etária da plataforma. Com vários vínculos, cada tarefa/oficina aplica a política da sua origem, sem herdar autorização ou dados de outra instituição. Histórico de vínculo encerrado conserva a política da tentativa sem reabrir autoridade ao ex-profissional. Principal de ajuda não decide política de IA dos demais contextos. O contexto vem do recurso/tentativa autorizado, não de seletor arbitrário do navegador. A janela do professor expira ao fim da sessão, não altera consentimento permanente e não vence negativa parental. Escola não lê a vida privada por aplicar sua política à própria tarefa.

Quota, unidade de consumo, período, orçamento, limites por requisição e degradação são configurados na política/oferta antes de ativar IA. Configuração ausente mantém o recurso desligado; não significa ilimitado. Nenhuma atividade depende de chat para concluir. Reutilizar gateways e medição existentes onde compatíveis; não criar modelo direto no browser ou registrar projetos de crianças em logs do fornecedor sem política.

Controles familiares por perfil: social, publicação, voz, IA e tempo. Um relógio canônico distingue criação, aula e jogo, deduplica abas/sessões e não soma tempo ocioso como aprendizado. Heartbeat é dado operacional, não nota. O servidor verifica limites ao iniciar/continuar operações. Exceção de aula é agendada, visível e consentida na política familiar; o professor não pode remover indefinidamente um limite. Ao atingir limite, permitir salvar e sair com segurança.

## 10. Privacidade, retenção e auditoria

Não criar campos de diagnóstico ou prontuário. Objetivos e observações usam opções educacionais e texto limitado com instrução de finalidade. Se houver dado sensível indevido, restringir visualização, registrar caso e corrigir/remover conforme procedimento; não copiá-lo em analytics, logs ou IA.

Manter registro versionado por operação/finalidade: categorias de dados, controlador/operador conforme o serviço efetivamente contratado, destinatários/suboperadores, hipótese legal, teste de melhor interesse, medidas de proteção, prazo e gatilho de retenção, transferência internacional quando aplicável e canal do titular. Não supor que consentimento é a única hipótese legal para toda operação infantil, nem confundir aceite comercial, vínculo, guarda e consentimento de mídia. Revogar uma finalidade corta seu uso futuro e preserva somente retenção justificada por outra obrigação/base documentada. Sem política aprovada para a finalidade, não ativar coleta ou compartilhamento. A validação normativa e contratual é gate de lançamento, com responsável e evidência, não uma escolha improvisada pelo suporte.

A aferição etária/autoridade familiar do capítulo02 também é gate: política proporcional por risco/ação, evidência verificável, estado inconclusivo, regularização e controles graduais devem funcionar antes da liberação. Não inferir idade de foto, desempenho ou diagnóstico, nem transformar todo uso educacional em coleta obrigatória de documento ou biometria. Quando bastar decisão/faixa, não replicar documentos, data completa ou prova bruta aos demais serviços. Registrar fonte, método, confiança, finalidade, versão e expiração; revisar política contra as [orientações oficiais da ANPD sobre aferição de idade no ambiente digital](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-orientacoes-preliminares-e-cronograma-para-afericao-de-idade-no-ambiente-digital) e a norma vigente ao lançar. Divergência limita ações de maior risco e abre regularização; não fabrica autorização parental para o provisório.

| Categoria | Regra técnica de retenção/acesso |
|---|---|
| Conta/perfil ativo | Enquanto houver finalidade vigente; exclusão verificada considera dependências e fontes independentes |
| Família durável/licença | Exclusão de login não apaga família, grants ou direitos de outro membro; comprador/pagador permanece em evidência protegida, sem herdar autoridade atual |
| Projeto/evidência privada | Durante direito vigente e janela de exportação de 90 dias; aviso em 30 e 7 dias antes da exclusão programada |
| Provisório sem associação e sem matrícula válida | Prazo operacional proposto de 90 dias, aviso à unidade e purga/anonimização; não vira cadastro permanente oculto |
| Exportação gerada | Link privado de uso curto; artefato temporário por sete dias; revalidar autorização no download |
| Tokens e bilhetes | Hash, expiração/uso; segredos não retidos em logs |
| Recados e acompanhamento | Até fim da finalidade e prazo aprovado por categoria; ex-profissional perde leitura; transferência preserva owner e caso de origem |
| Escalonamentos/denúncias | Caso derivado/protegido, evidência mínima e política específica; não copiar toda a thread nem notificar acusado automaticamente |
| Gravação bruta/revisada/replay | Bruto até 30 dias, revisão em sete dias, replay padrão até 30 dias da publicação aprovada; exceção documentada por finalidade, responsável e fim, conforme capítulo08 |
| Contrato/pagamento/fiscal/consentimento | Prazo específico definido pelo responsável contratual/fiscal e política de dados versionada; sem purga genérica aos 90 dias |
| Segurança/auditoria | Prazo por finalidade e acesso restrito; IDs mínimos, sem conteúdo infantil no evento |
| Backups | Expiração conforme ciclo aprovado; restauração reaplica tombstones de exclusão para não ressuscitar dados |

Prazos de documentos obrigatórios não serão inventados nesta proposta. O cadastro de cada categoria exige política de retenção aprovada, responsável e gatilho; sem isso a respectiva modalidade não é liberada. A política deve distinguir retenção necessária, acesso do usuário e bloqueio legal. Pedido de exclusão gera operação rastreável com relatório do que foi removido, preservado e por quê.

Auditoria append-only registra ator real, papel, família/instituição/contexto, ação, alvo, razão, versão e correlação. Para consentimento, registrar decisão/autor/texto/contexto, sem replicar conteúdo sensível; para mídia, política, tracks autorizados por referência, comando, recibo, pausas, retirada e publicação; para delegação, ações/escopo, concedente, vigência e operação de corte. Para ajuda, registrar origem/destino resolvidos, versão da rota, atribuição, handoff, permissão de escalonamento e recorte compartilhado; para denúncia, registrar acesso por finalidade sem expor identidade/conteúdo em logs comuns. Separar pedido recebido de efeito externo confirmado. Impersonação de suporte é somente leitura por padrão. Alteração excepcional usa permissão própria e confirmação interna; não apagar ou atribuir a ação ao responsável ficticiamente.

## 11. Observabilidade, capacidade e suporte

Métricas mínimas: pagamento sem licença e idade; ativação pendente; outbox atrasado; operação desconhecida; acesso negado por contexto; revogação e idade até recibo SFU/recorder; turno de áudio além do deadline; track/sessão órfã; tempo de join/reconexão e profundidade da fila por formato; gravação sem parecer/prazo; oficina aguardando cutoff; falta de cobertura antes da aula; thread sem responsável e idade; escalonamento sem retorno; handoff pendente; denúncia aguardando triagem protegida; fila de execução; falha de salvamento; divergência de fechamento; estorno pendente; nota não emitida; conteúdo retirado com tentativas ativas. Não usar nome/diagnóstico/token/conteúdo de recado como label.

Metas de engenharia, a validar em carga: APIs comuns p95 ≤800ms sem upload/execução; negação/revogação sem cache que sobreviva à confirmação da alteração; licença após pagamento p95 ≤60s com dependências saudáveis; alerta para pendência acima de cinco minutos; salvamento confirmado sem perda em reinício. Upload, execução e exportação têm estado assíncrono e orçamento próprio, medidos antes do lançamento. Esses números não são um SLA comercial já contratado.

Qualificação de turma final: 40 alunos e até quatro educadores autorizados, entrada concentrada em dez segundos, autosave periódico e execução controlada. Presencial usa 40 tablets físicos iPad/Android representativos do contrato, toque, retrato/paisagem, teclado e suspensão/retomada. Online classroom40 usa palco único, fila, concessão/expiração de turnos e mídia inicialmente fechada dos alunos, com computador principal e tablets compatíveis. Guided_group institucional8, oficial online8 e oficial presencial20 têm cenários separados; ampliar capacidade institucional não aumenta automaticamente a oficial.

Ensaiar joins repetidos, reconexão, perda/troca de rede, latência e rede travada, upload pendente, abas concorrentes, troca de educador e revogação sem novo HTTP do participante. Confirmar isolamento do autosave, fila/turnos sem duplicação, SFU/recorder/tracks limpos, credenciais antigas negadas e salvamento seguro durante interrupção de mídia. Incluir 100 sessões distribuídas para concorrência entre turmas, sem usar esse agregado como prova suficiente da experiência classroom40. Registrar resultados por formato/aparelho; emulação de viewport ou teste de oito não qualifica 40.

Medir e orçar por módulo: banco/API/autosave, armazenamento/uploads, executor, SFU e participante-minutos, tracks/publicações/assinaturas, banda/TURN, recorder e suporte/moderação. Câmera desligada não significa ausência de assinantes, tráfego ou custo. Contrato define limites e política de degradação; fila/qualidade de mídia não podem apagar projeto nem abrir microfones para contornar falha. Limitar concorrência por perfil, instituição e worker para uma turma não consumir todo o executor; produzir evidência de capacidade/custo antes do lançamento e das expansões, sem transformar o produto contratado em experimento.

Operação: atendimento Sistema Zero em dias úteis 9h–18h de Brasília, primeira resposta em um dia útil para canais elegíveis — perfil sem vínculos, profissionais/gestão com escalonamento e exceções próprias. Perfil vinculado recebe ajuda geral da principal e dúvida de tarefa/oficina do responsável da origem, independentemente de plano familiar. Oficina oficial tem seu próprio educador e canal pedagógico, sem conceder chat genérico. Cada instituição informa prazo, substituto e canal. Turma inteira impedida, escalada pelo ponto focal, recebe triagem em até duas horas úteis, sem plantão permanente. Formação inicial de quatro horas, até quatro mediadores por unidade, registra habilitação; ativação inclui acompanhamento de 30 minutos/mês nos três primeiros meses de cada instituição.

Runbooks obrigatórios: aula inteira sem acesso; matrícula paga sem direito; troca/exclusão de responsável sem perder família/licença; bilhete exposto; crachá perdido; upload pendente na troca de aluno; erro no conteúdo; ex-profissional com sessão SFU aberta; retirada de consentimento durante gravação; recorder sem recibo; prazo de formação sem mínimo; atendimento sem designação; troca de vínculo com thread aberta; escalonamento do educador revogado; denúncia contra responsável/moderador; cobrança familiar entregue ao tenant errado; fatura divergente; refund desconhecido; documento fiscal atrasado; exclusão/restauração de backup. Cada runbook define responsável, sinais, ação segura, retomada e comunicação.

Aceites: escola e parceira podem permanecer ativas para o mesmo perfil; duplicação concorrente do par tem um vencedor. Principal única não encerra outros vínculos/licenças; se encerra com vários ativos, caso geral fica privado em `route_pending` até a escolha familiar, sem broadcast/Sistema Zero. Replay não restaura vínculo. Irmãos têm destinos distintos e a família um programa por competência. Tarefa/oficina vai à origem; biblioteca familiar/Jornada própria sem mediador segue ajuda geral, com compartilhamento mínimo opcional e sem compra institucional ou guia implícitos. R$97/avulsos não alteram rota. Execuções do mesmo curso na escola, clínica e casa ficam separadas para projetos/IA/help, com conclusão global deduplicada. Oficina oficial mantém educador próprio. Postagem usa espaço licenciado e moderação do owner. Professor escala com permissão e revogação corta acesso antes do handoff. Denúncia contra responsável é protegida. Cobrança/privacidade antes do primeiro perfil usa SupportSubject próprio, sem vazar dados à escola. Aferição etária/guardiões tem política aprovada, controles graduais e regularização sem coleta universal de biometria. Origem forjada e resposta idempotente a destinatário revogado são negadas.

## 12. Invariantes dos contratos formais desta revisão

`PurchasedOfferSnapshotV2.components[].sourceOffer` é a referência de produto, oferta, revisão, termos, hash e prova do aceite de cada componente. O `termsVersion` do topo vale para o checkout geral; não substitui os termos particulares. `checkoutOfferRef` identifica campanha/entrada quando houver e pode ser nulo numa composição de ofertas. Nunca reler catálogo atual para reconstruir essas referências.

Ingresso por encontro usa `duration.kind=workshop_occurrences`, com ocorrências, preparação, continuidade e exportação congeladas. Não exige meses nem componente pai fictícios. A aquisição é a janela agendada, com datas consistentes, `autoRenew=false`, sem acordo recorrente. Alocações de preço por ocorrência são distintas, não negativas e somam o valor líquido do componente; só as ocorrências ali cobertas geram participação. Fora dessa modalidade, a lista é vazia. Validação de runtime rejeita referência de ocorrência alheia, termos ausentes, datas incompatíveis, soma divergente e autorrenovação indevida antes do financiamento.

Uma proposta de importação identifica o binding/ferramenta no manifesto de destino e sua versão esperada. Uma execução da Jornada é resolvida antes de preparar a proposta; ao consumir por `ResolveJourneyExecutionCommand`, reutilizar exatamente aquela execução aprovada. Não criar outra execução nem escolher um projeto de destino por coincidência de aula. Origem fixa, hash, prazo de aprovação/início de 24 horas e prova de consumo permanecem verificáveis. Destino com trabalho já confirmado não é sobrescrito: criar sucessor pelo fluxo autorizado ou recusar com instrução de retomada, preservando o trabalho anterior. Retirada após consumo segue restrição/revisão de compartilhamento por finalidade, sem prometer desfazer bytes já acessados ou apagar autoria.

`closed_pending_validation` conserva `completedAt=null`, evidências e pendências. Ao fim da continuidade, não conceder conclusão, XP ou certificação por decurso de prazo; o profissional revogado não volta a ler por esse motivo. A alternativa doméstica ou sucessora precisa de regra publicada, licença e evidência próprias. Consulta/exportação da criação não se confundem com validação pedagógica.

No grupo exclusivo, cada slot é identificado por grupo/ocorrência; a mesma criança em vários encontros conserva sua matrícula e direitos correspondentes. A substituição permitida ocorre antes do início do conjunto adquirido e depende de nova aprovação válida. Após o início do conjunto, não reutilizar a vaga para outro perfil, inclusive entre seus encontros; exceção de recuperação auditada não permite rodízio. A validação considera a composição nomeada do grupo, não somente a disponibilidade de uma ocorrência futura. Um encontro comprado independentemente, fora desse conjunto, tem seu próprio início e composição. O pagador vê reserva/convites no recorte comercial, não documentos, projetos ou consentimentos privados de outras famílias. Convite aceito não pode ser apagado como se nunca tivesse sido consumido; retirada gera operação própria que corta a participação atingida sem desfazer o grupo inteiro.

No convite de grupo para uma família ainda sem perfil infantil, Members primeiro valida o financiamento e reserva o slot por operação de aceite, com ator e geração do convite. Auth usa essa prova de reserva para criar/resolver a identidade em custódia familiar e executar sua admissão durável; não exige plano base nem cria uma conta familiar fictícia. A confirmação de participação/licença no Members e o estado pronto no Auth usam a mesma correlação, com retomada e compensação. `GroupInvitation` pode estar `claiming`, com `profileAdmissionOperationId`, antes de `accepted`: convite recebido não significa criança admitida. Cancelamento, expiração ou revogação antes do efeito final bloqueia a entrada e reconcilia a reserva; nunca cadastrar outra criança ou gastar outro slot no retry. A identidade pendente é preservada para regularização, sem conferir licença inexistente.

O organizador institucional mensal é uma linha recorrente própria (`InstitutionalContractPolicy.kind=workshop_package`), com unidade/formato e política de limites. Cancelar encerra a renovação e preserva o período pago, sem aviso adicional de trinta dias. A assinatura não garante execução ilimitada de reservas depois da vigência: ocorrências futuras fora de um período confirmado ficam pendentes de financiamento/renovação e são comunicadas quando não confirmadas. Execução já coberta e em andamento permite salvamento seguro, sem prolongar mídia ou quota gratuitamente. Cancelar uma ocorrência antes de começar libera sua reserva de quota uma vez; iniciada, apurar consumo, sem reembolso automático da assinatura mensal já disponibilizada.

## Identidade visual é contrato do espaço

Kids, responsáveis e portal institucional preservam cada qual sua identidade atual. Novas telas reutilizam tokens canônicos e componentes/shells do espaço; não trocar paleta, tipografia ou navegação por módulo. Guia visual completo e V01–V12 estão nos planos de implementação. Os exemplos de telas da direção orientam a organização, com semântica atualizada à proposta. Acabamento, acessibilidade e UX exigem revisão humana antes de cada liberação.
