# Aula 67 · Quando objetos iguais mudam a contagem

**Objetivo observável:** Contar as distribuições de peças iguais em três caixas com nome, caixa vazia valendo, pela fila de peças e dois separadores (escolher 2 posições em n + 2, C(n + 2, 2)), justificar a correspondência nos dois sentidos e reconhecer quando a conta muda (peças diferentes).

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-67.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Uma fila para cada divisão

**Clipe:** `video-67-ideia`

**Na tela:** No "Na loja, o André tem cinco paletes iguais de tijolo para mandar a três obras, a do centro, a do bairro e a da praia.", pátio da loja; cinco paletes iguais e, num quadro, as três obras com nome: Centro, Bairro, Praia. André com a prancheta; Helena à esquerda. No "De quantos jeitos dá para dividir os paletes?", pausa de 3 s: as três obras vazias, com um ponto de interrogação. No "O André desenhou cada divisão numa fila: cinco bolinhas, os paletes, e duas barras, que separam as obras.", a fila ● | ● ● ● | ● embaixo das três obras, com 1, 3, 1; outra fila ● ● | | ● ● ● com 2, 0, 3. No "Cada divisão vira uma única fila, e cada fila vira uma única divisão: contar as filas é contar as divisões.", setas nos dois sentidos entre uma divisão (1, 3, 1) e a sua fila; a legenda: peças iguais; caixas com nome; vazia vale. No "Se faz tempo que você não conta combinações: escolher dois lugares entre sete, sem importar a ordem, é sete vezes seis, dividido por dois.", c(7, 2) = 7 × 6 ÷ 2 = 21; C(n + 2, 2) = (n + 2)(n + 1) ÷ 2; a legenda: n = peças iguais; 2 = as barras; ÷ 2 porque as barras são iguais. No "E se os paletes fossem diferentes, cada um de um cliente, a conta seria a mesma?", pausa de 3 s: os cinco paletes ganham etiquetas diferentes. No "Não.", 3⁵ = 243 ao lado de C(7, 2) = 21; a legenda: peças diferentes, cada uma escolhe. No "Explique do seu jeito por que cada fila de bolinhas e barras é exatamente uma divisão dos paletes.", pausa de 3 s: volta ao pátio com a fila, a conta e a comparação, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André tem cinco paletes iguais de tijolo para mandar a três obras, a do centro, a do bairro e a da praia. Uma obra pode ficar sem nenhum. [curious] De quantos jeitos dá para dividir os paletes? [short pause] [confident, clear, unhurried voice] O André desenhou cada divisão numa fila: cinco bolinhas, os paletes, e duas barras, que separam as obras. Bolinha, barra, três bolinhas, barra, bolinha quer dizer um palete para o centro, três para o bairro e um para a praia. Duas barras juntas deixam uma obra vazia. [thoughtful] Cada divisão vira uma única fila, e cada fila vira uma única divisão: contar as filas é contar as divisões. Isso vale porque os paletes são iguais e as obras têm nome. [confident, clear, unhurried voice] Se faz tempo que você não conta combinações: escolher dois lugares entre sete, sem importar a ordem, é sete vezes seis, dividido por dois. A fila tem sete posições, e contar filas é escolher onde ficam as duas barras: vinte e uma divisões. Na escrita, C de sete, dois. Em geral, n peças iguais em três caixas com nome dão C de n mais dois, dois. [curious] E se os paletes fossem diferentes, cada um de um cliente, a conta seria a mesma? [short pause] [thoughtful] Não. Com paletes diferentes, cada um escolhe a obra sozinho: três vezes três, cinco vezes, duzentos e quarenta e três jeitos. A fila só conta assim quando as peças são iguais. [upbeat, encouraging voice] Explique do seu jeito por que cada fila de bolinhas e barras é exatamente uma divisão dos paletes. [short pause] Os separadores também ocupam posições.
```

## Parte 2 · Listar com ordem ou escolher lugares

**Clipe:** `video-67-aplicar`

**Na tela:** No "No escritório, a Débora vai dividir nove horas extras iguais entre três semanas do mês, e uma semana pode ficar sem.", escritório da Débora; na planilha, três semanas e “9 horas extras”. André de visita, de pé; Débora à mesa; Helena à esquerda. No "A Débora listou com ordem: zero horas na primeira semana deixa dez jeitos para as outras duas; uma hora, nove jeitos; até nove horas, um jeito.", metade esquerda: a planilha com as linhas 0 → 10 jeitos, 1 → 9, …, 9 → 1 e a soma 10 + 9 + … + 1 = 55. No "O André fez a fila de nove horas e duas barras, onze posições, e escolheu os lugares das barras: onze vezes dez, dividido por dois, cinquenta e cinco.", metade direita, as mesmas nove horas de partida: a fila de 11 posições; C(11, 2) = 11 × 10 ÷ 2 = 55. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A lista da Débora mostra cada divisão, mas cresce com o número de horas.", embaixo da Débora, o rótulo “Mostra cada divisão”; embaixo do André, “Conta sem listar”; no centro: 1 + 2 + … + (n + 1) = (n + 1)(n + 2) ÷ 2. No "No quadro de decisão, a festa do escritório: dez garrafas de suco de três sabores, podendo repetir.", quadro de decisão. Situação: “10 garrafas, 3 sabores, pode repetir.” Caminhos: “3 elevado a 10”; “10 garrafas e 2 barras”; “Só o sabor de sempre”. Razão: vazia. No "Qual caminho conta as compras diferentes?", pausa de 3 s: os três caminhos pulsam, um de cada vez. No "Dez garrafas e duas barras: doze vezes onze, dividido por dois, sessenta e seis compras.", na área Razão: C(12, 2) = 12 × 11 ÷ 2 = 66; “3¹⁰” riscado, com a etiqueta “conta a ordem”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 67; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar algumas”, “Contar sem listar”. No "No jogo, são sete peças iguais e três caixas.", visual do jogo: as três caixas no alto, a fila de 9 posições e os 2 separadores na bandeja. No "Faça a sua aposta: as distribuições passam de trinta?", pausa de 3 s: nenhum separador sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora vai dividir nove horas extras iguais entre três semanas do mês, e uma semana pode ficar sem. [engaging, energetic, conversational voice] A Débora listou com ordem: zero horas na primeira semana deixa dez jeitos para as outras duas; uma hora, nove jeitos; até nove horas, um jeito. Dez mais nove até um: cinquenta e cinco. [confident, clear, unhurried voice] O André fez a fila de nove horas e duas barras, onze posições, e escolheu os lugares das barras: onze vezes dez, dividido por dois, cinquenta e cinco. [curious] Os dois chegaram a cinquenta e cinco. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A lista da Débora mostra cada divisão, mas cresce com o número de horas. A fila do André conta sem listar, para qualquer número de peças iguais. E as duas concordam: um mais dois até n mais um é n mais um, vezes n mais dois, dividido por dois. [thoughtful] No quadro de decisão, a festa do escritório: dez garrafas de suco de três sabores, podendo repetir. Os caminhos: três elevado a dez; dez garrafas e duas barras; ou só o sabor de sempre. [curious] Qual caminho conta as compras diferentes? [short pause] [pleased, lively voice] Dez garrafas e duas barras: doze vezes onze, dividido por dois, sessenta e seis compras. Três elevado a dez conta a ordem, e na compra só importam as quantidades. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, pôr os separadores; depois, listar algumas; e, por fim, contar sem listar. [engaging, energetic, conversational voice] No jogo, são sete peças iguais e três caixas. [curious] Faça a sua aposta: as distribuições passam de trinta? [short pause] [upbeat, encouraging voice] Compare sua ideia com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** 7 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição. Rever: “No vídeo: cada divisão vira uma única fila, e cada fila vira uma única divisão.”
2. **Agora outro caso:** Agora 8 peças e 10 posições. Monte uma fila com os 2 separadores. Rever: “No vídeo: contar filas é escolher onde ficam as duas barras.”

**Verificação da apostila:** Distribua 6 peças idênticas em três caixas identificadas, permitindo caixas vazias. Quantas distribuições há? Referência para quem acompanha: Estrelas e duas barras: C(8,2)=28.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
