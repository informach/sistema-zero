# MP-13: produtores da identidade inicial

01/12/2026. Bloco 2 do plano de identidade inicial concluído e revisado. Projeção/qualificador e recuperação do Funil ainda não consomem a identidade; o teste de regressão do aviso posterior no Funil continua vermelho para esses blocos. Não publicar o lote parcial.

Criação comum e preparo da primeira cobrança com preço especial conservam a identidade nativa inicial no pai antes de materializar o filho. O helper compartilhado materializa somente a cobrança daquele ID comprovado, confere posse e liga o ID local pela unidade financeira. Estado PENDING não se torna PAID por essa ligação. A liquidação continua exigindo o GET original, valor, data e período próprios; a referência não substitui esse contrato.

Reenvio com pai durável recupera a cobrança original por consulta, sem outro POST de criação. O caminho promocional conserva seu protocolo existente de preparo/ativação. A conciliação/worker também pode recuperar o filho inicial quando chega primeiro um aviso de outro ciclo, usando o ID comprovado no pai. O aviso posterior não fornece o papel inicial e seu dinheiro segue sendo registrado separadamente.

Uma corrida de INSERT só é reaproveitada para as duas constraints de identidade/idempotência conhecidas, seguida de nova leitura e conferência da posse. Falha de outbox ou outro erro não é convertida em sucesso. Duas conexões SQL materializam o mesmo filho, sem duplicar evento, dinheiro ou ciclo. As fixtures usam o mesmo repositório de pagamentos no double da assinatura; não é criada autoridade a partir do aviso.

Verificação e revisão:

- Os testes vermelhos mostraram ausência da identidade retida nas duas criações. Matriz dos dois serviços: 55 passaram, zero falhas, 241 asserções. Inclui identidade persistida antes do filho, falha de gravação após o pai, reenvio sem novo POST, expiração do recibo HTTP genérico e aviso posterior recuperando a inicial PENDING sem promovê-lo ao papel dela.
- PostgreSQL real: 45 passaram, zero falhas, 347 asserções, nas matrizes de criação/recuperação e binding. A corrida de materialização usa dois repositórios/conexões reais.
- Payments completo: 759 passaram, 378 pulados, zero falhas, 2.784 asserções em 80 arquivos.
- Tipos completos de Payments, Biome dos 13 arquivos TypeScript e whitespace passaram. A revisão corrigiu assinaturas das interceptações do double e estreitou os valores nullable dos testes, sem casts para ocultar erros.

Recibos `.cache/mp13-initial-native-{producers-red,producers-reviewed-first,sql-first,regression-final,payments-types-reviewed}.log`. Nenhuma migration adicional, variável nova, publicação ou operação bancária real neste bloco. Recuperação sem identidade nativa comprovada continua sem adivinhação; os demais blocos da primeira entrega e de MP-13 permanecem obrigatórios.
