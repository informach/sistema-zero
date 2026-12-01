# MP-13: sinais explícitos de revisão financeira

30/11/2026. Lote privado, sem push, deploy ou escrita em clientes. Não encerra MP-13.

## Contrato e decisão

A observação estrita conserva identidade, principal e método e agora separa `MANUAL_SETTLEMENT`, `CONTESTED` e `REFUND_OBSERVED` da data paga. O leitor de liquidação verifica identidade/método/moeda antes de emitir `PROVIDER_FINANCIAL_REVIEW_REQUIRED`. A fila usa seus motivos finitos existentes, sem transformar essa ocorrência em falha transitória ou confirmação de estorno.

Pix com devolução estruturada recebe revisão e `paidAt: null`. Parcial, pendente e recusada não provam estorno integral. Formato/ID/status/valor inválidos continuam rejeitados. Uma recusa isolada não resolve uma revisão anterior: a resolução identificada da fonte ainda pertence à integração das entregas 3/4.

## Fontes e limite externo

- A [tabela oficial Efí](https://dev.efipay.com.br/docs/api-cobrancas/status/) distingue `settled` de `paid`, e descreve `refunded` sem comprovar por si só o valor ou instante efetivo da devolução.
- O [detalhe/listagem de boleto](https://dev.efipay.com.br/docs/api-cobrancas/boleto/) publica detalhe em espera, com histórico textual. A listagem beta possui `paid_at`, mas seu exemplo é inconsistente quanto ao valor pago e estado. O [SDK PHP oficial](https://github.com/efipay/sdk-php-apis-efi/blob/main/examples/charges/billet/listBillets.php) confirma filtros e `date_of`, não corrige essa ambiguidade do recibo. Context7 não retornou prova adicional desse contrato.
- A [gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/) distingue solicitação, liquidação e estado de devoluções. Hora de solicitação não é hora de estorno efetivo.
- As sondagens anteriores foram somente SELECT readonly nas bases reais, limitadas a dois boletos pagos por ambiente, sem encontrar candidatos. Nenhum GET financeiro, criação ou alteração real ocorreu nessas sondagens. Isso não homologa o formato pago.

Decisão: nenhuma consulta beta foi promovida a prova financeira. Não deduzir liquidação de mensagens, hora de emissão, ordem de resultados ou relógio local. A homologação externa do boleto continua pendente e visível no plano.

## Verificação e revisão local

Três regressões falharam antes da implementação por ausência do sinal explícito. Depois da correção:

- Payments completo: **660 passaram, 309 pulados, zero falhas**, 2.345 asserções em 71 arquivos. Os pulados exigem SQL opt-in e não contam como qualificação SQL.
- PostgreSQL real descartável, fila/recuperação/criação: **38 passaram, zero falhas**, 292 asserções. Confirmação manual continua sem captura e uma confirmação paga posterior liquida a mesma compra uma vez.
- TypeScript completo de Payments: zero erros. A primeira execução detectou inferência larga de uma tabela de casos de teste; corrigida com tuplas readonly, sem cast de resposta ou supressão.
- Transporte nativo com fetch controlado: três sinais de Cobranças e devolução Pix preservados, quatro GETs de recursos, nenhum comando financeiro. O OAuth controlado não representa homologação Efí.
- Revisão conferiu precedência de identidade sobre advertência, status não textual, JSON malformado, valor acima do recebimento e ausência de data inventada.

Recibos ignorados: `.cache/mp13-review-signals-{red,payments,types,db}.log`. Persistência da revisão na captura/diário e evolução do recibo Pix ainda são as próximas entregas. Um erro operacional sozinho não revoga uma autoridade positiva já gravada.
