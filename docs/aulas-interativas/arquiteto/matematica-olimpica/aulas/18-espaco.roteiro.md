# Aula 18 · Construções, vistas, planificações e volume

**Objetivo observável:** Montar o prisma de mesma base e mesma altura, descobrir enchendo com a pirâmide quantas cabem nele e calcular o volume da pirâmide como um terço da área da base vezes a altura, dizendo o que cada parte da conta mede.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-18.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A pirâmide de degraus

**Clipe:** `video-18-ideia`

**Na tela:** No "A impressora do laboratório vai imprimir o troféu do interclasse, uma pirâmide maciça, e a Debinha quer saber quanto material ele gasta.", laboratório; a impressora 3D com o desenho de um troféu em forma de pirâmide de base quadrada na tela; Debinha e Dedé na bancada. Helena à esquerda. No "Volume é quantos cubinhos cabem.", uma caixa de 3 × 3 cubinhos de base e 3 camadas se monta camada por camada; embaixo, V = B × h; sob o B, “cubinhos de uma camada”; sob o h, “quantas camadas”; sob o V, “cubinhos ao todo”. No "A hipótese da Debinha: a pirâmide de mesma base e mesma altura parece meio bloco, então gasta metade.", no quadro de investigação, área Hipótese: “pirâmide = metade da caixa?”; ao lado, a caixa e uma pirâmide de mesma base e altura, transparentes. No "Como testar isso antes de imprimir?", pausa de 3 s: nada se mexe; a área Teste pulsa. No "O Dedé montou uma pirâmide de degraus com os cubinhos: uma camada de três por três, uma de dois por dois e um cubinho no alto.", ao lado da caixa, a pirâmide de degraus: 9 cubinhos embaixo, 4 no meio e 1 no alto, contados camada por camada; embaixo, 9 + 4 + 1 = 14 de 27. No "Catorze de vinte e sete passa da metade, então a hipótese venceu?", o Zappy aparece no canto da bancada, longe da caixa e da pirâmide de degraus, e fala; Helena e a dupla olham para ele. No "Boa tentativa, Zappy.", lado a lado, na mesma escala: a pirâmide de degraus de 3 camadas e uma de 6 camadas mais finas, cada uma com a pirâmide lisa desenhada por dentro; as quinas que sobram ficam em laranja e diminuem. No "A hipótese da metade não se sustenta: a pirâmide ocupa menos que meio bloco.", Helena de frente; no quadro, “metade?” riscado e “menos da metade” escrito ao lado. No "Diga em voz alta: para esse teste valer, o que a pirâmide e a caixa precisam ter igual?", pausa de 3 s: volta à caixa e à pirâmide de degraus, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A impressora do laboratório vai imprimir o troféu do interclasse, uma pirâmide maciça, e a Debinha quer saber quanto material ele gasta. [confident, clear, unhurried voice] Volume é quantos cubinhos cabem. Numa caixa, o prisma é a base repetida em camadas: a área da base vezes a altura. A área da base é quantos cubinhos tem uma camada; a altura, quantas camadas. [thoughtful] A hipótese da Debinha: a pirâmide de mesma base e mesma altura parece meio bloco, então gasta metade. [curious] Como testar isso antes de imprimir? [short pause] [engaging, energetic, conversational voice] O Dedé montou uma pirâmide de degraus com os cubinhos: uma camada de três por três, uma de dois por dois e um cubinho no alto. São nove, mais quatro, mais um: catorze cubinhos, de vinte e sete da caixa. [curious] Catorze de vinte e sete passa da metade, então a hipótese venceu? [thoughtful] Boa tentativa, Zappy. Os degraus sobram para fora da pirâmide lisa; com degraus mais finos, a sobra diminui, e a fração cai abaixo da metade. [pleased, lively voice] A hipótese da metade não se sustenta: a pirâmide ocupa menos que meio bloco. Quanto menos, só um teste com a pirâmide lisa diz. [upbeat, encouraging voice] Diga em voz alta: para esse teste valer, o que a pirâmide e a caixa precisam ter igual? [short pause] Mesma área da base e mesma altura perpendicular.
```

## Parte 2 · Barracas de mesma base

**Clipe:** `video-18-ideia-1`

**Na tela:** No "Na viagem de formatura, a turma vai dormir em barracas em forma de pirâmide, todas com a mesma base de dois por dois metros.", sala do 9º ano; no projetor, o folheto da viagem com duas barracas em pirâmide de mesma base, uma baixa e uma alta; Dedé e Debinha nas carteiras. Helena à esquerda. No "As bases são iguais, então aposto que as duas têm o mesmo ar.", Debinha fala, da carteira; na metade esquerda, as duas bases vistas de cima, iguais, com um sinal de igual entre elas; nada mais se mexe. No "O Dedé pôs cada barraca dentro da caixa de mesma base e mesma altura e escreveu em linhas", na metade direita, na mesma escala, as duas barracas dentro das suas caixas transparentes; embaixo, a solução em linhas: “1. Caixa baixa: 2 × 2 × 1 = 4 m³.” “2. Caixa alta: 2 × 2 × 2 = 8 m³.” “3. Cada barraca é a mesma fração da sua caixa.” “4. A alta tem o dobro de ar.”. No "A linha três vale para as duas barracas?", pausa de 3 s: nada se mexe; a linha 3 pulsa. No "O critério: cada pirâmide precisa ter a mesma base e a mesma altura da sua caixa.", as bases e as alturas de cada barraca e da sua caixa se acendem aos pares; a linha 3 ganha um visto verde. No "A comparação da Debinha olha só a base e deixa a altura de fora.", embaixo das duas metades: “só a base” com um traço e “base × altura, e a mesma fração” com contorno verde. No "Agora é a sua vez.", fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “O prisma”, “Encher com a pirâmide”, “O volume”. No "No jogo, a base tem quarenta e dois cubinhos, e a altura é dois.", visual do jogo: a base de 7 × 6 cubinhos ainda sem camadas e, ao lado, a pirâmide oca de mesma base e mesma altura. No "Antes de montar, faça a sua aposta: a pirâmide cabe quantas vezes no prisma de mesma base e altura?", pausa de 3 s: nenhuma camada aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na viagem de formatura, a turma vai dormir em barracas em forma de pirâmide, todas com a mesma base de dois por dois metros. Uma tem um metro de altura; a outra, dois. [confident, clear, unhurried voice] As bases são iguais, então aposto que as duas têm o mesmo ar. [engaging, energetic, conversational voice] O Dedé pôs cada barraca dentro da caixa de mesma base e mesma altura e escreveu em linhas: caixa baixa, dois por dois por um, quatro metros cúbicos; caixa alta, dois por dois por dois, oito; a pirâmide é sempre a mesma fração da caixa de mesma base e mesma altura; então a alta tem o dobro de ar. [curious] A linha três vale para as duas barracas? Que critério confere? [short pause] [reassuring, encouraging voice] O critério: cada pirâmide precisa ter a mesma base e a mesma altura da sua caixa. As duas têm, então a fração é a mesma, e a linha três vale. [pleased, lively voice] A comparação da Debinha olha só a base e deixa a altura de fora. A do Dedé leva a altura para a conta e serve para qualquer barraca, mesmo antes de saber a fração. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: o prisma, encher com a pirâmide e o volume. [engaging, energetic, conversational voice] No jogo, a base tem quarenta e dois cubinhos, e a altura é dois. [curious] Antes de montar, faça a sua aposta: a pirâmide cabe quantas vezes no prisma de mesma base e altura? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Monte o prisma de base 42 e altura 2, uma camada por vez. Rever: “No vídeo: o prisma é a base repetida em camadas: a área da base vezes a altura.”
2. **Agora outro caso:** Agora a base é 9 × 9 = 81, e a altura é 2. Monte o prisma. Rever: “No vídeo: a pirâmide é sempre a mesma fração da caixa de mesma base e mesma altura.”

**Verificação da apostila:** Uma pirâmide tem área da base 48 e altura 2. Qual é seu volume? Referência para quem acompanha: V=Ab×h/3=48×2/3=32.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: área ou volume?

**Clipe:** `video-18-conferir`

**Na tela:** No "Na horta comunitária, a composteira nova tem forma de pirâmide: base de seis por quatro decímetros e cinco decímetros de altura.", horta; uma composteira de madeira em forma de pirâmide de base retangular; Debinha com o celular e Dedé segurando um balde. Helena à esquerda. No "Linha um: a área da base é vinte e quatro.", a tela do celular da Debinha; a solução em linhas: “1. Base: 6 × 4 = 24 dm².” “2. Pirâmide = 1/3 do prisma.” “3. 24 ÷ 3 = 8.” “4. Resposta: 8 litros.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja; ao lado, “dm²” sob o 24 e “dm³” sob um ponto de interrogação; uma camada de 24 quadradinhos aparece achatada. No "A Debinha refez: o prisma tem cinco camadas de vinte e quatro, cento e vinte decímetros cúbicos, e a pirâmide é um terço disso, quarenta.", ao lado da linha 3 riscada, a caixa de 5 camadas de 24 se monta: 24 × 5 = 120 dm³; depois 120 ÷ 3 = 40 dm³ = 40 litros, com contorno verde. No "Explique em voz alta, como se fosse a Debinha, o que cada número da conta mede: o vinte e quatro, o cinco e o três.", pausa de 3 s: a cena parada na solução corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta comunitária, a composteira nova tem forma de pirâmide: base de seis por quatro decímetros e cinco decímetros de altura. A Debinha calculou quantos litros cabem e escreveu em linhas. [confident, clear, unhurried voice] Linha um: a área da base é vinte e quatro. Linha dois: a pirâmide é um terço do prisma. Linha três: um terço de vinte e quatro, oito. Linha quatro: cabem oito litros. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. A linha dois está certa, mas a conta divide só a base. Um critério pega isso: a unidade. Vinte e quatro decímetros quadrados é área, quadradinhos de uma camada; volume conta cubinhos, e sem a altura não há camadas. [confident, clear, unhurried voice] A Debinha refez: o prisma tem cinco camadas de vinte e quatro, cento e vinte decímetros cúbicos, e a pirâmide é um terço disso, quarenta. Como cada decímetro cúbico é um litro, cabem quarenta litros. [upbeat, encouraging voice] Explique em voz alta, como se fosse a Debinha, o que cada número da conta mede: o vinte e quatro, o cinco e o três. [short pause] Vinte e quatro é a área da base. Cinco é a altura. A pirâmide ocupa um terço do prisma.
```
