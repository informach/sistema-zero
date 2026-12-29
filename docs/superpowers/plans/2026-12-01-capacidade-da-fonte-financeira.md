# Capacidade da fonte financeira e negativas conservadas

Subetapa do bloco 4 de `2026-12-01-prova-de-estorno-integral.md`, dentro de MP-13. Execução sequencial e revisão antes de seguir; não habilitar nem publicar o lote. Os limites aprovados continuam 64 ocorrências por registro, 4.096 capturas e 2 MiB. Nenhum aumento silencioso, corte de histórico ou prazo de dinheiro fabricado.

## Reprodução

- [x] Com 63 ocorrências manuais encerradas, um novo REFUND_OBSERVED é conservado. Com 64, o agregado lança validação antes do save e a fonte permanece com `providerFinancialReviewPending=false`. O caso vermelho está em `provider-review-capacity.test.ts`, recibo `.cache/mp13-provider-review-capacity-red.log`. Não é constatação em produção.
- [x] Quantidade e bytes reproduzidos no produtor SQL: 4.097 capturas e 3.200 capturas com advertência excediam o contrato e revertiam a transação. Correção e revisão no bloco C; recibo `MP-13-projecao-financeira-limitada.md`.

## Desenho

Dinheiro e capacidade de representar sua fonte são fatos distintos. O orçamento excedido produz indisponibilidade explícita, nunca uma lista parcial tratada como conjunto completo ou uma alegação de ausência de dinheiro.

1. O primeiro alerta que excede o histórico guarda um marcador reservado, saneado e vinculado ao pagamento/revisão, mantendo todas as 64 ocorrências. É negativo conservador e não autoriza dinheiro. Não o apagar ou usar PAID posterior como manutenção de capacidade. Eventos/recebimentos posteriores continuam retidos pelo protocolo existente. Comprovação financeira terminal ainda pode registrar o dinheiro verdadeiro; isso não resolve automaticamente a capacidade do histórico.
2. O contrato financeiro aceita um campo opcional, estrito e finito de indisponibilidade. Sua presença exige capturas vazias e significa conjunto indisponível, não zero capturas comprovadas. Ausência conserva JSON/hash históricos. O cabeçalho continua descrevendo a fonte real, inclusive seu estado financeiro. Readers anteriores recusam o campo desconhecido.
3. O diário verifica quantidade e bytes de dados financeiros necessários antes de materializar todos os corpos. Quando excedidos, grava uma projeção indisponível limitada, sua cabeça e outbox no mesmo commit do dinheiro/alerta. Não converter erro arbitrário de SQL, identidade ou proveniência em orçamento excedido. A consulta de fatos disponíveis conserva todos os registros.
4. Guards privados protegem marcador/histórico/proprietário/CAS e impedem cabeça positiva que omita a limitação. Indisponibilidade não permite inventar um estorno, marcar pagamento como falho ou apagar dados anteriores.
5. Normalização/leitura distinguem explicitamente indisponibilidade de dinheiro zero. Não concedem hospedagem ou cauda individual dessa fonte, preservando fontes administrativas e ciclos de outra fonte independentes. Normalizador financeiro V3 e política de execução V7 impedem cache/writer anterior de renovar uma permissão antiga. Rede/kernel continuam V1.
6. Capacidade excedida permanece em conferência. Recuperação requer manutenção auditada que conserve a história e revalide a fonte completa; não implementar reset, remoção de auditoria ou grant financeiro manual como atalho. A autoridade administrativa independente mantém seu protocolo próprio.

## Sequência e aceite

- [x] Marcador reservado e imutável nos produtores do domínio: entradas/DTOs, cópias defensivas, leitor canônico e limites 63/64, repetição e PAID posterior. Revisado com sete testes direcionados; Payments completo 754 passaram, zero falhas executadas; tipos passaram. O guard SQL e a projeção indisponível continuam nos blocos seguintes. Não publicar esse checkpoint sozinho.
- [x] Contrato opcional de indisponibilidade, compatibilidade de hashes, rejeição de representação parcial e resultado explícito de revisão na cobertura. Revisado: 55 testes direcionados, 7.614 testes Core/Members completos e tipos completos passaram. O ponto público de exportação do Core também foi corrigido na revisão. Ligação com produtor SQL e normalizador V3/leitor de execução permanece nos blocos seguintes. Recibo `MP-13-contrato-de-fonte-indisponivel.md`.
- [x] Projeção SQL limitada, preflight de quantidade/bytes, salvamento do alerta/dinheiro com cabeça/outbox indisponíveis e guards de writer anterior. Revisado: SQL completo 320 passaram/cinco pulados/zero falhas; Payments 754 passaram/369 pulados/zero falhas; tipos completos e formatação passaram. Guard compartilhado continua sob as provas existentes de duas conexões; orçamento, 65º alerta, writer anterior, compatibilidade de validação e rollback exercitados em SQL real. Normalizador/política continuam pendentes no bloco seguinte.
- [x] Normalizador V3/política V7, recusa de produtores V1/V2, fonte independente preservada e invalidação de época/outbox. Revisão também reproduziu uma proposta positiva com identidade V3 apoiada em fonte indisponível; o leitor atual agora a recusa diretamente. SQL/Redis completo: 170 passaram, zero falhas; tipos completos de Core, Members, Payments e Multiplayer (fonte/testes) passaram. Recibo `MP-13-capacidade-na-execucao.md`.
- [x] Matriz de limites e revisão dos blocos A–D concluídas, com os recibos de domínio, contrato, SQL e execução. Payments SQL: 320 passaram/cinco pulados; Core/Members: 7.614 passaram/834 pulados; Multiplayer SQL/Redis: 170 passaram; zero falhas executadas. A revisão do estorno integral e a entrega 5/primeira concessão continuam no plano superior. Esta conclusão de capacidade não encerra MP-13 nem as 64 tarefas.

## Implantação futura

O marcador é uma nova chave reservada. Antes de implantação, conferir colisões históricas readonly, sem apagar ou reinterpretar valores desconhecidos. Migration customizada 0041 continua privada; modificar somente essa migration não publicada e o contrato aditivo, sem reescrever snapshots. Nenhuma variável nova está prevista.
