# MP-13: pipeline nativo do estorno

Continuação de 01/12/2026: a factory nativa controlada foi movida para `payments/tests/helpers/native-refund-pipeline.ts`, para permitir conferir a mesma origem até Members. Não muda código produtivo. Mantém Request HTTP, worker, parser/cliente reais e transporte que recusa comandos inesperados; exige o ambiente descartável. Pode receber o pagamento Pix de R$ 10 já criado pela fixture de integração. Quem a usa deve restaurar `globalThis.fetch` em finally/afterEach. Os quinze casos originais passaram, zero falhas, 204 asserções; tipos completos de Payments e Biome passaram. Recibos `.cache/mp13-native-refund-shared-fixture-{sql,types}.log`. O fluxo completo até Members continua pendente.

01/12/2026. Bloco 3 de `2026-12-01-prova-de-estorno-integral.md` concluído e revisado. O bloco 4, a integração completa em Members e MP-13 permanecem abertos.

Os testes passam Request/Response pela rota HTTP real do Elysia, serviço de recebimento, fila SQL, worker, handler Pix, cliente/parser Efí, agregado, diário, cabeça e outbox. `Elysia.handle` processa a requisição conforme a [documentação oficial](https://github.com/elysiajs/documentation/blob/main/docs/essential/route.md); não foi aberto um socket público. O transporte bancário é controlado: só admite OAuth com credencial fictícia e GET do detalhe exato. Qualquer origem ou comando inesperado falha. Não houve consulta bancária real, mTLS real, dinheiro, cliente ou deploy.

## Cenários conferidos

- Integral em um recibo, conjunto de parciais e múltiplos recebimentos. Cada devolução conserva identidade/valor; só soma efetivamente liquidada resolve o principal. HTTP confirma o recibo SQL antes de qualquer GET. Callback com valor/e2eId forjados não autoriza dinheiro.
- Parcial, processamento, recusa, liquidação ausente/futura e duplicata conservam a advertência. Uma resposta PAID antiga não a resolve, não publica novo pagamento nem cria prova integral.
- Uma captura local PENDING, mesmo diante de devolução integral nativa, não é promovida artificialmente a PAID/REFUNDED. Mantém revisão e zero eventos monetários.
- Falha no segundo GET mantém a advertência já gravada. Outra instância de worker retoma por consulta nova, sem reutilizar o primeiro recibo nem reenviar efeito.
- A conclusão de um parcial mantém o recibo original e acrescenta o restante com outro ID, valor e liquidação reais. A ocorrência de revisão conserva ID e instante; somente sua resolução muda.
- Falha no outbox ou no diário reverte pagamento, prova e publicação integral. A advertência da gravação anterior permanece. Uma nova consulta depois da falha conclui exatamente um estorno.
- Dois leitores em conexões SQL distintas observam a mesma revisão. Um perde o CAS; seu recibo não é reaplicado sobre a revisão vencedora. Há uma ocorrência, um pagamento original e um estorno.
- Reentrega após REFUNDED, inclusive com resposta paga antiga disponível, não recria dinheiro, consulta ou versão financeira. O instante monetário é o nativo, e não a hora do worker. Não há operação local fabricada.

O corpo financeiro e a prova saneada omitem contato nativo e identidade forjada do callback. O diário e as guardas anteriores continuam conferindo identidade, lease, imutabilidade e tentativas de writer anterior.

## Verificação

- Quinze testes direcionados passaram, zero falhas, 204 asserções.
- PostgreSQL/Redis descartáveis completos: 313 passaram, cinco pulados, zero falhas, 1.740 asserções em 22 arquivos.
- Payments sem banco: 743 passaram, 362 pulados, zero falhas, 2.678 asserções em 78 arquivos. Pulados não qualificam SQL; a execução separada acima o confere.
- Typecheck completo e Biome passaram; whitespace limpo.

Na preparação do teste, o nome SQL foi corrigido de `kind` para `target_kind`, conforme o schema. A fixture de parcial concluído também foi corrigida para preservar o valor do recibo inicial e acrescentar outra devolução, em vez de alterar o mesmo ID. Não foram necessários ajustes de runtime para fazer essa matriz passar.

Recibos locais: `.cache/mp13-native-refund-pipeline-{db,all-db,payments,types}.log`.

## Próximo aceite

Ainda é necessário exercer os limites de histórico, quantidade/tamanho da fonte e prova, além da matriz completa até a normalização e primeira concessão em Members. O consumidor público de direitos continua fechado. A capacidade atual do contrato de cartão e a qualificação externa de boleto permanecem explicitamente limitadas; não foram criados campos ou comprovantes presumidos.
