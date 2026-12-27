# Aula 10 · Garantir é pensar no pior caso

**Objetivo observável:** Descobrir quantas peças garantem um resultado, montando o pior caso até o limite e pondo mais uma, e explicar por que sorte não é certeza.

**Pré-requisitos e apoio:** Multiplicar com a tabuada e contar um a mais. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Sorte não é certeza

**Clipe:** `video-10-ideia`

**Na tela:** No "Na quermesse, o Dedé achou uma brincadeira.", barraca da quermesse; Dedé de camisa xadrez diante de um saco de pano; uma placa mostra três bolinhas da mesma cor. Helena à esquerda. No "Eu tiro três bolinhas e pronto, todas da mesma cor!", o Zappy aparece ao lado da barraca, longe do saco, e fala. No "Pode acontecer, Zappy, mas aí é sorte.", três bolinhas saem do saco: azul, vermelha e azul; o Zappy olha para elas. No "Quantas bolinhas dá para tirar, no máximo, sem ter três da mesma cor?", pausa de 3 s: as bolinhas voltam para o saco; duas fileiras vazias, uma azul e uma vermelha. No "Quatro: duas azuis e duas vermelhas.", duas bolinhas entram em cada fileira; a quinta entra na azul, volta e entra na vermelha; em cada vez a fileira de três acende. No "Quantas garantiriam?", pausa de 3 s: as fileiras ficam vazias de novo; a placa muda para duas bolinhas iguais. No "O pior caso é uma de cada cor.", uma azul e uma vermelha entram nas fileiras; a terceira faz par com a azul. No "Volte à brincadeira das três iguais e explique em voz alta para o Dedé por que a quinta bolinha nunca falha.", pausa de 3 s: as fileiras com duas azuis e duas vermelhas, e a quinta bolinha ao lado, sem cor, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na quermesse, o Dedé achou uma brincadeira. O saco tem muitas bolinhas azuis e vermelhas, e ganha quem tirar três da mesma cor, sem olhar. [interested, animated voice] Eu tiro três bolinhas e pronto, todas da mesma cor! [engaging, energetic, conversational voice] Pode acontecer, Zappy, mas aí é sorte. Garantir é diferente: é dar certo sempre, até no pior caso. [curious] Quantas bolinhas dá para tirar, no máximo, sem ter três da mesma cor? [short pause] [confident, clear, unhurried voice] Quatro: duas azuis e duas vermelhas. Esse é o pior caso. Agora tire mais uma. Se for azul, são três azuis. Se for vermelha, são três vermelhas. Cinco bolinhas garantem. [curious] E se a brincadeira pedisse só duas iguais? Quantas garantiriam? [short pause] [pleased, lively voice] O pior caso é uma de cada cor. Depois, mais uma. Com duas cores, três bolinhas garantem duas iguais. [upbeat, encouraging voice] Volte à brincadeira das três iguais e explique em voz alta para o Dedé por que a quinta bolinha nunca falha. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Encher até o limite

**Clipe:** `video-10-ideia-1`

**Na tela:** No "A Debinha precisa de três peças de montar da mesma cor.", quarto da Debinha; ela com a mão dentro de um saco de peças de montar; no tapete, um desenho de robô pede três peças iguais. Helena à esquerda. No "Para montar o pior caso, imagine uma caixa para cada cor.", cinco caixas aparecem, uma de cada vez: azul, verde, amarela, rosa e roxa. No "Quantas peças cabem em cada caixa sem nenhuma chegar a três?", pausa de 3 s: as cinco caixas vazias, paradas. No "Duas.", duas peças entram em cada caixa, uma caixa de cada vez. No "Cinco caixas com duas peças são dez peças, e ainda não há três iguais.", as peças são contadas de duas em duas: 2, 4, 6, 8, 10. No "E a próxima peça, em que caixa ela precisa cair para dar certo?", pausa de 3 s: uma peça cinza, sem cor, em cima das cinco caixas. No "Em qualquer uma!", a peça cinza passa por cima de cada caixa e o contador de cada uma mostra 3; embaixo, 10 + 1 = 11. No "Então, para garantir, monte o pior caso e ponha mais uma.", Helena ao lado das cinco caixas cheias até o limite e da peça a mais. No "Agora é a sua vez.", fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 3 em cada”, “Mais uma”, “Contar”. No "Com duas caixas, quantas peças garantem quatro numa mesma caixa?", pausa de 3 s: visual do jogo: duas caixas vazias, as peças fora delas e o contador em zero.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha precisa de três peças de montar da mesma cor. O saco tem peças de cinco cores, e ela pega sem olhar. [engaging, energetic, conversational voice] Para montar o pior caso, imagine uma caixa para cada cor. São cinco caixas. [curious] Quantas peças cabem em cada caixa sem nenhuma chegar a três? [short pause] [pleased, lively voice] Duas. Esse é o limite. O pior caso enche todas as caixas até o limite, sem passar. [confident, clear, unhurried voice] Cinco caixas com duas peças são dez peças, e ainda não há três iguais. [curious] E a próxima peça, em que caixa ela precisa cair para dar certo? [short pause] [pleased, lively voice] Em qualquer uma! Todas estão com duas, então a próxima faz três. Dez mais uma: onze peças garantem. [engaging, energetic, conversational voice] Então, para garantir, monte o pior caso e ponha mais uma. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: o pior caso, com três em cada caixa, mais uma peça e contar. [curious] Com duas caixas, quantas peças garantem quatro numa mesma caixa? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Monte o pior caso: ponha 3 peças em cada caixa. Rever: “No vídeo: para garantir, monte o pior caso e ponha mais uma.”
2. **Agora outro caso:** Agora monte o pior caso nestas caixas, sem deixar 4 numa. Rever: “No vídeo: o pior caso enche todas as caixas até o limite, sem passar.”

**Verificação da apostila:** Um pote tem muitos pirulitos de 6 sabores, todos misturados. Sem olhar, quantos pirulitos é preciso tirar para ter certeza de sair com 4 do mesmo sabor? Referência para quem acompanha: O pior caso são 3 pirulitos de cada sabor: 6 × 3 = 18, e ainda nenhum sabor com 4. Mais um garante: 19.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: encher demais

**Clipe:** `video-10-conferir`

**Na tela:** No "No quintal, o Dedé joga bolinhas para quatro baldes, e toda bolinha cai em algum deles.", quintal com quatro baldes em fila; Dedé com uma cesta de bolinhas; no quadro de giz, um balde com 5. Helena à esquerda. No "Ele quer saber quantas bolinhas garantem a vitória e começou a encher os baldes na cabeça.", um balão de pensamento sobre o Dedé, com quatro baldes desenhados, ainda vazios. No "Para garantir, cada balde precisa de cinco bolinhas!", Dedé fala; no balão, os quatro baldes ficam com cinco bolinhas cada um, e embaixo aparece 20; nada mais se mexe. No "Ele precisa mesmo de vinte bolinhas para ganhar?", pausa de 3 s: o balão com 20 parado; nada se mexe. No "Não precisa.", no balão, o primeiro balde com cinco acende e os outros se apagam; depois, os quatro baldes do quintal recebem quatro bolinhas cada um. No "Quatro baldes com quatro bolinhas são dezesseis.", contagem de quatro em quatro: 4, 8, 12, 16; mais uma bolinha cai, um balde fica com 5, e o número vira 17. No "O limite do pior caso é sempre um a menos que o número pedido.", o balão do Dedé some; ao lado do quadro com 5 aparece o limite, 4. No "Explique em voz alta para o Dedé por que o pior caso para em quatro.", pausa de 3 s: a cena parada nos quatro baldes com quatro bolinhas e a bolinha a mais no alto.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No quintal, o Dedé joga bolinhas para quatro baldes, e toda bolinha cai em algum deles. Ele ganha quando um balde tiver cinco. [thoughtful] Ele quer saber quantas bolinhas garantem a vitória e começou a encher os baldes na cabeça. [interested, animated voice] Para garantir, cada balde precisa de cinco bolinhas! [curious] Ele precisa mesmo de vinte bolinhas para ganhar? [short pause] [reassuring, encouraging voice] Não precisa. Quando um balde chega a cinco, a brincadeira já acabou. No pior caso, ninguém ganhou ainda, então ele para em quatro. [confident, clear, unhurried voice] Quatro baldes com quatro bolinhas são dezesseis. Mais uma, dezessete, e algum balde chega a cinco. [engaging, energetic, conversational voice] O limite do pior caso é sempre um a menos que o número pedido. [upbeat, encouraging voice] Explique em voz alta para o Dedé por que o pior caso para em quatro. [short pause] Quando terminar, clique em Concluir aula.
```
