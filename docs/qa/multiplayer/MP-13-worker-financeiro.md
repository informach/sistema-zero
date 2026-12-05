# MP-13: worker financeiro

O orçamento deste checkpoint foi ampliado posteriormente na [composição do consumidor](MP-13-composicao-privada-do-consumidor.md): worker de até 65 segundos e reserva de até 75, conservando os quinze segundos da prova monetária. As evidências abaixo descrevem o lote original.

O worker consome até quatro notificações de fontes diferentes por instância. A reserva SQL termina antes de chamar o reconciliador; duas réplicas compartilham as reservas duráveis. Chamadas simultâneas a `runOnce` compartilham a mesma execução. Seu retorno conta trabalhos reservados, não concessões financeiras bem-sucedidas.

Cada trabalho conserva separadamente o consumidor autenticado e passa uma cópia da referência ao processador. O prazo de processamento é de até 35 segundos e sempre termina pelo menos cinco segundos antes do vencimento conhecido da reserva. Esse limite não altera o prazo da prova monetária. Cancelamento interrompe a espera inclusive de porta não cooperativa; o reconciliador real reconfere o sinal antes das escritas e após esperas. Uma resposta atrasada não confirma a fila. Encerramento é terminal e não agenda novo polling.

Resultados aplicados, atualizados, obsoletos e de conta excluída confirmam somente a versão observada válida. Original, comprador, primeira entrega, conta inativa e financiamento ainda pendentes conservam o trabalho com backoff. Conflito imutável exige revisão. Conta inativa e crédito não qualificado agora têm subtipos internos específicos, preservando a compatibilidade das exceções anteriores. Exceções de rede e falha de confirmação mantêm a possibilidade de retomada. Telemetria recebe apenas códigos fixos; mensagens privadas não são armazenadas nem enviadas ao callback.

## Provas

- Revisão integrada em PostgreSQL/Redis descartáveis: **127 passaram, nenhuma falha, 900 asserções em cinco arquivos**, `.cache/mp13-financial-worker-reviewed-sql.log`. Inclui fila, worker, upgrade, primeira compra/reconciliação e inbox. A execução anterior de dois arquivos teve 48 testes; os conjuntos se sobrepõem.
- **13 cenários do worker** usam fila SQL real: duas réplicas, oito fontes processadas em paralelo em lotes de quatro, pools de uma conexão livres durante RPC, versão nova durante reserva, pendências, conflito, erro privado, observabilidade que lança exceção, deadline não cooperativo, resposta atrasada, stop durante processamento e durante retorno do claim, polling único, falha SQL real na reserva e na confirmação, retomada e regressão de versão.
- A suíte de primeira compra acrescenta fila → worker → reconciliador → ledger/Journal reais de Payments → transação de Members. Estorno retira o acesso sem reescrever o recibo; reentrega paga antiga não reabre o curso. Original ainda não entregue permanece pendente sem criar matrículas. A recuperação original usa a fronteira controlada dessa fixture; seu HTTP/SQL é qualificado em relatório próprio, não é uma prova completa de todos os serviços neste mesmo processo.
- Regressão completa de Members: **3.096 passaram, 886 SQL pulados, nenhuma falha, 27.412 asserções em 452 arquivos**, `.cache/mp13-financial-worker-members-full.log`. SQL foi executado separadamente acima.
- Tipos atuais de Members e do grafo de testes Multiplayer passaram com código zero, `.cache/mp13-financial-worker-{members,test}-types.log`. Biome dos cinco arquivos TypeScript e diff sem erros.

## Continuidade

Worker implementado e revisado como componente privado, ainda sem composição no serviço ou ativação de ingresso. Não confirma primeira entrega ou crédito não qualificados. MP-13 continua aberto para esses caminhos e a matriz completa. Não houve push, merge, deploy, variável nova, migration adicional ou banco remoto neste checkpoint.
