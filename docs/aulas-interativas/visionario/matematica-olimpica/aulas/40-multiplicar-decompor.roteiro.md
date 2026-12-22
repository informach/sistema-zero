# Aula 40 · Multiplicação pela decomposição dos fatores

**Objetivo observável:** Multiplicar dois números de dois algarismos cortando cada fator em dezenas e unidades, achar as quatro áreas e somá-las, justificando pela distributiva, (a + b)(c + d) = ac + ad + bc + bd, e reconhecer as áreas que um atalho deixa de fora.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-40.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · As áreas que faltaram

**Clipe:** `video-40-ideia`

**Na tela:** No "Na feira de ciências, a Debinha e o Dedé montam um painel de luzes com cinquenta e duas colunas e trinta e quatro linhas, e precisam saber quantas luzes comprar.", bancada de projeto; a planta do painel de luzes em papel quadriculado, 52 colunas por 34 linhas. Debinha com a calculadora fechada, Dedé com a planta. Helena à esquerda. No "E se eu multiplicar só dezena com dezena e unidade com unidade?", o Zappy flutua ao lado da planta; na planta, a conta 50 × 30 + 2 × 4 aparece em cinza. No "O retângulo responde.", a planta cortada em 50 | 2 e 30 | 4: quatro retângulos; os dos cantos (50 × 30 e 2 × 4) acendem; os dois do meio (2 × 30 e 50 × 4) ficam com contorno laranja e um ponto de interrogação. No "A Debinha escreveu o que o desenho mostra: a mais b, vezes c mais d, é igual a a c mais a d mais b c mais b d.", embaixo: (a + b)(c + d) = ac + ad + bc + bd; a legenda: a, b = partes do primeiro fator; c, d = partes do segundo; cada produto = um retângulo. No "Por que vale sempre: pela distributiva, a mais b vezes um número é a vezes ele, mais b vezes ele.", (a + b)(c + d) = a(c + d) + b(c + d) = ac + ad + bc + bd, linha a linha; ao lado, “a, b, c, d reais”. No "Que dois produtos o atalho esqueceu, e quanto eles valem juntos?", pausa de 3 s: os dois retângulos do meio piscam, sem número. No "Dois vezes trinta e cinquenta vezes quatro: duzentos e sessenta luzes que o atalho perdia.", os retângulos do meio ganham 60 e 200; a soma 1 500 + 60 + 200 + 8 = 1 768 aparece embaixo. No "No quadro de fronteira, o Dedé testou: multiplicar os dois fatores por dez multiplica o produto por dez.", quadro de fronteira. Afirmação: “Os dois fatores × 10, o produto × 10.” Casos: 520 × 34 = 10 × 1 768 (confirma); 520 × 340 = 100 × 1 768 (derruba, com contorno laranja); somar 10 a cada fator (nem testa). Condição: “só um fator é multiplicado por 10”. No "Explique em voz alta, com o painel, de onde vem cada um dos quatro produtos.", pausa de 3 s: volta à bancada com o retângulo das áreas e o quadro de fronteira completos, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, a Debinha e o Dedé montam um painel de luzes com cinquenta e duas colunas e trinta e quatro linhas, e precisam saber quantas luzes comprar. [curious] E se eu multiplicar só dezena com dezena e unidade com unidade? [reassuring, encouraging voice] Boa tentativa, Zappy. O retângulo responde. Cortando cinquenta e dois em cinquenta mais dois, e trinta e quatro em trinta mais quatro, o painel vira quatro retângulos, e essa conta só pegou os dois dos cantos. [confident, clear, unhurried voice] A Debinha escreveu o que o desenho mostra: a mais b, vezes c mais d, é igual a a c mais a d mais b c mais b d. O a e o b são as partes de um fator, o c e o d as do outro, e cada produto é a área de um pedaço. [thoughtful] Por que vale sempre: pela distributiva, a mais b vezes um número é a vezes ele, mais b vezes ele. Aplicada duas vezes, ela dá os quatro produtos sem desenho. O desenho pede medidas positivas; a conta vale para todos os números reais. [curious] Que dois produtos o atalho esqueceu, e quanto eles valem juntos? [short pause] [pleased, lively voice] Dois vezes trinta e cinquenta vezes quatro: duzentos e sessenta luzes que o atalho perdia. O painel tem mil setecentos e sessenta e oito. [thoughtful] No quadro de fronteira, o Dedé testou: multiplicar os dois fatores por dez multiplica o produto por dez. Um fator só confirma. Os dois derrubam: o painel teria cem vezes mais luzes. A condição que salva é só um fator mudar. [upbeat, encouraging voice] Explique em voz alta, com o painel, de onde vem cada um dos quatro produtos. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Duas linhas ou quatro áreas

**Clipe:** `video-40-aplicar`

**Na tela:** No "O Dedé ajuda a vender os ingressos do festival da escola: a arquibancada tem cinquenta e sete fileiras de trinta e quatro lugares.", quarto da Debinha; no notebook, o mapa da arquibancada: 57 fileiras de 34 lugares. Dedé senta na cama com o caderno; Debinha à escrivaninha. Helena à esquerda. No "O Dedé armou a conta em duas linhas: cinquenta e sete vezes quatro, depois cinquenta e sete vezes trinta, e somou: mil novecentos e trinta e oito.", metade esquerda: a conta armada 57 × 34, com as linhas 228 e 1 710 e a soma 1 938. No "A Debinha cortou os dois fatores em dezenas e unidades e fez as quatro áreas: cinquenta por trinta, mil e quinhentos; sete por trinta, duzentos e dez; cinquenta por quatro, duzentos; e sete por quatro, vinte e oito.", metade direita, o mesmo 57 × 34 de partida: o retângulo cortado em 50 | 7 e 30 | 4, com 1 500, 210, 200 e 28, que somam 1 938. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A conta do Dedé é mais curta: cada linha junta duas áreas.", embaixo do Dedé, o rótulo “Mais curta”; embaixo da Debinha, “Mostra cada produto”, e um retângulo com lados x + 3 e x + 5: x², 5x, 3x e 15. No "Agora é a sua vez.", fusão para o palco do jogo da aula 40; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Cortar os lados”, “Quatro áreas”, “Somar”. No "O retângulo mede quarenta e sete por vinte e três.", visual do jogo: o retângulo 47 por 23 com a malha fraca e os botões de corte de cada lado. No "Faça a sua aposta: quarenta e sete vezes vinte e três passa de mil?", pausa de 3 s: nenhum corte acontece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé ajuda a vender os ingressos do festival da escola: a arquibancada tem cinquenta e sete fileiras de trinta e quatro lugares. [confident, clear, unhurried voice] O Dedé armou a conta em duas linhas: cinquenta e sete vezes quatro, depois cinquenta e sete vezes trinta, e somou: mil novecentos e trinta e oito. [engaging, energetic, conversational voice] A Debinha cortou os dois fatores em dezenas e unidades e fez as quatro áreas: cinquenta por trinta, mil e quinhentos; sete por trinta, duzentos e dez; cinquenta por quatro, duzentos; e sete por quatro, vinte e oito. [curious] Os dois chegaram ao mesmo total. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A conta do Dedé é mais curta: cada linha junta duas áreas. As quatro áreas da Debinha mostram cada produto e valem até com letras: x mais três, vezes x mais cinco, é x ao quadrado, mais oito x, mais quinze. Corte cada fator em dezenas e unidades e some as quatro áreas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, cortar os lados; depois, as quatro áreas; e, por fim, somar. [engaging, energetic, conversational voice] O retângulo mede quarenta e sete por vinte e três. [curious] Faça a sua aposta: quarenta e sete vezes vinte e três passa de mil? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** O retângulo mede 47 por 23. Corte cada lado em dezenas e unidades. Rever: “No vídeo: a mais b, vezes c mais d, é igual a a c mais a d mais b c mais b d.”
2. **Agora outro caso:** Agora 39 por 28, sem nenhuma área pronta. Corte os lados. Rever: “No vídeo: corte cada fator em dezenas e unidades e some as quatro áreas.”

**Verificação da apostila:** Um retângulo mede 26 por 15. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas? Referência para quem acompanha: As parcelas são 200, 100, 60 e 30; a soma é 390.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
