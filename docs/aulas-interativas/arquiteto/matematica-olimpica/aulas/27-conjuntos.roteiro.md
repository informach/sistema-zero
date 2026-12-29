# Aula 27 · Conjuntos que se sobrepõem

**Objetivo observável:** Contar quem está em pelo menos um de dois grupos pondo no meio dos aros quem está nos dois, separar só A e só B, e explicar por que a soma dos dois grupos conta o meio duas vezes.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-27.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Praia ou serra

**Clipe:** `video-27-ideia`

**Na tela:** No "Para escolher o destino da viagem de formatura, a turma votou: quarenta e dois querem praia, trinta querem serra, e doze aceitam os dois.", sala do 9º ano; no quadro branco, um guarda-sol com 42, uma montanha com 30 e os dois juntos com 12, cada um quando é falado; Dedé e Debinha de uniforme. Helena à esquerda. No "Quarenta e dois mais trinta: setenta e dois votos, fechou.", Dedé fala, diante do quadro branco; na área Hipótese do quadro de investigação: 42 + 30 = 72; nada mais se mexe. No "Só que a turma tem sessenta alunos, e todos votaram.", na área Problema, “turma: 60, todos votaram”, ao lado do 72. No "De onde vieram os doze votos a mais?", pausa de 3 s: nada se mexe; o 72 e o 60 pulsam. No "A Debinha desenhou dois aros que se cruzam, praia e serra.", na área Teste, dois aros que se cruzam, com o guarda-sol sobre um e a montanha sobre o outro; doze bolinhas entram no meio. No "Os doze do meio votaram nos dois: estão dentro dos quarenta e dois e também dentro dos trinta.", as bolinhas do meio piscam uma vez dentro de cada aro; as três regiões acendem com 30, 12 e 18; um 60 aparece embaixo. No "Na notação de conjuntos, quem está em A ou em B é o número de A, mais o de B, menos o de quem está em A e em B.", embaixo dos aros: n(A ∪ B) = n(A) + n(B) − n(A ∩ B), com “∪: ou” e “∩: e, o meio” embaixo dos símbolos; ao lado, 42 + 30 − 12 = 60. No "Diga em voz alta por que o meio entra uma vez só na conta.", pausa de 3 s: volta aos aros cheios e à fórmula, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para escolher o destino da viagem de formatura, a turma votou: quarenta e dois querem praia, trinta querem serra, e doze aceitam os dois. [confident, clear, unhurried voice] Quarenta e dois mais trinta: setenta e dois votos, fechou. [thoughtful] Só que a turma tem sessenta alunos, e todos votaram. [curious] De onde vieram os doze votos a mais? [short pause] [engaging, energetic, conversational voice] A Debinha desenhou dois aros que se cruzam, praia e serra. Quem aceita os dois fica no meio, dentro dos dois aros. [confident, clear, unhurried voice] Os doze do meio votaram nos dois: estão dentro dos quarenta e dois e também dentro dos trinta. Só praia são trinta, só serra são dezoito, e o meio tem doze: sessenta. Na notação de conjuntos, quem está em A ou em B é o número de A, mais o de B, menos o de quem está em A e em B. O menos tira a segunda contagem do meio. [upbeat, encouraging voice] Diga em voz alta por que o meio entra uma vez só na conta. [short pause] Quem está nos dois grupos entrou duas vezes. Tire só uma dessas entradas.
```

## Parte 2 · O meio grande

**Clipe:** `video-27-aplicar`

**Na tela:** No "Na feira de ciências, vinte e cinco trabalhos usam sensor, vinte e dois usam motor, e quinze usam os dois.", feira de ciências; no painel, um ícone de sensor com 25, um de motor com 22 e os dois juntos com 15; Dedé e Debinha de uniforme diante do painel. Helena à esquerda. No "O Dedé foi pela fórmula: vinte e cinco mais vinte e dois, menos quinze, dá trinta e dois trabalhos.", na metade esquerda do painel, a conta do Dedé: 25 + 22 − 15 = 32. No "A Debinha foi pelas regiões: só sensor são dez, só motor são sete, e o meio tem quinze.", na metade direita, na mesma altura, os aros da Debinha com 10, 15 e 7 nas regiões, acesos um de cada vez. No "Depois, o Dedé usou a fórmula nas regiões e escreveu em linhas: um, só sensor, dez.", a solução do Dedé em três linhas numeradas: “1. Só sensor: 10.”, “2. Só motor: 7.”, “3. Tiro o meio: 10 + 7 − 15 = 2.”. No "Pelo critério de contar cada trabalho uma vez só, qual linha falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; nos aros, o meio esvazia por um instante e volta a encher. No "A fórmula é rápida, mas só tira o meio quando os dois grupos o contam.", as duas metades lado a lado; os aros da Debinha ganham contorno. No "Agora é a sua vez, com dois aros.", fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”. No "Trinta e quatro usam A, vinte e sete usam B, e oito usam os dois.", visual do jogo: dois aros vazios, A e B, e os números 34, 27 e 8 ao lado, aparecendo quando falados. No "Antes de contar, aposte: quem usa pelo menos um dá trinta e quatro mais vinte e sete, sessenta e um, ou dá menos?", pausa de 3 s: nenhum número entra nos aros.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, vinte e cinco trabalhos usam sensor, vinte e dois usam motor, e quinze usam os dois. [engaging, energetic, conversational voice] O Dedé foi pela fórmula: vinte e cinco mais vinte e dois, menos quinze, dá trinta e dois trabalhos. A Debinha foi pelas regiões: só sensor são dez, só motor são sete, e o meio tem quinze. Dez, mais quinze, mais sete: trinta e dois também. Depois, o Dedé usou a fórmula nas regiões e escreveu em linhas: um, só sensor, dez. Dois, só motor, sete. Três, tiro o meio: dez mais sete menos quinze dá dois. [curious] Pelo critério de contar cada trabalho uma vez só, qual linha falha? [short pause] [reassuring, encouraging voice] A linha três. Só sensor e só motor já estão sem o meio, então o meio entra somando, uma vez. Tirar de novo apaga os quinze que usam os dois. [pleased, lively voice] A fórmula é rápida, mas só tira o meio quando os dois grupos o contam. As regiões da Debinha mostram antes de somar se as partes se cruzam ou não, e servem para qualquer pergunta. [upbeat, encouraging voice] Agora é a sua vez, com dois aros. O plano tem três passos: os dois juntos, só A e só B, e todos. [engaging, energetic, conversational voice] Trinta e quatro usam A, vinte e sete usam B, e oito usam os dois. [curious] Antes de contar, aposte: quem usa pelo menos um dá trinta e quatro mais vinte e sete, sessenta e um, ou dá menos? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** 34 usam A, 27 usam B e 8 usam os dois. Onde ficam os 8? Toque na região. Rever: “No vídeo: quem aceita os dois fica no meio, dentro dos dois aros.”
2. **Agora outro caso:** Agora: 40 usam A, 33 usam B e 17 usam os dois. Quantos usam pelo menos um? Rever: “No vídeo: só sensor e só motor já estão sem o meio, então o meio entra somando, uma vez.”

**Verificação da apostila:** 13 pessoas usam A, 11 usam B e 3 usam ambos. Quantas usam pelo menos um? Referência para quem acompanha: Some e retire a interseção: 13+11−3=21.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
