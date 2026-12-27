# Aula 14 · Códigos e números escondidos

**Objetivo observável:** Descobrir o número de cada símbolo começando pela pista mais simples e conferindo nas outras.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-14.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um desenho, um número

**Clipe:** `video-14-ideia`

**Na tela:** No "Oi!", Helena cumprimenta no centro. Abre o plano para Dedé e o bilhete. No "O bilhete diz: coração, mais coração, mais dois, dá dez.", o bilhete em close: dois corações, o número 2 e o 10, com bolinhas desenhadas embaixo de cada parte. No "Quanto vale um coração?", pausa de 3 s: nada se mexe. No "Olha as dez bolinhas.", o 2 e duas bolinhas do 10 somem juntos; fica 8 do outro lado. No "Como os corações são iguais, eu divido as oito bolinhas em dois grupos iguais.", as oito bolinhas se separam em dois grupos de quatro, um embaixo de cada coração. No "O coração vale quatro, e vale quatro em qualquer lugar do bilhete.", um 4 aparece dentro de cada coração. No "Vamos conferir?", recompor quatro, quatro e duas bolinhas na conta original. No "Mostre nos dedos quanto vale um coração.", pausa de 3 s: volta ao bilhete; os corações pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Vem ver o bilhete secreto que o Dedé achou! Nele, cada desenho esconde um número. [engaging, energetic, conversational voice] O bilhete diz: coração, mais coração, mais dois, dá dez. [curious] Quanto vale um coração? [short pause] [engaging, energetic, conversational voice] Olha as dez bolinhas. Duas são as que aparecem depois dos corações. Primeiro eu tiro o dois dos dois lados. Sobram oito bolinhas para os dois corações. [confident, clear, unhurried voice] Como os corações são iguais, eu divido as oito bolinhas em dois grupos iguais. Quatro aqui e quatro ali. [pleased, lively voice] O coração vale quatro, e vale quatro em qualquer lugar do bilhete. [engaging, energetic, conversational voice] Vamos conferir? Quatro mais quatro dá oito. Com as duas bolinhas de volta, dá dez! [upbeat, encouraging voice] Mostre nos dedos quanto vale um coração. [short pause] Quatro! Cada coração vale quatro.
```

## Parte 2 · Comece pela pista mais simples

**Clipe:** `video-14-aplicar`

**Na tela:** No "Num código, o mesmo desenho vale sempre o mesmo número.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A Debinha recebeu outro código, com duas pistas.", Debinha no quarto com um bilhete de duas linhas. Helena à esquerda. No "Oba, mais um código para eu descobrir!", Debinha fala ao lado do bilhete. No "Primeira pista: sol mais sol dá oito.", as duas pistas aparecem no bilhete, uma de cada vez. No "Por qual pista dá para começar?", pausa de 3 s: nada se mexe. No "Pela que só tem um tipo de desenho.", a primeira pista ganha contorno; um 4 aparece em cada sol. No "Agora a segunda pista: o sol vale quatro.", o 4 do sol desce para a segunda pista; três bolinhas aparecem embaixo da nuvem, uma a cada número. No "Vamos conferir a segunda pista?", as duas pistas com os números dentro dos desenhos. No "Comece pela pista mais simples e leve o que descobriu para as outras.", o bilhete parado. No "Agora é a sua vez, numa balança.", fusão para o palco do jogo da aula 14: a balança com duas peças iguais e seis cubinhos de um lado e dezesseis do outro. No "Toque num cubinho amarelo do lado das peças roxas.", um cubinho sai de cada lado. A balança inclina e volta ao equilíbrio. No "Continue tirando um de cada lado, até ficarem só as duas peças roxas desse lado. Quantos cubinhos sobraram do outro lado?", pausa de 3 s: retirar os outros cinco pares. Esperar com dez cubinhos visíveis. No "Dez!", mostrar as opções abaixo da balança e realçar uma única peça roxa. No "Na outra rodada, a estrela esconde um número e a lua esconde outro.", contorno nas duas estrelas e depois na lua. Mostrar os cartões na base. No "No desafio das compras, um caderno e um lápis custam nove reais. Um caderno e três lápis custam quinze reais. Compare as duas compras. O que veio a mais na segunda?", pausa de 3 s: duas compras alinhadas. Aguardar a comparação. No "Dois lápis a mais!", destacar os dois lápis extras e os dois preços. No "Toque no lápis e depois no preço dele.", indicar os objetos, os preços e o botão no rodapé, sem marcar resultados. No "No fim, a compra muda! Agora são dois cadernos e um lápis. Qual preço vai entrar duas vezes?", pausa de 3 s: dois cadernos e um lápis sem valores marcados.

**Fala para ElevenLabs:**

```text
[thoughtful] Num código, o mesmo desenho vale sempre o mesmo número. [upbeat, welcoming voice] A Debinha recebeu outro código, com duas pistas. [interested, animated voice] Oba, mais um código para eu descobrir! [engaging, energetic, conversational voice] Primeira pista: sol mais sol dá oito. Segunda pista: sol mais nuvem dá sete. [curious] Por qual pista dá para começar? [short pause] [engaging, energetic, conversational voice] Pela que só tem um tipo de desenho. Dois sóis iguais dão oito, então o sol vale quatro. [confident, clear, unhurried voice] Agora a segunda pista: o sol vale quatro. Quatro mais quanto dá sete? Cinco, seis, sete: a nuvem vale três. [pleased, lively voice] Vamos conferir a segunda pista? Quatro mais três dá sete! [engaging, energetic, conversational voice] Comece pela pista mais simples e leve o que descobriu para as outras. [upbeat, encouraging voice] Agora é a sua vez, numa balança. As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos. [engaging, energetic, conversational voice] Toque num cubinho amarelo do lado das peças roxas. A balança inclinou! Agora toque num cubinho do outro lado. Viu como ela ficou reta outra vez? [curious] Continue tirando um de cada lado, até ficarem só as duas peças roxas desse lado. Quantos cubinhos sobraram do outro lado? [short pause] [confident, clear, unhurried voice] Dez! Esse é o peso das duas peças juntas. Divida os dez cubinhos em dois grupos iguais. Toque no cartão que mostra quanto vale uma peça só. [engaging, energetic, conversational voice] Na outra rodada, a estrela esconde um número e a lua esconde outro. Comece pelas duas estrelas que juntas valem doze. Toque no cartão que vale uma estrela. O número aparece em todas elas. Use a segunda pista e toque no valor da lua. [curious] No desafio das compras, um caderno e um lápis custam nove reais. Um caderno e três lápis custam quinze reais. Compare as duas compras. O que veio a mais na segunda? [short pause] [confident, clear, unhurried voice] Dois lápis a mais! Veja quanto o preço aumentou. Esse dinheiro a mais paga os dois lápis. Para descobrir o preço de um só, divida essa diferença em duas partes iguais. [upbeat, encouraging voice] Toque no lápis e depois no preço dele. Use a primeira compra para descobrir o preço do caderno. Toque no caderno e no preço dele. Toque em Conferir. [curious] No fim, a compra muda! Agora são dois cadernos e um lápis. Qual preço vai entrar duas vezes? [short pause] [upbeat, encouraging voice] O do caderno! Junte o preço de dois cadernos e o de um lápis e escolha o total.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.

1. **Como no vídeo:** Tire um cubinho de cada lado, até as peças ficarem sozinhas. Rever: “No vídeo: primeiro eu tiro o dois dos dois lados.”
2. **Agora outro caso:** Toque no valor de uma estrela. Depois, descubra o valor da lua. Rever: “No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.”
3. **Agora um desafio:** Compare as compras. Toque em cada objeto e depois no preço dele. Rever: “No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.”

**Verificação da apostila:** Num código, estrela mais estrela mais 6 dá 16. Quanto vale a estrela? Referência para quem acompanha: Tire o 6: sobram 10. Duas estrelas iguais que dão 10: 5 e 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
