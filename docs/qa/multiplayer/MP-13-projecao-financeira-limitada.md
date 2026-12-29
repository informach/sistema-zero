# MP-13: projeção financeira limitada

01/12/2026. Bloco C do plano de capacidade concluído e revisado. Somente worktree privado e PostgreSQL descartável. Não habilita Multiplayer nem conclui MP-13.

O teste vermelho reproduziu duas transações rejeitadas durante a captura dos fatos: 4.097 capturas excediam a quantidade; 3.200 capturas com advertências excediam 2 MiB. Ambas passaram depois da correção, conservando os dados completos no banco e publicando cabeça/outbox com indisponibilidade explícita e cabeçalho real.

O produtor verifica primeiro proprietário e contrato. O preflight SQL verifica o marcador, conta no máximo 4.097 registros e só então calcula o orçamento dos campos financeiros necessários para até 4.096 capturas. O orçamento de 2 MiB inclui a entrada necessária à validação de proveniência e reserva 8 KiB para os cabeçalhos, dentro desse mesmo teto. Não aumenta limites nem transporta todos os corpos para descobrir um excesso. Quando disponível, o produtor seleciona somente identidade, dinheiro, período e metadata financeira necessária; dados de contato, cartão e respostas livres ficam fora. Valores JSON null explícitos não são convertidos em ausência.

A migration customizada privada 0041 protege o marcador contra alteração/remoção, valida proprietário, histórico completo e revisão original, impede novas execuções financeiras e exige cabeça indisponível quando há limitação. Uma devolução integral verdadeira pode ser registrada sem limpar a limitação. O guard de cabeça também recusa motivo inventado, conjunto parcial e status fictício. Não captura erro arbitrário para transformá-lo em orçamento excedido.

Em commits com vários filhos, a verificação diferida da nova cabeça inspeciona o conjunto final. O guard de cada pagamento só delega essa inspeção quando a própria transação criou/avançou a cabeça, identificada pelo xmin. Toda nova cabeça exige um novo snapshot imutável com sua verificação diferida. Um writer que não publicou cabeça nova continua obrigado à verificação no pagamento. Isso evita repetir a mesma inspeção integral milhares de vezes no mesmo commit.

Verificação:

- PostgreSQL completo: 320 passaram, cinco pulados, zero falhas, 1.792 asserções em 22 arquivos. Inclui as provas anteriores de concorrência, lease, dinheiro, crédito e outbox.
- Sete casos SQL novos cobrem quantidade/bytes, 4.096 capturas limitadas em bytes, metadata privada grande sem vazamento, writer positivo anterior, motivo/conjunto/status falsos, rollback da outbox com retomada, 65º alerta conservando as 64 ocorrências, corpus SQL/domínio do marcador e divergência de proprietário além do limite.
- Payments sem banco: 754 passaram, 369 pulados, zero falhas, 2.732 asserções em 79 arquivos.
- Tipos completos de Payments, Biome dos dois arquivos TypeScript e whitespace passaram. A revisão corrigiu o tipo literal do snapshot no auxiliar do teste.

Recibos `.cache/mp13-financial-capacity-{sql-red,all-sql,payments,payments-types}.log`. A prova do limite exato usa capturas sem período verificado para também caber no orçamento independente de bytes. Na prova de rollback, a contagem de ponteiros acompanha a versão real da fonte, incluindo a versão criada ao cadastrar a assinatura.

Nenhuma migration publicada foi alterada. Nenhuma migration foi aplicada em staging/produção. O marcador ainda exige auditoria histórica readonly antes de uma futura implantação. O próximo bloco liga normalizador V3, política V7 e leitura atual, invalidando produtores/caches anteriores antes de qualquer publicação.
