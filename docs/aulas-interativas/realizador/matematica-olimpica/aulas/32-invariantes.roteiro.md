# Aula 32 · O que uma transformação não consegue mudar

**Objetivo observável:** Encontrar a quantidade que uma operação nunca muda (a sobra com mais ou menos dois, a soma numa transferência), registrá-la no histórico e usá-la para provar que um alvo não pode ser alcançado, distinguindo a prova de algumas tentativas.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-32.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A sobra que fica

**Clipe:** `video-32-ideia`

**Na tela:** No "No cursinho, o André arruma a sala para o simulado: as carteiras só entram ou saem em duplas, presas umas às outras.", sala do cursinho; André empurrando duas carteiras presas; no quadro branco, “carteiras: 15”. Helena à esquerda. No "Entrando e saindo duplas, dá para a sala ficar com dez carteiras?", pausa de 3 s: as carteiras paradas; no quadro, “15 → 10?”. No "O André testou: dezessete, treze, quinze, onze.", no quadro, o histórico: 15 → 17 → 13 → 15 → 11, com um ponto de interrogação ao lado de “10?”. No "Escreva n igual a dois k mais um: k conta as duplas inteiras, e o mais um é a carteira sem par.", embaixo do histórico: n = 2k + 1; sob as letras, “duplas inteiras” e “a que sobra”; ao lado, n ± 2 = 2(k ± 1) + 1, com o “+ 1” contornado. No "Mais dois ou menos dois mexe só em pares; a sobra do começo não muda.", o “+ 1” ganha a etiqueta “sempre ímpar”; o 10 fica riscado; embaixo, “condição: cada mudança é ± 2”. No "Agora uma decisão.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “começa no 4, sobe ou desce 3 de cada vez. Para no 10?”. No "Três caminhos: olhar a paridade, como na sala; olhar o resto na divisão por três; ou contar quantos degraus a escada tem.", na área Caminhos, três cartões: “Olhar a paridade”, “Olhar o resto por 3”, “Contar os degraus da escada”. No "Qual caminho decide, e por quê?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "O resto por três: subir ou descer três não muda esse resto, e quatro e dez deixam resto um; quatro, sete, dez.", o cartão “Olhar o resto por 3” ganha contorno; na área Razão: “± 3 não muda o resto por 3”; embaixo, 4 → 7 → 10; o cartão da paridade fica riscado, com a etiqueta “± 3 troca a paridade”. No "Diga em voz alta o que a jogada não muda quando o pintor sobe ou desce quatro degraus de cada vez.", pausa de 3 s: volta ao quadro completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, o André arruma a sala para o simulado: as carteiras só entram ou saem em duplas, presas umas às outras. Hoje a sala tem quinze carteiras. [curious] Entrando e saindo duplas, dá para a sala ficar com dez carteiras? [short pause] [thoughtful] O André testou: dezessete, treze, quinze, onze. Nunca deu dez, mas tentativas não provam. [confident, clear, unhurried voice] Escreva n igual a dois k mais um: k conta as duplas inteiras, e o mais um é a carteira sem par. Somar ou tirar dois muda só o k. [pleased, lively voice] Mais dois ou menos dois mexe só em pares; a sobra do começo não muda. Quinze é ímpar, então todo número da sala é ímpar, e dez nunca aparece, em qualquer sequência, desde que cada mudança seja de duas carteiras. [thoughtful] Agora uma decisão. Numa escada de obra, o pintor sobe ou desce sempre três degraus, começando no degrau quatro. Ele consegue parar no degrau dez? [engaging, energetic, conversational voice] Três caminhos: olhar a paridade, como na sala; olhar o resto na divisão por três; ou contar quantos degraus a escada tem. [curious] Qual caminho decide, e por quê? [short pause] [pleased, lively voice] O resto por três: subir ou descer três não muda esse resto, e quatro e dez deixam resto um; quatro, sete, dez. A paridade não serve aqui, porque três troca par por ímpar; a escada responde a outra pergunta. [upbeat, encouraging voice] Diga em voz alta o que a jogada não muda quando o pintor sobe ou desce quatro degraus de cada vez. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A soma que não muda

**Clipe:** `video-32-ideia-1`

**Na tela:** No "A Débora guarda dinheiro em duas caixinhas do banco: seiscentos reais na da viagem e novecentos na de reserva.", apartamento da Débora; ela no notebook com o app do banco: “Viagem: R$ 600” e “Reserva: R$ 900”. André na cadeira ao lado. Helena à esquerda. No "Só movendo entre as duas, ela consegue deixar oitocentos em cada uma?", pausa de 3 s: no notebook, o alvo: “R$ 800 e R$ 800?”. No "A Débora monta uma tabela na planilha, movendo cem reais por vez: setecentos e oitocentos, oitocentos e setecentos, novecentos e seiscentos.", na metade esquerda, a tabela da Débora: 600 | 900, 700 | 800, 800 | 700, 900 | 600, com o 800 destacado em cada linha. No "O André escreve a mais b: a é a caixinha da viagem, e b, a da reserva.", na metade direita, na mesma altura: (a + t) + (b − t) = a + b; sob as letras, “viagem”, “reserva”, “o que move”. No "Pela soma, dá para ter oitocentos e oitocentos?", pausa de 3 s: as duas metades paradas; embaixo, 600 + 900 e 800 + 800, sem resultado. No "Não dá: a soma do começo é mil e quinhentos, e a do alvo, mil e seiscentos.", embaixo da esquerda, o rótulo “Mostra cada estado”; embaixo da direita, “Prova para qualquer valor, se nada entra nem sai”; 1500 ≠ 1600. No "Agora é a sua vez.", fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. No "O monte começa com treze peças; cada jogada põe duas ou tira duas, e a bandeira está no seis.", visual do jogo: o monte de 13 peças, os botões “Põe 2” e “Tira 2” e a bandeira no 6. No "Antes de jogar, aposte: começando em treze, com mais dois e menos dois, dá para chegar a seis?", pausa de 3 s: nenhuma jogada é feita.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora guarda dinheiro em duas caixinhas do banco: seiscentos reais na da viagem e novecentos na de reserva. Ela só move dinheiro de uma para a outra. [curious] Só movendo entre as duas, ela consegue deixar oitocentos em cada uma? [short pause] [engaging, energetic, conversational voice] A Débora monta uma tabela na planilha, movendo cem reais por vez: setecentos e oitocentos, oitocentos e setecentos, novecentos e seiscentos. O oitocentos aparece, mas nunca nas duas ao mesmo tempo. O André escreve a mais b: a é a caixinha da viagem, e b, a da reserva. Mover t reais dá a mais t, mais b menos t, que é a mais b de novo. Passar de um monte para o outro não muda a soma dos dois. [curious] Pela soma, dá para ter oitocentos e oitocentos? [short pause] [pleased, lively voice] Não dá: a soma do começo é mil e quinhentos, e a do alvo, mil e seiscentos. A tabela mostra cada estado, mas não acaba; a soma prova para qualquer valor movido, até centavos, com uma condição: nenhum dinheiro entra nem sai das duas caixinhas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: jogar, olhar o histórico e concluir. [engaging, energetic, conversational voice] O monte começa com treze peças; cada jogada põe duas ou tira duas, e a bandeira está no seis. [curious] Antes de jogar, aposte: começando em treze, com mais dois e menos dois, dá para chegar a seis? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Comece com 13 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 6. Rever: “No vídeo: mais dois ou menos dois mexe só em pares; a sobra do começo não muda.”
2. **Agora outro caso:** Agora dois montes: a = 5 e b = 14. Passe 1 de b para a, 4 vezes. Alvo: (9, 11). Rever: “No vídeo: passar de um monte para o outro não muda a soma dos dois.”

**Verificação da apostila:** Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique. Referência para quem acompanha: Não. Todas as quantidades alcançadas são ímpares; 12 é par.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a soma igual que não basta

**Clipe:** `video-32-conferir`

**Na tela:** No "A Débora quer reorganizar as caixinhas do banco: trezentos reais na viagem e quinhentos na reserva.", apartamento da Débora; o app: “Viagem: R$ 300”, “Reserva: R$ 500” e o botão “mover R$ 40”. André ao lado. Helena à esquerda. No "Ela quer chegar a quatrocentos e dez na viagem e trezentos e noventa na reserva, e escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Começo: 300 e 500.” 2. “Mover não muda a soma.” 3. “300 + 500 = 800; 410 + 390 = 800.” 4. “As somas batem: dá para chegar.”. No "Qual linha não se sustenta?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha quatro.", ao lado da linha 4, os saltos da viagem: 300 → 340 → 380 → …, de 40 em 40; o 410 fica fora dos saltos. No "Para chegar a quatrocentos e dez, faltam cento e dez, e cento e dez não é múltiplo de quarenta.", embaixo: 410 − 300 = 110; 110 ÷ 40 não é inteiro; a linha 2 ganha a etiqueta “só de 40 em 40”. No "A Débora reescreveu a linha quatro: as somas batem e a diferença precisa ser múltiplo de quarenta; cento e dez não é, então não dá.", Débora risca a linha 4 e escreve “Soma igual e diferença múltipla de 40: 110 não é, não dá.”; André confere. No "Diga em voz alta um alvo com a mesma soma que dá para alcançar movendo quarenta reais por vez.", pausa de 3 s: a solução reescrita parada, com o app ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora quer reorganizar as caixinhas do banco: trezentos reais na viagem e quinhentos na reserva. O aplicativo só move de quarenta em quarenta reais. [engaging, energetic, conversational voice] Ela quer chegar a quatrocentos e dez na viagem e trezentos e noventa na reserva, e escreveu em linhas. Um: começo, trezentos e quinhentos. Dois: mover não muda a soma. Três: trezentos mais quinhentos dá oitocentos, e quatrocentos e dez mais trezentos e noventa também. Quatro: as somas batem, então dá para chegar. [curious] Qual linha não se sustenta? [short pause] [reassuring, encouraging voice] A linha quatro. A soma igual é uma condição necessária, mas não basta. Cada movimento muda a viagem em quarenta reais: de trezentos, ela vai a trezentos e quarenta, trezentos e oitenta, e assim por diante. [confident, clear, unhurried voice] Para chegar a quatrocentos e dez, faltam cento e dez, e cento e dez não é múltiplo de quarenta. A solução usou, sem dizer, que qualquer quantia pode ser movida. [pleased, lively voice] A Débora reescreveu a linha quatro: as somas batem e a diferença precisa ser múltiplo de quarenta; cento e dez não é, então não dá. [upbeat, encouraging voice] Diga em voz alta um alvo com a mesma soma que dá para alcançar movendo quarenta reais por vez. [short pause] Quando terminar, clique em Concluir aula.
```
