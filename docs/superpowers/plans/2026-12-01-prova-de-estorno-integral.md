# Prova de estorno integral na fonte existente

Continuação da entrega 4 de `2026-11-30-qualificacao-financeira-e-estornos-externos.md`. Execução sequencial com revisão por checkpoint, sem publicação ou operações financeiras reais. MP-13 continua aberto.

## Evidência e limites do provedor

- [Efí, gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/) distingue a solicitação da liquidação. O exemplo DEVOLVIDO inclui `horario.liquidacao`, valor, `id` e `rtrId`; uma solicitação em processamento não prova devolução efetiva.
- [Contrato primário do Banco Central](https://github.com/bacen/pix-api/blob/master/openapi.yaml), schemas `Devolucao` e `DevolucaoSolicitada`: cada devolução tem identidade e valor próprios; a soma não pode ultrapassar o recebimento. `rtrId` tem 32 caracteres alfanuméricos. Não contar a mesma devolução duas vezes.
- [Efí, cartão](https://dev.efipay.com.br/docs/api-cobrancas/cartao/): estorno admite valor parcial. O detalhe documentado apresenta `total` como valor original da transação, sem comprovar nele o valor efetivamente devolvido ou sua data. Não transformar `total + refunded` em prova integral externa ou interpretar mensagens livres do histórico como recibo. Sem um contrato verificável adicional, cartão conserva revisão; não inventar `refunded_at` ou um endpoint.
- O leitor de operações locais também precisa de revisão: hoje registra o relógio da consulta como `metadata.refundedAt`, e o parser de cartão fornece o total original como valor de observação. Não reutilizar esse resultado como prova externa qualificada. A hora de conclusão operacional e a data monetária devem permanecer distintas.

## 1. Qualificação nativa, sem efeitos

- [ ] Definir evidência estrita e limitada de liquidação integral Pix: txid, principal/moeda, recebimentos e devoluções liquidadas, IDs nativos, valores e instantes reais. Vincular cada devolução ao recebimento correto; aceitar o conjunto de parciais somente quando sua soma confirmada for integral. Usar o último instante efetivo, sem construir um ID sintético para o conjunto.
- [ ] Distinguir ausência de prova, parcial, processamento, recusa, identidade divergente, duplicata, cronologia inválida e limite excedido. Dados insuficientes para o estorno integral não apagam uma advertência já qualificada para a fonte.
- [ ] Conferir schemas, valores decimais exatos, datas com fuso, somas por recebimento e globais, no máximo cem recebimentos e cem devoluções no total. Fonte incompleta não vira dinheiro; dado de contato/motivo livre não entra na evidência.
- [ ] Testar qualificação e revisão deste checkpoint antes de ligar efeitos canônicos.

## 2. Agregado, auditoria e operação local

- [ ] Guardar prova saneada e vinculada ao Payment/consumidor como metadata reservada, sem campo público injetável ou autoridade manual fictícia. Reutilizar CAS, diário e outbox existentes.
- [ ] Resolver as ocorrências pela prova integral efetiva, preservando o histórico, e usar a transição/evento canônicos de estorno. Exigir identidade, principal integral, instante real, revisão original e prazo de leitura. Uma captura ainda sem pagamento local qualificado permanece em conferência, sem fabricar PAID para chegar a REFUNDED.
- [ ] Distinguir operação solicitada localmente do efeito externo observado. Só concluir a operação como executada quando o recibo corresponder à sua identidade. Definir e testar a supersessão auditada quando outra devolução integral resolve a situação financeira, sem alegar que a execução incerta foi recusada ou reenviar seu efeito.
- [ ] Preservar verdade financeira mesmo quando existe crédito em uso. Não liberar artificialmente crédito aplicado. Conferir os leitores de crédito e os eventos relacionados; a restrição para solicitar um novo estorno não pode esconder uma devolução já ocorrida no provedor.
- [ ] Atualizar pedido/conciliação locais para separar observação operacional e data efetiva. Prova insuficiente continua incerta e impede novo POST. Cartão não recebe confirmação integral baseada apenas no total original.
- [ ] Rever tipos, DTOs administrativos, testes e SQL antes de seguir.

## 3. Consumidores e guard SQL

- [ ] Conservar o sinal negativo antes de buscar/compor a prova integral. Uma prova adicional vencida ou inválida não deixa a autoridade anterior positiva. Leituras autenticadas fora dos locks; original de quinze segundos até o commit.
- [ ] Ligar o caminho qualificado aos consumidores canônicos e à conciliação existente, sem motor/tabela paralelos de pagamentos e sem fabricar pedido externo. Reembolso parcial isolado ou pendente conserva revisão; PAID antigo não desfaz REFUNDED.
- [ ] Acrescentar proteção à migration customizada privada 0041 para metadata/prova/identidade/resolução coerentes, preservando snapshots e dinheiro anteriores. Não editar migrations publicadas nem apagar histórico desconhecido.
- [ ] Conferir duas conexões, queda/retomada, tentativa de writer anterior, falha de diário/outbox e rollback real.

## 4. Revisão integrada

- [ ] Matriz de integral, conjunto de parciais, parcial, pendente, recusado, ausente, futuro, duplicado, captura já estornada, operação local incerta, crédito em uso, ciclos e fonte manual independente.
- [ ] Exercitar também os limites de histórico/revisões e de tamanho da fonte: exceder um orçamento não pode renovar autoridade positiva antiga. Corrigir qualquer achado comprovado antes da habilitação.
- [ ] Tipos/testes/formatação dos pacotes afetados, PostgreSQL descartável, recibo de QA e atualização dos planos. Nenhum teste financeiro real ou dado de cliente.
- [ ] Voltar à entrega 5 e depois à primeira concessão/consumidor de MP-13. A revisão completa do Multiplayer permanece exigida ao final das 64 tarefas.
