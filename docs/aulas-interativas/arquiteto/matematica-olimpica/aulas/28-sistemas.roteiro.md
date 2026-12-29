# Aula 28 · Duas condições precisam valer ao mesmo tempo

**Objetivo observável:** Resolver duas relações ao mesmo tempo tirando uma da outra para isolar um preço, achar o outro e conferir o mesmo par nas duas relações.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-28.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Suco e pão de queijo

**Clipe:** `video-28-ideia`

**Na tela:** No "Na cantina, a Debinha pagou dezenove reais por dois sucos e um pão de queijo.", cantina; no balcão, a bandeja da Debinha com dois sucos e um pão de queijo e a do Dedé com um suco e um pão de queijo; acima, “R$ 19” e “R$ 12”. Helena à esquerda. No "Dezenove dividido por três: uns seis reais cada coisa.", Debinha fala, com a bandeja no balcão; na área Hipótese do quadro de investigação: 19 ÷ 3 ≈ 6 por item; nada mais se mexe. No "Esse chute pode estar certo?", pausa de 3 s: nada se mexe; a área Teste, vazia, pulsa. No "Seis mais seis mais seis dá dezoito, e não dezenove.", na área Teste: 6 + 6 + 6 = 18 ≠ 19, com um x vermelho; o suco e o pão de queijo aparecem em tamanhos diferentes. No "Em equações: dois esse mais pê é igual a dezenove, e esse mais pê é igual a doze.", as duas compras viram 2s + p = 19 e s + p = 12, com “s: o suco” e “p: o pão de queijo” embaixo das letras. No "Repare: a compra da Debinha é a do Dedé com mais um suco.", a bandeja do Dedé desce sobre a da Debinha; o suco e o pão de queijo iguais se apagam e sobra um suco; embaixo, (2s + p) − (s + p) = s = 7. No "Daí o pão de queijo custa doze menos sete, cinco reais.", na área Teste: p = 12 − 7 = 5; depois 2 · 7 + 5 = 19 e 7 + 5 = 12, os dois com visto verde. No "Explique em voz alta por que tirar uma compra da outra deixa só um suco.", pausa de 3 s: volta às duas bandejas e ao quadro de investigação completo, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na cantina, a Debinha pagou dezenove reais por dois sucos e um pão de queijo. O Dedé pagou doze reais por um suco e um pão de queijo. [confident, clear, unhurried voice] Dezenove dividido por três: uns seis reais cada coisa. [curious] Esse chute pode estar certo? [short pause] [confident, clear, unhurried voice] Seis mais seis mais seis dá dezoito, e não dezenove. E dividir por três supõe três preços iguais, mas suco e pão de queijo custam diferente. Em equações: dois esse mais pê é igual a dezenove, e esse mais pê é igual a doze. Esse é o preço do suco, e pê, o do pão de queijo. [interested, animated voice] Repare: a compra da Debinha é a do Dedé com mais um suco. Tirando uma relação da outra, a parte igual some: sobra um suco, de dezenove menos doze, sete reais. [confident, clear, unhurried voice] Daí o pão de queijo custa doze menos sete, cinco reais. Conferindo nas duas: catorze mais cinco dá dezenove, e sete mais cinco dá doze. [upbeat, encouraging voice] Explique em voz alta por que tirar uma compra da outra deixa só um suco. [short pause] Os itens comuns se cancelam. Sobra o suco extra.
```

## Parte 2 · Uma relação só não decide

**Clipe:** `video-28-aplicar`

**Na tela:** No "O grêmio encomendou camisetas e bonés.", sala do grêmio; sobre a mesa, uma camiseta e um boné com o logotipo da turma e um cartaz com “2 camisetas + 1 boné = R$ 100” e “1 camiseta + 1 boné = R$ 65”; Dedé e Debinha de uniforme. Helena à esquerda. No "A Debinha listou pares que servem na primeira relação: camiseta quarenta e boné vinte, camiseta trinta e cinco e boné trinta, camiseta trinta e boné quarenta.", na metade esquerda, a tabela da Debinha: (40, 20), (35, 30), (30, 40), cada linha com “= 100” verde. No "Os três pares dão cem na primeira.", pausa de 3 s: nada se mexe; a coluna “2ª relação”, vazia, pulsa. No "Só camiseta trinta e cinco e boné trinta, que somam sessenta e cinco.", na coluna da 2ª relação: 60 ✗, 65 ✓, 70 ✗. No "O Dedé tirou uma relação da outra: cem menos sessenta e cinco, trinta e cinco reais a camiseta, direto.", na metade direita, na mesma altura: (2c + b) − (c + b) = c = 100 − 65 = 35. No "Um colega escreveu em linhas: um, duas camisetas e um boné custam cem.", a solução em três linhas numeradas: “1. 2 camisetas + 1 boné = 100.”, “2. Testei 40 e 20: 40 + 40 + 20 = 100.”, “3. Então o par serve.”. No "Qual linha não passa no critério de conferir o mesmo par nas duas relações?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; ao lado, 40 + 20 = 60 ≠ 65; embaixo das duas metades, “uma parte igual nas duas”. No "Agora é a sua vez, com ingressos.", fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a 2ª da 1ª”, “Achar o inteiro”, “Achar o reduzido”. No "Dois inteiros e um reduzido custam vinte e oito, e um inteiro e um reduzido custam dezessete.", visual do jogo: a 1ª barra (inteiro, inteiro, reduzido) com 28 e a 2ª barra (inteiro, reduzido) com 17, em escala, aparecendo quando faladas. No "Antes de mexer nas barras, aposte: tirando a segunda barra da primeira, o que sobra?", pausa de 3 s: as barras continuam inteiras.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio encomendou camisetas e bonés. Duas camisetas e um boné custam cem reais, e uma camiseta e um boné custam sessenta e cinco. [engaging, energetic, conversational voice] A Debinha listou pares que servem na primeira relação: camiseta quarenta e boné vinte, camiseta trinta e cinco e boné trinta, camiseta trinta e boné quarenta. [curious] Os três pares dão cem na primeira. Qual deles serve também na segunda? [short pause] [confident, clear, unhurried voice] Só camiseta trinta e cinco e boné trinta, que somam sessenta e cinco. A primeira relação sozinha tem muitos pares; a segunda escolhe um. [engaging, energetic, conversational voice] O Dedé tirou uma relação da outra: cem menos sessenta e cinco, trinta e cinco reais a camiseta, direto. Um colega escreveu em linhas: um, duas camisetas e um boné custam cem. Dois, testei quarenta e vinte, e deu cem. Três, então o par serve. [curious] Qual linha não passa no critério de conferir o mesmo par nas duas relações? [short pause] [reassuring, encouraging voice] A linha três. Na segunda, quarenta mais vinte dá sessenta, e não sessenta e cinco. A subtração do Dedé chega direto, e vale quando as duas compras têm uma parte igual para sumir. [upbeat, encouraging voice] Agora é a sua vez, com ingressos. O plano tem três passos: tirar a segunda da primeira, achar o inteiro e achar o reduzido. [engaging, energetic, conversational voice] Dois inteiros e um reduzido custam vinte e oito, e um inteiro e um reduzido custam dezessete. [curious] Antes de mexer nas barras, aposte: tirando a segunda barra da primeira, o que sobra? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** 2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª. Rever: “No vídeo: tirando uma relação da outra, a parte igual some.”
2. **Agora outro caso:** Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços. Rever: “No vídeo: a primeira relação sozinha tem muitos pares; a segunda escolhe um.”

**Verificação da apostila:** Dois ingressos inteiros e um reduzido custam 28. Um inteiro e um reduzido custam 17. Quanto custa o inteiro? Referência para quem acompanha: Subtraia as duas relações: resta um ingresso inteiro, de valor 11.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
