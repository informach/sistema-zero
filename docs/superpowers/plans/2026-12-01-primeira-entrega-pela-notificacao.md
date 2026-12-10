# Primeira entrega recuperada pela notificação

Continuação privada de MP-13, após fila e worker revisados. Não abrir ingresso público nem crédito ainda não qualificado.

1. [x] Centralizar no Core a conferência de uma captura recuperável: validar uma única observação/contrato original, preferir a cobrança inicial comprovada quando paga e, na sua ausência, escolher deterministicamente uma captura posterior que se sustente por dinheiro próprio. Não inferir papel inicial por posição/data. Reutilizar a mesma avaliação monetária da entrega já existente; nenhuma regra paralela.
2. [x] Preparar o grant somente com oferta/comprador originais e dados efetivamente observados. Usar a recepção financeira existente, com Auth e observação nova após Auth, sem catálogo, conta inventada, relógio fabricado ou RPC sob lock. Dinheiro/financiamento pendente continua pendente.
3. [x] Compor atualização e primeira entrega no processador do worker. Reconferir após conflito de primeira gravação concorrente; somente um contrato original pode vencer. Não esconder conflito real de identidade.
4. [x] Provar casos reais com fila, Payments e Members: primeira entrega, pendência, assinatura/ciclo posterior qualificado, estorno antes da entrega, concorrência, rollback e resposta antiga. Rever Core, regressões/tipos pertinentes e registrar evidências antes do commit.
