# Telemetria SQL sem dados restritos — revisão051/004

**Objetivo:** o erro HTTP inesperado continua diagnosticável sem enviar SQL,
parâmetros ou causa privada ao logger/Sentry do Members.
**Especificação:** reviews-051/issue_004.md; vazamento reproduzido no handler
com Drizzle real (RED0/1). Bun.resolve no Members confirmou0.44.7;0.45.2
também existe no workspace, mas não é a resolução deste pacote. Sem DDL ou
atualização de ORM; execução inline.

- [x] Confirmar biblioteca instalada e causa: DrizzleQueryError contém SQL e
  params em message/stack; configuração paramsInErrors pertence ao v1, não0.x.
- [x] Criar databaseErrorForTelemetry(error: unknown): unknown, específico da
  infraestrutura Members. Identificar DrizzleQueryError/PostgresError e suas
  causas, com detecção de ciclos. Para persistência, construir um novo Error
  sem causa/props privadas, nome DatabaseError e mensagem estática com SQLSTATE
  validado quando disponível. Outras exceções conservam identidade.
- [x] Preservar frames somente após remover o cabeçalho INTEIRO correspondente
  a name/message. Uma linha at... dentro de parâmetro multilinha não é frame.
  Cabeçalho divergente usa stack novo e seguro; nunca retornar stack bruto.
- [x] O fallback HTTP passa o MESMO erro seguro para captureException e
  serializeError. Contratos de domínio/validação/status e corpo500 mantidos.
  Escopo é o handler HTTP; não afirmar auditoria de todos os outros call sites.
- [x] Unitários provam texto restrito/SQL fora de logs, causa removida, multiline,
  wrapper, fallback de stack, ciclo e preservação de erros comuns. SQL real do
  harness próprio prova Drizzle e driver nativo sem parâmetros na telemetria.
- [x] Regressão HTTP/bolsas, Biome/diff, revisão independente e publicação;
  tipos/SQL remotos antes de qualificar. Não é aceite completo P1-09/P1-02.

Provas: RED0/1; HTTP/contratos/SDK34/153 e SQL/probe18/243.
Revisão independente readonly sem achados. Tipos/SQL remotos ainda pendentes;
a publicação não equivale a aceite integrado ou auditoria de outros logs.
