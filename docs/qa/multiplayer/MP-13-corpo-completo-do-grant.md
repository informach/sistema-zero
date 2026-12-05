# MP-13: corpo completo da primeira entrega

Checkpoint 1 do plano de recepção, em 01/12/2026. O Core agora valida o corpo completo do grant financeiro, além do envelope de 72 KiB já existente. A entrada exige recibo original, conta, captura, data, termos, política e fulfillment; campos planos divergentes, versões desconhecidas e campos extras são recusados. A assinatura recorrente exige a mesma origem/intervalo e período positivo. Uma captura posterior pode ser entregue sem se passar pela inicial.

O teto de transporte é 148 KiB, considerando a duplicação de fulfillment dos campos de compatibilidade. Um teste usa fulfillment próximo de 48 KiB e recibo próximo de 72 KiB, com emojis e acentos; o corpo ultrapassa 72 KiB e continua válido dentro do teto completo. Os dois grafos são isolados do objeto de entrada. O limite bruto será aplicado também no Gateway e em Members nos checkpoints seguintes.

Revisão: 69 testes do diretório commerce passaram, 282 verificações; tipos Core passaram; Biome conferiu e formatou os três arquivos TypeScript. Nenhum serviço foi publicado. Este checkpoint não liga a recepção nem concede acesso e não encerra o bloco 4 ou MP-13.
