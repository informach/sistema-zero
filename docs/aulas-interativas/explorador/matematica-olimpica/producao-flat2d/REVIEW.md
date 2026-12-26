# Review pedagógico · Matemática do Explorador

Curso **Detetives dos números e das formas** (Explorador, 7 e 8 anos, 2º e 3º anos), 18 aulas, revisado em 22/12/2026 contra as [Diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), a [Descoberta guiada](../../../../aulas-interativas-tecnico/DESCOBERTA-GUIADA.md), o [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), a [especificação do roteiro](../../../../aulas-interativas-tecnico/ESPEC-ROTEIRO.md), o Guia de Perfis Pedagógicos (Explorador e parte comum) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). Cada achado traz a evidência e a correção feita. A correção está na fonte: [`explorador_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/explorador_video/__init__.py) (a fala e a folha do storyboard, frase a frase), o gerador [`gerar_conteudo.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py) (`--faixa explorador`), o [`didatica.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/didatica.py), o [`faca-voce-explorador.ts`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-explorador.ts) e o Rever do jogo em `packages/core/src/activity-games/explorador/x1-aulas.ts` a `x4-aulas.ts`.

## O curso inteiro

### 1. Os vídeos não tinham situação, personagem nem vez de quem assiste

**Evidência.** Nenhuma das 101 falas citava o Dedé ou a Debinha. 70 delas passavam o controle do player para quem assiste: “Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue.”. Os exemplos abriam com cinco fórmulas fixas, cada uma repetida 13 vezes: “Eu mostro uma maneira de começar. Acompanhe as marcas do desenho.”, “Vamos completar uma parte juntos. Antes de ouvir a resposta, mostre o próximo passo.”, “A pergunta mudou. Diga o que ficou igual e escolha onde começar.”, “Use o modelo se precisar.” e “Tente mostrar sua estratégia neste novo caso.”. O Guia, para o Explorador, pede relacionar palavra, imagem e ação, “Pergunte o que espera que aconteça e compare a previsão ao resultado visível” e não exige “Fazer um projeto completo apenas seguindo um vídeo sem pausas”.

**Correção.** Todo clipe abre numa situação do mundo de 7 e 8 anos, com o Dedé ou a Debinha: figurinhas, jogo de cartas, escada do prédio, bandeirinhas da festa junina, régua quebrada, cordas de pular, mapa do tesouro no quintal, sorveteria, pesquisa na família, banca de feira, gangorra, padaria do bairro, casa de bonecas, barra de chocolate, trem de bloquinhos, cofrinho, meias no escuro, bilhete secreto, garagens de carrinhos, cestinha da bicicleta, desenho animado, aniversário e cercadinho do coelho. A pausa é da edição, não do player: cada pergunta tem uma pausa de 3 s, a imagem para e a Helena espera. São 102 pausas no curso, no mínimo duas por clipe, e todo clipe termina num gesto ou numa fala de quem assiste (mostrar nos dedos, passar o dedo no ar, bater palmas no ritmo, fazer a balança com os braços, medir com o palmo, explicar em voz alta). O `conferir.py` confere cada pausa e que o último momento de cada clipe é uma.

### 2. Clipes demais, e repetidos

**Evidência.** As aulas 1 a 13 tinham sete vídeos cada: a teoria, cinco exemplos resolvidos e o erro comum. Os cinco exemplos de cada aula saíam de um a três modelos de problema com os números trocados; em 7 das 13 aulas era o mesmo modelo cinco vezes (aula 9: cinco vezes “um número escondido”; aula 7: cinco vezes “símbolos e molduras”; aula 13: cinco vezes “peças em caixas”). Os modelos também se repetiam entre aulas: os exemplos e o Rever da aula 12 eram os da aula 2 (“começa em 5 e aumenta de 3 em 3”), e os das aulas 6 e 10 eram os mesmos trajetos. No total, 101 clipes e 7.043 palavras, cerca de 49 minutos só de fala, sem nenhuma pausa de verdade. Para 7 e 8 anos, o Guia lista como limite “Guardar muitos parâmetros na cabeça” e pede “Se precisa de muitas lembranças: reduza o número de etapas ativas”.

**Correção.** Cada aula ficou com o que o Faça você usa: nas aulas 1 a 13, o clipe 1 (a ideia do momento 1), o clipe 2 (a ideia do momento 2, terminando no caso do momento 1), o Faça você e o clipe 3 (“Olho no engano”, que fecha a aula); nas aulas 14 a 18, os clipes 1 e 2 e o Faça você. São 49 clipes, cerca de 5.100 palavras e 41 minutos já com as pausas. Os ids que ficaram são os de antes (`video-N-ideia`, `video-N-ideia-1`, `video-N-conferir`, `video-N-aplicar` e as seções `ideia`, `ideia-1`, `conferir`, `aplicar`). Os quatro exemplos que saíram de cada aula 1 a 13 (`video-N-ideia-2` a `video-N-ideia-5`, 52 ao todo) estão no `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo de aposentado. Isso foi conferido antes: nenhum deles tem vídeo gravado (a homologação de staging registra `readyVideos: 0` e as aulas não publicadas), nenhum teste ou outro manifesto usa esses ids, e o importador do Admin já tira do rascunho o bloco importado que sai do manifesto.

### 3. Várias ideias empilhadas no mesmo clipe

**Evidência.** O primeiro vídeo de cada aula era a teoria inteira. O da aula 1 juntava pares, contar sem repetir, conservação, dezena, “Três grupos de dez e duas soltas são trinta e duas” e a escolha entre juntar, retirar e comparar. O da aula 16 juntava metro e centímetro, quilo e grama, copo de medida e recipiente alto. O da aula 17 juntava semana, mês, fevereiro, hora e meia hora. O da aula 15 juntava multiplicação, divisão e resto.

**Correção.** Uma ideia por clipe, e cada ideia é a que um momento do Faça você pede. O que nenhum momento usa saiu do vídeo e continua no resumo editorial (`teoria` do `curso-editorial.json`) e na apostila.

### 4. Linguagem e contas fora da faixa

**Evidência.** 21 clipes usavam a multiplicação como conta pronta (“5 vezes 100 mais 3 vezes 10 mais 2 é igual a 532”, “4 vezes 3 é igual a 12 unidades quadradas”, “5 mais 3 vezes 3 é 14”). As instruções eram de adulto: “Relacione cada algarismo ao valor da posição que ocupa”, “Mostre o que os dois lados representam e preserve a equivalência”, “Leia categorias, unidade e escala antes de comparar números”, “Diferencie cubos, faces e vistas”, “Marque a superfície contada e explique a unidade quadrada”. O Guia diz para não exigir “Domínio de tabuada, plano cartesiano, números negativos ou terminologia técnica”, pede “Usar marcas concretas antes de mostrar contadores numéricos” e “Separar entender a regra do jogo de calcular mentalmente”.

**Correção.** As contas viraram contagens com o objeto à vista: de pacote em pacote (“cem, cento e dez, cento e vinte”), de três em três nas bandeirinhas, de linha em linha no chocolate, de cem em cem até mil na cestinha. As palavras são as de quem tem 7 anos: pacote de dez, caixa de cem, casa da esquerda, pulo e espacinho, bloco que volta, camada, pedaço que falta, balança reta e torta, riscos e bolinhas, caso mais azarado, apelido de um número. Os números dos casos do vídeo são pequenos e diferentes dos do jogo. O `conferir.py` recusa “vezes” seguido de número, “dividido por” e “pause o vídeo”.

### 5. O vídeo dava a resposta do Faça você

**Evidência.** O momento 1 do jogo “repete um exemplo com pausa do vídeo” (comentário do catálogo), e o vídeo resolvia esse exemplo em voz alta: 532 na aula 1, 14 na aula 2, 20 cubinhos na aula 3, 3 na aula 4, 3 cm na aula 5, 6 passos na aula 6, 15 pares na aula 7, 11 frutas na aula 8, 7 caixas na aula 15, 350 g na aula 16, 75 minutos na aula 17, contorno 14 na aula 18. Os 18 Rever do momento 1 repetiam o caso com o resultado (“No vídeo: 5 centenas, 3 dezenas e 2 unidades. 5 vezes 100, mais 3 vezes 10, mais 2: 532.”). O contrato de produção diz: “Nunca mostrar a resposta do Faça você”.

**Correção.** A ideia é ensinada e respondida numa situação diferente do jogo; o clipe 2 termina no caso do momento 1, no visual do próprio jogo, parado na pergunta (“Tem cinco placas, três barras e dois cubinhos, e os cartões dois, cinco e três. Qual cartão vai para cada casa?”). O momento 2 é um caso novo que o vídeo não mostra. Os 36 Rever citam uma frase dita nos vídeos da aula, nunca o resultado (“No vídeo: cada placa vale cem, cada barra vale dez e cada cubinho vale um.”). O `conferir.py` confere que cada frase do Rever é dita na aula e que ele não traz o número da resposta do momento.

### 6. O Na tela era o mesmo texto nas 101 partes

**Evidência.** Todas as partes tinham “No "‹as primeiras palavras da fala›", apresentar a relação desta parte [na edição: …]”, e as dos exemplos repetiam “Mostrar o enunciado por etapas… reservar a solução para a retomada após a pausa”. Nada dizia o que aparece, quando, nem onde a imagem para.

**Correção.** O Na tela de cada parte tem de 6 a 10 citações literais da fala, cada uma com o que aparece naquele momento. O storyboard de cada aula detalha plano, atuação, o que fica parado, a função e as pausas, e o `cenas.json` leva o mesmo para o EdiSVG (870 âncoras). A fala e a folha nascem juntas no mesmo segmento da fonte, então a âncora não descola da fala.

### 7. Tom de instrução, uma voz só e o erro lido como manual

**Evidência.** As 101 falas tinham uma única tag, `[engaging, energetic, conversational voice]`, no começo. Os 13 vídeos do erro comum abriam com uma frase nominal escrita para adulto, lida como se fosse fala: “Somar os números escritos sem descobrir o que cada número representa.”, “Multiplicar automaticamente sem conferir se todas as combinações são permitidas.”, “Contar n saltos do primeiro ao enésimo termo, quando existem n menos 1, ou usar resto zero como primeira posição.”. Nas aulas 14 a 18, o erro registrado era o mesmo para as cinco: “Conferir domínio, unidade, condições e a validade da transformação usada.”.

**Correção.** Conversa com conectores (então, por isso, mas, agora), o porquê junto de cada resultado, chamados pontuais (“Olha só”, “Repare”) e a direção de voz por intenção: `[upbeat, welcoming voice]` na abertura, `[curious]` nas perguntas, `[confident, clear, unhurried voice]` nas contagens, `[pleased, lively voice]` no resultado, `[thoughtful]` quando o personagem erra, `[reassuring, encouraging voice]` na explicação do engano e `[upbeat, encouraging voice]` no convite. O erro comum virou uma cena: o Dedé ou a Debinha erram do jeito que uma criança de 7 anos erra (somar pacotes com soltas, contar só o que vê, ler o número do fim da régua, somar camisetas com bermudas, contar as bolinhas do caminho, achar que deu certo é certeza), quem assiste descobre na pausa e a Helena explica sem julgar, como pede o Guia: “reconhecer que errar oferece informação”.

### 8. O roteiro não descrevia a aula que existe na plataforma

**Evidência.** O roteiro terminava em “Verificação formativa” e “Experiência ou aplicação breve”, mas a aula real tem o jogo Faça você do catálogo `AULAS_EXPLORADOR`, com dois momentos, antes do vídeo do erro. O clipe 2 das aulas 14 a 18 terminava em “Quando terminar, clique em Concluir aula.”, mas a parte seguinte é o Faça você. 26 falas mandavam “tente outro caso na biblioteca” no meio da aula. Os títulos das partes não batiam com o conteúdo (“Dobro, metade e grupos” mostrava centenas; “Horas e dias” mostrava uma fita na régua; “Dinheiro de brincadeira” falava de uma tarefa), e 31 partes tinham um de três títulos genéricos (“A ideia que organiza a solução”, “Uma escolha sua”, “Um exemplo para conferir”). O objetivo era o mesmo molde em 13 aulas (“Explicar e aplicar ‹título›, conferindo condições e resultado.”) e a mesma frase nas outras 5. O apresentador estava “A definir pela direção: Helena ou Júlio”, e o Como ensinar saía com “Participacao” e “Formaderegistro”.

**Correção.** Cada roteiro tem a seção Faça você no lugar real (antes do vídeo 3 nas aulas 1 a 13, no fim nas 14 a 18), com o pedido e o Rever dos dois momentos, lidos do manifesto. Cada clipe termina na ação real da plataforma: “Agora clique em Próxima parte.” ou “Para descobrir, clique em Próxima parte.” antes do jogo e “Quando terminar, clique em Concluir aula.” no vídeo que fecha a aula. Cada aula tem um objetivo observável próprio e cada parte um título próprio (são os que aparecem em Partes da aula). O cabeçalho diz que a Helena conduz, que Dedé e Debinha atuam sem voz e que o Zappy não entra no vídeo, e liga o storyboard. O catálogo comum registra Helena, e os rótulos do Como ensinar saem certos.

### Coesão, eficácia e eficiência

A progressão do curso continua e ficou mais clara: quantidade e valor da casa (1), sequências (2), vistas e camadas (3), barras (4), medida (5), posição e direção (6), combinações (7), gráficos (8), balança (9), caminhos (10), área (11), figuras que crescem (12), certeza e pior caso (13), códigos (14), grupos com sobra (15), unidades de massa (16), tempo (17) e a melhor escolha (18). As retomadas agora são de propósito: a balança da aula 9 volta no código da aula 14, os pulos da aula 2 voltam nos saltos da aula 12, a mesma unidade da aula 5 volta nos quilos da aula 16 e a casa de partida da aula 6 volta no calendário da aula 17. O vídeo prepara exatamente o que o jogo pede, na mesma ordem, e o “Como no vídeo” é de fato o caso em que o vídeo parou. O vídeo do engano, depois do jogo, é a observação que o Guia pede para esta faixa: “Pedir que a criança mude uma sequência já compreendida, antecipe o resultado e corrija uma troca de ordem”.

O interesse vem da situação e do personagem, não de efeito: 12 analogias desenhadas do dia a dia (nota e moedas, dedos da mão, fila de pessoas, barra de carregar do videogame, elevador, combinar roupa, gangorra, trem, sofá, apelido, passeio de carro, real e centavos), o Dedé e a Debinha errando e descobrindo, e um gesto de quem assiste em cada clipe. A duração média é de 50 s por clipe, entre 40 e 76 s.

O que fica como estava, de propósito: os jogos do Faça você (mecânicas, números e respostas, aprovados no canvas de 17/12/2026), a apostila e as bibliotecas. Os títulos das aulas também ficam, porque a apostila, os módulos e a publicação de staging usam os mesmos.

### Rodada das vozes (22/12/2026): o Zappy, o Dedé e a Debinha com voz própria

**Decisão.** Nos vídeos flat 2D, o Zappy, o Dedé e a Debinha falam com a própria voz em todas as faixas, não só na Faísca ([contrato](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md), seções Elenco, Zappy e A abertura do curso). Antes, aqui, o Zappy não aparecia no vídeo e a Helena contava o que o Dedé ou a Debinha diziam ou pensavam.

**Correção.** O Zappy entra em 8 clipes de 8 das 18 aulas, um por aula no máximo (1-ideia, 2-ideia, 3-ideia-1, 5-ideia, 6-ideia-1, 11-ideia, 15-ideia, 16-aplicar): na abertura do curso (“Detetive de números também usa lupa?”) e onde a cena precisa dele, com a pergunta que a criança faria, uma surpresa ou o engano comum que a cena desfaz, sem tirar sarro de ninguém. A Helena responde pelo nome (“Boa pergunta, Zappy!”, “Boa tentativa, Zappy.”, “Calma, Zappy:”), sem repetir; ele nunca dá a resposta, nunca diz se algo está certo, nunca fala na pausa nem no palco do jogo. A abertura segue o contrato: a Helena se apresenta com o título do curso, o Zappy fala, as três coisas do curso aparecem em desenho, como as aulas funcionam e “Vamos começar?”. O Dedé ou a Debinha, na versão criança (7 e 8 anos), dizem uma frase curta com a própria voz, de até dez palavras, em 16 clipes de 16 aulas, um por aula no máximo (1-conferir, 2-conferir, 3-conferir, 5-conferir, 6-conferir, 7-conferir, 8-conferir, 9-conferir, 10-conferir, 11-conferir, 12-conferir, 13-conferir, 14-aplicar, 16-ideia, 17-aplicar, 18-aplicar), nunca no clipe do Zappy, na abertura nem na pausa: no engano do clipe 3, o Dedé diz a conta dele (“Quatro e três são sete: sete balas!”), e a cena mostra por que não vale. Nunca é a resposta do vídeo nem do Faça você. Onde a Helena contava o que a criança disse (“o Dedé disse…”, “ela pensou…”), a frase passou a ser da criança e a narração saiu, sem a Helena repetir. A Helena continua gravando o clipe inteiro, com as frases, para dar o tempo, e a montagem troca cada uma pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `dede-videos` e `debinha-videos`). Nenhum `rever` do jogo mudou. A lista com a função de cada fala está no [README](README.md#onde-o-zappy-o-dedé-e-a-debinha-falam).

**Conferência.** As regras comuns estão no `zappy_no_video.py` (`conferir_zappy`, `conferir_criancas`) e no novo [`vozes_no_video.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/vozes_no_video.py) (a Helena responde ao Zappy pelo nome, o Zappy fora da pausa e do palco do jogo, um clipe por aula para cada voz, a abertura do curso); o Explorador não tem `checar.py`: o `conferir.py` roda o `vozes_no_video.py` na fonte, e o `conferir.py` confere o `cenas.json` e os lotes de voz. O tom de cada frase no lote de voz é a pergunta (`[curious]`) ou a alegria (`[pleased, lively voice]`), a não ser onde a fonte pede outro (`tom`, da lista da casa, no evento do `cenas.json`): `[thoughtful]` na objeção ou no desânimo, `[confident, clear, unhurried voice]` na aposta, no plano ou na afirmação de adolescente. Um clipe com voz ganha 10 s no teto de tempo (`VOZ_S`), e a abertura, 35 s. Antes de gravar o curso, ouvir um teste da voz do Dedé e da Debinha na idade da faixa: se soar como adulto imitando criança, a frase volta para a narração da Helena.

### O conteúdo do ano: de 18 para 32 aulas (24/12/2026)

**Direção.** O programa da olimpíada e as habilidades da BNCC do ano da criança mandam no conteúdo; o Guia orienta o jeito de ensinar ([Diretrizes](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md)). E a plataforma é digital: tudo o que a criança faz precisa caber na tela.

**Evidência.** As 18 aulas ensinavam os jeitos de pensar, mas deixavam de fora boa parte do que cai na prova e do que a BNCC pede no 2º e no 3º ano: números até o milhar, reta e estimativa, conta com troca, tabuada, repartir, terça a décima parte, planificação, figuras congruentes, espelho, relógio digital, capacidade, chance e pesquisa com dados. O próprio alinhamento listava isso como “fora destas 18 aulas”.

**Correção.** Quatorze aulas novas (19 a 32), com 29 clipes e 28 momentos. As regras do item 4 (sem “vezes” e sem conta pronta) continuam nas aulas 1 a 18, que preparam a ideia com objetos; a palavra, o sinal e a conta entram nas aulas 21 a 24, sempre depois da cena e um por vez. Seis aulas ganharam um terceiro momento, “Agora crie o seu”, para o que a BNCC pede com o verbo **elaborar** ou **construir**: a planta de um quarto (6), contas diferentes com o mesmo resultado (9), um caminho com pontos de referência (10) e problemas inventados para uma conta de menos, uma de vezes e uma de repartir (21, 22 e 23). O vídeo de cada uma ganhou um trecho que ensina a ideia antes.

**Na tela, não no papel.** A primeira versão propunha desenhar a planta e escrever o problema no caderno. Isso saiu. A criança monta a planta com peças, escolhe os pedaços da história e ouve o próprio problema. O servidor aceita toda resposta que cumpre a regra.

## Aula a aula

**Aula 1 · Contar, comparar e transformar quantidades.** Problema: seis ideias no primeiro vídeo, duas vezes o mesmo problema de centenas com “5 vezes 100”, e o vídeo resolvia o 532 do jogo. Correção: clipe 1, as figurinhas do Dedé em pacotes de dez e caixa de cem (cada algarismo fica embaixo do que conta); clipe 2, o jogo de cartas com as mesmas cartas (a casa da esquerda vale mais), parado no material e nos cartões 2, 5 e 3; clipe 3, o Dedé soma quatro pacotes com três balas e diz sete.

**Aula 2 · Blocos repetidos e sequências que crescem.** Problema: os cinco exemplos eram o mesmo (“começa em 5 e aumenta de 3 em 3”) e davam o 14 do jogo. Correção: clipe 1, a Debinha sobe a escada de dois em dois (entre quatro números cabem três pulos, como os dedos da mão); clipe 2, as bandeirinhas da festa junina (a azul fecha cada bloco de três), parado no sapo no 5; clipe 3, o Dedé acha que o bloco tem duas contas porque são dois tipos.

**Aula 3 · Reconhecer formas em qualquer posição.** Problema: o vídeo falava de quadrado girado e o jogo é de camadas e colunas de cubinhos; o 20 do jogo era dito no vídeo. Correção: o objetivo passou a ser o do jogo; clipe 1, o muro de bloquinhos do Dedé visto de cima (a fila escondida, as camadas); clipe 2, as torres da Debinha (cada torre tem a sua altura), parado no bloco de duas camadas; clipe 3, o Dedé conta sete num cubo de oito. O título ficou (apostila e staging).

**Aula 4 · Desenhar a relação que importa.** Problema: “6 mais um número escondido” e “Todos os cartões triangulares” no mesmo bloco de exemplos, e o 3 do jogo dito no vídeo. Correção: clipe 1, os adesivos da Debinha (o pedaço que falta, como a barrinha do videogame); clipe 2, os potes de bolinhas do Dedé (tirar as soltas e repartir), parado no trilho de 8; clipe 3, o Dedé desenha barras bonitas e iguais para “três a mais”.

**Aula 5 · O que uma medida realmente conta.** Problema: régua, peso, horas, dinheiro e unidade no mesmo bloco; títulos trocados; o 3 cm do jogo no vídeo. Correção: clipe 1, a régua quebrada do Dedé (conte os espaços, como no elevador); clipe 2, as cordas de pular (2 m e 150 cm na mesma unidade), parado na fita do 5 ao 8; clipe 3, o Dedé acha que a mesa cresceu porque o palmo dele é menor.

**Aula 6 · Localizar, girar e mudar de perspectiva.** Problema: os exemplos eram os da aula 10 e davam os 6 passos do jogo. Correção: clipe 1, o mapa do tesouro no piso do quintal (um passo por quadradinho); clipe 2, a Debinha dançando de frente para nós (a direita dela fica do lado contrário da nossa), parado na malha com a estrela; clipe 3, o Dedé e a Debinha frente a frente, cada um com a sua direita.

**Aula 7 · Contar com organização.** Problema: cinco vezes “símbolos e molduras” e “5 vezes 3 é igual a 15”, a resposta do jogo. Correção: clipe 1, a sorveteria (um sabor de cada vez, linha por linha, como combinar roupa); clipe 2, os lanches do Dedé com uma combinação proibida, parado na tabela de 5 por 3; clipe 3, o Dedé soma três camisetas com duas bermudas.

**Aula 8 · Ler dados antes de calcular.** Problema: “frequências”, “categorias” e “escala”, e o 11 do jogo no vídeo. Correção: clipe 1, a pesquisa do bicho favorito (leia o nome de cada barra); clipe 2, a vovó responde e só a barra do gato muda, parado nas barras de frutas; clipe 3, o Dedé soma a linha “todas as frutas” com as outras.

**Aula 9 · Igualdades que se mantêm.** Problema: cinco vezes “um número escondido”, sem balança. Correção: clipe 1, os melões e as laranjas na balança da feira (a gangorra); clipe 2, as caixinhas da Debinha (tirar o mesmo dos dois lados), parado nos 2 grandes e 6 pequenas; clipe 3, o Dedé lê a balança torta como igual.

**Aula 10 · Caminhos possíveis, curtos e permitidos.** Problema: os mesmos trajetos da aula 6 e o 4 do jogo no vídeo. Correção: clipe 1, a padaria do bairro (a curva não deixa mais longe); clipe 2, todos os caminhos da Debinha até a praça, guardados numa galeria, parado na malha de pontos; clipe 3, o Dedé conta as bolinhas em vez dos riscos.

**Aula 11 · Compor sem perder a geometria.** Problema: área, contorno, dobradura e vistas no mesmo bloco, e “4 vezes 3 é igual a 12 unidades quadradas”. Correção: clipe 1, o piso da casa de bonecas (girar a peça, as três conferências); clipe 2, a barra de chocolate (linha por linha, o pedaço comido), parado no retângulo e nas três peças; clipe 3, a peça quadrada de quatro que não cabe no buraco comprido de quatro.

**Aula 12 · Padrões em números, tabelas e desenhos.** Problema: os exemplos e o Rever eram os da aula 2. Correção: clipe 1, o trem da Debinha (pintar de laranja o que chega, o trem que ganha vagões); clipe 2, o cofrinho do Dedé (contar saltos sem desenhar tudo), parado nas figuras do jogo; clipe 3, o Dedé confunde o número da figura com a quantidade de peças.

**Aula 13 · Garantir exige olhar o pior caso.** Problema: cinco vezes “peças em caixas”, com a conclusão do jogo dita antes. Correção: clipe 1, quatro bolas em três caixas (o sofá de três lugares); clipe 2, as meias no escuro (o caso mais azarado), parado nas 5 caixas e 6 peças; clipe 3, o Dedé acha que duas meias garantem o par porque deu certo uma vez.

**Aula 14 · Códigos e números escondidos.** Problema: a teoria já resolvia estrela e lua do momento 2, e o clipe 2 resolvia o momento 1 e mandava concluir a aula antes do jogo. Correção: clipe 1, o bilhete secreto do Dedé (um desenho vale sempre o mesmo número, como um apelido); clipe 2, as pistas da Debinha (comece pela mais simples), parado na balança das duas peças iguais.

**Aula 15 · Escolher e conferir as quatro operações.** Problema: multiplicação, divisão e resto num vídeo só, e o 7 do jogo no outro. Correção: clipe 1, os carrinhos nas garagens (a sobra também precisa de lugar, como no passeio de carro); clipe 2, os adesivos nos envelopes (a pergunta decide o que fazer com a sobra), parado nas 31 peças. O título ficou.

**Aula 16 · Comprimento, massa e capacidade: a unidade importa.** Problema: três grandezas num vídeo e os 350 g do jogo no outro. Correção: clipe 1, o feijão e o arroz na feira (um quilo são mil gramas, como um real e cem centavos); clipe 2, a cestinha da bicicleta (completar até o limite, de cem em cem), parado na caixa de 6 kg.

**Aula 17 · Semanas, meses e intervalos de tempo.** Problema: calendário, meses, fevereiro e relógio num vídeo, e os 75 minutos do jogo no outro. Correção: clipe 1, o desenho animado das duas e quarenta e cinco (ande até a hora cheia e conte o resto); clipe 2, os dias até o aniversário da Debinha (a casa de partida não conta), parado na linha do tempo das 9h45.

**Aula 18 · Como saber que não existe uma escolha melhor.** Problema: o vídeo listava os retângulos e os contornos do jogo (26, 16 e 14). Correção: clipe 1, o cercadinho do coelho com seis placas (testar todas antes de escolher); clipe 2, o Dedé para na primeira escolha que funcionou (guardar cada escolha numa tabela), parado nos 12 quadradinhos.

**Aula 19 · Números até o milhar.** O zero na casa vazia e a comparação pela casa maior. O Zappy olha o algarismo do fim, e a cena mostra por que ele não decide.

**Aula 20 · A reta dos números e a conta de cabeça.** Saltos grandes e pequenos, para a frente e para trás; depois, a centena mais perto.

**Aula 21 · Somar e tirar com troca.** Dez unidades viram uma dezena; para tirar, uma dezena se abre. A conta de mais confere a de menos. No fim, a criança inventa um problema de compra.

**Aula 22 · Vezes e a tabuada.** Vezes conta grupos iguais, e trocar a ordem não muda o total. A tabuada aparece como contagem aos saltos, não como lista para decorar.

**Aula 23 · Repartir, metade, dobro e triplo.** Repartir igual, com ou sem sobra, e a diferença entre dividir ao meio e juntar dois iguais.

**Aula 24 · Metade, terça, quarta, quinta e décima parte.** Só pedaços iguais têm esses nomes. Depois, a parte de uma coleção, que ninguém precisa cortar.

**Aula 25 · Sólidos e a caixa aberta.** O que rola, o que escorrega e o que tem ponta; depois, a caixa aberta de cada sólido.

**Aula 26 · Figuras planas e figuras congruentes.** Contar lados sem se enganar com a posição; congruente é a figura que encaixa certinho em cima da outra.

**Aula 27 · Espelho, dobra e deslize.** A figura do outro lado da linha e os furos do papel dobrado, uma história que se resolve na tela.

**Aula 28 · Horas, minutos e segundos.** Os dois ponteiros, o relógio digital e quanto falta para uma hora.

**Aula 29 · Litro, quilo e metro.** Quanto cabe em 1 litro, o quilo, o miligrama no rótulo e as medidas do milímetro ao metro.

**Aula 30 · Vai sair? A chance.** Mais chance não é certeza. Pouco provável, muito provável e improvável ficam entre o impossível e o certo.

**Aula 31 · A pesquisa da turma.** Da pergunta ao gráfico e do gráfico à resposta, com os votos na tela; depois, a tabela de dupla entrada e a maior frequência.

**Aula 32 · Pistas, pares e verdade.** A pista que resolve um lugar sozinha, par e ímpar em filas, e quem fala a verdade. É a aula que junta os raciocínios da prova.

## Adequação à faixa: o que o jogo ainda pede

Os jogos não mudaram nesta revisão. Três momentos 1 usam números do alto do 3º ano, que o vídeo prepara com números pequenos mas o jogo mantém: 5.650 g para 6 kg (aula 16), 9h45 mais 90 minutos (aula 17) e 31 peças em caixas de 5 (aula 15). Estão dentro da BNCC do 3º ano (números até a unidade de milhar, intervalos de tempo com relógio), mas são o ponto a observar no ensaio com crianças de 7 anos, como pede o Guia: “Usar o tamanho de número adequado ao repertório observado”.

## O que fica para depois desta revisão

- **Staging.** O curso publicado em staging ainda tem os sete vídeos por aula, os títulos de parte, os objetivos e o Rever antigos. Valem depois de importar os 32 manifestos no Admin (a prévia lista os 52 vídeos aposentados pelo `retireBlockKeys`; os ids que ficaram não mudaram) e de o core com o Rever novo subir no deploy.
- **Voz e pausas.** Gerar a voz da Helena com o `.elevenlabs.txt` de cada aula, ouvir, e conferir na montagem as pausas de 3 s e o tempo das contagens (o storyboard estima pela fala).
- **Acervo.** Desenhar o que o [README](README.md) lista como faltando (as poses, que são as mesmas da Faísca, a vista de costas do Dedé e da Debinha, os cenários, os objetos, os figurinos e os 32 palcos do jogo) e montar a aula 4 como piloto.
- **Ensaio.** Acompanhar a aula piloto com três crianças da faixa, como pede a proposta: o que já sabem, as pausas, para onde vai a atenção, o Faça você, o vídeo do engano depois do jogo e uma pergunta de transferência. Teste automatizado não comprova compreensão infantil.
- **Apostila.** Cobre as aulas 1 a 18. A apostila não foi regerada: as páginas “Veja o raciocínio” continuam com os exemplos antigos (com “vezes”), e a verificação de algumas aulas está acima da faixa (combinações com C(6,2) nas aulas 6 e 10, mediana na aula 8, 435 cm contra 4 m na aula 5). Corrigir exige revisar `bancos.py` e `didatica.py` e regerar a apostila com o gerador completo.
- **Módulos.** Os títulos dos módulos são o título da primeira aula de cada grupo de quatro (“Garantir exige olhar o pior caso” agrupa pior caso, códigos, grupos com sobra e unidades). Trocar pede mudar o `modulos.md`, o `catalogo-staging.json` e os módulos publicados em staging juntos.
- **Matriz de cobertura.** A `matriz-de-cobertura.csv` e o campo `experiencia` do `curso-editorial.json` continuam com a descrição antiga; a regeneração completa (`gerar_conteudo.py` sem opção) é a que reescreve a matriz de todas as faixas.

## Revisão do Faça você (22/12/2026)

A régua da Faísca (`docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`) nos 36 momentos, na medida de 7 e 8 anos. Dados em `packages/core/src/activity-games/explorador/x1-aulas.ts` a `x4-aulas.ts`.

- **Pedidos.** Uma ação por vez, sem o dado que a tela já mostra nem a fala do convite do vídeo, todos com até 76 caracteres (cabem em duas linhas no tablet; antes, 3/1 e 13/2 iam a três). Ex.: "O bloco tem duas camadas. Em cada uma há 2 filas de 5 cubinhos. Quantos cubinhos tem uma camada?" → "Quantos cubinhos tem uma camada do bloco?"; "Guarde as 31 peças. Cabem 5 em cada caixa. Toque numa caixa para encher." → "Toque nas caixas até guardar todas as peças."; "Agora sem peças: forme o maior número com 0, 4 e 5." → "Agora sem material. Forme o maior número com estes três cartões."
- **Dicas e retornos.** Dizem o que olhar, não a conta: "Olhe onde fica o quadrado: 3, 6, 9. O 30 também é de 3 em 3." → "Olhe o número em cima de cada figura que fecha um bloco. Que conta eles seguem?"; "Some as três colunas: 4, 5 e 6." → "Conte cada coluna de baixo para cima. Depois junte as três."; o porquê da estrela ("O 30 fecha o 10º bloco") e a fala do segundo passo ("Os quadrados estão nas posições 3, 6 e 9") deixaram de dizer a figura.
- **Falas fixas das mecânicas** (só o Explorador usa `aula_exp_*`): o "o 4 rende mais nas dezenas" (`x1.ts`), o "são duas camadas" e o "Reparta o 8" (`x1.ts`, `x1-barras.tsx`), o "2 peças valem 10" (`x4.ts`), o "um grande e três pequenas" e o "2 caixas contra 8" (`x2-balanca.tsx`) e o "a direita dele fica do outro lado" (`x2.ts`) perguntavam já respondendo; agora pedem para olhar. O pedido do Dedé de costas ficou numa frase curta, e o balão do acerto mais o novo pedido cabe em duas linhas.
- **Tela.** As quatro cartas da aula 3, momento 2, passavam da borda do quadro: `CartasX1` ganhou `fonte` e `folga` opcionais (sem os campos, como antes). Conferido no `serve.ts` do community-kids, 1024 × 768 e 900 × 640: os 36 momentos com o balão em até duas linhas, nada vaza nem rola dentro do quadro.

## Revisão de 24/12/2026

Leitura do curso inteiro com o Guia (Explorador), o [contrato das aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e o que ficou decidido na Faísca.

- **O clipe 2 lembra o clipe 1.** Uma frase curta liga as duas partes nas 18 aulas.
- **Pausa de brincar.** Em 25 pausas a Helena e a criança em cena fazem o gesto junto com quem assiste: dedos, balança com os braços, caminho no ar. O `conferir.py` recusa gesto na pausa de descobrir.
- **A resposta aparece na cena.** Só a do Faça você fica aberta, e o último clipe antes dele passa a vez com a primeira ação.
- **Atividade.** Na aula 3, o nome "as colunas" cabia mal no botão; na aula 5, o "cm" saía da régua; na aula 16, o peso encostava na borda do saco. Os três foram corrigidos e conferidos na tela.
- **Continua para observar com crianças de 7 anos:** os números do alto do 3º ano nas aulas 15, 16 e 17.

## Full review de 24/12/2026: BNCC, OBMEP Mirim e Canguru, item por item

A pergunta desta vez foi se cada habilidade do 2º e do 3º ano é **ensinada e feita** pela criança, e não só citada, e se os tipos de questão da OBMEP Mirim 1 e do Canguru P aparecem. Valeu também o que ficou decidido na Faísca: a criança faz tudo sozinha, na tela, e cada momento da atividade tem o que o vídeo prometeu.

**Faltava, e entrou**

| Aula | O que faltava | O que mudou |
| --- | --- | --- |
| 4 | Ordem numa fila, comum no Canguru | Desafio: em que lugar a Debinha fica depois de passar três |
| 7 | Quantias que dá para formar com três cédulas | Desafio: quais preços dá para pagar sem troco |
| 11 | A palavra área (EF03MA21) | O nome entra no vídeo depois da contagem |
| 12 | Fila que diminui e número que falta no meio (EF02MA09, EF02MA11, EF03MA10) | Frase no vídeo e desafio 40, 36, 32, ?, 24 |
| 13 | O jogo pedia 13 peças para uma ideia que cabe em 9 | Números menores, com o mesmo raciocínio |
| 14 | Achar dois preços a partir de duas compras | Desafio com as duas pistas |
| 15 | Só havia a sobra que pede mais uma caixa | O segundo momento pergunta quantas ficam **cheias** |
| 16 | Quilo e grama com mais de um quilo | Dois quilos viram dois mil gramas |
| 17 | Dias da semana, meses e datas (EF02MA18) | Um clipe novo, "A volta da semana e os meses", e dois desafios |
| 19 | O zero no meio do número e a passagem do 199 para o 200 | Desafio: montar mil trezentos e cinco |
| 20 | Conta de cabeça pelo número redondo (EF03MA05) | Desafio: 45 mais 19, saltando 20 e voltando 1 |
| 22 | A tabuada do 3 e do 4 (EF02MA07, EF03MA07) | As duas entram no vídeo, e a criança monta 4 grupos de 3 |
| 23 | O triplo e a divisão com sobra (EF02MA08, EF03MA08) | O triplo vira um momento; os dezesseis biscoitos mostram a sobra |
| 25 | A caixa aberta de mais de um sólido (EF03MA14) | Três planificações, cada uma com o seu sólido |
| 26 | O nome vértice (EF03MA15) | Entra depois de contar os cantos |
| 28 | A hora em que algo começou (EF03MA22) | Desafio: voltar o relógio 50 minutos |
| 29 | Escolher o instrumento de medida (EF03MA17) | Desafio: trena, balança ou relógio |
| 31 | Ler também a coluna menos votada | Entra no vídeo |
| 32 | Quadro de linhas e colunas e placas em que só uma é verdadeira | Dois desafios |

**Onde está cada número.** São 79 clipes e 83 momentos de atividade. Os terceiros e quartos momentos se chamam "Agora um desafio" e "Mais um desafio": quem começa agora chega a eles depois de dois momentos com o mesmo assunto.

**Só na tela.** Nenhuma fala, dica ou atividade pede papel, tampinha ou objeto de casa. O recado para a família também sugere voltar ao jogo.

**Simulados.** As questões acima das aulas 19 a 32 continuam sendo 14. Cada uma aponta para a aula que a criança pode rever.

**O que falta gravar.** O clipe `video-17-ideia-1` e as falas que mudaram nas aulas 11, 12, 13, 16, 17, 19, 22, 23, 25, 26, 28, 29 e 31. Os vídeos deste curso ainda não foram produzidos, então nada se perde.
