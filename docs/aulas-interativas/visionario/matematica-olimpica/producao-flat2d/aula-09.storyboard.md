# Aula 9 · Sequências definidas pelo próximo passo

Gerar os termos de uma recorrência de dois termos, como aₙ₊₂ = aₙ₊₁ + aₙ, justificar a regra pelo último passo, explicar por que dois valores iniciais decidem a sequência inteira e prever, escrevendo os termos em função de a₁ e a₂, quanto um termo muda quando um valor inicial muda. · Faça você: a₁ = 2 e a₂ = 5. Leve à máquina os dois termos que geram o próximo. Previsão antes de começar: Cada termo é a soma dos dois anteriores. Começando com 2 e 5, o quinto termo passa de 20? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora a₁ = 3 e a₂ = 5, sem as entradas da máquina. Digite a₃, a₄ e a₅. · Plano do jogo: Gerar o a₃ · Gerar o a₄ · Gerar o a₅ · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/09-recorrencias.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-9-ideia · Os jeitos de subir a escada

Duração estimada: 97 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário · Cenário: `escada-da-escola-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na escada da escola, o Dedé sobe um ou dois degraus por passada.” | conjunto | A escada da escola com os degraus numerados de 1 a 6; Dedé de uniforme no pé da escada. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso` | escada | situar |
| 2 | “Contando à mão: um jeito para o primeiro degrau, dois para o segundo, três para o terceiro e cinco para o quarto.” | detalhe | Ao lado da escada, os caminhos em setas curtas e longas; embaixo, a tabela com n = 1, 2, 3, 4 e os jeitos 1, 2, 3, 5. | só a voz da Helena | escada | testar casos |
| 3 | “Quantos jeitos há para o quinto degrau, sem desenhar todos?” | detalhe | A coluna n = 5 com um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | prever |
| 4 | “O Dedé olhou para a última passada.” | detalhe | O degrau n aceso, com uma seta curta vinda de n − 1 e uma longa vinda de n − 2. | só a voz da Helena | tabela | justificar a regra |
| 5 | “Então a índice n é a índice n menos um mais a índice n menos dois: cada termo novo usa os dois termos logo antes dele.” | detalhe | aₙ = aₙ₋₁ + aₙ₋₂; embaixo do aₙ, “jeitos de chegar ao degrau n”; embaixo dos outros dois, “o de antes” e “o de dois antes”. | só a voz da Helena | escada | notação com significado |
| 6 | “O quinto degrau tem cinco mais três, oito jeitos.” | detalhe | Na tabela, a coluna 5 recebe 8; o rótulo “n ≥ 3; começo: a₁ = 1 e a₂ = 2”. | só a voz da Helena | notação | o domínio |
| 7 | “Com só o a um, a regra não anda: para o terceiro termo faltaria o vizinho de trás.” | medio | Helena de frente; ao lado, a₁ e a₂ contornados e uma corrente de setas saindo deles até a₆. | Helena `apresentar` (atencao); Dedé `repouso` | tabela | generalizar |
| 8 | “Diga em voz alta por que a regra da escada precisa de dois valores para começar, e quais são eles.” | conjunto | Volta à tabela e à regra, paradas. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso` | tudo | passar a vez |

**Último quadro:** a tabela dos jeitos com a regra aₙ = aₙ₋₁ + aₙ₋₂ e os dois valores iniciais marcados, parada, enquanto quem assiste explica a regra em voz alta.

**Acervo usado:** `helena`, `dede-visionario`, cenário `escada-da-escola-visionario`, objetos `escada-numerada`, `caminhos-da-escada`, `tabela-de-estados`, `notacao-recorrencia`. O que falta desenhar está no [README](README.md).

## Clipe video-9-ideia-1 · O peso de cada começo

Duração estimada: 119 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo do Dedé, uma fábrica de robôs segue uma regra: a próxima rodada tem os robôs da última mais o dobro dos da penúltima.” | conjunto | Bancada de projeto; Dedé e Debinha diante do notebook com o jogo; na tela, a fábrica e a regra aₙ₊₂ = aₙ₊₁ + 2aₙ. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | notebook | situar |
| 2 | “Se a primeira rodada tiver um robô a mais, quanto muda a quinta?” | detalhe | A tabela de a₁ a a₅ vazia, com o a₁ contornado e “+1?”. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | prever |
| 3 | “A Debinha gerou os termos duas vezes: com a um e a dois iguais a um, o a cinco dá onze; com a um igual a dois, dá dezessete.” | comparacao | Na metade esquerda: duas linhas da tabela, 1, 1, 3, 5, 11 e 2, 1, 5, 7, 17; o “+6” embaixo do a₅. | só a voz da Helena | regra | mostrar o método 1 |
| 4 | “O Dedé gerou com letras.” | comparacao | Na metade direita, na mesma altura: a₃ = a₂ + 2a₁; a₄ = 3a₂ + 2a₁; a₅ = 5a₂ + 6a₁; o 6 de 6a₁ contornado. | só a voz da Helena | tabela da Debinha | mostrar o método 2 |
| 5 | “A tabela da Debinha mostra os valores, mas é refeita a cada começo.” | comparacao | Embaixo da tabela, “Valores, um começo por vez”; embaixo das letras, “O peso de cada começo”. | só a voz da Helena | as duas | comparar métodos |
| 6 | “No quadro de fronteira, uma afirmação que parece natural: somar um aos dois começos soma um a todos os termos.” | detalhe | O quadro de fronteira com as três áreas fixas; na área Afirmação: “+1 nos dois começos ⇒ +1 em todos os termos”. | só a voz da Helena | métodos | pôr a afirmação à prova |
| 7 | “No a um e no a dois, confirma.” | detalhe | Na área Casos: “a₁ e a₂: +1” com um visto verde; “a₃ = a₂ + 2a₁: +3” com um x vermelho. | só a voz da Helena | afirmação | testar os casos |
| 8 | “Ela vale quando os pesos da regra somam um, como na média dos dois anteriores.” | detalhe | Na área Condição: “pesos que somam 1, como aₙ₊₂ = (aₙ₊₁ + aₙ)/2”. | só a voz da Helena | casos | a condição que salva |
| 9 | “Agora é a sua vez, com a regra dos dois anteriores.” | medio (fusao) | Fusão para o palco do jogo da aula 9; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Gerar o a₃”, “Gerar o a₄”, “Gerar o a₅”. | Helena `apresentar` (curiosa) | palco | ponte |
| 10 | “Agora cada termo é a soma dos dois anteriores, com a um igual a dois e a dois igual a cinco.” | conjunto | Visual do jogo: a tabela de estados com a₁ = 2 e a₂ = 5 e o a₃, o a₄ e o a₅ vazios, com a máquina de duas entradas. | Helena `apontar-d` (atencao) | tabela | apresentar o caso |
| 11 | “Antes de gerar, aposte: o a cinco vai passar de vinte?” | conjunto | Nenhum termo gerado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a tabela de estados do jogo com a₁ = 2 e a₂ = 5 e a máquina vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `bancada-de-projeto`, objetos `notebook`, `tabela-da-debinha`, `letras-do-dede`, `quadro-de-fronteira`, `cartao-do-plano`, `tabela-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-9-conferir · Prova ou contraexemplo: um par a cada três

Duração estimada: 101 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No clube de olimpíada, a Debinha estuda a paridade das sequências em que cada termo é a soma dos dois anteriores.” | conjunto | Sala do Ensino Médio; Debinha ao quadro branco com 1, 1, 2, 3, 5, 8 e as letras I, I, P, I, I, P embaixo; Dedé na carteira. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `sentado` | quadro | situar |
| 2 | “Ela escreveu a prova em linhas.” | detalhe | Prova em linhas numeradas, uma de cada vez: 1. aₙ₊₂ = aₙ₊₁ + aₙ. 2. I + I = P; I + P = I. 3. A paridade: I, I, P, I, I, P, … 4. Logo, em toda sequência da regra, um termo a cada três é par. | só a voz da Helena | quadro | mostrar o argumento |
| 3 | “Que começo derruba a linha quatro?” | detalhe | As quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `repouso`; Dedé `pensar` | tudo | procurar o contraexemplo |
| 4 | “Dois e quatro, por exemplo: dois, quatro, seis, dez, dezesseis.” | detalhe | Ao lado das linhas: 2, 4, 6, 10, 16 com P, P, P, P, P embaixo, em vermelho; a linha 4 ganha um X. | só a voz da Helena | linhas | mostrar o contraexemplo |
| 5 | “As linhas um e dois estão certas.” | detalhe | Uma seta volta da linha 4 para a linha 3, que ganha contorno; ao lado, “começa com I e I”; embaixo, “P + P = P”. | só a voz da Helena | linhas 1 e 2 | nomear a condição |
| 6 | “A Debinha reescreveu a linha três: se a um e a dois não são os dois pares, a paridade repete um bloco de três com um par só.” | conjunto | Debinha risca a linha 3 e escreve “3. Se a₁ e a₂ não são os dois pares, o bloco de três tem um par só; se são, todos são pares.”; na linha 4, acrescenta “se a₁ e a₂ não são os dois pares”; Dedé confere. | Helena `apresentar` (satisfeita); Debinha `apontar-d`; Dedé `repouso` | quadro | corrigir |
| 7 | “Complete em voz alta: com a um par e a dois ímpar, em que posições ficam os termos pares?” | medio | A cena parada na prova corrigida. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Último quadro:** a prova da Debinha com a linha três reescrita e as duas sequências de paridade ao lado, enquanto quem assiste completa em voz alta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `quadro-branco`, `prova-em-linhas`, `paridade-dos-termos`. O que falta desenhar está no [README](README.md).
