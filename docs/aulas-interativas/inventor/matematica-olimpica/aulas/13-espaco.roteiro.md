# Aula 13 · O volume do prisma e da pirâmide

**Objetivo observável:** Calcular o volume de um bloco como a área da base vezes a altura, descobrir enchendo que fração dele um sólido de mesma base e mesma altura ocupa e usar essa fração para achar o volume do sólido.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-13.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Camadas e uma rampa de areia

**Clipe:** `video-13-ideia`

**Na tela:** No "Na feira de ciências, o estande do Dedé e da Debinha compara sólidos enchendo cada um de areia.", ginásio da feira; Dedé e Debinha de jaleco atrás da bancada, com uma caixa transparente, uma rampa oca de acrílico e um balde de areia. Helena à esquerda. No "A caixa tem o fundo de três por quatro cubinhos: doze cubinhos por camada.", uma camada de 3 por 4 cubinhos se monta no fundo da caixa e ganha o rótulo 12; mais duas camadas iguais sobem por cima; embaixo, 3 × 12 = 36. No "O volume do bloco é a área da base vezes a altura.", ao lado da caixa, “base × altura”; uma seta liga “base” à camada de 12 e outra liga “altura” às 3 camadas. No "Agora a rampa: ela tem o mesmo fundo e a mesma altura da caixa, mas é cortada na diagonal.", a rampa oca ao lado da caixa, na mesma escala; o fundo dela acende igual ao da caixa e a altura também. No "Quantas rampas cheias de areia você acha que enchem a caixa?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação, atrás da bancada, pulsa. No "O teste: a Debinha encheu a rampa de areia e despejou na caixa duas vezes.", a areia da rampa cai na caixa até a marca da metade; a segunda leva até a borda; o rótulo 36 ÷ 2 = 18 aparece. No "Então qualquer sólido com o mesmo fundo e a mesma altura vale metade?", o Zappy aparece na ponta da bancada, longe da caixa e da areia, e fala. No "Calma, Zappy: a metade vale para essa rampa.", Helena de volta; atrás dela, na bancada, uma pirâmide oca ainda vazia ao lado da caixa. No "Com as mãos, mostre o espaço da caixa inteira e, depois, o espaço da rampa.", pausa de 3 s: volta à caixa com a areia de uma rampa na metade, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, o estande do Dedé e da Debinha compara sólidos enchendo cada um de areia. [confident, clear, unhurried voice] A caixa tem o fundo de três por quatro cubinhos: doze cubinhos por camada. Com três camadas, são três vezes doze, trinta e seis cubinhos. O volume do bloco é a área da base vezes a altura. A área da base diz quantos cubinhos cabem numa camada, e a altura diz quantas camadas cabem. [engaging, energetic, conversational voice] Agora a rampa: ela tem o mesmo fundo e a mesma altura da caixa, mas é cortada na diagonal. [curious] Quantas rampas cheias de areia você acha que enchem a caixa? [short pause] [pleased, lively voice] O teste: a Debinha encheu a rampa de areia e despejou na caixa duas vezes. Na segunda, a caixa ficou cheia. Então a rampa ocupa metade da caixa: dezoito cubinhos. [curious] Então qualquer sólido com o mesmo fundo e a mesma altura vale metade? [thoughtful] Calma, Zappy: a metade vale para essa rampa. Um sólido com outro formato, de mesmo fundo e mesma altura, pode ocupar outra fração, e só o teste diz qual. [upbeat, encouraging voice] Com as mãos, mostre o espaço da caixa inteira e, depois, o espaço da rampa. [short pause] Duas rampas iguais, viradas uma para a outra, completam a caixa.
```

## Parte 2 · Medir ou calcular

**Clipe:** `video-13-ideia-1`

**Na tela:** No "A Debinha vai imprimir uma rampa maciça para a maquete de uma pista de skate, dentro de um bloco de fundo sete por dois e altura quatro.", laboratório maker; a maquete da pista na bancada; Debinha diante da impressora 3D; Dedé com um balde de areia. O bloco transparente com a rampa dentro. Helena à esquerda. No "Quanto material a rampa vai gastar, em cubinhos?", pausa de 3 s: nada se mexe. No "O Dedé mediu: encheu um molde da rampa de areia e despejou numa caixa marcada em cubinhos.", na metade esquerda, o molde da rampa despeja areia numa caixa medidora com marcas de cubinhos; a areia para perto da marca 28, um pouco abaixo. No "A Debinha calculou: o bloco inteiro tem catorze cubinhos de base vezes quatro de altura, cinquenta e seis.", na metade direita, na mesma altura, a folha da Debinha: 7 × 2 = 14, 14 × 4 = 56, 56 ÷ 2 = 28. No "Os dois chegaram perto do mesmo número. Por que a medida do Dedé deu quase, e a conta da Debinha deu exato?", pausa de 3 s: as duas metades paradas. No "Toda medida de verdade é aproximada: sobra areia no molde, e a marca é grossa.", embaixo da medida, o rótulo “Aproximado”; embaixo da conta, “Exato”; o 56 e o “÷ 2” da folha ganham contorno. No "Agora é a sua vez, com uma pirâmide.", fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “O prisma”, “Encher com a pirâmide”, “O volume”. No "O prisma tem base trinta e altura dois, e a pirâmide tem a mesma base e a mesma altura.", visual do jogo: o prisma vazio, de base 30 e altura 2, e a pirâmide oca ao lado, sem areia. No "Ela vai afinando até uma ponta. Antes de encher, aposte: a pirâmide cabe quantas vezes no prisma?", pausa de 3 s: nada é despejado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai imprimir uma rampa maciça para a maquete de uma pista de skate, dentro de um bloco de fundo sete por dois e altura quatro. [curious] Quanto material a rampa vai gastar, em cubinhos? [short pause] [engaging, energetic, conversational voice] O Dedé mediu: encheu um molde da rampa de areia e despejou numa caixa marcada em cubinhos. Deu quase vinte e oito. A Debinha calculou: o bloco inteiro tem catorze cubinhos de base vezes quatro de altura, cinquenta e seis. A rampa ocupa metade do bloco, então são vinte e oito. [curious] Os dois chegaram perto do mesmo número. Por que a medida do Dedé deu quase, e a conta da Debinha deu exato? [short pause] [pleased, lively voice] Toda medida de verdade é aproximada: sobra areia no molde, e a marca é grossa. A conta não perde nada: primeiro o volume do bloco inteiro, depois a fração que o sólido ocupa. [upbeat, encouraging voice] Agora é a sua vez, com uma pirâmide. O plano tem três passos: o prisma, encher com a pirâmide e o volume. [engaging, energetic, conversational voice] O prisma tem base trinta e altura dois, e a pirâmide tem a mesma base e a mesma altura. [curious] Ela vai afinando até uma ponta. Antes de encher, aposte: a pirâmide cabe quantas vezes no prisma? [short pause] [upbeat, encouraging voice] Monte o prisma.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Monte o prisma de base 30 e altura 2, uma camada por vez. Rever: “No vídeo: o volume do bloco é a área da base vezes a altura.”
2. **Agora outro caso:** Agora a base é 8 × 6 = 48, e a altura é 2. Monte o prisma. Rever: “No vídeo: primeiro o volume do bloco inteiro, depois a fração que o sólido ocupa.”

**Verificação da apostila:** Uma pirâmide tem área da base 48 e altura 2. Qual é seu volume? Referência para quem acompanha: V=Ab×h/3=48×2/3=32.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: faltou a altura

**Clipe:** `video-13-conferir`

**Na tela:** No "A Debinha vai fazer velas numa forma de pirâmide.", cozinha; Debinha com uma forma de vela em pirâmide e um pote de parafina; Dedé ao lado. Na forma, “base 9” e “altura 6”. Helena à esquerda. No "Ela lembrou que a pirâmide é um terço do prisma.", um balão de pensamento sobre a Debinha com “pirâmide = ⅓ do prisma”. No "Então é nove dividido por três: três centímetros cúbicos de parafina.", Debinha fala, já abrindo o pote de parafina; no balão aparece 9 ÷ 3 = 3; nada mais se mexe. No "O que ficou de fora dessa conta?", pausa de 3 s: nada se mexe. No "A altura.", um prisma de base 9 envolve a forma; seis camadas de 9 sobem uma de cada vez; embaixo, 9 × 6 = 54. No "Um terço de cinquenta e quatro são dezoito.", o 54 se divide em três partes de 18; uma acende dentro da pirâmide; ao lado, o 3 do balão, bem pequeno. No "A fração vem depois: primeiro a área da base vezes a altura, e só então o terço.", o balão da Debinha some; ela faz cara de descoberta e corrige o pote de parafina; Dedé sorri. No "Como você explicaria à Debinha por que nove dividido por três não é o volume da vela?", pausa de 3 s: a cena parada no prisma de seis camadas com a pirâmide dentro.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai fazer velas numa forma de pirâmide. A base da forma tem nove centímetros quadrados, e a altura é seis centímetros. [thoughtful] Ela lembrou que a pirâmide é um terço do prisma. [confident, clear, unhurried voice] Então é nove dividido por três: três centímetros cúbicos de parafina. [curious] O que ficou de fora dessa conta? [short pause] [reassuring, encouraging voice] A altura. A pirâmide é um terço do prisma, mas o prisma não é só a base: são seis camadas de nove, cinquenta e quatro centímetros cúbicos. [confident, clear, unhurried voice] Um terço de cinquenta e quatro são dezoito. A vela gasta dezoito centímetros cúbicos, seis vezes mais do que a conta dela. [engaging, energetic, conversational voice] A fração vem depois: primeiro a área da base vezes a altura, e só então o terço. [upbeat, encouraging voice] Como você explicaria à Debinha por que nove dividido por três não é o volume da vela? [short pause] Confira a base e a altura antes de comparar volumes.
```
