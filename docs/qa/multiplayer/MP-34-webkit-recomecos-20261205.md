# MP-34: leituras independentes nos cem recomeços

Estado: componente revisado e incorporado. MP-30 a MP-38 permanecem abertas; esta mudança não homologa o conjunto nem publica serviço.

## Problema e alteração

O gate canônico em `47502077173` não concluiu o WebKit: o caso de cem recomeços falhou depois de dez minutos, e a tentativa inteira esgotou o limite do job. A repetição isolada do job também não concluiu. Os outros jobs, inclusive o CI geral, passaram. A execução completa não é verde.

A amostragem isolada `47516846879` mediu mediana de 1.596 ms para ler sequencialmente os quatro documentos já montados. A mudança permite essas quatro leituras independentes em paralelo, com `Promise.all`; todas continuam terminando antes do próximo recomeço. Preserva cem ciclos, quatro iframes, todas as asserções, limites e revogação. Nenhuma mudança de runtime ou diagnóstico entrou na integração.

## Evidência e limites

- Perfil `47518235260`: cem ciclos completos em 120.955 ms, mediana amostrada de 158 ms para as quatro leituras. É uma comparação entre execuções específicas, não garantia universal de desempenho ou ausência de vazamento.
- Qualificação sem mudanças de diagnóstico no produto: fonte `6824699116a6a6982e1ba651574341b783b67f96`, job `webkit-cycles` de `47519318684`, sucesso. Um caso, um worker, zero repetição, cem ciclos com fábrica salva e quatro documentos nativos; 5,4 minutos no caso, 5,6 minutos totais. A configuração isolada desliga trace e não abre o segundo servidor; o gate canônico permanece intacto e precisa passar na rodada completa.
- O typecheck completo do Estúdio nessa fonte passou. O job seguinte de formatação falhou somente na ordenação dos imports da configuração de diagnóstico exclusiva da qualificação, ausente da integração. Por isso a execução isolada como um todo consta como falha; não foi reclassificada como verde.
- O único arquivo de produto alterado é o teste. Seu blob `5583eb413f6656d7e7e411f60844db1693a4809c` foi comparado exatamente com a fonte qualificada. Biome desse arquivo e `git diff --check` locais passaram.

Um perfil anterior (`47513439258`) registrou `RUNTIME_BUDGET_EXCEEDED` no ciclo 85. Não foi reproduzido nos três perfis seguintes; isso não demonstra que o evento seja impossível. Os watchdogs e prazos continuam iguais. A validação canônica integral seguinte conserva essa cobertura.
