# Aula 7 · Divisibilidade e o que sobra

**Objetivo observável:** Escrever uma divisão como n = d × q + r, com o resto menor que o divisor e o nome de cada letra, e mostrar, trocando o número pelo resto, que uma conta como o dobro mais cinco deixa sempre o mesmo resto.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-07.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O resto é menor que o divisor

**Clipe:** `video-7-ideia`

**Na tela:** No "A equipe de robótica tem cinquenta e três parafusos, e cada kit de montagem leva oito.", bancada do laboratório; uma caixa aberta de parafusos e saquinhos de kit vazios; Dedé conta os parafusos, Debinha segura uma ficha. Helena à esquerda. No "Pronto: cinco kits fechados, e sobram treze parafusos.", Dedé fala, apontando os parafusos soltos; o quadro de investigação aparece ao lado com as três áreas fixas e, na área Hipótese, “5 kits, sobram 13”. No "A conta do Dedé está terminada?", pausa de 3 s: nada se mexe; os treze parafusos soltos pulsam. No "Não está: com treze soltos ainda cabe mais um kit de oito.", na área Teste, oito dos treze parafusos formam o sexto kit; sobram cinco soltos, com o rótulo “5 < 8”. No "Dá para escrever isso: cinquenta e três é igual a oito vezes seis, mais cinco.", 53 = 8 × 6 + 5 aparece embaixo dos kits; embaixo, n = d × q + r, com “n: o total”, “d: cada grupo”, “q: os grupos” e “r: a sobra, de 0 a d − 1” sob as letras. No "E é essa condição que deixa o resto único: com cinco kits, a sobra treze também fecha a conta, mas passa do divisor.", ao lado, 53 = 8 × 5 + 13 aparece riscado, com o 13 em contorno e o rótulo “13 > 8”. No "Agora explique cinquenta dividido por sete na forma n igual a d vezes q mais r, e diga o que cada letra conta.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A equipe de robótica tem cinquenta e três parafusos, e cada kit de montagem leva oito. [confident, clear, unhurried voice] Pronto: cinco kits fechados, e sobram treze parafusos. [curious] A conta do Dedé está terminada? [short pause] [thoughtful] Não está: com treze soltos ainda cabe mais um kit de oito. O resto precisa ser menor que o divisor. Com seis kits, sobram cinco, e cinco é menor que oito. [confident, clear, unhurried voice] Dá para escrever isso: cinquenta e três é igual a oito vezes seis, mais cinco. Em geral, n é igual a d vezes q mais r. O n é o total, o d é o tamanho de cada grupo, o q conta os grupos, e o r é o que sobra, de zero até d menos um. [thoughtful] E é essa condição que deixa o resto único: com cinco kits, a sobra treze também fecha a conta, mas passa do divisor. [upbeat, encouraging voice] Agora explique cinquenta dividido por sete na forma n igual a d vezes q mais r, e diga o que cada letra conta. [short pause] Cinquenta é sete vezes sete mais um. Um é menor que sete.
```

## Parte 2 · Três testes ou uma conta com o resto

**Clipe:** `video-7-ideia-1`

**Na tela:** No "Para a feira de ciências, a Debinha preparou um truque: pense num número que deixa resto dois na divisão por cinco, triplique e some quatro.", sala do 9º ano; na carteira, uma máquina de papelão com a placa “× 3 + 4”; Dedé com três cartões na mão. Helena à esquerda. No "O Dedé testou.", na metade esquerda, a folha do Dedé: 7 → 25, 12 → 40, 17 → 55, cada resultado com um visto. No "A Debinha escreveu o número de um jeito que serve para todos: n é igual a cinco q mais dois.", na metade direita, na mesma altura, n = 5q + 2, com “5q: os grupos de cinco” e “2: o resto” sob os termos. No "O que acontece com cinco q mais dois dentro da máquina?", pausa de 3 s: as duas metades paradas; a máquina com um lugar vazio na saída. No "Ela escreveu em linhas.", a solução da Debinha em linhas numeradas: “1. n = 5q + 2.” “2. 3n + 4 = 15q + 10.” “3. 15q + 10 = 5 × (3q + 2).” A linha 2 ganha contorno, e ao lado aparece q = 1: 3 × 7 + 4 = 25 e 15 + 10 = 25. No "Os testes do Dedé dão confiança, mas cobrem três números.", embaixo dos testes, “Dá confiança”; embaixo da conta, “Vale para todos”; ao lado, 3 × 2 + 4 = 10 com o 2 marcado como “o resto”. No "Agora é a sua vez, com peças.", fusão para o palco do jogo da aula 7; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos de 4”, “Ver a sobra”, “Registrar”. No "São dezenove peças.", pausa de 3 s: visual do jogo: as 19 peças soltas e as bandejas vazias; nenhum grupo feito.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a feira de ciências, a Debinha preparou um truque: pense num número que deixa resto dois na divisão por cinco, triplique e some quatro. O resultado sempre é divisível por cinco. [engaging, energetic, conversational voice] O Dedé testou. Sete vira vinte e cinco; doze vira quarenta; dezessete vira cinquenta e cinco. Três testes, três múltiplos de cinco. A Debinha escreveu o número de um jeito que serve para todos: n é igual a cinco q mais dois. [curious] O que acontece com cinco q mais dois dentro da máquina? [short pause] [confident, clear, unhurried voice] Ela escreveu em linhas. Um: n é igual a cinco q mais dois. Dois: três n mais quatro é igual a quinze q mais dez. Três: isso é cinco vezes três q mais dois, um múltiplo de cinco. Para conferir a linha dois, ponha q igual a um: dá vinte e cinco dos dois lados. [pleased, lively voice] Os testes do Dedé dão confiança, mas cobrem três números. A conta da Debinha vale para todos, e mostra um atalho: só o resto importa. Troque o número pelo resto e faça a conta: três vezes dois mais quatro dá dez, resto zero. [upbeat, encouraging voice] Agora é a sua vez, com peças. O plano tem três passos: grupos de quatro, ver a sobra e registrar. [curious] São dezenove peças. Antes de agrupar, aposte: em grupos de quatro, vão sobrar mais de duas peças? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** 19 peças. Faça grupos de 4: toque em "+1 grupo de 4". Rever: “No vídeo: O resto precisa ser menor que o divisor.”
2. **Agora outro caso:** Os cartões deixam resto 3 por 7. Toque num deles e veja a máquina. Rever: “No vídeo: Só o resto importa. Troque o número pelo resto e faça a conta.”

**Verificação da apostila:** Um número deixa resto 2 na divisão por 5. Qual resto seu triplo mais 1 deixa por 5? Referência para quem acompanha: 3×2+1=7, cujo resto por 5 é 2.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a sobra maior que o grupo

**Clipe:** `video-7-conferir`

**Na tela:** No "No interclasse, os quarenta e quatro alunos do nono ano vão ser divididos em times de seis para o vôlei.", quadra da escola; uma pilha de coletes e a lista dos 44 alunos no placar eletrônico; Dedé de camiseta de time com a prancheta, Debinha ao lado. Helena à esquerda. No "O Dedé escreveu em linhas.", a solução do Dedé na prancheta, em linhas numeradas: “1. Times de 6 com 44 alunos.” “2. Fecho 6 times: 6 × 6 = 36, sobram 8.” “3. 44 = 6 × 6 + 8.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "Na linha dois.", a linha 2 ganha contorno; os oito alunos soltos pulsam, e seis deles formam um time a mais. No "O critério que pega essa falha: o resto precisa ser menor que o divisor.", embaixo, r < d com “8 < 6?” riscado; depois 44 = 6 × 7 + 2, com o 2 em contorno e o rótulo “2 < 6”. No "O Dedé corrigiu as linhas dois e três, e os dois que sobraram vão ser os juízes da partida.", as linhas 2 e 3 são reescritas: “2. Fecho 7 times: 6 × 7 = 42, sobram 2.” “3. 44 = 6 × 7 + 2.”; dois apitos aparecem ao lado. No "Agora refaça em voz alta, conferindo o resto: trinta e oito alunos em times de cinco.", pausa de 3 s: a solução corrigida parada no placar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No interclasse, os quarenta e quatro alunos do nono ano vão ser divididos em times de seis para o vôlei. [engaging, energetic, conversational voice] O Dedé escreveu em linhas. Um: faço times de seis com os quarenta e quatro alunos. Dois: fecho seis times, seis vezes seis, trinta e seis, e sobram oito. Três: então quarenta e quatro é seis vezes seis mais oito. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha dois. A conta seis vezes seis está certa, mas o Dedé parou cedo: com oito sobrando, ainda cabe mais um time de seis. [confident, clear, unhurried voice] O critério que pega essa falha: o resto precisa ser menor que o divisor. Oito não é menor que seis. Com sete times, sobram dois, e quarenta e quatro é seis vezes sete mais dois. [pleased, lively voice] O Dedé corrigiu as linhas dois e três, e os dois que sobraram vão ser os juízes da partida. [upbeat, encouraging voice] Agora refaça em voz alta, conferindo o resto: trinta e oito alunos em times de cinco. [short pause] Sete times completos. Sobram três alunos, menos que um time.
```
