# Revisão das experiências das aulas (Faça você)

Levantamento de 22/12/2026 do que a revisão da Faísca mudou nas experiências das aulas (commit `b4c8691367`,
"Faísca com voz própria do Zappy, abertura do curso e Faça você revisado", com as notas em
`faisca/*/producao-flat2d/REVIEW.md`, seção "Terceira revisão", e em `packages/member-shell/CLAUDE.md`,
"O Faça você das aulas da Faísca"). Serve de régua para revisar as experiências das outras faixas, cada uma na
medida da idade (Guia de Perfis).

## O que a Faísca mudou

1. **Pedidos mais curtos, uma ação por vez.** O pedido diz só o que fazer agora e não traz o número que entrega a
   conta: "Quatro pedras no lago. Chegaram duas no carrinho. Leve as duas para o lago." virou "O carrinho trouxe
   duas pedras. Leve as duas para o lago."; "A semente foi plantada no dia um. O broto saiu no dia quatro. Marque
   os dias que passaram até o broto." virou "Quantos dias passaram até o broto sair? Toque em cada um."
   (`packages/core/src/activity-games/explorador/a1-aulas.ts`, `a3-aulas.ts`).
2. **"Ouvir a história" saiu da tela.** Era a fala inteira do vídeo em texto, atrás de um segundo toque, ao lado
   do Ouvir do Zappy. O Rever abre o resumo e já fala, num toque (`falarAoAbrir` do `zappy-ouvir-button.tsx`;
   lista `DA_FAISCA` em `faisca-game-lesson.tsx`). O campo `historia` continua no manifesto, com teto de 800
   caracteres.
3. **Tela pensada para o tablet deitado.** Com 900 px ou mais, dica e recomeçar ficam numa coluna ao lado do
   palco; com três controles (Conferir), ficam embaixo e o palco encolhe. Pergunta, jogo e botões cabem sem rolar
   (`faisca-games.css`).
4. **Avanço parcial visível.** Quando só a primeira parte está certa, o palco fica com borda verde e o Zappy fala:
   é avanço, não engano (`avancou` em `faisca-game-stage.tsx`, para `aula_computacao` e `aula_financas`).
5. **Desenhos refeitos onde confundiam.** Caixa, álbum, guarda-chuva, casa e piquenique redesenhados, ventilador
   com suporte (`computacao-figuras.tsx`, `faisca-aula-computacao.css`); o triângulo da aula 5 de Matemática fica
   no meio enquanto a criança conta os lados (`a2-gira.tsx`); o "Ver como" diz o que a cena mostra (bolinha) e a
   cena mostra o resultado no fim (`aula-financas.tsx`).
6. **Sem título repetido.** "Faça você" já está no chip; o título igual fica só para o leitor de tela
   (`learning-activity.tsx`).
7. **Ver as aulas fora da plataforma.** `packages/community-kids/e2e-scenes/fixtures/serve.ts` serve as 27 aulas
   da Faísca em `/faca-voce?aula=N` (Matemática) e `?manifesto=computacao/N`, `?manifesto=educacao-financeira/N`,
   com `&momento=2`, para conferir no navegador.

## Como levar às outras faixas

- **Pedidos:** os pedidos e enunciados de Explorador a Realizador seguem a mesma regra, com a linguagem da idade:
  uma ação por vez, sem o número ou o dado que entrega a resposta, sem repetir a fala do vídeo.
- **História na tela:** na Faísca ela sai porque a criança não lê. Do Explorador em diante, decidir pela faixa:
  se o texto é a fala inteira do vídeo repetida, ele não ajuda; o que fica é um resumo curto ou o Rever.
- **Tablet:** a pergunta, o jogo e os controles cabem juntos num tablet deitado, sem rolar, em todas as faixas.
- **Avanço parcial:** onde a experiência tem duas partes, a primeira certa aparece como avanço.
- **Desenhos e "Ver exemplo":** o desenho mostra o que o pedido diz; o exemplo ensina o gesto sem passar pela
  resposta (regra já aplicada nas revisões de 22/12 das faixas).
- **Conferir no navegador:** uma forma de abrir cada experiência fora da plataforma, como o `serve.ts` da Faísca.

## O que ficou decidido na tela comum (22/12/2026)

- **História:** saiu da tela de todas as faixas (era a fala inteira do vídeo). Só o Realizador de Computação
  mantém a "orientação", porque o mesmo jogo serve às formações de pais e educadores, que não têm o vídeo. O Rever
  fala ao abrir na Faísca e no Explorador (que ainda não lê com fluência).
- **Tablet deitado:** a coluna de Dica e Recomeçar ao lado do palco (900 px ou mais) vale para todo Faça você com
  até dois controles, em todas as faixas; o caso com Conferir continua só na Faísca (nenhuma outra tem).
- **Avanço parcial:** `avancouNaAula` em `faisca-game-stage.tsx` cobre as aulas em duas partes e a Computação do
  Construtor ao Realizador (recusa a partir do primeiro passo do plano, ou a marca `avancou`).
- **Prévia:** `bun e2e-scenes/fixtures/serve.ts` em `packages/community-kids` e
  `/faca-voce?manifesto=<faixa>/<curso>/<n>&momento=2` (ver `packages/community-kids/CLAUDE.md`).

## Educação financeira do Explorador ao Realizador (22/12/2026)

- **Textos:** os 162 casos do Faça você (`roteiros/faca-voce.json` de cada faixa) foram revistos. Pedido com uma
  ação; dicas, ajuste, variação e tente dizem o que observar; o Rever é um resumo curto mais o gesto; respostas
  sem a que denuncia a certa. O que mudou em cada faixa está no `REVIEW.md` dela.
- **Ver como:** usa peças e valores de treino em todos os quadros (antes o extrato incluía o primeiro lançamento
  do caso) e diz, a cada passo, o que a cena mostra.
- **Previsão:** a pergunta fica junto das opções; o exemplo resolvido do Realizador só abre depois da previsão.
- **Tablet deitado:** dados e quadro numa coluna, o passo da vez na outra. No 1024 × 768, o maior quadro do
  Realizador caiu de 934 px para cerca de 630 px.
- **Cena 27 do Visionário e do Realizador:** os custos passaram a sair da conta (valor negativo, seta de saída) e o
  desconto falso a entrar; antes o custo aparecia como entrada.
- **Jogos das bibliotecas:** o "Ver cálculo" com tabela longa cabe sem rolar no 1024 × 768.
