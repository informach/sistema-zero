# Aula 25 · Retas, planos e distâncias em três dimensões

**Objetivo observável:** Achar o parâmetro t em que a reta t · (1, 2, 3) encontra o plano x + y + z = d substituindo as coordenadas da reta na equação do plano, conferir o ponto no desenho e explicar quando a reta encontra o plano e como o t muda com o número do plano.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-25.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O drone e o teto de segurança

**Clipe:** `video-25-ideia`

**Na tela:** No "No laboratório de robótica, o drone da Debinha sai do chão e sobe em linha reta: a cada segundo, anda dois para leste, um para norte e dois para cima.", laboratório de robótica; o drone parado na bancada, os eixos x, y e z desenhados por cima, com a seta (2, 1, 2). Dedé e Debinha diante da gaiola. Helena à esquerda. No "Em símbolos, P igual a t vezes dois, um, dois.", embaixo da cena: P = t · (2, 1, 2), com “t: tempo em segundos” e “P: a posição do drone” escritos embaixo de cada símbolo. No "A gaiola tem um plano de segurança: xis mais ípsilon mais zê igual a quarenta.", um triângulo transparente corta os três eixos em 40; o drone parado na origem. No "É só pegar o número do plano: t igual a quarenta.", Dedé fala, escrevendo ao lado: “t = 40?”; nada mais se mexe. No "Como conferir essa hipótese sem voar o drone?", pausa de 3 s: nada se mexe; o ponto de interrogação pulsa. No "Substituir as coordenadas da reta na equação do plano dá uma equação só em t.", embaixo: x = 2t, y = t, z = 2t; depois 2t + t + 2t = 5t = 40 e t = 8; o “t = 40?” fica riscado. No "Isso vale para qualquer direção a, b, c que sai da origem: a soma dá t vezes a mais b mais c, e o t é o número do plano dividido por essa soma, desde que ela não seja zero.", a generalização: P = t · (a, b, c) ⇒ x + y + z = t(a + b + c), t = d ÷ (a + b + c), com “a + b + c ≠ 0” embaixo. No "A Debinha levou ao quadro de fronteira uma afirmação: o ponto em que o drone fura o plano sempre tem coordenadas inteiras.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “O ponto de encontro tem coordenadas inteiras.”. No "Com o plano quarenta, o ponto é dezesseis, oito, dezesseis: confirma.", na área Casos: plano 40 → (16, 8, 16) com um visto verde; plano 42 → t = 8,4 e (16,8; 8,4; 16,8) com um x vermelho. No "Que condição deixa a afirmação verdadeira?", pausa de 3 s: nada se mexe; a área Condição, vazia, pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No laboratório de robótica, o drone da Debinha sai do chão e sobe em linha reta: a cada segundo, anda dois para leste, um para norte e dois para cima. [confident, clear, unhurried voice] Em símbolos, P igual a t vezes dois, um, dois. O t é o tempo em segundos, e P é o ponto onde o drone está. [engaging, energetic, conversational voice] A gaiola tem um plano de segurança: xis mais ípsilon mais zê igual a quarenta. Quando o drone chega nele? [confident, clear, unhurried voice] É só pegar o número do plano: t igual a quarenta. [curious] Como conferir essa hipótese sem voar o drone? [short pause] [confident, clear, unhurried voice] Substituir as coordenadas da reta na equação do plano dá uma equação só em t. Dois t mais t mais dois t é cinco t, e cinco t igual a quarenta dá t igual a oito. Com quarenta, o drone teria passado muito do plano. [thoughtful] Isso vale para qualquer direção a, b, c que sai da origem: a soma dá t vezes a mais b mais c, e o t é o número do plano dividido por essa soma, desde que ela não seja zero. A Debinha levou ao quadro de fronteira uma afirmação: o ponto em que o drone fura o plano sempre tem coordenadas inteiras. [confident, clear, unhurried voice] Com o plano quarenta, o ponto é dezesseis, oito, dezesseis: confirma. Com o plano quarenta e dois, cinco t igual a quarenta e dois dá t igual a oito vírgula quatro, e o ponto tem vírgula. [curious] Que condição deixa a afirmação verdadeira? [short pause] [upbeat, encouraging voice] Agora clique em Próxima parte.
```

## Parte 2 · Mudar o número do plano

**Clipe:** `video-25-aplicar`

**Na tela:** No "Na condição do quadro, o número do plano precisa ser múltiplo da soma das coordenadas da direção.", laboratório; no notebook, P = t · (2, 2, 1) e dois planos: x + y + z = 20 e x + y + z = 45. Dedé e Debinha à bancada. Helena à esquerda. No "A Debinha foi andando com o ponto no desenho, um segundo de cada vez, e somando: cinco, dez, quinze, vinte.", na metade esquerda, o desenho com o ponto subindo pela reta e o mostrador: 5, 10, 15, 20 → t = 4; depois até 45 → t = 9. No "O Dedé escreveu cinco t igual ao número do plano.", na metade direita, na mesma altura: 5t = d, t = d ÷ 5; 20 ÷ 5 = 4 e 45 ÷ 5 = 9. No "E se a reta não saísse da origem, as duas contas ainda dariam o mesmo t?", pausa de 3 s: as duas metades paradas; a reta ganha um ponto de partida fora da origem, piscando. No "O desenho da Debinha continua funcionando, porque ela soma o ponto de verdade.", na metade esquerda, um visto; na direita, 5t vira 3 + 5t, e “sai da origem” aparece embaixo da proporção. No "O método do Dedé chega a qualquer plano sem andar ponto a ponto; o desenho da Debinha mostra o ponto atravessando e serve de conferência.", as duas metades lado a lado; embaixo da do Dedé, “qualquer plano, sem andar”; embaixo da da Debinha, “conferir no desenho”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Substituir”, “Achar t”, “Conferir no desenho”. No "O ponto P anda na reta t vezes um, dois, três, e o plano é xis mais ípsilon mais zê igual a quarenta e dois.", visual do jogo: os eixos, a reta t · (1, 2, 3) com marcas nos t inteiros, o triângulo do plano x + y + z = 42 e o ponto P na origem. No "Antes de substituir, aposte: o t fica perto de quarenta e dois, perto de vinte e um ou abaixo de dez?", pausa de 3 s: o ponto P não sai da origem.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na condição do quadro, o número do plano precisa ser múltiplo da soma das coordenadas da direção. Agora o drone vai na direção dois, dois, um, e o plano muda de vinte para quarenta e cinco. [engaging, energetic, conversational voice] A Debinha foi andando com o ponto no desenho, um segundo de cada vez, e somando: cinco, dez, quinze, vinte. No vinte, t igual a quatro. Para quarenta e cinco, seguiu até t igual a nove. O Dedé escreveu cinco t igual ao número do plano. Se o número do plano muda, o t muda na mesma proporção. Vinte dividido por cinco, quatro; quarenta e cinco dividido por cinco, nove. [curious] E se a reta não saísse da origem, as duas contas ainda dariam o mesmo t? [short pause] [thoughtful] O desenho da Debinha continua funcionando, porque ela soma o ponto de verdade. A divisão do Dedé precisa de um ajuste: a soma ganha o número do ponto de partida, e a proporção só vale quando a reta sai da origem. [pleased, lively voice] O método do Dedé chega a qualquer plano sem andar ponto a ponto; o desenho da Debinha mostra o ponto atravessando e serve de conferência. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: substituir, achar t e conferir no desenho. [engaging, energetic, conversational voice] O ponto P anda na reta t vezes um, dois, três, e o plano é xis mais ípsilon mais zê igual a quarenta e dois. [curious] Antes de substituir, aposte: o t fica perto de quarenta e dois, perto de vinte e um ou abaixo de dez? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 42? Substitua primeiro. Rever: “No vídeo: Substituir as coordenadas da reta na equação do plano dá uma equação só em t.”
2. **Agora outro caso:** Agora o plano é x + y + z = 30. Qual t põe P nele? Rever: “No vídeo: Se o número do plano muda, o t muda na mesma proporção.”

**Verificação da apostila:** Na reta (x,y,z)=(0,0,0)+t(1,2,3), qual t produz um ponto no plano x+y+z=36? Referência para quem acompanha: t+2t+3t=36; t=6.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
