# Aula 32 · Seguir, desfazer e explicar um procedimento

**Objetivo observável:** Desfazer um procedimento de dois passos do último para o primeiro com as operações inversas, escrever o procedimento como função e a volta como a inversa na ordem contrária, conferir rodando para a frente e reconhecer quando a ordem dos passos importa e quando a volta não dá uma entrada inteira.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-32.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A pontuação do jogo do Dedé

**Clipe:** `video-32-ideia`

**Na tela:** No "No jogo que o Dedé publicou no Estúdio, a pontuação final é o tempo de sobrevivência vezes quatro, menos dez.", quarto do Dedé; ele na escrivaninha com o jogo aberto no segundo monitor e o placar 70 na tela. Helena à esquerda. No "Qual passo da pontuação você desfaria primeiro?", pausa de 3 s: a máquina de dois passos: caixa “× 4”, depois caixa “− 10”, e a saída 70; a entrada é um ponto de interrogação. No "Escreva a pontuação como uma função: f de x é igual a quatro x menos dez, em que x é o tempo e f de x, os pontos.", embaixo da máquina, f(x) = 4x − 10; sob o x, “tempo”; sob f(x), “pontos”. No "O último passo feito é o primeiro a ser desfeito, como tirar o tênis antes da meia.", setas de volta embaixo da máquina: 70 + 10 = 80, depois 80 ÷ 4 = 20; o tênis e a meia em miniatura ao lado. No "Em geral, f inversa de y é igual a y mais dez, dividido por quatro.", embaixo: f⁻¹(y) = (y + 10) ÷ 4 e a linha f⁻¹(f(x)) = (4x − 10 + 10) ÷ 4 = x. No "No quadro, a afirmação: toda máquina de dois passos pode ser desfeita.", quadro de fronteira: em Afirmação, “Toda máquina de dois passos pode ser desfeita”; em Casos, “× 4, − 10” com um visto e “× 0, + 3” com as entradas 1, 5 e 9 saindo todas 3. No "A condição que a salva: nenhum passo multiplica por zero.", em Condição: “nenhum passo multiplica por zero”. No "Explique em voz alta, para o Dedé, por que a volta começa somando dez e não dividindo por quatro.", pausa de 3 s: volta ao quarto com a máquina, a notação e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé publicou no Estúdio, a pontuação final é o tempo de sobrevivência vezes quatro, menos dez. Uma jogadora fez setenta pontos e quer saber o tempo dela. [curious] Qual passo da pontuação você desfaria primeiro? [short pause] [confident, clear, unhurried voice] Escreva a pontuação como uma função: f de x é igual a quatro x menos dez, em que x é o tempo e f de x, os pontos. [pleased, lively voice] O último passo feito é o primeiro a ser desfeito, como tirar o tênis antes da meia. Setenta mais dez, oitenta; oitenta dividido por quatro, vinte segundos. [confident, clear, unhurried voice] Em geral, f inversa de y é igual a y mais dez, dividido por quatro. E vale sempre: aplicando a volta depois da ida, quatro x menos dez mais dez, dividido por quatro, dá x, para qualquer número x. [thoughtful] No quadro, a afirmação: toda máquina de dois passos pode ser desfeita. A máquina do Dedé confirma. Mas uma máquina que multiplica por zero e soma três dá três para qualquer entrada, e a saída não diz de onde veio. [pleased, lively voice] A condição que a salva: nenhum passo multiplica por zero. Aí cada passo tem o seu inverso. [upbeat, encouraging voice] Explique em voz alta, para o Dedé, por que a volta começa somando dez e não dividindo por quatro. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Tentar entradas ou desfazer

**Clipe:** `video-32-aplicar`

**Na tela:** No "Na feira de ciências, a máquina da dupla soma oito ao número de entrada e depois multiplica por três.", bancada de projeto; Dedé e Debinha diante de uma máquina de papelão com duas caixas, “+ 8” e “× 3”, e a saída 51. Helena à esquerda. No "O Dedé tentou entradas numa tabela: cinco deu trinta e nove, pouco; nove deu cinquenta e um.", na metade esquerda, a tabela do Dedé cresce linha a linha: entrada 5 → 39; entrada 9 → 51 com um visto. No "A Debinha desfez do fim para o começo: cinquenta e um dividido por três, dezessete; dezessete menos oito, nove.", na metade direita, na mesma altura, as setas de volta: 51 ÷ 3 = 17, 17 − 8 = 9. No "As duas acharam nove.", pausa de 3 s: as duas metades paradas, lado a lado. No "A tabela mostra a máquina rodando para a frente e serve para conferir, mas acha a entrada por tentativa.", embaixo da tabela, o rótulo “Confere”; embaixo das setas, “Acha direto”; a seta (9 + 8) × 3 = 51 liga as duas. No "Agora é a sua vez, com outra máquina.", fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. No "A máquina divide por três e depois soma catorze.", visual do jogo: as caixas “÷ 3” e “+ 14” em fila, a saída 39 e a entrada vazia. No "Antes de desfazer, aposte: a entrada é maior ou menor que a saída trinta e nove?", pausa de 3 s: nenhuma seta de volta aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, a máquina da dupla soma oito ao número de entrada e depois multiplica por três. Saiu cinquenta e um. [engaging, energetic, conversational voice] O Dedé tentou entradas numa tabela: cinco deu trinta e nove, pouco; nove deu cinquenta e um. A Debinha desfez do fim para o começo: cinquenta e um dividido por três, dezessete; dezessete menos oito, nove. [curious] As duas acharam nove. Qual delas serviria para qualquer saída, sem sorte? [short pause] [pleased, lively voice] A tabela mostra a máquina rodando para a frente e serve para conferir, mas acha a entrada por tentativa. A volta da Debinha acha a entrada direto, para qualquer saída. E as duas se completam: depois de desfazer, rode a máquina para a frente e confira a saída. [upbeat, encouraging voice] Agora é a sua vez, com outra máquina. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir. [engaging, energetic, conversational voice] A máquina divide por três e depois soma catorze. Saiu trinta e nove. [curious] Antes de desfazer, aposte: a entrada é maior ou menor que a saída trinta e nove? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** A máquina divide por 3 e depois soma 14. Saiu 39. Qual era a entrada? Desfaça um passo. Rever: “No vídeo: o último passo feito é o primeiro a ser desfeito.”
2. **Agora outro caso:** Nova máquina: − 6 e depois × 4. Saiu 92. Desfaça os passos e ache a entrada. Rever: “No vídeo: depois de desfazer, rode a máquina para a frente e confira a saída.”

**Verificação da apostila:** Uma máquina dobra e depois soma 5. Sua saída foi 17. Qual era a entrada? Referência para quem acompanha: Desfaça na ordem inversa: (17−5)/2=6.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
