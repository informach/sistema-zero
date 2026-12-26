# Aula 7 · Contar com organização

**Objetivo observável:** Montar todas as combinações numa tabela, linha por linha, e tirar só a que não vale.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-07.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um sabor de cada vez

**Clipe:** `video-7-ideia`

**Na tela:** No "Oi!", balcão da sorveteria com dois potes de sorvete e três potinhos de cobertura; Debinha olhando. Helena à esquerda. No "Com um sabor e uma cobertura, quantos sorvetes diferentes ela pode pedir?", pausa de 3 s: nada se mexe. No "Para não esquecer nenhum, eu escolho um sabor e testo cada cobertura.", uma tabela aparece: os sabores nas linhas, as coberturas nas colunas. No "Morango com granulado, morango com calda, morango com confete.", cada casa da linha do morango ganha um sorvete quando é falada. No "Só depois troco o sabor: chocolate com granulado, chocolate com calda, chocolate com confete.", a linha do chocolate se enche do mesmo jeito. No "Três, e mais três: seis sorvetes, e nenhum foi esquecido nem repetido.", as duas linhas cheias; o 6 aparece grande. No "É como combinar roupa: cada camiseta pode ir com cada bermuda.", desenho de 2 a 3 s: duas camisetas, três bermudas e linhas ligando cada camiseta a cada bermuda. No "Mostre nos dedos quantos sorvetes cada sabor ganhou.", pausa de 3 s: volta à tabela; a linha do morango pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Vem à sorveteria com a Debinha! Ela pode escolher morango ou chocolate. Por cima, vai granulado, calda ou confete. [curious] Com um sabor e uma cobertura, quantos sorvetes diferentes ela pode pedir? [short pause] [engaging, energetic, conversational voice] Para não esquecer nenhum, eu escolho um sabor e testo cada cobertura. [confident, clear, unhurried voice] Morango com granulado, morango com calda, morango com confete. Só depois troco o sabor: chocolate com granulado, chocolate com calda, chocolate com confete. [pleased, lively voice] Três, e mais três: seis sorvetes, e nenhum foi esquecido nem repetido. [engaging, energetic, conversational voice] Cada sabor ganha uma linha, e cada linha tem uma casa para cada cobertura. É como combinar roupa: cada camiseta pode ir com cada bermuda. [upbeat, encouraging voice] Mostre nos dedos quantos sorvetes cada sabor ganhou. [short pause] Três para cada sabor, um com cada cobertura.
```

## Parte 2 · A combinação que não vale

**Clipe:** `video-7-ideia-1`

**Na tela:** No "Um sabor de cada vez, e nenhuma combinação fica esquecida.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "Agora o Dedé vai fazer um lanche.", Dedé à mesa com três tipos de pão e três potes de recheio. Helena à esquerda. No "Só que ele não gosta de pão doce com presunto.", na tabela de três por três, a casa do pão doce com presunto ganha um cadeado. No "Quantos lanches diferentes ele pode montar?", pausa de 3 s: nada se mexe. No "Primeiro a tabela inteira, linha por linha: três, seis, nove casas.", cada linha se enche e acende quando é contada. No "Agora tiro só a casa do cadeado.", a casa do cadeado apaga; o 8 aparece grande. No "Monte a tabela toda e tire só a combinação que não pode.", a tabela parada; o Dedé comemora com um lanche na mão. No "Agora é a sua vez.", fusão para o palco do jogo da aula 7: a tabela com os cinco símbolos nas linhas e as três molduras nas colunas. No "Quantos pares diferentes dá para fazer?", pausa de 3 s: todas as casas vazias. No "Na outra tabela, pule a casa do cadeado.", o coração no quadrado tem cadeado. A linha completa só três pares. No "No desafio, você vai combinar notas.", três notas na mesa e um preço de seis reais. No "Dá para pagar seis reais sem precisar de troco?", pausa de 3 s: as três notas ficam paradas. Depois da previsão, o dois e o cinco formam sete. O dez sozinho também passa do preço.

**Fala para ElevenLabs:**

```text
[thoughtful] Um sabor de cada vez, e nenhuma combinação fica esquecida. [upbeat, welcoming voice] Agora o Dedé vai fazer um lanche. Tem pão francês, pão de forma e pão doce. Em cada um, ele pode pôr queijo, presunto ou banana. [thoughtful] Só que ele não gosta de pão doce com presunto. Essa combinação não vale. [curious] Quantos lanches diferentes ele pode montar? [short pause] [confident, clear, unhurried voice] Primeiro a tabela inteira, linha por linha: três, seis, nove casas. [engaging, energetic, conversational voice] Agora tiro só a casa do cadeado. Nove menos uma: oito lanches. [pleased, lively voice] Monte a tabela toda e tire só a combinação que não pode. [upbeat, encouraging voice] Agora é a sua vez. São cinco símbolos e três molduras. [curious] Quantos pares diferentes dá para fazer? [short pause] [upbeat, encouraging voice] Toque na estrela. Olha como ela aparece nas três molduras! Faça o mesmo com os outros símbolos. Conte os pares e escolha o número. [engaging, energetic, conversational voice] Na outra tabela, pule a casa do cadeado. Conte só os pares que valem. [upbeat, encouraging voice] No desafio, você vai combinar notas. Tem uma de dois reais, uma de cinco e uma de dez. Vamos testar um preço diferente. [curious] Dá para pagar seis reais sem precisar de troco? [short pause] [confident, clear, unhurried voice] Dois ou cinco, sozinhos, não chegam a seis. Juntos, já dão sete! E a nota de dez passa de seis até sozinha. [upbeat, encouraging voice] Então seis reais vai para o grupo não dá. Toque em cada preço e depois no grupo certo. A cada preço, você começa de novo com as três notas.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Toque nos símbolos para completar as linhas. Quantos pares você fez? Rever: “No vídeo: eu escolho um sabor e testo cada cobertura. Só depois troco o sabor.”
2. **Agora outro caso:** Complete as linhas. Quantos pares você fez sem a casa do cadeado? Rever: “No vídeo: monte a tabela toda e tire só a combinação que não pode.”
3. **Agora um desafio:** Dá para pagar sem troco? Toque no preço e depois no grupo. Use cada nota só uma vez por preço. Rever: “No vídeo: dois ou cinco, sozinhos, não chegam a seis. Juntos, já dão sete!”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Só um par não pode. Quantos pares dá para fazer? Referência para quem acompanha: A tabela inteira tem 4 linhas de 4: 16 pares. Tire o que não pode: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: somar peças não conta roupas

**Clipe:** `video-7-conferir`

**Na tela:** No "O Dedé vai viajar e separou três camisetas e duas bermudas.", quarto do Dedé; três camisetas e duas bermudas em cima da cama. Helena à esquerda. No "Oba, dá para montar cinco roupas diferentes!", Dedé fala, olhando as roupas na cama; um balão de pensamento com 3 + 2 = 5 aparece sobre ele. No "Será que são cinco?", pausa de 3 s: nada se mexe. No "Somar conta as peças, e não as roupas montadas.", a tabela aparece: camisetas nas linhas, bermudas nas colunas. No "Duas roupas para cada camiseta: dois, quatro, seis.", as linhas se enchem e acendem uma de cada vez; o 6 aparece grande. No "Então, quando cada coisa combina com cada outra, monte a tabela e conte as casas.", o balão do 5 some; o Dedé sorri. No "Diga em voz alta as duas roupas que a primeira camiseta pode formar.", pausa de 3 s: a primeira linha da tabela pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai viajar e separou três camisetas e duas bermudas. [interested, animated voice] Oba, dá para montar cinco roupas diferentes! [curious] Será que são cinco? [short pause] [reassuring, encouraging voice] Somar conta as peças, e não as roupas montadas. Cada camiseta pode ir com cada bermuda. [confident, clear, unhurried voice] Duas roupas para cada camiseta: dois, quatro, seis. [engaging, energetic, conversational voice] Então, quando cada coisa combina com cada outra, monte a tabela e conte as casas. [upbeat, encouraging voice] Diga em voz alta as duas roupas que a primeira camiseta pode formar. [short pause] [pleased, lively voice] A camiseta amarela vai com a bermuda azul e também com a verde. Duas roupas diferentes!
```
