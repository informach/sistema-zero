# Aula 37 · Semanas, meses e intervalos de tempo

**Objetivo observável:** Partir um intervalo de tempo na hora cheia e achar o pedaço antes e o depois dela, escrevendo o horário em minutos do dia e usando o resto da divisão por sessenta, ou por sete no calendário, para dizer quando a conta passa de hora ou de semana.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-37.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Semanas inteiras não mudam o dia

**Clipe:** `video-37-ideia`

**Na tela:** No "A Debinha marcou no celular a data do Enem: faltam cem dias, e hoje é sábado.", sala do Ensino Médio; no mural, o calendário de simulados; no celular da Debinha, a contagem “faltam 100 dias”. Dedé ao lado da carteira. Helena à esquerda. No "Eles contaram casos: daqui a sete dias é sábado; daqui a catorze, sábado de novo; daqui a vinte e um, também.", o calendário com setas +7, +14 e +21 saindo do sábado de hoje e caindo sempre num sábado. No "Para escrever isso, ele dividiu o número de dias por sete: n é igual a sete vezes q, mais r, com r de zero a seis.", embaixo do calendário: n = 7q + r, 0 ≤ r ≤ 6; a legenda: n = dias que faltam; q = semanas inteiras; r = dias que sobram. No "Por que vale sempre: cada semana inteira volta ao mesmo dia, então as q semanas não mudam nada.", as q semanas viram um bloco cinza que volta ao sábado; só os r dias andam, em amarelo. No "Cem dividido por sete dá catorze semanas e sobram dois dias.", pausa de 3 s: 100 = 7 × 14 + 2; o sábado com duas casas amarelas à frente, sem nome. No "Sábado mais dois dias: segunda-feira.", a casa da segunda-feira acende. Ao lado, um relógio: 60 no lugar do 7 e uma linha do tempo cortada na hora cheia, “antes” e “depois”. No "No quadro de fronteira, a Debinha pôs outra frase: todo mês tem quatro semanas, então o mesmo dia no mês seguinte cai no mesmo dia da semana.", quadro de fronteira. Afirmação: “Um mês depois, o mesmo dia da semana.” Casos: fevereiro comum, 28 = 7 × 4 (confirma); março, 31 = 7 × 4 + 3 (derruba, com contorno laranja); dois dias da mesma semana (nem testa). Condição: “o mês tem múltiplo de 7 dias”. No "Explique em voz alta: por que trinta e um dias mudam o dia da semana, e vinte e oito não mudam?", pausa de 3 s: volta à sala com o calendário e o quadro de fronteira completos, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha marcou no celular a data do Enem: faltam cem dias, e hoje é sábado. O Dedé quer saber em que dia da semana cai a prova. [engaging, energetic, conversational voice] Eles contaram casos: daqui a sete dias é sábado; daqui a catorze, sábado de novo; daqui a vinte e um, também. A conjectura do Dedé: andar um múltiplo de sete dias não muda o dia da semana. [confident, clear, unhurried voice] Para escrever isso, ele dividiu o número de dias por sete: n é igual a sete vezes q, mais r, com r de zero a seis. O q conta as semanas inteiras, e o r é o que sobra. [thoughtful] Por que vale sempre: cada semana inteira volta ao mesmo dia, então as q semanas não mudam nada. Só os r dias que sobram andam no calendário. Vale para qualquer número inteiro de dias, de zero para cima. [curious] Cem dividido por sete dá catorze semanas e sobram dois dias. Em que dia da semana cai a prova? [short pause] [pleased, lively voice] Sábado mais dois dias: segunda-feira. No relógio é igual, com sessenta no lugar de sete. A hora cheia divide o intervalo em antes e depois dela. [thoughtful] No quadro de fronteira, a Debinha pôs outra frase: todo mês tem quatro semanas, então o mesmo dia no mês seguinte cai no mesmo dia da semana. Fevereiro de um ano comum, com vinte e oito dias, confirma. Março, com trinta e um, derruba: sobram três dias. A condição que salva é o mês ter um múltiplo de sete dias. [upbeat, encouraging voice] Explique em voz alta: por que trinta e um dias mudam o dia da semana, e vinte e oito não mudam? [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A linha do tempo ou os minutos do dia

**Clipe:** `video-37-aplicar`

**Na tela:** No "O ônibus da excursão sai às dezesseis e trinta e oito, e a viagem leva duzentos e trinta minutos.", quarto do Dedé; no notebook, o aviso da excursão: saída 16h38, viagem de 230 min. Debinha ao lado da escrivaninha. Helena à esquerda. No "A Debinha desenhou a linha do tempo.", metade esquerda: uma linha do tempo de 16h38, cortada às 17h; o pedaço de 22 min antes, e depois blocos de 1 h e um de 28 min até 20h28. No "O Dedé passou tudo para minutos do dia: dezesseis vezes sessenta, mais trinta e oito.", metade direita, mesma altura, a mesma saída 16h38: t = 60h + m = 998; 998 + 230 = 1 228; 1 228 = 60 × 20 + 28 → 20h28; a legenda: h = hora, m = minutos, t = minutos do dia. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A linha da Debinha mostra onde a hora vira.", embaixo da Debinha, o rótulo “Mostra onde a hora vira”; embaixo do Dedé, “Vale para qualquer duração”, com 1 440 = 24 × 60 em pequeno. No "Agora é a sua vez.", fusão para o palco do jogo da aula 37; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Até as 21h”, “O que passa das 21h”. No "O campeonato começa às vinte horas e quarenta e oito minutos e dura cento e quarenta e quatro minutos.", visual do jogo: a linha do tempo de 20h48 com doze pedaços de 12 min e a linha das 21h ainda apagada. No "Faça a sua aposta: o campeonato passa das vinte e uma horas por mais de duas horas?", pausa de 3 s: o marcador fica no começo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O ônibus da excursão sai às dezesseis e trinta e oito, e a viagem leva duzentos e trinta minutos. O Dedé e a Debinha querem a hora da chegada. [engaging, energetic, conversational voice] A Debinha desenhou a linha do tempo. Até a hora cheia falta sessenta menos os minutos do relógio: vinte e dois minutos até as dezessete. Sobram duzentos e oito, que são três horas e vinte e oito. [confident, clear, unhurried voice] O Dedé passou tudo para minutos do dia: dezesseis vezes sessenta, mais trinta e oito. Somou a viagem e dividiu por sessenta: o quociente é a hora e o resto são os minutos, vinte horas e vinte e oito. [curious] Os dois chegaram às vinte horas e vinte e oito. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A linha da Debinha mostra onde a hora vira. O método do Dedé não precisa de desenho e serve para qualquer duração, até as que passam da meia-noite, porque o dia tem vinte e quatro vezes sessenta minutos. Para saber o que passa da hora cheia, conte o pedaço até a hora cheia e tire esse pedaço da duração inteira. [upbeat, encouraging voice] Agora é a sua vez. O plano tem dois passos: primeiro, até as vinte e uma horas; depois, o que passa das vinte e uma horas. [engaging, energetic, conversational voice] O campeonato começa às vinte horas e quarenta e oito minutos e dura cento e quarenta e quatro minutos. [curious] Faça a sua aposta: o campeonato passa das vinte e uma horas por mais de duas horas? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** O campeonato começa às 20h48 e dura 144 minutos. Em quantos minutos passa das 21h? Ande até as 21h. Rever: “No vídeo: a hora cheia divide o intervalo em antes e depois dela. Até a hora cheia falta sessenta menos os minutos do relógio.”
2. **Agora outro caso:** O trajeto de ônibus começa às 17h42 e dura 198 minutos. Em quantos minutos passa das 18h? Rever: “No vídeo: conte o pedaço até a hora cheia e tire esse pedaço da duração inteira.”

**Verificação da apostila:** Um evento começa às 9h45 e dura 90 minutos. Em quantos minutos passa das 10h? Referência para quem acompanha: Faltam 15 minutos para as dez. Restam 90−15=75 minutos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
