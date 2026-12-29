# Integração com Família: remoto 7575b8c80

## Escopo

Integração de `7575b8c80a2660086a85bac71b207d43c06c37fb` sobre `01e269cb049a845389e14269cb625f3fac3e945e`, na branch isolada do Multiplayer. Nenhuma publicação nem acesso a banco compartilhado. O fetch posterior encontrou novas telas de Família; elas não estão incluídas neste lote congelado.

Foram preservadas as duas entradas da composição de Payments: operações/fontes financeiras do Multiplayer e as métricas de negócio/motivo de saída do remoto. Os exports do Core são a união dos dois pais; valores diferentes para a mesma chave seriam recusados. A documentação conserva os contratos de ambas as frentes.

## Históricos de banco

O Members publicado tinha 239 migrations e Payments, 38. As migrations ainda não publicadas do Multiplayer precisavam vir depois desses prefixos. Apenas concatenar os journals poderia fazer o Drizzle ignorar o delta por causa dos timestamps.

O gerador oficial foi executado numa pasta privada com o prefixo publicado, conferindo a união dos schemas antes de instalar o resultado na worktree. Não houve edição manual de snapshots ou timestamps. O Members agora tem 257 entradas: prefixo publicado, delta aditivo de 21 tabelas e 17 migrations customizadas. Payments tem 45: prefixo publicado, delta de integração e seis customizadas. O texto das customizadas anteriores foi preservado. As fontes anteriores ficam arquivadas ao lado do manifesto de integração.

O teste de atualização aplica primeiro os prefixos publicados, grava um item editorial e um download de material no Members, e uma exclusão das métricas e saldo de crédito em Payments. Depois aplica o delta e repete a migração: dados, hashes e timestamps anteriores precisam permanecer iguais. O teste não usa um banco já atualizado como prova de upgrade.

O recibo do banco foi produzido no CI por PostgreSQL descartável. Antes de importá-lo, foram comparados os hashes e timestamps de todas as 257 entradas do Members e cinco do Multiplayer com os arquivos desta árvore. Isso qualifica esse recibo; não é prova de migração aplicada em staging ou produção.

## Achados corrigidos na integração

1. Um teste remoto de Helpdesk misturava os objetos Drizzle de Auth e Helpdesk, cujas versões são diferentes. O ensaio agora usa o migrador e `eq` exportados pelo dono da conexão Auth, mantendo as operações de Helpdesk na sua própria versão. Sem casts nem alteração das dependências.
2. A nova fixture de download passava `Date` diretamente ao SQL de postgres-js. O driver recusou o parâmetro antes do upgrade. A fixture agora envia o timestamp ISO; asserções e migrations não foram relaxadas.
3. A primeira preparação da árvore exclusiva de QA não capturava corretamente arquivos removidos durante renames. O snapshot de QA passou a usar um índice Git separado e `git add --all`; os arquivos do produto não precisaram de correção por esse problema.

## Verificação

- Tipos globais: três shards aprovados no run `47314838173`. O quarto apontou apenas o problema do ensaio Helpdesk; tipos completos de Auth e Helpdesk aprovados no run `47317202495` depois da correção.
- Biome do monorepo e oito conferências canônicas de geração aprovados no run `47317202495`.
- Histórico estático: oito testes, 536 asserções aprovados. Recibo real de 257 migrations do Members aprovado no mesmo run.
- Ensaio nativo Auth/Gateway/Helpdesk: cinco casos executados e aprovados, incluindo revogação, exclusão concorrente e rollback.
- Regressão corrigida no run `47318328158`, commit de QA `dea5ef0843a558466f2e4c659320545c38dc8f70`: 585 testes aprovados em 70 arquivos, zero falhas e 83.457 asserções, incluindo o upgrade real de ambos os donos. Tipos de Auth/Helpdesk, Biome e as oito conferências de geração também passaram nessa rodada. A rodada anterior havia tido 584 aprovações e a falha da fixture de timestamp; ela não é o aceite final.

A árvore de QA é um commit com os dois pais do merge, separado da branch de integração. As alterações de workflow e runner usadas apenas para qualificação não vão para o produto. O CI canônico sobre o pai `01e269cb0` não qualifica sozinho este merge. O CI canônico completo também foi iniciado no run `47319314357` sobre a árvore qualificada de QA; seu resultado ainda está pendente. A comparação do índice final com essa árvore não encontrou diferença de produto, excluindo apenas os dois arquivos exclusivos de QA e os três documentos deste lote.

## Limites

As MP-30 à MP-38 continuam abertas. Este lote mantém a base de Família e o histórico financeiro coesos para a integração. A fachada autoral, a fonte real da participação e a ponte limitada por execução já têm provas próprias; ainda faltam vínculos autorais nativos, bootstrap efetivo da prévia, módulo fornecido Python, publicação e servidor autorizado.
