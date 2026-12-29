# MP-13: cliente de atualização financeira em Members

Checkpoint local de 30/11/2026. Porta e adaptador implementados; a coordenação automática e sua composição ainda estão pendentes. Sem deploy ou dados reais.

## Implementação

`FinancialSourceRefreshGateway` usa HMAC próprio de Members, pela rota privada de Funil no Gateway. Não recebe nem transmite o token interno de Funil ou a credencial de Payments. A referência é dado a conferir, nunca uma identidade a impersonar.

O pedido compartilhado no Core identifica conta, contrato e referência financeira. O Funil continua conferindo sua compra e comprador originais antes de consultar dinheiro. Members revalida a fonte, consumidor esperado de contexto confiável, versão/evento, hash recalculado, contrato e prazo original da observação. Uma resposta de erro não expõe seu corpo ao chamador.

O cliente valida a origem, recusa credenciais/query/path na URL e impede redirects. O prazo máximo é de doze segundos, incluindo fetch não cooperativo e stream; resposta tardia é efetivamente cancelada. O timer é limpo ao terminar. Não há chamada dentro de transação SQL nessa porta.

O leitor estrito e limitado de JSON foi movido do Funil para `@sistemazero/core/http`, compartilhado pelos dois serviços. Preserva limite de bytes reais antes de JSON, UTF-8 estrito, um buffer e uma única corrida de prazo. O contrato anterior do leitor textual/HMAC não foi alterado. O schema do pedido também é único em `@sistemazero/core/commerce`.

## Evidência

- Testes direcionados de Members e Funil: **29 passaram, zero falhas, 97 asserções**, três arquivos. Respostas controladas e repositório em memória, sem alegação de homologação financeira ou de Auth.
- Retirar a conferência do contrato fez falhar a negativa que apresenta outra compra com hash válido. Restaurada a proteção, os testes voltaram a passar.
- Core e Members completos: **6.582 passaram, 834 pulados, zero falhas, 261.281 asserções**, 623 arquivos.
- Gateway, Funil e Payments completos: **1.879 passaram, 273 pulados, zero falhas, 233.016 asserções**, 195 arquivos.
- Os casos SQL ficaram explicitamente pulados nessas execuções sem banco. Nenhum schema ou migration mudou neste checkpoint.
- Typechecks completos de Core e Members passaram. Astro: **485 arquivos, zero erros, zero avisos e 12 hints**. Biome: onze arquivos limpos; diff limpo.

A primeira execução de tipos de Members esgotou o heap de 4 GiB do Node, com saída 134. O mesmo projeto completo passou com `--max-old-space-size=8192`, sem reduzir arquivos ou checagens. O CI principal já declara esse orçamento. O recibo da falha foi preservado em `.cache/mp13-refresh-members-types.log`; o resultado aprovado está em `.cache/mp13-refresh-members-types-reviewed.log`.

Recibos: `.cache/mp13-refresh-members-targeted.log`, `.cache/mp13-refresh-members-contract-mutation-red.log`, `.cache/mp13-refresh-core-members-all.log`, `.cache/mp13-refresh-consumers-all.log`, `.cache/mp13-refresh-shared-core-types.log`, `.cache/mp13-refresh-members-types-reviewed.log` e `.cache/mp13-refresh-shared-funnel-types.log`.

## Próximos requisitos

Criar a coordenação durável entre réplicas antes de ligar o cliente ao ciclo das partidas. Reservar trabalho em transação curta, executar rede sem locks e aplicar a observação/normalização pela unidade financeira real, rechecando frescor e proprietário. Preservar fontes independentes, revisão administrativa e suas versões conhecidas. O consumidor completo de concessões/revogações e os caminhos legados permanecem pendentes.
