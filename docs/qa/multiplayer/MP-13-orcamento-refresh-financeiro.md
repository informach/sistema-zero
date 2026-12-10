# MP-13: orçamento financeiro separado do checkout

Checkpoint local de 30/11/2026. Sem deploy ou chamadas financeiras reais.

## Falha reproduzida e correção

A rota de observação de Payments usava a mesma instância de rate limiter e a mesma chave de consumidor das compras e assinaturas. Em um teste com aplicação HTTP real e limite reduzido, duas consultas autenticadas esgotaram essa janela; o checkout seguinte respondeu **429 em vez de 201**. O teste falhou antes da correção.

O servidor agora exige `financialSourceRateLimiter` separado, criado na composição real. Observações conservam autenticação, token interno e sua própria limitação. O checkout mantém o contador anterior. Não há fallback que reúna os contadores quando uma dependência estiver ausente.

`FINANCIAL_SOURCE_RATE_LIMIT_PER_MINUTE` é opcional, com padrão de 1.200 por consumidor por instância. `RATE_LIMIT_PER_MINUTE` continua com o padrão anterior de 600 para o fluxo comercial. Não é necessário cadastrar a variável nova para usar o padrão. Esses limites são proteção de carga por instância, não quota global nem autorização de gasto. Coordenação distribuída e deduplicação de refresh ainda são exigidas antes de ativar o polling das partidas.

## Evidência

- Testes direcionados: **dois passaram, zero falhas, 23 asserções**, incluindo checkout que continua após a janela financeira esgotada, resposta 429/Retry-After própria e consulta que continua após a janela comercial esgotada.
- Payments completo: **507 passaram, 246 pulados, zero falhas, 1.508 asserções**, 60 arquivos. Os casos SQL continuam explicitamente pulados nesta execução sem banco; nenhuma migration ou consulta SQL mudou.
- Typecheck completo de Payments passou. Biome em quatro arquivos e diff limpos.

Recibos: `.cache/mp13-refresh-rate-isolation-red.log`, `.cache/mp13-refresh-rate-isolation-green.log`, `.cache/mp13-refresh-payments-all.log` e `.cache/mp13-refresh-payments-types.log`.
