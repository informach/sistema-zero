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

## Conferência autenticada e correção do tíquete pendente do Estúdio

O PR #343 integrou a correção dos mapas em `d1093518ea`. A composição seguinte,
`4cece7cad0`, preserva as correções concorrentes e corrige a fixture de estudo normal
do Auth sem o consumidor editorial. Seus 31 grupos do CI `48692552295` passaram;
o rollout dessa composição estava em andamento ao encontrar a falha abaixo.

A conferência autenticada usou um aparelho de teste autorizado pelo fluxo normal da
Família, com perfil Faísca e trabalhos privados novos. Pensa conservou duas ideias,
desenho e exportação nativa idêntica após reabrir; Molda conservou duas peças, posição,
cor e desfazer/refazer; Pinta conservou o desenho, histórico e exportação nativa idêntica.
Os três confirmaram gravação na conta. O projeto novo do Estúdio foi exportado como
cópia de segurança: seu envio terminava, mas a confirmação retornava 409
`STUDIO_SEALED_TICKET_INVALID`. Nenhum trabalho anterior foi alterado ou excluído.

A reprodução com PostgreSQL real falhou na consulta do tíquete pendente antes do commit.
`learningSubjectCoordinates` inclui `subjectKind` para qualificar fatos de aula; esse
campo adicional vazava para a comparação integral do escopo do tíquete. O repositório
de criações agora projeta apenas `userId` e `accountId` nessa fronteira. O store continua
selecionado pela identidade completa, mantendo os namespaces distintos. Não se altera
o helper de fatos, o formato do tíquete, a comparação de escopo, prazos ou permissões.

As provas cobrem consulta pendente, nonce incorreto e adulto/criança com o mesmo UUID,
além das paletas pendentes independentes. A bateria inicial passou com 24 testes,
128 asserções e nenhuma falha. A prova específica do gravador selado passou em seu banco
descartável próprio (26 asserções); a comparação com predecessor não foi executada
localmente, pois depende da raiz anterior fornecida pelo CI. Sem migration, reparo
de dados, repetição manual de POST ou mudança visual. A conclusão continua dependendo
do CI canônico e de salvar/reabrir o mesmo projeto em staging com a correção publicada.
