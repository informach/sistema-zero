# Aula 61 · Seguir, desfazer e explicar um procedimento

**Objetivo observável:** Desfazer um procedimento de dois passos do último para o primeiro com as operações inversas, escrevê-lo como função e a volta como a inversa, conferir rodando para a frente e reconhecer quando a ordem errada ou um passo que multiplica por zero impedem a volta.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-61.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A planilha que calcula ao contrário

**Clipe:** `video-61-ideia`

**Na tela:** No "No escritório, a planilha da Débora calcula um serviço: horas vezes trinta e cinco reais, mais vinte e dois de taxa.", escritório de contabilidade; Débora diante da planilha: “horas × 35 + 22”; na célula do total, 232. Helena à esquerda. No "Um procedimento é uma lista de passos em ordem.", a máquina de dois passos: caixa “× 35”, depois caixa “+ 22”; embaixo, f(x) = 35x + 22, com x = horas e f(x) = total. No "Para voltar do total às horas, qual passo você desfaz primeiro?", pausa de 3 s: a máquina com a saída 232 e a entrada vazia. No "Desfaça do último passo para o primeiro, com a operação inversa de cada um, como tirar o sapato antes da meia.", setas de volta embaixo da máquina: 232 − 22 = 210, depois 210 ÷ 35 = 6; o sapato e a meia em miniatura ao lado. No "Em geral, f inversa de y é igual a y menos vinte e dois, dividido por trinta e cinco.", embaixo: f⁻¹(y) = (y − 22) ÷ 35; ao lado, “nenhum passo × 0”. No "No quadro de decisão, o termômetro de cozinha da Débora marca Fahrenheit.", quadro de decisão. Situação: “°F → °C: − 32, × 5/9. E de °C para °F?”. Caminhos: “× 9/5, depois + 32”, “+ 32, depois × 9/5”, “Procurar uma tabela”. No "Qual caminho desfaz a conta de verdade?", pausa de 3 s: os três caminhos parados, sem marca. No "O primeiro: o último passo da ida é o primeiro da volta.", em Razão: “o último passo da ida é o primeiro da volta”; o segundo caminho riscado. No "Explique em voz alta por que a Débora tira a taxa antes de dividir pelo preço da hora.", pausa de 3 s: volta à planilha com a máquina, a função e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a planilha da Débora calcula um serviço: horas vezes trinta e cinco reais, mais vinte e dois de taxa. Um cliente pagou duzentos e trinta e dois reais. Quantas horas? [confident, clear, unhurried voice] Um procedimento é uma lista de passos em ordem. Como função: f de x igual a trinta e cinco x mais vinte e dois, com x as horas e f de x o total. [curious] Para voltar do total às horas, qual passo você desfaz primeiro? [short pause] [pleased, lively voice] Desfaça do último passo para o primeiro, com a operação inversa de cada um, como tirar o sapato antes da meia. Duzentos e trinta e dois menos vinte e dois, duzentos e dez; duzentos e dez dividido por trinta e cinco, seis horas. [confident, clear, unhurried voice] Em geral, f inversa de y é igual a y menos vinte e dois, dividido por trinta e cinco. A volta existe porque nenhum passo multiplica por zero. [engaging, energetic, conversational voice] No quadro de decisão, o termômetro de cozinha da Débora marca Fahrenheit. Para virar Celsius, tira trinta e dois e multiplica por cinco nonos. Ela quer o contrário. Os caminhos: multiplicar por nove quintos e somar trinta e dois; somar trinta e dois e multiplicar por nove quintos; ou procurar uma tabela. [curious] Qual caminho desfaz a conta de verdade? [short pause] [pleased, lively voice] O primeiro: o último passo da ida é o primeiro da volta. O segundo usa as operações certas na ordem errada. [upbeat, encouraging voice] Explique em voz alta por que a Débora tira a taxa antes de dividir pelo preço da hora. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Testar notas ou desfazer

**Clipe:** `video-61-aplicar`

**Na tela:** No "No cursinho, a nota do simulado é calculada assim: a nota da prova ganha três pontos de bônus e depois é multiplicada por quatro.", sala do cursinho; no quadro, “(prova + 3) × 4”; André com o resultado 56 no celular; Débora na carteira ao lado. Helena à esquerda. No "Tiro os três do bônus primeiro e depois divido por quatro.", André fala, com o celular na mão; nada mais se mexe. No "Cinquenta e seis menos três dá cinquenta e três, que dividido por quatro não dá inteiro.", metade esquerda: 56 − 3 = 53 e 53 ÷ 4 riscado; embaixo, a tabela do André: 10 → 52, 12 → 60, 11 → 56 com um visto. No "A Débora desfez do fim: cinquenta e seis dividido por quatro, catorze; catorze menos três, onze.", metade direita, o mesmo 56 de partida: as setas de volta, 56 ÷ 4 = 14 e 14 − 3 = 11. No "Qual caminho serve para qualquer nota, sem sorte?", pausa de 3 s: as duas metades paradas, lado a lado. No "A tabela roda o cálculo para a frente e acha a nota por tentativa.", embaixo da tabela, o rótulo “Confere”; embaixo das setas, “Acha direto”; a linha (11 + 3) × 4 = 56 liga as duas. No "Agora é a sua vez, com a máquina.", fusão para o palco do jogo da aula 61; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. No "A máquina multiplica por quatro e depois soma treze.", visual do jogo: as caixas “× 4” e “+ 13” em fila, a saída 81 e a entrada vazia. No "Antes de desfazer, aposte: a entrada passa de vinte?", pausa de 3 s: nenhuma seta de volta aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, a nota do simulado é calculada assim: a nota da prova ganha três pontos de bônus e depois é multiplicada por quatro. O André ficou com cinquenta e seis e quer saber a nota da prova. [confident, clear, unhurried voice] Tiro os três do bônus primeiro e depois divido por quatro. [engaging, energetic, conversational voice] Cinquenta e seis menos três dá cinquenta e três, que dividido por quatro não dá inteiro. Então ele testou notas numa tabela: dez dá cinquenta e dois, doze dá sessenta, onze dá cinquenta e seis. [confident, clear, unhurried voice] A Débora desfez do fim: cinquenta e seis dividido por quatro, catorze; catorze menos três, onze. [curious] Os dois acharam onze. Qual caminho serve para qualquer nota, sem sorte? [short pause] [pleased, lively voice] A tabela roda o cálculo para a frente e acha a nota por tentativa. A volta da Débora acha direto, para qualquer total, porque o último passo, a multiplicação, é o primeiro a sair. E os dois se completam: depois de desfazer, rode o procedimento para a frente e confira a saída. [upbeat, encouraging voice] Agora é a sua vez, com a máquina. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir. [engaging, energetic, conversational voice] A máquina multiplica por quatro e depois soma treze. Saiu oitenta e um. [curious] Antes de desfazer, aposte: a entrada passa de vinte? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** A máquina multiplica por 4 e depois soma 13. Saiu 81. Qual era a entrada? Desfaça um passo. Rever: “No vídeo: desfaça do último passo para o primeiro, com a operação inversa de cada um.”
2. **Agora outro caso:** Nova máquina: − 9 e depois × 5. Saiu 95. Desfaça os passos e ache a entrada. Rever: “No vídeo: depois de desfazer, rode o procedimento para a frente e confira a saída.”

**Verificação da apostila:** Uma máquina dobra e depois soma 5. Sua saída foi 17. Qual era a entrada? Referência para quem acompanha: Desfaça na ordem inversa: (17−5)/2=6.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
