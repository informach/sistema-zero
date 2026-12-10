# MP-13: transação administrativa obrigatória

Data: 30/11/2026. Estado: checkpoint local, MP-13 aberto. Nenhum push ou deploy.

O serviço de gestão administrativa agora exige a porta transacional no construtor. Foram removidos o repositório global, o relógio global e a alternativa que aplicava a alteração sem auditoria. A composição produtiva injeta exclusivamente a unidade Drizzle, que persiste matrícula e registro de intenção juntos e recusa identidade ausente.

As fixtures antigas de aplicação usam um adaptador em `tests/fakes`, explicitamente sem a promessa de atomicidade SQL ou autenticação. Os ensaios com PostgreSQL continuam usando a implementação real, inclusive os que injetam falha de auditoria, concorrem em duas conexões e verificam a identidade na rota privada. Não existe ator padrão inventado.

O levantamento dos construtores no repositório encontrou e atualizou todos os sete pontos. A revisão arquitetural do lote está em [auditoria](../../../.audits/architectural-analysis-2026-11-30-mp13-admin.md).

## Evidência

- PostgreSQL e HTTP: 59 testes passaram, zero falhas, 321 asserções, oito arquivos.
- Regressão Members: 2.825 passaram, 834 pulados, zero falhas, 21.938 asserções, 423 arquivos. Os gates pulados não foram contados como SQL executado.
- Typecheck completo Members passou com 8 GiB; Biome conferiu sete arquivos sem alterações e `git diff --check` passou.

Recibos: `.cache/mp13-admin-required-*.log`. Nenhuma migração foi necessária.

## Continuação

A interpretação das ações na linha do tempo e a composição com a autoridade financeira continuam pendentes. O fluxo novo não foi habilitado.
