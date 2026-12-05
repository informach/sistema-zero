# MP-13: benefícios originais e seleção financeira

Checkpoint local de 30/11/2026. Seleção implementada e leitura reforçada; a chamada automática pelos players continua pendente. Sem publicação ou dados reais.

## Seleção limitada

`DrizzleHostingFinancialTargets` reutiliza a leitura verificada das cabeças normalizadas atuais, com escopo de conta/perfil e os limites acumulados existentes. A consulta não transforma nomes, preço ou modalidade de curso em benefício.

`readFrozenFinancialHostingBenefits` confere as matrículas efetivas, proprietário, produto, origem, hash do snapshot original e dependência de benefícios. Aplica orçamento acumulado de 4 MiB antes dos corpos. A leitura de metadata usa lock compartilhado nas matrículas até terminar a conferência, sem rede dentro da transação. IDs textuais legados não são transferidos sem limite. Registro ausente, vínculo divergente ou benefício desconhecido permanece sem confirmação.

Somente benefícios originais confirmados de hospedagem produzem candidatos. Vários produtos de uma mesma compra geram uma única referência financeira real; não se interpreta o ID opaco da fonte normalizada. Compras sem benefício, fontes manuais/institucionais e conta excluída não iniciam consulta financeira nessa seleção.

## Correção da leitura

A revisão reproduziu um erro: uma compra explicitamente sem hospedagem retornava a negativa conhecida `HOSTING_UNAVAILABLE`, mas virava `SERVICE_UNAVAILABLE` quando sua prova monetária completava quinze segundos. Exigir consulta financeira nesse caso não poderia criar um benefício ausente do contrato.

A leitura agora confere o benefício original e mantém essa negativa conhecida sem consultar dinheiro. Todo acesso financeiro positivo continua exigindo prova atual, vínculo e lease original. Uma janela normalizada que declare capacidade ausente da compra é recusada. Pendência administrativa continua pendência, sem data de corte inventada ou limpeza da quarentena.

A política passou a **V4**; rede e kernel continuam V1. O leitor recusa a versão anterior e a guarda de projeção impede que uma réplica antiga sobrescreva o resultado novo. Nenhuma migration foi necessária; o histórico de Members permanece em 197.

## Evidência e revisão

- A negativa após expiração foi reproduzida antes da correção, com fonte e matrículas reais em PostgreSQL. Depois, permaneceu `HOSTING_UNAVAILABLE`, sem acesso concedido nem candidato a consulta.
- Um estorno real avançou a dependência financeira e foi combinado, no teste, com saída normalizada deliberadamente inválida. As duas capacidades continuaram negadas. Não é uma alegação de que a aplicação produtiva publique essa saída.
- Três mutantes falharam: retirada do filtro de benefícios, aumento indevido do orçamento dos snapshots originais e retirada da conferência das capacidades das janelas. Restaurados antes das suítes amplas.
- O ensaio de volume cria apenas registros legados controlados, grandes e em revisão, sem confirmação financeira ou Auth inventado. Tanto a seleção quanto a leitura recusam os corpos excessivos. Os limites de janelas e snapshots normalizados também são conferidos na seleção.
- Multiplayer completo: **143 passaram, zero falhas, 659 asserções**, vinte arquivos, com os serviços do rig e SQL descartável.
- Core, Members, Gateway, Funil e Payments: **8.461 passaram, 1.107 pulados, zero falhas, 494.297 asserções**, 818 arquivos. Os casos SQL desses comandos ficam explicitamente pulados; o rig Multiplayer executou os ensaios SQL.
- Tipos completos de Core, Members e testes Multiplayer passaram. Os dois últimos usaram Node com 8 GiB e cache incremental nativo, sem reduzir o projeto conferido.

Recibos: `.cache/mp13-no-hosting-proof-expiry-reviewed-red.log`, `.cache/mp13-frozen-benefit-negatives-final-green.log`, `.cache/mp13-target-benefit-filter-mutation-red.log`, `.cache/mp13-target-body-budget-mutation-red.log`, `.cache/mp13-target-positive-window-mutation-red.log`, `.cache/mp13-frozen-benefits-multiplayer-reviewed-all.log`, `.cache/mp13-frozen-benefits-consumers-reviewed-all.log`, `.cache/mp13-frozen-benefits-core-types.log`, `.cache/mp13-frozen-benefits-members-reviewed-types.log` e `.cache/mp13-frozen-benefits-multiplayer-reviewed-types.log`.

Ainda faltam coordenação da seleção com a execução, cancelamento de ponta a ponta, reação do Admin, concessão/revogação completa, eventos financeiros e legado para encerrar MP-13.
