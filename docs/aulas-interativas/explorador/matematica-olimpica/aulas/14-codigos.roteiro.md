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

**Na tela:** No "O Dedé achou um bilhete secreto.", Dedé com lupa e um bilhete na mão, no quarto. Helena à esquerda. No "O bilhete diz: coração, mais coração, mais dois, dá dez.", o bilhete em close: dois corações, o número 2 e o 10, com bolinhas desenhadas embaixo de cada parte. No "Quanto vale um coração?", pausa de 3 s: nada se mexe. No "Primeiro eu tiro o dois dos dois lados.", o 2 e duas bolinhas do 10 somem juntos; fica 8 do outro lado. No "Dois corações iguais que dão oito: quatro e quatro.", as oito bolinhas se separam em dois grupos de quatro, um embaixo de cada coração. No "O coração vale quatro, e vale quatro em qualquer lugar do bilhete.", um 4 aparece dentro de cada coração. No "É como um apelido: o desenho é o apelido de um número, e o apelido não muda no meio da conversa.", desenho de 2 a 3 s: um coração com um crachá escrito 4. No "Mostre nos dedos quanto vale um coração.", pausa de 3 s: volta ao bilhete; os corações pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé achou um bilhete secreto. Nele, cada desenho esconde um número. [engaging, energetic, conversational voice] O bilhete diz: coração, mais coração, mais dois, dá dez. [curious] Quanto vale um coração? [short pause] [engaging, energetic, conversational voice] Primeiro eu tiro o dois dos dois lados. Sobra: coração mais coração dá oito. [confident, clear, unhurried voice] Dois corações iguais que dão oito: quatro e quatro. [pleased, lively voice] O coração vale quatro, e vale quatro em qualquer lugar do bilhete. [engaging, energetic, conversational voice] É como um apelido: o desenho é o apelido de um número, e o apelido não muda no meio da conversa. [upbeat, encouraging voice] Mostre nos dedos quanto vale um coração. [short pause] Quatro! Cada coração vale quatro.
```

## Parte 2 · Comece pela pista mais simples

**Clipe:** `video-14-aplicar`

**Na tela:** No "Num código, o mesmo desenho vale sempre o mesmo número.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A Debinha recebeu outro código, com duas pistas.", Debinha no quarto com um bilhete de duas linhas. Helena à esquerda. No "Oba, mais um código para eu descobrir!", Debinha fala, segurando o bilhete com as duas mãos; nada mais se mexe. No "Primeira pista: sol mais sol dá oito.", as duas pistas aparecem no bilhete, uma de cada vez. No "Por qual pista dá para começar?", pausa de 3 s: nada se mexe. No "Pela que só tem um tipo de desenho.", a primeira pista ganha contorno; um 4 aparece em cada sol. No "Agora a segunda pista: o sol vale quatro.", o 4 do sol desce para a segunda pista; três bolinhas aparecem embaixo da nuvem, uma a cada número. No "O sol vale quatro e a nuvem vale três, nas duas pistas.", as duas pistas com os números dentro dos desenhos. No "Comece pela pista mais simples e leve o que descobriu para as outras.", o bilhete parado. No "Agora é a sua vez, numa balança.", fusão para o palco do jogo da aula 14: a balança com duas peças iguais e seis cubinhos de um lado e dezesseis do outro. No "Quanto vale cada peça?", pausa de 3 s: nenhum cubinho sai da balança.

**Fala para ElevenLabs:**

```text
[thoughtful] Num código, o mesmo desenho vale sempre o mesmo número. [upbeat, welcoming voice] A Debinha recebeu outro código, com duas pistas. [interested, animated voice] Oba, mais um código para eu descobrir! [engaging, energetic, conversational voice] Primeira pista: sol mais sol dá oito. Segunda pista: sol mais nuvem dá sete. [curious] Por qual pista dá para começar? [short pause] [engaging, energetic, conversational voice] Pela que só tem um tipo de desenho. Dois sóis iguais dão oito, então o sol vale quatro. [confident, clear, unhurried voice] Agora a segunda pista: o sol vale quatro. Quatro mais quanto dá sete? Cinco, seis, sete: a nuvem vale três. [pleased, lively voice] O sol vale quatro e a nuvem vale três, nas duas pistas. [engaging, energetic, conversational voice] Comece pela pista mais simples e leve o que descobriu para as outras. [upbeat, encouraging voice] Agora é a sua vez, numa balança. As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos. [curious] Quanto vale cada peça? [short pause] [upbeat, encouraging voice] Comece pelos seis cubinhos que você já conhece.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.

1. **Como no vídeo:** Tire um cubinho de cada lado, até as peças ficarem sozinhas. Rever: “No vídeo: primeiro eu tiro o dois dos dois lados.”
2. **Agora outro caso:** Cada símbolo esconde um número. Leve um cartão para a estrela. Rever: “No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.”
3. **Agora um desafio:** Quanto custa cada um? Leia as duas compras e leve cada coisa ao seu preço. Rever: “No vídeo: comece pela pista mais simples e leve o que descobriu para as outras.”

**Verificação da apostila:** Num código, estrela mais estrela mais 6 dá 16. Quanto vale a estrela? Referência para quem acompanha: Tire o 6: sobram 10. Duas estrelas iguais que dão 10: 5 e 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
