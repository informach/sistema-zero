# MP-13: reserva durável da atualização financeira

Checkpoint local de 30/11/2026. A coordenação SQL está implementada; sua ligação ao cliente e à normalização automática ainda está pendente. Sem publicação ou dados reais.

## Comportamento

`DrizzleFinancialRefreshCoordination` disputa uma reserva por fonte financeira real, compartilhada entre perfis e réplicas. A transação curta confere a conta, exclusão terminal, cabeça financeira com hashes recalculados e contrato de Members já cumprido. Ausência, revisão ou outro dono não autoriza consultar dinheiro. O trabalho contém o contrato original do Funil, a definição imutável de Members e a referência financeira real, mantendo distintos seus hashes.

A reserva usa token novo e vence em vinte segundos. As chamadas repetidas conferem metadata antes de buscar o corpo financeiro, sem recalcular um snapshot grande enquanto há trabalho em curso ou intervalo de atualização. O retorno já encerrou a transação: a chamada de rede seguinte não segura os locks. O claim não renova a prova de direitos nem altera sua versão.

A conclusão compara o token atual e exige reserva ainda vigente. Uma resposta de processo antigo não libera a reserva substituta. Sucesso agenda a próxima consulta a partir da observação efetivamente armazenada, com teto de dez segundos; não a partir de uma prova inventada. Falha aplica espera de um segundo. Conta excluída não inicia novo trabalho; finalizar reserva pendente após exclusão não a trata como sucesso financeiro.

## Migration e revisão

`0196_financial_source_refresh_claims` foi gerada pelo comando oficial. Cria somente a tabela nova, chave composta/FK à fonte financeira, vínculo token/prazo e limites temporais de reserva. Não muda dados, contratos, recibos ou guards financeiros existentes. Snapshot e journal foram gerados pela ferramenta; o ensaio de Members passou a conferir **197 migrations**. A repetição de `db:generate` terminou sem diferenças.

O deploy futuro exige migration antes do escritor. A criação não percorre dados antigos; a FK curta pode esperar por escritores da tabela referenciada. Voltar o código anterior deixa a tabela aditiva sem uso. Não remover estruturas ou reescrever o histórico para rollback.

## Evidência local

- Fonte Payments real e contratos/matrículas/normalização de Members em PostgreSQL descartável: **37 passaram, zero falhas, 204 asserções** no arquivo financeiro completo.
- Seis casos novos cobrem duas conexões, lock liberado antes da rede, conta/fonte divergentes, contrato incompleto, recuperação por prazo, token atrasado, repetição da conclusão, observação original intacta, exclusão terminal, FK, reserva parcial e prazo excessivo.
- Ao retirar o CAS do token, o processo antigo conseguiu liberar o trabalho substituto e a regressão falhou com `true` onde exigia `false`. Código restaurado antes das verificações amplas.
- Os testes SQL não alegam homologação do Auth ou do fluxo HTTP completo entre serviços. Somente o agendamento foi envelhecido no cenário de falha; fatos financeiros não foram adulterados para criar acesso.
- Suíte Multiplayer completa após revisão: **130 passaram, zero falhas, 619 asserções**, vinte arquivos, com PostgreSQL/Redis descartáveis e serviços do rig.
- Members completo: **2.887 passaram, 834 pulados, zero falhas, 26.515 asserções**, 428 arquivos. Os testes SQL do pacote Members ficam explicitamente pulados nessa execução; o ensaio SQL integrado acima não foi pulado.
- Typechecks completos de Members e do projeto de testes Multiplayer passaram com o orçamento de 8 GiB do Node. Biome em sete arquivos e diff limpos. Nova geração Drizzle sem diferenças.

O primeiro ensaio amplo encontrou uma segunda conferência que ainda esperava 196 migrations. O número aprovado foi centralizado em `REVIEWED_MEMBERS_MIGRATION_COUNT = 197`, mantendo a recusa de adições inesperadas antes da reaplicação. A suíte completa foi repetida e passou. As 196 entradas anteriores do journal, SQLs e snapshots foram conferidos contra o commit anterior, sem alterações. A checagem de tipos também identificou um valor opcional na expectativa de um teste novo; a fixture passou a exigir explicitamente seu contrato, sem cast ou enfraquecimento da negativa.

Recibos: `.cache/mp13-refresh-claims-final-sql.log`, `.cache/mp13-refresh-claims-token-mutation-red.log`, `.cache/mp13-refresh-claims-generation.log`, `.cache/mp13-refresh-claims-multiplayer-reviewed-all.log`, `.cache/mp13-refresh-claims-members-all.log`, `.cache/mp13-refresh-claims-members-types.log` e `.cache/mp13-refresh-claims-multiplayer-reviewed-test-types.log`. Os recibos anteriores com as falhas de conferência/tipo foram preservados.

Ainda é obrigatório ligar reserva → rede fora dos locks → unidade financeira real → conclusão por token. Orçar o conjunto de fontes, preservar independência das permissões e concluir Admin, concessão/revogação, eventos e legado antes de encerrar MP-13.
