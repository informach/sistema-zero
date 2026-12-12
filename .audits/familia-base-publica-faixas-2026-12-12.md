# Integração da base pública das faixas

Base pública:65d760e07ccdd6bca9519ef9945ad3edf10df1c3. Integração feita no ramo isolado
da revisão; isto não declara deploy ou aceite final. O avanço desde407bd1de inclui229 arquivos;
o merge também recupera alterações públicas anteriores ausentes do ramo privado.

Prova de banco staging às13:03UTC: Members no deploymentcddf66c6-3489-4efe-a427-7b89101cbf16,
source65d760e07c, transação read-only. As migrações públicas0328/0329/0330 estavam aplicadas.
Os dois hashes privados não estavam no journal; inbox, colunas etárias e índice privados
também estavam ausentes. Recibo: `members-private-before-faixas-lineage-20261212.json`.

As migrações privadas não aplicadas e seus metadados foram arquivados com SHA256 em
`tmp/revisao-familia-2026-12-10/members-unapplied-before-faixas-65d` do workspace original.
Os metadados públicos foram restaurados integralmente do Git. O comando oficial
`bun run db:generate -- --name family_dependency_and_work_coverage` gerou0331.

O novo SQL contém exatamente as mesmas12 instruções das duas migrações privadas antigas,
sem acréscimo ou perda de DDL. O prefixo inteiro do journal permanece igual ao público;
o snapshot0331 aponta para o id do snapshot público0330. SHA256:
`7d9eabff34781625aaac83cd41c9fb96e4745d92ef49cb49272fc568aac46833`.
Prova: `members-migration-faixas-regeneration-20261212.json`.

O conflito do teste parental conserva as fontes novas de acompanhamento e a visibilidade
dos consensos de exclusão/junção, mantendo a recusa de cadastro privado, cobrança e aparelhos
sem permissão. O caso focal passou com8 asserções. SQL integrado, tipos, navegadores,
medição e revisão semântica das combinações automáticas ainda precisam passar.

Ponto para investigação, ainda sem reprodução: `trackUnitChest` mantém o contexto original
enquanto percorre os cursos da unidade. Qualificar unidades grandes e fontes lentas contra
a janela original de2s, sem renovar uma autorização antiga nem perder idempotência dos prêmios.

## Segundo avanço do ramo público: 0c71fe7ff6
Em12/12 o ramo staging avançou de65d760e07c para0c71fe7ff6. O delta alcança393arquivos e
412commits (incluindo linhas de merge), principalmente verificadores/referências de objetivos,
artefatos runtime gerados e respectivas provas. Não há alteração nova de migration/journal/schema
nesse delta. Somente uma fixture mudou em member-shell; Família não mudou.

A integração preserva as correções desta revisão. O conflito em activity-player.composition.ts
foi a declaração Env: ambos os lados são necessários, Auth para a autoridade nominal já corrigida
e R2 para ler os materiais privados do avaliador. Nenhuma capacidade foi descartada.
A ordem pública Arquipélago→Members foi preservada: o produtor novo envia contexto privado que
o consumidor exige. O rollout Members→Auth→apps e os quatro shards Chromium continuam presentes.
Os novos serviços de namespace/análise e o leitor de referências foram preservados na composição.

Os arquivos runtime gerados vieram com espaços em oito linhas vazias; git diff --check os aponta.
Seus bytes de origem foram mantidos integralmente, pois estão sob fingerprints de geração/CI.
Não há edição manual de artefato nem relaxamento do verificador. Isso não é uma qualificação geral.
A leitura Railway Members feita após descobrir o delta ainda mostra65d/cddf66c6 SUCCESS;
o novo SHA do ramo não significa que essa versão esteja executando em staging.
Verificações e merge commit da árvore integrada ainda estão em preparação.

## Baús uniformes: integração d8d9a802b3 e resposta contratual
O novo delta público altera oito arquivos de faixas (UI/testes/documentação), sem migrations.
Foi integrado em ef1490770c. O teste anterior passou em sete casos/29 asserções.
A revisão encontrou a abertura local mesmo quando HTTP200 trazia um corpo incompleto,
negativo, fracionário ou de tipos inválidos: o cast local não verificava o contrato.
O componente agora usa TrackChestClaimSchema do Core antes de abrir, premiar ou atualizar.
Seis casos reproduziram a falha antes da correção e passaram depois; a execução focal
atual tem13 testes/71 asserções, zero falhas, incluindo Inventor e premiação idempotente.
O parâmetro target sem uso nas palavras e a variante big sem consumidores foram retirados,
preservando o tamanho uniforme definido pelo ramo público e a celebração da última unidade.
Isto qualifica essa regressão de componente; não substitui CI completo nem deploy/fluxo real.
