# MP-13: conferência administrativa na leitura

Checkpoint local de 30/11/2026. Sem publicação ou dados reais. Abrange fontes financeiras e a autoridade administrativa derivada dessas matrículas. MP-13 continua aberto.

## Defeito e proteção

Uma fixture SQL reproduz o protocolo anterior de escrita administrativa: altera o agregado e grava a auditoria real, mantendo os guards do banco ativos, mas sem a reação de hospedagem nova. Antes da correção, a leitura continuava autorizando pela normalização antiga. Depois, recusa essa fonte como pendente até sua atualização; não deduz uma data de encerramento da metadata.

`readCurrentHostingAdminRevisions` deduplica as matrículas das fontes já verificadas e consulta sua auditoria mais recente. Confere proprietário, produto, origem, hash de vínculo ao snapshot, versão e formato do registro. A revisão administrativa precisa ser exatamente a dependência usada pela normalização. A comparação não é uma nova autoridade positiva nem substitui a validação integral do histórico no normalizador.

A consulta retorna somente metadata limitada e booleanos, com `VALUES` para o conjunto já limitado a 4.096 fontes, busca indexada da revisão mais recente e locks compartilhados das matrículas em ordem. Não transfere o snapshot original nem texto legado arbitrário. Esses locks também cercam um escritor antigo que use o proprietário de perfil em vez do comprador; a reconciliação real de identidade desses casos continua pendente.

Uma ausência explícita de hospedagem no benefício original continua negativa conhecida, mesmo diante de dependência administrativa antiga. Não há janela positiva nesse caso. Fontes manuais iniciais e licenças institucionais ainda exigem suas próprias autoridades e aceites; esta conferência não os declara entregues.

A política passa a **V5**, recusando a V4. Rede/kernel continuam V1 e nenhuma migração foi necessária. A proteção existente de projeção impede que uma réplica antiga sobrescreva política mais nova. O orçamento da invalidação administrativa agora tem constante própria, separado do limite de fontes, mantendo 4.096 projeções.

## Revisão e evidência

- A regressão do escritor antigo falhou antes da proteção. Depois, a normalização antiga continua preservada como história, mas não autoriza. A atualização real da fonte permite novamente declarar o corte conhecido.
- Uma nova revogação também invalida uma restauração administrativa independente antiga, inclusive com a prova monetária vencida.
- O ensaio sem a proteção das fontes manuais derivadas falhou, concedendo execução indevida. A condição foi restaurada antes das verificações amplas.
- Casos SQL direcionados: **68 passaram, zero falhas, 328 asserções**, dois arquivos, incluindo escopo, limites de corpos/janelas, proveniência, estados administrativos e estorno.
- Pacotes Multiplayer selecionados pelo runner: **216 passaram, zero falhas, 50.212 asserções**, 28 arquivos, incluindo SQL, kernel e clientes.
- Core, Members, Gateway, Funil e Payments: **9.451 passaram, 1.108 pulados, zero falhas, 528.005 asserções**, 888 arquivos. Os casos SQL desse comando continuam pulados e são distintos da execução com rig.
- Tipos completos de Core, Members e testes Multiplayer passaram. Os dois últimos usaram Node de 8 GiB e cache incremental nativo, sem reduzir o projeto conferido.

Recibos: `.cache/mp13-current-admin-reader-red.log`, `.cache/mp13-current-admin-reader-green.log`, `.cache/mp13-current-admin-reader-sql-reviewed.log`, `.cache/mp13-current-admin-manual-guard-mutation-red.log`, `.cache/mp13-current-admin-consumers-all.log`, `.cache/mp13-current-admin-multiplayer-all.log`, `.cache/mp13-current-admin-core-types.log`, `.cache/mp13-current-admin-members-types.log` e `.cache/mp13-current-admin-multiplayer-types.log`.

Ainda faltam a primeira concessão/revogação financeiras completas, fontes manuais/legadas/institucionais completas, consumidor integrado e homologação da cadeia única. O evento financeiro novo e os players seguem condicionados ao aceite integral.
