# Aula 24 · Códigos e números escondidos

**Objetivo observável:** Achar o valor escondido tirando o mesmo dos dois lados da balança e repartindo o resto, e descobrir dois símbolos começando pela pista que tem um símbolo só, conferindo os valores em todas as pistas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-24.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A balança e a equação

**Clipe:** `video-24-ideia`

**Na tela:** No "No clube de robótica, o Dedé pesou dois motores iguais junto com um sensor de trinta gramas: a balança marcou cento e dez gramas.", bancada do laboratório; uma balança de pratos: num prato, dois motores iguais e um sensor com “30 g”; no outro, pesos que somam 110 g. Dedé e Debinha diante da balança. Helena à esquerda. No "O problema é o peso de cada motor.", na área Problema do quadro de investigação: dois motores + 30 g = 110 g e “um motor = ?”. No "Cento e dez dividido por dois: cinquenta e cinco cada motor.", Debinha fala, diante da balança; na área Hipótese: 110 ÷ 2 = 55; nada mais se mexe. No "Essa hipótese passa no teste?", pausa de 3 s: nada se mexe; a área Teste, vazia, pulsa. No "Cinquenta e cinco mais cinquenta e cinco mais trinta dá cento e quarenta, e não cento e dez.", na área Teste: 55 + 55 + 30 = 140, com um x vermelho ao lado do 110; o sensor treme. No "Na equação, dois eme mais trinta é igual a cento e dez.", embaixo da balança: 2m + 30 = 110, com “m: um motor”, “2m: os dois motores” e “30: o sensor” escritos embaixo de cada parte. No "Tirar o mesmo dos dois lados mantém a balança reta.", o sensor sai de um prato e 30 g saem do outro; a balança continua reta; embaixo, 2m = 80 e m = 40. No "E a conferência é no problema de antes: quarenta mais quarenta mais trinta dá cento e dez.", na área Teste: 40 + 40 + 30 = 110, com um visto verde. No "Explique em voz alta por que tirar o mesmo dos dois lados não desequilibra a balança.", pausa de 3 s: volta à balança reta e ao quadro de investigação completo, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de robótica, o Dedé pesou dois motores iguais junto com um sensor de trinta gramas: a balança marcou cento e dez gramas. [engaging, energetic, conversational voice] O problema é o peso de cada motor. [confident, clear, unhurried voice] Cento e dez dividido por dois: cinquenta e cinco cada motor. [curious] Essa hipótese passa no teste? [short pause] [confident, clear, unhurried voice] Cinquenta e cinco mais cinquenta e cinco mais trinta dá cento e quarenta, e não cento e dez. Dividir por dois repartiu também o sensor. Na equação, dois eme mais trinta é igual a cento e dez. Eme é o peso de um motor, dois eme são os dois motores, e o trinta é o sensor. Tirar o mesmo dos dois lados mantém a balança reta. Sem os trinta gramas, dois eme é igual a oitenta, e cada motor pesa quarenta. [pleased, lively voice] E a conferência é no problema de antes: quarenta mais quarenta mais trinta dá cento e dez. [upbeat, encouraging voice] Explique em voz alta por que tirar o mesmo dos dois lados não desequilibra a balança. [short pause] A diferença continua zero se os dois lados perdem a mesma quantidade.
```

## Parte 2 · A pista que tem um símbolo só

**Clipe:** `video-24-aplicar`

**Na tela:** No "A Debinha está testando o jogo do Dedé, e a porta da fase tem um cadeado de símbolos com duas pistas: triângulo mais triângulo dá trinta, e triângulo mais círculo dá quarenta e um.", quarto da Debinha; ela com o notebook; na tela, a porta com “▲ + ▲ = 30” e “▲ + ● = 41”; Dedé sentado ao lado. Helena à esquerda. No "A Debinha foi tentando: triângulo vinte e círculo vinte e um, porque vinte mais vinte e um dá quarenta e um.", na metade esquerda, a tentativa da Debinha: ▲ = 20, ● = 21 e 20 + 21 = 41. No "O Dedé começou pela pista que tem um símbolo só: dois triângulos dão trinta, então cada triângulo vale quinze.", na metade direita, na mesma altura: ▲ + ▲ = 30, ▲ = 15; depois ● = 41 − 15 = 26. No "A solução da Debinha, escrita em linhas: um, triângulo mais triângulo dá trinta.", a solução da Debinha em três linhas numeradas: “1. ▲ + ▲ = 30.”, “2. ▲ + ● = 41.”, “3. Testei 20 e 21: 20 + 21 = 41.”. No "Pelo critério de servir em todas as pistas, qual linha falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; ao lado, 20 + 20 = 40 ≠ 30 com um x vermelho. No "Tentar pode acertar uma pista só por sorte.", as duas metades lado a lado; embaixo da do Dedé, “uma pista com um símbolo só” e um visto em cada pista. No "Agora é a sua vez, primeiro com a balança.", fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 4”, “Repartir”, “Conferir”. No "São duas peças iguais e mais quatro cubinhos, equilibrando dezoito.", visual do jogo: a balança com as duas peças e quatro cubinhos num prato e dezoito cubinhos no outro, reta. No "Antes de tirar, aposte: cada peça vale mais que quatro ou menos que quatro?", pausa de 3 s: nenhum cubinho sai.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha está testando o jogo do Dedé, e a porta da fase tem um cadeado de símbolos com duas pistas: triângulo mais triângulo dá trinta, e triângulo mais círculo dá quarenta e um. [engaging, energetic, conversational voice] A Debinha foi tentando: triângulo vinte e círculo vinte e um, porque vinte mais vinte e um dá quarenta e um. O Dedé começou pela pista que tem um símbolo só: dois triângulos dão trinta, então cada triângulo vale quinze. Daí, o círculo vale quarenta e um menos quinze, vinte e seis. A solução da Debinha, escrita em linhas: um, triângulo mais triângulo dá trinta. Dois, triângulo mais círculo dá quarenta e um. Três, testei vinte e vinte e um, e deu quarenta e um. [curious] Pelo critério de servir em todas as pistas, qual linha falha? [short pause] [reassuring, encouraging voice] A linha três. Vinte e vinte e um servem na pista dois, mas na pista um, vinte mais vinte dá quarenta, e não trinta. Confira os valores em todas as pistas. [pleased, lively voice] Tentar pode acertar uma pista só por sorte. A ordem do Dedé funciona com qualquer código desse tipo: comece pela pista que tem um símbolo só. E a conferência em todas as pistas fecha a resposta. [upbeat, encouraging voice] Agora é a sua vez, primeiro com a balança. O plano tem três passos: tirar o quatro, repartir e conferir. [engaging, energetic, conversational voice] São duas peças iguais e mais quatro cubinhos, equilibrando dezoito. [curious] Antes de tirar, aposte: cada peça vale mais que quatro ou menos que quatro? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Tire os 4 cubinhos soltos dos dois lados da balança, um de cada vez. Rever: “No vídeo: tirar o mesmo dos dois lados mantém a balança reta.”
2. **Agora outro caso:** Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1. Rever: “No vídeo: comece pela pista que tem um símbolo só. Confira os valores em todas as pistas.”

**Verificação da apostila:** Duas peças iguais e mais 6 unidades somam 16. Quanto vale cada peça? Referência para quem acompanha: Retire 6: sobram 10; divida por duas peças: 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
