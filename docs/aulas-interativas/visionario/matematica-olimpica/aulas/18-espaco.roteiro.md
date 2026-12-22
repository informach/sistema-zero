# Aula 18 · Construções, vistas, planificações e volume

**Objetivo observável:** Calcular o volume do prisma como área da base vezes altura, justificar que a pirâmide de mesma base e mesma altura tem um terço dele (o cubo dividido em três pirâmides e o princípio de Cavalieri, que vale para qualquer posição da ponta) e prever, pela proporção com a altura fixa, como o volume muda quando só a base muda.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-18.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Três pirâmides num prisma

**Clipe:** `video-18-ideia`

**Na tela:** No "Para a feira de ciências, a Debinha vai fazer velas em forma de pirâmide.", laboratório; a forma de pirâmide e a de prisma lado a lado, com “base 6 cm × 4 cm” e “altura 9 cm”; a pirâmide despeja água no prisma três vezes e a marca sobe um terço de cada vez. Debinha de avental, Dedé com o béquer. Helena à esquerda. No "Será que são sempre três, com qualquer base?", pausa de 3 s: nada se mexe; as duas formas paradas. No "O volume do prisma é a área da base vezes a altura.", v_prisma = A_b · h e V_pirâmide = A_b · h / 3, com “A_b: área da base” e “h: altura”; 24 · 9 = 216 e 216 ÷ 3 = 72. No "Um caso que justifica: um cubo se divide em três pirâmides iguais, com a ponta no mesmo canto, cada uma com a base e a altura do cubo.", um cubo se abre em três pirâmides iguais, com a ponta no mesmo vértice e as bases em três faces diferentes; “cubo = 3 pirâmides”. No "E se a ponta da pirâmide ficar torta, fora do meio da base?", o Zappy aparece ao lado da forma de pirâmide e inclina a ponta com o dedo. No "Boa pergunta, Zappy!", a pirâmide reta e a torta, lado a lado, fatiadas na mesma altura; as fatias correspondentes acendem juntas; embaixo, “mesma área em cada altura → mesmo volume”. No "Uma afirmação: dois sólidos com a mesma base e a mesma altura têm o mesmo volume.", o quadro de fronteira com as três áreas fixas; em Afirmação, “mesma base e mesma altura → mesmo volume”; em Casos, “prisma reto e prisma inclinado ✓”. No "Que par de sólidos nesta bancada derruba a afirmação?", pausa de 3 s: nada se mexe; uma linha vazia em Casos. No "As duas formas de vela: mesma base, mesma altura, e a pirâmide é um terço do prisma.", em Casos, “pirâmide e prisma: 72 e 216 ✗”; em Condição, “fatias de mesma área em cada altura”. No "Explique com as fatias por que a ponta torta não muda o volume.", pausa de 3 s: as duas pirâmides fatiadas e o quadro de fronteira parados lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a feira de ciências, a Debinha vai fazer velas em forma de pirâmide. As formas de pirâmide e de prisma têm a mesma base, seis por quatro centímetros, e a mesma altura, nove. Ela encheu a pirâmide de água e despejou no prisma: três vezes, e encheu. [curious] Será que são sempre três, com qualquer base? [short pause] [confident, clear, unhurried voice] O volume do prisma é a área da base vezes a altura. A conjectura: o volume da pirâmide é a área da base vezes a altura, dividido por três. Aqui, a vela fica com setenta e dois centímetros cúbicos. [interested, animated voice] Um caso que justifica: um cubo se divide em três pirâmides iguais, com a ponta no mesmo canto, cada uma com a base e a altura do cubo. [curious] E se a ponta da pirâmide ficar torta, fora do meio da base? [reassuring, encouraging voice] Boa pergunta, Zappy! O volume não muda. Fatie as duas pirâmides na mesma altura: as fatias têm a mesma área, então os volumes são iguais. É o princípio de Cavalieri: a fórmula vale para qualquer base e qualquer ponta, com a mesma altura. [thoughtful] Uma afirmação: dois sólidos com a mesma base e a mesma altura têm o mesmo volume. Um prisma reto e um inclinado confirmam. [curious] Que par de sólidos nesta bancada derruba a afirmação? [short pause] [reassuring, encouraging voice] As duas formas de vela: mesma base, mesma altura, e a pirâmide é um terço do prisma. Vale quando as fatias na mesma altura têm a mesma área. [upbeat, encouraging voice] Explique com as fatias por que a ponta torta não muda o volume. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Recalcular ou usar a proporção

**Clipe:** `video-18-ideia-1`

**Na tela:** No "A Debinha quer também uma vela mais fina: uma forma de pirâmide com base de seis por dois centímetros e a mesma altura, nove.", bancada; a forma de antes, base 6 × 4, e a nova, base 6 × 2, as duas com altura 9; Dedé com a calculadora do celular. Helena à esquerda. No "O Dedé recalculou do começo: doze vezes nove dá cento e oito, dividido por três, trinta e seis.", na metade esquerda, as contas do Dedé: A_b = 6 · 2 = 12; 12 · 9 ÷ 3 = 36. No "A Debinha partiu da mesma vela de setenta e dois e olhou a razão: a base caiu pela metade e a altura não mudou, então o volume cai pela metade.", na metade direita, na mesma altura: A_b′ / A_b = 12/24 = 1/2; V′ = 1/2 · 72 = 36. No "Os dois acharam trinta e seis.", pausa de 3 s: as duas metades paradas, lado a lado. No "Com a altura fixa, o volume é proporcional à área da base: se a base fica k vezes maior, o volume também.", embaixo das contas do Dedé, “qualquer base, qualquer altura”; embaixo das da Debinha, “se h é a mesma: V′/V = A_b′/A_b”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “O prisma”, “Encher com a pirâmide”, “O volume”. No "O prisma tem base sessenta e três e altura dois, e a pirâmide ao lado tem a mesma base e a mesma altura.", visual do jogo: o prisma de cubinhos, base 9 × 7 = 63, ainda sem camadas, e a pirâmide de areia de mesma base e altura 2. No "Antes de montar, aposte: uma camada do prisma tem sessenta e três cubinhos.", pausa de 3 s: nenhuma camada posta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha quer também uma vela mais fina: uma forma de pirâmide com base de seis por dois centímetros e a mesma altura, nove. [engaging, energetic, conversational voice] O Dedé recalculou do começo: doze vezes nove dá cento e oito, dividido por três, trinta e seis. A Debinha partiu da mesma vela de setenta e dois e olhou a razão: a base caiu pela metade e a altura não mudou, então o volume cai pela metade. [curious] Os dois acharam trinta e seis. Quando a razão da Debinha vale? [short pause] [pleased, lively voice] Com a altura fixa, o volume é proporcional à área da base: se a base fica k vezes maior, o volume também. A conta do Dedé serve para qualquer base e qualquer altura; a razão da Debinha vale quando a altura não muda, e diz o resultado antes da conta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: montar o prisma, encher com a pirâmide e achar o volume. [engaging, energetic, conversational voice] O prisma tem base sessenta e três e altura dois, e a pirâmide ao lado tem a mesma base e a mesma altura. [curious] Antes de montar, aposte: uma camada do prisma tem sessenta e três cubinhos. A pirâmide vai ter mais ou menos que uma camada? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Monte o prisma de base 63 e altura 2, uma camada por vez. Rever: “No vídeo: o volume da pirâmide é a área da base vezes a altura, dividido por três.”
2. **Agora outro caso:** Agora a base é 9 × 3 = 27, e a altura é 2. Monte o prisma. Rever: “No vídeo: com a altura fixa, o volume é proporcional à área da base.”

**Verificação da apostila:** Uma pirâmide tem área da base 48 e altura 2. Qual é seu volume? Referência para quem acompanha: V=Ab×h/3=48×2/3=32.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o pote com o dobro da largura

**Clipe:** `video-18-conferir`

**Na tela:** No "Na barraca de pipoca do grêmio, o pote pequeno é uma caixa de base dez por oito centímetros e altura doze.", barraca de pipoca; a caixa pequena com “10 × 8, altura 12”; na prateleira, caixas e copos redondos de vários tamanhos; Dedé com a régua, Debinha na pipoqueira. Helena à esquerda. No "Meu plano: dobrar a largura do pote e levar o dobro de pipoca.", Dedé fala, medindo a caixa pequena com a régua; nada mais se mexe. No "Ele escreveu quatro linhas: o pote pequeno leva novecentos e sessenta centímetros cúbicos; com a largura dobrada, leva mil novecentos e vinte; é o dobro; logo, todo pote com o dobro da largura leva o dobro.", o argumento do Dedé em linhas numeradas: 1. “10 · 8 · 12 = 960.” 2. “20 · 8 · 12 = 1920.” 3. “1920 = 2 · 960.” 4. “Logo, todo pote com o dobro da largura leva o dobro.”. No "Que pote da prateleira derruba a linha quatro?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "O copo redondo: com a largura dobrada, o raio dobra, e a área do círculo da base fica quatro vezes maior, porque cresce nas duas direções.", dois copos redondos de mesma altura, de raio r e 2r; as bases, πr² e 4πr², com “× 4”; a linha 2 ganha contorno e “profundidade igual?” ao lado. No "O volume de um prisma ou de um cilindro é a área da base vezes a altura.", embaixo das linhas, V = A_b · h; “vale se: a área da base dobra e h fica igual”. No "O Dedé reescreveu a linha quatro: se só a largura dobra, com a profundidade e a altura iguais, o pote leva o dobro.", o Dedé troca a linha 4 pela frase nova; a caixa grande, 20 × 8 × 12, ao lado da pequena. No "Diga em voz alta a condição que faltava e quanto leva o copo redondo de raio dobrado.", pausa de 3 s: o argumento corrigido parado, com a caixa grande e o copo de raio dobrado lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na barraca de pipoca do grêmio, o pote pequeno é uma caixa de base dez por oito centímetros e altura doze. [confident, clear, unhurried voice] Meu plano: dobrar a largura do pote e levar o dobro de pipoca. [thoughtful] Ele escreveu quatro linhas: o pote pequeno leva novecentos e sessenta centímetros cúbicos; com a largura dobrada, leva mil novecentos e vinte; é o dobro; logo, todo pote com o dobro da largura leva o dobro. [curious] Que pote da prateleira derruba a linha quatro? [short pause] [reassuring, encouraging voice] O copo redondo: com a largura dobrada, o raio dobra, e a área do círculo da base fica quatro vezes maior, porque cresce nas duas direções. Com a mesma altura, ele leva quatro vezes mais. A linha dois dobrou a largura e deixou, sem dizer, a profundidade igual. [confident, clear, unhurried voice] O volume de um prisma ou de um cilindro é a área da base vezes a altura. Ele dobra quando a área da base dobra e a altura fica igual, e dobrar só a largura dobra a área se a outra medida da base não muda. [pleased, lively voice] O Dedé reescreveu a linha quatro: se só a largura dobra, com a profundidade e a altura iguais, o pote leva o dobro. [upbeat, encouraging voice] Diga em voz alta a condição que faltava e quanto leva o copo redondo de raio dobrado. [short pause] Quando terminar, clique em Concluir aula.
```
