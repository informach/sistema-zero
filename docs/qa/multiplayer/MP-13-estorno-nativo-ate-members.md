# MP-13: estorno nativo até Members

01/12/2026. Revisão do bloco 4 do estorno integral concluída. Não conclui o consumidor público, a primeira concessão, MP-13 ou a extensão. Somente banco descartável e transporte nativo controlado, sem requisição bancária real.

A matriz atravessa Request HTTP do recebimento, fila SQL, worker, EfiClient/EfiPaymentGateway e parser reais, Payment com seu diário/cabeça/outbox, observação atual e unidade financeira reais de Members, normalização e projeção. O recebimento HTTP é confirmado antes de qualquer GET nativo. Cada fonte tem identidade própria; a fixture compartilhada agora também produz IDs bancários e candidato de callback distintos por pagamento. Valor e identidade recebidos no callback não viram prova monetária.

Dezoito casos cobrem integral, soma de parciais, múltiplos recebimentos, parcial insuficiente, processamento, recusa, data ausente, data futura e duplicação. Cada caso roda com e sem restauração administrativa independente. Integral exige duas consultas quando a advertência é nova e registra o único `payment.refunded`, sem fabricar operação local. Os demais conservam revisão e zero estorno confirmado.

O Multiplayer encerra sua autoridade financeira no instante monetário confirmado. A política individual mantém a graça aprovada de doze meses após o fim de um intervalo passado comprovado; uma captura incerta não inventa esse intervalo nem a graça. Uma restauração administrativa conserva seu próprio prazo. A notícia paga antiga posterior não muda a época, não restaura Multiplayer e não duplica os eventos monetários.

Revisão e evidência:

- Matriz nova isolada: 18 passaram, zero falhas, 378 asserções.
- Matriz nova junto da revisão/capacidade e dos quinze casos anteriores do pipeline: 48 passaram, zero falhas, 731 asserções em dois arquivos; `.cache/mp13-native-refund-members-matrix.log`.
- Tipos completos de Payments e dos testes de Multiplayer passaram, recibos `.cache/mp13-native-refund-{unique-fixture,members}-types.log`. Biome e whitespace passaram.
- As provas complementares de operação incerta, crédito/dependências, concorrência e rollback estão no SQL completo de Payments: 320 passaram, cinco pulados, zero falhas no checkpoint de capacidade. A última suíte completa de Multiplayer antes desta ampliação passou com 170 testes; não se apresenta a soma dos dezoito novos como uma execução completa de 188 testes.

Essa integração começa de uma conta e compra controladas já cumpridas. O transporte financeiro entre os serviços, o recebimento público de `entitlement_source.changed`, a conferência do comprador antes/depois de Auth e a primeira concessão ainda precisam da entrega 5 e dos aceites próprios. O consumidor público continua sem habilitação. Cartão sem prova adicional permanece em conferência; o total original não é valor de estorno. A homologação externa do detalhe de boleto pago permanece pendente, sem fallback inventado.
