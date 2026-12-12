# Cadastro novo e histórico — qualificação em andamento

A criação familiar nova conserva o criador A no namespace e registra a fonte/alocação em
`profile_creation_intents`. A existência desse registro identifica o modelo comercial; não prova
licença atual. Auth V2 retorna `profile_allocation`, Members revalida as concessões e o V1 recusa
o modelo que não consegue representar. Um pagador legado C na família não muda essa identidade.

O CI completo 48963299915, fonte 5a87f1af80, encontrou nove falhas na suíte SQL integrada.
Os cenários declaravam perfil histórico financiado por C, mas criavam o perfil pelo fluxo novo:
compra, reserva, intenção e admissão reais. Depois esperavam C em lugar da alocação registrada.
O log está preservado em `tmp/revisao-familia-2026-12-10/full-5a87f1af80-bank.log` no workspace
operacional. Asserções de acesso, revogação, autoria e histórico não foram removidas.

O fixture agora possui `prepareHistoricalChild`: cria o perfil preexistente de janeiro/2026 pelo
repositório legado, executa o worker legado e a admissão HTTP real no Members e então executa
`attachLegacyProfileGuardian`, a ponte real de migração de guarda. Não cria intenção nativa.
Os nove cenários de compatibilidade usam esse cadastro. A admissão nova continua usando a fonte
e o worker reais nos demais cenários. Um teste HTTP adicional exige alocação para perfil novo
mesmo com C registrado na família e exige recusa do V1, impedindo regressão para herança de conta.

Nova matriz SQL em PostgreSQL 16/18 executa esses cenários com Auth, Members e Hub reais, com
variável REQUIRED: ausência de banco não qualifica como aprovação. A primeira rodada passou seis
cenários e encontrou ausência do registro histórico de admissão no Members nos outros três
(`KIDS_JOURNEY_UNAVAILABLE`). O helper passou a executar o worker real antes da ponte, em lugar de
apenas declarar Auth ready. Essa correção ainda aguarda a nova prova SQL; não é declaração de CI
completo aprovado nem de implantação em staging.

A rodada 9b1f91387b confirmou que o registro legado existe, mas o histórico ainda exige a
conferência de geração/domínios (`LEARNING_SUBJECT_CLASSIFICATION_REQUIRED`). O helper passou
a executar `JourneyHistoryReviewService.preview/apply`, com inspeção e lifecycle do Auth por HTTP,
operador de teste real e transação real do Members, conservando os snapshots observados. Não
declara um domínio legado como vazio, não apaga seu registro e não enfraquece a trava do produto.
O nome original da criança sintética também foi conservado para as asserções do certificado.
Essa nova montagem ainda aguarda a matriz SQL. Verificar a cobertura dos domínios históricos em
staging antes de ativar a interface Owned; dados não classificados exigem o fluxo de preservação.
