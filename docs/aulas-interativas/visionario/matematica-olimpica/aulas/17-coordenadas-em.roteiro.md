# Aula 17 · Escolher coordenadas para revelar relações

**Objetivo observável:** Localizar um ponto pelo par ordenado, calcular a distância entre dois pontos pela raiz da soma dos quadrados das diferenças das coordenadas, distinguir essa distância do caminho pela malha e prever, pela razão de ampliação k, a distância nova quando as duas coordenadas são multiplicadas por k, com o ponto de partida na origem.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-17.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A corrida em linha reta

**Clipe:** `video-17-ideia`

**Na tela:** No "A Debinha pediu um carro pelo app de transporte.", esquina; na tela do celular, o mapa em quadras com A na esquina e B a 5 quadras para o leste e 12 para o norte, e o caminho em degraus “5 + 12 = 17”; Debinha com o celular, Dedé ao lado. Helena à esquerda. No "O Dedé quer a distância em linha reta, a do drone de entregas.", pausa de 3 s: a reta de A até B, tracejada, com um ponto de interrogação; o caminho em degraus parado. No "Ponha A na origem e use pares ordenados: x é quanto anda para o leste, y é quanto sobe para o norte.", eixos sobre o mapa: A = (0, 0), B = (5, 12); embaixo, Δx = x_B − x_A e Δy = y_B − y_A, com “Δx: quanto anda em x” e “Δy: quanto anda em y”; d(A, B) = √(Δx² + Δy²). No "Vinte e cinco mais cento e quarenta e quatro dá cento e sessenta e nove, e treze vezes treze é cento e sessenta e nove.", 25 + 144 = 169 = 13 × 13; “d = 13” na reta e “17” no caminho. No "E se o destino ficar para o sul, com y negativo?", o Zappy aparece no canto do mapa e aponta uma esquina abaixo de A. No "Boa pergunta, Zappy!", b passa para (5, −12); (−12)² = 144; a mesma reta de 13 espelhada para baixo; embaixo, “vale para quaisquer A e B do plano”. No "Explique com os catetos por que a reta nunca passa do caminho pelas ruas.", pausa de 3 s: o mapa parado com o caminho em degraus e a reta lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha pediu um carro pelo app de transporte. O destino fica cinco quadras para o leste e doze para o norte, e o app cobra pelo caminho nas ruas: dezessete quadras. [curious] O Dedé quer a distância em linha reta, a do drone de entregas. Ela dá mais ou menos que dezessete? [short pause] [confident, clear, unhurried voice] Ponha A na origem e use pares ordenados: x é quanto anda para o leste, y é quanto sobe para o norte. As diferenças das coordenadas, delta x e delta y, são os catetos de um triângulo retângulo, e a reta é a hipotenusa. Então a distância de A até B é a raiz de delta x ao quadrado mais delta y ao quadrado. [pleased, lively voice] Vinte e cinco mais cento e quarenta e quatro dá cento e sessenta e nove, e treze vezes treze é cento e sessenta e nove. A reta tem treze quadras. [curious] E se o destino ficar para o sul, com y negativo? [reassuring, encouraging voice] Boa pergunta, Zappy! Vale do mesmo jeito: menos doze vezes menos doze também dá cento e quarenta e quatro. O quadrado apaga o sinal, então a fórmula serve para quaisquer dois pontos do plano, em qualquer ordem. [upbeat, encouraging voice] Explique com os catetos por que a reta nunca passa do caminho pelas ruas. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Recalcular ou usar a razão

**Clipe:** `video-17-ideia-1`

**Na tela:** No "No jogo do Dedé, o tesouro fica cinco quadrados à direita e doze acima da base: com quadrados de dois metros, a vinte e seis metros.", quarto do Dedé; no monitor, o mapa do jogo em quadrados com a base em (0, 0) e o tesouro; os cartões “fase 1: 2 m, d = 26” e “fase 2: 3 m”. Dedé e Debinha diante do monitor. Helena à esquerda. No "A Debinha recalculou com as coordenadas novas, quinze e trinta e seis: a soma dos quadrados dá trinta e nove ao quadrado.", na metade esquerda, as contas da Debinha: B = (15, 36); 225 + 1296 = 1521 = 39 × 39. No "O Dedé partiu dos mesmos vinte e seis e usou a razão: as duas coordenadas ficaram três meios maiores, então a distância também, trinta e nove.", na metade direita, na mesma altura: k = 3/2; d′ = k · d = 3/2 · 26 = 39. No "Com k vezes x e k vezes y, a raiz tira o k ao quadrado da soma dos quadrados.", embaixo das contas do Dedé: √((kx)² + (ky)²) = √(k²(x² + y²)) = k · √(x² + y²), para k > 0; embaixo das da Debinha, “confere qualquer ponto”. No "Uma afirmação: se B dobra as duas coordenadas, a distância de A até B dobra.", o quadro de fronteira com as três áreas fixas; em Afirmação, “B dobra → AB dobra”; em Casos, “A = (0, 0), B = (5, 12) → (10, 24): 13 → 26 ✓”. No "Que ponto A derruba a afirmação?", pausa de 3 s: nada se mexe; uma linha vazia em Casos. No "A em um e um, com B em quatro e cinco: distância cinco.", em Casos, “A = (1, 1), B = (4, 5) → (8, 10): 5 → √130 ✗”; em Condição, “A na origem”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Andar até B”, “Os dois lados”, “A reta AB”. No "A está em zero e zero, B em trinta e seis e vinte e sete, e cada quadrado vale nove.", visual do jogo: a malha de 5 × 5 com rótulos de 9 em 9, A = (0, 0) e B = (36, 27). No "Antes de andar, aposte: a reta AB fica mais perto de sessenta e três, o caminho pela malha, ou de trinta e seis, o maior lado?", pausa de 3 s: nenhum passo dado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, o tesouro fica cinco quadrados à direita e doze acima da base: com quadrados de dois metros, a vinte e seis metros. Na fase dois, cada quadrado vale três. [engaging, energetic, conversational voice] A Debinha recalculou com as coordenadas novas, quinze e trinta e seis: a soma dos quadrados dá trinta e nove ao quadrado. O Dedé partiu dos mesmos vinte e seis e usou a razão: as duas coordenadas ficaram três meios maiores, então a distância também, trinta e nove. [confident, clear, unhurried voice] Com k vezes x e k vezes y, a raiz tira o k ao quadrado da soma dos quadrados. Se as duas coordenadas são multiplicadas pela mesma razão, a distância também é. A conta da Debinha confere qualquer ponto; a razão do Dedé vale para todo k positivo. [thoughtful] Uma afirmação: se B dobra as duas coordenadas, a distância de A até B dobra. Com A na origem e B em cinco e doze, vai de treze a vinte e seis. [curious] Que ponto A derruba a afirmação? [short pause] [reassuring, encouraging voice] A em um e um, com B em quatro e cinco: distância cinco. Dobrando B, vira raiz de cento e trinta, e não dez. Vale com A na origem: por isso se escolhem as coordenadas. [upbeat, encouraging voice] Agora é a sua vez. O plano: andar até B, olhar os dois lados e traçar a reta AB. [engaging, energetic, conversational voice] A está em zero e zero, B em trinta e seis e vinte e sete, e cada quadrado vale nove. [curious] Antes de andar, aposte: a reta AB fica mais perto de sessenta e três, o caminho pela malha, ou de trinta e seis, o maior lado? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** A está em (0, 0). Leve o ponto até B = (36, 27). Cada quadrado vale 9. Rever: “No vídeo: a distância de A até B é a raiz de delta x ao quadrado mais delta y ao quadrado.”
2. **Agora outro caso:** Agora cada quadrado vale 12. Leve o ponto até B = (48, 36) e ache AB. Rever: “No vídeo: se as duas coordenadas são multiplicadas pela mesma razão, a distância também é.”

**Verificação da apostila:** A=(0,0) e B=(24,32). Qual é a distância AB? Referência para quem acompanha: Pitágoras: raiz de 576+1024=40.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: a caixa de som no meio

**Clipe:** `video-17-conferir`

**Na tela:** No "Na festa do grêmio, a Debinha cuida do som.", pátio visto de cima, como um plano cartesiano, com três tendas; a caixa de som num tripé; Debinha com o caderno, Dedé ao lado. Helena à esquerda. No "Quero a caixa de som à mesma distância das três tendas.", Debinha fala, apontando do tripé para as tendas; nada mais se mexe. No "Ela marcou as tendas num plano: A em zero e zero, B em oito e zero, C em zero e seis.", as tendas ganham os rótulos A = (0, 0), B = (8, 0) e C = (0, 6), um de cada vez, quando nomeadas. No "Ela escreveu quatro linhas: o ponto médio de B e C é quatro e três; ele está a cinco de A, de B e de C; a caixa vai nele; logo, em todo triângulo, o ponto médio de um lado está à mesma distância dos três vértices.", o argumento da Debinha em linhas numeradas: 1. “M, ponto médio de BC: (4, 3).” 2. “MA = MB = MC = 5.” 3. “A caixa vai em M.” 4. “Logo, em todo triângulo, o ponto médio de um lado está à mesma distância dos três vértices.”. No "Que posição da tenda C derruba a linha quatro?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "C em dois e seis: o ponto médio de B e C vai para cinco e três.", a tenda C passa para (2, 6); M = (5, 3); MA² = 25 + 9 = 34 e MB² = 9 + 9 = 18; “34 ≠ 18 ✗”; o ângulo reto em A, no caso de antes, pisca. No "Com o ângulo reto em A, escolha as coordenadas: A na origem, B em b e zero, C em zero e c.", a = (0, 0), B = (b, 0), C = (0, c); M = (b/2, c/2); MA² = MB² = MC² = (b² + c²)/4; embaixo, “vale se: ângulo reto em A, M no meio da hipotenusa”. No "A Debinha reescreveu a linha quatro: em todo triângulo retângulo, o ponto médio da hipotenusa está à mesma distância dos três vértices.", a Debinha troca a linha 4 pela frase nova; a caixa de som fica em M = (4, 3). No "Diga em voz alta a condição que faltava e por que pôr A na origem facilitou a prova.", pausa de 3 s: o argumento corrigido parado, com as coordenadas escolhidas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na festa do grêmio, a Debinha cuida do som. [confident, clear, unhurried voice] Quero a caixa de som à mesma distância das três tendas. [thoughtful] Ela marcou as tendas num plano: A em zero e zero, B em oito e zero, C em zero e seis. Ela escreveu quatro linhas: o ponto médio de B e C é quatro e três; ele está a cinco de A, de B e de C; a caixa vai nele; logo, em todo triângulo, o ponto médio de um lado está à mesma distância dos três vértices. [curious] Que posição da tenda C derruba a linha quatro? [short pause] [reassuring, encouraging voice] C em dois e seis: o ponto médio de B e C vai para cinco e três. Ao quadrado, a distância até A dá trinta e quatro, e até B dá dezoito. A linha dois só deu certo porque o ângulo em A era reto. [confident, clear, unhurried voice] Com o ângulo reto em A, escolha as coordenadas: A na origem, B em b e zero, C em zero e c. O ponto médio de B e C é b meios e c meios, e a distância dele a cada vértice, ao quadrado, dá b ao quadrado mais c ao quadrado, sobre quatro. Vale em todo triângulo retângulo, para o ponto médio da hipotenusa. [pleased, lively voice] A Debinha reescreveu a linha quatro: em todo triângulo retângulo, o ponto médio da hipotenusa está à mesma distância dos três vértices. [upbeat, encouraging voice] Diga em voz alta a condição que faltava e por que pôr A na origem facilitou a prova. [short pause] Quando terminar, clique em Concluir aula.
```
