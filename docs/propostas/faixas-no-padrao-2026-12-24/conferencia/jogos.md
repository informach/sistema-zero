# Jogos das bibliotecas: conferência

Foram olhadas 274 telas: 26 da Faísca e 248 das outras seis faixas (Matemática, Computação e Educação financeira; computador, tablet e celular).

Nas linhas do app, J é `member-shell/src/components/activity-library/games`, P é `community-kids/public`, K é `community-kids/src/components/kids`. Tudo dentro de `packages`.
M é Matemática, C é Computação e F é Educação financeira. "Proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t6-jogos.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Abertura antes do jogo | M, C, F | M e F; C proposta | proposta | proposta | proposta | proposta | proposta | K/faisca/faisca-jogos.tsx:598-796, J/vila/board.js:725-727 |
| Ver como, Ver exemplo | F | F; M só na abertura; o resto proposta | F; o resto proposta | F; o resto proposta | F; "Passo a passo" em alguns de C; o resto proposta | F; "Passo a passo" em alguns de C; o resto proposta | F e M; C proposta | J/plano-stage.tsx:205, J/vila/board.js:2558, J/construtor-financeira/board.js:1002-1018, P/mat-construtor/realizador-basico/jogos.js:2388-2490 |
| Dica e Recomeçar | sim | sim | sim | sim | sim | sim | sim | J/faisca-game-stage.tsx:615-636, P/mat-construtor/tela.html:56, P/computacao-*/jogos.js |
| Desfazer | não | só no "Meu plano" de C | F; numa tarefa de C; o resto proposta | F; em C depois de recomeçar; o resto proposta | igual ao Inventor | igual ao Inventor | F; o resto proposta | P/computacao-explorador/jogos.js:1145-1147, P/computacao-construtor/jogos.js:1156, J/construtor-financeira/board.js:1018 |
| Descoberta, Caderno ou Diário | não | Descoberta, em F | Caderno, em F, do Intermediário em diante | Diário, nas três | Diário, nas três | Diário, nas três | Diário, em M e F | J/vila/board.js:2558, J/construtor-financeira/board.js:240, 1018, 1724, P/mat-construtor/inventor/mapa.js:3607, P/computacao-inventor/basico/jogos.js:405 |
| Meu registro | não | não | não | não | não | não | C; M e F proposta | P/computacao-realizador/jogos.js:55, 293 |
| Fazer previsão, na rodada 2 | não | não | não | não | F | F | F | J/construtor-financeira/arquiteto.js:1482, 1605-1612, 1955-1985 |
| Pergunta do fim da rodada (o porquê) | não | não | F | F | F | F | F | J/construtor-financeira/board.js:1006-1012 |
| "Mais um caso" depois de acertar | não | não | M | não | não | não | não | P/mat-construtor/mapa.js:1712-1720 |
| "Ver meu painel" depois de acertar | não | não | não | não | não | não | M | P/mat-construtor/realizador-basico/jogos.js:2768-2783 |
| Calculadora | não | não | não | não | não | não | M | P/mat-construtor/realizador-basico/jogos.js:2253-2300 |
| Estrela que leva à rodada | não | não | M e F; C proposta | M e F; C proposta | M e F; C proposta | M e F; C proposta | M e F; C proposta | J/construtor-financeira/board.js:998 |
| Pergunta antes de sair | M e F; C proposta | M; C e F proposta | não | não | não | não | não | J/faisca-game-chrome.tsx:370 |
| Ouvir | sim | sim | sim | sim | sim | sim | sim | P/mat-construtor/tela.html:53-54, P/computacao-realizador/jogos.js:138 |
| Narrar as rodadas automaticamente | não | C | C | C | C | C | não | P/computacao-explorador/jogos.js:745-748, P/computacao-construtor/jogos.js:789-792, P/computacao-inventor/basico/jogos.js:913 |
| Para o adulto | sim | sim | sim | sim | sim | sim | Meu registro no lugar | K/faisca/faisca-jogos.tsx:486-565 |

"Conferi" e "Vou verificar" são do simulado, não dos jogos. Nenhum jogo mostra isso.

O menu da esquerda aparece em todas as telas de jogo. No app ele some na Faísca e no Explorador (K/faisca/faisca-jogos.tsx:972-980).
A barra e o pé têm a mesma ordem nas três matérias. O botão da direita é verde e diz "Conferir" ou, quando o jogo roda algo, "Testar".

## 2. Corrigido

**Do Explorador ao Realizador**

- **RodadaGanha, Inventor ao Realizador:** saiu "Mais um caso", que só existe no Construtor. No Realizador entrou "Ver meu painel", que o app tem.
- **RodadaGanha, seis faixas:** a Dica fica desligada e o Desfazer some, como no app.
- **JogoCaderno, Construtor:** o Caderno aparecia no Básico, e ali ele não existe. Agora a tela é de um jogo do Intermediário, e o botão só aparece desse nível em diante.
- **JogoFin, Arquiteto ao Realizador:** a rodada 2 não tinha a conta extra nem a previsão. Entraram, e o botão é "Fazer previsão". Os saldos conferem com os da pergunta do fim.
- **JogoExplicar, Construtor ao Realizador:** "Desfazer" virou "Rever montagem", como no app. Do Arquiteto em diante a previsão feita aparece ali.
- **JogoExemplo, seis faixas:** faltavam "Passo anterior", "Pausar" e "Próximo passo".
- **JogoDecisao, Construtor:** mostrava uma escolha só. Agora são as três do app.
- **Computação no Realizador:** "Etapa" virou "Rodada", como nas outras matérias.
- **Todos os jogos, seis faixas:** o número da rodada e as estrelas agora combinam com o caso que está na tela.
- **AbreMat, AbreFin, AbreComp, AbreC, AbreContinuar e AbreDeNovo:** a mão apontava para o vazio ou cobria os pesos. Agora fica embaixo do primeiro botão que se toca.
- **JogoCriar, Construtor e Arquiteto:** o caminho do mapa cruzava o nome do portão, e o cartaz cortava letras.
- **Todos os valores em reais:** alguns apareciam como "RR$". Eram 33 arquivos.

**Faísca**

- **AbreMat, AbrePlano e AbreComp:** entrou a mão no primeiro toque, como a demonstração do app já faz.
- **JogoFim:** apareciam dois Zappys. Ficou um.
- **JogoAdulto:** faltavam "O que observar" e quantas rodadas já foram feitas. Os textos agora são os da ficha do app.

`mudancas/t6-jogos.md` e as notas das pranchas foram acertados junto.

## 3. Ficou, com motivo

- **"Parar" branco em JogoSair:** é igual em todas as janelas de sair da plataforma. O vermelho é do botão que para o jogo dentro do Estúdio.
- **"Jogar de novo" amarelo em AbreDeNovo, Explorador:** é o único botão da tela, e o amarelo é o que segue.
- **"Pagar" no Mercadinho do piquenique, Faísca:** é o nome do botão no app (J/money-games.tsx:283-290).
- **"Ver como" só em Educação financeira na Faísca:** nas outras duas matérias o app mostra o jogo só na abertura.
- **Ouvir do Arquiteto em diante:** o app tem nos jogos dessas faixas.
- **Celular da Faísca sem o nome do jogo:** é assim no app, para caberem as estrelas e o Para o adulto.
- **Botões que existem num jogo só** ("Baixar guia", "Laboratório", "Baixar diário"): não têm tela própria. As notas dizem onde ficam.

A conferência automática não achou contraste fraco, botão pequeno, letra pequena nem função fora da faixa.

## 4. Peça comum e dúvida

**Peça comum, para o coordenador**

- `PADRAO.md`, linhas 949 e 3053: uma diz que há uma ação só no pé, Conferir ou Testar; a outra diz que "Testar" fica no palco e "Conferir" no pé. As telas seguem a primeira. Proposta: acertar a linha 3053.
- Gaveta da direita com 540 px (JogoAdulto, JogoCaderno, JogoCalculadora): fora das três larguras da régua. Proposta: pôr a gaveta na régua.
- Cantos de 20 e 26 px nos botões da Faísca: vêm de `lib.mjs` da Faísca.
- "Pausar" não tem figura no conjunto de ícones. Desenhei uma nesta área. Proposta: levar para o conjunto.
- Fundos dos jogos (`K.FUNDO`): em algumas larguras o quadro ou a prateleira fica cortado na lateral. É só enfeite.
- Faísca, `p5-bibliotecas.mjs`, MapaFim: "Voltar para a trilha" usa a figura de tocar. No desafio e nas outras faixas é a seta. É da área dos mapas.

**Dúvida para a Helena**

1. No app, um jogo de Educação financeira do Realizador se chama "Contas do cineclube", mas conta o mês de Juliana e a reforma do banheiro (`core/src/activity-games/realizador-cenas.json:424-474`). O nome parece ter vindo do Visionário. Recomendo trocar para "Contas do mês". Nas telas ficou o nome de hoje.
