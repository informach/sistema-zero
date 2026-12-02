---
status: resolved
file: packages/members/src/interfaces/http/error-handler.ts
line: 427
severity: high
author: codex
provider_ref: members-http-database-error-telemetry
---

# Remover SQL e parâmetros da telemetria de erro HTTP

O fallback envia o erro original ao Sentry e serializeError ao logger. Drizzle
0.44.7 resolvido no Members inclui comando e parâmetros em message/stack;
sendDefaultPii:false não
é uma remoção explícita desse texto. A coordenação reproduziu o vazamento em
unit/database-error-telemetry.test.ts: RED0pass/1fail com parâmetro sintético.

Tratar o erro de persistência antes dos dois destinos, sem query/params/cause
privados. Conservar diagnóstico seguro e comportamento HTTP500 genérico.
Preservar erros de domínio e demais exceções. Provar mensagem multilinha,
causa aninhada, destino de telemetria e ausência de regressão nos contratos.
Não atualizar ORM nem usar a opção paramsInErrors do v1 nesta instalação0.x.

Correção: databaseErrorForTelemetry reconhece as classes reais de persistência,
remove comando/parâmetros/causas e entrega o mesmo erro seguro aos dois destinos.
Preserva SQLSTATE validado e frames após retirar o cabeçalho inteiro, inclusive
mensagem multilinha. Demais erros mantêm identidade. Sem DDL/upgrade do ORM.
RED0/1; GREEN HTTP/contratos/SDK real34/153 e SQL/probe18/243, sem falhas/skips.
Revisão independente readonly sem achados. Escopo: fallback HTTP do Members;
tipos/SQL remotos e aceite integral das bolsas continuam pendentes.
