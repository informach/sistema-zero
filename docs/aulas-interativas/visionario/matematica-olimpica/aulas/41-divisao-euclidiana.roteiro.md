# Aula 41 · Dividir em etapas e interpretar o resto

**Objetivo observável:** Dividir em etapas, tirando grupos de cem, de dez e de um, escrever o resultado como a = bq + r com 0 ≤ r < b, explicar por que essa condição torna o quociente e o resto únicos e achar o resto olhando só o que passa de um múltiplo do divisor.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-41.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um resto só

**Clipe:** `video-41-ideia`

**Na tela:** No "A gráfica entregou três mil duzentos e cinquenta convites da formatura, e o Dedé vai empacotar em pacotes de oito.", bancada de projeto; caixas com 3 250 convites e uma pilha de pacotes vazios com “8” na etiqueta. Dedé com a primeira caixa, Debinha com a lista. Helena à esquerda. No "Ele tirou em etapas: quatrocentos pacotes de uma vez usam três mil e duzentos e deixam cinquenta; dez pacotes já não cabem; seis pacotes usam quarenta e oito e deixam dois.", três etapas em fila: 400 × 8 = 3 200, restam 50; 10 × 8 = 80 não cabe; 6 × 8 = 48, restam 2. No "O registro é a igualdade: três mil duzentos e cinquenta é oito vezes quatrocentos e seis, mais dois.", embaixo: 3 250 = 8 × 406 + 2 e, abaixo, a = bq + r, 0 ≤ r < b; a legenda: a = total; b = tamanho do pacote, inteiro positivo; q = pacotes cheios; r = o que sobra. No "A Debinha escreveu outra igualdade verdadeira: oito vezes quatrocentos e cinco, mais dez.", pausa de 3 s: 3 250 = 8 × 405 + 10 aparece ao lado, com um ponto de interrogação. No "Não serve: dez é maior que oito, e nessa sobra ainda cabe um pacote.", prova em três linhas: bq + r = bq′ + r′; b(q − q′) = r′ − r; −b < r′ − r < b ⇒ r′ − r = 0, q = q′. No "E se o total fosse negativo, o resto também ficaria negativo?", o Zappy aparece ao lado da igualdade; um “−17” surge no lugar do total. No "Com a mesma condição, não.", −17 = 5 × (−4) + 3, com 0 ≤ 3 < 5 aceso; riscado ao lado: −17 = 5 × (−3) − 2. No "Explique em voz alta por que o resto da divisão por oito nunca pode ser oito.", pausa de 3 s: volta à bancada com a igualdade e a prova, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A gráfica entregou três mil duzentos e cinquenta convites da formatura, e o Dedé vai empacotar em pacotes de oito. [engaging, energetic, conversational voice] Ele tirou em etapas: quatrocentos pacotes de uma vez usam três mil e duzentos e deixam cinquenta; dez pacotes já não cabem; seis pacotes usam quarenta e oito e deixam dois. [confident, clear, unhurried voice] O registro é a igualdade: três mil duzentos e cinquenta é oito vezes quatrocentos e seis, mais dois. Em geral, a é igual a b vezes q, mais r, com r maior ou igual a zero e menor que b. O a é o total, o b o tamanho do pacote, o q conta os pacotes cheios e o r é o que sobra. [curious] A Debinha escreveu outra igualdade verdadeira: oito vezes quatrocentos e cinco, mais dez. Ela também serve de divisão? [short pause] [thoughtful] Não serve: dez é maior que oito, e nessa sobra ainda cabe um pacote. É a condição do resto que torna q e r únicos. Se houvesse duas divisões, a diferença dos restos seria um múltiplo de b, e menor que b. Então seria zero. [curious] E se o total fosse negativo, o resto também ficaria negativo? [thoughtful] Boa pergunta, Zappy! Com a mesma condição, não. Menos dezessete é cinco vezes menos quatro, mais três: o resto continua entre zero e quatro. [upbeat, encouraging voice] Explique em voz alta por que o resto da divisão por oito nunca pode ser oito. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Os grupos ou só o que sobra

**Clipe:** `video-41-aplicar`

**Na tela:** No "Hoje é quarta-feira, e o curso técnico do Dedé termina daqui a mil dias.", sala do Ensino Médio; no mural, o calendário com a quarta-feira de hoje marcada e um cartão “daqui a 1 000 dias”. Helena à esquerda. No "Dedé, sua formatura do técnico vai cair em que dia da semana?", Debinha fala, virada para o Dedé, apontando o cartão no mural; nada mais se mexe. No "A Debinha tirou grupos de sete em etapas: cem grupos de uma vez, depois quatro grupos de dez e dois de um, e sobraram seis dias.", metade esquerda: o estoque de 1 000 com as tiradas 700, 280, 14 marcadas e “restam 6”. No "O Dedé não contou os grupos.", metade direita, o mesmo 1 000 de partida: 1 000 = 700 + 280 + 20; 700 e 280 riscados em verde (múltiplos de 7); 20 = 7 × 2 + 6. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado; a terça-feira acende no calendário. No "As etapas da Debinha dão o quociente e o resto juntos.", embaixo da Debinha, o rótulo “Dá q e r”; embaixo do Dedé, “Só o resto, mais rápido”, e: (bq + r) + bk = b(q + k) + r. No "No quadro de fronteira, o Dedé testou: o resto da divisão por oito é igual ao resto da divisão por quatro.", quadro de fronteira. Afirmação: “Resto por 8 = resto por 4.” Casos: 3 250 → 2 e 2 (confirma); 3 254 → 6 e 2 (derruba, com contorno laranja); dividir por 3 (nem testa). Condição: “o resto por 8 é menor que 4”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 41; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. No "No estoque, seis mil e cinquenta e três, em grupos de nove.", visual do jogo: o estoque com 6 053 e os botões de 100, de 10 e de 1 grupo de 9. No "Faça a sua aposta: o número de grupos passa de seiscentos?", pausa de 3 s: nenhum grupo sai do estoque.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Hoje é quarta-feira, e o curso técnico do Dedé termina daqui a mil dias. [curious] Dedé, sua formatura do técnico vai cair em que dia da semana? [engaging, energetic, conversational voice] A Debinha tirou grupos de sete em etapas: cem grupos de uma vez, depois quatro grupos de dez e dois de um, e sobraram seis dias. [confident, clear, unhurried voice] O Dedé não contou os grupos. Ele partiu mil em setecentos, mais duzentos e oitenta, mais vinte: os dois primeiros já são múltiplos de sete, e vinte deixa seis. Tire o que já é múltiplo de sete e olhe só o que sobra. [curious] Os dois acharam seis, e daqui a mil dias é terça-feira. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] As etapas da Debinha dão o quociente e o resto juntos. O atalho do Dedé dá só o resto, mas é rápido e prova uma regra: somar um múltiplo de sete não muda o resto, porque b vezes q mais r, mais b vezes k, ainda deixa r. [thoughtful] No quadro de fronteira, o Dedé testou: o resto da divisão por oito é igual ao resto da divisão por quatro. Três mil duzentos e cinquenta confirma, com dois e dois. Três mil duzentos e cinquenta e quatro derruba: seis e dois. A condição que salva é o resto por oito ser menor que quatro. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, grupos grandes; depois, grupos menores; e, por fim, o que sobra. [engaging, energetic, conversational voice] No estoque, seis mil e cinquenta e três, em grupos de nove. [curious] Faça a sua aposta: o número de grupos passa de seiscentos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Qual é o resto de 6053 dividido por 9? Tire grupos de 9 do estoque. Rever: “No vídeo: a é igual a b vezes q, mais r, com r maior ou igual a zero e menor que b.”
2. **Agora outro caso:** Agora 2026 dividido por 7. Tire os grupos e digite só o resto. Rever: “No vídeo: tire o que já é múltiplo de sete e olhe só o que sobra.”

**Verificação da apostila:** Qual é o resto de 1125 dividido por 7? Referência para quem acompanha: 1125=7×160+5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
