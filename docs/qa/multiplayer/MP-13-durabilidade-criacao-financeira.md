# MP-13: durabilidade antes da criação financeira

30/11/2026. Subetapa em andamento, sem push, deploy ou efeito financeiro real. Não conclui MP-13; o progresso global permanece em 9/64.

## Reprodução e plano

Dois testes controlados reproduziram ausência de pagamento local durante a chamada de criação e duas chamadas ao provedor depois de perder a resposta e expirar a reserva HTTP. O provedor é fake; isso não afirma duplicação observada em produção. Os testes de aplicação continuam vermelhos até ligar o novo estado ao produtor.

O [plano de correção](../../superpowers/plans/2026-11-30-durabilidade-da-criacao-financeira.md) separa estado, proteção SQL, caminhos síncronos, worker, assinatura/recuperação e revisão integrada.

## Etapa 1 revisada: estado e persistência

Pagamento e assinatura conservam `providerCreation` no próprio agregado, sem tabela financeira paralela. PREPARED não autoriza confirmação; iniciar registra execução e instante canônicos, UNKNOWN conserva a mesma execução e não pode reiniciar. O vínculo externo existente não pode ser trocado por outro. O domínio retorna cópias e recusa estado corrompido ou campos extras. O hash desconhecido só é representável para fila ASYNC legada, cuja admissão ainda dependerá da proteção SQL da etapa 2.

Migration `0034_provider_creation` foi gerada pelo Drizzle oficial: somente duas colunas JSONB nullable, sem default ou backfill. Mappers incluem INSERT, UPDATE e restauração, mantendo a exclusão do token de cartão. Nenhum produtor foi habilitado por este checkpoint.

Evidência: 235 testes de domínio, 628 assertivas; typecheck completo de Payments. PostgreSQL real descartável: 15 testes, 86 assertivas, incluindo o diário financeiro existente. As novas verificações provam persistência do estado e estabilidade da referência/outbox financeira quando só a operação muda. A assinatura continua PENDING com zero ciclos. O estado operacional não concede acesso nem liquidação.

Revisão identificou uma mudança involuntária na prioridade dos erros do agregado; corrigida para preservar a transição inválida já esperada pelos consumidores. Guards SQL e proteção contra worker antigo são a etapa seguinte. O defeito reproduzido não está declarado corrigido só pela existência das colunas.

## Etapa 2 revisada: proteção SQL

Migration customizada `0035_provider_creation_guards`, criada pelo gerador oficial, valida estrutura, transições e identidade financeira nos dois agregados. Execução, modo e hash são permanentes; confirmação precisa do ID externo. Mudança operacional de claim exige uma transição ASYNC PREPARED → EXECUTING no mesmo UPDATE. O SQL do worker antigo é recusado antes de ele obter o lote, incluindo linhas SYNC e legado sem preparação.

Legado só admite preparação ASYNC com hash explicitamente desconhecido, contador zero e nenhum claim anterior. Não aceita fabricar o hash original, preparar legado SYNC ou iniciar diretamente um registro NULL. Cartão e assinatura não entram no modo ASYNC. A leitura histórica permanece disponível.

Evidência: RED de três casos SQL antes do guard; depois, 21 testes em PostgreSQL descartável, 111 assertivas, incluindo o diário existente. Duas conexões competem pela mesma versão e só uma inicia. Injeção de falha da outbox reverte juntos a confirmação, o pagamento PAID e o ponteiro financeiro. Depois da retirada da falha controlada, o mesmo agregado confirma. Typecheck completo e 11 testes do novo domínio passam.

Na revisão, a primeira fixture de rollback não liquidava o pagamento, portanto corretamente não produzia mudança financeira. Corrigida para testar a confirmação junto de uma liquidação efetiva. Isso conserva a regra de que simples criação não altera dinheiro.

Limite de publicação: o guard protege o claim do worker antigo; não intercepta uma chamada de rede de um produtor síncrono antigo que ainda cria antes do primeiro INSERT. O rollout precisará drenar esses produtores antes da ativação. Ainda não houve deploy e os caminhos de criação não foram ligados. A próxima etapa é o produtor síncrono.
