# Relatório parental atual — unidade de cron preparada

03/12/2026. Congelada para revisão Root. Não é prova de envio de email, ativação ou aceite global P1-02.

## Arquivos próprios

- `packages/members/src/application/parent-report/send-current-parent-reports.service.ts`: `SendCurrentParentReportsService` com deps object `{authority,facts,acceptance,clock,logger,options,id?}`. `options:{dow,hour,batchLimit?,kidsUrl}`; `runCycle()` retorna accepted/recovered/skipped/pending/failed, nunca sent.
- `packages/members/src/application/parent-report/parent-report-command.ts`: único `buildParentReportCommand(input:BuildParentReportCommand):ParentReportAcceptanceCommand`, já compartilhado com fonte Root. Tipos ParentReportAuthorizedRecipient/Child derivados de Auth; identidade/gerações/nomes/versões/basis Auth, dados locais exatos e URL configurada. Corte determinístico40000, mantém todos os filhos e explicita limites/indisponibilidade/prática (não aquisição).
- `packages/members/src/domain/ports/parent-report-acceptance.port.ts`: `ParentReportAcceptanceGateway.accept(request)` e `.status(locator)` com tipos Core e erro sanitizado ParentReportAcceptanceFailure(denied|conflict|closed|unavailable).
- `packages/members/src/infrastructure/gateways/parent-report-acceptance-http.gateway.ts`: `createParentReportAcceptanceHttpGateway({gatewayUrl,hmacSecret,clock,fetchImpl?})`. HMAC consumer members sobre corpo/path reais, constantes Core, private/no-store/redirect:error, sem Bearer/token interno/x-auth, limite1MiB Core, timeout/janela2s original, status/receipt/hash/locator/expiry estritos. not_found após semana fechada é fonte inválida, não permissão de reenvio; accepted histórico continua legível.
- `packages/members/tests/support/parent-report-current-fixture.ts`: fixtures explicitamente sintéticas; projeção/canonicalização Core reais, nenhuma emissão Auth ou email.
- `packages/members/tests/unit/parent-report-current-command.test.ts`.
- `packages/members/tests/unit/parent-report-current-cycle.test.ts`.
- `packages/members/tests/unit/parent-report-acceptance-http.test.ts`.
- `docs/superpowers/plans/2026-12-03-relatorio-periodico-guarda-atual.md`: apêndice da decisão revisada, algoritmo e fronteiras. Plano detalhado adicional `.tmp/parent-report-current-cron-plan.md`.

Nenhuma edição própria em composição, schema/journal, Root facts/authority/prefs, Core, Gateway config, Messaging ou env. O serviço legado `send-parent-reports.service.ts` permaneceu intacto para não quebrar seu construtor já montado. A substituição explícita e retirada do cron antigo são do Root; lock de sessão, não TX aberta durante os RPCs.

## Decisão histórica/UNKNOWN, revisada e aprovada Root

Intenção lógica é locator guardian(accountId,generationUTC6)+weekKey. Sempre status antes de fatos/comando. accepted não é reconstruído. not_found não prova ausência de POST em voo, mas permite candidato atual ao primeiro CAS; Messaging garante um único INSERT/outbox. UNKNOWN/409→status do MESMO locator reconhece vencedor sem comparar fingerprint do candidato perdedor.202 exige hashes do candidato. Não se promete qual snapshot concorrente venceu. Nenhuma Message aceita é alterada; nenhuma semana reabre. Não há journal novo nem markSent/sendEmail genérico.

## Cobertura funcional

- Enumeração Auth keyset, grupo inteiro atravessando páginas, todos os lotes (caso205), falha no primeiro não impede último.
- Mais de100 filhos fica pending/overflow explícito, grupo não é truncado ou dividido em emails concorrentes da mesma key. Memória proporcional a page100+batchLimit*grupo≤100, sem coletar inventário global.
- Fonte própria CurrentParentReportDelivery, sem gamification.account_id/compra, sem SID inventado. Facts+opt-out Root no mesmo RR/budget; disabled é recusa, não resumo vazio.
- Primeira leitura observedAt=request.window.checkedAt para todo o grupo. Nova janela de aceite conserva o observedAt e é clipped ao fim da semana SP; fonte final Root requalifica tudo e usa o mesmo builder.
- Falhas/fatos faltantes não viram0, nomes alternativos ou jogos=[]; logs só códigos/eventos/semana/contagens e ID de overflow, sem email/nomes/resumo/SQL/erro bruto.
- Calendário atual, nunca catch-up da semana anterior; histórico accepted/status continua somente leitura.

## Evidências

Execução final única, cwd raiz:

`bun test packages/members/tests/unit/parent-report-current-command.test.ts packages/members/tests/unit/parent-report-current-cycle.test.ts packages/members/tests/unit/parent-report-acceptance-http.test.ts packages/members/tests/unit/parent-report-acceptance-authority.test.ts packages/members/tests/unit/parent-report-delivery-authority.test.ts`

**24pass/0fail/468asserts**,2,34s. São16 testes desta unidade +8 regressões das fontes Root existentes. Log `.tmp/parent-report-current-cron-unit-final.log`. Inclui100nomes longos/corte sem perder criança, UUID adulto=perfil sem reatribuição, opt-out,205grupos, ACKlost/409, not_found concorrente, payload candidato mutável ANTES do primeiro aceite, janela nova/observedAt antigo, virada da semana,307real em dois listeners e cancelamentoHTTP real30ms.

O primeiro fixture de cancelamento tinha resposta HTTP deliberadamente pendente sem encerrá-la no teardown; o abort do cliente já ocorria, mas await server.stop esperava a fixture. Corrigido somente o teardown resolvendo as respostas pendentes antes de stop, sem aumentar prazo. Encerrados apenas os PIDs próprios8932/18540/25268 após conferir comando exato. Nenhum processo ou SQL desta frente ativo.

Biome estreito nos8TS passou; sem SQL/build/typecheck/browser/global. Fontes Auth/PG/outbox reais e prova integrada são do Root/peer, não qualificadas pelos dublês deste teste.

## Revisão de completude da coorte — encaminhada ao Root

O cron não trunca páginas/grupos recebidos. A fonte Auth filtrava eligible por profile_id=ANY(request.profileIds); isso comprovava o pedido exato, não todos os filhos elegíveis do guardião no snapshot final. Novo vínculo inserido antes do cursor durante paginação poderia não aparecer no grupo enumerado. Root confirmou a exigência e assumiu correção do produtor: ler conjunto elegível INTEIRO na mesma RR, limitado101, comparar cardinalidade e IDs exatos com o pedido preservando ordem; sobra/falta =>denied sem parcial. Isso também cerca mudança de coorte entre leitura e aceite. Nenhuma edição própria na fonte/política; RED/GREEN SQL e revalidação são Root. Não atribuir essa prova aos testes sintéticos desta unidade.
