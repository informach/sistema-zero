# Aula 19 · Códigos e números escondidos

**Objetivo observável:** Descobrir o valor escondido num código tirando dos dois lados o que já se conhece e repartindo o resto, começando pela pista de um símbolo só e conferindo os valores em todas as pistas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-19.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Tirar o que você já conhece

**Clipe:** `video-19-ideia`

**Na tela:** No "O clube de enigmas da escola deixou um desafio na bancada: uma balança reta, com três caixas iguais e quatro pesinhos de um lado, e vinte e cinco pesinhos do outro.", laboratório maker; na bancada, uma balança de pratos reta: à esquerda, 3 caixas fechadas iguais e 4 pesinhos; à direita, 25 pesinhos. Dedé e Debinha olhando. Helena à esquerda. No "Quantos pesinhos tem em cada caixa?", pausa de 3 s: nada se mexe; na área Problema do quadro de investigação, uma caixa com um ponto de interrogação. No "É só repartir os vinte e cinco pesinhos pelas três caixas.", Dedé fala, apontando os pratos; um balão de pensamento sobre ele com 25 ÷ 3; nada mais se mexe. No "Só que vinte e cinco em três não dá um número inteiro.", os 4 pesinhos soltos piscam no prato. No "A Debinha fez diferente: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou.", quatro pesinhos saem da esquerda e quatro da direita, juntos; a balança continua reta: 3 caixas contra 21. No "Repartindo vinte e um em três grupos iguais, dá sete em cada caixa.", os 21 pesinhos se separam em três grupos de 7, um embaixo de cada caixa. No "E a conferência é na balança do começo: sete, mais sete, mais sete, mais quatro dá vinte e cinco.", cada caixa se abre e mostra 7 pesinhos; com os 4 soltos, são 25 contra 25, e a balança fica reta. No "Dá para escrever o enigma com uma letra, o c, que guarda o lugar do número escondido em cada caixa: três c mais quatro é igual a vinte e cinco.", embaixo da balança, 3c + 4 = 25; uma seta liga o c a uma das caixas e o 4 aos pesinhos soltos. No "Com o dedo no ar, desenhe a balança e mostre o que sai de cada prato primeiro.", pausa de 3 s: a balança do começo de volta, com as caixas fechadas, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O clube de enigmas da escola deixou um desafio na bancada: uma balança reta, com três caixas iguais e quatro pesinhos de um lado, e vinte e cinco pesinhos do outro. [curious] Quantos pesinhos tem em cada caixa? [short pause] [confident, clear, unhurried voice] É só repartir os vinte e cinco pesinhos pelas três caixas. [thoughtful] Só que vinte e cinco em três não dá um número inteiro. E, assim, os quatro pesinhos soltos também seriam repartidos, como se estivessem dentro das caixas. [confident, clear, unhurried voice] A Debinha fez diferente: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou. Saem quatro pesinhos de cada prato, e a balança continua reta: três caixas contra vinte e um. Repartindo vinte e um em três grupos iguais, dá sete em cada caixa. [pleased, lively voice] E a conferência é na balança do começo: sete, mais sete, mais sete, mais quatro dá vinte e cinco. Os dois pratos batem. [engaging, energetic, conversational voice] Dá para escrever o enigma com uma letra, o c, que guarda o lugar do número escondido em cada caixa: três c mais quatro é igual a vinte e cinco. [upbeat, encouraging voice] Com o dedo no ar, desenhe a balança e mostre o que sai de cada prato primeiro. [short pause] Saem quatro unidades de cada prato. O equilíbrio continua.
```

## Parte 2 · Começar pela pista mais simples

**Clipe:** `video-19-aplicar`

**Na tela:** No "O clube mandou para a Debinha uma mensagem cifrada com três pistas.", quarto da Debinha; ela e o Dedé diante do notebook com a mensagem; as três pistas aparecem uma de cada vez, com os desenhos do coração e do sol. Helena à esquerda. No "A Debinha chutou os dois de uma vez: cinco e cinco.", na metade esquerda, a tabela de chutes da Debinha: coração 5, sol 5; a pista 2 com um sinal de certo e a pista 1 com um X. No "O Dedé começou pela primeira pista, que tem um símbolo só: dois corações valem doze, então cada coração vale seis.", na metade direita, na mesma altura: dois corações = 12 e, embaixo, um coração = 6. No "E o sol, quanto vale?", pausa de 3 s: nada se mexe; a pista 2 pulsa. No "Na segunda pista, coração mais sol vale dez.", na metade direita, sol = 4. No "Se já passou na segunda pista, precisa mesmo conferir a terceira?", o Zappy aparece no canto do notebook, longe das contas, e fala; nada mais se mexe. No "Precisa, Zappy: o chute da Debinha também passou numa pista só.", a pista 3 acende com 4 + 4 + 6 = 14 e um sinal de certo. No "O chute pode até acertar uma pista por sorte.", as duas metades lado a lado: a tabela de chutes com um X e as contas do Dedé com três sinais de certo. No "Agora é a sua vez, com a balança.", fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 9”, “Repartir”, “Conferir”. No "As duas peças são iguais, e com nove cubinhos elas equilibram dezessete.", visual do jogo: a balança reta com as duas peças iguais e nove cubinhos de um lado, dezessete do outro. No "Antes de tirar qualquer cubinho, aposte: cada peça vale mais ou menos que nove?", pausa de 3 s: nenhum cubinho sai.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O clube mandou para a Debinha uma mensagem cifrada com três pistas. Coração mais coração vale doze. Coração mais sol vale dez. E sol mais sol mais coração vale catorze. [engaging, energetic, conversational voice] A Debinha chutou os dois de uma vez: cinco e cinco. Deu certo na segunda pista, mas na primeira deu dez, e não doze. O Dedé começou pela primeira pista, que tem um símbolo só: dois corações valem doze, então cada coração vale seis. [curious] E o sol, quanto vale? [short pause] [confident, clear, unhurried voice] Na segunda pista, coração mais sol vale dez. Com o coração valendo seis, sobram quatro para o sol. [curious] Se já passou na segunda pista, precisa mesmo conferir a terceira? [confident, clear, unhurried voice] Precisa, Zappy: o chute da Debinha também passou numa pista só. Quatro, mais quatro, mais seis dá catorze. [pleased, lively voice] O chute pode até acertar uma pista por sorte. Por isso, comece pela pista que tem um símbolo só e confira os valores em todas as pistas. [upbeat, encouraging voice] Agora é a sua vez, com a balança. O plano tem três passos: tirar o nove, repartir e conferir. [engaging, energetic, conversational voice] As duas peças são iguais, e com nove cubinhos elas equilibram dezessete. [curious] Antes de tirar qualquer cubinho, aposte: cada peça vale mais ou menos que nove? [short pause] [upbeat, encouraging voice] Retire os cubinhos dos dois pratos e confira.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** As duas peças são iguais. Tire 9 cubinhos dos dois lados, um de cada vez. Rever: “No vídeo: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou.”
2. **Agora outro caso:** Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1. Rever: “No vídeo: comece pela pista que tem um símbolo só e confira os valores em todas as pistas.”

**Verificação da apostila:** Duas peças iguais e mais 6 unidades somam 16. Quanto vale cada peça? Referência para quem acompanha: Retire 6: sobram 10; divida por duas peças: 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
