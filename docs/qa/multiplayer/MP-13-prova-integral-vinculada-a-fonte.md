# MP-13: prova integral vinculada à fonte

01/12/2026. Revisão do checkpoint interno de agregado, auditoria e diário do plano `2026-12-01-prova-de-estorno-integral.md`. A entrega 2 desse plano e MP-13 continuam abertas.

A prova reservada identifica Payment, consumidor, revisão CAS original e início/fim da leitura. Confere identidade nativa, método, moeda, principal e data efetiva. Entradas públicas não podem fornecer essa metadata e os DTOs não a expõem. Cópias defensivas impedem modificar a prova pelo getter ou snapshot.

A confirmação integral usa a transição e o evento existentes. Fecha as advertências abertas sem alterar o histórico, exige leitura iniciada depois da advertência e conserva os quinze segundos originais. Uma captura PENDING não se torna PAID artificialmente. A liquidação já conhecida é idempotente.

Uma operação local só fica SUCCEEDED quando seu ID, principal e cronologia correspondem ao recibo efetivo. Nos demais casos, SUPERSEDED encerra a operação sem afirmar que ela executou a devolução ou que falhou. Uma recusa anterior permanece no histórico. O Admin diferencia esse encerramento e não oferece outro envio como se ainda estivesse pendente.

A revisão com PostgreSQL encontrou e corrigiu uma incompatibilidade real: o diário exigia que a conclusão operacional fosse a própria data monetária e desconhecia SUPERSEDED. Com a prova vinculada, o diário usa a liquidação nativa; registros antigos sem esse campo conservam sua serialização e compatibilidade. Essa compatibilidade histórica não qualifica novas observações legadas como prova integral.

## Verificação

- Onze testes do agregado: 62 asserções, zero falhas.
- Payments sem banco: 724 passaram, 335 pulados, zero falhas, 2.584 asserções em 76 arquivos.
- PostgreSQL e Redis descartáveis: 288 passaram, cinco pulados, zero falhas, 1.454 asserções em 21 arquivos. Inclui devolução externa sem operação, operação local correspondente e operação supersedida, com datas monetária e operacional distintas, evento único e diário canônico.
- Admin: três testes do componente, 18 asserções, zero falhas, incluindo ausência de segundo POST nos dois estados finais.
- Tipos completos de Payments e Admin passaram. Biome dos onze arquivos e `git diff --check` passaram.

## Limites

O novo método ainda não é chamado pelo serviço local, gateway, HTTP ou worker. O leitor legado de operação local ainda precisa de correção da data efetiva e da interpretação do total do cartão. A proteção SQL da nova metadata reservada ainda será implementada antes da habilitação. Crédito em uso e a matriz integrada permanecem pendentes. Não houve publicação, operação financeira real, alteração de cliente nem homologação bancária.

Recibos em `.cache/mp13-owned-refund-evidence-*`; o último typecheck completo do Admin também foi acompanhado diretamente até saída zero.
