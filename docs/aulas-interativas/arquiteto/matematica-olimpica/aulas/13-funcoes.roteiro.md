# Aula 13 · Ligar tabelas, expressões e gráficos

**Objetivo observável:** Escrever duas situações como regras de entrada e saída, achar na tabela a entrada em que as duas saídas empatam, conferir pela expressão tirando o mesmo dos dois lados, ler o empate no gráfico e responder com a entrada, não com a saída.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-13.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois planos, um empate

**Clipe:** `video-13-ideia`

**Na tela:** No "O Dedé e a Debinha estão escolhendo planos de celular.", quarto da Debinha; no notebook, dois cartões de plano: “R$ 10 + R$ 2 por GB” e “R$ 16 + R$ 1 por GB”. Dedé sentado ao lado com o celular. Helena à esquerda. No "O meu plano começa em dez, então sai sempre mais barato.", Dedé fala, mostrando o celular; o quadro de investigação aparece com “o plano de R$ 10 é sempre mais barato?” na área Hipótese. No "E você, o que aposta?", pausa de 3 s: nada se mexe. No "Veja os planos como regras de entrada e saída.", f(x) = 2x + 10 e g(x) = x + 16; embaixo de x, “gigas: a entrada”; embaixo de f(x), “preço do plano do Dedé: a saída”; embaixo de 2x, “2 reais por giga”. No "Na tabela, x anda de um em um.", uma tabela deitada com x de 0 a 8 e as linhas f e g; as colunas acendem uma a uma: 10 e 16, 12 e 17, 14 e 18… e a distância embaixo: 6, 5, 4…. No "Em x igual a seis, os dois planos custam vinte e dois reais, e depois o do Dedé fica mais caro.", a coluna x = 6 ganha contorno: 22 e 22; na coluna x = 7, 24 e 23; a hipótese ganha um risco. No "A expressão confirma a tabela.", 2x + 10 = x + 16; um x some dos dois lados: x + 10 = 16; o 10 some dos dois lados: x = 6. No "No gráfico, as retas se cruzam no ponto seis, vinte e dois.", um gráfico com eixo x “gigas” e eixo y “reais”; as duas retas se cruzam em (6, 22); o 6 do eixo x acende; o 22 do eixo y fica cinza. No "Diga em voz alta o que o seis e o vinte e dois querem dizer no ponto do cruzamento.", pausa de 3 s: o gráfico parado, com o ponto do cruzamento marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé e a Debinha estão escolhendo planos de celular. O do Dedé cobra dez reais fixos e mais dois por giga; o da Debinha, dezesseis fixos e mais um por giga. [confident, clear, unhurried voice] O meu plano começa em dez, então sai sempre mais barato. [curious] E você, o que aposta? [short pause] [confident, clear, unhurried voice] Veja os planos como regras de entrada e saída. A entrada x é o número de gigas, e a saída é o preço: f de x é igual a dois x mais dez, e g de x é igual a x mais dezesseis. Cada entrada dá uma única saída. Na tabela, x anda de um em um. A cada passo, f sobe dois e g sobe um, então a distância entre eles cai um. [pleased, lively voice] Em x igual a seis, os dois planos custam vinte e dois reais, e depois o do Dedé fica mais caro. Um contraexemplo, sete gigas, derruba o sempre. [confident, clear, unhurried voice] A expressão confirma a tabela. Dois x mais dez igual a x mais dezesseis; tire x dos dois lados: x mais dez igual a dezesseis; tire dez: x igual a seis. [interested, animated voice] No gráfico, as retas se cruzam no ponto seis, vinte e dois. A pergunta é com quantos gigas empatam: a resposta é a entrada, e não a saída. [upbeat, encouraging voice] Diga em voz alta o que o seis e o vinte e dois querem dizer no ponto do cruzamento. [short pause] Seis gigas, vinte e dois reais. Os dois planos passam por esse ponto.
```

## Parte 2 · A tabela ou a distância

**Clipe:** `video-13-ideia-1`

**Na tela:** No "Na campanha de doações do grêmio, o nono A já tinha doze cestas básicas e junta três por semana.", sala do grêmio; no quadro branco, “9º A: 12 + 3 por semana” e “9º B: 20 + 1 por semana”; pilhas de cestas no canto. Dedé e Debinha de uniforme. Helena à esquerda. No "Uma colega escreveu em linhas: na semana zero o nono B tem mais; na semana um, ainda tem mais; então sempre terá mais.", uma solução em três linhas numeradas: 1. “Semana 0: 12 e 20.” 2. “Semana 1: 15 e 21.” 3. “O 9º B sempre terá mais.”. No "Que critério derruba a linha três?", pausa de 3 s: nada se mexe; a linha 3 pulsa. No "A Debinha procurou um contraexemplo e continuou a tabela, semana a semana: a diferença caiu de oito para seis, depois quatro, dois, e zerou na semana quatro.", na metade esquerda, a tabela da Debinha: semanas 0 a 4, com 12 e 20, 15 e 21, 18 e 22, 21 e 23, 24 e 24; a diferença embaixo: 8, 6, 4, 2, 0. No "O Dedé olhou só a distância: ela começa em oito e cai dois por semana, porque três menos um é dois.", na metade direita, na mesma altura: “distância: 20 − 12 = 8”, “cai 3 − 1 = 2 por semana”, “8 ÷ 2 = 4”. No "O que cada jeito mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A tabela mostra cada semana e derruba o sempre com um contraexemplo.", embaixo da tabela, “Mostra cada semana”; embaixo da distância, “Vale para quaisquer números”; um cartão “3 = 3 por semana → nunca empata”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Avançar x”, “Achar o empate”, “Pela regra”. No "Em x igual a zero, f dá três, e g dá sete.", visual do jogo: a tabela deitada só com a coluna x = 0, f = 3 e g = 7, e o gráfico com os dois primeiros pontos. No "Antes de avançar, aposte: a saída de f vai alcançar a de g?", pausa de 3 s: nenhuma coluna nova.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na campanha de doações do grêmio, o nono A já tinha doze cestas básicas e junta três por semana. O nono B tinha vinte e junta uma por semana. [thoughtful] Uma colega escreveu em linhas: na semana zero o nono B tem mais; na semana um, ainda tem mais; então sempre terá mais. [curious] Que critério derruba a linha três? [short pause] [engaging, energetic, conversational voice] A Debinha procurou um contraexemplo e continuou a tabela, semana a semana: a diferença caiu de oito para seis, depois quatro, dois, e zerou na semana quatro. O Dedé olhou só a distância: ela começa em oito e cai dois por semana, porque três menos um é dois. Oito dividido por dois: semana quatro. [curious] O que cada jeito mostra que o outro não mostra? [short pause] [pleased, lively voice] A tabela mostra cada semana e derruba o sempre com um contraexemplo. A distância do Dedé vale para quaisquer números e diz quando nunca há empate: se as duas turmas juntassem o mesmo por semana. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: avançar x, achar o empate e conferir pela regra. [engaging, energetic, conversational voice] Em x igual a zero, f dá três, e g dá sete. [curious] Antes de avançar, aposte: a saída de f vai alcançar a de g? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Em x = 0, f dá 3 e g dá 7. Avance x, um passo por vez. Rever: “No vídeo: tire x dos dois lados.”
2. **Agora outro caso:** Agora f(x) = 2x + 2 e g(x) = x + 8. Avance x e ache o empate. Rever: “No vídeo: a resposta é a entrada, e não a saída.”

**Verificação da apostila:** As regras f(x)=2x+4 e g(x)=x+8 têm a mesma saída para qual x? Referência para quem acompanha: 2x+4=x+8; x=4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: quilômetros ou reais?

**Clipe:** `video-13-conferir`

**Na tela:** No "Para ir ao treino de robótica, a Debinha comparou dois aplicativos de transporte.", cozinha; Debinha com o celular na mão; na tela grande, “App 1: R$ 5 + R$ 3 por km” e “App 2: R$ 9 + R$ 2 por km”; Dedé apoiado na bancada. Helena à esquerda. No "Para saber com quantos quilômetros os dois custam o mesmo, ela escreveu quatro linhas.", a solução da Debinha em linhas numeradas: 1. “f(x) = 3x + 5 e g(x) = 2x + 9.” 2. “Tabela: x = 0, 1, 2, 3, 4.” 3. “Em x = 4, os dois dão 17.” 4. “Resposta: empatam em 17 km.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe. No "Na linha quatro.", na linha 3, o 4 ganha a etiqueta “km, entrada” e o 17, “reais, saída”; a linha 4 ganha contorno. No "Substituindo dezessete quilômetros nas regras, o primeiro aplicativo cobraria cinquenta e seis reais, e o segundo, quarenta e três: nada de empate.", ao lado: f(17) = 3 × 17 + 5 = 56 e g(17) = 2 × 17 + 9 = 43, com um x. No "A Debinha corrigiu: os dois empatam em quatro quilômetros, e nesse ponto cada corrida custa dezessete reais.", a Debinha troca a linha 4 por “Resposta: empatam em 4 km, a R$ 17 cada.”. No "Justifique em voz alta qual número responde quando os preços empatam e qual responde quanto custa.", pausa de 3 s: a solução corrigida parada, com as etiquetas de unidade.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para ir ao treino de robótica, a Debinha comparou dois aplicativos de transporte. O primeiro cobra cinco reais mais três por quilômetro; o segundo, nove reais mais dois por quilômetro. [engaging, energetic, conversational voice] Para saber com quantos quilômetros os dois custam o mesmo, ela escreveu quatro linhas. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha quatro. As três primeiras estão certas. O critério é conferir a unidade de cada número: o x são quilômetros, a entrada; o dezessete são reais, a saída. [confident, clear, unhurried voice] Substituindo dezessete quilômetros nas regras, o primeiro aplicativo cobraria cinquenta e seis reais, e o segundo, quarenta e três: nada de empate. [pleased, lively voice] A Debinha corrigiu: os dois empatam em quatro quilômetros, e nesse ponto cada corrida custa dezessete reais. [upbeat, encouraging voice] Justifique em voz alta qual número responde quando os preços empatam e qual responde quanto custa. [short pause] Quatro quilômetros é quando empatam. Dezessete reais é quanto cada um cobra.
```
