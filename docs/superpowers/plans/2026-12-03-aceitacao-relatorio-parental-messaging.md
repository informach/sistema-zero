# Aceitação qualificada do relatório parental no Messaging

**Goal:** aceitar um e-mail semanal uma única vez sob destino/geração/escopo atuais e janela original, com Message+contexto+outbox atômicos.

**Architecture:** a fronteira de aceite é o Messaging. Porta de autoridade de finalidade fixa é chamada fora da TX; Root implementa seu produtor Members/Auth e composição após esta unidade. Reutilizar preparação/renderização, Message, unique, worker e retenção existentes. Um JSONB nullable privado na mesma linha conserva hashes/gerações/prazo/acceptedAt; sem novo ledger ou garantia perpétua.

**Tech Stack:** Drizzle ORM0.44.7/Kit0.31.10, Elysia1.4.28, Zod4.5.4, PostgreSQL16/Bun1.3.11. Context7 oficial consultado para StandardSchema e custom migrations.

**Spec:** `.tmp/parent-report-delivery-boundary-review.md` revisão2 e aprovação Root.

## Restrições

Sem tocar Members/Auth/BFF/Gateway/envs, índice atual Core, provedores reais ou publicação. Novo export Core somente acceptance. SQL serial mediante janela. Sem build/typecheck global local. Migração0004 coluna viaCLI oficial, custom0005 trigger somente após reserva Root; nenhum journal manual. Relatório da semana corrente: fim seguinte segunda03Z, fechado antesAuth/DB para novosPOSTs antigos. Replay aceito factual, accepted não é sent; retenção não promete histórico eterno.

## Arquivos e contratos

Core `src/parent-report-delivery/acceptance.ts`: schemas comando+request/authority+context/receipt/status e funções puras calendário/key/canonical. `tests/parent-report-acceptance.test.ts`. Export aditivo package.json.
Messaging: `domain/parent-report/errors.ts`; `domain/ports/parent-report-authority.port.ts` recebe comando inteiro+fingerprint+operação+window; `parent-report-repository.port.ts` lookup/createQualifiedWeekly. `application/parent-report/accept-parent-report.service.ts`, `parent-report-command.ts`, `parent-report-window.ts` fazem correlação e lease privado. SendMessageService extrai prepare preservando execução genérica; bloqueia weekly-report novo após replay.
DrizzleMessageRepository implementa lookup/create qualificado sem expandir agregado/MessageView; schema só messages.parentReportAcceptance JSONB nullable. Trigger custom diferido fecha expiração apósINSERT/locks e protege contexto/payload imutáveis. Retenção preserva qualificado atéadmissionExpiresAt, outrosfluxos intactos.
`interfaces/http/routes/parent-report.routes.ts` POSTaccept/status S2S members; Server deps opcionais/failclosed (produtor real/DI será Root). HTTP/SQL/unit testes próprios; CLAUDE registra contrato.

## Execução

- [x] RED oficial generic send: weekly-report novo hoje enfileira; deve erro tipado semMessage. Controle de replay existente continua factual.
- [x] Core schema/calendário canônico/UUIDgeração/hashes de comando vswindow e sourceecho. Unit dirigido.
- [x] Serviço: lookup/replay antesAuth/template; prepararMessage; fonteforaTX; validar echo/fingerprint/prazo; repoqualificado atômico. Statusbounded semreenviar.
- [x] Gerar0004 coluna e0005 custom oficialmente apósnomes/delta aprovados. Não editar0004. Trigger SQLdeferred valida novo aceite no fechamentousandoclock_timestamp e impedealteraçãocontexto/payload.
- [x] TesteSQLGUID migrationsreais: corridaunique, payload/genmismatch, lock/trigger expiração pósINSERT rollbackMessage/outbox; ACKlost/replaysemAuth; retention1diaantes/depoisweekend; genericoutraMessage intacta.
- [x] HTTP real Elysia comsource dublê explicitamente rotulado, fonteausente503/consumererrado401, semanafechada410semconsulta, acceptedsemcorpo privado/metadata.
- [x] Regressões focadas Messaging/Core, Biome e diffcheck; manifesto/handoff/freeze para Root. Semcommit/push; Root faz revisão+produtor+integração/gates.

## Provas finais e limite de aceite

RED genérico1/1falha preservado em .tmp/parent-report-acceptance-generic-red.log. Core5/18; Messaging HTTP/unit dirigido12/76; regressão unit/integration158/473; PostgreSQLGUID0–5real6/27. Fonte de autoridade foi dublê explícito; nenhum produtor real/cron/Gateway/ambiente é qualificado por esta unidade. Metadados e MessageView genérico separados. Fim da janela limita aceites novos, não desfaz mensagens aceitas; nenhum ledger permanente.

Direção final Root: intenção lógica porlocator permite novo candidato atualmente válido após statusnot_found; isso não prova ausência de POSTemvoo. A unique define o primeiro aceite, 409consulta vencedor porlocator sem atribuir hash do perdedor, accepted nunca muda. Não há journal obrigatório.

Payload: Instant localmax32, nomesraw512/canônicos200, emailraw1024/canônico320, link2048; sem alteração noInstantglobal/V1. Teste100filhos e strings UTF8/escapadas registrou581698bytesraw/517658normalizados, abaixo1MiB; rota genérica continua64KiB.
