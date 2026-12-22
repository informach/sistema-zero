# Aula 22 · O que uma transformação não consegue mudar

**Objetivo observável:** Achar o que uma jogada nunca muda (a sobra na divisão por dois de um monte, a soma de dois montes), provar com letras que isso vale para qualquer jogada permitida e usar o invariante para concluir que um alvo é impossível, em vez de concluir pelas tentativas.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-22.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O saldo que nunca zera

**Clipe:** `video-22-ideia`

**Na tela:** No "No app de bicicletas da cidade, a Debinha tem quinze créditos.", quarto da Debinha; no celular dela, o app de bicicletas com o saldo “15 créditos”; Dedé sentado na cama. Helena à esquerda. No "O Dedé anotou o saldo: quinze, treze, onze, treze, nove, sete.", o histórico cresce número a número: 15, 13, 11, 13, 9, 7. No "O que todos os saldos têm em comum?", pausa de 3 s: nada se mexe; o histórico parado. No "Todos deixam sobra um na divisão por dois.", embaixo do histórico, n = 2q + r com 0 ≤ r < 2; sob n, “saldo”; sob q, “pares de créditos”; sob r, “sobra”; ao lado, 15 créditos agrupados em 7 pares e 1 sobrando. No "Uma jogada qualquer faz n mais ou menos dois, que é dois vezes q mais ou menos um, mais r: o r não mexe.", n ± 2 = 2(q ± 1) + r; o r fica com contorno; um par entra e sai do desenho sem tocar a sobra; o 0 aparece com r = 0. No "E se uma recarga desse três créditos?", o Zappy entra voando ao lado da notação, com um botão “+3” no celular. No "Boa, Zappy.", Helena de frente; ao lado, a jogada +3 e a sobra mudando de lugar; embaixo, n ± k = k(q ± 1) + r. No "No quadro: se uma jogada conserva a sobra por dois, ela conserva a sobra por quatro.", o quadro de fronteira, com as três áreas fixas; na área Afirmação: “conserva a sobra por 2 ⇒ conserva a sobra por 4”. No "Mais quatro confirma: quinze e dezenove deixam sobra um por dois e três por quatro.", na área Casos: “+4: 15 → 19” com um visto e “+2: 15 → 17” com um X vermelho; na área Condição: “jogada múltipla de 4”, com contorno verde. No "Explique em voz alta por que a Debinha nunca zera o saldo.", pausa de 3 s: volta ao histórico, à notação e ao quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No app de bicicletas da cidade, a Debinha tem quinze créditos. Cada viagem curta gasta dois, e cada recarga dá dois. Ela quer zerar o saldo antes de trocar de plano. [engaging, energetic, conversational voice] O Dedé anotou o saldo: quinze, treze, onze, treze, nove, sete. [curious] O que todos os saldos têm em comum? [short pause] [confident, clear, unhurried voice] Todos deixam sobra um na divisão por dois. Na notação, n é igual a dois q mais r: n é o saldo, q é quantos pares de créditos cabem, e r é a sobra, zero ou um. [pleased, lively voice] Uma jogada qualquer faz n mais ou menos dois, que é dois vezes q mais ou menos um, mais r: o r não mexe. A jogada mexe só em pares, então o resto da divisão por dois nunca muda. E o zero tem sobra zero. [curious] E se uma recarga desse três créditos? [thoughtful] Boa, Zappy. Aí o r mudaria, e o argumento cairia: o invariante depende de cada jogada permitida. Com jogadas de mais ou menos k, o que fica é a sobra na divisão por k. No quadro: se uma jogada conserva a sobra por dois, ela conserva a sobra por quatro. [engaging, energetic, conversational voice] Mais quatro confirma: quinze e dezenove deixam sobra um por dois e três por quatro. Mais dois derruba: dezessete deixa sobra um por quatro. A condição que salva: a jogada soma ou tira um múltiplo de quatro. [upbeat, encouraging voice] Explique em voz alta por que a Debinha nunca zera o saldo. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Tentar ou olhar o total

**Clipe:** `video-22-ideia-1`

**Na tela:** No "No trabalho de química, a turma ficou em dois grupos: nove no grupo a e catorze no grupo b.", sala da 2ª série; no quadro, os grupos a (9 nomes) e b (14 nomes); Dedé e Debinha de uniforme. Helena à esquerda. No "O Dedé foi tentando e anotou: nove e catorze, dez e treze, onze e doze, doze e onze.", na metade esquerda, o histórico do Dedé: (9, 14), (10, 13), (11, 12), (12, 11); no último par, o 12 do a aceso e o 11 do b com um ponto de interrogação. No "A Debinha olhou o total.", na metade direita, na mesma altura: (a + 1) + (b − 1) = a + b; sob a e b, “qualquer”; embaixo, 9 + 14 = 23 e 12 + 12 = 24, com o ≠ em vermelho. No "As tentativas do Dedé provam que nenhuma sequência de trocas chega lá?", pausa de 3 s: as duas metades paradas. No "As tentativas mostram o caminho e fazem desconfiar, mas só cobrem as sequências testadas.", embaixo do histórico, “só as testadas”; embaixo da soma, “qualquer sequência”, com contorno verde e a condição “sai de um = entra no outro”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. No "No jogo, o monte começa com dez peças, e a bandeira está no treze.", visual do jogo: o monte de 10 peças soltas e a bandeira com o 13; os botões +2 e −2. No "Antes de jogar, aposte: começando em dez, com mais dois e menos dois, dá para chegar a treze?", pausa de 3 s: nenhuma jogada acontece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No trabalho de química, a turma ficou em dois grupos: nove no grupo a e catorze no grupo b. A professora deixa trocar uma pessoa de b para a por vez, e o Dedé quer doze em cada grupo. [engaging, energetic, conversational voice] O Dedé foi tentando e anotou: nove e catorze, dez e treze, onze e doze, doze e onze. O a chegou a doze, mas o b já tinha passado. A Debinha olhou o total. Com a mais um e b menos um, a soma fica a mais b. O que sai de um lado entra no outro, então o total não muda: vinte e três no começo, vinte e quatro no alvo. [curious] As tentativas do Dedé provam que nenhuma sequência de trocas chega lá? [short pause] [pleased, lively voice] As tentativas mostram o caminho e fazem desconfiar, mas só cobrem as sequências testadas. A soma da Debinha vale para qualquer sequência, desde que cada troca tire de um grupo exatamente o que põe no outro. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: jogar, olhar o histórico e concluir. [engaging, energetic, conversational voice] No jogo, o monte começa com dez peças, e a bandeira está no treze. Cada jogada põe duas ou tira duas. [curious] Antes de jogar, aposte: começando em dez, com mais dois e menos dois, dá para chegar a treze? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Comece com 10 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 13. Rever: “No vídeo: a jogada mexe só em pares, então o resto da divisão por dois nunca muda.”
2. **Agora outro caso:** Agora dois montes: a = 6 e b = 15. Passe 1 de b para a, 3 vezes. Alvo: (8, 12). Rever: “No vídeo: o que sai de um lado entra no outro, então o total não muda.”

**Verificação da apostila:** Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique. Referência para quem acompanha: Não. Todas as quantidades alcançadas são ímpares; 12 é par.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: a arte que muda de formato

**Clipe:** `video-22-conferir`

**Na tela:** No "O Dedé redimensiona uma arte no Pinta: cada passo dobra a largura e corta a altura pela metade, em pixels inteiros.", quarto do Dedé; no monitor, uma arte do Pinta com as medidas “7 × 36 px”; Dedé escrevendo no quadro branco pequeno; Debinha na cadeira ao lado. Helena à esquerda. No "A área não muda, então repito esse passo quantas vezes eu quiser.", Dedé fala, com a mão no mouse, diante da arte no monitor; nada mais se mexe. No "Ele escreveu em linhas o que acontece com a área.", a prova em linhas do Dedé: “1. Começa com 7 × 36 px.” “2. L × A vira (2L) × (A/2): a mesma área.” “3. A área fica 252.” “4. Dá para repetir o passo para sempre. Vale sempre.”. No "Procure o passo em que a conclusão falha.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Sete por trinta e seis, catorze por dezoito, vinte e oito por nove.", ao lado da prova, a sequência: 7 × 36, 14 × 18, 28 × 9; no 9, “9 ÷ 2 = 4,5 px?” em laranja; a linha 4 ganha contorno laranja. No "A conta da linha dois está certa, mas usou, sem dizer, que a altura é par.", na linha 2, o A/2 ganha a etiqueta “só com A par”. No "O Dedé reescreveu a linha quatro: enquanto a altura for par, o passo continua e a área fica a mesma.", a linha 4 riscada e, ao lado, “4. Enquanto A for par, o passo continua, com a mesma área.”. No "Diga em voz alta a condição que a linha quatro precisa ter.", pausa de 3 s: a cena parada na prova reescrita e na sequência de tamanhos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé redimensiona uma arte no Pinta: cada passo dobra a largura e corta a altura pela metade, em pixels inteiros. [confident, clear, unhurried voice] A área não muda, então repito esse passo quantas vezes eu quiser. Ele escreveu em linhas o que acontece com a área. Linha um: a arte começa com sete por trinta e seis pixels. Linha dois: um passo troca largura vezes altura por dois vezes largura vezes altura sobre dois, a mesma área. Linha três: a área fica duzentos e cinquenta e dois. Linha quatro: dá para repetir o passo para sempre. Vale sempre. [curious] Procure o passo em que a conclusão falha. [short pause] [reassuring, encouraging voice] Sete por trinta e seis, catorze por dezoito, vinte e oito por nove. Agora a altura é nove, e a metade de nove não é um número inteiro de pixels. A conta da linha dois está certa, mas usou, sem dizer, que a altura é par. O passo só existe com a altura par, e o invariante vale enquanto a jogada é permitida. [pleased, lively voice] O Dedé reescreveu a linha quatro: enquanto a altura for par, o passo continua e a área fica a mesma. [upbeat, encouraging voice] Diga em voz alta a condição que a linha quatro precisa ter. [short pause] Quando terminar, clique em Concluir aula.
```
