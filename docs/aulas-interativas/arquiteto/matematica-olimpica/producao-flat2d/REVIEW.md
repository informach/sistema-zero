# Review pedagógico · Matemática do Arquiteto

Curso **A arquitetura de uma boa solução** (Arquiteto, 13 e 14 anos, 8º e 9º anos; OBMEP nível 2, Canguru B no 8º ano e C no 9º ano), 38 aulas, revisado em 22/12/2026 contra as [Diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), a [Descoberta guiada](../../../../aulas-interativas-tecnico/DESCOBERTA-GUIADA.md), o [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), a [especificação do roteiro](../../../../aulas-interativas-tecnico/ESPEC-ROTEIRO.md), o Guia de Perfis Pedagógicos (Arquiteto e parte comum) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias. Cada achado traz a evidência e a correção feita. A correção está na fonte: [`arquiteto_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/__init__.py) (a fala e a folha do storyboard, frase a frase, os figurinos, os cenários e o "No vídeo:" de cada momento do jogo, em `m1.py` a `m6.py`), o gerador [`gerar_conteudo.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py) (`--faixa arquiteto`), o [`faca-voce-arquiteto.ts`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-arquiteto.ts) e o jogo no core: `AULAS_ARQUITETO` em `packages/core/src/activity-games/aulas-arquiteto.ts`, com os casos próprios em `explorador/qa1-casos.ts` a `qa6-casos.ts` e o "No vídeo:" em `explorador/rever-do-arquiteto.ts`, copiado da fonte pelo [`rever_no_core.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/rever_no_core.py). Antes de gerar, o [`checar.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/checar.py) confere a fonte contra o jogo; depois, o [`conferir.py`](conferir.py) confere os arquivos gerados. A revisão foi feita por módulos, na [orientação comum](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/ORIENTACAO-DOS-MODULOS.md); as consultas e o retrato de antes estão em [`arquiteto_video/registros/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/README.md).

## O curso inteiro

Os números de antes saem do [`estatisticas_antes.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/estatisticas_antes.py), que lê o `curso-editorial.json` do commit `441778b74c` e o jogo de antes (`AULAS_ARQUITETO_BASE`).

### 1. Os vídeos não tinham situação, personagem nem vez de quem assiste

**Evidência.** Nenhuma das 186 falas citava o Dedé ou a Debinha. 110 passavam o controle do player para quem assiste (“Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue.”), 91 repetiam “Pause para tentar. Ao continuar, confira:” e 16 “Pause para preparar sua ideia.”. Os exemplos abriam com cinco fórmulas fixas: “Escolha uma representação e diga o que ela ajuda a enxergar.” (38 vezes), “Declare as condições e confira os fundamentos usados neste exemplo.”, “Antes de conferir, procure uma segunda maneira de começar.”, “Considere uma alteração e pergunte se o método continua válido.” e “Construa uma justificativa verificável antes de consultar a referência.” (22 vezes cada). As 22 falas do erro comum terminavam em “Na biblioteca, você vai reencontrar essa ideia com apoios diferentes.”. Era leitura de manual, sem situação de quem tem 13 ou 14 anos. O Guia, para o Arquiteto, pede “Comparar métodos pelo que cada um torna visível e pelas condições de validade”, “registrar hipótese e justificar uma exclusão” e “Argumento verificável, contraexemplo quando cabível e revisão de uma solução”, e põe entre os limites “Domínio automático de raciocínio formal em temas desconhecidos” e “Leitura de material técnico extenso sem apoio de vocabulário e exemplos”.

**Correção.** Todo clipe abre numa situação do 8º e 9º anos com o Dedé ou a Debinha na versão Arquiteto (o grêmio, o interclasse, o treino da olimpíada, o jogo que o Dedé desenvolve no Estúdio, o canal, a banda, a feira de ciências, a viagem de formatura, a horta comunitária, a cantina), com uma hipótese posta à prova no quadro de investigação (34 clipes) e duas estratégias comparadas pelo que cada uma mostra e pelas condições em que vale. A pausa é da edição, não do player: cada pergunta, previsão ou pedido de justificativa tem uma pausa de 3 s, a imagem para e a Helena espera. São 204 pausas no curso, no mínimo duas por clipe, e todo clipe termina na vez de quem assiste. O tom é de adolescente, sem infantilizar: poses contidas, humor da situação e discordância respeitosa.

### 2. Clipes demais, repetidos, de outras aulas e de anos iniciais

**Evidência.** As aulas 1 a 22 tinham sete vídeos cada (a teoria, cinco exemplos resolvidos e o erro comum) e as 23 a 38, dois (a teoria e “Um exemplo para conferir”): 186 clipes e 19.882 palavras, cerca de 138 minutos de fala corrida, sem nenhuma pausa de verdade. Os exemplos repetiam o mesmo molde e traziam casos dos anos iniciais para quem está no 8º e 9º anos (aula 1: “Lia tem 4 pacotes com 10 figurinhas”, “Numa árvore havia 14 passarinhos”, “Qual é o dobro de 8?”, “6 mais um número escondido é igual a 10”), e 37 falas jogavam álgebra pronta, sem o significado dos símbolos (“Se a menor é x, 3x menos 4 é igual a x mais 4, então x é igual a 4”).

**Correção.** Cada aula ficou com o que o Faça você usa: nas aulas 1 a 22, o clipe 1 (a ideia do momento 1), o clipe 2 (a ideia do momento 2, com duas estratégias comparadas, terminando no caso do momento 1 e na previsão do jogo), o Faça você e o clipe 3 (“Revisão com critério”, que fecha a aula); nas aulas 23 a 38, os clipes 1 e 2 e o Faça você. São 98 clipes e 19.770 palavras; com as pausas, cerca de 147 minutos (de 64 a 110 s por clipe, média de 90 s; 4,5 minutos de vídeo por aula nas aulas 1 a 22 e 3,1 nas 23 a 38). O `checar.py` recusa clipe acima de 110 s. Os ids que ficaram são os de antes (`video-N-ideia`, `video-N-ideia-1`, `video-N-conferir`, `video-N-aplicar`). Os quatro exemplos que saíram de cada aula 1 a 22 (`video-N-ideia-2` a `video-N-ideia-5`, 88 ao todo) estão no `retireBlockKeys` do manifesto, para a reimportação no Admin tirá-los do rascunho com o rótulo de aposentado. Isso foi conferido antes: nenhum deles tem vídeo gravado (a homologação de staging, `publicacao-staging.json`, registra `readyVideos: 0` nas 38 aulas, todas com `published: false`), nenhum teste ou outro manifesto usa esses ids, e o importador do Admin já tira do rascunho o bloco importado que sai do manifesto.

**Eficiência para 13 e 14 anos.** O tempo total ficou quase igual (de 138 minutos de fala corrida para 147 com 204 pausas, que somam 10 minutos de vez de quem assiste), como pediu a direção: o tempo é o necessário para o conteúdo. O que mudou foi o uso dele: a metade dos clipes, uma ideia por clipe, nada de exemplo repetido nem de caso dos anos iniciais, e o tempo que sobrou vai para o que o Arquiteto pede a mais que o Inventor: a notação algébrica com o significado de cada símbolo, a comparação de dois métodos pelas condições de validade, o contraexemplo e a revisão de uma solução escrita em linhas.

### 3. Notação e conteúdo da faixa

**Evidência.** A álgebra aparecia pronta ou decorada (“Somando as equações, duas vezes o maior é 12”, “V é igual a Ab vezes h/3”, “(n menos 2) vezes 180 graus” dita como regra), e em várias aulas o conteúdo do vídeo nem era o do jogo (a aula 26, “Sinais, frações e operações com significado”, falava de sinais e o jogo é o das barras de soma e diferença; a aula 6, “Fatores, primos, representações e relações”, juntava primos, MDC, MMC e potências, e o jogo é o primeiro encontro de dois sinais).

**Correção.** A notação do 8º e 9º anos entra com o significado de cada símbolo, dito em voz e escrito embaixo do objeto, uma representação nova por vez: 100a + 10b + c, n = 5q + 2 e a = b × q + r com 0 ≤ r < b, 2k e 2k + 1, a equação e o sistema de soma e diferença ligados às barras e conferidos no problema original, a regra de uma função como entrada e saída com tabela, expressão e gráfico, o MMC pela decomposição em primos, percentuais sucessivos pelo fator, semelhança com a área multiplicada pelo quadrado do fator, Pitágoras pelas áreas dos quadrados, (n − 2) × 180° só depois de os triângulos aparecerem, a pirâmide como um terço do prisma descoberto e não decorado, a probabilidade de eventos dependentes pela urna que muda, a união de conjuntos com a interseção contada uma vez, (a + b)(c + d) ligado aos quatro pedaços do retângulo. Nada de fórmula como prova: o Guia diz “Não tratar o uso de uma fórmula memorizada como prova de compreensão”. Todo número da fala está por extenso, para a voz; o `checar.py` recusa algarismo, travessão, “criança”, “aperte”, “pause o vídeo”, “vamos investigar” e o Zappy na fala.

### 4. O vídeo dava a resposta do Faça você, e o jogo repetia o caso de outras faixas

**Evidência.** Em 24 aulas o vídeo dizia, em algarismos, um resultado do momento 1 do jogo (aula 6: 36; aula 12: 6000 e 60; aula 16: 576 e 24; aula 17: 540; aula 31: 1260; aula 33: 6000 e 350; aula 37: 200, 60, 100, 30 e 390). O “No vídeo:” do jogo trazia algarismos em 37 aulas, quase sempre a resposta (“O maior é 430.”, “Um terço dessas é 2; sobram 4.”, “Na posição 23 fica o círculo.”), e citava frases de vídeos do Inventor que o Arquiteto não tem. 61 dos 76 momentos do jogo repetiam, com os mesmos números, o caso do Construtor ou do Inventor (0, 3 e 4; a barra de 12; a posição 23; 1125 ÷ 7; 4006 − 1756; consulta `registros/repetidos.ts --base`), e o momento 2 da aula 21 repetia a ideia e o cartão do Construtor 12; a aula 10 usava soma 7 e diferença 3, os números das barras do Inventor 8. O contrato de produção diz: “Nunca mostrar a resposta do Faça você”.

**Correção.** A ideia é ensinada e respondida numa situação diferente do jogo; o clipe 2 termina no caso do momento 1, no visual do próprio jogo, parado na previsão que o jogo pede logo depois. O momento 2 é um caso novo que o vídeo não mostra. Os 76 “No vídeo:” citam uma frase dita nos dois vídeos que vêm antes do jogo, nunca o resultado. 68 momentos ganharam caso próprio do Arquiteto (tabelas abaixo, por módulo), com o mesmo brinquedo e a mesma ideia, os números escolhidos para não coincidir com nenhuma outra faixa, com outra aula do Arquiteto nem com os números que os vídeos dizem, e a resposta recalculada pela mecânica: a fala do começo, as dicas, o registro com os erros e as falas, a previsão (com a opção certa recalculada) e a revisão da solução do colega (o erro no mesmo passo conceitual do protótipo). O `checar.py` e o `conferir.py` conferem que cada frase do “No vídeo:” é dita nos vídeos antes do jogo, que ele não traz resposta e que o do core é o da fonte, e que nenhum clipe diz uma resposta do jogo de 11 para cima (lidas do catálogo); o `registros/repetidos.ts --falhar` confere que nenhum momento repete o caso de outra faixa nem de outra aula do Arquiteto.

**O Visionário e o Realizador.** Eles partem dos protótipos do Arquiteto. Para não mudarem sem a revisão deles, o core tem agora dois catálogos: `AULAS_ARQUITETO_BASE` (os protótipos de 18/12, de onde o Visionário e o Realizador partem, sem mudança) e `AULAS_ARQUITETO` (o que o curso usa: os protótipos com o caso próprio e o “No vídeo:” do Arquiteto, por `comCasosDoArquiteto` em `explorador/arquiteto-casos.ts`). Conferido: o [`catalogos.ts --comparar`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/catalogos.ts) contra o retrato de antes (`registros/catalogos-antes.json`) mostra que, dos 470 momentos das sete faixas, só os 76 do Arquiteto mudaram; os `faca-voce-visionario.ts` e `faca-voce-realizador.ts --check` passam, e os testes do Visionário, do Realizador, do Inventor e do Construtor que tocam as mecânicas mudadas passam sem mudança (um único teste do Construtor trocou o exemplo de número de lados inválido de 13 para 15).

### 5. Dicas e retornos que entregavam a resposta

**Evidência.** Além do “No vídeo:”, dicas, retornos de resposta errada e falas fixas davam o valor de uma lacuna ainda vazia (aula 10: “Some os dois números da linha marcada: 5 e 2.”; aula 16: “2704 − 400”; aula 18: “Divida 60 em 3 partes iguais”; aula 28: “sobra 1 inteiro”, que respondia a previsão; aula 31: “Use os 7 triângulos: 7 × 180”), e algumas vinham do código da mecânica, igual para todas as faixas (“Só sobra 3: não cabe outro grupo de 4…”, “27: ímpar… Complete: 7 + 9 + 11 = ?” com o cartão mostrando “= 27”, “7 caixas cheias: 7 × 6 = 42”, “Sobram 2. Agora o registro…”, “Empate em x = 4: as duas dão 11”).

**Correção.** Nos casos próprios, as dicas e os retornos apontam o que conferir, sem o número (“Os 25% são do valor novo, não do valor do começo.”); a `explanation` (a festa, depois do acerto) e o cartão certo da revisão continuam dizendo a resposta. As falas fixas das mecânicas ganharam um campo opcional na config, `semAntecipar: true`, ligado só nos momentos do Arquiteto (sem o campo, tudo é como antes): `aula_inv_restos` e `aula_inv_paridade` (`n1.ts`, e o cartão junto da paridade em `n1-paridade.tsx` mostra “= ?” até o registro), `aula_con_guardar`, `aula_con_trocas`, `aula_con_produtos` (`k4.ts`), `aula_con_divisao` (`k5.ts`, e o contador em `k5-divisao.tsx` mostra as tiradas de cada etapa até o registro dos grupos) e `aula_arq_candidatos`, `aula_arq_regras`, `aula_arq_pitagoras` (`q1.ts`, e o pedido do lado em `q1-pitagoras.tsx`). O que fica à vista de propósito é o material que se lê para achar a resposta (o estoque da divisão, o relógio de restos, as fichas do quadro das trocas, a tabela dos pares); as falas que dão a conta de um passo (“Quanto é 8 × 180?”) e não o resultado ficaram. Cada módulo tem um teste que prova as falas novas com o campo e as de antes sem ele.

### 6. A mecânica precisou crescer em dois brinquedos

**Evidência.** Dois brinquedos não tinham número livre: a barra de frações (`aula_con_fracoes`, aula 2) só aceitava 6, 12, 18 e 24 peças, todas de outras faixas, e o polígono (`aula_con_diagonais`, aulas 17 e 31) só de 5 a 12 lados, com 5 a 9 e 12 já usados.

**Correção.** A barra passou a aceitar 30 e 36 peças (múltiplos de 6; a peça fica com 32 e 28 px para caber no quadro de 1152 px; as tesouras ficam só até 24 peças), e a aula 2 usa 30 e 36. O polígono passou a aceitar 13 e 14 lados (o número de cada triângulo fica menor acima de 12 lados, para não encostar), e a aula 17 usa 10 e 11, a 31, 14 e 13. As faixas que já usavam os dois brinquedos ficam iguais (catálogos idênticos, testes de core e de DOM passando). Precisa conferir o desenho num navegador de verdade (lista no fim).

### 7. Na tela genérico, uma voz só e o roteiro desencaixado da aula real

**Evidência.** As 186 partes tinham Na tela genérico (110 “Mostrar o enunciado por etapas, usando exatamente estes dados…” e 76 “Ilustrar as relações e destacar os dados do exemplo…”). A fala não tinha nenhuma direção de voz (o roteiro punha a mesma `[engaging, energetic, conversational voice]` no começo de todas). 50 partes tinham um de três títulos genéricos (“A ideia que organiza a solução” 22 vezes, “Uma escolha sua” 22, “Um exemplo para conferir” 16), o objetivo era um de dois moldes (“Explicar e aplicar ‹título›, conferindo condições e resultado.” em 22 aulas e “Aplicar e justificar a relação apresentada no complemento.” em 16), o erro registrado nas aulas 23 a 38 era o mesmo nas 16, e o roteiro terminava em “Verificação formativa” e “Experiência ou aplicação breve”, sem o Faça você que a aula tem de fato. O clipe 2 das aulas 23 a 38 terminava em “Quando terminar, clique em Concluir aula.”, mas a parte seguinte é o Faça você. O apresentador estava “A definir pela direção: Helena ou Júlio”, o Como ensinar saía com “Participacao”, “Evidencia” e “Formaderegistro”, e o roteiro dizia “O Zappy conduz as instruções da atividade; o avatar docente explica a matéria”.

**Correção.** O Na tela de cada parte cita trechos literais da fala, cada um com o que aparece naquele momento; o storyboard de cada aula detalha plano, atuação, o que fica parado, a função e as pausas, e o `cenas.json` leva o mesmo para o EdiSVG (2.159 âncoras). A fala e a folha nascem juntas no mesmo segmento da fonte. A direção de voz muda por intenção (`[upbeat, welcoming voice]` na abertura, `[curious]` nas perguntas e previsões, `[confident, clear, unhurried voice]` nas contas e na notação, `[thoughtful]` na hipótese e no limite, `[reassuring, encouraging voice]` na explicação do engano, `[upbeat, encouraging voice]` no convite). Cada roteiro tem a seção Faça você no lugar real (antes do vídeo 3 nas aulas 1 a 22, no fim nas 23 a 38), com o pedido e o “No vídeo:” dos dois momentos, lidos do manifesto; cada clipe termina na ação real da plataforma (“Agora clique em Próxima parte.”, “Para descobrir, clique em Próxima parte.” antes do jogo, “Quando terminar, clique em Concluir aula.” no vídeo que fecha a aula). Cada aula tem um objetivo observável próprio, o do jogo, e cada parte um título próprio. O cabeçalho diz que a Helena conduz, que Dedé e Debinha, na versão Arquiteto do acervo, atuam sem voz e que o Zappy não entra no vídeo, e liga o storyboard; o catálogo comum (`catalogo-cursos.json`) registra a Helena.

### 8. A revisão do jogo não tinha modelo no vídeo

**Evidência.** O passo próprio do Arquiteto no jogo, depois do acerto, é revisar a solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Nenhum vídeo mostrava uma solução escrita em linhas nem um critério para conferi-la.

**Correção.** Antes do jogo, algum clipe de cada aula mostra uma solução escrita em linhas numeradas e confere uma delas por um critério (`alvo='solucao-em-linhas'`, em 60 clipes). O clipe 3 das aulas 1 a 22, “Revisão com critério”, é a mesma ação numa situação nova: a solução do Dedé ou da Debinha tem uma linha com a falha que a revisão do jogo mostra, quem assiste acha a linha na pausa, a Helena diz o critério que pega a falha sem julgar e quem errou termina corrigindo. Quem tem a estratégia que generaliza e quem erra alterna entre os dois em cada módulo (tabelas abaixo); a estratégia mais lenta nunca é ridicularizada.

### 9. Personagens e figurino da faixa

**Evidência.** O roteiro pedia “Dedé e Debinha em transição ou versão adolescente adequada a esta faixa” sem dizer qual, e o acervo flat 2D já tem a versão Arquiteto dos dois (`dede-arquiteto`, `debinha-arquiteto`), com rig. A [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md) pede, para o Arquiteto, “Versões adolescentes reconhecíveis, em situações de investigação e comparação de estratégias”.

**Correção.** Todos os clipes usam a versão Arquiteto, com o figurino do acervo (moletom azul-marinho com capuz, jeans e tênis vermelho no Dedé; cardigã rosa sobre blusa creme, jeans e tênis claro na Debinha) e, por função, o uniforme do 9º ano e a roupa de time. O cabelo, os óculos e a cor-assinatura nunca mudam. O [README](README.md) lista os figurinos, as poses e os cenários que faltam desenhar.

### Coesão, eficácia e engajamento

O fio do curso ficou explícito: em cada aula, uma hipótese é posta à prova, dois métodos são comparados pelo que mostram e pelas condições em que valem, e uma solução é revisada com critério; é o que o jogo pede logo depois, na mesma ordem e com o mesmo plano, e o “Como no vídeo” do jogo é de fato o caso em que o vídeo parou. Os brinquedos que voltam no curso voltam com caso novo e um degrau acima: as barras de soma e diferença da aula 9 (a equação conferida no problema) voltam na 26 como o sistema das duas condições somadas; os polígonos da aula 17 (a soma dos ângulos pela decomposição) voltam na 31 com mais lados e com (n − 2) × 180° escrito depois do significado; e a aula 14, que pede a soma dos quadrados na malha, avisa que a aula dezesseis explica por que ela funciona. O interesse vem da situação, da previsão e da comparação de estratégias, não de efeito.

O que fica como estava, de propósito: as mecânicas dos jogos (a não ser o que está nas seções 5 e 6), a apostila e as bibliotecas. Os títulos das aulas também ficam, porque a apostila, os módulos e a publicação de staging usam os mesmos; em várias aulas o título promete mais do que o jogo faz (listadas nos módulos), e o objetivo novo diz o que a aula faz.

<!-- módulos: o registros/juntar_review.py escreveu daqui até o fim dos módulos, a partir das revisões de cada módulo -->

### Rodada das vozes (22/12/2026): o Zappy, o Dedé e a Debinha com voz própria

**Decisão.** Nos vídeos flat 2D, o Zappy, o Dedé e a Debinha falam com a própria voz em todas as faixas, não só na Faísca ([contrato](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md), seções Elenco, Zappy e A abertura do curso). Antes, aqui, o Zappy não aparecia no vídeo e a Helena contava o que o Dedé ou a Debinha diziam ou pensavam.

**Correção.** O Zappy entra em 18 clipes de 18 das 38 aulas, um por aula no máximo (1-ideia, 3-ideia-1, 4-ideia-1, 5-ideia-1, 8-ideia-1, 10-ideia, 14-ideia-1, 16-conferir, 18-ideia, 19-ideia, 21-ideia-1, 23-ideia, 25-aplicar, 30-aplicar, 31-ideia, 35-aplicar, 36-ideia, 37-ideia): na abertura do curso (“Então o meu trabalho é tentar derrubar cada plano?”) e onde a cena precisa dele, como parceiro de teste ou contraponto, com humor breve: propõe o caso de fronteira ou tenta o engano comum. A Helena responde pelo nome (“Boa pergunta, Zappy!”, “Boa tentativa, Zappy.”, “Calma, Zappy:”), sem repetir; ele nunca dá a resposta, nunca diz se algo está certo, nunca fala na pausa nem no palco do jogo. A abertura segue o contrato: a Helena se apresenta com o título do curso, o Zappy fala, as três coisas do curso aparecem em desenho, como as aulas funcionam e “Vamos começar?”. O Dedé ou a Debinha, na versão Arquiteto (13 e 14 anos), dizem uma frase curta com a própria voz, de até catorze palavras, em 33 clipes de 33 aulas, um por aula no máximo (1-ideia-1, 2-conferir, 3-conferir, 4-ideia, 5-ideia, 7-ideia, 8-ideia, 9-ideia, 10-ideia-1, 11-ideia, 12-ideia, 13-ideia, 14-ideia, 15-ideia, 16-ideia, 17-ideia, 18-ideia-1, 19-ideia-1, 20-ideia, 21-ideia, 22-ideia, 23-aplicar, 24-ideia, 25-ideia, 26-ideia, 27-ideia, 28-ideia, 29-ideia, 30-ideia, 31-aplicar, 33-ideia, 35-ideia, 38-aplicar), nunca no clipe do Zappy, na abertura nem na pausa: é uma aposta, uma objeção ou um plano que a cena põe à prova (“Vinte quilômetros a pé num passeio da escola, sério?”). Nunca é a resposta do vídeo nem do Faça você. Onde a Helena contava o que a criança disse (“o Dedé disse…”, “ela pensou…”), a frase passou a ser da criança e a narração saiu, sem a Helena repetir. A Helena continua gravando o clipe inteiro, com as frases, para dar o tempo, e a montagem troca cada uma pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `dede-videos` e `debinha-videos`). Nenhum `rever` do jogo mudou. A lista com a função de cada fala está no [README](README.md#onde-o-zappy-o-dedé-e-a-debinha-falam).

**Conferência.** As regras comuns estão no `zappy_no_video.py` (`conferir_zappy`, `conferir_criancas`) e no novo [`vozes_no_video.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/vozes_no_video.py) (a Helena responde ao Zappy pelo nome, o Zappy fora da pausa e do palco do jogo, um clipe por aula para cada voz, a abertura do curso); o `checar.py` roda as regras na fonte, e o `conferir.py` confere o `cenas.json` e os lotes de voz. O tom de cada frase no lote de voz é a pergunta (`[curious]`) ou a alegria (`[pleased, lively voice]`), a não ser onde a fonte pede outro (`tom`, da lista da casa, no evento do `cenas.json`): `[thoughtful]` na objeção ou no desânimo, `[confident, clear, unhurried voice]` na aposta, no plano ou na afirmação de adolescente. Um clipe com voz ganha 10 s no teto de tempo (`VOZ_S`), e a abertura, 35 s. Antes de gravar o curso, ouvir um teste da voz do Dedé e da Debinha na idade da faixa: se soar como adulto imitando adolescente, a frase volta para a narração da Helena.

## Aula a aula

### Módulo 1 · aulas 1 a 4

`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m1.py`. Casos do jogo:
`packages/core/src/activity-games/explorador/qa1-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-1.test.ts`,
`packages/member-shell/tests/aulas-arquiteto-casos-1.test.ts` e `tests/fixtures/aulas-arquiteto-casos-1-dom.fixture.tsx`.

**Aula 1 · Contar, comparar e transformar quantidades.** Problema: sete clipes que empilhavam fileiras que enganam, correspondência, dezena, “Juntar, retirar, comparar e completar são perguntas diferentes”, dobro e metade, com exemplos de anos iniciais (“Um número tem 5 centenas, 3 dezenas e 2 unidades”, “Lia tem 4 pacotes com 10 figurinhas”), algarismos e “Pause o vídeo” na fala e o Zappy conduzindo; a parte 5 resolvia o próprio jogo (“Forme o maior número de três algarismos usando uma vez cada um: 0, 3, 4. … A maior ordem recebe 4, depois 3; zero fica na unidade.”) e emendava “Qual é o dobro de 8?”; o jogo repetia o Construtor 1 (0, 3 e 4; 0, 4 e 5) e o Rever dizia “O maior é 430.”. Correção: clipe 1, o Dedé programa o robô da robótica para montar o maior número com quaisquer três cartões: a hipótese passa no teste com três, oito e um, mas um teste não prova; a notação 100a + 10b + c, com o significado de cada letra, e a diferença 90(a − b) ao trocar a com b provam a regra (e 9(b − c) na dezena); o contraexemplo é a regra espelhada para o menor número, que põe o zero na centena (vale a condição “a centena não pode ser zero”). Clipe 2, no treino da olimpíada com quatro, quatro e um: a lista do Dedé (só três números diferentes) contra a notação da Debinha, que mostra que o mesmo algarismo vale cem vezes ele na centena e dez vezes ele na dezena; a solução em três linhas da Debinha é conferida pelo valor da casa; o plano, a fusão para o palco com 0, 5 e 9 e a aposta “em que casa o zero vai ficar?”. Clipe 3, nas rifas do grêmio, o Dedé põe o zero na dezena “porque número redondo é maior” (602 no lugar de 620), o mesmo passo da linha errada da revisão do jogo. Jogo: 0, 5 e 9 (950, com o registro 9 × 100 + 5 × 10 + 0) e 0, 7 e 7 (770: os dois setes valem 700 e 70).

**Aula 2 · Frações com um inteiro de referência.** Problema: o clipe 1 era uma lista de regras (simplificar, somar, multiplicar, dividir, produtos cruzados) sem situação; os exemplos eram divisões de 3º ano (“Uma fita de 30 cm é repartida em seis partes iguais”); a parte 4 resolvia o jogo (“Uma coleção tem 12 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram? … Após usar metade, restam 6. Um terço dessas é 2; sobram 4.”); o jogo repetia o Construtor 4 (12 e 24 peças) e o Rever dizia “Um terço dessas é 2; sobram 4.”. Correção: clipe 1, o treino da olimpíada da Debinha (duas horas, um quarto em revisão, um terço do resto em problemas novos): a hipótese “um terço de cento e vinte” falha no teste com a barra, o resto vira o novo inteiro e a fração da fração entra com significado (1/3 · 3/4 = 1/4 do treino; sobra 2/3 · 3/4 = 1/2), com o limite: a multiplicação só vale quando cada passo diz de qual inteiro é a fração. Clipe 2, a verba da viagem de formatura do 9º ano sobe de oitocentos para mil e duzentos reais: a Debinha refaz em linhas e confere pela reconstrução do total; o Dedé mostra que a fração que sobra não depende do tamanho do começo, e só vale se todos os passos forem frações (uma hospedagem de valor fixo quebra a ideia); o palco com as 30 peças e a aposta “mais ou menos que um quarto da barra?”. Clipe 3, na horta comunitária, a Debinha tira um quinto das setenta mudas e não do resto, e a soma das partes ainda dá setenta: o critério que pega é dizer o inteiro de cada passo e multiplicar de volta. Jogo: 30 peças com o registro inteiro (15, 5, sobram 10, um terço da barra) e 36 peças só com o “sobram” (12), com a previsão “que fração da barra sobra?”; as barras de 30 e 36 entraram na mecânica nesta revisão e nenhuma outra faixa as usa.

**Aula 3 · Do desenho à generalização.** Problema: o clipe 1 falava de regra recursiva, explícita e segundas diferenças, de outra aula; os exemplos eram sequências de 6º ano (“começa em 5 e aumenta sempre de 3 em 3”); as partes 4 e 5 resolviam os dois momentos (“Qual símbolo ocupa a posição 23? … círculo” e a posição 24 com o resto zero), o jogo repetia o Construtor 3 (posições 23 e 30) e o Rever dizia “Na posição 23 fica o círculo.”. Correção: clipe 1, o chefão do jogo do Dedé no Estúdio repete quatro golpes: do desenho dos oito primeiros golpes à notação n = 4q + r (q conta os blocos inteiros, r diz o lugar no bloco seguinte), trinta = 4 · 7 + 2, e o contraexemplo do atalho da última casa (catorze e vinte e quatro terminam em quatro e caem em golpes diferentes). Clipe 2, a playlist da rádio da escola: a contagem de três em três do Dedé contra 33 = 3 · 11 + 0 da Debinha; resto zero quer dizer que a posição fecha um bloco, seja qual for a ordem; a linha 3 da solução dela é conferida com a posição três; o palco com a posição 38 e a aposta “começo, meio ou fim?”. Clipe 3, a ficha de treino de vôlei do Dedé (cinco exercícios): ele conta o dia vinte como o começo de um bloco, o mesmo deslize de fronteira da linha errada da revisão do jogo, e confere com o dia cinco. Jogo: posição 38 = 3 × 12 + 2 (círculo) e posição 42 com o bloco começando no círculo (resto zero: a estrela, e não o quadrado de todas as outras faixas).

**Aula 4 · Contagem em etapas e por casos.** Problema: o clipe 1 juntava soma, produto, árvore, caminhos mínimos e colorações; havia exemplos abaixo da faixa (“Um trajeto tem 2 passos para a direita e 2 para cima. Quantos passos tem? 2 mais 2 é igual a 4”) e acima (C(6,2)), a parte 4 resolvia o momento 1 (“Há 2 símbolos e 5 molduras. Exatamente um par é proibido… 10 pares totais menos um proibido: 9.”) e a parte 7 trazia o momento 2 (“Há 4 símbolos e 4 molduras.”); o jogo repetia o Construtor 9 (2 × 5 e 4 × 4). Correção: clipe 1, a camiseta da formatura (quatro cores, duas estampas, frente ou costas): a hipótese da soma do Dedé cai diante da árvore de dezesseis pontas; o princípio multiplicativo a · b · c com o significado de cada letra; o limite (a estampa branca some na camiseta branca, as escolhas passam a depender umas das outras) e o complemento, com os proibidos também contados por produto (1 · 1 · 2). Clipe 2, o lanche da feira de ciências com dois pares proibidos: os casos da Debinha contra o complemento do Dedé, a linha dois da solução dele conferida pelo critério “cada proibido é uma casa e sai uma vez só”, e quando cada estratégia é mais curta; o palco com 3 símbolos, 4 molduras e o cadeado no coração com o losango, e a aposta “mais de dez permitidos?”. Clipe 3, o plantão de dúvidas da olimpíada: a Debinha tira um horário de cada monitor (quinze menos cinco), o mesmo passo da linha errada da revisão do jogo, e corrige apontando na tabela cada casa que sai. Jogo: 3 × 4 com o coração no losango proibido (12 e 11) e 4 × 5 com a lua no hexágono (19).

### Módulo 2 · aulas 5 a 9

Fonte dos vídeos: `docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m2.py`. Casos do jogo: `packages/core/src/activity-games/explorador/qa2-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-2.test.ts` e `packages/member-shell/tests/aulas-arquiteto-casos-2.test.ts` (com `tests/fixtures/aulas-arquiteto-casos-2-dom.fixture.tsx`). O cenário `horta-comunitaria` (aulas 6, 8 e 9) é o do módulo 1, usado sem redefinir.

**Aula 5 · Garantir exige olhar o pior caso.** Problema: a parte 1 lia uma regra genérica (“são suficientes n vezes k menos um, mais um objeto”), e as partes 2 a 5 repetiam o mesmo exercício com outros números (“Você distribui 6 peças em 5 caixas… Pause o vídeo para preparar sua ideia”, depois 7 peças em 6 caixas), sem situação, sem personagem e com “Pause o vídeo”; o jogo era o do Construtor 15 com os mesmos números (2 caixas e meta 4 → 6 e 7; 4 caixas → 13), e o Rever dizia a conta (“sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro”). Correção: clipe 1, a gincana do grêmio: a hipótese do Dedé (“quatro pulseiras bastam, se vierem azuis”) cai diante do sorteio mais azarado, 3 × 3 + 1 entra com o nome de cada número e vira c × (m − 1) + 1, e a pulseira a menos mostra que o pior caso também prova o mínimo; clipe 2, o baú de gemas do jogo do Dedé: a simulação de cem sorteios do Dedé contra o pior caso da Debinha em linhas (a linha 2 conferida: o pior caso existe?), “Testar muitas vezes mostra o que é comum, não o que é garantido”, parado nas duas caixas e na aposta “pede dez peças, cinco em cada?”; clipe 3, o torneio de xadrez do nono ano: o Dedé escolhe a ordem favorável das inscrições e corrige pelo critério do pior caso. O jogo ganhou caso próprio (2 caixas e meta 5; 3 caixas e a mesma meta).

**Aula 6 · Fatores, primos, representações e relações.** Problema: a parte 1 empilhava primo, MDC, MMC, “o produto do MDC pelo MMC é o produto dos números”, potências e raízes; os exemplos eram de outros assuntos (“Quantos divisores positivos tem 360?”, restos, dígitos) e nenhum mostrava o MMC pela decomposição, que é o título; o jogo era o do Inventor 7 com os mesmos números (12 e 18 s → 36; 16 e 24 s → 48), e o Rever dizia “MMC(12, 18) = 36”. Correção: clipe 1, as luzes da feira de ciências (8 e 12 s): a hipótese do produto do Dedé é um múltiplo comum, mas a lista da Debinha acha o primeiro antes; MMC dito com o significado de cada letra, e o limite (o produto só é o primeiro sem fator comum); clipe 2, as campanhas do grêmio (20 e 30 dias): as listas da Debinha contra a decomposição do Dedé em linhas, com a linha 3 conferida (60 = 20 × 3 = 30 × 2), “cada primo entra com a maior quantidade de vezes que aparece” e a lista que não cabe para 84 e 90; parado nas trilhas de 18 e 24 s e na aposta “antes de um minuto?”; clipe 3, a rega da horta (4 e 10 dias): a Debinha toma o maior por múltiplo do menor e corrige pelos primos. O título ficou.

**Aula 7 · Divisibilidade e o que sobra.** Problema: a parte 1 lia a definição formal (“dividendo igual a divisor vezes quociente mais resto, com resto entre zero e divisor menos um”), critérios de divisibilidade e ciclos numa fala só; a parte 2 resolvia o momento 1 do jogo (“Dividindo 16 por 3… 16 é igual a 3 vezes 5 mais 1”); o jogo era o do Inventor 5 com os mesmos números (16 em grupos de 3; resto 2 por 5 com × 3 + 1), e o Rever trazia a conta. Correção: clipe 1, os parafusos da robótica (53 em kits de 8): o “cinco kits e sobram treze” do Dedé cai porque a sobra passa do divisor; 53 = 8 × 6 + 5 e n = d × q + r com o nome de cada letra e a condição que deixa o resto único; clipe 2, o truque da feira (resto 2 por 5, × 3 + 4): os três testes do Dedé contra a álgebra da Debinha em linhas (n = 5q + 2, 3n + 4 = 15q + 10 = 5(3q + 2)), a linha 2 conferida com q = 1, e o atalho “só o resto importa”; parado nas dezenove peças e na aposta “sobram mais de duas?”; clipe 3, os times do interclasse (44 em times de 6): o Dedé para cedo com sobra 8 e corrige pelo critério r < d.

**Aula 8 · Pares, ímpares e impossibilidades.** Problema: a parte 1 listava regras (“Par com par produz soma par; ímpar com ímpar também…”, paridade em tabuleiros) sem situação; a parte 2 perguntava “Qual é o resto de 15 na divisão por 2?”, abaixo da faixa; o jogo era o do Inventor 6 com os mesmos números (trios 3, 5, 7 e 1, 9, 11; tabuleiro 5×5), e o Rever dizia a conclusão. Correção: clipe 1, a gincana (15 + 21 = 36): a desconfiança da Debinha vira (2a + 1) + (2b + 1) = 2(a + b + 1), com o significado das letras e da bolinha sozinha; clipe 2, o canteiro de 5 por 3 da horta: as três arrumações da Debinha contra o argumento do Dedé em linhas (d placas cobrem 2d quadrados, a linha 2 conferida para qualquer d) e o limite (número par de casas não garante que dá); parado nos cartões 7, 9 e 11 e na aposta “três ímpares podem somar par?”; clipe 3, o treino da olimpíada: a Debinha junta cinco sozinhas em pares e corrige contando as sozinhas.

**Aula 9 · Transformar relações em equações.** Problema: a parte 1 lia a teoria inteira de equações e sistemas; a parte 2 resolvia equações soltas (“Resolva 3x mais 5 é igual a 14”); nada ligava a equação às barras do jogo nem conferia a solução no problema; o jogo era o do Inventor 8 com os mesmos números (soma 7 e diferença 3; soma 8 e diferença 0), e o Rever dizia “O maior é 5”. Correção: clipe 1, a eleição do grêmio (52 votos, 10 a mais): a divisão “metade para cada e depois os dez” do Dedé falha na soma; as barras viram y + (y + 10) = 52, e a solução é conferida nas duas condições; clipe 2, os ingressos do show da Debinha (28 reais, 6 a mais): a tabela do Dedé contra o sistema x + y = 28 e x − y = 6 da Debinha em linhas, com a linha 3 conferida no problema original e o maior como (S + D) ÷ 2; parado nas barras de 27 e 11 e na aposta “passa da metade?”; clipe 3, as cestas do trabalho voluntário (44, 10 a mais): o Dedé toma as duas barras iguais pelo maior e corrige conferindo as duas condições. O título ficou.

### Módulo 3 · aulas 10 a 16

Fonte dos vídeos: `docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m3.py`. Casos do jogo: `packages/core/src/activity-games/explorador/qa3-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-3.test.ts` e `packages/member-shell/tests/aulas-arquiteto-casos-3.test.ts` (com `tests/fixtures/aulas-arquiteto-casos-3-dom.fixture.tsx`). Cenários novos: `centro-de-visitantes-do-parque` (aula 12) e `trilha-do-parque-estadual` (aula 16); o `horta-comunitaria` (aula 11) vem de outro módulo, usado sem redefinir. Nenhum figurino novo.

**Aula 10 · Equações, restrições e soluções que precisam voltar ao início.** Problema: a parte 1 corria por segundo grau, completar quadrados, módulo, inequações, “Equações exponenciais e logarítmicas exigem bases e argumentos admissíveis” (fora do 8º e 9º anos), e os exemplos eram soltos e abaixo da faixa (“Resolva 3x mais 5 é igual a 14”, “Quanto vale 2 elevado a 6?”), com “Pause o vídeo para preparar sua ideia”; nada ligava a equação aos pares candidatos do jogo; o jogo tinha soma 7 e diferença 3 e soma 8 e diferença 0, os números das barras do Inventor 8 e do protótipo da aula 9, e o Rever dizia “Somando, 2 × maior = 10: o maior é 5.”. Correção: clipe 1, as dezoito camisetas da formatura com quatro médias a mais: o “metade mais quatro” do Dedé falha ao voltar ao enunciado; x + y = 18 e x − y = 4 com o significado de cada letra; somar as equações faz o y sumir (2x = 22), a resposta volta às duas condições, e o limite (diferença cinco dá meia camiseta: a conta anda, o problema não tem solução); clipe 2, as cestas do treino de basquete: a soma das equações do Dedé contra a substituição da Debinha (B = D + 2), com a condição de validade (somar só cancela com sinais opostos; com “o dobro” só a substituição serve), a solução em linhas “sete e três somam dez, serve” conferida pelo critério de substituir nas duas condições, parado na tabela dos pares que somam oito e na aposta “quantos pares?”; clipe 3, as caixas de sensores e de cabos da robótica: o Dedé toma o 26 − 8 pelo preço dos sensores e corrige conferindo a diferença.

**Aula 11 · Bases diferentes e porcentagens de trás para frente.** Problema: a parte 1 lia uma lista de regras (“Diferencie diferença de taxas, em pontos percentuais”, misturas, “quantidade inicial conveniente”); as partes 2 e 3 eram contas soltas (“Quanto é 25% de 100?”, “25% de 120”) e o produto de R$ 200 com +10% e −10%, sem situação nem personagem; o jogo era o do Construtor 13 com os mesmos números (200, +20%, −25% → 180; 400 → 360), e o Rever dizia “200 vezes 1,2 vezes 0,75 é igual a 180”. Correção: clipe 1, o ingresso do festival de bandas (50, +20% no segundo lote, −20% na porta): a conta da Debinha em linhas usa a base velha na linha 2; a barra de dez colunas com “20% de B = 20/100 × B”, a barra nova de sessenta e o critério “por cento de quê?”; clipe 2, a camiseta do canal do Dedé (40, +50%, −20%): o passo a passo da Debinha contra os fatores do Dedé (× 1,5 × 0,8 = × 1,2), o fator que vale para qualquer preço do começo e que anda de trás para frente (dividir por 1,2), parado na barra de cem por cento igual a quatrocentos e na aposta “volta a quatrocentos?”; clipe 3, a horta comunitária (80 kg, +25% em abril, −10% em maio em relação a abril): a Debinha tira 10% de março e corrige pela base de abril, conferindo com 80 × 1,25 × 0,9. O título ficou; o “de trás para frente” entra no clipe 2 (o jogo só faz o caminho de ida).

**Aula 12 · Razões, proporcionalidade e situações que não são proporcionais.** Problema: a aula tinha seis partes que repetiam o mesmo molde (“Para cada 5 peças claras há 3 escuras”, depois 6 e 4), a escala do jogo resolvida na parte 4 (“3 vezes 2000 cm é igual a 6000 cm é igual a 60 m”) e outra escala na parte 5, e o caso da área que dobra antecipava a aula 15; o jogo era o do Construtor 14 com os mesmos números (3 cm em 1 : 2000 → 60 m; 1 : 4000 → 120 m), e o Rever dizia a conta do momento 1. Correção: clipe 1, o mapa da trilha da viagem de formatura (1 : 4000, 5 cm): a Debinha conclui vinte quilômetros; a escala como razão (“um centímetro no mapa vale quatro mil centímetros de verdade, na mesma unidade”), o critério da unidade (cem centímetros fazem um metro: duzentos metros), d = c × n com o significado de cada letra e o limite (o tempo de caminhada com subida não é proporcional à distância); clipe 2, dois mapas da viagem (lanchonete a 6 cm em 1 : 2000, mirante a 3 cm em 1 : 6000): o atalho do Dedé (“escala × 3, distância × 3”) contra d = c × n da Debinha, “o atalho só vale se o segmento for o mesmo”, parado no mapa de 1 : 2500 e na aposta “mais ou menos que cem metros?”; clipe 3, a planta da escola para a feira de ciências (1 : 500, 12 cm): o Dedé divide por mil e corrige pela unidade e pelo tamanho do resultado, com a conferência de ida e volta.

**Aula 13 · Ligar tabelas, expressões e gráficos.** Problema: a parte 1 juntava função afim, quadrática, domínio e “taxa”; as partes 2 e 3 eram substituições soltas (“Se f(x) é igual a 2x mais 5, quanto vale f(3)?”); as partes 4 e 5 resolviam o jogo (“2x mais 2 é igual a x mais 7; x é igual a 5”) e a parábola da parte 6 (“o menor valor de (x menos 4) ao quadrado mais 3”) ficava fora da faixa; o jogo, de mecânica própria, tinha os números que o Visionário 7 e o Realizador 35 herdam, e o Rever dizia “x = 5. As duas saídas valem 12.”. Correção: clipe 1, os dois planos de celular (10 + 2 por giga e 16 + 1 por giga): a hipótese do Dedé (“o meu é sempre mais barato”) vira f(x) = 2x + 10 e g(x) = x + 16 com entrada e saída nomeadas; a tabela mostra a distância caindo um por passo, o empate em seis gigas (vinte e dois reais) e o contraexemplo de sete gigas; a expressão confirma (tirar x dos dois lados), e no gráfico “a resposta é a entrada, e não a saída”; clipe 2, a campanha de doações (12 + 3 por semana contra 20 + 1): uma solução em linhas conclui “sempre terá mais” com dois casos; a tabela da Debinha (o contraexemplo) contra a distância do Dedé (oito, caindo dois por semana), que vale para quaisquer números e diz quando nunca há empate; parado na coluna x = 0 (f = 3, g = 7) e na aposta “f alcança g?”; clipe 3, os dois aplicativos de transporte (5 + 3 por km e 9 + 2 por km): a Debinha responde “17 km” e corrige pela unidade de cada número e pela substituição.

**Aula 14 · Pontos e movimentos no plano.** Problema: a parte 1 lia par ordenado, translação, reflexão e distância numa fala só; as partes 2 e 3 eram translações de uma linha (“O ponto (5,3) anda três unidades para a direita”), abaixo da faixa; as partes 4 e 5 resolviam a distância do jogo com Pitágoras antes da aula 16 (“Pitágoras: raiz de 144 mais 256 é igual a 20”); o jogo era o do Inventor 10 com os mesmos números (B = (12, 16), cada quadrado 4 → 20; (24, 32) → 40), também os do Visionário 17 e do Realizador 43, e o Rever dava a conta. Correção: clipe 1, o robô do jogo do Dedé no Estúdio (B = (8, 6)): o par ordenado como endereço (x anda, y sobe; trocar a ordem dá outro ponto), a solução da Debinha em linhas confunde o caminho em degraus (catorze) com a distância, e os quadrados construídos sobre os lados (64 + 36 = 100 = 10 × 10) mostram a reta, com o aviso de que a aula 16 explica por que a soma vale; clipe 2, a fase dois do jogo (cada quadrado vale dois metros, B = (16, 12)): as contas do Dedé com quadrados contra o fator da Debinha (os dois lados vezes dois, a reta vezes dois), com a condição (os dois lados pelo mesmo número) e o que as contas mostram (os quadrados ficam quatro vezes maiores, a reta só dobra); parado na malha de cinco em cinco com B = (20, 15) e na aposta “menor que vinte mais quinze?”; clipe 3, a maquete da rampa de skate (4, 3, 5 ampliada quatro vezes): o Dedé multiplica a rampa por dezesseis e corrige pela desigualdade (a rampa não passa da soma dos lados) e pelos quadrados.

**Aula 15 · Mesma forma, medidas que mudam por fatores.** Problema: as partes 2 e 3 eram “Uma figura tem um lado de 5 cm e é ampliada por fator 3”, de um passo; as partes 4 e 5 resolviam o jogo (“A razão das áreas é 2 ao quadrado é igual a 4; área é igual a 24”, depois a área 9 → 36); a parte 1 lia volume por k³ e critérios de semelhança de triângulos; o jogo, de mecânica própria, tinha retornos que davam a conta pronta (“São 4 cópias de 6.”, “Veja: 2 cópias cobrem só metade.”), e o Rever dizia “razão 2, área do menor 6 … área 24”. Correção: clipe 1, o logotipo do grêmio ampliado três vezes para o banner da festa junina: a conta da tinta do Dedé em linhas (“a tinta cresce como o lado”), os lados correspondentes ligados pela mesma razão k (também girados), nove cópias cobrindo o grande, “a área vai vezes k vezes k, porque cresce nas duas direções”, e o limite (somar o mesmo aos lados não mantém a forma: 2 × 4 e 3 × 5); clipe 2, o adesivo do canal do Dedé em dois tamanhos (base 6, altura 5, fator 3): a Debinha recalcula com base e altura, o Dedé usa o fator (15 × 9), que vale para qualquer figura semelhante, até de borda curva; parado nos triângulos 3-4-5 do jogo e na aposta “quantas cópias?”; clipe 3, a foto do time de vôlei ampliada para o mural (20 → 40 cm): a Debinha faz o vidro crescer como a moldura e corrige cobrindo com quatro cópias.

**Aula 16 · Distâncias com triângulos retângulos.** Problema: as partes 2 e 3 eram hipotenusas de catetos dados (15 e 20; 18 e 24); as partes 4 e 5 resolviam o jogo (“Outro lado ao quadrado é igual a (26) ao quadrado menos (10) ao quadrado é igual a 576; lado é igual a 24”, depois 15 e 39 → 36), com a notação “(15) ao quadrado” lida símbolo a símbolo; o jogo, de mecânica própria, tinha os números que o Visionário 16 e o Realizador 37 herdam, a dica do momento 2 dava a conta (“Tire os quadrados, não os lados: 2704 − 400.”) e o Rever dizia “o outro lado é 24”. Correção: clipe 1, o varal de luzes do festival (poste de 6 m, estaca a 8 m): a Debinha soma os lados (catorze metros); a hipotenusa é o lado de frente para o ângulo reto; a² + b² = c² com o significado de cada letra e de cada quadrado como área; por que vale (os dois arranjos de quatro cópias no quadrado de lado seis mais oito); o fio de dez metros; e o limite (no triângulo 4, 5, 6, sem ângulo reto, 16 + 25 ≠ 36); clipe 2, a TV do grêmio (diagonal 50, largura 40): o desenho em escala medido pelo Dedé (aproximado) contra os quadrados da Debinha (exato, com a condição de saber quem é a hipotenusa: “para achar um cateto, tire os quadrados, e não os lados”), parado no retângulo de lado 8 e diagonal 17 e na aposta “mais ou menos que nove?”; clipe 3, a tirolesa da viagem de formatura (cabo de 13 m, desnível de 5 m): o Dedé soma os quadrados com o cabo como cateto e corrige pelo critério “o cateto é menor que a hipotenusa”.

### Módulo 4 · aulas 17 a 22

`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m4.py`. Casos do jogo:
`packages/core/src/activity-games/explorador/qa4-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-4.test.ts`,
`packages/member-shell/tests/aulas-arquiteto-casos-4.test.ts` e `tests/fixtures/aulas-arquiteto-casos-4-dom.fixture.tsx`.

**Aula 17 · Relações geométricas que explicam a figura.** Problema: o clipe 1 era uma lista de teoria sem situação (ângulos opostos, soma no triângulo, áreas, “O comprimento é dois pi vezes o raio”, setores); os exemplos saltavam entre conteúdos (“Um triângulo tem ângulos de 35° e 55°”, “a área dividida por π de um círculo de raio 6”, “LAL”), com algarismos e “Pause o vídeo” na fala; a parte 5 resolvia o momento 1 (“Um polígono regular tem 5 lados. … De um vértice, dividimos em 3 triângulos: 540°.”) e a verificação era o momento 2 (“6 lados … 4 triângulos: 720°”); o jogo repetia o Inventor 11 (pentágono e hexágono) e o Rever dizia “dividimos o pentágono em 3 triângulos: 540°”. Correção: clipe 1, a arena de sete lados do jogo do Dedé no Estúdio: a hipótese “um triângulo por lado” é posta à prova num caso conhecido (o retângulo dá trezentos e sessenta, não setecentos e vinte), as diagonais de um canto dão quatro diagonais e cinco triângulos, e (n − 2) × 180° entra com o significado de cada parte; o limite é o polígono com canto para dentro. Clipe 2, o mosaico do grêmio com peças de seis lados: o centro do Dedé (seis triângulos menos a volta, conferido pelo critério “cada ângulo somado é um canto da peça”) contra o canto da Debinha (quatro triângulos), e a equivalência n × 180° − 360° = (n − 2) × 180°; o plano, a fusão para o palco com o decágono e a aposta “dez, menos ou mais?”. Clipe 3, o canteiro de cinco lados da horta: o Dedé soma cinco triângulos do centro e esquece a volta, o mesmo passo da linha errada da revisão do momento 2. Jogo: decágono com a contagem (8 triângulos, 1440°) e undecágono só com a soma (1620°).

**Aula 18 · Construções, vistas, planificações e volume.** Problema: o clipe 1 empilhava vistas, planificações, cubos escondidos e volume; a parte 2 era um bloco de 6º ano (“dimensões 5, 3 e 2”) e a parte 3 o bloco do Construtor (“6 cubinhos de comprimento, 2 de largura e 2 de altura”); a parte 4 resolvia o momento 1 com a fórmula decorada (“V é igual a Ab vezes h/3 é igual a 30 vezes 2 dividido por 3 é igual a 20”) e a verificação era o momento 2 (“V=Ab×h/3=48×2/3=32”); havia “pi (2r) ao quadrado(h/2)”; o jogo repetia o Inventor 13 (base 30 e 48) e o Rever dizia “V = 30 × 2 ÷ 3 = 20”. Correção: o terço agora é descoberto no jogo, não dito antes. Clipe 1, o troféu em pirâmide que a impressora do laboratório vai imprimir: V = B × h com o significado de B (cubinhos de uma camada) e de h (quantas camadas); a hipótese da Debinha (“meio bloco”) é testada pela pirâmide de degraus do Dedé (catorze de vinte e sete) e cai quando os degraus afinam: menos da metade, e só o teste com a pirâmide lisa diz quanto. Clipe 2, as barracas em pirâmide da viagem de formatura: comparar só as bases (Debinha) contra pôr cada barraca na caixa de mesma base e altura (Dedé), com a linha “cada barraca é a mesma fração da sua caixa” conferida pelo critério da mesma base e mesma altura; o plano, a fusão para a base sete por seis com a pirâmide oca e a aposta “cabe quantas vezes?”, que o vídeo não responde. Clipe 3, a composteira em pirâmide da horta: a Debinha divide só a base por três, o mesmo passo da linha errada da revisão do momento 2, e o critério que pega é a unidade (decímetro quadrado é área; volume conta cubinhos). Jogo: base 7 × 6 = 42 e altura 2 (prisma 84, pirâmide 28) e base 9 × 9 = 81 e altura 2 (pirâmide 54).

**Aula 19 · Ordem, repetição e restrições.** Problema: o clipe 1 juntava ordem, permutações, n fatorial, comissões e rótulos temporários; as partes 2 e 3 eram combinações (“C(7,2) é igual a 7 vezes 6 dividido por 2 é igual a 21”, “C(8,2)”); a parte 4 resolvia o momento 1 (“Distribua 2 objetos idênticos entre três caixas … Objetos e dois separadores”) e a verificação, o momento 2 (“escolher duas posições em 6, total 15”); o Rever dizia “Escolher 2 posições em 4: total 6.”. O jogo é do próprio Arquiteto (o Visionário 11 e o Realizador 38 partem dele), mas os retornos davam a conta pronta: “4 × 3 = 12 conta cada fila 2 vezes … Divida por 2.”, “Faça 4 × 3 e divida por 2.” e “6 × 5, e divida por 2.”. Correção: clipe 1, as bolas de vôlei iguais que o grêmio empresta às turmas: a hipótese do Dedé (“cada bola escolhe”, dois vezes dois) cai quando a Debinha lista e acha três jeitos; a fila de objetos e separadores vira a representação, com k objetos, c − 1 separadores e k + c − 1 posições ditos e escritos; o limite são objetos diferentes. Clipe 2, cinco camisetas iguais da formatura em três malas: a lista do Dedé contra a escolha de posições da Debinha, com a linha “trocar os dois separadores dá a mesma fila, divide por dois” conferida pelo critério “nenhuma fila contada duas vezes”; o plano, a fusão para a fila de quatro posições e a aposta “menos de nove, nove ou mais?”. Clipe 3, as seis medalhas iguais da robótica: o Dedé corta as filas com equipe vazia que o regulamento permite, o mesmo passo da linha errada da revisão do momento 2, e o critério é reler o que o problema proíbe. Jogo: os números ficam (2 objetos, 6 filas; 4 objetos, 15 filas) e mudam os retornos.

**Aula 20 · Contar chances sem supor igualdade indevida.** Problema: o clipe 1 juntava casos favoráveis, roleta, árvore, sem reposição, evento contrário e frequência; as partes 2 e 3 eram frações de uma retirada (“5 peças A e 3 peças B”, “6 peças A e 4 peças B”); a parte 4 resolvia o momento 1 (“2 peças A e 5 peças B … Primeira A: 2 dividido por 7. Segunda A, após A: …”), a parte 5 trazia outra urna resolvida (“3 peças A e 6 peças B”) e a verificação era o momento 2 (“Primeira A: 4/8. Segunda A, após A: 3/7. Multiplique.”); o jogo repetia o Inventor 16 e o Rever dizia “Primeira A: 2/7. Segunda A, após A: 1/6. Multiplique.”. Correção: clipe 1, o sorteio de duas camisetas autografadas do grêmio (quatro do nono e oito do oitavo): a hipótese “dois anos, metade de chance” cai porque quem tem a mesma chance é cada papel; P = favoráveis ÷ possíveis com o significado de cada parte; o papel sorteado não volta e a segunda chance é três em onze; o limite é a roleta de fatias desiguais. Clipe 2, o sorteio de duas pessoas de um grupo de seis para apresentar o trabalho: a tabela de pares da Debinha contra a árvore do Dedé, com a linha “saiu uma: três em cinco” conferida pelo critério “depois da primeira retirada, conte de novo a urna que sobrou”; o plano, a fusão para a urna e a aposta sobre devolver ou não a peça. Clipe 3, a rifa da formatura: a Debinha usa três em doze nas duas retiradas, o mesmo passo da linha errada da revisão do momento 1, e corrige recontando a urna. Jogo: 3 A e 4 B (3/7, 2/6, 6/42 = 1/7) e 5 A e 5 B (5/10, 4/9, 20/90 = 2/9). O 3 A e 6 B ficou de fora porque a apostila do Arquiteto o resolve.

**Aula 21 · Dedução em cadeia e análise de procedimentos.** Problema: o clipe 1 juntava tabelas de possibilidades, contradição, verdade e mentira; as partes 2 a 5 repetiam o mesmo par de exemplos, que eram os dois momentos do jogo (“Todos os cartões triangulares são listrados. Um cartão é triangular. … Ele é listrado.” e “Um cartão é listrado. Ele precisa ser triangular? … Não. Pode existir cartão quadrado listrado”), resolvidos duas vezes cada; o jogo repetia a ideia e o cartão do Construtor 12 (“todo triângulo é listrado”, também no momento 2 com outra forma de config) e o Rever dizia “Um cartão é triangular: ele é listrado.”. Correção: clipe 1, o regulamento do interclasse (todo atleta do vôlei treina na terça; quem treina na terça sai às seis): o se, então com condição e consequência, a palavra todo sem exceção e a dedução em cadeia que derruba o “só perguntando” do Dedé; o limite é o “quase todo”. Clipe 2, o nome novo na lista da terça: a solução em linhas do Dedé inverte a regra e se apoia em três casos que confirmam; a Debinha acha o contraexemplo (o xadrez também treina na terça); a recíproca não vale e um contraexemplo basta; o plano, a fusão para a placa “Todo círculo é liso” com o cartão virado e a aposta “ela diz algo dos triângulos?”. Clipe 3, o procedimento da robótica: o Dedé troca o todo por “pode falhar em alguns”, o mesmo passo da linha errada da revisão do momento 1, e corrige elo por elo até a competição. Jogo: “todo círculo é liso” com o cartão círculo (liso) e “todo quadrado é listrado” com a volta “precisa ser quadrado?” (não precisa).

**Aula 22 · O que uma transformação não consegue mudar.** Problema: o clipe 1 era uma lista (total, resto, diferença, paridade, coloração, monovariante); as partes 2 e 3 repetiam o mesmo exemplo (“retira duas peças … A paridade muda? Não.”), as partes 4 e 5 resolviam o momento 1 duas vezes (“Você começa com 5 peças … Pode chegar a 12? … Não. Todas as quantidades alcançadas são ímpares”) e a parte 6 resolvia o momento 2 (“(3,9) … (5,8)”); o jogo repetia o Inventor 18 e o Rever dizia “Todos ficam ímpares; 12 é par.”. Correção: clipe 1, as moedas do jogo do Dedé no Estúdio (começa com nove, cada fase dá ou tira duas): a hipótese da Debinha (“é só jogar bastante”) é testada no histórico, todos ímpares; n = 2q + 1 com o significado de q e da sobra, e 2q + 1 + 2 = 2(q + 1) + 1 prova para qualquer jogada; o limite é a fase que desse três moedas. Clipe 2, os ingressos do festival em duas caixas: as tentativas da Debinha contra a soma que não muda do Dedé, com a linha (a + 1) + (b − 1) = a + b conferida pelo critério “usa letras, vale para qualquer a e b”; o plano, a fusão para o monte de onze peças com a bandeira no seis e a aposta. Clipe 3, o tabuleiro inventado pela Debinha: ela fecha a conta com um passo de uma casa que o jogo não permite, o mesmo passo da linha errada da revisão do momento 1, e corrige pela sobra da divisão por dois. Jogo: começa com 11, alvo 6 (sobra 1 e 1) e de (4, 11) para (6, 10) (soma 15 contra 16; no histórico, o a passa pelo 6 quando o b está em 9).

### Módulo 5 · aulas 23 a 30

Revisão de 22/12/2026, na orientação de `arquiteto_video/registros/ORIENTACAO-DOS-MODULOS.md`. Fonte dos vídeos:
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m5.py`. Casos do jogo:
`packages/core/src/activity-games/explorador/qa5-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-5.test.ts`,
`packages/member-shell/tests/aulas-arquiteto-casos-5.test.ts` e `packages/member-shell/tests/fixtures/aulas-arquiteto-casos-5-dom.fixture.tsx`.
`checar.py 23-30 --sem-core`: zero problemas; 16 clipes, 3.269 palavras, cerca de 24 minutos com as pausas
(1.466 s estimados), o clipe mais longo com 109 s.

**Aula 23 · Reais, raízes e potências sem regras inventadas.** Problema: o clipe 1 era uma lista de regras para adulto, lida sem pausa (“A raiz quadrada principal é não negativa. Por isso, a raiz de x ao quadrado é |x|. Produtos de potências de mesma base somam expoentes (…) Se x é igual a 0,272727…, 100x menos x é igual a 27”), com notação dita como símbolo (“|x|”, “0,272727…”); o clipe 2 resolvia o momento 1 (“Calcule a raiz quadrada principal de 144 (…) 12 ao quadrado é igual a 144”), repetido no Rever (“No vídeo: 12 ao quadrado é 144”), e mandava concluir a aula antes do jogo. O jogo só pede a raiz como lado do quadrado (144 e 196); potências, dízimas e raiz de soma não aparecem nele. Correção: o objetivo passou a ser o do jogo; clipe 1, o mapa quadrado de duzentos e vinte e cinco blocos que o Dedé faz no Estúdio: a hipótese “o lado é a metade da área” cai no teste (mais de dez mil blocos), a malha cresce borda a borda, x · x = x² = A e x = √A com o significado de cada letra, e o limite: (−15) × (−15) também dá 225, por isso se combina a raiz principal, não negativa; clipe 2, o tabuleiro gigante de trezentas e vinte e quatro placas do grêmio: o Dedé fica no “perto” (17 × 17 = 289), a Debinha cerca entre 10² e 20², olha o final e confere o exato; a solução do Dedé em linhas é revisada pelo critério “lado vezes lado igual à área”; parado na malha do jogo e na aposta “setenta e dois, bem menos ou bem mais?”. O título ficou; o resto do título (potências, dízimas, raiz de soma) continua no resumo editorial e na apostila.

**Aula 24 · Códigos e números escondidos.** Problema: o clipe 1 empilhava símbolos, código posicional e equação (“AB representa 10A mais B (…) 11(A mais B) é igual a 77”) e já resolvia o momento 2 do jogo (“Se estrela mais estrela vale 14, cada estrela vale 7. Se estrela mais lua vale 11, a lua vale 4”); o clipe 2 resolvia o momento 1 (“Retire 6: sobram 10; divida por duas peças: 5”), repetido no Rever, e mandava concluir a aula; o jogo repetia o Construtor 17 com os mesmos números (duas peças e 6 = 16; estrela 8, lua 5). Correção: caso próprio nos dois momentos (abaixo); clipe 1, a balança do clube de robótica: dois motores e um sensor de trinta gramas pesam cento e dez; a hipótese “cento e dez dividido por dois” (o erro da revisão do jogo) falha no teste porque reparte também o sensor; 2m + 30 = 110 com o significado de m, 2m e 30, “tirar o mesmo dos dois lados mantém a balança reta” e a conferência no problema original (o que o Guia pede: “Representar uma situação por equação e conferir a solução no problema original”); clipe 2, o cadeado de símbolos do jogo do Dedé: a Debinha acerta a pista 2 por tentativa e falha a pista 1, o Dedé começa pela pista que tem um símbolo só; a solução da Debinha em linhas é revisada pelo critério “servir em todas as pistas”; parado na balança do jogo e na aposta. O código posicional (10A + B) não está no jogo e saiu do vídeo.

**Aula 25 · Média, mediana e conclusões sustentadas pelos dados.** Problema: o clipe 1 juntava média, mediana com quantidade par, moda, frequência relativa, amostra e causalidade (“Associação entre duas medidas não demonstra por si só que uma causa a outra”); o clipe 2 resolvia o momento 1 (“As medidas são 6, 8 e 13. Qual é a mediana? (…) a mediana é o central”), repetido no Rever (“a mediana é a do meio: 8”); o jogo repetia o Inventor 20 (13, 6 e 8; o 13 vira 31); e um retorno do momento 2 dava a resposta da lacuna seguinte (“15 é a média, a conta dividida”, digitado no lugar da mediana). Correção: caso próprio; clipe 1, os pontos do time do Dedé no interclasse (nove, trinta, doze): o Dedé toma o do meio da lista escrita, a Debinha põe em ordem; a média entra como (9 + 30 + 12) ÷ 3 com “a soma” e “a quantidade” nomeadas; o extremo puxa a média e não a mediana, e “nenhum dos dois resumos é melhor sempre” (conclusão sustentada pela pergunta, não pela fórmula); clipe 2, os minutos até a escola, com o vinte que vira cinquenta: o Dedé refaz tudo, a Debinha explica por que só uma ponta mexe na média, e o limite (se o vinte virasse cinco, o meio mudaria); a solução em linhas de um colega (“a média subiu, e a mediana também”) é revisada pelo critério do valor do meio; parado nas barras 14, 2 e 5 e na aposta “média e mediana dão o mesmo número?”. Moda, frequência relativa, amostra e causalidade não estão no jogo e ficam na apostila.

**Aula 26 · Sinais, frações e operações com significado.** Problema: o clipe 1 era a matéria inteira do título para adulto (“Subtrair um número significa somar seu oposto”, “(menos 3) ao quadrado vale 9”, “2 dividido por 1 dividido por 2 vale 4”), e o jogo não usa nada disso: são as barras de soma e diferença (o Inventor 21, com os mesmos números, soma 11 e diferença 1, soma 14 e diferença 4); o clipe 2 resolvia o momento 1 (“Somando as equações, duas vezes o maior é 12; maior é igual a 6”), repetido no Rever. O título promete sinais e frações; o jogo pede soma e diferença. Correção: o objetivo passou a ser o do jogo, no nível do 8º e 9º anos: as barras ligadas ao sistema de duas equações; clipe 1, as rifas da formatura (juntos quarenta, a Debinha oito a mais): o Dedé reparte e esquece de devolver o pedaço (o erro da revisão do jogo), as barras mostram onde o dezesseis dele entra, x + y = 40 e x − y = 8 com o significado de x e y, e “somando as duas equações, o y some” é o mesmo gesto das barras quando o pedaço volta; o par é conferido nas duas condições; clipe 2, o braço do robô (trinta e um centímetros, nove a mais): a tabela de tentativas da Debinha contra as equações do Dedé, que valem para qualquer soma e diferença; a solução de um colega em linhas (16 e 15, que só conferem a soma) é revisada pelo critério “valer nas duas condições”; parado nas barras do jogo e na aposta “o menor fica abaixo de dez?”. O título ficou (a apostila e a publicação usam); sinais e frações ficam no resumo editorial. Fica registrado que o título não descreve o jogo.

**Aula 27 · Conjuntos que se sobrepõem.** Problema: o clipe 1 era teoria (“some os totais e retire quem foi contado duas vezes: interseção”) com um exemplo resolvido; o clipe 2 resolvia o momento 1 (“Some e retire a interseção: 13 mais 11 menos 3 é igual a 21”), repetido no Rever, e mandava concluir a aula; o jogo repetia o Construtor 16 (13, 11 e 3; 15, 12 e 5). Correção: caso próprio; clipe 1, a votação do destino da formatura (praia, serra e os dois): a soma do Dedé dá mais votos que alunos, os aros da Debinha mostram o meio contado duas vezes, e n(A ∪ B) = n(A) + n(B) − n(A ∩ B) entra com “∪: ou” e “∩: e, o meio” e com o significado do menos; clipe 2, a feira de ciências (sensor, motor e os dois, com o meio grande): a fórmula do Dedé e as regiões da Debinha dão o mesmo, e depois o Dedé aplica a fórmula às regiões (o erro da revisão do momento 2); a solução em linhas é revisada pelo critério “cada trabalho contado uma vez”; parado nos aros com 34, 27 e 8 e na aposta “sessenta e um ou menos?”.

**Aula 28 · Duas condições precisam valer ao mesmo tempo.** Problema: o clipe 1 era a teoria inteira de sistemas para adulto (substituição, retas paralelas, infinitas soluções, desigualdades: “Multiplicar ou dividir uma desigualdade por negativo inverte o sentido”); o clipe 2 resolvia o momento 1 (“Subtraia as duas relações: resta um ingresso inteiro, de valor 11”), repetido no Rever; as duas dicas do jogo respondiam a previsão (“a parte igual some e sobra 1 inteiro”). Os números do jogo são do próprio Arquiteto (`aula_arq_sistema`) e ficaram. Correção: clipe 1, a cantina (dois sucos e um pão de queijo, dezenove; um de cada, doze): o chute “dezenove dividido por três” supõe três preços iguais e falha; 2s + p = 19 e s + p = 12 com o significado de s e p; tirando uma relação da outra, a parte igual some e sobra um suco; conferência nas duas; clipe 2, as camisetas e os bonés do grêmio: a lista da Debinha mostra que uma relação sozinha tem muitos pares e a segunda escolhe um; a subtração do Dedé chega direto e vale quando as duas compras têm uma parte igual para sumir (a condição de validade); a solução de um colega que só conferiu a primeira relação é revisada; parado nas barras de 28 e 17 e na aposta “o que sobra?”. As dicas mudaram (seção 3).

**Aula 29 · Seguir, desfazer e explicar um procedimento.** Problema: o clipe 1 juntava a definição de algoritmo, condição de parada e o algoritmo de Euclides (“os divisores comuns de a e b são os mesmos de b e a menos qb”); o clipe 2 resolvia o momento 1 (“Desfaça na ordem inversa: (17 menos 5)/2 é igual a 6”), repetido no Rever; o jogo repetia o Inventor 28 (× 2 e + 5, saiu 17; + 3 e × 3, saiu 33). Correção: caso próprio; clipe 1, o poder do jogo do Dedé (vezes quatro e uma taxa de nove; saíram cinquenta e um): desfazer na ordem do poder não dá inteiro, desfaz-se do último passo para o primeiro com a operação inversa (como abrir um presente), e 4x − 9 = 51 mostra que desfazer a máquina é resolver a equação; conferência rodando para a frente; clipe 2, a máquina de números do laboratório (mais seis, vezes cinco, setenta): o Dedé desfaz na ordem escrita, a Debinha do fim para o começo, e a conferência do Dedé em linhas roda fora de ordem (o erro da revisão do momento 2); os parênteses guardam a ordem, (8 + 6) × 5; parado na máquina do jogo e na aposta. Euclides e terminação ficam na apostila.

**Aula 30 · Somar linhas, colunas e diagonais sem tentar às cegas.** Problema: o clipe 1 resolvia o momento 1 (“a soma total é 45. As três linhas repartem esse total igualmente, logo a soma mágica é 15”) e mostrava o quadrado pronto; o clipe 2 repetia a resposta, também no Rever; o jogo repetia o Inventor 27 (1 a 9 e 2 a 10). Correção: caso próprio; clipe 1, a gincana do grêmio com as dezenas de dez a noventa: a Debinha troca às cegas, o Dedé olha as linhas (as três usam cada número uma vez, então a soma de todos se reparte igualmente), 3L = S com o significado de L e S, e o limite: a conta diz quanto cada linha soma, não monta a grade (comece pela linha que tem uma casa só vazia); clipe 2, a segunda rodada de vinte a cem: a Debinha refaz a soma, o Dedé usa o atalho “cada linha tem três números, cada um cresceu dez”, a anotação da Debinha (“cada linha cresce dez”) é revisada pelo critério de contar quantos números a linha tem, e a condição do atalho (todos crescem o mesmo tanto); parado na grade do jogo e na aposta “passa de trinta?”.

### Módulo 6 · aulas 31 a 38

`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/m6.py`. Casos do jogo:
`packages/core/src/activity-games/explorador/qa6-casos.ts`. Testes: `packages/core/tests/aulas-arquiteto-casos-6.test.ts`,
`packages/member-shell/tests/aulas-arquiteto-casos-6.test.ts` e `tests/fixtures/aulas-arquiteto-casos-6-dom.fixture.tsx`.
Nas aulas 23 a 38 a aula tem dois vídeos (`ideia` e `aplicar`) e o Faça você fecha a aula. Os oito roteiros de antes tinham
o mesmo problema de forma: o clipe `ideia` era uma lista de regras narrada, sem situação, sem Dedé nem Debinha e sem vez
de quem assiste, com recados para o professor dentro da fala (“Nas crianças menores, conte lados…”, “Para os menores,
comece com os dias visíveis…”) e o Zappy “conduzindo as instruções”; o clipe `aplicar` começava sempre por “Escolha uma
representação e diga o que ela ajuda a enxergar”, lia o caso do momento 1 do jogo, pedia “Pause para preparar sua
ideia” e dava a resposta do jogo, terminando em “Quando terminar, clique em Concluir aula.”, antes do Faça você. Os
dezesseis momentos do jogo repetiam o Construtor 18 a 25 com os mesmos números, e o Rever de cada um dizia a resposta.

**Aula 31 · Lados, cantos e decomposições de polígonos.** Problema: o clipe `ideia` empilhava definição de polígono,
quadrado e retângulo, diagonal, a soma dos ângulos, área por decomposição e um recado de professor (“Nas crianças
menores, conte lados, compare peças e mostre a decomposição antes de introduzir a fórmula geral.”); o `aplicar` resolvia
o momento 1 (“Qual é a soma dos ângulos internos de um polígono convexo com 9 lados? … São 7 triângulos de 180°:
1260°.”), repetido no Rever; o jogo repetia o Construtor 25 (9 e 7 lados). Correção: clipe 1, o robô de desenho da
robótica: a hipótese do Dedé (triângulos até o centro) é escrita em linhas e cai no teste do quadrado, porque a linha
três soma a volta do centro; o corte da Debinha, de um canto só, faz triângulos que não se sobrepõem, e a notação
(n − 2) × 180° entra depois do significado (n lados, n − 2 triângulos porque os dois lados do canto não ganham triângulo
próprio, 180° de cada triângulo), com o limite: convexo, e dividir por n só no regular. Clipe 2, do hexágono para o
heptágono: o Dedé redesenha e conta de novo, a Debinha soma um triângulo por lado a mais; a comparação mostra que a ideia
dela também serve para lados a menos; o plano, a fusão para o polígono de 14 lados e a aposta “passa de dois mil
graus?”. Jogo: 14 lados com a contagem dos triângulos (12 e 2160°) e 13 lados só com a soma (1980°), com a revisão
“cada lado forma um triângulo” e “cada lado a menos tira 1°”. A mecânica ia até 12 lados, todos já em uso (a aula 17 do
Arquiteto ficou com 10 e 11); passou a aceitar 13 e 14, que nenhuma outra faixa usa (ver “Mudanças de código”).

**Aula 32 · Escolher e conferir as quatro operações.** Problema: o `ideia` juntava as quatro operações com exemplos de
anos iniciais (“quatro bandejas com seis peças têm 6 mais 6 mais 6 mais 6”); o `aplicar` resolvia o momento 1 (“Guarde
31 peças em caixas que comportam no máximo 5. … 6 caixas guardam 30, mas sobra uma peça. É necessária a caixa 7.”),
repetido no Rever; o jogo repetia o Construtor 18 (31 em caixas de 5, 47 em caixas de 6). Correção: clipe 1, a viagem de
formatura do 9º ano (52 alunos, vans de 15): a Debinha arredonda 3,47 para 3, a solução em linhas cai no critério “todo
mundo viaja?”, e a igualdade do Dedé 52 = 15 × 3 + 7 vira a = b × q + r com 0 ≤ r < b e a legenda de cada letra; o
resto decide entre q (vans cheias) e q + 1 (vans para todos). Clipe 2, os brigadeiros do grêmio: a Debinha enche
caixinha por caixinha, o Dedé escreve 38 = 4 × 9 + 2, e a igualdade vale para qualquer total (380 = 4 × 95 + 0); o plano,
o palco com 45 peças e caixas de 6 e a aposta “o número de caixas é o quociente?”. Jogo: 45 em caixas de 6 (sobra 3,
8 caixas, com a revisão de quem arredonda 7,5 e acerta por sorte) e 33 em caixas de 5 (7 caixas).

**Aula 33 · Comprimento, massa e capacidade: a unidade importa.** Problema: o `ideia` listava conversões e grandezas
(área, volume, massa, capacidade) sem caso; o `aplicar` resolvia o momento 1 (“Uma caixa suporta 6 kg. Já contém 5650 g.
… O limite é 6000 g; subtraindo a massa presente, sobram 350 g.”), repetido no Rever; o jogo repetia o Construtor 22.
Correção: clipe 1, a garrafa de dois litros do Dedé com 1350 mL: a solução dele em linhas (1350 − 2) cai pela ordem de
grandeza (a garrafa passaria de dois litros), a Debinha passa tudo para mililitros (2 L = 2 × 1000 mL) e a conta é
conferida pelo tamanho (pouco mais de meio litro), com o limite: cada grandeza tem a sua troca. Clipe 2, a mochila de 3
kg da viagem: a subtração armada do Dedé, com trocas por cima dos zeros, contra os saltos redondos da Debinha, que mostram
a distância até o limite e já são a conferência pela soma; o plano, a balança com 6280 g e a aposta “ainda cabe mais de
meio quilo?”. Jogo: 7 kg com 6280 g (7000 e 720, pesos de 100 e 20) e 5 kg com 4325 g (5000 e 675, pesos de 100 e 25).

**Aula 34 · Semanas, meses e intervalos de tempo.** Problema: o `ideia` juntava semana, meses, ano bissexto, datas e
horas, com um recado de professor (“Para os menores, comece com os dias visíveis e só depois procure um atalho pelo ciclo
de sete.”); o `aplicar` resolvia o momento 1 (“Faltam 15 minutos para as dez. Restam 90 menos 15 é igual a 75
minutos.”), repetido no Rever; o jogo repetia o Construtor 23. Correção: clipe 1, a live do canal da Debinha (18h35, 75
minutos, a tarifa da internet muda às 19h): a solução dela em linhas toma o minuto do relógio pelo que falta, o critério
“uma hora tem sessenta minutos” pega a linha dois, e a duração vira a soma dos dois pedaços cortados pela hora cheia
(75 = 25 + 50), com o limite do calendário (a troca do mês é de trinta, trinta e um, vinte e oito ou vinte e nove).
Clipe 2, o ensaio da banda na garagem (16h50, 95 minutos, silêncio depois das 17h): a Debinha acha a hora do fim e passa
duas vezes pela troca de sessenta, o Dedé tira o pedaço até o marco da duração e serve para qualquer marco; o plano com
as horas do jogo, o treino das 13h40 e a aposta “mais, menos ou exatamente duas horas?”. Jogo: treino das 13h40, 140
minutos em pedaços de 20 (20 e 120, exatamente duas horas) e torneio das 16h35, 125 minutos em pedaços de 25 (100).

**Aula 35 · Como saber que não existe uma escolha melhor.** Problema: o `ideia` resolvia o próprio jogo (“Para minimizar
o contorno de um retângulo com doze quadradinhos, liste os pares de lados inteiros: 1 e 12, 2 e 6, 3 e 4. Os perímetros
são 26, 16 e 14.”), e o `aplicar` repetia; o jogo repetia o Construtor 24 (12 e 24 quadradinhos). Correção: clipe 1, a
cerca do canteiro de 36 placas na horta comunitária: a hipótese do Dedé (o comprido gasta menos) cai com setenta e quatro
metros, a área fixa e o contorno entram como a × b = 36 e P = 2(a + b), a lista do Dedé em linhas pula 3 × 12 e 6 × 6 e
cai no critério “a lista não pode pular nenhuma linha”, e a lista completa da Debinha prova o mínimo, não o palpite do
“mais quadrado”, com o limite dos lados inteiros. Clipe 2, os 32 quadradinhos da aula: o Dedé testa as 32 linhas, a
Debinha para quando as linhas passam das colunas, com o porquê (depois disso os pares se repetem girados); o plano, os
18 quadradinhos com o 1 × 18 pronto e a aposta “quantos retângulos cabem na lista?”. Jogo: 18 quadradinhos (2 × 9 = 22
e 3 × 6 = 18, o contorno igual à área) e 21 quadradinhos com a lista vazia (1 × 21 = 44 e 3 × 7 = 20; as linhas 2, 4, 5
e 6 não fecham).

**Aula 36 · Somar e subtrair entendendo as trocas.** Problema: o `ideia` encadeava duas contas inteiras pelo algoritmo
(1358 + 2764 e 4002 − 1786) e pedia “Ensine o significado da troca com quadro de ordens antes de pedir rapidez no
algoritmo” como recado; o `aplicar` resolvia o momento 1 (“O resultado é 2250; somando o que foi retirado, reconstrói
4006.”), repetido no Rever; o jogo repetia o Construtor 19. Correção: clipe 1, o caixa do grêmio (5003 menos o som da
festa, 1847): a Debinha tira o menor do maior em cada coluna, a solução dela em linhas cai na conferência pela soma
(6691, não 5003), o Dedé faz a troca em cadeia sobre os zeros e a decomposição 5003 = 4 × 1000 + 9 × 100 + 9 × 10 + 13
mostra que a troca não muda o valor. Clipe 2, 8002 − 3575 na aula: as trocas do Dedé contra o deslocamento da Debinha
(a − b = (a − 3) − (b − 3), sem troca), comparados pelo que mostram e por quando valem, e a conferência comum pela soma;
o plano, o quadro com 6004 − 2738 e a aposta por faixas (abaixo de três mil, entre três mil e três mil e quinhentos,
acima). Jogo: 6004 − 2738 (a troca desce do milhar às unidades; 3266) e 9001 − 4386 (três trocas; 4615).

**Aula 37 · Multiplicação pela decomposição dos fatores.** Problema: o `ideia` resolvia um caso pronto (“Os quatro
retângulos menores têm áreas 200, 80, 60 e 24, que somam 364.”, também no Rever) e empilhava algoritmo, outra
decomposição e estimativa; o `aplicar` resolvia o momento 1 (“As parcelas são 200, 100, 60 e 30; a soma é 390.”); o
jogo repetia o Construtor 20. Correção: clipe 1, o mapa de blocos do jogo do Dedé no Estúdio (43 por 12): a solução
dele em linhas faz só dezena com dezena e unidade com unidade (406), a estimativa 40 × 12 = 480 pega a linha dois, e a
Debinha pinta os quatro pedaços; (a + b)(c + d) = ac + ad + bc + bd entra ligado a cada pedaço, e o quadrado 13 × 13
(100 + 30 + 30 + 9) abre o caminho dos produtos notáveis. Clipe 2, 45 × 32: a conta armada do Dedé contra o retângulo da
Debinha, com cada linha da conta ligada a dois pedaços e o zero da dezena explicado; o plano, o retângulo 32 × 14 com
malha e a aposta “passa de quatrocentos e cinquenta?” (não passa por dois). Jogo: 32 × 14 (as áreas 300 e 8 prontas,
448) e 37 × 22 (814), com a revisão do “dois pedaços só” e a da dezena do 22 lida como 2.

**Aula 38 · Dividir em etapas e interpretar o resto.** Problema: o `ideia` resolvia 1234 ÷ 7 por inteiro e o algoritmo
por ordens; o `aplicar` resolvia o momento 1 (“Qual é o resto de 1125 dividido por 7? … 1125 é igual a 7 vezes 160 mais
5.”), repetido no Rever; o jogo repetia o Construtor 21. Correção: clipe 1, os 1850 parafusos da robótica em kits de 6:
a solução da Debinha em linhas pula a etapa das dezenas e escreve 38 no lugar de 308, o critério de multiplicar de volta
(6 × 38 = 228) pega a linha quatro, e a igualdade do Dedé vira a = b × q + r com 0 ≤ r < b e a legenda de cada letra.
Clipe 2, os mesmos parafusos: a calculadora da Debinha (308,333…, e o “resto 33” que não pode ser) contra as etapas do
Dedé, que mostram o resto junto do quociente; a pergunta decide entre kits completos e kits para todos; o plano, o
estoque de 2130 com grupos de 7 e a aposta “quantos algarismos tem o número de grupos?”. Jogo: 2130 ÷ 7 (304, resto 2,
com a etapa de dez vazia) e 862 ÷ 8 (resto 6), com a revisão do 7 × 34 e a do resto lido depois da vírgula.

## Caso próprio do jogo, por módulo

### Módulo 1 · aulas 1 a 4

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 1 | 0, 3 e 4 (Construtor 1) | 0, 5 e 9, com o registro | 950 (registro 950) |
| 2 | barra de 12, com as tesouras e o registro inteiro (Construtor 4) | barra de 30, sem as tesouras, com o registro inteiro (lacunas de 2 algarismos) | 15, 5, sobram 10 |
| 3 | posição 23 (Construtor 3) | posição 38 | sobra 2; círculo |
| 4 | 2 símbolos × 5 molduras, a lua no triângulo proibida (Construtor 9) | 3 símbolos × 4 molduras, o coração no losango proibido | 12 e 11 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 1 | 0, 4 e 5 (Construtor 1) | 0, 7 e 7 (algarismo repetido) | 770 |
| 2 | barra de 24, só o “sobram” (Construtor 4) | barra de 36, só o “sobram” | 12 |
| 3 | posição 30, bloco estrela, círculo, quadrado (Construtor 3) | posição 42, bloco círculo, quadrado, estrela | estrela |
| 4 | 4 × 4, o coração no quadrado proibido (Construtor 9) | 4 × 5, a lua no hexágono proibida | 19 |

A previsão e a revisão de cada momento foram recalculadas para o caso novo, com o erro no mesmo passo conceitual do protótipo (aula 1: o zero na dezena “para ficar redondo” e o “tanto faz” com os setes; aula 2: o terço da barra toda e o terço tirado das 36; aula 3: o fim do bloco contado como começo e o resto zero lido como “abre um bloco novo”; aula 4: tirar um de cada símbolo e tirar a linha e a coluna do proibido). As previsões do momento 2 comparam com o caso novo.

### Módulo 2 · aulas 5 a 9

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 5 | 2 caixas, meta 4, 8 peças (Construtor 15) | 2 caixas, meta 5, 10 peças | 8 e 9 |
| 6 | sinais de 12 e 18 s (Inventor 7) | sinais de 18 e 24 s, trilha até 96 | 54 e 72 |
| 7 | 16 peças em grupos de 3 (Inventor 5) | 19 peças em grupos de 4 | 4 e 3 |
| 8 | trios 3, 5, 7 e 1, 9, 11 (Inventor 6) | trios 7, 9, 11 e 1, 5, 13 | 27 (ímpar) |
| 9 | soma 7, diferença 3 (Inventor 8) | soma 27, diferença 11 | 16, 8 e 19 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 5 | 4 caixas, meta 4, 16 peças (Construtor 15) | 3 caixas, a mesma meta 5, 15 peças | 13 |
| 6 | 16 e 24 s (Inventor 7) | 14 e 35 s, trilha até 98 | 70 |
| 7 | resto 2 por 5, cartões 7, 12, 17, × 3 + 1 (Inventor 5) | resto 3 por 7, cartões 10, 17, 31, × 2 + 5 | 4, 4 e 4 |
| 8 | tabuleiro 5×5 (Inventor 6) | tabuleiro 3×3 | sobra 1 |
| 9 | soma 8, diferença 0 (Inventor 8) | soma 35, diferença 9 | 22 |

Nenhum caso repete o de outra faixa com a mesma mecânica nem os do Arquiteto 10 (pares que somam 8 e 6) e 26 (barras de soma 23 e 29). A revisão do colega erra no mesmo passo do protótipo, com os números novos e a notação no cartão certo (2³ × 3² na aula 6, 2(a + b + c + 1) + 1 e 2d na aula 8, 2x = 16 e as duas condições na aula 9).

### Módulo 3 · aulas 10 a 16

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 10 | pares que somam 7, diferença 3 (os números do Inventor 8 e da aula 9) | pares que somam 8, diferença 6 | par 7 e 1; registro 8, 6 e 14; o maior é 7 |
| 11 | 200, +20%, −25% (Construtor 13) | 400, +30%, −25% | 120, 520, 130 e 390 (abaixo de 400) |
| 12 | 3 cm em 1 : 2000 (Construtor 14) | 3 cm em 1 : 2500 | 7500 cm e 75 m |
| 13 | 2x + 2 e x + 7 (também Visionário 7 e Realizador 35) | 2x + 3 e x + 7 | registro 7 e 4; x = 4, saída 11 |
| 14 | B = (12, 16), cada quadrado 4 (Inventor 10) | B = (20, 15), cada quadrado 5 (4 para a direita, 3 para cima) | 625 e AB = 25 |
| 15 | retângulo 3-4-5, área 6, razão 2 (figura fixa do código) | o mesmo (a mecânica só tem duas figuras) | 4 cópias e área 24 |
| 16 | lado 10, diagonal 26 (também Visionário 16 e Realizador 37) | lado 8, diagonal 17 | 225 e o outro lado 15 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 10 | soma 8, diferença 0 (Inventor 8, aula 9) | soma 6, diferença 4 | o maior é 5 |
| 11 | 400, +20%, −25% (Construtor 13) | 200, +30%, −25% (a metade da base do momento 1) | 195 (a metade de 390) |
| 12 | 3 cm em 1 : 4000 (Construtor 14) | 2 cm em 1 : 3500 (a escala cresceu, o segmento encolheu) | 70 m (menos que os 75 de antes) |
| 13 | 2x + 4 e x + 8 (Visionário 7, Realizador 35) | 2x + 2 e x + 8 | x = 6, saída 14 |
| 14 | cada quadrado 8, B = (24, 32) (Inventor 10) | cada quadrado 15, B = (60, 45) (os lados triplicam) | AB = 75 |
| 15 | isósceles 5-5-6, área 12 (figura fixa do código) | o mesmo | área 48 |
| 16 | lado 20, diagonal 52 (Visionário 16, Realizador 37) | lado 20, diagonal 29 (o outro lado passa do lado dado) | o outro lado é 21 |

Nenhum caso repete o de outra faixa com a mesma mecânica (o teste confere os campos do caso de cada mecânica contra a Faísca, o Explorador, o Construtor, o Inventor, o Visionário e o Realizador), menos a aula 15: a mecânica `aula_arq_semelhanca` só aceita as duas figuras fixas de `ARQ_SEMELHANCA_FIGURAS` (`q1.ts`), as mesmas que o Visionário 15 e o Realizador 36 herdam do protótipo; trocar a figura pede mudar a mecânica compartilhada. Os números da aula 10 não são os da aula 9 (soma 31 e 37 no `qa2-casos.ts`) nem os da aula 26 (soma 23 e 29 no `qa5-casos.ts`). A revisão do colega erra no mesmo passo do protótipo, com os números novos: a diferença tomada pelo maior (10/1), um par que cumpre uma condição só (10/2), a porcentagem sobre a base velha (11/1), as taxas juntadas (11/2), metros por mil (12/1), o segmento de antes sem medir (12/2, novo: antes era “a escala dobrou, a distância cai pela metade”), a saída como resposta (13/1), dois casos como prova de “sempre” (13/2), o caminho pela malha como distância (14/1), o fator da área na distância (14/2), a subtração dos lados (16/1) e a hipotenusa somada como cateto (16/2).

### Módulo 4 · aulas 17 a 22

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 17 | pentágono, com a contagem (Inventor 11) | decágono, 10 lados, com a contagem | 8 triângulos; 1440° |
| 18 | base 6 × 5 = 30, altura 2 (Inventor 13) | base 7 × 6 = 42, altura 2 | prisma 84; pirâmide 28 |
| 19 | 2 objetos iguais em 3 caixas (do Arquiteto) | o mesmo; retornos sem a conta pronta | 6 filas |
| 20 | 2 A e 5 B (Inventor 16) | 3 A e 4 B (urna `BABBABA`) | 3/7; 2/6; 6/42 = 1/7 |
| 21 | “todo triângulo é listrado”, cartão triângulo (Construtor 12) | “todo círculo é liso”, cartão círculo | liso |
| 22 | começa com 5, alvo 12 (Inventor 18) | começa com 11, alvo 6 | sobra 1; fica 1 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 17 | hexágono, só a soma (Inventor 11) | undecágono, 11 lados, só a soma | 1620° |
| 18 | base 8 × 6 = 48, altura 2 (Inventor 13) | base 9 × 9 = 81, altura 2 (lacuna de até 3 algarismos, para o erro 162) | 54 |
| 19 | 4 objetos iguais em 3 caixas (do Arquiteto) | o mesmo; retornos sem a conta pronta | 15 filas |
| 20 | 4 A e 4 B (Inventor 16) | 5 A e 5 B (urna `ABBABAABBA`), a 1ª fração pronta | 4/9; 20/90 = 2/9 |
| 21 | “todo triângulo é listrado”, precisa ser triângulo? (Construtor 12, outra forma de config) | “todo quadrado é listrado”, precisa ser quadrado? | não precisa (um triângulo ou um círculo listrado) |
| 22 | de (3, 9) para (5, 8) (Inventor 18) | de (4, 11) para (6, 10) | 15 e 16 |

Escolhas que dependeram da mecânica ou do material: na aula 17, a mecânica aceita de 5 a 12 lados e só o 10 e o 11 estavam livres (o módulo 6, aula 31, usou o 12 e o 8 na forma trocada do Inventor 26); na 18, a altura ficou 2 (com 3 a pirâmide tem o mesmo número da base, e quem digita a base acerta sem entender; com 1, a fala da mecânica diz “Uma camadas”) e a base 54 do primeiro rascunho saiu porque a apostila do Arquiteto resolve “área da base 54 e altura 2”; na 20, a urna fica em até 10 peças para o produto dos totais caber em dois algarismos, e o 3 A e 6 B do primeiro rascunho saiu porque a apostila o resolve. A previsão e a revisão de cada momento foram recalculadas para o caso novo, com o erro no mesmo passo conceitual do protótipo (17: um triângulo por lado e o centro sem tirar a volta; 18: a metade e o terço só da base; 19: objetos tratados como diferentes e o corte das filas com caixa vazia; 20: a urna que não muda e a metade em cada retirada; 21: “pode valer só para a maioria” e a regra invertida; 22: o passo de uma peça e a e b andando separados). As previsões do momento 2 comparam com o caso novo (17: “um lado a mais (11 lados)”; 18: “a base ganhou 39 cubinhos por camada (de 42 para 81)”). O plano do momento 2 da aula 21 (“Revisar” no 3º passo) ficou como no protótipo.

### Módulo 5 · aulas 23 a 30

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 23 | 144 quadradinhos (mecânica do Arquiteto) | o mesmo | lado 12; raiz principal 12 |
| 24 | duas peças e 6 = 16 (Construtor 17) | duas peças e 4 = 18 | 14, 7 e 18 |
| 25 | 13, 6 e 8 (Inventor 20) | 14, 2 e 5 | 5 (em ordem 2, 5, 14) e 5; a média, 7, é o erro do colega |
| 26 | soma 11, diferença 1 (Inventor 21) | soma 23, diferença 5 | 18, 9 e 14 |
| 27 | 13, 11 e 3 (Construtor 16) | 34, 27 e 8 | 26, 19 e 53 |
| 28 | 28 e 17 (mecânica do Arquiteto) | o mesmo | 11 e 6 |
| 29 | × 2 e + 5, saiu 17 (Inventor 28) | × 3 e − 7, saiu 32 | 39, 13 e 32 |
| 30 | de 1 a 9 (Inventor 27) | de 5 a 13 (dados 8, 6, 9, 12, 10) | 81 e 27; grade 8 13 6 / 7 9 11 / 12 5 10 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 23 | 196 quadradinhos | o mesmo | 14 |
| 24 | estrela + estrela = 16, estrela + lua = 13 (Construtor 17) | 24 e 31 | estrela 12, lua 19, pista 3 = 50 |
| 25 | 6, 8, 13; o 13 vira 31 (Inventor 20) | 4, 7, 10; o 10 vira 37 | mediana 7, média 16 |
| 26 | soma 14, diferença 4 (Inventor 21) | soma 29, diferença 13 | 21 (o menor, 8, é menor que a diferença) |
| 27 | 15, 12 e 5 (Construtor 16) | 40, 33 e 17 | 56 |
| 28 | 34 e 21 | o mesmo | 13 e 8 |
| 29 | + 3 e × 3, saiu 33 (Inventor 28) | + 8 e × 4, saiu 60 | 7 |
| 30 | de 2 a 10 (Inventor 27) | de 7 a 15 (dados 12, 14, 11, 10) | 33; grade 12 7 14 / 13 11 9 / 8 15 10 |

Nenhum caso repete o de outra faixa nem o de outra aula do Arquiteto com a mesma mecânica (a aula 9, também com as barras, usa 27 e 11 e 35 e 9; a aula 10 usa 8 e 6 e 6 e 4); `registros/repetidos.ts`: 0 momentos repetidos. As aulas 23 e 28 coincidem só com o Visionário 31 e o Realizador 62 e 63, que partem do protótipo do Arquiteto (`AULAS_ARQUITETO_BASE`, intocado). As revisões dos colegas foram refeitas com os números novos e o erro no mesmo passo conceitual do protótipo; a fala do cartão certo é a `explanation`.

### Módulo 6 · aulas 31 a 38

| Aula | Momento 1 antes | Momento 1 agora | Respostas |
| --- | --- | --- | --- |
| 31 | 9 lados (Construtor 25) | 14 lados, com a contagem dos triângulos | 12 triângulos; 2160° |
| 32 | 31 peças, caixas de 5 (Construtor 18) | 45 peças, caixas de 6 | sobra 3; 8 caixas |
| 33 | 6 kg com 5650 g (Construtor 22) | 7 kg com 6280 g, pesos de 100 e 20 | 7000 g; 720 g |
| 34 | 9h45, 90 min, pedaços de 15 (Construtor 23) | 13h40, 140 min, pedaços de 20 | 20; 120 |
| 35 | 12 quadradinhos, 1 × 12 pronto (Construtor 24) | 18 quadradinhos, 1 × 18 pronto | 22 e 18; 3 × 6 |
| 36 | 4006 − 1756 (Construtor 19) | 6004 − 2738 | 6, 6, 2, 3 (3266); 6004 |
| 37 | 26 × 15 (Construtor 20) | 32 × 14, com 300 e 8 prontas | 20, 120; 448 |
| 38 | 1125 ÷ 7 (Construtor 21) | 2130 ÷ 7 | 304; resto 2 |

| Aula | Momento 2 antes | Momento 2 agora | Respostas |
| --- | --- | --- | --- |
| 31 | 7 lados, só a soma (Construtor 25) | 13 lados, só a soma | 1980° |
| 32 | 47 peças, caixas de 6 (Construtor 18) | 33 peças, caixas de 5 | 7 caixas |
| 33 | 3 kg com 2475 g (Construtor 22) | 5 kg com 4325 g, pesos de 100 e 25 | 5000 g; 675 g |
| 34 | 14h50, 100 min, pedaços de 10 (Construtor 23) | 16h35, 125 min, pedaços de 25 | 100 |
| 35 | 24 quadradinhos, lista vazia (Construtor 24) | 21 quadradinhos, lista vazia | 44 e 20; 3 × 7 |
| 36 | 3005 − 1248 (Construtor 19) | 9001 − 4386 | 4615; 9001 |
| 37 | 34 × 12 (Construtor 20) | 37 × 22 | 600, 140, 60, 14; 814 |
| 38 | 950 ÷ 6 (Construtor 21) | 862 ÷ 8 | resto 6 |

A previsão e a revisão de cada momento foram recalculadas para o caso novo, com o erro no mesmo passo conceitual do
protótipo (31: um triângulo por lado e “cada lado tira 1°”; 32: a sobra ignorada, agora como arredondamento de 7,5 que
acerta por sorte, e o quociente tomado como resposta; 33: a conversão errada, agora de gramas para quilos, conferida pela
ordem de grandeza, e a unidade trocada na resposta; 34: o minuto do relógio tomado pelo que falta e 125 minutos lidos
como 1h25; 35: a lista que pula uma linha e o retângulo de outra área; 36: o menor do maior e o milhar sem a troca; 37:
só dois pedaços e a dezena do 22 lida como 2; 38: o zero que some do quociente e o resto lido depois da vírgula). As
previsões do momento 2 comparam com o caso novo do momento 1. Na aula 34 o plano do jogo também mudou com a hora
(“Até as 14h”, “O que passa das 14h”; “Até as 17h”, “O que passa das 17h”).

## Dicas, retornos e previsões corrigidos, por módulo

### Módulo 1 · aulas 1 a 4

- Aula 1, momento 1, erro 7 (a soma dos algarismos): “4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.” (dava as parcelas do registro) → “Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.”
- Aula 1, momento 1, outro número: “Confira: 400 mais 30 mais 0.” (a resposta) → “Leia o número que você montou, casa por casa, da esquerda para a direita.”
- Aula 1, dica: “A casa das centenas vale mais: comece por ela, com o maior cartão.” → “Cada casa vale dez vezes a da direita: comece pela centena, com o maior cartão.”; momento 2: “Os dois setes não valem o mesmo: o valor depende da casa em que cada um fica.”
- Aula 1, previsões: “Com 0, 3 e 4, o maior número vai passar de 400?” → “Com 0, 5 e 9, em que casa o zero vai ficar no maior número?”; “Agora o 3 vira 5. O maior número muda?” → “Agora há dois setes. No maior número, os dois setes vão valer o mesmo?”
- Aula 1, revisão, cartão errado: “Muda: 403 é menor que 430.” (dizia a resposta) → “Muda, sim: na dezena o 0 vale 0 × 10, e o 5 valeria 5 × 10. O zero desperdiça a casa.”
- Aula 2, momento 1, erro do terço: “4 é o terço de 12. O inteiro agora é o resto: 6.” → “Esse é o terço da barra toda. O inteiro agora é o que restou da metade.”; erros novos 25 (tirar o terço das 30) e 20 (o terço da barra toda tirado da barra toda): “A metade usada também saiu da barra. Conte só as peças que não estão cinza.” e “O terço é do que restou da metade, e a metade usada também saiu da barra.”
- Aula 2, momento 2, erros 4 e 12 da barra de 24 (“O terço é do resto, 12 peças, não das 24.”) → erros 6, 18, 24 e 30 da barra de 36, cada um apontando o que conferir, sem dizer o resto nem o que sobra.
- Aula 2, dica do momento 1 ganhou “O terço do segundo passo é do que restou, não da barra toda.”; previsões: “Vão sobrar mais ou menos que 6 peças?” → “Vão sobrar mais ou menos que um quarto da barra?”; “Agora são 24 peças, o dobro. Sobra o dobro de antes?” → “Com 36 peças, o que sobra é que fração da barra toda?”.
- Aula 3, momento 1, porquês das figuras erradas: “Sobra 2: é o 2º do bloco.” e “O quadrado fecha o bloco. Sobra 2: é o 2º.” (com o bloco à vista, davam a figura) → “A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.” e “O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.”
- Aula 3, momento 2, porquês: “Sobra zero: a posição 30 fecha o 10º bloco.” (a conta inteira) → “O círculo abre o bloco. Veja se sobra alguma posição depois dos blocos inteiros.” e “O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.”; dica: “Se não sobrar nada, é o último do bloco.” → “Pule blocos sem passar do 42 e veja o que sobra. Sobra zero quer dizer que a posição fecha um bloco.”
- Aula 4, momento 1, fala do passo seguinte: “Isso, 10 pares ao todo. Agora tire o proibido: 10 − 1.” (a resposta da lacuna seguinte) → “Isso: esses são todos os pares. Agora tire só o do cadeado.”; erros novos 8, 9 e 6 (tirar a linha, a coluna ou as duas); dica nova “Primeiro conte a tabela toda, até a casa do cadeado. Depois tire só ela.”
- Aula 4, previsões: “2 símbolos e 5 molduras: há mais de 7 pares?” → “3 símbolos, 4 molduras e um par proibido. Há mais de 10 pares permitidos?”; “4 símbolos, 4 molduras, 1 proibido. Passa de 12?” → “4 símbolos, 5 molduras e um par proibido. Os permitidos chegam a 20?”; momento 2 ganhou os erros 15, 16 e 12 (a linha da lua, a coluna do hexágono, as duas).
- Rever (“No vídeo:”): os quatro do protótipo diziam a resposta (“O maior é 430.”, “Um terço dessas é 2; sobram 4.”, “Na posição 23 fica o círculo.”) ou os dados do caso; agora citam frases ditas nos clipes 1 e 2, sem resposta (copiados para o core pelo `rever_no_core.py`).

**O que ficou num molde de código compartilhado** (`packages/core/src/activity-games/explorador/k1.ts`, usado por todas as faixas; as falas não foram mudadas):
- Aula 1, momento 1: a fala que abre o registro, “Agora complete o registro: 900 + 50 + 0 é igual a quanto? Use o teclado.”, mostra as parcelas; o registro é ler a soma delas.
- Aula 1, momento 2: o número errado com a centena certa recebe “707 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.”, que nomeia o algarismo da dezena.

**A mecânica da barra mudou para a aula 2** (para a aula ter caso próprio): a barra só aceitava 6, 12, 18 ou 24 peças, e as quatro já eram de outras faixas.
- `packages/core/src/activity-games/explorador/k1.ts`: `pecas` vai até 36 (`CON_FRACOES_MAX_PECAS`, continua múltiplo de 6); os limites da jogada (`corte`, `cortes`, `terco`, até 35) e da solução (`sobram`, até 36) acompanham; as tesouras só valem até 24 peças (`CON_FRACOES_MAX_PECAS_TESOURAS`; a config com tesouras acima disso é recusada: com mais de 24 os botões de 56 px não cabem entre as peças).
- `packages/member-shell/src/components/activity-library/games/explorador/k1-fracoes.tsx`: a largura da peça fica como era até 24 peças (80 até 12, 40 até 24) e passa a 32 px com 30 peças e 28 px com 36, para a barra com os três cortes caber no quadro de 1152 (72 + 36 × 28 + 3 × 16 = 1128). Os cortes, os rótulos e o colchete do inteiro já se posicionam pela peça; o registro não depende dela.
- As faixas que usam a barra de 6 a 24 peças não mudam: o `catalogos.ts --comparar` só mostra momentos `arquiteto/`, e os testes do Construtor, do Inventor, do Visionário, do Realizador e do protótipo do Arquiteto que tocam a barra passam (core e DOM).
- ⚠️ Falta conferir num navegador de verdade a barra de 30 e de 36 peças (as peças de 28 e 32 px, os cortes, as partes usadas com o rótulo “usada” e o colchete do novo inteiro): o teste de DOM confere os toques, não o desenho.

### Módulo 2 · aulas 5 a 9

- Aula 5, momento 1: as falas fixas “6 peças e ainda nenhuma caixa com 4” (dizia a lacuna do pior caso) e “Complete: 6 + 1 é quanto?” → “Pior caso montado e ainda nenhuma caixa com 5. Ponha mais uma.” e “Complete o registro.”; o retorno “Some a peça que fez 4: 6 mais 1.” → “Conte a peça que fez 5, junto com as do pior caso.”; a previsão “bastam 4 peças?” → “pede 10 peças, 5 em cada?” (o engano de quem pensa em todas as caixas cheias). Momento 2: a previsão “14 ou mais?” → “Uma caixa a mais e a mesma meta de 5. Quantas peças a mais para garantir?”.
- Aula 6, momento 1: o retorno “A toca a cada 12 s: some 12 ao 24.” (dava o terceiro toque) → “Os toques de A vão de 18 em 18. Confira o toque que vem depois do 36.”; a dica pede o menor número das duas listas. Momento 2: as falas dos toques “B toca aos 24, 48, 72” e “A toca aos 16, 32, 48” listavam o encontro → “confira os toques de B, de 35 em 35” e “de A, de 14 em 14”; a dica passa a pedir a decomposição (14 = 2 × 7, 35 = 5 × 7).
- Aula 7, momento 1: a dica pede a sobra menor que o divisor; os erros 3 e 5 do número de grupos têm fala própria. Momento 2: o erro 6 (esqueceu o + 5 da máquina) tem fala própria.
- Aula 8, momento 1: o retorno “Conte de novo: 3 + 5 dá 8, mais 7.” (fazia a conta) → “Some os três cartões: junte dois e depois o terceiro.”; a dica traz 2k + 1. Momento 2: a dica “conte as casas: 25, de 2 em 2” → “pense no total de casas: cada dominó cobre duas”.
- Aula 9, momento 1: os retornos “2 é o menor”, “4 são as duas barras”, “Some o menor e o pedaço.” → “Esse é o menor…”, “Essas são as duas barras iguais juntas.”, “O maior é o menor com o pedaço de volta.”; a dica chama o menor de x. Momento 2: a dica traz x + y = 35 e x − y = 9; erros novos para 13, 26 e 44.
- As falas de molde que entregavam a resposta saíram com um campo novo no código compartilhado, `semAntecipar: true` (opcional na config de `aula_inv_restos` e de `aula_inv_paridade` em `packages/core/src/activity-games/explorador/n1.ts`; ausente = como antes, então o Inventor 5 e 6 e as faixas que partem deles não mudam). O Arquiteto liga o campo nos dois momentos das aulas 7 e 8 (`qa2-casos.ts`). Com ele:
  - aula 7, momento 1: “4 grupos. Ainda cabe outro?” → “Ainda cabe outro? Tente mais um grupo de 4.”; “Só sobra 3: não cabe outro grupo de 4. Complete o registro: quantos grupos?” → “Não cabe outro grupo de 4. Complete o registro: quantos grupos você fez?”;
  - aula 7, momento 2: “Isso: resto 4. Será sorte? Teste outro cartão.” → “Isso. Será sorte? Teste outro cartão.”; “De novo resto 4! Conclua: o resto é sempre quanto?” → “De novo a mesma casa! Conclua: o resto é sempre quanto?”;
  - aula 8, momento 1: “27: ímpar. Uma bolinha ficou sem par. Complete: 7 + 9 + 11 = ?” → “Os três juntos. Olhe a bolinha sozinha e complete a soma.”; na tela (`member-shell/.../n1-paridade.tsx`), o cartão dos três juntos mostra “= ?” até o registro da soma estar certo (no 2º trio, até a escolha) e o selo par ou ímpar só depois da escolha; juntar os três no 2º trio diz “Os três juntos. Olhe a bolinha sozinha e escolha: par ou ímpar?” em vez da soma e da paridade;
  - aula 8, momento 2: o tabuleiro sem lugar para mais um dominó dizia “8 casas cobertas e 1 sem dominó” antes da lacuna da sobra; agora diz “Não cabe mais nenhum dominó. Conte as casas.”.
  Ficam na tela, por serem o próprio material que se lê: o contador “soltas” e as bandejas (aula 7, momento 1), o relógio de restos e a lista dos testes já conferidos (momento 2), e a casa amarela que o tabuleiro marca depois de “Contar as casas” (aula 8, momento 2). Testes: os casos novos de `packages/core/tests/aulas-arquiteto-casos-2.test.ts` (com o campo, as falas novas; sem ele, as de antes, também no Inventor 5 e 6) e a fixture de DOM do módulo.

### Módulo 3 · aulas 10 a 16

- Aula 10, momento 1: o retorno “Some os dois números da linha marcada: 5 e 2.” → “Some os dois números da linha marcada.”; “5 é um maior só” → “Esse é um maior só.”; “7 é só a soma. Junte as duas condições: 7 + 3.” (a conta da lacuna) → “8 é só a soma. Junte também a outra condição, a diferença.”. Momento 2: a dica “Procure o par com diferença 0: o ponto cai no eixo.” → “Procure o par com diferença 4: o ponto cai na linha tracejada.”; o retorno “Leia o maior na linha com diferença 0.” → “Leia o maior na linha em que as duas condições batem.”; erro novo para o menor (1); a previsão “Os dois números vão ser… iguais/diferentes” (trivial com diferença 0) → “O menor dos dois vai ser menos que 2, exatamente 2 ou mais que 2?”.
- Aula 11, momento 1: “Confira: 200 mais os 40 do aumento.” → “Confira: 400 mais o aumento que você achou.”; “reparta 240 em 4 partes” → “reparta o novo valor em 4 partes iguais”; “240 menos os 60 que saíram” → “520 menos o quarto que saiu”; erro novo para 30 (a taxa no lugar do valor). Momento 2: erros novos para 210 (taxas juntadas ou base velha, que aqui dão o mesmo), 150 e 65.
- Aula 12: o retorno da lacuna dos metros “Quantos 100 cabem em 6000?” (a divisão pronta) → “Cada 100 cm é 1 m. Divida os centímetros por 100.”, nos dois momentos; momento 2: a primeira dica pede para medir antes (o segmento é outro), erro novo para 105 (o segmento de antes, 3 cm), e a previsão “A escala passou para 1 : 4000. E a distância de verdade? Dobra, fica igual ou cai pela metade” → “A escala passou de 1 : 2500 para 1 : 3500. A distância vai passar dos 75 m de antes?” (fica abaixo: quem aplica a proporção sem medir erra).
- Aula 13, momento 1: “Tire 2, não some: 7 menos 2.” (a conta da lacuna) → “Tire 3 dos dois lados; não some.”; “x + 2 = 7: que x mais 2 dá 7?” → “Tire 3 dos dois lados da igualdade e leia o x.”. Momento 2: erro novo para 2 (a saída de f em x = 0); a previsão compara com o x = 4 do momento 1.
- Aula 14, momento 1: “Aqui some os quadrados: 144 + 256.” → “Aqui some os quadrados dos lados.”; “Some os números dos dois quadrados: 144 e 256.” → “Some os números dos dois quadrados.”. Momento 2: a dica pede comparar com o triângulo de antes; erros novos para 225 (o fator da área na distância) e 25 (a AB de antes); a previsão ganhou “Fica 9 vezes maior”.
- Aula 15, momento 1: “12 = 6 × 2 … São 4 cópias de 6.”, “6 + 4 soma. São 4 cópias, cada uma de área 6.”, “36 = 6 × 6. São 4 cópias de 6.” e “Cada cópia tem área 6. Junte as 4.” (a conta da lacuna) → “A área segue as cópias que cobrem o maior.”, “Cada cópia tem a área inteira do menor.”, “Use o número de cópias.” e “Junte todas as que cobrem o maior.”. Momento 2: “Veja: 2 cópias cobrem só metade.” (dava o dobro) → “Veja quantas cópias cabem no maior.”.
- Aula 16, momento 1: “Aqui são os quadrados: 676 − 100.”, “tire 100 de 676” e “Confira a conta: 676 − 100.” → “Aqui são os quadrados, não os lados.”, “tire o quadrado do lado.” e “Confira a subtração: o quadrado da diagonal menos o quadrado do lado.”. Momento 2: a dica “Tire os quadrados, não os lados: 2704 − 400.” → “Tire os quadrados, não os lados.”; erro novo para 35 (a soma dos quadrados); a previsão “o outro lado também dobra?” → “maior ou menor que 20?”.
- As falas de molde de `explorador/q1.ts` que entregavam um número antes do registro: resolvidas só no Arquiteto por um campo opcional da config, `semAntecipar: true` (o mesmo nome do `n1.ts`, do `k4.ts` e do `k5.ts`; schema estrito; ausente = as falas de antes), ligado em `qa3-casos.ts` nas aulas 10, 13 e 16. O protótipo (`AULAS_ARQUITETO_BASE`), o Visionário e o Realizador não têm o campo e continuam iguais (o teste do módulo prova as duas coisas: sem o campo, a fala e a tela de antes; com ele, as novas):
  - aula 10 (`arqCandidatosFala.achou`): momento 1, “7 − 1 = 6: o ponto cai na linha. Volte ao enunciado: 7 + 1 = ?” (dizia a diferença, a lacuna 2) → “O ponto cai na linha. Volte ao enunciado: 7 + 1 = ?”; momento 2, “5 − 1 = 4 e 5 + 1 = 6: as duas batem. Qual é o maior?” → “Achou o par que cumpre as duas condições. Leia o maior dele.”;
  - aula 13 (`arqRegrasFala`): ao avançar até o empate, “x = 4: f dá 11 e g dá 11. Achou? Toque na coluna.” (anunciava a coluna) → “… Compare as duas saídas.”; ao tocar a coluna, momento 1, “Empate em x = 4: as duas dão 11. Confira pela regra: tire x dos dois lados.” (dizia o x, a lacuna 2) → “As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.”; momento 2, “As duas dão 14 nessa coluna. Para qual x?” → “As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.”;
  - aula 16 (a tela, `member-shell/.../q1-pitagoras.tsx`): o pedido do lado, sempre visível no momento 1, dizia o quadrado antes da lacuna dele (“o lado: que número vezes ele mesmo dá 225?”) → “… dá esse quadrado?” até o quadrado ser registrado.
- O que ficou como está, conferido nas quatro mecânicas do `q1.ts`:
  - o par certo da aula 10 continua na tabela (é o teste dos candidatos), e o registro do momento 1 mostra “maior + maior = 8 + 6 =”, a estrutura do protótipo (os dois dados, não a resposta);
  - a coluna do empate da aula 13 mostra o x e as saídas (é a tabela);
  - a aula 15 fica como está: as figuras são fixas no código (`ARQ_SEMELHANCA_FIGURAS`), e são do Arquiteto (o Visionário 15 e o Realizador 36 é que partem dele); as falas da semelhança não dizem um valor de lacuna vazia (“Área × 4. Agora: 4 cópias de área 6 dão quanto?” vem depois da lacuna do fator);
  - aula 16, momento 2: o retorno de número do código diz “v × v = …, mas o quadrado do outro lado é 841 − 400.” (a subtração, não a resposta).

### Módulo 4 · aulas 17 a 22

- Aula 17, momento 1, o retorno do 900 dizia a contagem (“de um canto saem 3”) → “10 × 180 conta um triângulo por lado. Use os triângulos que você contou.”; o outro número dava a conta (“3 × 100 + 3 × 80”) → “Confira a conta: 180 é 100 + 80. Multiplique cada parte pelos triângulos e some.”; dica nova: “Conte os triângulos pintados antes de pensar na soma.”. Momento 2: o retorno do 1080 dizia “De um canto saem 4 triângulos” → “11 × 180 conta um por lado. Conte os triângulos pintados.”.
- Aula 18, momento 1, o erro da soma dava a conta (“São 2 camadas de 30: 30 × 2.”) → “42 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 42.”; o outro número dava a resposta (“Três pirâmides fazem 60. Divida 60 em 3 partes iguais.”) → “Três pirâmides iguais encheram o prisma. Que parte do prisma é uma delas?”; novo retorno para o terço só da base (14). Momento 2: “Um terço de 96, e não de 48.” (dava o prisma) → “27 é um terço da base: a altura ficou de fora.”; a previsão “O volume passa de 20?” (trivial) → “A base ganhou 39 cubinhos por camada (de 42 para 81). O volume da pirâmide ganha 39 também?” (ganha menos: 26).
- Aula 19, momento 1: “4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.” → “12 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.”; “Faça 4 × 3 e divida por 2. Confira com a lista.” → “Cada fila da lista é uma escolha de 2 posições, entre as 4, para os separadores. Confira a conta com a lista.”. Momento 2: “São 6 posições. Escolha 2 para os separadores: 6 × 5, e divida por 2.” → “Cada fila é uma escolha de 2 posições, entre as 6, para os separadores. Trocar os dois não faz fila nova.”.
- Aula 20, momento 1: o retorno da 2ª fração dizia o denominador (“A A que saiu não voltou: sobram 6 peças.”) → “A A que saiu não voltou: conte de novo as peças da urna.”; “são 2 A e 5 B” → “conte quantas há de cada”; a previsão “mais ou menos provável que tirar uma A?” → “Sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida?” (a dependência, que é o assunto). Momento 2: “Na 2ª retirada não é mais metade: são 3 A em 7.” → “Na 2ª retirada não é mais metade: a urna mudou.”.
- Aula 21, momento 1: “Dá para saber, sim. A regra garante: todo triângulo é listrado.” → “Dá para saber, sim: a regra não deixa nenhum círculo de fora, nem o virado.”. Momento 2, a segunda dica dizia o caminho até a resposta (“Procure um cartão listrado que respeite a regra sem ser triângulo.”) → “Leia o porquê de cada linha da tabela: o que a regra proíbe de verdade?”.
- Aula 22, momento 1: “Olhe o desenho: uma peça ficou sem par.” (a resposta) → “Olhe o desenho: conte as peças que ficaram sem par.”. Momento 2: “5 + 8 não dá 12. Conte de novo: 5 mais 8.” → “15 é a soma do começo. Agora some o alvo: 6 mais 10.”.
- O “No vídeo:” de todos os momentos sai dos vídeos novos e não tem número nem resposta (o `rever_no_core.py` copia para o core, e o teste do módulo confere a cópia).

Ficou num molde de código compartilhado (mecânica usada também por outras faixas, não mudado): na 17, depois da contagem certa, “8 triângulos. Cada um tem 180°. Quanto é 8 × 180?” (`k5.ts`); na 18, “Complete o registro: 42 × 2 = ?” e “Três pirâmides encheram o prisma! Complete: 84 ÷ 3 = ?” (`n2.ts`); na 19, “Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?” (`q2.ts`, mas a lista já mostra as seis filas nesse ponto); na 20, a fração das duas errada recebe “Multiplique: em cima 3 × 2, embaixo 7 × 6.” (`n2.ts`, `urnaFala`); na 22, “Olhe o histórico: todos são ímpares! E 6 é par. Registro: 11 em pares, sobra quanto?” (`n3.ts`). Todas dão a conta da lacuna seguinte ou a observação que leva a ela, não o número; mudar exigiria mexer na mecânica das outras faixas.

### Módulo 5 · aulas 23 a 30

- 25, momento 2, retorno da lacuna da mediana: “15 é a média, a conta dividida. A mediana é a barra do meio.” (dizia a resposta da lacuna seguinte) → para 16: “A mediana não é uma conta: é a barra do meio, com a fila em ordem.”
- 28, momento 1, dica: “Leve a 2ª barra até a 1ª: a parte igual some e sobra 1 inteiro.” (respondia a previsão “o que sobra?”) → “Leve a 2ª barra até a 1ª: a parte que as duas têm igual some. Olhe o que sobra.”
- 28, momento 2, dica: “Tire a 2ª da 1ª: o que sobra é 1 inteiro.” (respondia a previsão “a conta ainda dá o inteiro?”) → “Tire a 2ª da 1ª e olhe o que sobra. Depois confira o par nas duas barras.”
- 29, momento 2, dica: “A máquina terminou com × 3. Desfaça esse primeiro.” (respondia a previsão “o primeiro a desfazer muda?”) → “Olhe qual passo a máquina fez por último. Desfaça esse primeiro.”
- 30, momento 2, retorno: “Os números agora vão de 2 a 10: a soma de todos é 54.” (dava a soma intermediária) → para 27: “27 era a soma com 5 a 13. Agora os números vão de 7 a 15: some todos de novo.”
- Previsões: 25 M1 “A mediana vai ser um dos três números?” → “Com 14, 2 e 5, a média e a mediana vão dar o mesmo número?” (prepara a revisão, em que o colega usa a média); 26 M1 “os dois números são quase iguais?” → “O menor fica abaixo de 10?” (estimativa: metade de 23 menos metade de 5); 26 M2 “O maior passa de 7?” → “A diferença é maior que o menor dos dois?”; 27 M2 “O total passa de 27?” (óbvio com 15 + 12) → “O total passa de 50?”; 30 M1 “passa de 10?” → “passa de 30?” (a certa passou a ser “Não passa”); 30 M2 compara com o caso novo do momento 1 (“De 5 a 13 para 7 a 15, cada número cresceu 2”; opções 2, 6 e 18). Nas 24 M1 e M2 a opção certa mudou com os números (“Mais que 4”; a lua vale mais).
- Retornos novos para erros típicos: 24 M1 o 9 (18 ÷ 2, que reparte os soltos); 24 M2 o 43 (duas estrelas e uma lua); 26 M1 o 4 (tirou o pedaço em vez de devolver); 26 M2 o 15 (metade arredondada) e o 42 (somou o pedaço); 27 M1 o 37 e M2 o 90; 29 M1 o 96 (desfez o × 3 primeiro), o 42 e o 46; 30 M1 o 45 (soma de 1 a 9) e o 9 (÷ 9); 30 M2 o 29 (“cada linha cresce 2”) e o 11 (÷ 9).
- Rever: os 16 do protótipo traziam a resposta ou os números do caso (“12 ao quadrado é 144”, “Retire 6: sobram 10. Divida por duas peças: 5.”, “a mediana é a do meio: 8”, “o maior é 6”, “13 mais 11 menos 3 é igual a 21”, “de valor 11”, “(17 − 5) ÷ 2 = 6”, “45 ÷ 3 = 15”); os novos citam frases ditas nos clipes 1 e 2, sem algarismo nem resposta (`rever=` de cada aula em `m5.py`; o core recebe pelo `rever_no_core.py`).
- Molde de código compartilhado: nenhuma mudança de mecânica foi preciso. As falas fixas das mecânicas dão a conta do passo, não o resultado (“Desfazer o − 7 é somar 7. Quanto é 32 + 7?”, “Isso: os 8 ficam no meio. Quantos usam só A? 34 − 8.”, “Complete: 23 − 5 = ?”, “Reduzido = 17 − 11 = ?”), e nenhuma diz a resposta de uma lacuna ainda vazia: o teste do core joga o caminho certo passo a passo e confere cada fala. Na 25 M1, a mediana é um dos dados (5), como em toda mediana de três valores: a fala do começo sempre mostra o número.

### Módulo 6 · aulas 31 a 38

- Aula 31, momento 1: o erro da soma “1620 usa os 9 lados. Use os 7 triângulos: 7 × 180.” e o outro “Confira a conta:
  7 × 100 + 7 × 80.” montavam a conta da resposta → “2520 usa os 14 lados. Use os triângulos que você contou.” e
  “Confira a conta: cada triângulo vale 180, e 180 = 100 + 80.”; erro novo: os 14 lados tomados como triângulos. Dica
  nova: “Conte os triângulos antes de multiplicar.”; a revisão ganhou o cartão “São 13 triângulos: só o canto amarelo
  fica de fora.”. Momento 2: erros 2160 (o de 14 lados), 2340 (um triângulo por lado) e 1800 (as diagonais × 180).
- Aula 31, previsões: “De um canto do polígono de 9 lados saem quantos triângulos?” (a pergunta da lacuna, com a
  resposta entre os botões) → “A soma dos ângulos do polígono de 14 lados passa de 2000°?”; “Com 7 lados, a soma é menor
  que 1260?” → “De 14 para 13 lados, quanto a soma dos ângulos diminui?” (1°, 180° ou 360°).
- Aula 32, previsões: “31 peças em caixas de 5: bastam 6 caixas?” → “45 ÷ 6 tem quociente 7. O número de caixas é o
  quociente?”; “47 em caixas de 6: vai sobrar peça depois das caixas cheias?” → “Antes de guardar: 33 é múltiplo de 5?”.
  O erro “Sobraram 5 peças fora.” do momento 2 ficou sem o número: “Sobraram peças fora. Elas também precisam de caixa.”
- Aula 33: erros novos de subtração sem troca, conferidos pela soma (“Confira somando: 6280 + 820 passa de 7000.” e
  “4325 + 775 passa de 5000.”); previsão “Ainda cabe mais de 1 kg?” → “Ainda cabe mais de meio quilo?”.
- Aula 34: erros novos 60 (“60 é uma hora inteira. Conte de 13h40 até 14h.”) e 100 (“Esse tirou 40, o minuto do relógio.
  Tire só o pedaço antes das 14h.”); previsão “passa das 10h por mais ou menos de 1 hora?” → “passa das 14h por mais,
  por menos ou por exatamente 2 horas?”; momento 2 “O filme passa das 15h por mais de 1 hora?” → “O torneio passa das
  17h por mais de 1 hora e meia?”.
- Aula 35: previsões “O retângulo mais comprido, 1 × 12, tem o menor contorno?” → “Quantos retângulos diferentes cabem
  na lista de 18, contando o 1 × 18?”; “Com 24, o menor contorno vai ser o mais parecido com um quadrado?” → “Com 21
  quadradinhos, dá para fazer um retângulo de 2 linhas?”; dica “Teste todas as linhas.” → “Teste as linhas uma a uma, de
  1 até 6.”; erro novo “6 é só um lado.”. Os retornos “Some os 4 lados: 2 + 9 + 2 + 9.” seguem o molde do protótipo
  (a soma a fazer, sem o resultado).
- Aula 36: a fala do começo do momento 1 era a fala da mecânica (“Comece pelas unidades: 6 − 6.”) → “Calcule 6004 − 2738
  no quadro, das unidades para a esquerda. Quando faltar, troque.”, com a dica nova da troca que começa no milhar;
  previsão “4006 − 1756 dá mais ou menos que 2000?” → três faixas em volta de 3000 e 3500; “3005 − 1248 vai precisar de
  troca?” → “quantas trocas o quadro vai precisar?”.
- Aula 37: previsões “26 × 15 passa de 300?” → “32 × 14 passa de 450?” (não passa por dois); “34 × 12 passa de 400?” →
  “37 × 22 passa de 800?”.
- Aula 38, momento 1: o erro “5 é o que sobrou. Aqui vai quantos grupos.” dizia o resto antes da lacuna do resto → saiu;
  os erros de toque viraram “Os 3 toques de 100 grupos valem 300. Confira as tiradas de cada tamanho.” (o 34 sem o zero)
  e “340 grupos de 7 usariam 2380, mais que 2130.”; momento 2: erros novos 2 (o último algarismo) e 75 (o que vem depois da vírgula). Previsões “dá mais
  de 100 grupos?” → “quantos algarismos tem o número de grupos?”; “o resto pode ser 6?” → “o resto pode passar de 7?”.
- Rever (“No vídeo:”): os dezesseis do protótipo diziam a resposta ou um caso pronto (“São 7 triângulos de 180°: 1260°.”,
  “é preciso a caixa 7”, “sobram 350 g”, “90 menos 15: 75”, “Contornos 26, 16 e 14.”, “Dá 2250”, “somam 364”, “1125 é
  igual a 7 vezes 160 mais 5”); agora citam frases ditas nos clipes 1 e 2, sem resposta (copiados para o core pelo `rever_no_core.py`).

## Mudanças de código nas mecânicas

### Módulo 6 · aulas 31 a 38

- `packages/core/src/activity-games/explorador/k5.ts`, `aula_con_diagonais`: `lados` vai de 5 a 14 (era 5 a 12), a
  jogada aceita até 11 diagonais (cantos 2 a 12) e `AULA_POLIGONO` ganhou `tridecágono` e `tetradecágono`. Só a aula 31
  do Arquiteto usa 13 e 14. O teste do Construtor que usava 13 lados como inválido passou a usar 15
  (`packages/core/tests/aulas-construtor-k5.test.ts`, uma linha).
- `packages/member-shell/src/components/activity-library/games/explorador/k5-diagonais.tsx`: com mais de 12 lados, o
  número de cada triângulo fica com 28 px e letra 18 (os centros ficam a cerca de 31 px; com 36 px encostavam); até 12
  lados, o desenho é o mesmo de antes. Os cantos com 14 lados ficam a cerca de 92 px um do outro, com botões de 60 px.
  ⚠️ **Conferir a aula 31 num navegador de verdade com 13 e 14 lados** (o polígono, os números dos triângulos e os toques
  nos cantos): o teste de DOM conta os triângulos e toca os cantos, mas não mede pixel.
- `semAntecipar: true` (opcional, `true` ou ausente; ausente = como antes; o mesmo nome do `n1.ts` do módulo 2), ligado
  nos dois momentos das aulas 32, 36, 37 e 38:
  - `aula_con_guardar` (`k4.ts`): “7 caixas cheias: 7 × 6 = 42. Quantas peças sobraram?” → “Não cabe mais nenhuma caixa
    cheia. Quantas peças sobraram? Escreva no registro.”; “A caixa com as 3 da sobra também conta.” → “A caixa da sobra
    também conta.”
  - `aula_con_trocas` (`k4.ts`): “Confira no quadro: são 9 dezenas; tire 3.” → “Confira no quadro quantas fichas há nas
    dezenas agora e tire as da conta de baixo.”; “Depois de trocar, a ordem fica com uma a menos: são 9.” → “Depois de
    trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.”
  - `aula_con_produtos` (`k4.ts`): no momento 1, “Corte em dezenas e unidades: 30 e 2.” → “Corte em dezenas e unidades:
    quantas dezenas inteiras cabem no 32?” (a fala que o momento 2 já usava).
  - `aula_con_divisao` (`k5.ts` e `k5-divisao.tsx`): “Sobram 2. Agora o registro: quantos grupos de 7 ao todo?” → “Não
    cabe mais nenhum grupo de 7. Agora o registro: some os grupos de cada etapa.”; com o registro dos grupos, o contador da
    tela mostra as tiradas de cada tamanho (“100: 3 · 10: 0 · 1: 4”) até a lacuna dos grupos ficar certa, e só então o
    total: o zero da etapa vazia fica à vista, e a criança compõe o quociente. O estoque continua mostrando o que resta:
    é o material que a criança lê para achar o resto.
  - O que continua igual com o campo: na tela do guardar, as peças do montinho (a criança conta o material); na das
    trocas, as fichas de cada ordem e as falas “14 unidades! Agora dá: 14 − 8.” (a conta, não o resultado).
- Testes: o `aulas-arquiteto-casos-6.test.ts` do core prova as falas com o campo e, nos protótipos sem o campo, as de
  antes (“6 caixas cheias: 6 × 5 = 30…”, “Confira no quadro: são 10 dezenas; tire 5.”, “Corte em dezenas e unidades:
  20 e 6.”, “Sobram 5…”); a fixture de DOM joga os momentos com as falas novas e mostra que o protótipo sem o campo
  continua com o total de grupos no contador.

## O que o jogo pede acima ou abaixo do 8º e 9º anos, e como o vídeo prepara

### Módulo 1 · aulas 1 a 4

Os quatro brinquedos são de conteúdo de anos anteriores: valor posicional (2º a 4º ano), fração de uma quantidade (5º e 6º), sequência que se repete (4º a 6º) e tabela de pares com um proibido (5º a 7º). O caso próprio sobe o que a mecânica deixa: algarismo repetido (aula 1), as barras novas de 30 e 36 peças, o registro inteiro e a previsão por fração da barra (aula 2), posições maiores e o bloco em outra ordem no momento 2, para que o resto zero não vire “é o quadrado” decorado (aula 3), e tabelas com mais linhas e colunas e os erros de tirar a linha ou a coluna (aula 4). O nível de 8º e 9º ano vem do vídeo, sempre preparando o que o jogo pede e sem resolvê-lo: a notação 100a + 10b + c com o significado de cada letra e a prova por 90(a − b) (aula 1); a fração da fração (1/3 · 3/4) e a fração que sobra independente do tamanho do começo, com o limite dos passos fixos (aula 2); n = 4q + r e n = 3q + r, o que q e r contam e o contraexemplo do último algarismo (aula 3); o princípio multiplicativo a · b · c, a dependência entre etapas como limite e o complemento, comparado com a contagem por casos (aula 4). Nada pede cálculo avançado ou prova formal extensa; os contraexemplos e as condições de validade são ditos em voz e escritos embaixo do objeto.

### Módulo 2 · aulas 5 a 9

- Telas que limitaram o caso: o registro do momento 1 das caixas só cabe ao lado de 2 caixas (`k3-caixas.tsx`, registro em x = 548; pelas coordenadas, o Inventor 15 com 5 caixas e duas lacunas sobrepõe o registro às caixas, o que não foi conferido na tela e fica como pendência do Inventor), e a pergunta do momento 2 só ao lado de até 5; o tabuleiro dos dominós só cabe até 5×5 (o painel começa em x = 476), e o 5×5 é o de todas as outras faixas, então o Arquiteto ficou com o 3×3.
- Abaixo da faixa nas contas: as caixas (4 + 4 + 1), os grupos de 4, o 3×3 e as barras pedem só aritmética. Os vídeos sobem o nível pela justificativa e pela notação: c × (m − 1) + 1 e o mínimo pelo pior caso (aula 5), o MMC pela decomposição com expoentes (aula 6, também no cartão certo e na festa), n = d × q + r e n = 5q + 2 (aula 7; a festa do momento 2 traz 2n + 5 = 7(2q + 1) + 4), 2a + 1, 2d e o limite “par não garante que dá” (aula 8), as equações e o sistema conferidos no problema original (aula 9; a revisão do momento 2 é justamente conferir as duas condições).
- O que o jogo pede e o vídeo prepara exatamente: o plano de cada momento 1 dito e mostrado com as palavras do jogo, o caso do momento 1 no palco e a aposta da previsão; a ideia do momento 2 (cada caixa a mais aceita mais um pior caso; listas contra decomposição; trocar o número pelo resto; contar casas em vez de tentar; as duas condições) no clipe 2.

### Módulo 3 · aulas 10 a 16

- Abaixo da faixa nas contas: os pares que somam no máximo 8 (`soma` de 3 a 8, até 5 pares na tabela), as porcentagens só de 10, 20 ou 30% com desconto fixo de 25% (`k3.ts`), a régua de 0 a 5 cm, as regras com f(x) = 2x + b (b até 4, f(7) até 18) e a malha de 5 quadrados (com a distância inteira, só o triângulo 3-4-5 cabe; o Arquiteto usa (4, 3), que nenhuma outra faixa usa). Os vídeos sobem o nível pela notação e pela justificativa: as equações x + y = 18 e x − y = 4 somadas e a substituição com a condição de validade (aula 10), o fator × 1,5 × 0,8 = × 1,2 e a volta dividindo pelo fator (aula 11), d = c × n e a pergunta “o que mudou?” antes do atalho proporcional (aula 12), f(x) e g(x) com entrada, saída, tabela, expressão e gráfico, e a distância que cai por passo (aula 13), o par ordenado e o fator de comprimento contra o de área (aula 14), k e k × k com o contraexemplo dos retângulos (aula 15), a² + b² = c² com o porquê pelos arranjos e o limite sem ângulo reto (aula 16).
- Fora da ordem do curso: o jogo da aula 14 (do Inventor 10) já pede a soma dos quadrados dos lados antes da aula 16. O clipe 1 da 14 mostra a soma como áreas na malha (64 + 36 = 100, conferida pelos quadradinhos) e avisa que a aula 16 explica o porquê; a aula 16 retoma a malha.
- O título da aula 11 fala de “porcentagens de trás para frente”, que o jogo não faz (só o caminho de ida): o vídeo prepara a volta no clipe 2 (dividir pelo fator acumulado) e a previsão do momento 2 usa o fator (com a base pela metade, o resultado é a metade).
- O que o jogo pede e o vídeo prepara: o plano de cada momento 1 dito e mostrado com as palavras do jogo, o caso do momento 1 no palco e a aposta da previsão; a ideia do momento 2 no clipe 2 (conferir as duas condições; o fator que não depende da base; medir antes de usar a proporção; a distância que cai por passo; o fator de comprimento; k × k para qualquer figura; tirar os quadrados com a hipotenusa identificada).

### Módulo 4 · aulas 17 a 22

- Aula 17: a contagem de triângulos de um canto é de 6º e 7º anos; o Arquiteto pede a justificativa e a forma geral (n − 2) × 180°, e a revisão pede achar a volta do centro. O clipe 1 põe a hipótese à prova num caso conhecido e escreve a notação com o significado de cada parte; o clipe 2 mostra que as duas decomposições são a mesma expressão (propriedade distributiva).
- Aula 18: o terço do prisma fica para o jogo descobrir (os três despejos); o vídeo prepara o B × h com significado, mostra que a hipótese da metade não se sustenta e que a pirâmide é sempre a mesma fração da caixa de mesma base e altura, sem dizer qual. A previsão do momento 2 (quanto a pirâmide ganha quando a base ganha 39) puxa a proporcionalidade, do 8º e 9º anos.
- Aula 19: a contagem com separadores (combinações com repetição) é de olimpíada, acima do currículo; o vídeo a apoia na lista de casos pequenos e na notação k + c − 1 posições, e o jogo continua com listar antes de contar.
- Aula 20: eventos dependentes são do 9º ano no Guia; o jogo pede o produto das frações, e o vídeo prepara a atualização da urna e o produto em outra situação, sem a urna do jogo.
- Aula 21: o “se… então” e a recíproca com contraexemplo são do Guia para a faixa; o cartão é simples (abaixo da faixa), por isso o vídeo leva a ideia à dedução em cadeia e à análise de procedimento, e a revisão do jogo pede o critério.
- Aula 22: o invariante como argumento de impossibilidade é de olimpíada; o vídeo escreve n = 2q + 1 e (a + 1) + (b − 1) = a + b para que a prova valha para qualquer jogada, não só para as testadas.

### Módulo 5 · aulas 23 a 30

- Acima: nada. Abaixo: as mecânicas das aulas 24, 25, 26, 27, 29 e 30 são brinquedos do Construtor e do Inventor (balança, três barras, duas barras, dois aros, máquina de dois passos, quadrado mágico de números seguidos), com limites de tela: a balança vai até 18 cubinhos, o menor das barras do momento 1 cabe numa lacuna de um algarismo, a mediana tem três valores até 15 (até 40 depois da mudança) e o quadrado mágico usa nove números seguidos. Os casos novos usam o que a mecânica deixa para pedir um pouco mais sem aumentar os toques: a lua maior que a estrela, o menor menor que a própria diferença, o meio dos aros grande, a máquina com subtração, o quadrado de 5 a 13 e o atalho de três vezes o crescimento.
- O vídeo leva o mesmo jogo ao 8º e 9º anos: cada ideia vem com a notação e o significado de cada símbolo (x² = A e x = √A; 2m + 30 = 110; x + y = 40 e x − y = 8, somadas; n(A ∪ B) = n(A) + n(B) − n(A ∩ B); 2s + p = 19 e s + p = 12, subtraídas; 4x − 9 = 51 e (8 + 6) × 5; 3L = S), com a conferência no problema original e com a condição de validade de cada estratégia (a raiz principal; a mediana parada só enquanto o valor que muda é uma ponta; a subtração das relações quando as duas compras têm uma parte igual; o atalho quando todos os números crescem o mesmo tanto), como o Guia pede para o Arquiteto (comparar estratégias pelo que tornam visível e pelas condições em que valem; não tomar fórmula memorizada como compreensão).
- Os títulos das aulas 23, 24, 25, 28 e 29 prometem mais do que o jogo faz, e o da 26 descreve outro conteúdo (sinais e frações): o vídeo ensina o que o jogo pede, e o restante fica no resumo editorial e na apostila. Se a equipe quiser o conteúdo do título no jogo, é decisão de produto (mecânica nova), fora deste módulo.

### Módulo 6 · aulas 31 a 38

Os oito brinquedos são de conteúdo de anos anteriores: decompor o polígono em triângulos (6º e 7º), divisão com resto e
o significado do resto (5º e 6º), conversão de massa (5º), intervalos de tempo (4º e 5º), perímetro com área fixa (5º
e 6º), subtração com trocas (3º e 4º), multiplicação por decomposição (4º e 5º) e divisão em etapas (5º). O caso próprio
sobe o que a mecânica deixa: polígonos maiores que os de qualquer outra faixa, de 14 e 13 lados (aula 31), a sobra de 7,5 que engana quem arredonda (32),
números menos redondos com pesos de 20 e de 25 (33), o intervalo de exatamente duas horas e o de pedaços de 25 (34), o
contorno igual à área no 3 × 6 e uma área com só dois retângulos, em que quatro linhas não fecham (35), trocas em cadeia
nos dois momentos (36), a dezena do segundo fator maior que um (37) e o zero no quociente (38). O nível de 8º e 9º vem
do vídeo, sempre preparando o que o jogo pede e sem resolvê-lo: (n − 2) × 180° depois do significado, com o contraexemplo
do quadrado e o limite do convexo (31); a = b × q + r com 0 ≤ r < b e o que o resto significa em cada pergunta (32 e
38); a conversão como multiplicação por mil, conferida pela ordem de grandeza (33); a duração como soma de dois pedaços
e a troca de sessenta, com o calendário como limite (34); a × b fixo, P = 2(a + b) e a prova do mínimo pela lista
completa, não pelo palpite (35); a decomposição que mostra que a troca não muda o valor e a − b = (a − k) − (b − k)
(36); (a + b)(c + d) ligado aos quatro pedaços e (a + b)² como caminho dos produtos notáveis (37). Nada pede cálculo
avançado nem prova formal extensa.

## Quem tem a estratégia que generaliza e quem erra

### Módulo 1 · aulas 1 a 4

| Aula | Estratégia que generaliza (clipe 2) | Quem erra (clipe 3) |
| --- | --- | --- |
| 1 | Debinha (a notação 100a + 10b + c) | Dedé (o zero na dezena) |
| 2 | Dedé (a fração da fração) | Debinha (o quinto das setenta mudas) |
| 3 | Debinha (33 = 3 · 11 + 0) | Dedé (o dia vinte como começo de bloco) |
| 4 | Dedé (o complemento) | Debinha (um horário a menos de cada monitor) |

### Módulo 2 · aulas 5 a 9

| Aula | Generaliza (clipe 2) | Erra (clipe 3) |
| --- | --- | --- |
| 5 | Debinha (o pior caso) | Dedé (escolhe a ordem favorável) |
| 6 | Dedé (a decomposição em primos) | Debinha (o maior como múltiplo do menor) |
| 7 | Debinha (n = 5q + 2) | Dedé (sobra maior que o grupo) |
| 8 | Dedé (d placas cobrem 2d) | Debinha (cinco sozinhas em pares) |
| 9 | Debinha (o sistema) | Dedé (as duas barras iguais tomadas pelo maior) |

### Módulo 3 · aulas 10 a 16

| Aula | Generaliza (clipe 2) | Erra (clipe 3) |
| --- | --- | --- |
| 10 | Debinha (a substituição, que vale sem sinais opostos) | Dedé (toma 26 − 8 pelo preço dos sensores) |
| 11 | Dedé (os fatores, que valem para qualquer preço e voltam) | Debinha (10% da colheita de março) |
| 12 | Debinha (d = c × n, as duas grandezas) | Dedé (metro com mil centímetros) |
| 13 | Dedé (a distância que cai por semana) | Debinha (responde a saída, 17 km) |
| 14 | Debinha (o fator dos lados) | Dedé (a rampa vezes dezesseis) |
| 15 | Dedé (o fator k × k) | Debinha (o vidro cresce como a moldura) |
| 16 | Debinha (tirar os quadrados) | Dedé (o cabo somado como cateto) |

A hipótese posta à prova no clipe 1 alterna também: Dedé (10, 13, 15), Debinha (11, 12, 14, 16).

### Módulo 4 · aulas 17 a 22

| Aula | Generaliza no clipe 2 | Erra no clipe 3 |
| --- | --- | --- |
| 17 | Debinha (de um canto: um lado a mais, um triângulo a mais) | Dedé (o centro sem tirar a volta) |
| 18 | Dedé (a caixa de mesma base e altura) | Debinha (um terço só da base) |
| 19 | Debinha (escolher posições) | Dedé (corta filas que o problema permite) |
| 20 | Dedé (a árvore que atualiza a urna) | Debinha (a urna que não muda) |
| 21 | Debinha (o contraexemplo) | Dedé (troca o todo por “pode falhar”) |
| 22 | Dedé (a soma que não muda) | Debinha (um passo que o jogo não permite) |

### Módulo 5 · aulas 23 a 30

| Aula | Estratégia que generaliza (clipe 2) | Solução em linhas revisada (antes do jogo) |
| --- | --- | --- |
| 23 | Debinha (cercar entre quadrados, olhar o final, conferir o exato) | a do Dedé (“é perto, então é dezessete”) |
| 24 | Dedé (começar pela pista com um símbolo só) | a da Debinha (tentativa que confere uma pista só) |
| 25 | Debinha (só a ponta mudou: o meio fica, a média sobe a mudança repartida) | a de um colega (“a média subiu, e a mediana também”) |
| 26 | Dedé (as duas equações somadas) | a de um colega do clube (o par que só confere a soma) |
| 27 | Debinha (as regiões mostram se as partes se cruzam) | a do Dedé (tira o meio de novo das regiões) |
| 28 | Dedé (tirar uma relação da outra, com a condição) | a de um colega (o par conferido numa relação só) |
| 29 | Debinha (do último passo para o primeiro) | a do Dedé (confere rodando fora de ordem) |
| 30 | Dedé (o atalho de três vezes o crescimento, com a condição) | a da Debinha (“cada linha cresce dez”) |

As aulas 23 a 30 não têm o clipe 3 (“Revisão com critério”): o Faça você fecha a aula, e a revisão da solução do colega acontece no próprio jogo. O gesto dela vem antes, no clipe 2 de cada aula (a solução em linhas, a pausa para achar a linha e o critério que a pega).

### Módulo 6 · aulas 31 a 38

As aulas 31 a 38 não têm o clipe 3 (`conferir`); a revisão com critério de uma solução escrita em linhas fica no clipe 1,
antes do jogo, e quem escreve a solução com a falha é a outra pessoa.

| Aula | Estratégia que generaliza (clipe 2) | A solução em linhas com a falha (clipe 1) |
| --- | --- | --- |
| 31 | Debinha (um lado a mais, um triângulo a mais) | Dedé (os triângulos até o centro) |
| 32 | Dedé (a = b × q + r) | Debinha (arredondar 3,47 para 3) |
| 33 | Debinha (completar em saltos e conferir somando) | Dedé (1350 − 2) |
| 34 | Dedé (o pedaço até o marco) | Debinha (o minuto do relógio como o que falta) |
| 35 | Debinha (parar quando as linhas passam das colunas) | Dedé (a lista que pula o 3 × 12 e o 6 × 6) |
| 36 | Dedé (as trocas, que valem sempre) | Debinha (o menor do maior em cada coluna) |
| 37 | Debinha (o retângulo que vira álgebra) | Dedé (só dois pedaços) |
| 38 | Dedé (as etapas, que mostram o resto) | Debinha (o zero que some do quociente) |

<!-- fim dos módulos -->

## O que fica para depois desta revisão

- **Staging e deploy.** O curso publicado em staging ainda tem os sete vídeos por aula, os títulos de parte, os objetivos, o jogo e o “No vídeo:” antigos. Valem depois de reimportar os 38 manifestos no Admin (a prévia lista os 88 vídeos aposentados pelo `retireBlockKeys`; os ids que ficaram não mudaram) e de o core e o member-shell novos subirem no deploy (os casos próprios, o `semAntecipar`, a barra de 30 e 36 peças e o polígono de 13 e 14 lados).
- **Conferir num navegador de verdade.** A barra de 30 e 36 peças (aula 2), o polígono de 13 e 14 lados (aula 31), o cartão “= ?” da paridade (aula 8), o contador por etapa da divisão (aula 38) e o pedido do lado do Pitágoras (aula 16). Os testes de DOM jogam cada momento só com toques, mas não medem o desenho.
- **Voz e pausas.** Gerar a voz da Helena com o `.elevenlabs.txt` de cada aula, ouvir, e conferir na montagem as pausas de 3 s, o tempo das contas e da notação e a leitura dos números por extenso (o storyboard estima pela fala).
- **Acervo.** Desenhar o que o [README](README.md) lista como faltando: as poses do Dedé e da Debinha Arquiteto (as mesmas das outras faixas, no corpo de 13 e 14 anos), os figurinos de escola e de treino, o quadro de investigação, o cartão do plano e a solução em linhas (três componentes), os 38 palcos do jogo, os cenários e os objetos. Montar a aula 2 como piloto.
- **Ensaio.** Acompanhar a aula piloto com três pessoas da faixa, como pede a proposta: o que já sabem, as previsões, as pausas, a comparação dos dois métodos, a notação, o Faça você com a revisão do colega e o vídeo de revisão com critério depois do jogo. Teste automatizado não comprova compreensão.
- **Apostila, matriz e fontes.** A apostila não foi regerada (as páginas “Veja o raciocínio” continuam com os exemplos antigos), e a `matriz-de-cobertura.csv`, o campo `experiencia` do `curso-editorial.json` e o `fontes.md` (que ainda diz “avatar docente ainda a definir entre Helena e Júlio”) só mudam com a regeneração completa (`gerar_conteudo.py` sem opção), que reescreve todas as faixas.
- **Títulos.** Trocar um título pede mudar o `modulos.md`, a apostila, o `catalogo-staging.json` e as aulas publicadas em staging juntos; fica como decisão de produto.
- **Visionário e Realizador.** Continuam com os protótipos do Arquiteto (`AULAS_ARQUITETO_BASE`): os números repetidos do Construtor e do Inventor, as dicas que entregavam a resposta e o “No vídeo:” de antes. Corrigir na revisão dos vídeos e dos jogos de cada faixa. As figuras da aula 15 (semelhança) são fixas no código e são do Arquiteto; o Visionário 15 e o Realizador 36 partem dele.
- **Fora desta revisão.** O `gerar_conteudo.py --faixa explorador --check` e o `--faixa construtor --check` acusam roteiros fora da fonte: o commit `ce97b5148c` (Faísca com o Zappy em cena) mudou o texto do cabeçalho dos roteiros flat 2D no gerador sem regerar essas duas faixas. O Inventor 15, pelas coordenadas da tela das caixas, pode sobrepor o registro às cinco caixas do momento 1 (não conferido na tela).

## Revisão do Faça você (22/12/2026)

Os 76 momentos do jogo revistos pela régua da Faísca ([REVISAO-DAS-EXPERIENCIAS.md](../../../REVISAO-DAS-EXPERIENCIAS.md)), na medida dos 13 e 14 anos: o pedido diz uma ação por vez, sem repetir o dado que a tela já mostra; as dicas e os retornos dizem o que olhar, sem a conta pronta da lacuna; o balão cabe em duas linhas num tablet de 1024 px. Tudo nos casos (`explorador/qa1-casos.ts` a `qa6-casos.ts`); os números, os vídeos e o "No vídeo:" não mudaram.

- **Pedidos de três linhas** (4/1, 5/2, 15/1, 24/1, 31/2, 35/1) agora têm duas. Exemplos: "Duas peças iguais e mais 4 cubinhos equilibram 18. Tire 4 cubinhos dos dois lados, um de cada vez." → "Tire os 4 cubinhos soltos dos dois lados da balança, um de cada vez."; "3 símbolos e 4 molduras. Toque num símbolo para testar cada moldura. A casa do cadeado é proibida." → "Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.". A 15/1 vem da fala da mecânica: `pedidoCurto` (`q1.ts`, só no momento 1, ausente = como antes) troca a fala do começo pela de duas linhas.
- **Pedidos que repetiam a tela ou eram confusos** (1/1, 1/2, 2/1, 2/2, 3/1, 3/2, 4/2, 6/2, 20/2, 22/1, 25/1, 34/1, 34/2): "Estrela, círculo, quadrado... Qual fica na posição 38?" → "Qual símbolo fica na posição 38?"; "Agora 14 s e 35 s, sem o registro do meio." → "Agora o sino toca a cada 14 s e o apito, a cada 35 s."; "Em quantos minutos passa das 14h?" → "Quanto dele fica depois das 14h?".
- **Dicas que davam o passo ou a conclusão**: "Sobra zero quer dizer que a posição fecha um bloco" (3/2), "14 = 2 × 7 e 35 = 5 × 7" (6/2), "é a diagonal" (16/1), "A sobra também precisa de caixa" (32/1), "a troca começa no milhar" (36/1 e 36/2). Ex.: "Decomponha os dois: 14 = 2 × 7 e 35 = 5 × 7." → "Decomponha 14 e 35 em primos. Que primo os dois têm em comum?".
- **Falas e retornos com a conta pronta da lacuna**: "Agora 400 + 120." e "Agora 520 − 130." (11/1), "3 × 2500 é igual a quanto?" (12/1), "x + 7 menos x" (13/1), "4 + 4 é quanto?" (5/1), "4 mais 11" e "6 mais 10" (22/2), "7 mais 7 mais 4" (24/1), "Some 4 + 7 + 37" (25/2), "Some as três regiões: 26, 8 e 19" (27/1), "34 menos 21" e "21 − 13" (28/2, que não tem a conta no registro), "32 mais 7" e "Reparta 39 em 3" (29/1), "Reparta 81 em 3" (30/1), "Some os 4 lados: 2 + 9 + 2 + 9" (35/1 e 35/2), "some: 4615 mais 4386" (36/2). Ex.: "Isso: 30% de 400 é 120. Agora 400 + 120." → "Isso: 30% de 400 é 120. Com o aumento, quanto ficou?".
- **Telas.** Conferidas num navegador (1024 × 768, fixture do community-kids): os 76 balões com duas linhas. A semelhança do Visionário (retângulo 5-12-13) tinha o título "menor: área 30" coberto pela etiqueta do 13: o título subiu (`q1-semelhanca.tsx`). Na separação com `listar` (Visionário 11 e Realizador 38), a fala depois da lista repetia a conta do registro ("7 × 6 ÷ 2 = ?") e passava de duas linhas: saiu a conta (`q2.ts`). As falas do momento 1 de `aula_arq_sistema`, `aula_arq_separadores` e `aula_arq_semelhanca` que leem a conta ("Complete: 28 − 17 = ?") ficaram: o registro do momento 1 mostra essa conta na tela por desenho.
- **Fica com outro dono.** A 5/1 (duas caixas e dez peças, o caso do vídeo) põe a 9ª e a 10ª peça numa terceira fileira, fora da bandeja e do tabuleiro: o desenho de até duas caixas do `k3-caixas.tsx` (Construtor) tem lugar para 8 peças.
