# Aula 15 · Garantir exige olhar o pior caso

**Objetivo observável:** Garantir um resultado montando o pior caso, com o máximo permitido em cada caixa sem passar do limite, e acrescentando mais uma.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-15.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Garantir é pensar no pior caso

**Clipe:** `video-15-ideia`

**Na tela:** No "Na quermesse da escola, o Dedé tira bolinhas de um saco de pano sem olhar.", barraca da quermesse; Dedé com a mão dentro de um saco de pano; ao lado, uma bolinha vermelha e uma azul de amostra. Helena à esquerda. No "Quantas bolinhas ele precisa tirar para ter certeza de pegar três da mesma cor?", pausa de 3 s: nada se mexe. No "Eu tiro três bolinhas e pronto, todas da mesma cor!", o Zappy aparece ao lado da barraca, longe do saco, e fala, animado. No "Com sorte, Zappy, três bolinhas já bastam.", três bolinhas vermelhas saem do saco e depois voltam para dentro. No "O pior caso é sair o máximo sem formar três: duas vermelhas e duas azuis.", saem do saco duas vermelhas e duas azuis, uma de cada vez, e ficam em duas filas de duas. No "A próxima bolinha só pode ser vermelha ou azul, e qualquer uma completa três.", uma quinta bolinha sai do saco com um ponto de interrogação; ela fica vermelha numa versão e azul na outra, e nas duas uma fila chega a três. No "É como pôr o guarda-chuva na mochila num dia de sol: quem quer garantir se prepara para o caso mais difícil.", desenho de 2 a 3 s: uma mochila aberta com um guarda-chuva dentro, sob um céu de sol com uma nuvem pequena. No "E se ele quisesse só duas da mesma cor?", pausa de 3 s: volta ao saco, com as bolinhas guardadas dentro.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na quermesse da escola, o Dedé tira bolinhas de um saco de pano sem olhar. Dentro tem bolinhas vermelhas e azuis, muitas de cada cor. [curious] Quantas bolinhas ele precisa tirar para ter certeza de pegar três da mesma cor? [short pause] [interested, animated voice] Eu tiro três bolinhas e pronto, todas da mesma cor! [engaging, energetic, conversational voice] Com sorte, Zappy, três bolinhas já bastam. Mas sorte não é certeza. Para garantir, a gente imagina o pior que pode acontecer. [confident, clear, unhurried voice] O pior caso é sair o máximo sem formar três: duas vermelhas e duas azuis. São quatro bolinhas, e ainda não tem três da mesma cor. [pleased, lively voice] A próxima bolinha só pode ser vermelha ou azul, e qualquer uma completa três. Então cinco bolinhas garantem. Para garantir, monte o pior caso e depois ponha mais uma. [engaging, energetic, conversational voice] É como pôr o guarda-chuva na mochila num dia de sol: quem quer garantir se prepara para o caso mais difícil. [upbeat, encouraging voice] E se ele quisesse só duas da mesma cor? Mostre nos dedos quantas bolinhas garantem. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Encher todas até o limite

**Clipe:** `video-15-ideia-1`

**Na tela:** No "Na mesa da sala, a Debinha distribui cartas em cinco montes, de qualquer jeito, sem olhar.", mesa da sala; Debinha solta cartas em cinco montes; Dedé ao lado. Helena à esquerda. No "Quantas cartas garantem que algum monte fique com três?", pausa de 3 s: nada se mexe. No "O Dedé testou: soltou seis cartas e, nessa vez, um monte ficou com três.", seis cartas caem e um monte fica com três; a cena volta e as mesmas seis cartas caem espalhadas, nenhum monte com três. No "A Debinha montou o pior caso: duas cartas em cada monte, o máximo sem chegar a três.", duas cartas entram em cada um dos cinco montes, um de cada vez, e aparece 10. No "Aí, mais uma carta cai em algum monte que já tem duas e faz três.", uma carta a mais cai num dos montes, que pulsa com três. No "Testar mostra que pode dar certo.", lado a lado: os montes da sorte do Dedé e os cinco montes de duas da Debinha, com a carta a mais. No "Agora é a sua vez, com peças e caixas.", fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 3 em cada”, “Mais uma”, “Contar”. No "São duas caixas, e você quer ter certeza de que alguma fique com quatro peças.", visual do jogo: duas caixas vazias e as peças fora delas. No "Quantas peças garantem quatro numa mesma caixa?", pausa de 3 s: nenhuma peça entra nas caixas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa da sala, a Debinha distribui cartas em cinco montes, de qualquer jeito, sem olhar. [curious] Quantas cartas garantem que algum monte fique com três? [short pause] [engaging, energetic, conversational voice] O Dedé testou: soltou seis cartas e, nessa vez, um monte ficou com três. Mas foi sorte, e da próxima vez pode não acontecer. [confident, clear, unhurried voice] A Debinha montou o pior caso: duas cartas em cada monte, o máximo sem chegar a três. Cinco montes com duas são dez cartas, e nenhum monte tem três. [pleased, lively voice] Aí, mais uma carta cai em algum monte que já tem duas e faz três. Então onze cartas garantem. [engaging, energetic, conversational voice] Testar mostra que pode dar certo. O pior caso mostra que sempre dá certo, porque o pior caso enche todas as caixas até o limite, sem passar. [upbeat, encouraging voice] Agora é a sua vez, com peças e caixas. O plano tem três passos: primeiro, o pior caso, com três em cada caixa; depois, mais uma; e, por fim, contar. [engaging, energetic, conversational voice] São duas caixas, e você quer ter certeza de que alguma fique com quatro peças. [curious] Quantas peças garantem quatro numa mesma caixa? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Quantas peças garantem 4 numa caixa? Monte o pior caso: 3 em cada. Rever: “No vídeo: para garantir, monte o pior caso e depois ponha mais uma.”
2. **Agora outro caso:** Agora 4 caixas. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr. Rever: “No vídeo: o pior caso enche todas as caixas até o limite, sem passar.”

**Verificação da apostila:** Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas? Referência para quem acompanha: Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: basta uma caixa

**Clipe:** `video-15-conferir`

**Na tela:** No "Na quermesse, as bolinhas de pingue-pongue caem em quatro baldes.", barraca da quermesse com quatro baldes coloridos em fila; Dedé segura uma cesta de bolinhas; Debinha ao lado. Helena à esquerda. No "Para garantir, cada balde precisa de cinco bolinhas!", Dedé fala, olhando os quatro baldes vazios; nada mais se mexe. No "Quatro baldes com cinco, vinte bolinhas.", um balão de pensamento sobre o Dedé com os quatro baldes cheios, cinco em cada, e o número 20. No "Precisa mesmo de vinte bolinhas?", pausa de 3 s: nada se mexe. No "Não precisa.", quatro bolinhas caem em cada balde, um de cada vez, e aparece 16; nenhum balde tem cinco. No "Mais uma bolinha cai num balde que já tem quatro e faz cinco.", uma bolinha a mais cai num balde, que pulsa com cinco; aparece 17. No "Então, para garantir em alguma caixa, encha todas até o limite e ponha mais uma.", o balão do Dedé some; ele faz cara de descoberta. No "Explique em voz alta, como se fosse para o Dedé, por que não precisa encher todos os baldes com cinco.", pausa de 3 s: a cena parada nos quatro baldes, um deles com cinco.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na quermesse, as bolinhas de pingue-pongue caem em quatro baldes. Ganha um prêmio quando algum balde fica com cinco bolinhas. [confident, clear, unhurried voice] Para garantir, cada balde precisa de cinco bolinhas! [thoughtful] Quatro baldes com cinco, vinte bolinhas. [curious] Precisa mesmo de vinte bolinhas? [short pause] [reassuring, encouraging voice] Não precisa. O prêmio pede cinco em algum balde, e não em todos. O pior caso é quatro em cada balde, o máximo sem chegar a cinco: dezesseis bolinhas. [pleased, lively voice] Mais uma bolinha cai num balde que já tem quatro e faz cinco. Então dezessete bolinhas garantem o prêmio. [engaging, energetic, conversational voice] Então, para garantir em alguma caixa, encha todas até o limite e ponha mais uma. Encher todas com o número pedido é passar do ponto. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que não precisa encher todos os baldes com cinco. [short pause] Quando terminar, clique em Concluir aula.
```
