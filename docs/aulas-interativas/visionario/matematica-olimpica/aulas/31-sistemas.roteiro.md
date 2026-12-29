# Aula 31 · Duas condições precisam valer ao mesmo tempo

**Objetivo observável:** Escrever duas condições sobre dois preços como duas equações, subtrair uma da outra para eliminar uma incógnita, conferir o par nas duas e explicar, pelas duas retas do plano, por que só o ponto comum resolve e quando a subtração não deixa uma incógnita só.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-31.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O lanche da festa do grêmio

**Clipe:** `video-31-ideia`

**Na tela:** No "Na festa do grêmio, o Dedé pagou vinte e seis reais por três salgados e um suco.", bancada de projeto; Dedé e Debinha com duas notas do lanche na mesa: 3 salgados e 1 suco, R$ 26; 1 salgado e 1 suco, R$ 14. Helena à esquerda. No "Vou testando pares de preços até servir nas duas notas.", Debinha fala, com as duas notas fiscais na mão; nada mais se mexe. No "Quatro e dez servem na nota dela, mas na do Dedé dariam vinte e dois.", ao lado das notas, o par (4, 10): na nota da Debinha 4 + 10 = 14 com um visto; na do Dedé, 3 × 4 + 10 = 22 riscado. No "Escreva x para o preço do salgado e y para o do suco.", embaixo das notas: 3x + y = 26 e x + y = 14; sob o x, “salgado”; sob o y, “suco”. No "Subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual.", as duas barras em escala: a 2ª sai de dentro da 1ª; sobra 2x = 12; embaixo, x = 6 e y = 8. No "A conferência fecha o argumento: dezoito mais oito dá vinte e seis, e seis mais oito, catorze.", ao lado das notas, 3 × 6 + 8 = 26 e 6 + 8 = 14, cada um com um visto. No "Subtrair uma equação da outra sempre faz sumir uma incógnita?", pausa de 3 s: quadro de fronteira: em Afirmação, “Subtrair uma da outra sempre deixa uma incógnita só”; Casos e Condição vazios. No "Com as notas da festa, sim: o y estava uma vez em cada uma.", em Casos, o caso da festa com um visto e o caso 3x + y = 26, x + 2y = 17 com 2x − y = 9 e um x vermelho. No "A condição: uma incógnita precisa aparecer o mesmo número de vezes nas duas equações.", em Condição: “a mesma quantidade de y nas duas”. No "Diga em voz alta o que sumiu na subtração das notas da festa, e por que a igualdade continua valendo.", pausa de 3 s: volta à bancada com as barras, as equações e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na festa do grêmio, o Dedé pagou vinte e seis reais por três salgados e um suco. A Debinha pagou catorze por um salgado e um suco. [confident, clear, unhurried voice] Vou testando pares de preços até servir nas duas notas. [engaging, energetic, conversational voice] Quatro e dez servem na nota dela, mas na do Dedé dariam vinte e dois. [confident, clear, unhurried voice] Escreva x para o preço do salgado e y para o do suco. As notas viram três x mais y igual a vinte e seis, e x mais y igual a catorze. [pleased, lively voice] Subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual. Sobra dois x igual a doze: o salgado custa seis, e o suco, oito. [confident, clear, unhurried voice] A conferência fecha o argumento: dezoito mais oito dá vinte e seis, e seis mais oito, catorze. O mesmo par vale nas duas. [curious] Subtrair uma equação da outra sempre faz sumir uma incógnita? [short pause] [thoughtful] Com as notas da festa, sim: o y estava uma vez em cada uma. Mas com três x mais y igual a vinte e seis e x mais dois y igual a dezessete, sobra dois x menos y igual a nove, e as duas incógnitas continuam. [pleased, lively voice] A condição: uma incógnita precisa aparecer o mesmo número de vezes nas duas equações. Se não aparece, antes se multiplica uma delas. [upbeat, encouraging voice] Diga em voz alta o que sumiu na subtração das notas da festa, e por que a igualdade continua valendo. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Substituir ou desenhar as retas

**Clipe:** `video-31-aplicar`

**Na tela:** No "Na cantina, dois pães de queijo e um suco custam onze reais.", sala da 2ª série; Dedé e Debinha de uniforme com o cardápio da cantina na carteira. Helena à esquerda. No "A Debinha substituiu: da segunda equação, y é sete menos x; na primeira, dois x mais sete menos x dá onze, e x é quatro.", na metade esquerda, a substituição em linhas: y = 7 − x; 2x + 7 − x = 11; x = 4; y = 3. No "O Dedé desenhou as duas equações no plano: cada uma é uma reta, e as duas se cruzam no ponto quatro, três.", na metade direita, na mesma altura, o plano cartesiano com as retas x + y = 7 e 2x + y = 11 se cruzando no ponto (4, 3). No "As duas chegam ao mesmo par.", pausa de 3 s: as duas metades paradas, lado a lado. No "A substituição dá o número exato, mesmo com preços quebrados.", embaixo das linhas, o rótulo “O número exato”; embaixo do plano, “Quantos pares existem”; o ponto (4, 3) pisca nas duas retas. No "Agora é a sua vez, com as barras.", fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a 2ª da 1ª”, “Achar o inteiro”, “Achar o reduzido”. No "Dois inteiros e um reduzido custam sessenta e três.", visual do jogo: as duas barras inteiras, a 1ª com 63 e a 2ª com 39, uma embaixo da outra. No "Antes de tirar, aposte: se os três custassem igual, seriam vinte e um cada.", pausa de 3 s: nenhuma barra se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na cantina, dois pães de queijo e um suco custam onze reais. Um pão de queijo e um suco custam sete. [engaging, energetic, conversational voice] A Debinha substituiu: da segunda equação, y é sete menos x; na primeira, dois x mais sete menos x dá onze, e x é quatro. O Dedé desenhou as duas equações no plano: cada uma é uma reta, e as duas se cruzam no ponto quatro, três. [curious] As duas chegam ao mesmo par. O que cada uma mostra que a outra esconde? [short pause] [pleased, lively voice] A substituição dá o número exato, mesmo com preços quebrados. As retas mostram por que o par certo precisa valer nas duas equações ao mesmo tempo: é o único ponto que está nas duas. E mostram quantos pares existem antes de qualquer conta. [upbeat, encouraging voice] Agora é a sua vez, com as barras. O plano tem três passos: tirar a segunda da primeira, achar o inteiro e achar o reduzido. [engaging, energetic, conversational voice] Dois inteiros e um reduzido custam sessenta e três. Um inteiro e um reduzido custam trinta e nove. [curious] Antes de tirar, aposte: se os três custassem igual, seriam vinte e um cada. O inteiro custa mais que vinte e um? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** 2 inteiros e 1 reduzido custam 63; 1 inteiro e 1 reduzido, 39. Leve a 2ª barra até a 1ª. Rever: “No vídeo: subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual.”
2. **Agora outro caso:** Agora 73 e 46. Tire a 2ª da 1ª e ache os dois preços. Rever: “No vídeo: o par certo precisa valer nas duas equações ao mesmo tempo.”

**Verificação da apostila:** Dois ingressos inteiros e um reduzido custam 28. Um inteiro e um reduzido custam 17. Quanto custa o inteiro? Referência para quem acompanha: Subtraia as duas relações: resta um ingresso inteiro, de valor 11.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
