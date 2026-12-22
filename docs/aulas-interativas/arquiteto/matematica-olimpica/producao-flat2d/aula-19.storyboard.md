# Aula 19 · Ordem, repetição e restrições

Representar cada distribuição de objetos iguais em caixas, com caixa vazia valendo, por uma fila de objetos e separadores, contar as filas escolhendo as posições dos separadores sem contar a mesma fila duas vezes, e revisar uma contagem que corta filas que o problema permite. · Faça você: Ponha os 2 separadores na fila: toque num separador e depois numa posição. Previsão antes de começar: 2 objetos iguais em 3 caixas. Quantas distribuições? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores. · Plano do jogo: Pôr os separadores · Listar todas · Contar sem listar · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (a revisão com critério, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/19-combinacoes.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-19-ideia · Bolas iguais, turmas com nome

Duração estimada: 106 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto, Zappy · Cenário: `sala-do-gremio` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto-escola`, Debinha Arquiteto `debinha-arquiteto-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O grêmio tem bolas de vôlei iguais para emprestar às turmas no intervalo, e alguma turma pode ficar sem nenhuma.” | conjunto | Sala do grêmio; um saco de bolas de vôlei iguais na mesa e caixas com o nome das turmas; Dedé e Debinha de uniforme. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | mesa | situar |
| 2 | “A hipótese do Dedé: cada bola escolhe uma turma, então com duas bolas e duas turmas são dois vezes dois, quatro jeitos.” | detalhe | No quadro de investigação, área Problema: 2 bolas iguais, 2 turmas (8º A e 8º B); área Hipótese: “cada bola escolhe: 2 × 2 = 4?”. | Dedé `pensar` | mesa | registrar a hipótese |
| 3 | “Liste os jeitos antes de confiar na conta: quantos são de verdade?” | detalhe | Nada se mexe; a área Teste, vazia, pulsa. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | testar listando |
| 4 | “A Debinha listou: duas para o oitavo A; uma para cada; duas para o oitavo B.” | detalhe | Na área Teste, três linhas: (2, 0), (1, 1), (0, 2); a conta 2 × 2 = 4 ganha um traço; o (1, 1) aparece duas vezes na conta do Dedé, com as bolas trocadas, e as duas cópias se juntam numa só. | Debinha `apontar-e` | hipótese | mostrar o contraexemplo |
| 5 | “Então a Debinha trocou a representação: bolas em fila e um separador entre as turmas.” | detalhe | Três filas, uma embaixo da outra: ● ● | ; ● | ● ; | ● ●; ao lado de cada uma, a distribuição (2, 0), (1, 1), (0, 2). | só a voz da Helena | lista | mudar a representação |
| 6 | “Cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só.” | detalhe | Setas de ida e volta ligam cada fila à sua distribuição. | só a voz da Helena | filas | nomear a ideia |
| 7 | “Com k objetos e c caixas, a fila tem c menos um separadores e k mais c menos um posições.” | detalhe | Embaixo das filas: c − 1 separadores; k + c − 1 posições; sob o k, “objetos iguais”; sob o c − 1, “separadores entre as caixas”. | só a voz da Helena | filas | notação com significado |
| 8 | “E se cada bola fosse de uma cor diferente?” | medio | O Zappy aparece no canto da mesa, longe das filas, e fala; Helena e a dupla olham para ele. | Zappy `falando`; Helena `escuta` (curiosa); Dedé `repouso`; Debinha `repouso` | filas | propor o caso de fronteira |
| 9 | “Boa pergunta, Zappy!” | medio | Helena de frente; ao lado, duas bolas de cores diferentes e um ponto de interrogação. | Helena `apresentar` (atencao); Zappy `pensando` | filas | o limite da ideia |
| 10 | “Com três bolas e as mesmas duas turmas, diga em voz alta uma fila e a distribuição que ela representa.” | conjunto | Volta às filas, paradas. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se cada bola fosse de uma cor diferente?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** as três filas de duas bolas e um separador, cada uma ligada à sua distribuição, paradas enquanto quem assiste monta uma fila nova em voz alta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, `zappy`, cenário `sala-do-gremio`, objetos `bola-de-volei`, `caixa-com-nome`, `separador`, `fila-de-objetos`, `quadro-de-investigacao`, `notacao`. O que falta desenhar está no [README](README.md).

## Clipe video-19-ideia-1 · Listar ou escolher posições

Duração estimada: 102 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `quarto-da-debinha-arquiteto` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha vai levar cinco camisetas iguais da formatura em três malas, e uma mala pode ir sem camiseta.” | conjunto | Quarto da Debinha; 5 camisetas iguais dobradas na cama e 3 malas abertas com etiquetas; Dedé na porta. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | cama | situar |
| 2 | “Vou listar todas as filas, uma por uma, sem pular nenhuma.” | comparacao | Dedé fala, sentado na cama com o caderno; na metade esquerda, a lista dele começa: ● ● ● ● ● | | ; ● ● ● ● | ● | ; … e continua descendo depois da fala. | Dedé `falando` | malas | mostrar a estratégia 1 (o plano do Dedé) |
| 3 | “A Debinha escreveu em linhas.” | comparacao | Na metade direita, na mesma altura, a solução em linhas da Debinha: “1. 5 camisetas + 2 separadores: 7 posições.” “2. 1º separador: 7 lugares; 2º: 6.” “3. Trocar os dois dá a mesma fila: ÷ 2.” “4. 7 × 6 ÷ 2 = 21.” | só a voz da Helena | lista do Dedé | mostrar a estratégia 2 |
| 4 | “A linha três precisa estar ali?” | comparacao | Nada se mexe; a linha 3 pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | conferir uma linha |
| 5 | “O critério: uma fila não pode ser contada duas vezes.” | comparacao | Duas filas idênticas aparecem, uma com os separadores marcados 1 e 2, outra com 2 e 1; as marcas somem e as duas se sobrepõem; a linha 3 ganha um visto verde. | só a voz da Helena | solução | o critério da linha |
| 6 | “A lista do Dedé mostra cada distribuição e ajuda a conferir casos pequenos, mas cresce rápido.” | comparacao | Embaixo da lista, “vê cada caso”; embaixo das linhas, “conta sem listar”; as condições “objetos iguais” e “caixa vazia vale” aparecem como etiquetas. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar todas”, “Contar sem listar”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “No jogo, são dois objetos iguais e três caixas: a fila tem quatro posições.” | conjunto | Visual do jogo: a fila de 4 posições vazias e os 2 separadores na bandeja. | Helena `apontar-d` (atencao) | fila | apresentar o caso |
| 9 | “Antes de pôr, faça a sua aposta: dois objetos iguais em três caixas dão menos de nove distribuições, nove ou mais?” | conjunto | Nenhum separador sai da bandeja. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz do Dedé:** “Vou listar todas as filas, uma por uma, sem pular nenhuma.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a fila do jogo com quatro posições vazias e os dois separadores na bandeja, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `quarto-da-debinha-arquiteto`, objetos `camiseta-da-formatura`, `mala`, `separador`, `fila-de-objetos`, `solucao-em-linhas`, `cartao-do-plano`, `fila-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-19-conferir · Revisão com critério: o que o problema proíbe

Duração estimada: 74 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No laboratório, o Dedé vai distribuir seis medalhas iguais de participação entre as três equipes de robótica, e o regulamento diz que uma equipe pode ficar sem medalha.” | conjunto | Laboratório; 6 medalhas iguais na bancada e 3 mesas com a placa de cada equipe; Dedé com o tablet, Debinha ao lado; na parede, o regulamento. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | bancada | situar |
| 2 | “Linha um: seis medalhas iguais e três equipes.” | detalhe | O tablet do Dedé; a solução em linhas: “1. 6 medalhas iguais, 3 equipes.” “2. 6 medalhas + 2 separadores: 8 posições.” “3. Separador na ponta ou colado: equipe vazia, corta.” “4. Sobram 10.” | só a voz da Helena | bancada | mostrar a solução |
| 3 | “Em que linha está a falha?” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | localizar a falha |
| 4 | “Na linha três.” | detalhe | A linha 3 ganha um contorno laranja; no regulamento da parede, a frase “uma equipe pode ficar sem medalha” se acende; uma fila com um separador em cada ponta, | ● ● ● ● ● ● |, aparece com um visto. | só a voz da Helena | tablet | explicar o engano |
| 5 | “O Dedé refez: escolher duas posições em oito, oito vezes sete, dividido por dois, vinte e oito distribuições.” | detalhe | Ao lado da linha 3 riscada, a conta 8 × 7 ÷ 2 = 28, com contorno verde. | Dedé `apresentar`; Debinha `repouso` | tablet | corrigir |
| 6 | “Responda em voz alta: se o regulamento mandasse cada equipe ganhar pelo menos uma medalha, a linha três do Dedé passaria a estar certa?” | medio | A cena parada na solução corrigida, com o regulamento ao fundo. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Último quadro:** a solução do Dedé com a linha três riscada e a conta nova, parada enquanto quem assiste responde à pergunta da Helena.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `laboratorio-maker`, objetos `medalha`, `mesa-da-equipe`, `regulamento`, `tablet`, `solucao-em-linhas`. O que falta desenhar está no [README](README.md).
