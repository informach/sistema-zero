# Aula 46 · Argumentos com quantificadores e conectivos

**Objetivo observável:** Ler uma regra com “todo”, concluir o que ela garante para um caso do grupo, reconhecer que ela não diz nada sobre quem está fora do grupo e derrubar a volta da regra com um contraexemplo.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-46.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O que uma regra com todo garante

**Clipe:** `video-46-ideia`

**Na tela:** No "No escritório da Débora, a regra é clara: toda nota fiscal acima de mil reais vai para a conferência da sócia.", escritório da Débora; ela na mesa com a pasta de notas; no quadro de avisos, a regra: “Toda nota acima de R$ 1.000 vai para a sócia”. Helena à esquerda. No "Desenhe o grupo das notas acima de mil reais.", um círculo “notas acima de R$ 1.000” dentro de um círculo maior “vai para a sócia”; embaixo, “∀x ∈ A, x vai para a sócia”, com os nomes: “para todo”, “do grupo A”. No "Chega uma nota de mil e quinhentos reais.", a nota de R$ 1.500 entra no círculo pequeno e é levada junto para o grande, com um visto. No "Agora chega uma nota de oitocentos.", a nota de R$ 800 fica fora do círculo pequeno, parada. No "Então essa de oitocentos não vai para a sócia, certo?", o Zappy entra voando no canto de cima, longe das notas. No "Boa tentativa, Zappy.", a nota de R$ 800 ganha um ponto de interrogação; dentro do círculo grande e fora do pequeno, aparece “outro motivo?” tracejado. No "Uma regra sobre todos de um grupo não diz nada sobre quem está fora dele.", o círculo pequeno ganha contorno verde, “garante aqui”; o lado de fora, “a regra não diz”. No "Agora uma decisão no quadro.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “Aviso: todo morador do bloco A usa a piscina às terças. Quem é do bloco B pode?”. No "Três caminhos: concluir que não pode, porque não é do bloco A; ver que o aviso não fala do bloco B e procurar a regra dele; ou ir à piscina e ver se deixam.", na área Caminhos, um de cada vez: “Não pode: não é do A”, “O aviso não fala do B: procurar a regra”, “Ir e ver se deixam”. No "Qual caminho lê o aviso do jeito certo?", pausa de 3 s: os três caminhos parados; a área Razão vazia, tracejada. No "O do meio.", o caminho 2 ganha contorno verde; na área Razão: “A regra fala do grupo A; sobre o B, não diz nada”. No "Diga em voz alta o que a regra das notas garante e o que ela não garante.", pausa de 3 s: volta ao quadro de decisão completo, parado, com os círculos ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório da Débora, a regra é clara: toda nota fiscal acima de mil reais vai para a conferência da sócia. [confident, clear, unhurried voice] Desenhe o grupo das notas acima de mil reais. A regra diz que todo elemento dele vai para a sócia, sem exceção. Na notação, para todo x do grupo, x vai para a sócia. [engaging, energetic, conversational voice] Chega uma nota de mil e quinhentos reais. Ela está no grupo, então vai para a sócia. Isso a regra garante. Agora chega uma nota de oitocentos. [curious] Então essa de oitocentos não vai para a sócia, certo? [reassuring, encouraging voice] Boa tentativa, Zappy. A regra não diz isso: ela fala das notas acima de mil e se cala sobre as outras. A de oitocentos pode ir para a sócia por outro motivo, como um cliente novo. [pleased, lively voice] Uma regra sobre todos de um grupo não diz nada sobre quem está fora dele. Para decidir a nota de fora, é preciso outra regra. [thoughtful] Agora uma decisão no quadro. No prédio da Débora, o aviso diz: todo morador do bloco A pode usar a piscina às terças. Ela mora no bloco B. [engaging, energetic, conversational voice] Três caminhos: concluir que não pode, porque não é do bloco A; ver que o aviso não fala do bloco B e procurar a regra dele; ou ir à piscina e ver se deixam. [curious] Qual caminho lê o aviso do jeito certo? [short pause] [pleased, lively voice] O do meio. O aviso garante o bloco A e se cala sobre o B. Concluir que não pode é ler no aviso o que ele não diz; ir e ver responde outra pergunta. [upbeat, encouraging voice] Diga em voz alta o que a regra das notas garante e o que ela não garante. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A volta da regra

**Clipe:** `video-46-ideia-1`

**Na tela:** No "Na loja do André, a regra é: todo pedido acima de quinhentos reais tem frete grátis.", loja de materiais; no balcão, o cartaz “Pedido acima de R$ 500: frete grátis”; a Débora e o André diante do computador do caixa. Helena à esquerda. No "A regra é se p, então q: se o pedido passa de quinhentos, o frete é grátis.", embaixo do cartaz: “se p, então q” com p = “acima de R$ 500” e q = “frete grátis”; ao lado, “volta: se q, então p”, com as setas trocadas. No "A Débora olha os fretes grátis da semana: os dez eram de pedidos acima de quinhentos.", na metade esquerda, a lista de 10 pedidos com frete grátis, todos acima de R$ 500, cada um com um visto. No "O André procura um caso que derrube a volta.", na metade direita, na mesma altura: um pedido de R$ 200 com “frete grátis (cupom)” em destaque e um X sobre “se q, então p”. No "E se o André não achasse nenhum caso?", pausa de 3 s: as duas metades paradas; o pedido de R$ 200 some, e o X fica com um ponto de interrogação. No "Não estaria.", na direita, a etiqueta “não achar ≠ provar”; na esquerda, a lista ganha “10 casos, não todos”. No "Os casos que confirmam mostram uma tendência e não provam.", embaixo da esquerda, “Mostra tendência”; embaixo da direita, “Um caso derruba”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 46; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. No "A placa diz: todo quadrado é listrado.", visual do jogo: a placa da regra à esquerda e o cartão virado com o contorno tracejado de um triângulo e um “?”. No "Antes de tocar, aposte: com essa regra, pode existir um triângulo liso?", pausa de 3 s: nada se mexe; o cartão continua virado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja do André, a regra é: todo pedido acima de quinhentos reais tem frete grátis. A Débora quer saber se vale a volta: todo frete grátis é de pedido acima de quinhentos? [confident, clear, unhurried voice] A regra é se p, então q: se o pedido passa de quinhentos, o frete é grátis. A volta troca os lados: se q, então p. [engaging, energetic, conversational voice] A Débora olha os fretes grátis da semana: os dez eram de pedidos acima de quinhentos. Para ela, a volta parece valer. O André procura um caso que derrube a volta. Acha um pedido de duzentos reais com frete grátis, por um cupom. A volta de uma regra precisa ser conferida, e um caso basta para derrubá-la. [curious] E se o André não achasse nenhum caso? A volta estaria provada? [short pause] [reassuring, encouraging voice] Não estaria. Não achar um caso não prova que ele não existe. Para provar a volta, é preciso um argumento que valha para todo frete grátis, como uma regra da loja que só dê frete por valor. [pleased, lively voice] Os casos que confirmam mostram uma tendência e não provam. Um contraexemplo derruba a volta de uma vez; para confirmá-la, é preciso um argumento geral. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ler a regra, olhar o cartão e concluir. [engaging, energetic, conversational voice] A placa diz: todo quadrado é listrado. O cartão está virado, e só aparece o contorno de um triângulo. [curious] Antes de tocar, aposte: com essa regra, pode existir um triângulo liso? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Comece pelo plano: toque na placa e leia a regra. Rever: “No vídeo: uma regra sobre todos de um grupo não diz nada sobre quem está fora dele.”
2. **Agora outro caso:** Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra. Rever: “No vídeo: a volta de uma regra precisa ser conferida, e um caso basta para derrubá-la.”

**Verificação da apostila:** Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa. Referência para quem acompanha: Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a volta usada como regra

**Clipe:** `video-46-conferir`

**Na tela:** No "No mural do cursinho, uma nota sobre o concurso: todo aprovado na primeira fase fez a inscrição até o dia dez.", sala do cursinho; no mural, a nota “Todo aprovado na 1ª fase se inscreveu até o dia 10”; a Débora com o caderno aberto, o André ao lado. Helena à esquerda. No "A Débora escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Todo aprovado: inscrição até o dia 10.” 2. “Colega: inscrição no dia 8.” 3. “Logo, está entre os aprovados.” 4. “Estudar para a 2ª fase.”. No "Procure a linha que não se sustenta.", pausa de 3 s: as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; ao lado, o círculo “aprovados” dentro do círculo maior “inscritos até o dia 10”, e a colega no círculo maior, fora do pequeno, com “?”. No "A Débora reescreveu as linhas três e quatro: a inscrição no prazo é necessária, mas não garante a aprovação.", a Débora risca as linhas 3 e 4 e escreve “A regra não garante a aprovação” e “Esperar o resultado”. O André confere. No "Diga em voz alta o que a regra garante sobre alguém que se inscreveu no dia oito, e o que ela garante sobre um aprovado.", pausa de 3 s: a solução reescrita parada, com os dois círculos ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No mural do cursinho, uma nota sobre o concurso: todo aprovado na primeira fase fez a inscrição até o dia dez. Uma colega da Débora se inscreveu no dia oito. [engaging, energetic, conversational voice] A Débora escreveu em linhas. Um: todo aprovado se inscreveu até o dia dez. Dois: a colega se inscreveu no dia oito. Três: então ela está entre os aprovados. Quatro: ela já pode estudar para a segunda fase. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. A regra diz: se aprovado, então inscrito até o dia dez. A linha três usou a volta: se inscrito até o dia dez, então aprovado. A volta não foi conferida, e muita gente se inscreve cedo e não passa. [pleased, lively voice] A Débora reescreveu as linhas três e quatro: a inscrição no prazo é necessária, mas não garante a aprovação. É preciso esperar o resultado. [upbeat, encouraging voice] Diga em voz alta o que a regra garante sobre alguém que se inscreveu no dia oito, e o que ela garante sobre um aprovado. [short pause] Quando terminar, clique em Concluir aula.
```
