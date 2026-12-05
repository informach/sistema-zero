# Prova de estorno integral na fonte existente

Continuação da entrega 4 de `2026-11-30-qualificacao-financeira-e-estornos-externos.md`. Execução sequencial com revisão por checkpoint, sem publicação ou operações financeiras reais. MP-13 continua aberto.

## Evidência e limites do provedor

- [Efí, gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/) distingue a solicitação da liquidação. O exemplo DEVOLVIDO inclui `horario.liquidacao`, valor, `id` e `rtrId`; uma solicitação em processamento não prova devolução efetiva.
- [Contrato primário do Banco Central](https://github.com/bacen/pix-api/blob/master/openapi.yaml), schemas `Devolucao` e `DevolucaoSolicitada`: cada devolução tem identidade e valor próprios; a soma não pode ultrapassar o recebimento. `rtrId` tem 32 caracteres alfanuméricos. Não contar a mesma devolução duas vezes.
- [Efí, cartão](https://dev.efipay.com.br/docs/api-cobrancas/cartao/): estorno admite valor parcial. O detalhe documentado apresenta `total` como valor original da transação, sem comprovar nele o valor efetivamente devolvido ou sua data. Não transformar `total + refunded` em prova integral externa ou interpretar mensagens livres do histórico como recibo. Sem um contrato verificável adicional, cartão conserva revisão; não inventar `refunded_at` ou um endpoint.
- O leitor de operações locais também precisa de revisão: hoje registra o relógio da consulta como `metadata.refundedAt`, e o parser de cartão fornece o total original como valor de observação. Não reutilizar esse resultado como prova externa qualificada. A hora de conclusão operacional e a data monetária devem permanecer distintas.

## 1. Qualificação nativa, sem efeitos

- [x] Definir evidência nativa estrita e limitada, com soma integral por recebimento e total, IDs/valores/instantes reais. Referência final é um rtrId efetivo, sem ID sintético. Propriedade local/autenticação ainda pertencem à ligação seguinte.
- [x] Distinguir ausência de prova, parcial, processamento/recusa, fonte divergente, duplicação, cronologia e orçamento excedido. O assessor devolve resultado finito; não produz efeitos nem apaga advertência.
- [x] Conferir decimais exatos, instantes atuais com fuso, canonização independente da ordem, ausência de contato e cem recebimentos/devoluções totais. Schema persistível também recusa dinheiro malformado sem exceção de BigInt.
- [x] Dezenove casos passaram; Payments completo: 713 passaram/332 pulados/zero falhas; tipos passaram. Recibo em `docs/qa/multiplayer/MP-13-qualificacao-do-estorno-pix.md`. SQL/consumidores não são qualificados por este módulo puro.

## 2. Agregado, auditoria e operação local

- [x] Guardar prova saneada e vinculada ao Payment/consumidor como metadata reservada, sem campo público injetável ou autoridade manual fictícia. Reutilizar CAS, diário e outbox existentes. Agregado/diário/Admin revisados em `de15b2f8b`.
- [x] Resolver as ocorrências pela prova integral efetiva, preservando o histórico, e usar a transição/evento canônicos de estorno. Exigir identidade, principal integral, instante real, revisão original e prazo de leitura. Uma captura ainda sem pagamento local qualificado permanece em conferência, sem fabricar PAID para chegar a REFUNDED. Ligação no leitor canônico revista com falha na segunda consulta e concorrência.
- [x] Distinguir operação solicitada localmente do efeito externo observado. Só concluir a operação como executada quando o recibo corresponder à sua identidade. Definir e testar a supersessão auditada quando outra devolução integral resolve a situação financeira, sem alegar que a execução incerta foi recusada ou reenviar seu efeito. SUPERSEDED exige prova vinculada, conserva execução e eventual recusa anterior.
- [x] Preservar verdade financeira mesmo quando existe crédito em uso. Não liberar artificialmente crédito aplicado. Conferir os leitores de crédito e os eventos relacionados; a restrição para solicitar um novo estorno não pode esconder uma devolução já ocorrida no provedor. Fonte em revisão não reserva/inicia outra execução, mas o resultado de um efeito já autorizado continua registrado. Reversão exige leitura canônica e identidade/principal/plano atuais; liberação e reserva de estorno conservam CAS, dependências bloqueadas e quinze segundos até o commit. Rótulo REFUNDED de cartão sem prova integral mantém o crédito retido.
- [x] Atualizar pedido/conciliação locais para separar observação operacional e data efetiva. Prova insuficiente continua incerta e impede novo POST. Cartão não recebe confirmação integral baseada apenas no total original. Conciliação usa o leitor canônico; uma recusa operacional só é aplicada na revisão anterior ao GET. Fonte com advertência aberta impede outro efeito no agregado, na releitura e em SQL. Admin recebe diagnóstico finito e bloqueia a ação.
- [x] Rever tipos, DTOs administrativos, testes e SQL antes de seguir. Checkpoints locais de dinheiro/Admin e crédito revisados; Payments completo: 743 passaram/345 pulados, SQL: 298 passaram/cinco pulados, zero falhas executadas. Tipos completos passaram. A matriz final da entrega 4 permanece aberta abaixo.

## 3. Consumidores e guard SQL

- [x] Conservar o sinal negativo antes de buscar/compor a prova integral. Uma prova adicional vencida ou inválida não deixa a autoridade anterior positiva. Leituras autenticadas fora dos locks; original de quinze segundos até o commit. No máximo uma segunda consulta real após uma advertência nova; nenhuma reutilização do primeiro recibo na revisão seguinte.
- [x] Ligar o caminho qualificado aos consumidores canônicos e à conciliação existente, sem motor/tabela paralelos de pagamentos e sem fabricar pedido externo. Reembolso parcial isolado ou pendente conserva revisão; PAID antigo não desfaz REFUNDED. Conciliação SQL confirma a operação correspondente ou sua supersessão sem enviar outro efeito. A matriz HTTP/worker completa continua pendente.
- [x] Acrescentar proteção à migration customizada privada 0041 para metadata/prova/identidade/resolução coerentes, preservando snapshots e dinheiro anteriores. Não editar migrations publicadas nem apagar histórico desconhecido. Guarda saneamento/somas/limites, origem/revisão, lease original, operação correspondente e cabeça atual; somente bancos descartáveis receberam a migration privada.
- [x] Conferir duas conexões, queda/retomada, tentativa de writer anterior, falha de diário/outbox e rollback real. Matriz com Request HTTP do Elysia, fila, worker, cliente/parser Pix reais e banco descartável; quinze casos direcionados e 313 SQL completos passaram. Recibo `MP-13-pipeline-nativo-do-estorno.md`. Não habilita o consumidor de Members nem equivale a homologação bancária.

## 4. Revisão integrada

- [x] Matriz de integral, conjunto de parciais, parcial, pendente, recusado, ausente, futuro, duplicado, captura já estornada, operação local incerta, crédito em uso, ciclos e fonte manual independente. Dezoito casos novos ligam HTTP/worker/cliente/parser nativos a dinheiro/diário e normalização reais de Members, com replay pago e Admin independente. Casos de crédito, operação, concorrência e rollback continuam no SQL completo anterior. Recibo `MP-13-estorno-nativo-ate-members.md`.
- [x] Limites de histórico/revisões, quantidade e bytes corrigidos e revisados no subplano de capacidade. Fonte indisponível não renova autoridade positiva antiga; produtor V3, leitor atual e política V7 conferidos em SQL/Redis.

  Subplano `2026-12-01-capacidade-da-fonte-financeira.md` concluído. Os blocos 1–3 e a matriz desse bloco estão revisados. Isso não habilita o consumidor público nem qualifica o detalhe externo de boleto pago.
- [x] Tipos/testes/formatação dos pacotes afetados e PostgreSQL descartável conferidos. Matriz ampliada: 48 passaram/zero falhas; tipos completos Payments e testes Multiplayer passaram. Referências das suítes completas e limites no recibo. Nenhum teste financeiro real ou dado de cliente.
- [x] Retorno à entrega 5 e depois à primeira concessão/consumidor de MP-13. A integração pública permanece aberta e a revisão completa do Multiplayer continua obrigatória ao final das 64 tarefas.
