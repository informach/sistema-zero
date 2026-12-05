# Integração do journal financeiro com o remoto de 04/12

## Origem e risco reproduzido

O remoto `440e85b59d31c0388c78ce767f9e46036b514065` acrescenta as leituras administrativas de família e crédito, incluindo a migration publicada `0036_sleepy_shiva`. Esta branch já tinha uma migration 0036 e seis customizadas financeiras, ainda não implantadas. Seus horários eram anteriores ao novo horário remoto.

Preservar o journal desta branch e apenas acrescentar os índices ao fim seria incorreto. O migrador Drizzle seleciona entradas pelo horário: sobre o remoto já aplicado, pularia as sete alterações financeiras. O ensaio real com a sequência antiga confirmou isso: o banco permaneceu com 37 entradas, quando a integração exigia 44.

## Resolução

- Preservados os 37 SQLs e as entradas do journal remoto, com comparação dos hashes.
- Regerado o delta de schema pelo comando oficial `db:generate`, agora como `0037_multiplayer_familia_integration`.
- O delta novo é idêntico, byte a byte, ao anterior: SHA-256 `673f464337a7e22350f73d5f148f41e1bc06a5688cdb449137300aefa9084ece`. A cópia anterior permanece em `migration-sources-familia-20261204/payments/0036_multiplayer_familia_integration.sql`.
- Recriadas as seis entradas customizadas pelo gerador, depois do delta, e copiados seus SQLs originais sem alteração, na mesma ordem de dependência. Todas têm horários novos posteriores ao último horário remoto.
- Atualizado o manifesto de integração. O prefixo dos demais serviços não mudou.

Nenhum SQL de schema foi editado manualmente. A regeneração seguinte não encontrou drift. Esta reorganização só abrange o histórico Multiplayer ainda não implantado; não reescreve migrations aplicadas em staging ou produção.

## Provas

`payments-remote-upgrade.test.ts` usa o migrador real em PostgreSQL descartável. Aplica primeiro o prefixo remoto, emite crédito com o repositório de produção e então aplica a integração. Confere os 44 hashes e horários, a instalação do head e da proteção financeira, o prefixo intacto, o saldo e os movimentos preservados e a reaplicação idempotente: um caso, 134 asserções, nenhuma falha.

A mesma prova, apontando para a sequência antiga em uma cópia isolada, falhou: 37 entradas em vez de 44. Não houve alteração temporária das fontes de produção para provocar a falha.

O contrato estático dos quatro históricos passou com oito casos e 525 asserções. As rotas novas passaram separadamente: Auth cinco casos/15 asserções; Members cinco/10; Payments dois/sete; Gateway dois/34.

Com a preparação oficial concluída, os ensaios SQL nativos também passaram no contêiner próprio: diretório Auth com dois casos/13 asserções e resumo de crédito Payments com um caso/seis asserções. A prova de upgrade foi repetida após a revisão da limpeza dos recursos: um caso/134 asserções, nenhuma falha.

Logs locais: `.cache/payments-remote-upgrade-{red,green}.log`, `.cache/family-directory-migration-contracts.log` e `.cache/family-directory-migration-drift.log`. A primeira tentativa da prova SQL do diretório Auth foi recusada pelo nome do banco; a segunda excedeu o hook curto ao tentar preparar todo o schema frio. Ambas são tentativas sem aceite. A preparação seguinte usa o migrador oficial em um banco próprio no contêiner descartável antes de executar os testes nativos, preservando o guard e seus prazos.

Os leitores administrativos não se tornam fontes de licença Multiplayer. As janelas comerciais, autoria nativa e admissão continuam exigindo seus contratos próprios. Nenhum banco compartilhado, deploy ou ativação comercial foi utilizado nesta revisão.
