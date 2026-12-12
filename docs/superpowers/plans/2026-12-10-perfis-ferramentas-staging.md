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

## Atualização integrada e revisão do texto dos quadros

A composição `3b5a202ba0` preserva as correções concorrentes da Família e a correção da
releitura do tíquete nativo do Estúdio (`274eba84b2`/`4e5d7d2bf5`). Esta deriva o escopo do
`storageViewer` autorizado, incluindo proveniência institucional. A reprodução independente
confirmou a mesma causa; a variante redundante do PR #344 foi fechada sem integração.
No código integrado passaram oito testes SQL com 50 asserções e 58 testes focados com
624 asserções: 28 apresentações, apoios, política da equipe, essenciais e origens das concessões.

Na conferência autenticada Faísca, Pensa, Molda e Pinta guardaram criações privadas novas
e as reabriram. Pensa e Pinta conservaram exportações nativas integrais idênticas; Molda
conservou peças, posição e cor. O projeto novo do Estúdio foi exportado para segurança;
a validação de sua confirmação na conta aguarda a publicação da correção acima.
Nenhum trabalho anterior foi alterado. A autorização do segundo aparelho exige confirmação
renovada do responsável no fluxo normal da Família; não se alteram controles ou flags.

A revisão visual encontrou texto escapando do cartão do Pensa: a quebra por 22 caracteres
ignorava as métricas da fonte, com linhas chegando a 254–261 unidades num cartão de 230.
O texto agora quebra na área interna de 194, com a mesma Nunito 800/23, entrelinha 25,
cores e dimensões. Frases, palavras sem espaços e textos longos ficam contidos em quatro
linhas; a legenda da imagem ocupa uma linha. O conteúdo completo continua no documento,
nome acessível e editor. Sem token novo, mudança de schema ou formato salvo.

Passaram 21 casos de layout nas sete faixas, desktop/tablet sem rolagem horizontal,
revisão visual de Faísca, cinco testes de edição/gravação (35 asserções), typecheck e
diff-check. Os três avisos de especificidade CSS são anteriores, em seletores não alterados.
Os nove percursos existentes do Chromium passaram (1,1 min): sete faixas e os fluxos de
imagem privada, grupos, versões, exportação/importação, reabertura e 100 registros.
A conclusão da publicação permanece condicionada ao CI canônico e à conferência funcional
da versão publicada, incluindo o mesmo projeto do Estúdio e a preservação dos arquivos QA.
