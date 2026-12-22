# Aula 22 · O que uma transformação não consegue mudar

Achar o que uma jogada nunca muda (a sobra de um monte dividido em pares, a soma de dois montes), mostrar que isso vale para qualquer jogada e usar esse invariante para provar que um alvo é impossível, em vez de concluir pelas tentativas. · Faça você: Comece com 11 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 6. Previsão antes de começar: Começando em 11, com +2 e −2, dá para chegar a 6? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Agora dois montes: a = 4 e b = 11. Passe 1 de b para a, 3 vezes. Alvo: (6, 10). · Plano do jogo: Jogar · Olhar o histórico · Concluir · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (a revisão com critério, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/22-invariantes.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-22-ideia · Moedas de duas em duas

Duração estimada: 79 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `quarto-do-dede-arquiteto` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo que o Dedé está fazendo no Estúdio, o personagem começa com nove moedas, e cada fase dá duas moedas ou tira duas.” | conjunto | Quarto do Dedé; no notebook, o jogo com o contador “9 moedas” e uma loja com um item de 20 moedas; Debinha jogando, Dedé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `sentado`; Dedé `sentado` | notebook | situar |
| 2 | “É só jogar bastante, uma hora eu chego lá.” | medio | Debinha fala, com o controle na mão; no quadro de investigação, área Problema: “de 9, com +2 e −2, chegar a 20?”; área Hipótese: “jogar bastante”; nada mais se mexe. | Debinha `falando`; Dedé `sentado` | notebook | registrar a aposta |
| 3 | “Ela jogou: nove, onze, treze, onze, nove, sete, nove.” | detalhe | Na área Teste, o histórico cresce número a número: 9, 11, 13, 11, 9, 7, 9. | só a voz da Helena | hipótese | testar |
| 4 | “O que todos os números do histórico têm em comum?” | detalhe | Nada se mexe; o histórico parado. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | procurar o padrão |
| 5 | “Todos são ímpares.” | detalhe | O histórico se pinta de amarelo; embaixo, n = 2q + 1; sob o 2q, “q pares de moedas”; sob o + 1, “a sobra”; ao lado, 9 moedas agrupadas em 4 pares e 1 sobrando. | só a voz da Helena | histórico | notação com significado |
| 6 | “Pôr ou tirar dois mexe só em pares: a sobra nunca muda.” | detalhe | Um par entra no desenho e se junta aos outros pares; a moeda da sobra fica no lugar; embaixo, 2q + 1 + 2 = 2(q + 1) + 1; o 20 aparece em 10 pares, sem sobra. | só a voz da Helena | notação | nomear a ideia |
| 7 | “O limite: o invariante depende da jogada.” | medio | Helena de frente; ao lado, uma jogada “+3” e a sobra mudando de lugar, com um ponto de interrogação. | Helena `apresentar` (atencao) | notação | o limite da ideia |
| 8 | “Explique em voz alta, para a Debinha, por que jogar mais não resolve.” | conjunto | Volta ao histórico pintado e à notação, parados. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Voz da Debinha:** “É só jogar bastante, uma hora eu chego lá.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** o histórico das moedas pintado de ímpar e a notação n = 2q + 1, parados, enquanto quem assiste explica por que jogar mais não resolve.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `quarto-do-dede-arquiteto`, objetos `notebook`, `moeda-do-jogo`, `historico`, `quadro-de-investigacao`, `notacao`. O que falta desenhar está no [README](README.md).

## Clipe video-22-ideia-1 · Tentar ou achar o que não muda

Duração estimada: 108 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `sala-do-gremio` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto-escola`, Debinha Arquiteto `debinha-arquiteto-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No grêmio, os ingressos do festival estão em duas caixas: sete na do oitavo e doze na do nono.” | conjunto | Sala do grêmio; duas caixas com as etiquetas a (8º), com 7 ingressos, e b (9º), com 12; Dedé e Debinha de uniforme na mesa. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | caixas | situar |
| 2 | “A Debinha foi tentando: passou um, depois outro, e anotou sete e doze, oito e onze, nove e dez, dez e nove.” | comparacao | Na metade esquerda, o histórico da Debinha: (7, 12), (8, 11), (9, 10), (10, 9), e uma seta voltando. | Debinha `sentado` | caixas | mostrar a estratégia 1 |
| 3 | “O Dedé escreveu em linhas.” | comparacao | Na metade direita, a solução em linhas do Dedé: “1. Passar 1: a + 1 e b − 1.” “2. (a + 1) + (b − 1) = a + b.” “3. Começo: 7 + 12 = 19. Alvo: 10 + 10 = 20.” “4. Não dá.” | só a voz da Helena | histórico da Debinha | mostrar a estratégia 2 |
| 4 | “A linha dois vale só para as passadas que a Debinha fez?” | comparacao | Nada se mexe; a linha 2 pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | conferir uma linha |
| 5 | “O critério: a conta da linha dois usa letras, então vale para qualquer a e qualquer b.” | comparacao | Na linha 2, o a e o b ganham etiquetas “qualquer”; um ingresso sai de b e entra em a, e o total 19 fica parado em cima das caixas; a linha 2 ganha um visto verde. | só a voz da Helena | solução | o critério da linha |
| 6 | “As tentativas da Debinha mostram o caminho e fazem desconfiar, mas não provam que nenhuma sequência chega.” | comparacao | Embaixo do histórico, “mostra tentativas”; embaixo das linhas, “prova para todas”, com contorno verde. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “No jogo, o monte começa com onze peças, e a bandeira está no seis.” | conjunto | Visual do jogo: o monte de 11 peças soltas e a bandeira com o 6; os botões +2 e −2. | Helena `apontar-d` (atencao) | monte | apresentar o caso |
| 9 | “Antes de jogar, faça a sua aposta: começando em onze, pondo ou tirando duas, dá para chegar a seis?” | conjunto | Nenhuma jogada acontece. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** o monte de onze peças do jogo e a bandeira do seis, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `sala-do-gremio`, objetos `caixa-de-ingressos`, `ingresso`, `historico`, `solucao-em-linhas`, `cartao-do-plano`, `monte-do-jogo`, `bandeira-do-alvo`. O que falta desenhar está no [README](README.md).

## Clipe video-22-conferir · Revisão com critério: só jogadas permitidas

Duração estimada: 88 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `quarto-da-debinha-arquiteto` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha inventou um jogo de tabuleiro: o peão começa na casa zero e, em cada vez, anda duas casas para a frente ou duas para trás.” | conjunto | Quarto da Debinha; na escrivaninha, um tabuleiro de casas numeradas de 0 a 12 e um peão na casa 0; Dedé sentado na cama. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `sentado`; Dedé `sentado` | tabuleiro | situar |
| 2 | “Linha um: começa no zero e anda duas para a frente ou para trás.” | detalhe | O caderno da Debinha; a solução em linhas: “1. Começa no 0; anda +2 ou −2.” “2. Do 0 ao 7: faltam 7.” “3. 3 × (+2) = 6; no fim, +1.” “4. Chega ao 7.” | só a voz da Helena | tabuleiro | mostrar a solução |
| 3 | “Em que linha está a falha?” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `repouso`; Dedé `pensar` | tudo | localizar a falha |
| 4 | “Na linha três.” | detalhe | A linha 3 ganha um contorno laranja no “+1”; no tabuleiro, as casas pares se acendem uma a uma: 0, 2, 4, 6, 8; o 7 fica apagado. | só a voz da Helena | caderno | explicar o engano |
| 5 | “A Debinha corrigiu: a sobra da divisão por dois começa zero e nunca muda, e o sete tem sobra um.” | detalhe | Ao lado da linha 3 riscada: 0 = 2 × 0 + 0 e 7 = 2 × 3 + 1; a conclusão “Não chega ao 7” com contorno verde. | Debinha `apresentar`; Dedé `repouso` | caderno | corrigir |
| 6 | “Justifique em voz alta, como se fosse a Debinha: por que nenhuma sequência de jogadas leva o peão à casa sete?” | medio | A cena parada no tabuleiro com as casas pares acesas. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Último quadro:** o tabuleiro com as casas pares acesas e a solução da Debinha corrigida, parados enquanto quem assiste justifica em voz alta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `quarto-da-debinha-arquiteto`, objetos `tabuleiro`, `peao`, `caderno`, `solucao-em-linhas`. O que falta desenhar está no [README](README.md).
