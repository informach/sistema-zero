# Aula 27 · Códigos e números escondidos

**Objetivo observável:** Achar o valor escondido tirando o mesmo dos dois lados da balança e repartindo o resto, escrever a equação com o significado de cada letra, dizer em que operações a solução não muda e descobrir dois símbolos a partir da pista com um símbolo só, conferindo os valores em todas as pistas.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-27.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Duas baterias e um controle

**Clipe:** `video-27-ideia`

**Na tela:** No "Na robótica, o Dedé pesou duas baterias iguais junto com o controle do drone, de sessenta gramas: a balança marcou duzentos gramas.", laboratório; uma balança de pratos: num prato, duas baterias iguais e o controle com “60 g”; no outro, pesos que somam 200 g. Dedé e Debinha diante da balança. Helena à esquerda. No "Duzentos dividido por dois: aposto em cem gramas por bateria.", Debinha fala, escrevendo ao lado: “200 ÷ 2 = 100?”; nada mais se mexe. No "Essa hipótese passa no teste?", pausa de 3 s: nada se mexe; o ponto de interrogação pulsa. No "Cem mais cem mais sessenta dá duzentos e sessenta, e não duzentos.", embaixo: 100 + 100 + 60 = 260 ≠ 200, com o controle tremendo no prato. No "Em símbolos, dois b mais sessenta é igual a duzentos.", embaixo da balança: 2b + 60 = 200, com “b: uma bateria”, “2b: as duas” e “60: o controle” escritos embaixo de cada parte. No "Tirar o mesmo dos dois lados mantém a balança reta.", o controle sai de um prato e 60 g saem do outro; a balança continua reta; embaixo, 2b = 140 e b = 70, com “÷ 2, e 2 ≠ 0”. No "O Dedé levou ao quadro de fronteira uma afirmação parecida: multiplicar os dois lados pelo mesmo número nunca muda a solução.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Multiplicar os dois lados pelo mesmo número não muda a solução.”. No "Vezes dois: quatro b mais cento e vinte igual a quatrocentos ainda dá setenta.", na área Casos: × 2 → 4b + 120 = 400, b = 70, com um visto; × 0 → 0 = 0, “qualquer b”, com um x vermelho. No "Que condição o número precisa cumprir?", pausa de 3 s: nada se mexe; a área Condição, vazia, pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na robótica, o Dedé pesou duas baterias iguais junto com o controle do drone, de sessenta gramas: a balança marcou duzentos gramas. [confident, clear, unhurried voice] Duzentos dividido por dois: aposto em cem gramas por bateria. [curious] Essa hipótese passa no teste? [short pause] [confident, clear, unhurried voice] Cem mais cem mais sessenta dá duzentos e sessenta, e não duzentos. Dividir por dois repartiu também o controle. Em símbolos, dois b mais sessenta é igual a duzentos. O b é o peso de uma bateria, dois b são as duas, e o sessenta é o controle. Tirar o mesmo dos dois lados mantém a balança reta. Sem os sessenta gramas, dois b é igual a cento e quarenta, e dividindo os dois lados por dois, cada bateria pesa setenta. Dividir só vale por um número que não é zero. [thoughtful] O Dedé levou ao quadro de fronteira uma afirmação parecida: multiplicar os dois lados pelo mesmo número nunca muda a solução. [confident, clear, unhurried voice] Vezes dois: quatro b mais cento e vinte igual a quatrocentos ainda dá setenta. Vezes zero: zero igual a zero, e aí qualquer peso serve. [curious] Que condição o número precisa cumprir? [short pause] [upbeat, encouraging voice] Agora clique em Próxima parte.
```

## Parte 2 · A pista que tem um símbolo só

**Clipe:** `video-27-aplicar`

**Na tela:** No "A condição do quadro é o número não ser zero.", quarto da Debinha; ela com o notebook; na tela, a porta com “▲ + ▲ = 44” e “▲ + ● = 30”; Dedé sentado ao lado. Helena à esquerda. No "A Debinha foi tentando pares que dão trinta: quinze e quinze servem na segunda pista.", na metade esquerda, a tentativa: ▲ = 15, ● = 15; a pista 2 com um visto, a pista 1 com 15 + 15 = 30 ≠ 44 e um x. No "O Dedé começou pela pista que tem um símbolo só: dois triângulos dão quarenta e quatro, então cada um vale vinte e dois.", na metade direita, na mesma altura: 2▲ = 44, ▲ = 22; depois ● = 30 − 22 = 8. No "Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas.", as duas metades lado a lado; embaixo da do Dedé, “uma incógnita por vez” e um visto em cada pista. No "E se nenhuma pista tivesse um símbolo só?", pausa de 3 s: as pistas trocam para “▲ + ● = 30” e “▲ − ● = 14”, piscando. No "Aí se somam ou se subtraem as pistas para sobrar um símbolo só, e o método continua.", as duas pistas se somam: 2▲ = 44, e o método segue igual. No "Agora é a sua vez, primeiro com a balança.", fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 8”, “Repartir”, “Conferir”. No "São duas peças iguais e mais oito cubinhos, equilibrando catorze.", visual do jogo: a balança com as duas peças e oito cubinhos num prato e catorze cubinhos no outro, reta. No "Antes de tirar, aposte: cada peça vale mais ou menos que a metade de catorze?", pausa de 3 s: nenhum cubinho sai.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A condição do quadro é o número não ser zero. Agora a Debinha testa o jogo do Dedé, e a porta da fase tem um cadeado com duas pistas: triângulo mais triângulo dá quarenta e quatro, e triângulo mais círculo dá trinta. [engaging, energetic, conversational voice] A Debinha foi tentando pares que dão trinta: quinze e quinze servem na segunda pista. Mas na primeira, quinze mais quinze dá trinta, e não quarenta e quatro. O Dedé começou pela pista que tem um símbolo só: dois triângulos dão quarenta e quatro, então cada um vale vinte e dois. Daí, o círculo vale trinta menos vinte e dois, oito. [pleased, lively voice] Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas. A tentativa pode acertar uma pista por sorte; a ordem do Dedé serve para qualquer código assim, porque cada pista resolvida vira um número conhecido na próxima. [curious] E se nenhuma pista tivesse um símbolo só? [short pause] [thoughtful] Aí se somam ou se subtraem as pistas para sobrar um símbolo só, e o método continua. [upbeat, encouraging voice] Agora é a sua vez, primeiro com a balança. O plano tem três passos: tirar o oito, repartir e conferir. [engaging, energetic, conversational voice] São duas peças iguais e mais oito cubinhos, equilibrando catorze. [curious] Antes de tirar, aposte: cada peça vale mais ou menos que a metade de catorze? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Duas peças iguais e mais 8 cubinhos equilibram 14. Tire 8 cubinhos dos dois lados, um de cada vez. Rever: “No vídeo: Tirar o mesmo dos dois lados mantém a balança reta. Dividir só vale por um número que não é zero.”
2. **Agora outro caso:** Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1. Rever: “No vídeo: Comece pela pista que tem um símbolo só, e confira os valores em todas as pistas.”

**Verificação da apostila:** Duas peças iguais e mais 6 unidades somam 16. Quanto vale cada peça? Referência para quem acompanha: Retire 6: sobram 10; divida por duas peças: 5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
