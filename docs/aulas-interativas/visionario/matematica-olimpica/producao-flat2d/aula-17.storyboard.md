# Aula 17 · Escolher coordenadas para revelar relações

Localizar um ponto pelo par ordenado, calcular a distância entre dois pontos pela raiz da soma dos quadrados das diferenças das coordenadas, distinguir essa distância do caminho pela malha e prever, pela razão de ampliação k, a distância nova quando as duas coordenadas são multiplicadas por k, com o ponto de partida na origem. · Faça você: A está em (0, 0). Leve o ponto até B = (36, 27). Cada quadrado vale 9. Previsão antes de começar: A reta AB fica mais perto de 36 + 27 = 63 ou de 36, o maior lado? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora cada quadrado vale 12. Leve o ponto até B = (48, 36) e ache AB. · Plano do jogo: Andar até B · Os dois lados · A reta AB · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/17-coordenadas-em.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-17-ideia · A corrida em linha reta

Duração estimada: 95 s (pela fala, com as pausas) · Elenco: Helena, Debinha Visionário, Dedé Visionário, Zappy · Cenário: `esquina-do-app-de-transporte` · Figurino: Helena `helena-aula`, Debinha Visionário `debinha-visionario-escola`, Dedé Visionário `dede-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha pediu um carro pelo app de transporte.” | conjunto | Esquina; na tela do celular, o mapa em quadras com A na esquina e B a 5 quadras para o leste e 12 para o norte, e o caminho em degraus “5 + 12 = 17”; Debinha com o celular, Dedé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | celular | situar |
| 2 | “O Dedé quer a distância em linha reta, a do drone de entregas.” | detalhe | A reta de A até B, tracejada, com um ponto de interrogação; o caminho em degraus parado. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `pensar`; Dedé `pensar` | tudo | pôr a hipótese à prova |
| 3 | “Ponha A na origem e use pares ordenados: x é quanto anda para o leste, y é quanto sobe para o norte.” | detalhe | Eixos sobre o mapa: A = (0, 0), B = (5, 12); embaixo, Δx = x_B − x_A e Δy = y_B − y_A, com “Δx: quanto anda em x” e “Δy: quanto anda em y”; d(A, B) = √(Δx² + Δy²). | só a voz da Helena | mapa | notação com significado |
| 4 | “Vinte e cinco mais cento e quarenta e quatro dá cento e sessenta e nove, e treze vezes treze é cento e sessenta e nove.” | detalhe | 25 + 144 = 169 = 13 × 13; “d = 13” na reta e “17” no caminho. | só a voz da Helena | fórmula | mostrar o resultado |
| 5 | “E se o destino ficar para o sul, com y negativo?” | medio | O Zappy aparece no canto do mapa e aponta uma esquina abaixo de A. | Zappy `falando`; Helena `escuta` (curiosa); Debinha `pensar` | mapa | propor o caso de fronteira |
| 6 | “Boa pergunta, Zappy!” | detalhe | B passa para (5, −12); (−12)² = 144; a mesma reta de 13 espelhada para baixo; embaixo, “vale para quaisquer A e B do plano”. | Helena `apresentar` (atencao); Debinha `repouso` | mapa | generalizar com o domínio |
| 7 | “Explique com os catetos por que a reta nunca passa do caminho pelas ruas.” | conjunto | O mapa parado com o caminho em degraus e a reta lado a lado. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se o destino ficar para o sul, com y negativo?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** o mapa do app com o caminho em degraus e a reta lado a lado, parado, enquanto quem assiste explica por que a reta nunca passa do caminho.

**Acervo usado:** `helena`, `debinha-visionario`, `dede-visionario`, `zappy`, cenário `esquina-do-app-de-transporte`, objetos `celular`, `mapa-do-app`, `eixos`. O que falta desenhar está no [README](README.md).

## Clipe video-17-ideia-1 · Recalcular ou usar a razão

Duração estimada: 120 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo do Dedé, o tesouro fica cinco quadrados à direita e doze acima da base: com quadrados de dois metros, a vinte e seis metros.” | conjunto | Quarto do Dedé; no monitor, o mapa do jogo em quadrados com a base em (0, 0) e o tesouro; os cartões “fase 1: 2 m, d = 26” e “fase 2: 3 m”. Dedé e Debinha diante do monitor. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | monitor | situar |
| 2 | “A Debinha recalculou com as coordenadas novas, quinze e trinta e seis: a soma dos quadrados dá trinta e nove ao quadrado.” | comparacao | Na metade esquerda, as contas da Debinha: B = (15, 36); 225 + 1296 = 1521 = 39 × 39. | só a voz da Helena | mapa | mostrar a estratégia 1 |
| 3 | “O Dedé partiu dos mesmos vinte e seis e usou a razão: as duas coordenadas ficaram três meios maiores, então a distância também, trinta e nove.” | comparacao | Na metade direita, na mesma altura: k = 3/2; d′ = k · d = 3/2 · 26 = 39. | só a voz da Helena | contas da Debinha | mostrar a estratégia 2 |
| 4 | “Com k vezes x e k vezes y, a raiz tira o k ao quadrado da soma dos quadrados.” | comparacao | Embaixo das contas do Dedé: √((kx)² + (ky)²) = √(k²(x² + y²)) = k · √(x² + y²), para k > 0; embaixo das da Debinha, “confere qualquer ponto”. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 5 | “Uma afirmação: se B dobra as duas coordenadas, a distância de A até B dobra.” | detalhe | O quadro de fronteira com as três áreas fixas; em Afirmação, “B dobra → AB dobra”; em Casos, “A = (0, 0), B = (5, 12) → (10, 24): 13 → 26 ✓”. | Dedé `pensar` (curiosa) | contas | pôr uma afirmação à prova |
| 6 | “Que ponto A derruba a afirmação?” | detalhe | Nada se mexe; uma linha vazia em Casos. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | procurar o contraexemplo |
| 7 | “A em um e um, com B em quatro e cinco: distância cinco.” | detalhe | Em Casos, “A = (1, 1), B = (4, 5) → (8, 10): 5 → √130 ✗”; em Condição, “A na origem”. | Dedé `repouso` | casos | nomear a condição |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Andar até B”, “Os dois lados”, “A reta AB”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “A está em zero e zero, B em trinta e seis e vinte e sete, e cada quadrado vale nove.” | conjunto | Visual do jogo: a malha de 5 × 5 com rótulos de 9 em 9, A = (0, 0) e B = (36, 27). | Helena `apontar-d` (atencao) | malha | apresentar o caso |
| 10 | “Antes de andar, aposte: a reta AB fica mais perto de sessenta e três, o caminho pela malha, ou de trinta e seis, o maior lado?” | conjunto | Nenhum passo dado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a malha do jogo com A e B marcados, sem nenhum passo dado, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `monitor`, `mapa-do-jogo`, `contas-da-debinha`, `contas-do-dede`, `quadro-de-fronteira`, `cartao-do-plano`, `malha-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-17-conferir · Prova ou contraexemplo: a caixa de som no meio

Duração estimada: 111 s (pela fala, com as pausas) · Elenco: Helena, Debinha Visionário, Dedé Visionário · Cenário: `festa-do-gremio-no-patio` · Figurino: Helena `helena-aula`, Debinha Visionário `debinha-visionario-escola`, Dedé Visionário `dede-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na festa do grêmio, a Debinha cuida do som.” | conjunto | Pátio visto de cima, como um plano cartesiano, com três tendas; a caixa de som num tripé; Debinha com o caderno, Dedé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | tendas | situar |
| 2 | “Quero a caixa de som à mesma distância das três tendas.” | conjunto | Debinha fala, apontando do tripé para as tendas; nada mais se mexe. | Debinha `falando`; Helena `escuta` (curiosa); Dedé `repouso` | tendas | o que a Debinha quer |
| 3 | “Ela marcou as tendas num plano: A em zero e zero, B em oito e zero, C em zero e seis.” | superior | As tendas ganham os rótulos A = (0, 0), B = (8, 0) e C = (0, 6), um de cada vez, quando nomeadas. | só a voz da Helena | pátio | marcar as coordenadas |
| 4 | “Ela escreveu quatro linhas: o ponto médio de B e C é quatro e três; ele está a cinco de A, de B e de C; a caixa vai nele; logo, em todo triângulo, o ponto médio de um lado está à mesma distância dos três vértices.” | detalhe | O argumento da Debinha em linhas numeradas: 1. “M, ponto médio de BC: (4, 3).” 2. “MA = MB = MC = 5.” 3. “A caixa vai em M.” 4. “Logo, em todo triângulo, o ponto médio de um lado está à mesma distância dos três vértices.” | Debinha `apresentar` (satisfeita) | tendas | mostrar o argumento |
| 5 | “Que posição da tenda C derruba a linha quatro?” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `pensar`; Dedé `pensar` | tudo | procurar o contraexemplo |
| 6 | “C em dois e seis: o ponto médio de B e C vai para cinco e três.” | detalhe | A tenda C passa para (2, 6); M = (5, 3); MA² = 25 + 9 = 34 e MB² = 9 + 9 = 18; “34 ≠ 18 ✗”; o ângulo reto em A, no caso de antes, pisca. | Debinha `pensar` (descoberta) | linhas | explicar o engano |
| 7 | “Com o ângulo reto em A, escolha as coordenadas: A na origem, B em b e zero, C em zero e c.” | detalhe | A = (0, 0), B = (b, 0), C = (0, c); M = (b/2, c/2); MA² = MB² = MC² = (b² + c²)/4; embaixo, “vale se: ângulo reto em A, M no meio da hipotenusa”. | só a voz da Helena | argumento | nomear a condição e o domínio |
| 8 | “A Debinha reescreveu a linha quatro: em todo triângulo retângulo, o ponto médio da hipotenusa está à mesma distância dos três vértices.” | conjunto | A Debinha troca a linha 4 pela frase nova; a caixa de som fica em M = (4, 3). | Helena `apresentar` (satisfeita); Debinha `apontar-d` (satisfeita); Dedé `repouso` | linhas | quem errou corrige |
| 9 | “Diga em voz alta a condição que faltava e por que pôr A na origem facilitou a prova.” | medio | O argumento corrigido parado, com as coordenadas escolhidas. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Voz da Debinha:** “Quero a caixa de som à mesma distância das três tendas.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** o argumento corrigido da Debinha, com as coordenadas escolhidas e a caixa de som no ponto médio da hipotenusa, parado, enquanto quem assiste enuncia a condição.

**Acervo usado:** `helena`, `debinha-visionario`, `dede-visionario`, cenário `festa-do-gremio-no-patio`, objetos `tendas`, `caixa-de-som`, `eixos`, `prova-em-linhas`. O que falta desenhar está no [README](README.md).
