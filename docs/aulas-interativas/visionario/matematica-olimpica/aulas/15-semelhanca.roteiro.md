# Aula 15 · Mesma forma, medidas que mudam por fatores

**Objetivo observável:** Reconhecer figuras semelhantes pela razão entre os lados e pelos ângulos iguais, justificar por que a razão k multiplica os comprimentos por k e as áreas por k ao quadrado, e dizer quando lados proporcionais ou ângulos iguais bastam para garantir a mesma forma.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-15.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A imagem do projetor na parede

**Clipe:** `video-15-ideia`

**Na tela:** No "Na apresentação da feira de ciências, a Debinha projeta na parede o triângulo de um slide.", feira de ciências; Debinha ao lado do projetor, com o triângulo projetado na parede do estande. Helena à esquerda. No "Se o lado fica três vezes maior, a luz se espalha por uma área três vezes maior?", pausa de 3 s: a imagem pequena e a grande na parede, com um ponto de interrogação entre elas. No "Ela contornou as imagens na parede e cobriu cada uma com cópias da menor.", uma imagem de lado dobrado coberta por 4 cópias da menor; outra de lado triplicado coberta por 9 cópias, em três faixas. No "A conjectura: A linha é igual a k ao quadrado vezes A.", embaixo: A′ = k² · A; sob o k, “lado novo ÷ lado antigo”; sob o A, “área da imagem menor”; sob o A′, “área da imagem ampliada”. No "Por que vale?", ao lado: (k · b)(k · h) ÷ 2 = k² · (b · h ÷ 2); a base e a altura da imagem grande ganham setas de × k. No "Se a imagem pequena tem área doze, a grande tem nove vezes doze, cento e oito.", a notação vira 3² · 12 = 108; ao lado, “k > 0”. No "No quadro de fronteira, a afirmação: figuras com os mesmos ângulos têm sempre a mesma forma.", o quadro de fronteira aparece; Afirmação: “Mesmos ângulos, mesma forma.”; Casos: dois triângulos de 30°, 60° e 90°, de tamanhos diferentes, com um visto. No "Mas um quadrado e um retângulo comprido têm os quatro ângulos retos e não têm a mesma forma.", na área Casos, embaixo: um quadrado ao lado de um retângulo 1 × 3, os oito ângulos retos marcados, com um X. No "A condição: a afirmação vale para triângulos.", na área Condição: “vale para triângulos; com mais lados, lados proporcionais também”. No "Diga em voz alta quantas cópias da imagem menor cobririam uma imagem com o lado quatro vezes maior.", pausa de 3 s: a parede, a notação e o quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na apresentação da feira de ciências, a Debinha projeta na parede o triângulo de um slide. Afastando o projetor, cada lado da imagem fica três vezes maior. [curious] Se o lado fica três vezes maior, a luz se espalha por uma área três vezes maior? [short pause] [engaging, energetic, conversational voice] Ela contornou as imagens na parede e cobriu cada uma com cópias da menor. Com o lado duas vezes maior, cabem quatro cópias; com o lado três vezes maior, nove. [confident, clear, unhurried voice] A conjectura: A linha é igual a k ao quadrado vezes A. O k é a razão de semelhança, o lado novo dividido pelo lado antigo, e o A, a área da imagem menor. [thoughtful] Por que vale? A área do triângulo é a base vezes a altura, dividido por dois. Se o lado fica k vezes maior, a área fica k vezes k maior, porque a base e a altura crescem juntas. [pleased, lively voice] Se a imagem pequena tem área doze, a grande tem nove vezes doze, cento e oito. E vale para todo k positivo. [thoughtful] No quadro de fronteira, a afirmação: figuras com os mesmos ângulos têm sempre a mesma forma. Dois triângulos com ângulos de trinta, sessenta e noventa graus confirmam. [engaging, energetic, conversational voice] Mas um quadrado e um retângulo comprido têm os quatro ângulos retos e não têm a mesma forma. [pleased, lively voice] A condição: a afirmação vale para triângulos. Com mais lados, os lados também precisam ser proporcionais. [upbeat, encouraging voice] Diga em voz alta quantas cópias da imagem menor cobririam uma imagem com o lado quatro vezes maior. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A vela da maquete: medir de novo ou usar a razão

**Clipe:** `video-15-ideia-1`

**Na tela:** No "Na robótica, o Dedé e a Debinha montam um barco em maquete.", bancada de projeto; o barco em maquete com duas velas triangulares, a pequena e a grande; Dedé e Debinha diante dele. Helena à esquerda. No "O Dedé mediu a vela grande: base vinte e um, altura doze.", na metade esquerda, a vela grande com a base 21 e a altura 12 medidas por uma régua; embaixo, 21 · 12 ÷ 2 = 126. No "A Debinha usou a razão: três ao quadrado vezes catorze, nove vezes catorze, também cento e vinte e seis.", na metade direita, na mesma altura: k = 3; 3² · 14 = 126. No "E se eu triplicar só a base, a área vira nove vezes?", o Zappy aparece ao lado da vela pequena, puxando só a base dela. No "Boa tentativa, Zappy.", a vela com só a base esticada: 21 · 4 ÷ 2 = 42, três vezes 14; um X sobre “× 9”. No "Qual dos dois métodos serviria para uma vela com a borda curva?", pausa de 3 s: as duas metades paradas, lado a lado. No "O Dedé precisou medir a altura nova; a Debinha, só a razão e a área pequena.", embaixo da medição, “precisa medir de novo”; embaixo da razão, “qualquer figura com a mesma forma”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ligar os lados”, “Cobrir com cópias”, “Área do maior”. No "O menor tem área trinta, e o maior é ele ampliado e girado.", visual do jogo: o triângulo menor com “área 30” e o maior, girado, sem nenhum lado ligado. No "Antes de ligar: a área do menor é trinta.", pausa de 3 s: nenhum lado se liga.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na robótica, o Dedé e a Debinha montam um barco em maquete. A vela pequena tem base sete e altura quatro, área catorze. A vela grande tem a mesma forma, com tudo três vezes maior. [engaging, energetic, conversational voice] O Dedé mediu a vela grande: base vinte e um, altura doze. Vinte e um vezes doze, dividido por dois, cento e vinte e seis. A Debinha usou a razão: três ao quadrado vezes catorze, nove vezes catorze, também cento e vinte e seis. [curious] E se eu triplicar só a base, a área vira nove vezes? [reassuring, encouraging voice] Boa tentativa, Zappy. Com só a base esticada, a altura fica igual, e a área só triplica. O nove vezes pede tudo três vezes maior, a mesma forma. [curious] Qual dos dois métodos serviria para uma vela com a borda curva? [short pause] [pleased, lively voice] O Dedé precisou medir a altura nova; a Debinha, só a razão e a área pequena. A razão ao quadrado vale para qualquer figura com a mesma forma, até para uma vela de borda curva. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ligar os lados, cobrir com cópias e a área do maior. [engaging, energetic, conversational voice] O menor tem área trinta, e o maior é ele ampliado e girado. [curious] Antes de ligar: a área do menor é trinta. Com o lado dobrado, a do maior passa de cem? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** O maior é o menor, de área 30, ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior. Rever: “No vídeo: se o lado fica k vezes maior, a área fica k vezes k maior, porque a base e a altura crescem juntas.”
2. **Agora outro caso:** Agora o menor tem área 84. Ligue cada lado do menor ao lado correspondente do maior. Rever: “No vídeo: a razão ao quadrado vale para qualquer figura com a mesma forma, até para uma vela de borda curva.”

**Verificação da apostila:** Dois triângulos semelhantes têm razão linear 2. O menor tem área 12. Qual é a área do maior? Referência para quem acompanha: A razão das áreas é 2²=4; área=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: perímetro dobrado, área vezes quatro

**Clipe:** `video-15-conferir`

**Na tela:** No "Na aula de Matemática, o Dedé testou dois retângulos na malha.", sala do Ensino Médio; Dedé de uniforme à carteira com uma folha de malha quadriculada; Debinha ao lado. Helena à esquerda. No "Dobrei o perímetro e a área quadruplicou: vale para qualquer retângulo.", Dedé fala, mostrando os dois retângulos na folha de malha; nada mais se mexe. No "Ele escreveu em linhas.", prova em linhas numeradas, uma de cada vez: 1. “2 × 3: perímetro 10, área 6.” 2. “4 × 6: perímetro 20, área 24.” 3. “Perímetro × 2, área × 4.” 4. “Vale para todo retângulo com o perímetro dobrado.”. No "Procure um retângulo de perímetro vinte que derruba a linha quatro.", pausa de 3 s: as quatro linhas paradas. No "O retângulo um por nove tem perímetro vinte e área nove, nem duas vezes a área seis.", na malha, o retângulo 1 × 9 ao lado do 4 × 6, com “área 9” e “área 24”. No "O argumento usou, sem dizer, que o retângulo novo tem a mesma forma do primeiro, com os dois lados dobrados.", ao lado da linha 4, o rótulo “supôs: os dois lados × 2”. No "O Dedé reescreveu a linha quatro: se o retângulo novo é semelhante ao primeiro, com razão dois, a área fica quatro vezes maior.", Dedé risca a linha 4 e escreve: “Se for semelhante, com razão 2: área × 4.”; Debinha confere. No "Enuncie em voz alta a condição que faltava, e diga quanto a área multiplica se a razão for três.", pausa de 3 s: a prova corrigida parada, com os retângulos na malha.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula de Matemática, o Dedé testou dois retângulos na malha. [confident, clear, unhurried voice] Dobrei o perímetro e a área quadruplicou: vale para qualquer retângulo. [engaging, energetic, conversational voice] Ele escreveu em linhas. Linha um: o retângulo dois por três tem perímetro dez e área seis. Linha dois: o retângulo quatro por seis tem perímetro vinte e área vinte e quatro. Linha três: o perímetro dobrou, e a área ficou quatro vezes maior. Linha quatro: então isso vale para todo retângulo com o perímetro dobrado. [curious] Procure um retângulo de perímetro vinte que derruba a linha quatro. [short pause] [reassuring, encouraging voice] O retângulo um por nove tem perímetro vinte e área nove, nem duas vezes a área seis. O argumento usou, sem dizer, que o retângulo novo tem a mesma forma do primeiro, com os dois lados dobrados. O perímetro dobrar não garante isso. [pleased, lively voice] O Dedé reescreveu a linha quatro: se o retângulo novo é semelhante ao primeiro, com razão dois, a área fica quatro vezes maior. [upbeat, encouraging voice] Enuncie em voz alta a condição que faltava, e diga quanto a área multiplica se a razão for três. [short pause] Quando terminar, clique em Concluir aula.
```
