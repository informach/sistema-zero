# Aula 21 · Dedução em cadeia e análise de procedimentos

**Objetivo observável:** Tirar de uma regra “todo … é …” a conclusão que ela garante para um caso do grupo, mostrar com um contraexemplo que a regra não vale ao contrário, e revisar uma solução que enfraquece o “todo” ou inverte a regra.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-21.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O regulamento do interclasse

**Clipe:** `video-21-ideia`

**Na tela:** No "O regulamento do interclasse diz: todo atleta do vôlei treina na terça.", quadra; na parede, o regulamento com as duas regras em destaque; Debinha com a camiseta de time e Dedé ao lado. Helena à esquerda. No "A Debinha é do vôlei.", pausa de 3 s: no quadro de investigação, área Problema: “Debinha é do vôlei. Que horas sai na terça?”. No "Sem perguntar para ela, ninguém garante nada.", Dedé fala, ao lado da Debinha, diante do regulamento; na área Hipótese aparece “só perguntando?”; nada mais se mexe. No "Cada regra é um se, então.", na área Teste, vôlei → terça, com “condição” sob o vôlei e “consequência” sob a terça; sobre a seta, “todo: sem exceção”. No "Então as regras se encadeiam: a Debinha é do vôlei, logo treina na terça; quem treina na terça sai às seis, logo ela sai às seis.", a cadeia cresce: Debinha → vôlei → terça → saída às 18h; cada elo ganha um visto verde; a hipótese do Dedé ganha um traço. No "O limite: a conclusão é tão firme quanto as regras.", Helena de frente; no regulamento, “todo” vira “quase todo” e o primeiro elo da cadeia fica tracejado. No "Justifique em voz alta cada elo da cadeia, dizendo qual regra garante qual passo.", pausa de 3 s: volta à cadeia completa, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O regulamento do interclasse diz: todo atleta do vôlei treina na terça. E outra regra da escola diz: todo mundo que treina na terça sai às seis da tarde. [curious] A Debinha é do vôlei. Dá para concluir a que horas ela sai na terça, sem perguntar a ela? [short pause] [thoughtful] Sem perguntar para ela, ninguém garante nada. [confident, clear, unhurried voice] Cada regra é um se, então. Se é do vôlei, então treina na terça: a seta vai da condição para a consequência. A palavra todo não deixa exceção: quem está no grupo da regra tem o que ela garante. [pleased, lively voice] Então as regras se encadeiam: a Debinha é do vôlei, logo treina na terça; quem treina na terça sai às seis, logo ela sai às seis. Não é palpite, é garantido. [thoughtful] O limite: a conclusão é tão firme quanto as regras. Se o regulamento dissesse quase todo, a cadeia quebraria no primeiro elo. [upbeat, encouraging voice] Justifique em voz alta cada elo da cadeia, dizendo qual regra garante qual passo. [short pause] Vôlei leva ao treino de terça, e esse treino garante a saída às seis.
```

## Parte 2 · Três casos ou um contraexemplo

**Clipe:** `video-21-ideia-1`

**Na tela:** No "Na quadra, o Dedé viu na lista da terça o nome de um colega novo e concluiu: então ele é do vôlei.", quadra; na parede, ao lado do regulamento, a lista de quem treina na terça; Dedé apontando um nome; Debinha com o regulamento na mão. Helena à esquerda. No "Linha um: todo atleta do vôlei treina na terça.", na metade esquerda, a solução em linhas do Dedé: “1. Vôlei → terça.” “2. Terça → vôlei.” “3. O colega treina na terça: é do vôlei.”; embaixo, três nomes da lista com o selo do vôlei, cada um com um visto. No "A linha dois segue da linha um?", pausa de 3 s: nada se mexe; a linha 2 pulsa. No "Os três nomes testados deram vôlei, isso não conta como prova?", o Zappy aparece no alto da lista da terça, longe da solução em linhas, e fala; Helena e a dupla olham para ele. No "A Debinha procurou um caso que respeite a linha um e quebre a linha dois.", na metade direita, na mesma altura, a lista da terça completa: os nomes do vôlei e, embaixo, um nome com o selo do xadrez, aceso; a seta vôlei → terça continua inteira; a seta terça → vôlei se parte. No "A regra não vira ao contrário.", embaixo das duas metades: “3 casos: não provam” sob a do Dedé e “1 contraexemplo: derruba” sob a da Debinha, com contorno verde. No "Agora é a sua vez, com cartões.", fusão para o palco do jogo da aula 21; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. No "A placa diz: todo círculo é liso.", visual do jogo: a placa “Todo círculo é liso” e o cartão virado com o contorno de um círculo. No "Antes de tocar, faça a sua aposta: a regra fala de todo círculo.", pausa de 3 s: o cartão continua virado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na quadra, o Dedé viu na lista da terça o nome de um colega novo e concluiu: então ele é do vôlei. O Dedé escreveu o raciocínio em linhas. [engaging, energetic, conversational voice] Linha um: todo atleta do vôlei treina na terça. Linha dois: então todo mundo que treina na terça é do vôlei. Linha três: o colega treina na terça, logo é do vôlei. E ele testou três nomes da lista: os três eram do vôlei. [curious] A linha dois segue da linha um? Que critério confere? [short pause] Os três nomes testados deram vôlei, isso não conta como prova? [engaging, energetic, conversational voice] Vamos testar, Zappy. A Debinha procurou um caso que respeite a linha um e quebre a linha dois. Achou: o clube de xadrez também treina na terça. A regra só fala de quem é do vôlei. [pleased, lively voice] A regra não vira ao contrário. Um caso que respeita a regra e quebra a volta basta. Três casos que confirmam não provam a volta; um contraexemplo derruba. [upbeat, encouraging voice] Agora é a sua vez, com cartões. O plano tem três passos: ler a regra, olhar o cartão e concluir. [engaging, energetic, conversational voice] A placa diz: todo círculo é liso. O cartão está virado, e só aparece o contorno. [curious] Antes de tocar, faça a sua aposta: a regra fala de todo círculo. Ela diz algo dos triângulos? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Comece pelo plano: toque na placa e leia a regra. Rever: “No vídeo: a palavra todo não deixa exceção: quem está no grupo da regra tem o que ela garante.”
2. **Agora outro caso:** Um cartão é listrado. Precisa ser quadrado? Monte cartões e teste a regra. Rever: “No vídeo: a regra não vira ao contrário. Um caso que respeita a regra e quebra a volta basta.”

**Verificação da apostila:** Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa. Referência para quem acompanha: Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a palavra que manda

**Clipe:** `video-21-conferir`

**Na tela:** No "No laboratório, o procedimento da robótica diz: todo motor aprovado no teste recebe etiqueta verde, e toda peça com etiqueta verde vai para a competição.", laboratório; na parede, o procedimento com as duas regras; na bancada, motores numerados, o motor 3 com uma ficha “aprovado”; Dedé com o tablet, Debinha ao lado. Helena à esquerda. No "Linha um: todo motor aprovado recebe etiqueta verde.", o tablet do Dedé; a solução em linhas: “1. Aprovado → etiqueta verde.” “2. Motor 3: aprovado.” “3. Mas a regra pode falhar em alguns.” “4. Não dá para saber.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja; no procedimento da parede, a palavra “todo” se acende nas duas regras. No "O Dedé corrigiu, elo por elo: o motor três foi aprovado, logo recebe etiqueta verde; com etiqueta verde, vai para a competição.", ao lado da linha 3 riscada, a cadeia: motor 3 → aprovado → etiqueta verde → competição, cada seta com um visto verde. No "Justifique em voz alta, linha por linha, por que o motor três vai para a competição.", pausa de 3 s: a cena parada na cadeia corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No laboratório, o procedimento da robótica diz: todo motor aprovado no teste recebe etiqueta verde, e toda peça com etiqueta verde vai para a competição. O motor três foi aprovado, e o Dedé analisou o caso em linhas. [confident, clear, unhurried voice] Linha um: todo motor aprovado recebe etiqueta verde. Linha dois: o motor três foi aprovado. Linha três: mas a regra pode falhar em alguns motores. Linha quatro: não dá para saber se ele vai para a competição. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. A dúvida é razoável no dia a dia, mas aqui a regra está escrita com todo. O critério: ler a palavra que manda na regra. Todo não deixa exceção, então a linha três troca a regra por outra mais fraca. [confident, clear, unhurried voice] O Dedé corrigiu, elo por elo: o motor três foi aprovado, logo recebe etiqueta verde; com etiqueta verde, vai para a competição. [upbeat, encouraging voice] Justifique em voz alta, linha por linha, por que o motor três vai para a competição. [short pause] A aprovação garante a etiqueta verde. É a etiqueta que garante a vaga.
```
