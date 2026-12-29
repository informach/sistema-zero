# Aula 25 · Retas, planos e distâncias em três dimensões

Achar o parâmetro t em que a reta t · (1, 2, 3) encontra o plano x + y + z = d substituindo as coordenadas da reta na equação do plano, conferir o ponto no desenho e explicar quando a reta encontra o plano e como o t muda com o número do plano. · Faça você: P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 42? Substitua primeiro. Previsão antes de começar: Na reta P = (t, 2t, 3t), qual é a faixa do valor de t que põe P no plano x + y + z = 42? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora o plano é x + y + z = 30. Qual t põe P nele? · Plano do jogo: Substituir · Achar t · Conferir no desenho · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/25-analitica-espacial.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-25-ideia · O drone e o teto de segurança

Duração estimada: 108 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `laboratorio-de-robotica-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No laboratório de robótica, o drone da Debinha sai do chão e sobe em linha reta: a cada segundo, anda dois para leste, um para norte e dois para cima.” | conjunto | Laboratório de robótica; o drone parado na bancada, os eixos x, y e z desenhados por cima, com a seta (2, 1, 2). Dedé e Debinha diante da gaiola. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `apontar-d` | bancada | situar |
| 2 | “Em símbolos, P igual a t vezes dois, um, dois.” | detalhe | Embaixo da cena: P = t · (2, 1, 2), com “t: tempo em segundos” e “P: a posição do drone” escritos embaixo de cada símbolo. | só a voz da Helena | drone | notação com significado |
| 3 | “A gaiola tem um plano de segurança: xis mais ípsilon mais zê igual a quarenta.” | detalhe | Um triângulo transparente corta os três eixos em 40; o drone parado na origem. | só a voz da Helena | drone | apresentar o problema |
| 4 | “É só pegar o número do plano: t igual a quarenta.” | detalhe | Dedé fala, escrevendo ao lado: “t = 40?”; nada mais se mexe. | Dedé `falando`; Helena `escuta` (curiosa); Debinha `repouso` | eixos | a aposta do Dedé |
| 5 | “Como conferir essa hipótese sem voar o drone?” | detalhe | Nada se mexe; o ponto de interrogação pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | pôr a hipótese à prova |
| 6 | “Substituir as coordenadas da reta na equação do plano dá uma equação só em t.” | detalhe | Embaixo: x = 2t, y = t, z = 2t; depois 2t + t + 2t = 5t = 40 e t = 8; o “t = 40?” fica riscado. | só a voz da Helena | eixos | resolver por substituição |
| 7 | “Isso vale para qualquer direção a, b, c que sai da origem: a soma dá t vezes a mais b mais c, e o t é o número do plano dividido por essa soma, desde que ela não seja zero.” | detalhe | A generalização: P = t · (a, b, c) ⇒ x + y + z = t(a + b + c), t = d ÷ (a + b + c), com “a + b + c ≠ 0” embaixo. | só a voz da Helena | conta | generalizar |
| 8 | “A Debinha levou ao quadro de fronteira uma afirmação: o ponto em que o drone fura o plano sempre tem coordenadas inteiras.” | medio | O quadro de fronteira com as três áreas fixas; na área Afirmação: “O ponto de encontro tem coordenadas inteiras.” | Debinha `apontar-e` | conta | pôr a afirmação à prova |
| 9 | “Com o plano quarenta, o ponto é dezesseis, oito, dezesseis: confirma.” | detalhe | Na área Casos: plano 40 → (16, 8, 16) com um visto verde; plano 42 → t = 8,4 e (16,8; 8,4; 16,8) com um x vermelho. | só a voz da Helena | afirmação | testar o contraexemplo |
| 10 | “Que condição deixa a afirmação verdadeira?” | medio | Nada se mexe; a área Condição, vazia, pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | achar a condição |

**Voz do Dedé:** “É só pegar o número do plano: t igual a quarenta.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** o quadro de fronteira com o plano quarenta e dois e o ponto de coordenadas com vírgula, parado, enquanto quem assiste diz a condição em voz alta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `laboratorio-de-robotica-visionario`, objetos `drone`, `eixos-tridimensionais`, `notacao-algebrica`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-25-aplicar · Mudar o número do plano

Duração estimada: 113 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `laboratorio-de-robotica-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na condição do quadro, o número do plano precisa ser múltiplo da soma das coordenadas da direção.” | conjunto | Laboratório; no notebook, P = t · (2, 2, 1) e dois planos: x + y + z = 20 e x + y + z = 45. Dedé e Debinha à bancada. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `repouso` | notebook | situar e fechar a condição |
| 2 | “A Debinha foi andando com o ponto no desenho, um segundo de cada vez, e somando: cinco, dez, quinze, vinte.” | comparacao | Na metade esquerda, o desenho com o ponto subindo pela reta e o mostrador: 5, 10, 15, 20 → t = 4; depois até 45 → t = 9. | só a voz da Helena | notebook | mostrar o método 1 |
| 3 | “O Dedé escreveu cinco t igual ao número do plano.” | comparacao | Na metade direita, na mesma altura: 5t = d, t = d ÷ 5; 20 ÷ 5 = 4 e 45 ÷ 5 = 9. | só a voz da Helena | desenho da Debinha | mostrar o método 2 |
| 4 | “E se a reta não saísse da origem, as duas contas ainda dariam o mesmo t?” | comparacao | As duas metades paradas; a reta ganha um ponto de partida fora da origem, piscando. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | testar o limite |
| 5 | “O desenho da Debinha continua funcionando, porque ela soma o ponto de verdade.” | comparacao | Na metade esquerda, um visto; na direita, 5t vira 3 + 5t, e “sai da origem” aparece embaixo da proporção. | só a voz da Helena | as duas metades | mostrar o limite |
| 6 | “O método do Dedé chega a qualquer plano sem andar ponto a ponto; o desenho da Debinha mostra o ponto atravessando e serve de conferência.” | comparacao | As duas metades lado a lado; embaixo da do Dedé, “qualquer plano, sem andar”; embaixo da da Debinha, “conferir no desenho”. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Substituir”, “Achar t”, “Conferir no desenho”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “O ponto P anda na reta t vezes um, dois, três, e o plano é xis mais ípsilon mais zê igual a quarenta e dois.” | conjunto | Visual do jogo: os eixos, a reta t · (1, 2, 3) com marcas nos t inteiros, o triângulo do plano x + y + z = 42 e o ponto P na origem. | Helena `apontar-d` (atencao) | desenho | apresentar o caso |
| 9 | “Antes de substituir, aposte: o t fica perto de quarenta e dois, perto de vinte e um ou abaixo de dez?” | conjunto | O ponto P não sai da origem. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** o desenho do jogo com a reta t vezes um, dois, três, o plano quarenta e dois e o ponto P na origem, e o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `laboratorio-de-robotica-visionario`, objetos `eixos-tridimensionais`, `notacao-algebrica`, `cartao-do-plano`, `desenho-do-jogo`. O que falta desenhar está no [README](README.md).
