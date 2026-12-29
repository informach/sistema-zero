# MP-13: composição privada do consumidor

A fábrica real de Members compartilha Auth, recuperação do original, observação monetária, grants e unidade financeira entre a entrega paga e o processador da fila. O receiver antigo foi incorporado a essa fábrica, sem manter uma composição paralela. Configuração incompleta continua sem receiver/worker. O `start` inicia o worker, e o `stop` interrompe seus trabalhos antes de fechar SQL, em paralelo ao encerramento da publicação. Uma falha de claim não impede o encerramento dos recursos.

O ingresso público de `entitlement_source.changed` continua respondendo 503. A porta de recepção durável ainda não foi exposta por uma rota nova. Esta entrega prepara a composição interna; não substitui crédito, ingresso e matriz final.

## Revisão do orçamento

A revisão reproduziu que os 35 segundos anteriores eram menores que o orçamento da recuperação completa. O receiver pago já tem 35 segundos para Auth, nova observação financeira e commit. A recuperação do original e a conferência anterior a Auth acrescentam até dois RPCs de doze segundos, totalizando 59 segundos no limite contratual. O teste falha com o valor anterior e passa com o ajuste: `.cache/mp13-financial-budget-{red,green}.log`.

O worker agora tem até **65 segundos**, limitado também pelo tempo restante da reserva; a reserva durável tem até **75 segundos**. A validade monetária permanece em **quinze segundos**, com nova consulta e conferências dentro do commit. Não existe renovação da prova por um timer de agendamento. A migration **0214**, gerada pelo comando oficial, altera somente o check da duração da reserva. Preserva os arquivos de migrations anteriores e não atualiza dados de negócio.

O upgrade real conserva sem alteração uma reserva de 45 segundos criada na base anterior, permite sua conclusão pelo token original, aceita uma nova reserva de 75 segundos e recusa 76. Também conserva registros de acesso anteriores e replay idempotente. Os snapshots mantêm todas as outras tabelas. Migrations precisam preceder o novo writer no rollout; o writer anterior continua compatível com o check ampliado.

## Evidências

- PostgreSQL/Redis descartáveis, revisão integrada: **138 passaram, nenhuma falha, 1.148 asserções em cinco arquivos**, `.cache/mp13-financial-consumer-composition-reviewed-sql.log`. Inclui grants/reconciliação, worker, fila, upgrade e inbox.
- Conferência final do upgrade após fixar o mesmo instante SQL para os dois campos da reserva antiga: **quatro passaram, nenhuma falha, 354 asserções**, `.cache/mp13-financial-consumer-budget-upgrade-final.log`. Os conjuntos se sobrepõem.
- Members completo: **3.097 passaram, 895 SQL pulados, nenhuma falha, 27.414 asserções em 453 arquivos**, `.cache/mp13-financial-consumer-composition-members-full.log`. SQL foi exercitado separadamente acima.
- Tipos atuais de Members e grafo de testes Multiplayer passaram com código zero: `.cache/mp13-financial-consumer-composition-{members,test}-types.log`. Biome verificou os dez arquivos TypeScript alterados sem erros; diff limpo.

O teste da fábrica usa HTTP local de verdade, verifica HMAC de Members e token de Auth e obtém a observação do ledger/Journal SQL reais de Payments. Prova comprador pendente sem consulta a Auth ou concessão, retomada para primeira entrega, ordem recuperação → conferência monetária → Auth → observação nova, e estorno posterior retirando acesso. Os pools de Members têm uma conexão e precisam permanecer livres durante cada chamada HTTP. As respostas de Auth e a fronteira HTTP do Gateway/Funil são controladas nesse teste; o encaminhamento real entre esses serviços tem ensaios próprios, sem afirmar que esta fixture substitui a matriz completa.

Somente desenvolvimento local: sem push, merge, deploy ou banco remoto. MP-13 permanece aberto.
