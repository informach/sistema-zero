# Aula 8 · Estrutura algébrica para economizar contas

Achar o resto da divisão de um polinômio por x − a sem fazer a divisão, escrevendo P(x) = (x − a) · Q(x) + r e trocando x por a, explicar por que o resto é um número quando o divisor tem grau 1 e dizer quando valores iguais em alguns pontos não garantem o mesmo polinômio. · Faça você: Qual é o resto de x³ + 3x + 9 por x − 2? Toque no x que zera o divisor. Previsão antes de começar: O resto de x³ + 3x + 9 por x − 2 vai passar de 20? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora x³ + 7x + 2 por x − 2, sem as parcelas. Ache o x e o resto. · Plano do jogo: Zerar o divisor · Somar as parcelas · Ler o resto · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/08-polinomios.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-8-ideia · A divisão que vira substituição

Duração estimada: 100 s (pela fala, com as pausas) · Elenco: Helena, Debinha Visionário · Cenário: `quarto-da-debinha-visionario` · Figurino: Helena `helena-aula`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha treina para a OBMEP e encontra uma divisão comprida: x ao cubo menos dois x mais quatro, dividido por x menos três.” | conjunto | Quarto da Debinha; ela à escrivaninha com o caderno do treino: (x³ − 2x + 4) ÷ (x − 3). Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `sentado` | escrivaninha | situar |
| 2 | “Ela fez a divisão pelo dispositivo de Briot-Ruffini e achou resto vinte e cinco.” | detalhe | O dispositivo de Briot-Ruffini com 1, 0, −2, 4 e o 3 do divisor, terminando no resto 25; ao lado, P(3) = 27 − 6 + 4 = 25. | só a voz da Helena | caderno | testar casos |
| 3 | “Coincidência, ou vale sempre?” | detalhe | Os dois 25 lado a lado, com um ponto de interrogação entre eles. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `pensar` | tudo | conjecturar |
| 4 | “Toda divisão se escreve assim: P de x é igual a x menos a, vezes Q de x, mais r.” | detalhe | P(x) = (x − a) · Q(x) + r; embaixo de cada parte, o nome escrito: “dividendo”, “divisor”, “quociente”, “resto”. | só a voz da Helena | caderno | notação com significado |
| 5 | “Como o divisor tem grau um, o resto tem grau zero: é um número.” | detalhe | Embaixo: P(a) = (a − a) · Q(a) + r = 0 · Q(a) + r = r; a parcela (a − a) · Q(a) fica cinza. | só a voz da Helena | notação | provar |
| 6 | “Então o resto da divisão por x menos a é o valor do polinômio em a, para qualquer polinômio e qualquer número a.” | detalhe | Um cartão: “resto de P por (x − a) = P(a)”. | só a voz da Helena | notação | nomear a ideia |
| 7 | “Repare na condição que a prova usou: o divisor tem grau um, da forma x menos a.” | medio | Helena de frente; ao lado dela, o cartão do resto com “divisor de grau 1” sublinhado. | Helena `apresentar` (atencao); Debinha `repouso` | cartão | o domínio |
| 8 | “Calcule de cabeça o resto de x ao cubo menos dois x mais quatro por x menos um e diga em voz alta como chegou.” | conjunto | Volta à identidade e ao cartão, parados. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso` | tudo | passar a vez |

**Último quadro:** a identidade da divisão com a parcela do quociente apagada em x = a e o cartão “resto = P(a)”, parados, enquanto quem assiste calcula de cabeça.

**Acervo usado:** `helena`, `debinha-visionario`, cenário `quarto-da-debinha-visionario`, objetos `caderno-do-treino`, `dispositivo-de-briot-ruffini`, `notacao-divisao`, `cartao-do-resto`. O que falta desenhar está no [README](README.md).

## Clipe video-8-ideia-1 · Parcela por parcela ou encaixado

Duração estimada: 115 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na equipe de robótica, a dupla calibra um sensor pela curva P de x igual a dois x ao cubo menos três x ao quadrado mais quatro x menos um.” | conjunto | Bancada de projeto; o robô da equipe com um sensor aberto; no notebook, P(x) = 2x³ − 3x² + 4x − 1 e “÷ (x − 3)”. Dedé e Debinha nas banquetas. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | bancada | situar |
| 2 | “O resto é P de três.” | detalhe | Embaixo do polinômio: “resto = P(3) = ?”. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | prever |
| 3 | “O Dedé trocou x por três em cada parcela: cinquenta e quatro menos vinte e sete mais doze menos um, trinta e oito.” | comparacao | Na metade esquerda: 2 · 27 − 3 · 9 + 4 · 3 − 1 = 54 − 27 + 12 − 1 = 38. | só a voz da Helena | notebook | mostrar o método 1 |
| 4 | “A Debinha usou a forma encaixada: dois vezes três, menos três; vezes três, mais quatro; vezes três, menos um.” | comparacao | Na metade direita, na mesma altura: ((2 · 3 − 3) · 3 + 4) · 3 − 1 = 38; embaixo, a linha de Briot-Ruffini 2, 3, 13 e o resto 38, com “quociente 2x² + 3x + 13”. | só a voz da Helena | método do Dedé | mostrar o método 2 |
| 5 | “As parcelas do Dedé mostram de onde vem cada pedaço.” | comparacao | Embaixo das parcelas, “Cada pedaço”; embaixo da forma encaixada, “Quociente junto, qualquer grau”. | só a voz da Helena | as duas | comparar métodos |
| 6 | “No quadro de fronteira, uma afirmação sobre raízes: todo polinômio de grau três tem três raízes reais.” | detalhe | O quadro de fronteira com as três áreas fixas; na área Afirmação: “Todo polinômio de grau 3 tem 3 raízes reais.” | só a voz da Helena | métodos | pôr a afirmação à prova |
| 7 | “O x ao cubo menos x é x vezes x menos um vezes x mais um: três raízes, confirma.” | detalhe | Na área Casos: “x³ − x = x(x − 1)(x + 1): três raízes” com um visto verde; “x³ + x = x(x² + 1): só o 0” com um x vermelho. | só a voz da Helena | afirmação | testar os casos |
| 8 | “A afirmação cai.” | detalhe | Na área Condição: “se fatora em três fatores (x − a)”. | só a voz da Helena | casos | a condição que salva |
| 9 | “Agora é a sua vez, com uma tabela de valores.” | medio (fusao) | Fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Zerar o divisor”, “Somar as parcelas”, “Ler o resto”. | Helena `apresentar` (curiosa) | palco | ponte |
| 10 | “O polinômio é x ao cubo mais três x mais nove, dividido por x menos dois.” | conjunto | Visual do jogo: P(x) = x³ + 3x + 9 dividido por x − 2, a linha P(x) = (x − 2) · Q(x) + r e a tabela de x = −2 a 3, com x − 2 ainda escondido. | Helena `apontar-d` (atencao) | tabela | apresentar o caso |
| 11 | “Antes de tocar a tabela, aposte: o resto vai passar de vinte?” | conjunto | Nenhum x tocado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** o polinômio do jogo, a linha da divisão e a tabela de x com x − 2 escondido, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `bancada-de-projeto`, objetos `robo-da-equipe`, `metodo-do-dede`, `metodo-da-debinha`, `quadro-de-fronteira`, `cartao-do-plano`, `tabela-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-8-conferir · Prova ou contraexemplo: a curva que zera em dois pontos

Duração estimada: 113 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo que o Dedé publica no Estúdio, uma plataforma segue a curva de um polinômio P, que vale zero em x igual a dois e em x igual a três.” | conjunto | Quarto do Dedé; ele ao notebook com o editor do jogo, a curva da plataforma tocando o eixo em 2 e em 3; Debinha olhando por cima do ombro. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `repouso` | notebook | situar |
| 2 | “Zera em dois e em três, então já sei a fórmula da curva.” | conjunto | Dedé fala, apontando os dois pontos em que a curva toca o eixo; nada mais se mexe. | Dedé `falando`; Helena `escuta` (curiosa); Debinha `repouso` | notebook | a aposta do Dedé |
| 3 | “Ele escreveu a prova em linhas.” | detalhe | Prova em linhas numeradas, uma de cada vez: 1. P(2) = 0: P(x) = (x − 2) · Q(x). 2. P(3) = 0 e 3 − 2 ≠ 0: Q(3) = 0. 3. Q(x) = (x − 3) · R(x). 4. Logo, P(x) = (x − 2)(x − 3). | só a voz da Helena | notebook | mostrar o argumento |
| 4 | “Que polinômio zera em dois e em três e derruba a linha quatro?” | detalhe | As quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | procurar o contraexemplo |
| 5 | “Por exemplo, x vezes x menos dois vezes x menos três.” | detalhe | Ao lado das linhas: x(x − 2)(x − 3), com P(2) = 0 e P(3) = 0 conferidos e “≠ (x − 2)(x − 3)” em vermelho. | só a voz da Helena | linhas | mostrar o contraexemplo |
| 6 | “As linhas um a três estão certas.” | detalhe | A linha 4 ganha contorno; ao lado, “R(x) = 1 só se P tem grau 2 e coeficiente líder 1”. | só a voz da Helena | linhas 1 a 3 | nomear a condição |
| 7 | “O Dedé reescreveu a linha quatro: logo, P de x é x menos dois vezes x menos três vezes R de x, para algum polinômio R.” | conjunto | Dedé risca a linha 4 e escreve “4. Logo, P(x) = (x − 2)(x − 3) · R(x).”; Debinha confere. | Helena `apresentar` (satisfeita); Dedé `apontar-d`; Debinha `repouso` | notebook | corrigir |
| 8 | “Responda em voz alta: se P tem grau dois, zera em dois e em três, e P de zero é doze, quem é R?” | medio | A cena parada na prova corrigida. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Dedé:** “Zera em dois e em três, então já sei a fórmula da curva.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a prova do Dedé com a linha quatro reescrita e o polinômio de grau três ao lado, enquanto quem assiste responde em voz alta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `notebook`, `curva-da-plataforma`, `prova-em-linhas`. O que falta desenhar está no [README](README.md).
