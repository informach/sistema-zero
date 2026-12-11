# Construtor (9–10 anos): implantação da proposta visual

Proposta no canvas: https://claude.ai/artifact/8r9fLTBxx67ETNptdWgLSp (23 telas, 11/12/2026).
Branch `qa/construtor-visual-20261211`, empilhada na do Explorador (`qa/explorador-visual-20261211`):
o Explorador entra na staging primeiro.

## Como a faixa é escolhida

- Plataforma: `bandVisual(band)` (`community-kids/src/lib/band-visual.ts`) responde
  `faisca | explorador | construtor`. Onde a regra é só das faixas pequenas (caminho em curva da
  Faísca, Início e Criar em blocos de cor), use `jeitoPequeno(visual)`.
- Ferramentas: `creatorBandLayout` (core) continua só Faísca e Explorador, porque troca o trilho e
  as barras do Pinta e do Molda. O Construtor usa `creatorBandIsConstrutor(band)` e, no Estúdio,
  `StudioFeatures.construtor`.
- Tamanhos: as peças `fx-*` com os modificadores `--co` (um passo menores que `--ex`), e as
  classes do quadro `fx-kan`, `fx-kan-col`, `fx-tarefa` e `fx-ia` em `app/faisca.css`.

## Feito

| Lote | O quê |
| --- | --- |
| C0 | Menu com ladrilhos também nos grupos, grupos abertos, Como fazer e Recados no rodapé; barra de baixo no tablet em pé com a gaveta no mesmo limite e na altura medida |
| C1 | Início: "Olá", plano da aula em Feito/Fazendo/A fazer, Meus projetos, coluna do dia; primeira vez com três projetos e "Você já fez jogos com blocos?"; liga com quem desce |
| C2 | Aprender: trilha compacta com os passos da faixa no banner e coluna com liga, outras trilhas, desafios e relembrar; Trilha e Curso do Explorador um passo menores |
| C3 | Aula: topo com o nome e o "Preciso de ajuda", plano em três colunas, previsão antes de rodar, lista de conferência depois de cada verificação, fim com casos testados, sequência e "O que você aprendeu a fazer?" |
| C4 | Criar: ferramentas com o nível na faixa e Meu acervo numa lista só (filtros, quando mudou, Abrir) |
| C5 | Comunidade: abas Nossa turma, Mural e Clube; reações no cartão do Mural; começos "Gostei de…", "Uma ideia:", "Como você fez…?" na resposta |
| C6 | Mostrar no Mural: três conferências seguram o Publicar e o "De onde veio" (dos recursos do projeto) vai ao fim da descrição, dentro dos 280 caracteres |
| C7 | Meu espaço em números grandes; Liga com a fila das divisões e "Descem para a Liga X" (no Bronze ninguém desce); Como fazer com busca aberta e "Não achou?" |
| C8 | Estúdio: "Valores do jogo" (a aba Investigar abre sozinha e mostra o valor do começo), lista de conferência embaixo do palco, "Guardar como versão" no Estúdio livre, "Antes de usar, confira" nas respostas do Zappy |
| C9 | Pinta: a casa do mapa em letra e número ("Linha D, coluna 5") |
| C10 | Molda: "Onde está" em coluna, linha e altura com − e +, medidas exatas recolhidas |
| C9b–C10b | Pinta: letras e números na borda do mapa (`MapCasaRulers`). Molda: letras e números nas bordas do chão (`SceneGroundLabels`, sobreposição em HTML), coluna em número e linha em letra no "Onde está" e giro em ¼ e ⅛ |
| C11 | Pensa: quadro inicial com o projeto em A fazer/Fazendo/Feito, mapa das fases, ficha do herói e "De onde veio" |

## O que fica neste aparelho (sem backend novo)

- A previsão da parte: `sz:previsao:<perfil>:<aula>:<parte>`.
- O "o que aprendi" da aula: `sz:aprendi:<perfil>:<aula>`.
- A lista de conferência do projeto: `sz:estudio:conferencia:<projeto>`; o número da versão:
  `sz:estudio:versoes:<projeto>`.

## Pendente

- Sem backend ainda: publicado e imagem exportada no índice do acervo; versões nomeadas dentro do
  projeto de blocos (hoje é uma cópia em Meus projetos); previsão e "o que aprendi" na conta; marca
  "veio do Zappy" no bloco; origem estruturada no post e primeiro comentário no cartão do Mural;
  os valores reais ("aconteceu") na verificação do projeto.
- Estúdio: o botão Começo no cabeçalho do palco não entrou, porque o "Rodar de novo" da barra já
  recomeça o jogo (decisão de 09/11/2026 de não duplicar o recomeçar no palco).
- Conferência logada com um perfil Construtor na staging e medida de desempenho do Início, da aula e
  do Estúdio, depois do merge.

- Pinta: os mapas regionais (`RegionMapWorkspace`, `FocalRegionMapStage`) ainda sem as letras e números na borda.
