# Alteração recorrente: uma execução financeira por intenção

Correção FAM40 da revisão autorizada da proposta completa. O protocolo atual repete PUT de
estado absoluto enquanto outro PUT ainda pode estar em voo. Igualdade de valores não cerca
operações sucessivas: um executor antigo pode restaurar um valor superado.

A reserva guarda uma execução identificada antes do efeito. Só o vencedor desse CAS pode
chamar a operadora, uma vez. A repetição consulta o registro; não chama PUT. A operação fica
aberta enquanto o executor não conclui. Resultado de rede incerto vira revisão e bloqueia
nova intenção; tempo ou observação do valor anterior não provam ausência de efeito.

O SDK desliga repetição automática apenas neste caminho identificado. O preço do agregado
só muda após ACK positivo da tentativa única e consulta do valor correto, sem cobrança nova
surgida na janela. ACK/observação perdidos conservam o fato durável e a mesma execução. Não
inventa callback de sucesso, PAID ou autorização humana nova. Nenhum débito é disparado aqui.

A estrutura privada é estrita e pertence ao agregado de assinatura/CAS existente. A mudança
não usada em produção não exige migração de clientes; metadados ausentes dos demais produtos
continuam significando nenhum ajuste. Não criar tabela paralela de estado nem travar SQL
durante RPC. O estado de revisão continua explícito; a conciliação sem prova não é automatizada.

Provas: CAS de payload divergente; duas chamadas do mesmo pedido com PUT bloqueado; intento
seguinte impedido até o fechamento; resposta perdida, próximo ciclo próximo, leitor alterado,
ACK local perdido e rechecagem das demais configurações de primeira cobrança. Toda alteração
preserva o valor/método/chave originais e o reconhecimento real do provedor.
