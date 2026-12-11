# Publicação das quatro ferramentas em staging

Solicitação: implantar em staging e manter o código na branch staging local e remota.

## Candidata e integração

- Código candidato: `3ca3f4038cc2086d8a5c4fac0df3670388245b6d`.
- Base remota integrada: `a61e0cc88e202713382f2b419b3cd511c374cf3a` (PR #342).
- A junção preserva a entrega Kids da outra frente e os ajustes finais das ferramentas.
- Os conflitos de cenários de mapa usam o helper idempotente validado em staging, conservando
  a ausência do seletor de nível. Estudo normal e prévia editorial têm testes distintos.
- A leitura de celebração conserva `source=course` e recebe também o orçamento de leitura do
  Kids. A leitura de paleta continua usando a união de curso e faixa.
- Não há SQL de migration nem mudança de schema adicionais em relação à base remota.
  As migrations 0315/0316 da implementação já fazem parte dessa base, junto das 0317/0318.

## Verificação antes da publicação

424 testes focados passaram após a junção: 182 Members, 46 member-shell, 9 Kids,
71 Core, 5 de edição/gravação Pensa e 111 das guardas de CI/entrega.
Biome dos arquivos conciliados e diff-check passaram. Nenhum limite de teste foi ampliado.

O merge do PR #340 dispara o CI completo da staging. Só o job canônico `deploy-staging`,
após todos os gates, publica os serviços afetados. O SHA final e a seleção exata são os
do recibo desse workflow. Core e bibliotecas compartilhadas alcançam backends e BFFs;
Members, Gateway e os consumidores Família/Kids/Escola estão entre os fluxos a conferir.
Nenhuma origem, variável ou configuração de produção será alterada por esta solicitação.

## Sequência e recuperação

1. Preservar a onda de staging já em andamento; a próxima execução aguarda na fila existente.
2. Integrar pelo merge commit do PR, sem force-push. Atualizar um checkout local próprio de
   staging por fast-forward, preservando o checkout e os arquivos locais da outra frente.
3. Aguardar CI e a onda canônica, incluindo healthchecks e retirada das réplicas anteriores.
4. Conferir os deployments publicados pelo SHA do workflow e exercitar as ferramentas no
   ambiente de staging: abrir, editar, guardar e reabrir; conferir Família e faixa do perfil.
5. Registrar medidas e condições de navegação do ambiente anterior estável e do publicado,
   distinguindo primeira abertura de uso aquecido. A janela com versões em transição não
   constitui uma comparação de desempenho válida.

A recuperação de código usa os deployments saudáveis anteriores e a base remota registrada,
mantendo as regras canônicas de rollout. Não há reversão automática de dados nem exclusão de
trabalhos. Uma falha interrompe a sequência e é diagnosticada antes de qualquer repetição de POST.
O recibo do CI e as versões lidas do Railway constituem a evidência da publicação; a conclusão
depende também da conferência funcional. Produção está fora desta entrega.

## Correção da conciliação dos testes de mapas

O PR #340 entrou em staging no SHA `47772c189acfadf6751ea9c6bbd787fb9b7d727b`.
A onda anterior (`48669828649`, fonte `a61e0cc88e`) terminou com sucesso antes do início
do CI desta versão (`48678687211`). Este encontrou 18 falhas nos cenários Pinta em Chromium:
o helper da outra frente pressupunha o botão de expansão das faixas iniciais, mas os
cenários conciliados conservam faixas explícitas, incluindo Inventor, que já abre completo.
Três consumidores também repetiam uma expansão de ferramentas já feita pelo helper.

A reprodução mínima falhou nos dois mecanismos. O helper agora espera a caixa renderizada,
expande o mapa quando há controle de expansão e exige o recurso avançado real `Novo grupo`
em ambos os caminhos. A expansão das ferramentas continua conferida por `aria-expanded`.
Os três cliques redundantes foram retirados; os veredictos de desenho, edição, histórico,
exportação e reabertura permanecem. Nenhum código de produto, limite ou timeout mudou.

Passaram 11 provas dirigidas: três apresentações (Faísca, Construtor e Inventor, com chamada
repetida do helper) e quatro percursos em desktop/toque (mapa rolado, autoria profissional,
espalhamento de objetos e recursos privados). Biome e diff-check dos quatro arquivos passaram.
A publicação continua condicionada a uma nova execução completa de CI da composição corrigida.

## Consumidor do estudo no teste nativo e nova base de staging

A execução compartilhada `48687663653`, no SHA `d1093518ea`, aprovou os cenários dos mapas
corrigidos e encontrou uma segunda conciliação incompleta, no teste nativo de cursos do Auth.
O cenário de estudo normal conservava o cabeçalho `admin-bff` que a base usava para prévia.
A resposta produtiva era corretamente editorial, e o veredicto estrito de estudo a recusava.

A reprodução isolada falhou com esse mesmo `viewMode`. O estudo agora declara `member-shell`,
o consumidor real do Família; o trecho de prévia continua declarando `admin-bff`. Permanecem
as exigências de progresso real, ausência de matrícula virtual, recusa do catálogo infantil no
estudo adulto e perda da prévia após a troca do papel atual. Nenhuma regra produtiva mudou.
Passaram os 10 testes do arquivo com Auth, Members e PostgreSQL reais (63 asserções, 20,80 s),
além de Biome e diff-check.

Antes desse ajuste, foi incorporada a staging `aa76c7c8a63025e6b681941533500775babf0762`,
preservando as correções concorrentes de ajuda escolar, blocos de aula e copy do Família/funil.
Não há migration adicional nessa atualização.

Na versão anterior estável `a61e0cc88e`, a conferência autenticada criou um quadro privado de
QA no perfil Faísca, com texto e desenho. A reabertura conservou integralmente o arquivo
exportado, os alvos mediram 56 px e a ajuda de IA não apareceu. A abertura do quadro existente
mediu 3.532 ms com cache HTTP limpo e 1.937 ms aquecida, em Chromium 1441 × 936 sem throttle.
São amostras únicas, incluindo galeria e abertura do quadro; não são p95. O perfil e o
IndexedDB foram preservados. A comparação com o artefato publicado ainda está pendente.
