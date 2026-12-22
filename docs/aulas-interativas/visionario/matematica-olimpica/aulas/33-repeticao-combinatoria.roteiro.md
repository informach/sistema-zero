# Aula 33 · Quando objetos iguais mudam a contagem

**Objetivo observável:** Representar cada distribuição de peças iguais em caixas diferentes como uma fila de peças e separadores, contar escolhendo as posições dos separadores, C de n mais dois, dois, justificar a correspondência nos dois sentidos e dizer as condições em que a contagem vale: peças iguais, caixas com nome e caixa vazia permitida.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-33.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Bolas iguais em caixas da robótica

**Clipe:** `video-33-ideia`

**Na tela:** No "O Dedé vai guardar cinco bolas iguais da robótica em três caixas com nome: sensores, motores e peças.", bancada de projeto; Dedé com cinco bolas iguais na mão e três caixas etiquetadas: Sensores, Motores, Peças. Helena à esquerda. No "Cada bola escolhe uma caixa: não são três elevado a cinco jeitos?", o Zappy aparece sobre a caixa de sensores, contando nas patas três, três, três. No "Boa tentativa, Zappy.", duas bolas trocam de caixa e a contagem 1, 1, 0 continua igual; o 3⁵ aparece riscado. No "Ponha as bolas numa fila e use duas barras como separadores: o que vem antes da primeira barra vai para os sensores, o que fica entre as barras, para os motores, e o resto, para as peças.", uma fila de sete lugares: ● ● | ● | ● ●, com as três caixas embaixo, ainda sem números. No "Que distribuição a fila bola, bola, barra, bola, barra, bola, bola representa?", pausa de 3 s: a fila ● ● | ● | ● ● parada, sem a legenda embaixo. No "Cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila.", embaixo da fila, “sensores 2, motores 1, peças 2”; setas de ida e de volta entre a fila e a distribuição; os 7 lugares numerados, 2 marcados. No "Isso é C de sete, dois: sete vezes seis dividido por dois, vinte e um.", embaixo: C(7, 2) = 7 · 6 ÷ 2 = 21 e a forma geral C(n + 2, 2); sob o n, “bolas iguais”; sob o 2, “barras”. No "No quadro, uma afirmação: a fila conta também caixas sem nome.", quadro de fronteira: em Afirmação, “A fila conta também caixas sem nome”; em Casos, o caso da robótica com um visto e “2 bolas, 2 caixas iguais” com as filas ●●| e |●● juntas num jeito só. No "A condição: as caixas precisam ter nome, porque a fila diz qual é a primeira e qual é a última.", em Condição: “as caixas têm nome”. No "Leia em voz alta a fila bola, barra, barra, bola, bola, bola, bola como uma distribuição.", pausa de 3 s: a fila ● | | ● ● ● ● sozinha no centro, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai guardar cinco bolas iguais da robótica em três caixas com nome: sensores, motores e peças. Caixa vazia vale. [curious] Cada bola escolhe uma caixa: não são três elevado a cinco jeitos? [reassuring, encouraging voice] Boa tentativa, Zappy. Seria assim se as bolas tivessem nome. Com bolas iguais, pôr a primeira nos sensores e a segunda nos motores dá o mesmo que o contrário: só importa quantas ficam em cada caixa. [confident, clear, unhurried voice] Ponha as bolas numa fila e use duas barras como separadores: o que vem antes da primeira barra vai para os sensores, o que fica entre as barras, para os motores, e o resto, para as peças. [curious] Que distribuição a fila bola, bola, barra, bola, barra, bola, bola representa? [short pause] [pleased, lively voice] Cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila. Então contar distribuições é escolher dois lugares para as barras entre sete. [confident, clear, unhurried voice] Isso é C de sete, dois: sete vezes seis dividido por dois, vinte e um. Para n bolas e três caixas, C de n mais dois, dois. [thoughtful] No quadro, uma afirmação: a fila conta também caixas sem nome. Com caixas diferentes, confirma. Mas com duas bolas em duas caixas iguais, as filas dois e zero, e zero e dois, viram o mesmo jeito: três filas e só dois jeitos. [pleased, lively voice] A condição: as caixas precisam ter nome, porque a fila diz qual é a primeira e qual é a última. [upbeat, encouraging voice] Leia em voz alta a fila bola, barra, barra, bola, bola, bola, bola como uma distribuição. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar com ordem ou escolher os lugares

**Clipe:** `video-33-aplicar`

**Na tela:** No "O grêmio vai montar kits: seis canetas iguais em três estojos com nome, e estojo vazio vale.", sala da 2ª série; Dedé e Debinha de uniforme com seis canetas iguais e três estojos etiquetados na carteira. Helena à esquerda. No "A Debinha listou com ordem: seis canetas no primeiro estojo, um jeito; cinco, dois jeitos; quatro, três jeitos; e assim até zero, sete jeitos.", na metade esquerda, a lista organizada da Debinha cresce linha a linha: 6 no 1º → 1; 5 → 2; 4 → 3; … ; 0 → 7. No "O Dedé fez a fila de seis canetas e duas barras e escolheu dois lugares entre oito: C de oito, dois.", na metade direita, na mesma altura, a fila de 8 lugares com 2 barras e C(8, 2) = 8 · 7 ÷ 2. No "A lista soma um mais dois até sete.", pausa de 3 s: as duas metades paradas; embaixo da lista, 1 + 2 + … + 7; embaixo da fila, 8 · 7 ÷ 2. No "Porque um mais dois até n mais um é n mais um vezes n mais dois, dividido por dois: as duas contam as mesmas filas, vinte e oito.", a soma 1 + 2 + … + (n + 1) = (n + 1)(n + 2) ÷ 2 liga as duas metades; o 28 aparece embaixo das duas; embaixo da fila, “canetas iguais, vazio vale”. No "Agora é a sua vez, com a fila.", fusão para o palco do jogo da aula 33; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar algumas”, “Contar sem listar”. No "São quatro peças iguais e três caixas.", visual do jogo: a fila de seis posições vazias, os dois separadores na bandeja e as três caixas embaixo. No "Antes de montar, aposte: quatro peças iguais em três caixas, vazia vale.", pausa de 3 s: nenhum separador sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai montar kits: seis canetas iguais em três estojos com nome, e estojo vazio vale. [engaging, energetic, conversational voice] A Debinha listou com ordem: seis canetas no primeiro estojo, um jeito; cinco, dois jeitos; quatro, três jeitos; e assim até zero, sete jeitos. O Dedé fez a fila de seis canetas e duas barras e escolheu dois lugares entre oito: C de oito, dois. [curious] A lista soma um mais dois até sete. A fila faz oito vezes sete dividido por dois. Por que dão o mesmo? [short pause] [pleased, lively voice] Porque um mais dois até n mais um é n mais um vezes n mais dois, dividido por dois: as duas contam as mesmas filas, vinte e oito. A lista mostra o padrão e não esquece nenhum jeito, mas cresce com as canetas. Escolher os lugares dos dois separadores conta as filas sem listar, e vale enquanto as canetas forem iguais e o estojo vazio valer. [upbeat, encouraging voice] Agora é a sua vez, com a fila. O plano tem três passos: pôr os separadores, listar algumas e contar sem listar. [engaging, energetic, conversational voice] São quatro peças iguais e três caixas. [curious] Antes de montar, aposte: quatro peças iguais em três caixas, vazia vale. Comparado a três elevado a quatro, oitenta e um, dá menos, exatamente ou mais? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** 4 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição. Rever: “No vídeo: cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila.”
2. **Agora outro caso:** Agora 3 peças e 5 posições. Monte uma fila com os 2 separadores. Rever: “No vídeo: escolher os lugares dos dois separadores conta as filas sem listar.”

**Verificação da apostila:** Distribua 6 peças idênticas em três caixas identificadas, permitindo caixas vazias. Quantas distribuições há? Referência para quem acompanha: Estrelas e duas barras: C(8,2)=28.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
