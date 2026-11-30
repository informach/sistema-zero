---
status: resolved
file: packages/payments/src/application/refund-payment/refund-payment.service.ts
line: 59
severity: critical
author: codex
provider_ref:
---

# Issue 009: Claim de estorno permite duplicidade e confirmação prematura

## Review Comment

Achado herdado da main, não introduzido pelos lotes, mas afeta integridade financeira revisada. Bump de versão mantémPAID; segundo pedido apósbump lê versão nova e também chama provedor. Timeout não reserva operação; PROCESSING viraREFUNDED definitivo. Persistir operação exclusiva com execução/UNKNOWN/consulta e só emitirpayment.refunded apósconfirmação. Reusar padrões duráveis de cancelamento, sem implementar restituição parcial futura neste fix. Testar barreira entreclaim/efeito, timeout apósaceite e PROCESSING; PostgreSQL real. Sem chamadas reais de dinheiro.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.
## Reprodução preparada

- Testes: `packages/payments/tests/application/refund-operation-review009.test.ts`.
- Barreira mantém primeira chamada externa em voo enquanto segunda requisição lê a versão já incrementada; outro caso repete após timeout posterior ao aceite; PROCESSING não pode publicar payment.refunded.
- Comando isolado: `bun test packages/payments/tests/application/refund-operation-review009.test.ts`.
- Não executados pelo agente; nenhuma implementação alterada. Exclusividade em PostgreSQL será qualificada durante a correção na janela autorizada.

## Documentação oficial consultada em 29/11/2026

- https://dev.efipay.com.br/docs/api-cobrancas/cartao/: POST de estorno retorna solicitação em processamento; GET /v1/charge/:id consulta a cobrança. A página informa que não pode existir outro estorno em processamento para a mesma cobrança. Não interpretar HTTP 200 como reembolso concluído.
- https://dev.efipay.com.br/docs/api-cobrancas/status/: refunded é o pagamento devolvido.
- https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/: PUT solicita; GET /v2/pix/:e2eId/devolucao/:id consulta a mesma devolução. EM_PROCESSAMENTO não é DEVOLVIDO; NAO_REALIZADO é insucesso.
- Nenhuma chamada autenticada ao provedor foi feita. A implementação deverá conservar autoridade durável durante resultado desconhecido e consultar antes de repetir efeitos.

## Solução implementada

- **Origem herdada:** o serviço de estorno defeituoso já existia na main anterior aos lotes. A correção mantém escopo de estorno **integral**, sem adicionar os produtos/restituição parcial da proposta nova.
- Operação e execução identificadas são criadas numa única gravação CAS no agregado Payment, antes do efeito. Não existe READY persistido. Operação congela pagamento/consumer/provedor/método/identificador/valor/moeda; metadados históricos são preservados. Campo reservado e dado malformado não viram ausência de operação.
- `UNKNOWN`/`PENDING` nunca autorizam novo POST. Reconciliador só consulta, inclusive após crash entre commit e POST ou antes de salvar o retorno. Pix consulta ID de devolução exato; cartão tem GET/parser estrito separado do parser tolerante legado: ID explícito e centavos inteiros, sem arredondamento/fallback. Confirmação exige mesmo ID/valor e estado final do provedor.
- Transição confirmada + `REFUNDED` + outbox são o mesmo save transacional. `PROCESSING`/`EM_PROCESSAMENTO` não publicam evento definitivo; Fiscal não precisou alteração.
- Worker lê apenas IDs, isola falhas de cada agregado e pagina por cursor de identidade estável; não fica preso no primeiro JSON corrompido com batch 1. Query usa índice parcial `0030_bright_gideon`, gerado pela sessão raiz; nenhum motor/tabela paralela.
- Admin lista/detalhe/retorno incluem DTO de operação. Metadados reservados são omitidos em `toPaymentView` público/self-service. Painel busca fonte após erro/timeout, acompanha estado por polling sem consultas sobrepostas e não reabilita pedido por GET `PAID` que possa anteceder commit. Compara versões para não substituir confirmação nova por resposta antiga.

## Evidências e pendências de validação

- Sessão raiz comprovou red inicial: 3 falhas. Primeira rodada coordenada após correção: 8 testes novos / 25 asserts; 10 regressões de estorno / 26 asserts; 2 entradas reservadas / 7 asserts; 3 SQL / 12 asserts, todos sem falha.
- Após revisão independente, árvore recebeu parser estrito, UI de refresh/polling e cursor batch 1. Os resultados anteriores não encerram essas mudanças: repetir `refund-operation-review009.test.ts` (agora 10 casos), `refund-payment.test.ts`, `refund-observation.test.ts`, entradas `review009`, SQL `outbox-atomicity.test.ts -t review009` e `admin/tests/refund-confirmation.test.tsx`.
- Nenhum teste/typecheck/build foi executado pelo agente; apenas formatação/imports em arquivos próprios, coordenando execuções e geração com a sessão raiz. Nenhuma API real de pagamento foi chamada. Status permanece `valid` até provas atuais e gates finais; nenhum commit/push.


### Prova coordenada posterior (sessão raiz)

Após parser estrito, cursor e refresh: 10 regressões novas / 33 asserts, 10 de refund / 26,
3 de parser / 4, 3 SQL / 13 (inclui batch 1 em dois ticks), Admin 1 / 6,
21 Efí gateway, 15 client, 21 process, 27 subscription e 27 aggregate, todos sem falha.
Duas entradas reservadas também verdes em arquivos completos. Correção de conservação
com crédito de troca foi registrada separadamente em issue_011; não se declara encerrada
esta revisão antes de validar a integração atual e os gates globais. Nenhuma API real de dinheiro.


### Verificação final após integração com a issue011

Sessão raiz confirmou, na árvore financeira congelada: 10 casos de estorno durável /
33 asserts (`final-009-after011.log`), 8 de primeira cobrança / 54
(`final-first-charge-after011.log`), Admin 2 / 12 (`final-009-011-admin-closed.log`)
e arquivo SQL completo 16 / 70 (`final-financial-sql-all.log`), todos sem falha.
Crédito/troca 21 / 70 e Funnel completo 40 / 281 também verdes nesta integração.
Logs em `C:/Users/tocha/projects/sistema-zero/.tmp/review-19-lotes/testes/`.
Mantém escopo de estorno integral durável e origem herdada; a conservação da captura
com crédito é documentada separadamente na issue011. Código congelado; status `valid`
enquanto revisão/gates globais estão pendentes. Não representa resultado de CI/build/deploy.


## Fechamento da correção pela sessão principal

A reprodução, a regressão local e a revisão das integrações confirmam a correção deste achado. O conjunto financeiro final e seus resultados estão em `docs/familias-e-escolas/revisao-staging-fase1/evidencias.json`. A [conferência de tipos dos 14 pacotes afetados](https://github.com/informach/sistema-zero/actions/runs/46306415376), no SHA `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`, concluiu os quatro grupos com sucesso.

Estado `resolved` refere-se ao achado de código e às provas descritas. CI global e implantação permanecem gates separados; consultar o workflow canônico antes de liberar a base. As notas `valid` acima registram momentos anteriores da revisão.
