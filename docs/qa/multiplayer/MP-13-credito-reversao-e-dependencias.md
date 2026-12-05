# MP-13: crédito, reversão e dependências

01/12/2026. O bloco 2 de `2026-12-01-prova-de-estorno-integral.md` foi concluído e revisado. A matriz integrada e de limites, primeira concessão e consumidor de MP-13 continuam abertos. Nenhum push, deploy, operação financeira real ou alteração de cliente.

Quatro reproduções demonstraram que uma origem em conferência ainda reservava/iniciava crédito e que REFUNDED histórico somado ao total original do cartão liberava crédito aplicado. O agregado, a conferência anterior ao efeito e a guarda SQL agora impedem nova autorização nessas condições. Não apagam crédito UNKNOWN/APPLIED. Uma advertência durante um efeito já autorizado não esconde o pagamento real do destino: a captura e o crédito aplicado continuam registrados, sem outra ativação ou estorno automático.

Outra reprodução demonstrou uma liberação indevida quando o destino recebia um pagamento durante a consulta de reversão. A primeira tentativa de fixture foi corrigida para usar a confirmação canônica de ciclo FAILED para PAID; o teste então reproduziu a liberação incorreta. O leitor passou a usar a liquidação canônica e o detalhe estrito da assinatura, com dono, primeira captura, método, moeda, valor, plano, intervalo e repetições. Conserva advertências e recusa respostas sobre versões alteradas. Um REFUNDED histórico sem prova integral qualificada continua insuficiente, inclusive após o cancelamento do destino.

A confirmação devolve um contexto privado para o mesmo save que libera o crédito e reserva o estorno. O repositório conserva o início real das duas leituras e as versões do destino. Não há RPC sob lock. O diário trava a origem e a assinatura dependente por identidades de lock ordenadas, inclusive se houver colisão de hash; a guarda SQL confere e mantém locks das linhas dependentes até o commit. Verifica proprietário, primeira cobrança, preço/crédito, estados, ausência de pagamento e ledger e idade da execução. A prova integral, quando disponível, deve ser qualificada na própria fonte. Novo contexto não é variável de ambiente nem entrada pública.

Em PostgreSQL, uma alteração da cobrança ou assinatura depois do GET impede a liberação. Falta de contexto, leitura vencida e falha no outbox desfazem o save. Duas conexões reais demonstraram que um writer do destino espera o commit da origem; não há intervalo entre a conferência da dependência e sua liberação. A revisão também reproduziu e corrigiu a aceitação SQL de motivo de liberação nulo, usando comparação que não trata NULL como motivo válido.

## Verificação

- Crédito na aplicação: 29 testes, 106 asserções, zero falhas. Inclui fonte em conferência, efeito em voo, legado sem prova e pagamento tardio.
- Payments completo: 743 passaram, 345 pulados, zero falhas, 2.678 asserções em 77 arquivos.
- PostgreSQL/Redis descartáveis: 298 passaram, cinco pulados, zero falhas, 1.536 asserções em 21 arquivos. Inclui reversão legítima de destino não pago, falta de contexto, versões alteradas, outbox, expiração e duas conexões.
- Tipos completos de Payments e Biome dos dez arquivos TypeScript passaram; whitespace limpo. O DTO administrativo conserva o diagnóstico finito, agora calculado pelo getter compartilhado do agregado. Sua interface não mudou neste checkpoint.

Recibos: `.cache/mp13-credit-reviewed-source-{red,unit,db}.log`, `.cache/mp13-credit-reversal-{race-red,null-reason-red,db-basis}.log` e `.cache/mp13-credit-complete-{payments,db,types}.log`.

## Fronteira

O contrato atual do cartão não comprova soma e data integralmente devolvidas. Não foi criado recibo fictício para liberar crédito; esse caso continua retido. Reversão de destino realmente não pago exige evidência atual e commit conjunto. Datas monetárias não são substituídas pelo relógio da consulta. A migration 0041 permanece privada e foi aplicada somente em bancos descartáveis, sem reescrever dinheiro ou snapshots históricos.

O leitor de direitos da primeira compra com crédito ainda precisa conferir o financiamento original e sua situação atual. Uma captura tardia permanece um fato financeiro; isso não demonstra, por si só, direito a uma promoção financiada por crédito já liberado. Essa aceitação foi registrada explicitamente em MP-13, antes de habilitar o consumidor. O checkpoint local não é homologação dessa cadeia nem da API bancária.
