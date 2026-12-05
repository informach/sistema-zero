# Compra acumulada: relógio do ensaio SQL

O CI `47236861252` reprovou a expectativa de duas compras futuras em `financial-source-inbox.test.ts`. O ensaio usa dinheiro e contratos reais dos serviços em banco próprio, mas controla a hora da unidade de escrita em `observedAt + 100 ms`. A leitura usava `new Date()` do sistema. Num runner rápido, a leitura ainda podia anteceder o recibo recém-gravado.

A função SQL exige `head.updated_at <= as_of` e `receipt.recorded_at <= as_of`; uma leitura anterior ao recibo fica em revisão. Essa proteção de produção é correta e foi preservada.

O teste passa a consultar o maior dos três instantes controlados de escrita, em SQL, reader, HTTP e cards. Também acrescenta a negativa explícita no instante anterior ao último recibo, exigindo `access-observation-unavailable`. Não há sleep, janela de tolerância ou permissão futura inventada.

Conferência isolada com migrations oficiais e Payments reais: 1 teste, 31 asserções, nenhuma falha. Conserva as três janelas originais de seis meses, a união dos períodos e os limites exatos; o prazo original da compra e o recibo persistido não são reescritos. A suíte integral do arquivo e o CI da composição atual ainda precisam passar.
