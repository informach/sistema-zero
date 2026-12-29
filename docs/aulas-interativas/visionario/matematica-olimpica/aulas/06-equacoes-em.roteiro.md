# Aula 6 · Equações, restrições e soluções que precisam voltar ao início

**Objetivo observável:** Escrever x + y = S e x − y = D a partir de um problema, somar as equações para obter x = (S + D)/2 e y = (S − D)/2, dizer quando os dois números saem inteiros (S e D com a mesma paridade) e voltar ao enunciado para descartar a solução que cumpre as equações e fere uma restrição do contexto.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-06.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Os cristais dos dois baús

**Clipe:** `video-6-ideia`

**Na tela:** No "O Dedé está montando uma fase do jogo que ele publica no Estúdio: dois baús guardam quinze cristais, e o baú dourado tem três a mais que o prateado.", quarto do Dedé; ele à escrivaninha com o editor do jogo aberto; na tela, um baú dourado e um prateado e o texto “15 cristais; o dourado tem 3 a mais”. Helena à esquerda. No "Quantos cristais vão em cada baú?", pausa de 3 s: os dois baús, cada um com um ponto de interrogação. No "Ele testou pares que somam quinze: oito e sete têm diferença um; nove e seis, diferença três.", uma tabela de pares que somam 15: 8 e 7 com diferença 1; 9 e 6 com diferença 3, aceso. No "Para valer em qualquer fase, ele escreveu: x mais y igual a S, e x menos y igual a D.", no quadro branco: x + y = S e x − y = D; embaixo de cada letra, o nome escrito: “dourado”, “prateado”, “soma”, “diferença”. No "Somar as duas equações cancela o y e deixa duas vezes x.", as duas equações uma sobre a outra; +y e −y se riscam; embaixo, 2x = S + D, x = (S + D)/2 e y = (S − D)/2. No "Com quinze e três, x é dezoito sobre dois, nove, e y é seis.", embaixo das fórmulas: x = 18/2 = 9 e y = 6; ao lado, “um par só”. No "Mas cristal não se parte.", Helena de frente; ao lado dela, x = 19/2 = 9,5 riscado e, embaixo, “S + D par”. No "Escolha uma soma e uma diferença e diga em voz alta, antes de calcular, se os cristais saem inteiros.", pausa de 3 s: volta ao quadro com as duas fórmulas, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está montando uma fase do jogo que ele publica no Estúdio: dois baús guardam quinze cristais, e o baú dourado tem três a mais que o prateado. [curious] Quantos cristais vão em cada baú? [short pause] [engaging, energetic, conversational voice] Ele testou pares que somam quinze: oito e sete têm diferença um; nove e seis, diferença três. Achou, mas por tentativa. [confident, clear, unhurried voice] Para valer em qualquer fase, ele escreveu: x mais y igual a S, e x menos y igual a D. O x é o baú dourado, o y é o prateado, o S é a soma e o D é a diferença. Somar as duas equações cancela o y e deixa duas vezes x. Então x é S mais D sobre dois, e y é S menos D sobre dois. [pleased, lively voice] Com quinze e três, x é dezoito sobre dois, nove, e y é seis. E a conta mostra mais: as equações não deixam outro par, porque x e y saem delas sem escolha. [thoughtful] Mas cristal não se parte. Com soma quinze e diferença quatro, x daria dezenove sobre dois, nove e meio. Para os cristais saírem inteiros, S mais D precisa ser par. [upbeat, encouraging voice] Escolha uma soma e uma diferença e diga em voz alta, antes de calcular, se os cristais saem inteiros. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A raiz que não volta

**Clipe:** `video-6-ideia-1`

**Na tela:** No "No treino da OBMEP, a dupla recebeu uma equação: a raiz quadrada de x mais seis é igual a x.", bancada de projeto; Dedé e Debinha nas banquetas, com a folha do treino: √(x + 6) = x. Helena à esquerda. No "O Dedé elevou os dois lados ao quadrado: x mais seis igual a x ao quadrado.", na metade esquerda: x + 6 = x², x² − x − 6 = 0, (x − 3)(x + 2) = 0, x = 3 ou x = −2. No "A Debinha começou pelo enunciado: uma raiz quadrada nunca é negativa, então x precisa ser maior ou igual a zero.", na metade direita, na mesma altura: “x ≥ 0” no alto; o gráfico de y = √(x + 6) e de y = x, com um cruzamento só. No "Os dois métodos concordam?", pausa de 3 s: as duas metades paradas, lado a lado. No "No quadro de fronteira, a ideia do Dedé vira uma afirmação: elevar os dois lados ao quadrado não muda as soluções.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Elevar ao quadrado não muda as soluções.”. No "Com três, a raiz de nove é três: confirma.", na área Casos: “x = 3: √9 = 3” com um visto verde; “x = −2: √4 = 2 ≠ −2” com um x vermelho. No "Menos dois cai.", na área Condição: “os dois lados com o mesmo sinal: x ≥ 0”. No "A álgebra do Dedé acha os candidatos depressa e serve para muitas equações.", embaixo da metade esquerda, “Acha candidatos”; embaixo da direita, “Restrição antes, conferência depois”; uma seta de cada metade volta à folha √(x + 6) = x. No "Agora é a sua vez, com pares de números.", fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Testar os pares”, “Voltar ao enunciado”, “Só um par?”. No "Os pares da tabela somam sete, e a diferença pedida é cinco.", visual do jogo: a tabela dos pares que somam 7 (4 e 3, 5 e 2, 6 e 1, 7 e 0), sem nenhuma diferença à mostra, e o gráfico com a linha tracejada no 5. No "Antes de testar, aposte: quantos pares somam sete e têm diferença cinco?", pausa de 3 s: nenhum par aceso.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino da OBMEP, a dupla recebeu uma equação: a raiz quadrada de x mais seis é igual a x. [engaging, energetic, conversational voice] O Dedé elevou os dois lados ao quadrado: x mais seis igual a x ao quadrado. Fatorou e achou dois candidatos, três e menos dois. A Debinha começou pelo enunciado: uma raiz quadrada nunca é negativa, então x precisa ser maior ou igual a zero. Depois desenhou as duas curvas. [curious] Os dois métodos concordam? [short pause] [thoughtful] No quadro de fronteira, a ideia do Dedé vira uma afirmação: elevar os dois lados ao quadrado não muda as soluções. [confident, clear, unhurried voice] Com três, a raiz de nove é três: confirma. Com menos dois, a raiz de quatro é dois, e o lado direito é menos dois. [pleased, lively voice] Menos dois cai. Dois e menos dois têm o mesmo quadrado, e por isso elevar ao quadrado pode criar candidatos. A afirmação só vale quando os dois lados têm o mesmo sinal, aqui com x maior ou igual a zero. A álgebra do Dedé acha os candidatos depressa e serve para muitas equações. O gráfico mostra quantas soluções existem, mas não dá o valor exato. O que generaliza é o hábito da Debinha: escrever a restrição antes, porque a resposta das equações ainda precisa voltar ao enunciado. [upbeat, encouraging voice] Agora é a sua vez, com pares de números. O plano tem três passos: testar os pares, voltar ao enunciado e perguntar se só um par serve. [engaging, energetic, conversational voice] Os pares da tabela somam sete, e a diferença pedida é cinco. [curious] Antes de testar, aposte: quantos pares somam sete e têm diferença cinco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Estes pares somam 7. Toque num par para testar a diferença. Rever: “No vídeo: somar as duas equações cancela o y e deixa duas vezes x.”
2. **Agora outro caso:** Agora os pares somam 5 e a diferença é 3. Teste os pares. Rever: “No vídeo: a resposta das equações ainda precisa voltar ao enunciado.”

**Verificação da apostila:** Dois números somam 8; a diferença entre o maior e o menor é 0. Qual é o maior? Referência para quem acompanha: Somando as equações, duas vezes o maior é 8; maior=4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o placar que não existe

**Clipe:** `video-6-conferir`

**Na tela:** No "Na gincana do grêmio, o Dedé confere as súmulas: as duas equipes somam S pontos, e a vencedora fez D pontos a mais.", sala do Ensino Médio; Dedé de uniforme com uma pilha de súmulas na carteira; Debinha ao lado. Helena à esquerda. No "Ele escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. x + y = S e x − y = D. 2. x = (S + D)/2 e y = (S − D)/2. 3. S e D pares: x e y inteiros. 4. Logo, para S e D pares, existe um placar. No "Que súmula derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "Uma súmula com S igual a quatro e D igual a dez.", ao lado das linhas: S = 4, D = 10, x = 7, y = −3; o −3 ganha contorno vermelho. No "As linhas um a três estão certas.", a linha 4 ganha contorno; ao lado, “y ≥ 0 exige D ≤ S”. No "O Dedé reescreveu a linha quatro: para S e D pares, com D menor ou igual a S, existe um placar.", Dedé risca a linha 4 e escreve “4. Para S e D pares, com D ≤ S, existe um placar.”; Debinha confere. No "Diga em voz alta as duas condições que fazem uma súmula de soma e diferença ter placar, e por que cada uma é necessária.", pausa de 3 s: a cena parada na prova corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na gincana do grêmio, o Dedé confere as súmulas: as duas equipes somam S pontos, e a vencedora fez D pontos a mais. [engaging, energetic, conversational voice] Ele escreveu a prova em linhas. Linha um: x mais y igual a S, e x menos y igual a D. Linha dois: somando, x é S mais D sobre dois, e y é S menos D sobre dois. Linha três: S e D são pares, então x e y são inteiros. Linha quatro: logo, para quaisquer S e D pares, a súmula tem um placar possível. [curious] Que súmula derruba a linha quatro? [short pause] [reassuring, encouraging voice] Uma súmula com S igual a quatro e D igual a dez. As contas andam: x é sete e y é menos três. Mas nenhuma equipe faz menos três pontos. [thoughtful] As linhas um a três estão certas. A linha quatro usou, sem dizer, que y não fica negativo. Isso só vale quando D é menor ou igual a S, porque os pontos da outra equipe são S menos D sobre dois. [pleased, lively voice] O Dedé reescreveu a linha quatro: para S e D pares, com D menor ou igual a S, existe um placar. O domínio são os placares de pontos inteiros e não negativos. [upbeat, encouraging voice] Diga em voz alta as duas condições que fazem uma súmula de soma e diferença ter placar, e por que cada uma é necessária. [short pause] Quando terminar, clique em Concluir aula.
```
