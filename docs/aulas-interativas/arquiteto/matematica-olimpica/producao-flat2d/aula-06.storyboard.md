# Aula 6 · Fatores, primos, representações e relações

Achar o primeiro encontro de dois ciclos como o mínimo múltiplo comum, pelas listas de múltiplos e pela decomposição em primos, e explicar por que o produto dos dois tempos é um encontro, mas nem sempre o primeiro. · Faça você: O sino A toca a cada 18 s e o apito B a cada 24 s. Toque em +18 s para marcar A. Previsão antes de começar: 18 s e 24 s: voltam a tocar juntos antes de 1 minuto? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Agora o sino toca a cada 14 s e o apito, a cada 35 s. Marque os toques de A. · Plano do jogo: Toques de A · Toques de B · O primeiro encontro · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (a revisão com critério, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/06-estruturas-numericas.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-6-ideia · O produto é um encontro, mas é o primeiro?

Duração estimada: 85 s (pela fala, com as pausas) · Elenco: Helena, Debinha Arquiteto, Dedé Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Debinha Arquiteto `debinha-arquiteto`, Dedé Arquiteto `dede-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na bancada do laboratório, a Debinha montou duas luzes para a feira de ciências: a vermelha pisca a cada oito segundos, e a azul, a cada doze.” | conjunto | Bancada do laboratório; uma placa com uma luz vermelha e uma azul ligadas a um cronômetro; Debinha ajusta os fios, Dedé observa. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | placa | situar |
| 2 | “Quando elas vão piscar juntas de novo?” | detalhe | O quadro de investigação aparece ao lado com as três áreas fixas: Problema, Hipótese e Teste; na área Problema, “8 s e 12 s: quando juntas de novo?”. | só a voz da Helena | placa | apresentar o problema |
| 3 | “A hipótese do Dedé: oito vezes doze, noventa e seis segundos.” | detalhe | Na área Hipótese, “8 × 12 = 96 s?”. | Dedé `apontar-d` | problema | registrar a hipótese |
| 4 | “Aos noventa e seis segundos, as duas luzes piscam juntas?” | conjunto | Nada se mexe; a área Hipótese pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | pôr a hipótese à prova |
| 5 | “Piscam.” | detalhe | Embaixo da hipótese, 96 = 8 × 12 = 12 × 8; sob o 8, “luz vermelha”; sob o 12, “luz azul”; o rótulo “múltiplo comum” aparece sob o 96. | só a voz da Helena | hipótese | notação com significado |
| 6 | “Mas a Debinha listou as piscadas.” | detalhe | Na área Teste, uma linha do tempo com as piscadas vermelhas em 8, 16 e 24 e as azuis em 12 e 24; o 24 acende nas duas. | só a voz da Helena | notação | testar |
| 7 | “O primeiro encontro é o menor múltiplo comum, o MMC.” | detalhe | MMC(8, 12) = 24 aparece embaixo da linha do tempo; as letras ganham os nomes “mínimo”, “múltiplo” e “comum”; o 96 fica no fim da linha, apagado. | só a voz da Helena | linha do tempo | nomear a ideia |
| 8 | “O produto só é o primeiro encontro quando os dois tempos não têm nenhum fator em comum, como cinco e sete.” | medio | Helena de frente; ao lado dela, o cartão “5 e 7: nenhum fator comum”. | Helena `apresentar` (atencao) | quadro | o limite da ideia |
| 9 | “Teste em voz alta: com luzes de quatro e de seis segundos, o produto é o primeiro encontro?” | conjunto | Volta ao quadro de investigação completo, parado. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Último quadro:** as duas listas de piscadas com o vinte e quatro aceso e a notação do MMC, paradas, enquanto quem assiste testa as luzes de quatro e de seis segundos.

**Acervo usado:** `helena`, `debinha-arquiteto`, `dede-arquiteto`, cenário `laboratorio-maker`, objetos `placa-de-luzes`, `luz-vermelha`, `luz-azul`, `quadro-de-investigacao`, `linha-do-tempo`, `numeral-grande`. O que falta desenhar está no [README](README.md).

## Clipe video-6-ideia-1 · Listar ou decompor

Duração estimada: 104 s (pela fala, com as pausas) · Elenco: Helena, Debinha Arquiteto, Dedé Arquiteto · Cenário: `sala-do-gremio` · Figurino: Helena `helena-aula`, Debinha Arquiteto `debinha-arquiteto-escola`, Dedé Arquiteto `dede-arquiteto-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No grêmio, duas campanhas começaram no mesmo dia: a coleta de pilhas repete a cada vinte dias, e o brechó, a cada trinta.” | conjunto | Sala do grêmio; no quadro branco, um calendário com o ícone de pilha e o de cabide marcados no dia 0. Debinha e Dedé de uniforme à mesa. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `sentado`; Dedé `sentado` | calendário | situar |
| 2 | “A Debinha listou os múltiplos.” | comparacao | Na metade esquerda, as duas listas da Debinha, uma embaixo da outra; o 60 acende nas duas. | só a voz da Helena | calendário | mostrar a estratégia 1 |
| 3 | “O Dedé decompôs em primos: vinte é dois vezes dois vezes cinco, e trinta é dois vezes três vezes cinco.” | comparacao | Na metade direita, na mesma altura, a árvore de fatores do Dedé: 20 = 2 × 2 × 5 e 30 = 2 × 3 × 5, com cada primo numa bolinha. | só a voz da Helena | listas da Debinha | mostrar a estratégia 2 |
| 4 | “Que primos o MMC precisa ter, e quantas vezes cada um?” | comparacao | As duas metades paradas; ao lado dos fatores, um produto vazio com quatro lugares. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `repouso` | tudo | prever |
| 5 | “Ele escreveu em linhas.” | detalhe | A solução do Dedé em linhas numeradas: “1. 20 = 2 × 2 × 5.” “2. 30 = 2 × 3 × 5.” “3. MMC = 2 × 2 × 3 × 5 = 60.” A linha 3 ganha contorno, e ao lado aparece 60 = 20 × 3 = 30 × 2. | só a voz da Helena | fatores | solução em linhas |
| 6 | “As listas mostram os dias no calendário; a decomposição explica por que o cinco, que os dois têm, entra uma vez só.” | comparacao | Embaixo das listas, “Mostra os dias”; embaixo dos fatores, “Explica e vale para grandes”; atrás das listas, uma lista-fantasma muito comprida desce além do quadro. | Dedé `repouso`; Debinha `surpresa` | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez, com dois sinais.” | medio (fusao) | Fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “O sino A toca a cada dezoito segundos, e o apito B, a cada vinte e quatro.” | conjunto | Visual do jogo: as duas trilhas de 0 a 96 s, com as marcas de 6 em 6, sem nenhum toque marcado. | Helena `apontar-d` (atencao) | trilhas | apresentar o caso |
| 9 | “Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto?” | conjunto | Nenhum toque aparece nas trilhas. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** as duas trilhas do jogo, de zero a noventa e seis segundos, sem nenhum toque marcado, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `debinha-arquiteto`, `dede-arquiteto`, cenário `sala-do-gremio`, objetos `calendario-de-campanhas`, `lista-de-multiplos`, `arvore-de-fatores`, `solucao-em-linhas`, `cartao-do-plano`, `trilhas-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-6-conferir · Revisão com critério: o maior é múltiplo do menor?

Duração estimada: 87 s (pela fala, com as pausas) · Elenco: Helena, Debinha Arquiteto, Dedé Arquiteto · Cenário: `horta-comunitaria` · Figurino: Helena `helena-aula`, Debinha Arquiteto `debinha-arquiteto`, Dedé Arquiteto `dede-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No trabalho voluntário da horta, a couve é regada a cada quatro dias, e o tomate, a cada dez.” | conjunto | Horta comunitária; canteiros de couve e de tomate com plaquinhas “4 dias” e “10 dias”; Debinha com o regador, Dedé com a planilha. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | canteiros | situar |
| 2 | “A Debinha escreveu em linhas quando eles voltam a coincidir.” | detalhe | A solução da Debinha na planilha, em linhas numeradas: “1. Couve: de 4 em 4. Tomate: de 10 em 10.” “2. 10 é múltiplo de 4: no dia 10, os dois.” “3. Resposta: dia 10.” | só a voz da Helena | canteiros | mostrar a solução |
| 3 | “Em que linha está a falha?” | detalhe | Nada se mexe; as três linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `repouso`; Dedé `pensar` | tudo | localizar a falha |
| 4 | “Na linha dois.” | detalhe | A linha 2 ganha contorno e fica riscada; embaixo, a lista da couve, 4, 8, 12, com um vão onde estaria o 10. | só a voz da Helena | linhas 1 e 3 | explicar o engano |
| 5 | “O critério que pega a falha é conferir o número na lista do menor.” | detalhe | Ao lado, 4 = 2 × 2 e 10 = 2 × 5; os primos se juntam em 2 × 2 × 5 = 20, e o 20 acende nas duas listas: 4, 8, 12, 16, 20 e 10, 20. | só a voz da Helena | linhas | o critério |
| 6 | “A Debinha corrigiu as linhas dois e três: o primeiro dia em que os dois são regados juntos é o dia vinte.” | detalhe | As linhas 2 e 3 são reescritas: “2. MMC(4, 10) = 2 × 2 × 5 = 20.” “3. Resposta: dia 20.” | Debinha `apresentar` (satisfeita); Dedé `repouso` | listas | corrigir |
| 7 | “Agora refaça em voz alta, pelos primos, para um canteiro de seis em seis dias e outro de nove em nove.” | medio | A solução corrigida parada ao lado das duas listas. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Último quadro:** a solução da Debinha corrigida, com as duas listas e a decomposição, parada, enquanto quem assiste refaz em voz alta.

**Acervo usado:** `helena`, `debinha-arquiteto`, `dede-arquiteto`, cenário `horta-comunitaria`, objetos `canteiro`, `regador`, `solucao-em-linhas`, `lista-de-multiplos`, `numeral-grande`. O que falta desenhar está no [README](README.md).
