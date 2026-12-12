# Integração da base pública do Pensa

Staging avançou para `6aeff638ee14e0190d4e1cff19f612037feb4d3e`; a ponta
pública `3957554548f10d4685994da739fb63c6f46624c1` acrescenta seu relatório.
As mudanças públicas de aula Pensa foram integradas mantendo as correções
privadas da Família. O conflito de código era um import de teste: ambos os
imports e a correção do relógio original foram preservados.

Uma consulta somente leitura no Members implantado, em 12/12 às 03:42:30 UTC,
confirmou o hash público de `0327_icy_radioactive_man` aplicado e ausência
do hash privado de dependência por idade. Também confirmou ausência da fila
e das quatro colunas financeiras privadas. O total bruto do livro era 329,
com maior carimbo `1797032245802`; não se reescreveu esse histórico.

Os bytes do SQL e dos metadados privados anteriores foram arquivados com hashes
em `tmp/revisao-familia-2026-12-10/members-tail-before-public-pensa-20261212`
da workspace original. O commit `2aede4a36a` também conserva a cadeia anterior.
O SQL e o snapshot públicos de 0327 foram restaurados exatamente do Git. O
journal público permanece um prefixo idêntico, seguido pela migração gerada
oficialmente com `bun run db:generate --name family_dependency_allocations`.

A migração privada passa a `0328_family_dependency_allocations`, carimbo
`1797047147325`. O snapshot aponta para o snapshot público de 0327. O SQL é
idêntico ao anterior: SHA256
`ab8e9c8ee7137dd52e9b85d58594e2275bfbb77e2f0ad078577c05d0212caaee`.
Nenhuma linha de SQL ou metadado gerado foi alterada à mão. Essa migração
continua não implantada; exige nova qualificação sobre a base integrada.

Uma segunda consulta, às 03:55:54 UTC, confirmou zero linhas e zero bytes de
heap nas tabelas `profile_allocations` e `access_work_starts` em staging.
Isso qualifica a população atual para os índices gerados dessa implantação;
não é uma medida de produção ou de carga. A medição isolada de demonstrações
com 20 mil trabalhos mostrou três Seq Scans, cada um descartando 20 mil linhas,
com p50 de 24,29 ms e p95 de 29,36 ms. A correção do índice será medida na mesma
prova antes de qualquer alegação de ganho.
