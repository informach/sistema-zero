# Aula 20 · Dependência, condicionamento e equiprobabilidade

**Objetivo observável:** Montar a tabela dos casos igualmente prováveis de duas moedas e de dois dados, calcular pela contagem a chance de ao menos uma cara (pelo contrário, nenhuma cara) e a de uma soma, e decidir quando resultados listados têm a mesma chance e quando duas chances podem ser multiplicadas.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-20.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois chutes no simulado

**Clipe:** `video-20-ideia`

**Na tela:** No "No simulado do Enem, o tempo acabou e o Dedé chutou duas questões de cinco alternativas.", sala da 2ª série; Dedé de uniforme diante da folha de respostas com duas questões em branco; o relógio da sala no fim da prova; Debinha na carteira ao lado. Helena à esquerda. No "Ou você acerta alguma, ou nenhuma: aposto em meio a meio.", Debinha fala, virada para o Dedé; no quadro branco aparece a conjectura dela: “acertar alguma ou nenhuma: 1/2?”; nada mais se mexe. No "Dois resultados possíveis querem dizer duas chances iguais?", pausa de 3 s: nada se mexe; a conjectura parada, com o ponto de interrogação. No "Na tabela, cada linha é a letra marcada na primeira questão, e cada coluna, a da segunda: vinte e cinco casas, todas com a mesma chance quando o chute é ao acaso.", tabela 5 × 5 com as letras A a E nas linhas (1ª questão) e nas colunas (2ª questão); a linha e a coluna da letra certa acesas; embaixo, 5 × 5 = 25. No "Sem acerto, sobram quatro letras erradas em cada questão: dezesseis casas.", as 16 casas sem acerto ficam cinza, num quadrado 4 × 4; as 9 restantes ganham contorno verde; embaixo, 9/25. No "P de A é a chance do evento A, e A barra é o contrário dele.", embaixo da tabela: P(A) = 1 − P(Ā); sob P(A), “pelo menos um acerto”; sob Ā, “nenhum acerto”; as duas regiões da tabela se juntam no quadrado inteiro; ao lado, 1 − (4/5)ⁿ, com “n questões chutadas” sob o n. No "Ponha à prova no quadro: a chance de nenhum acerto é sempre o produto das chances de erro.", o quadro de fronteira, com as três áreas fixas; na área Afirmação: “Nenhum acerto = (chance de errar) × (chance de errar)”. No "Nas questões do Dedé, confirma: quatro quintos vezes quatro quintos.", na área Casos: “chutes separados: 4/5 × 4/5” com um visto; “mesma letra, mesma resposta certa: 4/5” com um X vermelho. No "A condição que salva: chutes independentes, em que saber um não muda a chance do outro.", na área Condição: “chutes independentes”, com contorno verde. No "Escreva, em forma de conta, a chance de pelo menos um acerto em três chutes independentes.", pausa de 3 s: volta à tabela, à notação e ao quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No simulado do Enem, o tempo acabou e o Dedé chutou duas questões de cinco alternativas. [confident, clear, unhurried voice] Ou você acerta alguma, ou nenhuma: aposto em meio a meio. [curious] Dois resultados possíveis querem dizer duas chances iguais? [short pause] [confident, clear, unhurried voice] Na tabela, cada linha é a letra marcada na primeira questão, e cada coluna, a da segunda: vinte e cinco casas, todas com a mesma chance quando o chute é ao acaso. Sem acerto, sobram quatro letras erradas em cada questão: dezesseis casas. Só nove têm pelo menos um acerto, menos da metade. P de A é a chance do evento A, e A barra é o contrário dele. Os casos com pelo menos um acerto e os casos sem nenhum acerto dividem a tabela inteira. Então P de A é um menos P de A barra, e com n questões, um menos quatro quintos elevado a n. [thoughtful] Ponha à prova no quadro: a chance de nenhum acerto é sempre o produto das chances de erro. [engaging, energetic, conversational voice] Nas questões do Dedé, confirma: quatro quintos vezes quatro quintos. Mas se as duas questões têm a mesma resposta certa e ele marca a mesma letra nas duas, nenhum acerto tem chance quatro quintos. [pleased, lively voice] A condição que salva: chutes independentes, em que saber um não muda a chance do outro. [upbeat, encouraging voice] Escreva, em forma de conta, a chance de pelo menos um acerto em três chutes independentes. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A tabela ou a árvore do primeiro dado

**Clipe:** `video-20-ideia-1`

**Na tela:** No "No jogo de RPG que o Dedé está fazendo no Estúdio, o ataque soma dois dados de quatro faces.", quarto do Dedé; no monitor, o jogo com dois dados de quatro faces na tela de ataque; Dedé no teclado, Debinha ao lado com o caderno. Helena à esquerda. No "O Dedé fez a tabela de pares ordenados: dezesseis casas, e a soma cinco ocupa quatro delas, um e quatro, dois e três, três e dois, quatro e um.", na metade esquerda, a tabela 4 × 4 do Dedé (1º dado nas linhas, 2º nas colunas) com a soma em cada casa; as quatro casas da soma 5 acesas. No "A Debinha condicionou no primeiro dado.", na metade direita, na mesma altura, a árvore da Debinha: quatro ramos do 1º dado (1/4 cada) e, em cada um, o ramo do 2º dado = 5 − i (1/4); embaixo, P(B | A) = P(A ∩ B) / P(A), com “B sabendo que A aconteceu” sob a barra e “se P(A) ≠ 0” ao lado. No "Cada ramo vale um quarto vezes um quarto, e são quatro ramos: um quarto, o mesmo da tabela.", nos quatro ramos, 1/4 × 1/4; embaixo, 4 × 1/16 = 1/4, igual ao 4/16 da tabela. No "O que a tabela mostra que a árvore esconde, e o que a árvore alcança que a tabela não alcança?", pausa de 3 s: as duas metades paradas. No "A tabela mostra todos os casos de uma vez.", embaixo da tabela, “mostra todos os casos; casas com a mesma chance”; embaixo da árvore, “vale com dependência”, com contorno verde; um baralho com uma carta tirada ao lado da árvore. No "Agora é a sua vez.", fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os casos”, “Tirar sem cara”, “A chance”. No "São duas moedas.", visual do jogo: as duas moedas e a tabela 2 × 2 vazia, com cara e coroa nas linhas e nas colunas. No "Antes de jogar, aposte: ao menos uma cara em duas moedas, a chance passa de um meio?", pausa de 3 s: a tabela continua vazia.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo de RPG que o Dedé está fazendo no Estúdio, o ataque soma dois dados de quatro faces. A dupla quer a chance de a soma dar cinco. [engaging, energetic, conversational voice] O Dedé fez a tabela de pares ordenados: dezesseis casas, e a soma cinco ocupa quatro delas, um e quatro, dois e três, três e dois, quatro e um. A Debinha condicionou no primeiro dado. Se o primeiro deu i, a soma cinco pede o segundo igual a cinco menos i. P de B dado A, a chance de B sabendo que A aconteceu, é P de A e B dividido por P de A, se P de A não é zero. [confident, clear, unhurried voice] Cada ramo vale um quarto vezes um quarto, e são quatro ramos: um quarto, o mesmo da tabela. [curious] O que a tabela mostra que a árvore esconde, e o que a árvore alcança que a tabela não alcança? [short pause] [pleased, lively voice] A tabela mostra todos os casos de uma vez. A tabela de pares só vale quando cada casa tem a mesma chance. A árvore vale também quando o segundo sorteio depende do primeiro, como tirar duas cartas sem devolver. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os casos, tirar sem cara e a chance. [engaging, energetic, conversational voice] São duas moedas. Cada face da primeira testa as duas faces da segunda. [curious] Antes de jogar, aposte: ao menos uma cara em duas moedas, a chance passa de um meio? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª. Rever: “No vídeo: os casos com pelo menos um acerto e os casos sem nenhum acerto dividem a tabela inteira.”
2. **Agora outro caso:** Agora dois dados. Toque num número do 1º dado: a linha ganha as somas. Rever: “No vídeo: a tabela de pares só vale quando cada casa tem a mesma chance.”

**Verificação da apostila:** Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara? Referência para quem acompanha: O contrário é nenhuma cara, com chance 1/4. Logo, 1−1/4=3/4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o quarto da viagem

**Clipe:** `video-20-conferir`

**Na tela:** No "Na viagem de formatura, cada pessoa sorteia um dos três quartos do hotel.", bancada de projeto; na tela do notebook, a planta do hotel com os quartos A, B e C; Dedé escrevendo no quadro branco, Debinha ao lado. Helena à esquerda. No "Linha um: cada um sorteia entre três quartos.", a prova em linhas do Dedé: “1. Cada um sorteia entre 3 quartos.” “2. P(cair no A) = 1/3.” “3. As chances se multiplicam.” “4. P(os dois no A) = 1/3 × 1/3 = 1/9. Vale sempre.”. No "Procure um sorteio do hotel em que a conclusão falha.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Se o quarto A tem só uma vaga sobrando, quem sorteia depois não cai mais nele, e a chance dos dois juntos é zero.", na planta, o quarto A com uma cama só livre; a linha 3 ganha um contorno laranja; ao lado, “1 vaga: P(os dois no A) = 0”. No "A condição que faltou é a independência.", embaixo da prova: P(A ∩ B) = P(A) · P(B | A); sob P(B | A), “a chance do segundo depois do primeiro”; ao lado, “independentes: P(B | A) = P(B)”. No "O Dedé reescreveu a linha três: a chance do segundo é a que sobra depois do primeiro sorteio.", a linha 3 riscada e, ao lado, “3. P(2º no A) depois do 1º no A: contar as vagas que sobram.”. No "Enuncie em voz alta a condição para multiplicar as chances de dois sorteios.", pausa de 3 s: a cena parada na prova reescrita e na notação.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na viagem de formatura, cada pessoa sorteia um dos três quartos do hotel. O Dedé e a Debinha querem cair juntos no quarto A, e o Dedé escreveu um argumento em linhas. [confident, clear, unhurried voice] Linha um: cada um sorteia entre três quartos. Linha dois: a chance de cada um cair no A é um terço. Linha três: as chances se multiplicam. Linha quatro: os dois no A, um terço vezes um terço, um nono. Vale sempre. [curious] Procure um sorteio do hotel em que a conclusão falha. [short pause] [reassuring, encouraging voice] Se o quarto A tem só uma vaga sobrando, quem sorteia depois não cai mais nele, e a chance dos dois juntos é zero. A linha três usou, sem dizer, que o primeiro sorteio não muda o segundo. [confident, clear, unhurried voice] A condição que faltou é a independência. Em geral, P de A e B é P de A vezes P de B dado A. O produto simples vale quando o primeiro resultado não muda as chances do segundo, como com vagas de sobra. [pleased, lively voice] O Dedé reescreveu a linha três: a chance do segundo é a que sobra depois do primeiro sorteio. [upbeat, encouraging voice] Enuncie em voz alta a condição para multiplicar as chances de dois sorteios. [short pause] Quando terminar, clique em Concluir aula.
```
