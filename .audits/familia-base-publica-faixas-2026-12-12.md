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

## Matemática por faixa: integração pública950ce5359d
O ramo staging avançou novamente:6913arquivos/1.557.333linhas adicionadas, dos quais11arquivos
de código/testes em packages e o restante principalmente conteúdo/vozes/manifestos/QA editorial.
Manifesto completo local public-950ce5359d-file-manifest.txt. Não há migration/schema alterado.
Merge9353ffeec2 preservou a revisão privada sem conflitos. Não editar conteúdo gerado à mão.

A revisão de código conferiu o contrato de primitivas públicas (limites de geometria/quantidade,
sem HTML/SVG executável/URL/gabarito), a preservação da geometria importada no Admin e o quadro
carregado sob demanda. Uma falha concreta de múltiplos ponteiros foi reproduzida no React real:
o segundo ponteiro substituía o arrasto e movia outra peça. A posse agora usa o pointerId;
ponteiros secundários não substituem nem encerram o gesto, inclusive em cancelamento/perda
de captura. O teclado permanece independente. A prova isola o DOM; geometria/captura são
dublês explícitos da fronteira do navegador, não ensaio de dispositivo real.
GREEN:7casos/23asserções de estado+wrapper (dois casos React internos) e3casos/14asserções
do contrato de ilustração. O QA editorial volumoso e a composição geral dependem de cloud CI.
FULL48994576279 em39c763630f terminou SUCCESS; antecede este lote e não o qualifica.

QA3ebb2dcc97 revelou um tipo alargado na fixture pública de ilustração (kind:string e ponto
number[]), sem erro de contrato em execução. O objeto agora satisfaz ActivityInteractionFigure,
preservando os literais/tupla e todas as recusas; sem cast nem mudança no schema.
Os três casos/14asserções continuam verdes. O FULL dessa árvore ainda estava queued;
será substituído pela árvore com esta correção, sem gastar uma rodada com falha conhecida.

## Integração8d1d398349 e derivados de voz
Novo delta público:1025arquivos/799.753linhas, principalmente educação financeira, suas fontes
e derivados. O merge f7a96f6519 preserva a revisão. O único conflito foi a mesma correção de
literal na fixture de ilustração: conservado satisfies do contrato, com os mesmos dados.
Não há migration/schema novo. A mudança de autoria BandTrackService revalida referências ao
publicar, permite planejamento de biblioteca sem publicação e conserva a recusa de execução
infantil na trilha adulta.12casos/54asserções e ilustração3/14 passaram na árvore integrada.
Manifesto completo:public-8d1d398349-file-manifest.txt. QA editorial continua remoto.

FULL75eb364eaf/48998630753 chegou a uma falha em ci-demais: derivado.edicao.json do roteiro
apoiar-a-preparacao-matematica-02 não corresponde ao gerador oficial. Reproduzido no check focal
do mesmo roteiro na árvore atual; não foi corrigido pelo novo delta público. O workflow
temporário qa-content-derivatives usa Bun1.3.11 remoto para regenerar/conferir todos os derivados,
produzindo patch limitado a.edicao.json/.elevenlabs.txt, SHA256 e commit fonte. Não publica mídia,
não chama API e não grava no Git. O patch só será aplicado após conferir a origem e seu escopo.
Resultado ainda pendente. Não remover/afrouxar a conferência oficial do CI.

GREENgerador49000867053, fonte20de6ea96399a7ba9e445e1a447c7e3b988e0280: geração e check
integral oficiais passaram no remoto. O patch contém apenas oito arquivos.edicao.json que
faltavam no curso de apoio aos pais em matemática;96linhas, sem alteração de roteiro ou mídia.
SHA2561a8a07e1f32eaa65d3ac1fd356f9ea5a008f9eaa78762d57c62e09adb0a530a6 conferido antes
de aplicar. A árvore documental não havia mudado desde a fonte. O check focal que reproduzia
a falha passou após aplicar o patch oficial. Artefato/manifesto/logs emvoice-derivatives-20de6ea963
do diretório de operações. O próximo CI completo ainda precisa conferir a candidata com os oito.
