# MP-13: revisão por captura na hospedagem

01/12/2026. Checkpoint 4 da revisão financeira por captura. Trabalho privado; sem deploy ou alteração de cliente. A revisão integrada completa de MP-13 continua pendente.

O normalizador de Members agora identifica as três advertências qualificadas da operadora. A captura em revisão não fornece intervalo positivo ou cauda de execução individual. A origem não recebe uma data monetária artificial. Resolução manual específica pode recuperar o intervalo quando o registro canônico conserva a prova paga; outra advertência aberta ou uma ocorrência posterior continua impedindo essa captura.

Ciclos válidos da mesma assinatura conservam somente seus próprios intervalos. A cobertura retém os motivos e IDs das capturas em revisão; a fonte normalizada conserva a versão/hash da evidência financeira completa. Revisões estruturais de ledger, instante pago, período, vínculo, contrato, benefícios e auditoria não foram transformadas em advertências isoláveis. Instante de advertência ou resolução depois do snapshot continua divergência, sem autoridade positiva.

Uma fonte manual administrativa continua independente. A conferência SQL demonstrou que uma restauração auditada mantém seu prazo solicitado e o mesmo snapshot manual depois de uma advertência financeira. O novo registro não acrescenta autoridade manual, institucional ou Auth.

## Versões e revisão

O produtor financeiro usa a dependência `normalizer/hosting` versão 2, com hash compartilhado com o leitor. Uma cabeça produzida pela versão anterior não autoriza execução financeira. Depois da normalização nova, o watermark existente impede que o writer anterior sobrescreva a fonte. Histórico persistido não é reescrito.

A política de execução passou para V6. Isso invalida a projeção anterior; a recusa existente de uma política mais nova impede que um binário V5 regrave uma projeção V6. Os formatos de manifest, kernel e snapshot continuam em suas versões próprias.

A revisão reproduziu duas falhas com PostgreSQL real: sem a conferência da dependência, uma fonte válida produzida pelo normalizador anterior autorizava uma captura em revisão; com a conferência aplicada indiscriminadamente, uma ausência explícita de hospedagem virava erro de verificação financeira. O leitor agora conserva essa negativa comprovada quando o snapshot tem zero intervalos. O produtor também publica zero conhecido para benefícios explicitamente falsos, sem depender da situação financeira. Benefícios ausentes/inválidos continuam em revisão; uma janela positiva nunca se beneficia dessa exceção.

## Evidência

- Nove casos de domínio falharam antes da correção. O corpus final de cobertura e composição administrativa tem **53 testes passando, zero falhas**, 1.390 asserções.
- SQL direcionado: **cinco passaram, zero falhas**, 31 asserções. Usa parsers de payloads nativos controlados, handlers canônicos e repositórios reais de Payments, diário, concessão/contrato de Members, unidade financeira, normalização, projeção e Admin.
- A varredura completa de Multiplayer executou **159 testes em 21 arquivos, zero falhas**, 747 asserções, com PostgreSQL e Redis descartáveis. O rollback novo conserva cabeças normalizadas, época e outbox de Members; a advertência monetária anterior continua sendo um fato já confirmado em Payments.
- Core e Members: **7.604 passaram, 834 pulados, zero falhas**, 295.096 asserções em 696 arquivos. Pulados não qualificam banco. Cancelamento, intervalos/grace anteriores e hashes sem o campo novo continuam cobertos.
- Tipos completos de Core, Members e Multiplayer passaram, incluindo o projeto separado dos testes Multiplayer. A primeira conferência de Members encontrou duas referências possivelmente indefinidas numa fixture; a função passou a ser declarada depois da guarda, sem asserção de tipo. Nova conferência completa passou, assim como os 53 testes direcionados. Biome conferiu nove arquivos sem ajustes pendentes; whitespace limpo.

Os períodos da fixture SQL são relativos ao relógio real e preservam meses de calendário, sem data de expiração fixa que faça o teste parar de funcionar no futuro. Não houve chamada financeira real nem homologação Efí/Auth. Nenhuma migration ou variável nova.

Recibos: `.cache/mp13-review-coverage-{red,domain}.log`, `.cache/mp13-review-normalization-{sql,old-reader-red,negative-benefits-red,all-multiplayer,core-members,core-types,members-types,types-tests}.log`.

Ainda faltam a prova externa de estorno integral, o consumidor financeiro/primeira concessão completos e a revisão integrada antes de qualquer habilitação. Este checkpoint não encerra MP-13 ou as 64 tarefas do Multiplayer.
