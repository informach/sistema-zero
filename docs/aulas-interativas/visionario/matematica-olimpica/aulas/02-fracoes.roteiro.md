# Aula 2 · Frações com um inteiro de referência

**Objetivo observável:** Tirar uma fração e depois uma fração do que restou dizendo qual é o inteiro de cada passo, escrever o que sobra como produto de frações do total e justificar por que, quando todo passo é uma fração do que restou, o que sobra é proporcional ao total.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-02.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O inteiro muda a cada passo

**Clipe:** `video-2-ideia`

**Na tela:** No "A Debinha recebeu o primeiro pagamento do estágio: oitocentos reais.", quarto da Debinha; ela à escrivaninha com a planilha de gastos aberta no notebook: “Estágio: R$ 800”. Helena à esquerda. No "A primeira conta dela: metade mais um quarto dá três quartos, então sobra um quarto, duzentos reais.", na planilha, a hipótese: 1/2 + 1/4 = 3/4 e “sobra 1/4 = R$ 200”. No "Antes de conferir: sobra mais ou menos que duzentos?", pausa de 3 s: a hipótese parada; a célula “sobra” pisca. No "No teste, a poupança leva quatrocentos, e restam quatrocentos.", uma barra de R$ 800 se corta ao meio; a metade da poupança fica cinza; a outra ganha contorno grosso e o rótulo “novo inteiro: 400”; um quarto dela fica cinza; sobre o resto, 300. Na planilha, o 200 é riscado. No "Na notação: com o total T e a primeira tirada a fração p, sobra um menos p, vezes T.", embaixo da barra: (1 − p)·T e depois (1 − q)(1 − p)·T; sob cada letra, o nome: “total”, “1ª fração, do total”, “2ª fração, do que restou”. No "Cada passo multiplica o que resta por um menos a fração daquele passo.", a conta (1 − 1/4)(1 − 1/2) = 3/4 · 1/2 = 3/8 aparece sob a barra; 3/8 de 800 = 300 confere com o teste. No "A conta derruba uma afirmação comum: a fração que sai é a soma das frações usadas.", o quadro de fronteira aparece com as três áreas fixas; na área Afirmação: “A fração que sai é a soma das frações usadas.”. No "Metade e um quarto, as duas do pagamento inteiro: saem três quartos, confirma.", na área Casos: “1/2 e 1/4 do total → saem 3/4” com um visto; “1/2 do total e 1/4 do resto → saem 5/8” com um X sobre a afirmação. No "Que condição a afirmação precisa?", pausa de 3 s: a área Condição vazia, tracejada. No "As frações precisam ser do mesmo inteiro.", na área Condição: “as frações são do mesmo inteiro”; ao lado, “do resto: multiplica”. No "Diga em voz alta que fração do pagamento sobraria com um quinto e depois um quarto do resto.", pausa de 3 s: volta ao quadro de fronteira completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha recebeu o primeiro pagamento do estágio: oitocentos reais. Metade vai para a poupança da faculdade, e um quarto do que restar, para o transporte. [thoughtful] A primeira conta dela: metade mais um quarto dá três quartos, então sobra um quarto, duzentos reais. [curious] Antes de conferir: sobra mais ou menos que duzentos? [short pause] [confident, clear, unhurried voice] No teste, a poupança leva quatrocentos, e restam quatrocentos. Depois de cada passo, o que restou vira o novo inteiro: um quarto de quatrocentos são cem. Sobram trezentos, e não duzentos. Na notação: com o total T e a primeira tirada a fração p, sobra um menos p, vezes T. Se a segunda é a fração q do que restou, sobra um menos q, vezes um menos p, vezes T. [pleased, lively voice] Cada passo multiplica o que resta por um menos a fração daquele passo. Aqui, um meio vezes três quartos: sobram três oitavos do pagamento, para qualquer total, com p e q entre zero e um. [thoughtful] A conta derruba uma afirmação comum: a fração que sai é a soma das frações usadas. [confident, clear, unhurried voice] Metade e um quarto, as duas do pagamento inteiro: saem três quartos, confirma. Metade do pagamento e um quarto do resto: saem cinco oitavos. [curious] Que condição a afirmação precisa? [short pause] [pleased, lively voice] As frações precisam ser do mesmo inteiro. Se a segunda é do resto, as frações se multiplicam, não se somam. [upbeat, encouraging voice] Diga em voz alta que fração do pagamento sobraria com um quinto e depois um quarto do resto. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Duas rifas, uma proporção

**Clipe:** `video-2-ideia-1`

**Na tela:** No "A comissão de formatura fez duas rifas.", sala do Ensino Médio; Dedé e Debinha de uniforme diante de duas caixas de rifa: “Rifa 1: R$ 400” e “Rifa 2: R$ 200”. Helena à esquerda. No "A primeira rendeu quatrocentos reais; a segunda, a metade.", na metade esquerda do quadro, a conta da Debinha em linhas: 400 → 100 → 300 → 200 → sobram 100; embaixo, 200 → 50 → 150 → 100 → sobram 50. No "O Dedé escreve o que sobra como fração do total: um terço de três quartos, um quarto do total.", na metade direita, na mesma altura: sobra = 1/3 · 3/4 · T = T/4; embaixo, T → T/2 e T/4 → T/8, com uma seta “metade”. No "E se a festa custasse um valor fixo de cem reais, e não uma fração?", pausa de 3 s: as duas metades paradas; “2/3 do resto” troca por “R$ 100 fixos”, com um ponto de interrogação. No "Não vale.", na esquerda, as contas novas: 400 → 100 → 300 → 200 e 200 → 50 → 150 → 50; na direita, T/4 riscado com a etiqueta “parte fixa”. No "Passo a passo sempre funciona e mostra cada valor.", embaixo da esquerda, o rótulo “Sempre funciona”; embaixo da direita, “Prevê para qualquer total, se todo passo é fração”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 2; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Usar a metade”, “Terço do resto”, “Contar o que sobra”. No "A barra tem trinta e seis peças.", visual do jogo: a barra de 36 peças inteira, sem corte, com os botões ÷ 2 e ÷ 3 embaixo. No "Antes de cortar, aposte: que fração da barra vai sobrar no fim?", pausa de 3 s: nenhuma peça fica cinza.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A comissão de formatura fez duas rifas. Um quarto da renda vai para os prêmios, e dois terços do que restar vão para a festa. [engaging, energetic, conversational voice] A primeira rendeu quatrocentos reais; a segunda, a metade. A Debinha refaz passo a passo: quatrocentos, cem de prêmios, restam trezentos, dois terços são duzentos, sobram cem. Na segunda, sobram cinquenta. O Dedé escreve o que sobra como fração do total: um terço de três quartos, um quarto do total. Se o total cai pela metade, o que sobra cai pela metade. [curious] E se a festa custasse um valor fixo de cem reais, e não uma fração? A conta do Dedé ainda vale? [short pause] [reassuring, encouraging voice] Não vale. Com quatrocentos, sobram duzentos; com duzentos, sobram cinquenta, e não a metade. A parte fixa quebra a proporção, e a conta passo a passo da Debinha mostra isso. [pleased, lively voice] Passo a passo sempre funciona e mostra cada valor. A fração do total mostra o porquê: se todo passo é uma fração do que restou, o que sobra é proporcional ao total. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: usar a metade, terço do resto e contar o que sobra. [engaging, energetic, conversational voice] A barra tem trinta e seis peças. [curious] Antes de cortar, aposte: que fração da barra vai sobrar no fim? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** A barra tem 36 peças. Use a metade: corte a barra em 2 partes iguais. Rever: “No vídeo: depois de cada passo, o que restou vira o novo inteiro.”
2. **Agora outro caso:** Agora são 18 peças. Use a metade, depois um terço do que restou. Rever: “No vídeo: se todo passo é uma fração do que restou, o que sobra é proporcional ao total.”

**Verificação da apostila:** Uma coleção tem 24 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram? Referência para quem acompanha: Após usar metade, restam 12. Um terço dessas é 4; sobram 8.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o desconto que volta

**Clipe:** `video-2-conferir`

**Na tela:** No "Na loja online, o tênis que a Debinha quer custa duzentos reais.", quarto da Debinha; ela com o celular, a loja online aberta no notebook: tênis, R$ 200, “−20% hoje”, “+20% amanhã”. Dedé na porta. Helena à esquerda. No "Perde e ganha a mesma porcentagem: aposto que fica elas por elas.", Debinha fala, com o celular na mão, olhando as duas etiquetas; nada mais se mexe. No "Ela escreveu em linhas.", prova em linhas numeradas, uma de cada vez: 1. “20% = 1/5.” 2. “Hoje perde 1/5.” 3. “Amanhã ganha 1/5.” 4. “Logo, volta ao preço de antes, para qualquer porcentagem.”. No "Calcule os dois preços e procure a linha que falha.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Hoje, um quinto de duzentos são quarenta: cento e sessenta.", ao lado da linha 4: 200 − 40 = 160 e 160 + 32 = 192, com um X no “volta ao preço”; sob 1/5 da linha 2, “de 200”; sob o da linha 3, “de 160”. No "Com a porcentagem p, o preço vira um menos p, vezes um mais p, que é um menos p ao quadrado: menor que antes para todo p entre zero e um.", embaixo: (1 − p)(1 + p) = 1 − p², com “0 < p < 1” e a seta “sempre menor”. No "A Debinha reescreveu a linha quatro: o desconto é do preço cheio, e o aumento, do preço com desconto; o preço final é um menos p ao quadrado vezes o de antes.", Debinha risca a linha 4 e escreve “O aumento é do preço com desconto: final = (1 − p²) · inicial.”; Dedé confere. No "Explique em voz alta por que o preço final só volta ao de antes quando p é zero.", pausa de 3 s: a prova reescrita parada, com a conta 1 − p² embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja online, o tênis que a Debinha quer custa duzentos reais. Hoje tem vinte por cento de desconto; amanhã, o preço sobe vinte por cento. [confident, clear, unhurried voice] Perde e ganha a mesma porcentagem: aposto que fica elas por elas. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: vinte por cento é um quinto. Dois: hoje o preço perde um quinto. Três: amanhã ganha um quinto. Quatro: perde e ganha a mesma fração, então volta ao preço de antes, para qualquer porcentagem. [curious] Calcule os dois preços e procure a linha que falha. [short pause] [reassuring, encouraging voice] Hoje, um quinto de duzentos são quarenta: cento e sessenta. Amanhã, um quinto de cento e sessenta são trinta e dois: cento e noventa e dois. A linha quatro usou, sem dizer, que as duas frações são do mesmo inteiro, e não são. [confident, clear, unhurried voice] Com a porcentagem p, o preço vira um menos p, vezes um mais p, que é um menos p ao quadrado: menor que antes para todo p entre zero e um. [pleased, lively voice] A Debinha reescreveu a linha quatro: o desconto é do preço cheio, e o aumento, do preço com desconto; o preço final é um menos p ao quadrado vezes o de antes. [upbeat, encouraging voice] Explique em voz alta por que o preço final só volta ao de antes quando p é zero. [short pause] Quando terminar, clique em Concluir aula.
```
