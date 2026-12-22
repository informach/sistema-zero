# Aula 5 · Fatores, primos, representações e relações

Achar o primeiro encontro de dois ciclos como o mínimo múltiplo comum, calculá-lo pela decomposição em primos, justificar que todo encontro é múltiplo dele e reconhecer quando o encontro é o produto dos períodos ou o período maior. · Faça você: O sino A toca a cada 18 s e o apito B a cada 30 s. Toque em +18 s para marcar A. Previsão antes de começar: 18 s e 30 s: o primeiro encontro vem antes de 2 minutos? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora 15 s e 20 s, sem o registro do meio. Marque os toques de A. · Plano do jogo: Toques de A · Toques de B · O primeiro encontro · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/05-estruturas-numericas.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-5-ideia · Os LEDs que piscam juntos

Duração estimada: 106 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No projeto da feira de ciências, o Dedé ligou dois LEDs: o verde pisca a cada dez segundos, e o azul, a cada catorze.” | conjunto | Bancada de projeto; Dedé com a placa e os dois LEDs acesos, verde e azul, e um cronômetro no notebook. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado` | bancada | situar |
| 2 | “Listando os múltiplos, ele achou o primeiro encontro aos setenta segundos, e o seguinte aos cento e quarenta.” | detalhe | Duas listas no notebook: 10, 20, …, 70, …, 140 e 14, 28, …, 70, …, 140; o 70 e o 140 acendem nas duas. | só a voz da Helena | LEDs | registrar a conjectura |
| 3 | “Decomponha em primos: dez é dois vezes cinco, e catorze é dois vezes sete.” | detalhe | Embaixo: 10 = 2 · 5 e 14 = 2 · 7; “t é múltiplo de 10 e de 14”, com o 2, o 5 e o 7 contornados dentro de t. | só a voz da Helena | listas | notação com significado |
| 4 | “Logo t é múltiplo de dois vezes cinco vezes sete, setenta, o mínimo múltiplo comum, o MMC.” | detalhe | Ao lado: MMC(10, 14) = 2 · 5 · 7 = 70 e “todo encontro é múltiplo do MMC”, com contorno verde. | só a voz da Helena | decomposição | provar |
| 5 | “Por que o primeiro encontro não é dez vezes catorze?” | detalhe | O produto 10 · 14 = 140 aparece ao lado do 70, com um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | pôr o produto à prova |
| 6 | “O produto conta o dois duas vezes.” | detalhe | Embaixo: MDC(10, 14) = 2 e 70 · 2 = 10 · 14 = 140. | só a voz da Helena | decomposição | relacionar MDC, MMC e produto |
| 7 | “No quadro, outra afirmação: o primeiro encontro é sempre maior que os dois períodos.” | detalhe | O quadro de fronteira aparece com as três áreas fixas; na área Afirmação: “O primeiro encontro é sempre maior que os dois períodos.” | Helena `apontar-d` (atencao); Dedé `repouso` | decomposição | apresentar a afirmação |
| 8 | “Dez e catorze dão setenta: confirma.” | detalhe | Na área Casos: “10 e 14 → 70” com um visto; “6 e 12 → 12” com um X sobre a afirmação. | só a voz da Helena | afirmação | testar o caso que confirma e o que derruba |
| 9 | “Que condição salva a afirmação?” | detalhe | A área Condição vazia, tracejada. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | pedir a condição |
| 10 | “Nenhum período pode ser múltiplo do outro.” | detalhe | Na área Condição: “nenhum período é múltiplo do outro”. | Helena `apresentar` (satisfeita); Dedé `repouso` | casos | nomear a condição |
| 11 | “Diga em voz alta o primeiro encontro de LEDs de oito e de doze segundos, pela decomposição.” | medio | Volta ao quadro de fronteira completo, parado, com a decomposição ao lado. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso` | tudo | passar a vez |

**Último quadro:** o quadro de fronteira com a afirmação “maior que os dois períodos”, os casos 10 e 14 e 6 e 12 e a condição, parados, enquanto quem assiste decompõe oito e doze.

**Acervo usado:** `helena`, `dede-visionario`, cenário `bancada-de-projeto`, objetos `leds-do-projeto`, `lista-de-multiplos`, `decomposicao-em-primos`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-5-ideia-1 · Listar ou decompor

Duração estimada: 95 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-da-debinha-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha organiza a agenda: a aula de violão é a cada oito dias, e o plantão do estágio, a cada catorze.” | conjunto | Quarto da Debinha; ela com a agenda no notebook e o violão no suporte; Dedé sentado na cama com o caderno. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | escrivaninha | situar |
| 2 | “O Dedé lista: oito, dezesseis, vinte e quatro, até cinquenta e seis; catorze, vinte e oito, quarenta e dois, cinquenta e seis.” | comparacao | Na metade esquerda, as listas do Dedé crescendo: 8, 16, 24, 32, 40, 48, 56 e 14, 28, 42, 56; o 56 acende nas duas. | só a voz da Helena | agenda | mostrar o método 1 |
| 3 | “A Debinha decompõe: oito é dois ao cubo, e catorze é dois vezes sete.” | comparacao | Na metade direita, na mesma altura: 8 = 2³, 14 = 2 · 7 e MMC = 2³ · 7 = 56, com o maior expoente de cada primo contornado. | só a voz da Helena | lista do Dedé | mostrar o método 2 |
| 4 | “Qual dos dois métodos você usaria para períodos de oitenta e quatro e de cem dias?” | comparacao | As duas metades paradas; embaixo, “84 e 100?”. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | testar o alcance |
| 5 | “A lista mostra cada encontro e não erra, mas cresce até o MMC.” | comparacao | Embaixo da esquerda, o rótulo “Mostra cada encontro”; embaixo da direita, “Chega direto, se fatorar”. | Helena `apresentar` (atencao); Dedé `repouso`; Debinha `repouso` | os dois métodos | comparar os métodos |
| 6 | “E o maior período só é o encontro quando é múltiplo do menor: catorze não é múltiplo de oito, então o encontro vem depois do catorze.” | comparacao | Na direita, “14 é múltiplo de 8? não → o encontro vem depois”. | só a voz da Helena | métodos | nomear a condição do caso de fronteira |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “O sino A toca a cada dezoito segundos e o apito B, a cada trinta.” | conjunto | Visual do jogo: as duas trilhas vazias, A e B, com os botões +18 s e +30 s. | Helena `apontar-d` (atencao) | trilhas | apresentar o caso |
| 9 | “Antes de marcar, aposte: com dezoito e trinta segundos, o primeiro encontro vem antes de dois minutos?” | conjunto | Nenhum toque é marcado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** as duas trilhas do jogo vazias, com os botões +18 s e +30 s, e o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-da-debinha-visionario`, objetos `agenda-da-semana`, `lista-de-multiplos`, `decomposicao-em-primos`, `cartao-do-plano`, `trilhas-dos-sinais`. O que falta desenhar está no [README](README.md).

## Clipe video-5-conferir · Prova ou contraexemplo: produto, MDC e MMC com três números

Duração estimada: 96 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No treino para a OBMEP, o Dedé lembrou que, para dois números, o produto é o MDC vezes o MMC.” | conjunto | Sala do Ensino Médio; Dedé de uniforme com a folha do simulado; Debinha ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | carteiras | situar |
| 2 | “Se vale para dois números, tenho certeza que vale para três.” | conjunto | Dedé fala, batendo a caneta na folha do simulado; nada mais se mexe. | Dedé `falando`; Helena `escuta` (curiosa); Debinha `sentado` | carteiras | a aposta do Dedé |
| 3 | “Ele escreveu em linhas.” | detalhe | Prova em linhas numeradas, uma de cada vez: 1. “a · b = MDC · MMC.” 2. “2, 3, 5: produto 30, MDC 1, MMC 30.” 3. “Logo, para três números, produto = MDC · MMC.” | só a voz da Helena | folha | mostrar o argumento em linhas |
| 4 | “Procure três números que derrubam a linha três.” | detalhe | Nada se mexe; as três linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | procurar o contraexemplo |
| 5 | “Dois, quatro e seis: o produto é quarenta e oito, o MDC é dois e o MMC é doze.” | detalhe | Ao lado da linha 3: 2 · 4 · 6 = 48, MDC = 2, MMC = 12 e 2 · 12 = 24 ≠ 48, com um X. | Helena `apresentar` (atencao); Dedé `pensar`; Debinha `repouso` | linhas 1 e 2 | mostrar o contraexemplo |
| 6 | “Com dois números, cada primo entra com o menor expoente no MDC e com o maior no MMC, e os dois somam os expoentes do produto.” | detalhe | Embaixo, os expoentes do 2 em 2, 4 e 6: 1, 2 e 1; “mín + máx = 1 + 2”, mas o produto soma 1 + 2 + 1; o do meio fica contornado. | só a voz da Helena | linhas | explicar sem julgar e nomear a condição |
| 7 | “O Dedé reescreveu a linha três: para três números primos entre si, dois a dois, o produto é o MDC vezes o MMC.” | conjunto | Dedé risca a linha 3 e escreve “Se forem primos entre si, dois a dois, produto = MDC · MMC.”; Debinha confere. | Helena `apresentar` (satisfeita); Dedé `apontar-d`; Debinha `repouso` | folha | reescrever com a condição |
| 8 | “Explique em voz alta, pelos expoentes de cada primo, por que com dois números a igualdade vale sempre.” | medio | A prova reescrita parada, com os expoentes embaixo. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Dedé:** “Se vale para dois números, tenho certeza que vale para três.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a prova do Dedé com a linha três reescrita e a conta 2 · 12 ≠ 48, parada, enquanto quem assiste explica a igualdade para dois números.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `simulado-da-olimpiada`, `prova-em-linhas`, `decomposicao-em-primos`. O que falta desenhar está no [README](README.md).
