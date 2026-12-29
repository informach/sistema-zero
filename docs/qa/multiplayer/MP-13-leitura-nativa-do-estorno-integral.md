# MP-13: leitura nativa do estorno integral

01/12/2026. Continuação do plano `2026-12-01-prova-de-estorno-integral.md`. Checkpoint de leitor canônico, gateway e proteção SQL revisado. MP-13 e a entrega financeira completa permanecem abertos.

O gateway qualifica separadamente o recibo integral presente no detalhe Pix autenticado. A ausência de liquidação efetiva não elimina a advertência. O contrato de consulta da [Efí](https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas/) retorna recebimentos e devoluções no detalhe; a liquidação exige os campos efetivos documentados na [gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/). Não foi inventado um horário quando esse campo falta nem acrescentada pesquisa por contato ou histórico.

O leitor existente de liquidação agora consome a prova integral. Primeiro grava a advertência na fonte. Se ela é nova, exige uma segunda consulta real iniciada na nova revisão persistida, no máximo uma vez. Se essa consulta falha, o sinal negativo permanece gravado e o primeiro recibo não é reutilizado. Se a fonte muda durante a rede, o CAS recusa a confirmação. O início da consulta final continua até o commit; consultas são externas aos locks.

Captura PENDING permanece em conferência. REFUNDED local prevalece e não causa outra consulta nem outro evento. Os consumidores existentes compartilham esse leitor; não há motor ou tabela paralela.

A migration customizada privada 0041 passou a proteger também a prova integral: estrutura estrita, propriedade, somas exatas, IDs únicos e limites, revisão original, lease, datas efetivas, imutabilidade e resolução por recibo correspondente. A fonte não pode ter prova removida, valor/identidade alterados ou operação local fabricada. A operação SUCCEEDED exige correspondência causal; SUPERSEDED conserva a execução anterior e eventual recusa. Uma gravação direta sem o diário correspondente é recusada no commit. Snapshots históricos não foram reescritos.

## Verificação

- Leitor e transporte: 31 testes passaram, zero falhas, 108 asserções. Antes da implementação, os casos de confirmação e segunda consulta reproduziram a ausência dessa ligação. Duas expectativas iniciais de fixture foram corrigidas: evento de criação não é evento monetário e o concorrente precisa usar um método real do agregado.
- Payments completo sem banco: 729 passaram, 336 pulados, zero falhas, 2.612 asserções em 76 arquivos.
- PostgreSQL/Redis descartáveis: 289 passaram, cinco pulados, zero falhas, 1.486 asserções em 21 arquivos. Inclui prova sem advertência prévia, confirmação com/sem operação local, recusa de lease ausente, publicação sem diário, formas inválidas e alteração/remoção por SQL direto.
- Typecheck completo de Payments passou. Biome dos seis arquivos TypeScript passou após formatação; whitespace limpo.

Recibos: `.cache/mp13-full-refund-{sql-guard,consumers-db,consumers-payments,consumers-types}.log`.

## Trabalho ainda necessário

O serviço de pedido/conciliação local ainda tem um caminho legado que usa a hora operacional como data de devolução e aceita o total original do cartão como valor estornado. Esse caminho será corrigido antes de habilitar ou publicar o lote. A matriz integrada com HTTP/worker, crédito em uso, duas conexões para a prova integral e saturação de histórico permanece pendente. Os testes atuais não são homologação bancária. Nenhum deploy, operação financeira real ou mudança de cliente ocorreu.
