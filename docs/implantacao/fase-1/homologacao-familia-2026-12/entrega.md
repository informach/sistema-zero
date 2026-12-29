# Qualificação técnica da entrega em homologação

Em 15/12/2026, as regras de entrega das quatro ofertas da [tabela de simulação](precos.md), revisão 1, foram qualificadas para ensaios de integração em staging. Os [termos de teste](termos.md) delimitam o uso. O escopo é `homologation`. Esta qualificação não atesta a liquidação de pagamentos nem a entrega em produção.

## Evidência reproduzível

Foram executadas as suítes abaixo na base `59702c0b9a80fab39b76870842230acf4183eb44`, com dados sintéticos. Use Bun 1.3.11 e bancos locais descartáveis para as suítes SQL.

- O Catálogo passou em 108 testes. O conjunto inclui `packages/catalog/tests/family-pricing-*.test.ts`, os cinco arquivos `tests/db/family-*.test.ts` de preparação, paginação, estado, preços e cotações de bibliotecas, e `tests/proposta/p1-04.test.ts`. As verificações em PostgreSQL incluem revisão, publicação, cotação, reserva e repetição idempotente.
- O Funnel passou em 218 testes de `packages/funnel/tests/unit/family-account-*.test.ts` e `family-order-*.test.ts`. Os cenários incluem seleção, elegibilidade, ciclo financeiro, planejamento da entrega, autoridade e recusa de componentes sem financiamento.

## Critérios exercitados

As duas modalidades do plano base concedem capacidade para dois perfis. A anual termina após o prazo contratado e não se renova automaticamente. Uma vaga extra acrescenta uma unidade e depende do financiamento da base. O adicional adquirido no curso de uma vigência respeita o encerramento da base. A renovação mensal considera somente componentes financiados naquele ciclo. Repetir o pedido não deve duplicar a entrega.

## Limites

Os ensaios de serviço e os cenários com dados simulados qualificam a publicação de preços de teste. A verificação de ponta a ponta no ambiente publicado exige oferta ativa, cotação, confirmação em sandbox, conferência da capacidade concedida, cancelamento e estorno. Até concluir essas etapas, mantenha a venda real bloqueada. Este documento não representa aprovação jurídica, fiscal ou financeira.
