# MP-13: cancelamento da atualização financeira

Checkpoint local de 30/11/2026. Sem publicação ou consultas a contas reais. MP-13 continua em andamento.

## Problema reproduzido e correção

Seis regressões reproduziram a ausência de cancelamento recebido: os clientes Members e Funil iniciavam ou conservavam consultas após a interrupção do chamador. O serviço do Funil podia devolver uma observação válida depois dessa interrupção. Os ensaios usam transportes controlados; não representam uma falha observada na produção.

O contexto da porta de refresh agora admite um sinal de cancelamento. Members combina esse sinal com seu teto próprio de doze segundos. Funil transmite o sinal recebido pelo handler até a consulta financeira, que combina cancelamento e teto próprio de dez segundos, incluindo leitura do corpo. Nenhum desses sinais aumenta o lease original da prova. Interrupção anterior impede a chamada; resposta tardia é descartada e seu corpo é cancelado sem aguardar um produtor travado.

A aplicação de refresh confere interrupção antes e depois das consultas de autoridade. O serviço de Members também confere antes da reserva, após reservá-la e antes/durante a normalização transacional. Uma interrupção descarta a observação e libera a reserva pelo token. Se o banco não permitir a liberação, permanece o prazo durável já existente, sem renovação da prova. Commit financeiro concluído não é desfeito pelo cancelamento posterior.

As chamadas comerciais existentes preservam seu tratamento de resposta. O limite de transporte financeiro não pode ser ampliado pela configuração genérica de timeout. Erros desse transporte não devolvem a razão arbitrária do cancelamento ao chamador.

## Evidência e limites

- Antes da correção: 29 testes passaram e seis falharam nos três arquivos de transporte/aplicação.
- Depois: os mesmos **35 passaram, zero falhas, 111 asserções**. Conferem interrupção anterior e durante a consulta, sinal recebido pelo transporte, resposta tardia descartada e cancelamento efetivo do corpo.
- PostgreSQL descartável: **51 passaram, zero falhas, 248 asserções** no conjunto financeiro. Os casos novos conferem reserva realmente liberada, cabeça e observação financeira inalteradas, prova vencida continuando indisponível e nenhuma reserva para pedido já interrompido.
- Tipos completos de Members e testes Multiplayer passaram com Node de 8 GiB. Astro conferiu 485 arquivos com zero erros, zero avisos e 12 hints.
- Core, Members, Gateway, Funil e Payments: **9.439 passaram, 1.107 pulados, zero falhas, 527.962 asserções**, 886 arquivos. Os ensaios SQL desses comandos continuam pulados; a execução com rig acima os distingue explicitamente.
- Pacotes Multiplayer e dependências selecionados pelo runner: **207 passaram, zero falhas, 50.164 asserções**, 28 arquivos, incluindo kernel, clientes e SQL descartável. Biome conferiu os dez arquivos de código alterados sem correções; diff limpo.

O Gateway existente encaminha o sinal ao proxy. Os ensaios novos exercitam os clientes, o handler e a aplicação com portas controladas, além da persistência real em Members. A homologação completa da conexão encerrada em cada ambiente de implantação continua exigida na matriz integrada; não se deduz esse resultado de um `Request` controlado.

Recibos: `.cache/mp13-parent-cancellation-red.log`, `.cache/mp13-parent-cancellation-green.log`, `.cache/mp13-parent-cancellation-sql.log`, `.cache/mp13-parent-cancellation-consumers-all.log`, `.cache/mp13-parent-cancellation-multiplayer-all.log`, `.cache/mp13-parent-cancellation-members-types.log`, `.cache/mp13-parent-cancellation-funnel-types.log` e `.cache/mp13-parent-cancellation-multiplayer-types.log`.

Ainda faltam a composição automática, a reação administrativa e o consumidor completo para encerrar MP-13.
