# MP-13: qualificação da devolução integral Pix

01/12/2026. Checkpoint 1 do plano `2026-12-01-prova-de-estorno-integral.md`. Qualificação pura e contrato de evidência concluídos/revisados; ainda sem ligação ao agregado, HTTP, worker ou operação de estorno. Nenhuma operação financeira real.

O assessor exige txid/método próprios, principal e moeda, recebimentos e devoluções identificados, valores exatos em centavos e liquidação efetiva. O conjunto de parciais só comprova o integral se cada recebimento e o principal inteiro tiverem sido devolvidos. Duplicatas de recebimento, ID dentro do mesmo recebimento ou rtrId global são recusadas. Um mesmo ID de API em recebimentos distintos não é tratado como identidade global: cada recibo mantém seu e2eId e cada devolução seu rtrId.

A data efetiva é o último instante de liquidação confirmado. A referência do conjunto é um rtrId real dessa liquidação, escolhido deterministicamente, sem inventar um ID agregado. O contrato guarda todos os recibos efetivos que sustentam a soma. Ordem de retorno e fusos equivalentes não alteram o resultado canônico; a entrada não é modificada. Horário de solicitação não substitui liquidação. Dado de contato ou mensagem livre não entra na prova.

Processamento, recusa, parcial, data ausente/inválida/futura, identidade divergente, duplicata e estouro de orçamento não dão confirmação. Há cem recebimentos e cem devoluções no total, sem truncamento. A qualificação recebe o instante confiável da observação explicitamente; não usa esse relógio como data monetária. Valores seguem o limite decimal documentado do Pix. O schema estrito também recusa metadata monetária inválida sem lançar conversão BigInt antes da validação.

Base primária: [Efí, gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/) e [OpenAPI do Banco Central, schemas Devolucao](https://github.com/bacen/pix-api/blob/master/openapi.yaml). Não houve homologação com recebimento/devolução reais. O detalhe documentado do cartão não fornece a mesma prova integral; não foi acrescentado parser de campos presumidos.

## Evidência e limite do checkpoint

- Dezenove testes direcionados passaram, zero falhas, 42 asserções. A primeira execução ficou vermelha pela ausência do novo módulo, antes da implementação.
- Payments completo: 713 passaram, 332 pulados, zero falhas, 2.522 asserções em 75 arquivos. Pulados não qualificam SQL.
- Tipos completos de Payments passaram; formatação e whitespace limpos. Nenhuma migration ou variável nova.

Recibos locais: `.cache/mp13-full-refund-evidence-{red,green,unit,payments,types}.log`.

Forma e integridade não são autenticação nem propriedade local. Ainda é necessário vincular essa evidência à fonte/versionamento originais e ao leitor autenticado, persistir a auditoria reservada, resolver os sinais pelo caminho canônico e garantir o prazo original no commit. O leitor legado de operação local ainda precisa separar data efetiva e conclusão operacional. Nenhuma dessas ligações está sendo declarada pronta por este checkpoint.
