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
| C6 | Mostrar no Mural: três conferências seguram o Publicar e o "De onde veio" (dos recursos do projeto) vai como dado do post (ver "Origem estruturada" abaixo) |
| C7 | Meu espaço em números grandes; Liga com a fila das divisões e "Descem para a Liga X" (no Bronze ninguém desce); Como fazer com busca aberta e "Não achou?" |
| C8 | Estúdio: "Valores do jogo" (a aba Investigar abre sozinha e mostra o valor do começo), lista de conferência embaixo do palco, "Guardar como versão" no Estúdio livre, "Antes de usar, confira" nas respostas do Zappy |
| C9 | Pinta: a casa do mapa em letra e número ("Linha D, coluna 5") |
| C10 | Molda: "Onde está" em coluna, linha e altura com − e +, medidas exatas recolhidas |
| C9b–C10b | Pinta: letras e números na borda do mapa (`MapCasaRulers`). Molda: letras e números nas bordas do chão (`SceneGroundLabels`, sobreposição em HTML), coluna em número e linha em letra no "Onde está" e giro em ¼ e ⅛ |
| C11 | Pensa: quadro inicial com o projeto em A fazer/Fazendo/Feito, mapa das fases, ficha do herói e "De onde veio" |

## O que fica neste aparelho (sem backend novo)

- A previsão da parte: `sz:previsao:<perfil>:<aula>:<parte>`.
- O "o que aprendi" da aula: `sz:aprendi:<perfil>:<aula>`.
- A lista de conferência do projeto: `sz:estudio:conferencia:<projeto>`.

## Feito depois (11/12/2026, noite)

- Marca "veio do Zappy" no bloco (9a97a8ca03): o bloco tirado da paleta depois de tocar na
  sugestão do Zappy guarda `{"szZappy": true}` no `data`, com o selo roxo e o contorno tracejado;
  "Tirar a marca do Zappy" no menu do bloco. Só no Construtor.
- Selos do Meu acervo: "Publicado" (hub `showcase-sources`, 59f09fbdc6; "Ver" abre o post) e
  "Imagem" (members `creation_exports`, ef42e29940 e ba72b9d5c6; o Pinta avisa ao baixar, 73fe3004d7).
  ⚠️ A migration de `creation_exports` NÃO foi gerada (a staging tem outra 0320): gerar com
  `db:generate` depois do merge da staging. Sem ela o selo "Imagem" não aparece (a leitura falha e o
  selo some) e o registro do Pinta falha em silêncio.
- Versões dentro do projeto de blocos (8546b7d2fe): `blockVersions` no documento; "Guardar como
  versão" e a janela "Versões" (Explorador e Construtor) guardam e voltam sem cópia em Meus projetos.

## Origem estruturada no post (11/12/2026, noite)

- O "De onde veio" deixou de ir colado no fim da descrição: o `ShareDialog` manda `origem`
  (`[{tipo, quantidade}]`, tipos de `@sistemazero/core/mural/origem`) pelo `StudioShareAdapter.publish`;
  o member-shell (`use-studio-share`, `studio-block`, `live-workspace`) põe o campo `origem` no
  formulário; `studioPublish`/`studioPublishStandalone` validam (`origemDoForm`, torto = ignorado) e
  repassam ao hub no prepare, na criação e na atualização; o hub guarda em `threads.origem`
  (migration `0043_whole_frog_thor`).
- O detalhe do post no Mural mostra "De onde veio: …" embaixo da descrição. Post antigo (sem o campo)
  continua com a frase dentro da descrição; ao atualizar um deles, o diálogo tira a frase
  (`semOrigem`) e a origem vai como dado.

## Primeiro comentário no cartão do Mural (11/12/2026, noite)

- No Construtor, a lista do Mural pede `primeiroComentario=1` (`listaQuery` em `mural-sort.ts`) e o
  hub devolve o primeiro comentário visível de cada post na mesma leitura (sem uma ida por cartão).
  O `ShowcaseCard` mostra "Comentário de Ana: …" ("Seu comentário:" quando é do próprio).
- Moderação: só comentário visível (pendente, oculto e o da troca de mural ficam de fora).
  Privacidade: o nome é o mesmo dos comentários do Mural (projeção do hub e redação do BFF).

## Valores reais na lista de conferência (11/12/2026, noite)

- O executor (`studio-runtime`, `judgeCheck`) devolve `observado` por objetivo "O jogo faz algo":
  a leitura FINAL do alvo em texto curto (`observedExecutionValue`, core `project-execution.ts`,
  até 80 caracteres), nunca o valor esperado. O veredito continua só no `passed`.
- O members repassa (`studio-runtime-checker.ts`) e põe na RESPOSTA da verificação; o progresso
  guardado continua só com o veredito. O `section-project-check` leva ao `ProjectCheckOutcome` e a
  coluna "Aconteceu" do `ConstrutorListaDeCasos` mostra o valor; sem ele (estrutura, regra em
  JavaScript, retorno de função, executor antigo), "Sim" ou "Ainda não".
- **Python (11/12/2026)**: a missão Python roda no `studio-runtime` e já relata a leitura final de
  cada alvo; quem julga é o members, com `judgePythonProjectExecution` (core
  `python-project-execution.ts`). O juiz passou a devolver o mesmo `observado`
  (`observedExecutionValue`, até 80 caracteres, nunca o esperado; sem ele no retorno de função e
  quando o valor não foi encontrado). O `PythonProjectCheckerService` repassa e o
  `SectionProgressionService` põe na resposta da aula, como no JavaScript. O "Testar agora" da
  autoria tira o campo (o `SectionPythonProjectTestResponseSchema` do Admin é estrito). Para o
  Python o valor aparece com o deploy do members; o runtime não mudou de comportamento (o
  `python-playtest.generated.mjs` e o perfil foram regenerados porque o bundle embute o core).
  Testes: core `tests/python-project-execution.test.ts`; members
  `tests/unit/python-project-checker.test.ts`, `tests/integration/python-section-project.test.ts`
  e `tests/integration/python-project-check-authoring.test.ts`.
- ⚠️ Muda o perfil de validação do runtime (`runtime/validation-profile.json`, regenerado com Bun
  1.3.11; o `python-playtest.generated.mjs` também, porque embute o core). O valor só aparece depois
  do deploy do Worker (imagem qualificada pelo `deploy-qualified-runtime.yml`, da `main`). Antes
  disso nada quebra: o members aceita a resposta com ou sem o campo.

## Pendente

- Deploy do `studio-runtime` com o `observado` (depois de a frente chegar à `main`).
- Estúdio: o botão Começo no cabeçalho do palco não entrou, porque o "Rodar de novo" da barra já
  recomeça o jogo (decisão de 09/11/2026 de não duplicar o recomeçar no palco).
- Conferência logada com um perfil Construtor na staging e medida de desempenho do Início, da aula e
  do Estúdio, depois do merge.

- Pinta: os mapas regionais (`RegionMapWorkspace`, `FocalRegionMapStage`) ainda sem as letras e números na borda.
