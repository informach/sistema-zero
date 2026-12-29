# MP-13: recibos Pix duráveis e releitura após pagamento

30/11/2026. Trabalho privado de MP-13. Não houve push, deploy, API financeira real ou escrita em clientes neste lote.

## Problema reproduzido

A deduplicação por e2eId precedia o GET. Depois do primeiro pagamento, uma ocorrência posterior do mesmo recebimento deixava de consultar a operadora. O HTTP também confirmava recebimento depois de um handler que isolava erros sem conservar a tarefa pendente. Regressão falhou com resultado `undefined` em vez de revisão; o primeiro teste SQL Pix falhou porque não existia recebimento durável desse alvo.

## Correção e fronteiras

Foi evoluída a fila existente, sem motor financeiro novo. Migration oficial gerada `0040_provider_notification_pix_targets` adiciona `target_kind` e `pix_txid`, torna token nullable e exige exatamente um alvo: TOKEN com token ou PIX com txid. Cada chave mantém seu índice único por provedor. Linhas anteriores recebem TOKEN pelo default, conservando chave, gerações e auditoria. Nenhuma DML de clientes é necessária.

Um lote de até cem txids é validado inteiro antes da escrita e persistido por uma única instrução atômica. Repetição dentro da mesma chegada conta uma geração; outra chegada incrementa novamente. Ordenação de chaves evita locks invertidos entre lotes. Falha do banco responde 503 saneado. Itens malformados são recusados; teste vazio continua 200.

O worker usa o alvo discriminado para chamar o leitor correto. Não envia txid ao endpoint de token. Mantém reserva renovável, gerações, concorrência, backoff e retenção anteriores. A composição produtiva liga os dois handlers. Uma composição sem handler Pix conserva RETRY explícito, nunca COMPLETE.

O handler Pix consulta a cobrança mesmo após dedupe anterior, também para legado, e exige a observação estrita. Só o efeito financeiro é deduplicado. Distingue revisão, transitoriedade e conclusão por item; falha não desaparece como sucesso. Relê fonte local, método, dono, principal e estado antes do save; REFUNDED local prevalece sobre uma resposta paga antiga. O prazo original é reconferido depois das esperas locais. A flag de valor divergente precisa persistir; falha desse save mantém retry, sem consumir um dedupe que esconderia a pendência.

O e2eId do callback não é prova monetária. O recibo conserva o txid próprio e o GET autenticado confere a cobrança exata. O diagnóstico e seu recheck continuam operando por UUID/geração sem devolver essas chaves. Token e Pix podem ter texto coincidente sem compartilhar recibo.

Importante: REVIEW operacional ainda não altera sozinho uma captura PAID ou sua autoridade. A persistência da incerteza na fonte/diário e a normalização correspondente são a entrega seguinte e continuam abertas. O sinal não foi apresentado como estorno integral nem como revogação já concluída.

## Provas locais

- Testes completos de Payments: **665 passaram, zero falhas**, 2.373 asserções. As primeiras execuções identificaram o txid fictício antigo fora do contrato nativo e uma asserção que exigia propriedade `cause` ausente. O fake passou a usar UUID sem hífens como o leitor real; a asserção passou a verificar ausência da causa sem mudar o erro produtivo.
- SQL completo de Payments em PostgreSQL descartável: **269 passaram, cinco pulados, zero falhas**, 1.345 asserções em 21 arquivos. Cinco casos comerciais têm outra ativação opt-in e não foram contados como homologados.
- Duas conexões: reserva única, nova chegada durante COMPLETE/RETRY/REVIEW, executor anterior impedido de concluir a geração nova, isolamento TOKEN/PIX, constraints e rollback integral quando uma linha do lote falha.
- Integração HTTP/worker/SQL: recibo antes do primeiro GET; queda após GET; perda de ACK após commit pago; reinício por outra conexão; nova chegada; uma compra e um único evento pago. Uma devolução posterior ao dedupe pago fica em REVIEW durável.
- Diagnóstico/recheck SQL: revisão Pix aparece, não expõe txid e volta a PENDING com geração auditada; não cria outbox financeiro.
- HTTP real com armazenamento controlado: 200 sem GET nem PAID na rota; worker depois confirma. Falha responde 503 sem SQL/txid; lote inválido não recebe sucesso nem persiste prefixo.
- TypeScript completo de Payments passou. Migração gerada e diff revisados; registros anteriores não foram reescritos.

Regressão ampliada Core/Members/Gateway/Funil/Payments: **9.624 passaram, 1.177 pulados, zero falhas**, 528.959 asserções em 900 arquivos, 129,42 segundos. Os casos SQL opt-in dessa execução não foram contados como SQL verificado; a execução SQL real está separada acima. Recibos ignorados: `.cache/mp13-pix-receipts-{red,db-red,types,payments,all-db,broad}.log`.

## Publicação futura e retorno

Aplicar 0040 antes do binário. Concluir o restante de MP-13 e sua revisão integrada antes de promover o lote. Não iniciar aceitação dos recibos Pix sem o worker novo com ambos os handlers. Drenar workers anteriores durante a troca; nenhum executor antigo deve consumir o trabalho novo. Não reverter o schema enquanto existir recibo Pix: manter o leitor novo ou interromper a entrada e drenar, preservando tarefas/auditoria. Não apagar recibos retidos em revisão para facilitar rollback.

Não surgiram variáveis de ambiente. Banco/Redis e fontes dos testes são descartáveis e controlados. Essas provas não homologam o formato de boleto pago no banco real.
