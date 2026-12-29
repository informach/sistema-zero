# Composição privada do consumidor financeiro

Ligar os componentes já revisados à composição real de Members, sem abrir o evento público ou criar variáveis/credenciais paralelas. Crédito e aceite completo de MP-13 continuam pendentes.

1. [x] Compartilhar Auth, recuperação, observação, grants e unidade financeira na fábrica do consumidor. Configuração incompleta continua sem receiver/worker disponíveis. Referências entram somente pela porta privada da fila, ainda sem rota pública.
2. [x] Ligar start/stop do worker ao ciclo real do serviço; interromper trabalhos antes de fechar SQL. Falha de claim não pode impedir encerramento dos recursos.
   Revisão do orçamento: recuperação, conferência pré-Auth e consulta pós-Auth têm até 12 segundos cada; Auth, até cinco; a prova/commit financeiro, até quinze. Ajustar a reserva de agendamento para 75 segundos e o worker para até 65, com margem de confirmação. Não alterar os quinze segundos da prova. Gerar uma migration nova de ampliação do check, conservando reservas antigas de 45 segundos e sem reescrever histórico.
3. [x] Exercitar a fábrica real contra HTTP local autenticado, com SQL/ledger reais, primeira entrega e estorno. Conferir falta de configuração e observar que não existe RPC sob lock nem permissão obtida do corpo.
4. [x] Revisar regressões/tipos e registrar evidências; comitar localmente. A entrada `entitlement_source.changed` continua 503 até crédito e matriz final.
