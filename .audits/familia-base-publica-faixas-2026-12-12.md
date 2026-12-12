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
