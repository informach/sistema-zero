# Handoff — aceitação qualificada semanal no Messaging

Unidade congelada para revisão Root. Manifesto `.tmp/parent-report-acceptance-manifest.json`,31arquivos, SHA256`6dd8a180650c9994d725d93ce021793ad5cc3bf275025c8b1603cfe3f9c2c406`. Cópias por caminho em `.tmp/parent-report-acceptance-frozen`. Sem stage/commit/push, provedor real, ambiente ou migração remota.

## Entrega

- Core novo subpath `/parent-report-delivery/acceptance`, sem alteração do índice V1. Command/schema de origem, locator e geração UTC6, janela original, contexto privado, recibo accepted/status finito e canonicalizadores. Constantes paths/cap foram adicionadas Root, preservadas e consumidas aqui.
- AcceptParentReportService: fecha semana antiga/futura antes de lookup/fonte; procura aceite anterior antes de template/authority. Prepara pelo SendMessageService.prepare extraído fielmente, chama fonte foraTX, confere eco canônico capturado ANTES do RPC (inclusive mutação por referência recusada), só estreita lease/fimsemana. Não reclassifica COMMIT aceito como ausência se ACK chega tarde.
- DrizzleMessageRepository implementa porta separada createQualifiedWeekly/findQualifiedWeekly. Não alarga MessageProps/MessageView. Guard por chave lógica+UNIQUE; Message/contexto/outbox mesmaTX e acceptedAt DB no INSERT. Lookup de contexto malformado falha fechado, nunca vira ausência.
- Messaging0004_even_sabra gerada oficialmente: UMA colunaJSONB nullable `messages.parent_report_acceptance`.0005_weekly_parent_report_acceptance_guard custom oficial: constraintINSERT diferida checa DBclock no fechamento, contexto/payload/recipient/sender imutáveis, workerUPDATE apóslease permitido. Retenção mantém aceite aberto mesmo com cutoff curto; desconhecido não é expurgado por inferência. Sem tabela/ledger permanente. Journal0–3 idêntico; schema snapshot só acrescenta essa coluna.
- Rotas privadas POST accept/status, token+consumer members; Authorization/x-auth/query recusados. Cache só nos paths exatos; aliases com barra rejeitados antesparse sem afetar rota alheia. Interface HTTPdeps opcional/failclosed para Root compor. Generic send e tombstone genérico não criam weekly-report; replay genérico existente continua factual e semrender/novoevento.

## API para Root/cron

`PARENT_REPORT_ACCEPT_PATH`: body `{operationId,command,window:{checkedAt,validUntil}}` (checkedAt ANTES RPC). command purpose weekly_parent_report_v2; guardian `{accountId,generationCreatedAt}`; weekKey; report `{from,observedAt}`; recipient; children ordenados completos `{identity,generationCreatedAt,name,authorizationVersion,basis}`; variables `{nome,criancas,semana,resumo,link}`. DTO existe no Core, não duplicar shapes.

`ParentReportAcceptanceAuthorityPort.authorize` recebe request inteiro mais purpose weekly_parent_report_acceptance_authorization_v1 e fingerprint. Retorno source members-weekly-parent-report-acceptance-v1/requesteco/result denied|authorized{snapshotHash}/validUntil. Fonte deve comprovar destinatário/gerações/nomes/escopo atuais e opt-out; não fabricar ParentSID.

POSTaccept responde202`ParentReportAcceptanceReceipt`: state accepted, messageId,intent(locator),intentKey,fingerprint,scopeFingerprint,acceptedAt,admissionExpiresAt. Não há nome/email/prova integral no recibo. Accepted não é sent/delivered.

`PARENT_REPORT_STATUS_PATH`: body locator exato `{guardian:{accountId,generationCreatedAt},weekKey}`. Retorna200reciboaccepted ou `{state:not_found|history_unavailable,admissionExpiresAt}`. SemanafechadaPOST410 mesmo se existiuaceite; consultarhistórico é outraoperação semenvio. Se expurgado apósfim, não afirmar nuncaaceito e nunca reenviar semana antiga.

Erros tipados:410PARENT_REPORT_ADMISSION_CLOSED;403PARENT_REPORT_ACCEPTANCE_DENIED;503PARENT_REPORT_ACCEPTANCE_UNAVAILABLE;409IDEMPOTENCY_CONFLICT;409PARENT_REPORT_QUALIFIED_REQUIRED no generic novo.

## Primeiro aceite, sem journal obrigatório

Direção final Root substitui requisito anterior maisforte: locator/intentKey define a intenção lógica. not_found é observação, NÃO prova de POSTausente. Novo candidato atualmente válido pode disputar primeiroaceite; unique/guard deixam1Message/outbox. Perdedor409consulta status pelo MESMOlocator e reconhece o vencedor, sem dizer que seu hash/conteúdo foi aceito. Registro accepted é imutável. Não criar journal/ledger extra nesta unidade.

Chave não inclui fingerprint do conteúdo: guardian+geração+semana impõem a unicidade lógica. fingerprint/scopeHash comparam corpo e gerações do conjunto; não usam relógios/operationId de transporte. Source atual não é chamada para replay jáaceito. O worker não reabre Auth para validarretroativamente envioaceito; retirada explícita usa CASexistente se aindaQUEUED, sem promessa de recolherSENDING/SENT.

## Limites de corpo

Cap1MiB sóaccept; generic64KiB ewebhooks existentes preservados. NoCorev2 Instantlocalmax32 (UTC6/ms cabem), nome raw512/canônico200, emailraw1024/canônico320, link2048. Instant global/V1/Authnãoalterados. Evita fraçãoISO e padding ilimitados que tornavam um body semanticamente válido arbitrariamentegrande.

Prova com100filhos, campos máximos/UTF8/escapados:581698bytesraw/517658normalizados (<1048576), `.tmp/parent-report-max-body.log` e script de evidência `.tmp/parent-report-max-body.ts`. HTTP prova corpo válido>64KiB202; generic413; excesso chunked eContent-Length413. Helpers de canonicalização noCore e parentReportFingerprints server doMessaging; hashes antigos do generic intent não foram alterados.

## Provas

- REDoficial generic1pass1fail: `.tmp/parent-report-acceptance-generic-red.log`.
- Core5/0/18: `.tmp/parent-report-acceptance-core.log`.
- Dirigidos HTTP/unit12/0/76: `.tmp/parent-report-acceptance-http-final.log`.
- Regressão unit/integration158/0/473 (24arquivos): `.tmp/parent-report-acceptance-messaging-regression.log`; teste adicional final de status finito está nos12 dirigidos posteriores.
- SQLGUIDfresh0–5:6/0/27 em5,22s, `.tmp/parent-report-acceptance-sql-final.log`. Corrida1Message/context/outbox, acceptedAtDB, ACK/replay/imutabilidade sender, workerUPDATEpóslease, lock2s, constraintdelay DEPOISINSERT+23514COMMIT+zeroMessage/zerooutbox, retenção e rawINSERTgenéricobloqueado. Fonte é dublê explícito nesse teste; DB/ORM/serviços/transação são reais. GUIDencerrado.
- RetençãoSQL: cutofftornaambasterminais elegíveis, qualifiedaberto fica, ordinaryéremovido; funçãoSQL compartilhada recebe instante explícito na prova de limite exato, produção usa defaultclock_timestamp. Não alegar ter movido relógioDB diasno futuro.
- Biome23files/diffcheck limpos; semcastany/supressão, semtypecheck/buildglobal local.

## Reservas e integração

EXCLUIR desta autoria/manifesto gateway Root `infrastructure/gateways/parent-report-authority.gateway.ts`, env ecomposition-root; não editei essesarquivos. Corepackage temWIPdeoutrasfrentes: sóexport novo pertenceaestaunidade. Coreacceptance contémconstantesRoot compartilhadas, preservadas.

Root deverá qualificar produtor Members/Auth real + cron/Gateway/DI/env e teste integrado, assim como CItypes/build.0004/5apenaslocais/GUIDtestados; nenhumaplicadoemambiente. JobV1nãofoiberado. Novo genericbloqueiaweeklyexplicitamente, então rollout precisa integrar produtor/cron; não deixar jobV1 ativo prometendoenvio.

Nenhum teste final deste recorte falhando. Esta unidade nãoqualifica fonteAuth real nementregaSMTP; dedupe comprovadoédoaceite Message/outbox, não exatamenteumenvioSMTP emfalhasdoprovedor.
