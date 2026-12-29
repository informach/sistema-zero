# Matemática do Inventor em flat 2D: o acervo da produção

Curso **Estratégias para problemas novos** (Inventor, 11 e 12 anos, 6º e 7º anos): 32 aulas, 82 clipes, cerca de 114 minutos de vídeo (6812 s estimados pela fala, com as 183 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-32.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 82 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, comparação, plano do jogo, Rever, respostas, vocabulário, acervo e aposentadorias |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`inventor_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/__init__.py) (`m1.py` aulas 1 a 4, `m2.py` 5 a 8, `m3.py` 9 a 12, `m4.py` 13 a 16, `m5.py` 17 a 20, `m6.py` 21 a 24, `m7.py` 25 a 28, `m8.py` 29 a 32). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`), e cada aula guarda também o `rever` dos dois momentos do jogo. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/mN.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/checar.py      # a fonte contra o jogo
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa inventor
python docs/aulas-interativas/inventor/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/inventor/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/inventor/matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa inventor --check
```

O `--faixa inventor` regera só o Inventor (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-inventor.ts`, atualiza a linha do Inventor no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo, o `checar.py` acusa: troque o `rever` da aula na fonte e o mesmo texto no core (`packages/core/src/activity-games/explorador/nr1-aulas.ts`, `nr2-aulas.ts`, `n1-aulas.ts`, `n2-aulas.ts` ou `n3-aulas.ts`) e rode o `--faixa inventor` de novo. O Arquiteto e o Realizador, que partem destes momentos, continuam com o texto de antes (`rever-antes-do-inventor.ts`).

## Como cada clipe funciona

- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.
- **Clipe 1 (`video-N-ideia`)**: uma situação de quem tem 11 ou 12 anos, com o Dedé ou a Debinha (o jogo que o Dedé programa, o canal de vídeos, o celular, o treino, o clube de programação, a corrida de orientação), o problema, uma aposta com pausa, o teste num caso, a ideia nomeada com a notação explicada símbolo por símbolo e, quando cabe, o limite da hipótese e uma analogia desenhada de 2 a 3 s. É a ideia do momento 1 do Faça você, num caso diferente do dele.
- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 18, `video-N-aplicar` nas 19 a 32)**: a ideia do momento 2, com duas estratégias que partem do mesmo estado inicial (a do Dedé e a da Debinha, alternando quem tem a mais rápida) e a pergunta sobre o que cada uma mostra ou por que uma é segura. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na aposta que o jogo pede logo depois (a previsão). O vídeo nunca mostra a resposta do Faça você nem a da previsão.
- **Clipe 3 (`video-N-conferir`, aulas 1 a 18, depois do Faça você)**: "Olho no raciocínio". O Dedé ou a Debinha seguem um raciocínio com a falha que os cartões errados do “Por quê?” do jogo mostram, numa situação nova; quem assiste localiza a falha na pausa, a Helena explica sem julgar e o clipe termina com uma pergunta para pensar e uma síntese curta. Nas aulas 19 a 32, o Faça você fecha a aula.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Ao reunir clipes no mesmo MP4, ajuste o intervalo de `[long pause]` para 3 s limpos no total, sem somar outra pausa.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Dedé e Debinha**: na versão Inventor, atuam na cena e, em 28 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta de adolescente de 11 e 12 anos com a própria voz, de até catorze palavras: uma aposta, uma objeção ou um plano, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, ele reage com pose e expressão contidas (e, no engano, um balão de pensamento com a conta). A discordância é respeitosa e o humor vem da situação; ninguém é ridicularizado por errar.
- **Zappy**: entra só quando a cena precisa dele, em 14 dos 82 clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e como parceiro de teste ou contraponto, com humor breve: propõe o caso de fronteira ou tenta o engano comum para a cena mostrar por que não funciona. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando adolescente, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida, a notação que a fala explica e as linhas do cartão do plano e do quadro de investigação, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um número, uma conta ou uma tabela está sendo lida.

## O quadro de investigação

A bancada de projeto do Laboratório de ideias vira um componente só: um quadro com três áreas fixas, sempre na mesma ordem e posição, com os rótulos **Problema**, **Hipótese** e **Teste**. O problema entra na primeira área, a aposta fica pulsando vazia na segunda durante a pausa, e o teste ocupa a terceira; uma hipótese que não resiste ao teste é riscada, nunca apagada. Aparece em 30 clipes: 1-ideia, 2-ideia, 3-ideia, 4-ideia, 5-ideia, 6-ideia, 7-ideia, 8-ideia, 9-ideia, 10-ideia, 11-ideia, 12-ideia, 13-ideia, 14-ideia, 15-ideia, 16-ideia, 17-ideia, 18-ideia, 19-ideia, 20-ideia, 21-ideia, 22-ideia, 25-ideia, 26-ideia, 27-ideia, 28-ideia, 29-ideia, 30-ideia, 31-ideia, 32-ideia. Nos planos de comparação, as duas estratégias ocupam metades fixas do quadro, com a mesma escala e o mesmo estado inicial, e só o lado em discussão se mexe.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “É tipo jogo novo, quando eu pulo o tutorial e vou testando?” | apresentar o parceiro de teste |
| `video-1-conferir` | Dedé | “Perdi: setenta e cinco é maior que oito, então meu tempo foi maior.” | mostrar o engano |
| `video-2-conferir` | Dedé | “Moleza: saíram vinte e cinco, então sobraram só cinco bombons.” | mostrar o engano |
| `video-3-conferir` | Debinha | “Dez mais dez: vinte por cento de desconto, vinte reais a menos!” | mostrar o engano |
| `video-4-ideia` | Zappy | “Então a Debinha vai correr vinte quilômetros até o primeiro ponto?” | tentar o engano comum |
| `video-4-conferir` | Debinha | “Quarenta metros: dá para pôr a cama em qualquer canto.” | mostrar o engano |
| `video-5-conferir` | Debinha | “Vinte e dois termina em dois: sobram duas pessoas para o último carrinho.” | mostrar o engano |
| `video-6-conferir` | Dedé | “Sala quadrada nunca dá para cobrir: o três por três provou.” | mostrar o engano |
| `video-7-ideia` | Dedé | “Aposto em seis vezes dez: sessenta segundos.” | registrar a hipótese |
| `video-8-ideia` | Debinha | “Aposto em quinze para cada um, metade e metade.” | registrar a hipótese |
| `video-9-ideia` | Dedé | “Aposto no azul: cinquenta é um número redondo.” | registrar a hipótese |
| `video-9-ideia-1` | Zappy | “Não sobrou nada, então vai tocar a música número zero?” | tentar o engano comum |
| `video-10-ideia` | Zappy | “Isso funciona em qualquer triângulo, ou só nesse do drone?” | fazer a pergunta de quem assiste |
| `video-10-conferir` | Debinha | “Então a vareta também quadruplica: vou comprar uma de dois metros.” | mostrar o engano |
| `video-11-ideia` | Dedé | “Medi canto por canto: deu trezentos e sessenta e dois graus.” | registrar a medida |
| `video-12-ideia` | Dedé | “Aposto que sim: menos palco, menos fita.” | registrar a hipótese |
| `video-13-ideia` | Zappy | “Então qualquer sólido com o mesmo fundo e a mesma altura vale metade?” | tentar o engano comum |
| `video-13-conferir` | Debinha | “Então é nove dividido por três: três centímetros cúbicos de parafina.” | mostrar o engano |
| `video-14-conferir` | Dedé | “Três bonés mais quatro jaquetas: sete visuais diferentes para o avatar!” | mostrar o engano |
| `video-15-ideia` | Zappy | “Fácil: e se ele tirar a sacola inteira de uma vez?” | propor o caso de fronteira |
| `video-15-conferir` | Debinha | “Achei a regra: é sempre o número de cores mais um.” | mostrar o engano |
| `video-16-ideia-1` | Zappy | “Por que na segunda o Dedé usou um terço, e não metade de novo?” | fazer a pergunta de quem assiste |
| `video-16-conferir` | Dedé | “Moleza: metade são raras, então é metade vezes metade, um quarto.” | mostrar o engano |
| `video-17-ideia` | Zappy | “Então a chave dourada não abre nenhuma porta azul, né?” | tentar o engano comum |
| `video-17-conferir` | Debinha | “Olha o Dedé de capacete: então ele vai no passeio de domingo!” | mostrar o engano |
| `video-18-ideia` | Zappy | “E se ele jogar cem vezes e nunca cair no dez, aí prova?” | propor o engano comum |
| `video-18-conferir` | Dedé | “Fácil: o quatro é par, fica sempre par, e o onze é ímpar.” | mostrar o engano |
| `video-19-ideia` | Dedé | “É só repartir os vinte e cinco pesinhos pelas três caixas.” | registrar o plano |
| `video-19-aplicar` | Zappy | “Se já passou na segunda pista, precisa mesmo conferir a terceira?” | fazer a pergunta de quem assiste |
| `video-21-ideia` | Debinha | “Metade de dezenove dá nove e meio; arredondo para dez e nove.” | apostar numa hipótese |
| `video-22-ideia` | Dedé | “Fechou: dezessete mais oito, vinte e cinco colegas em alguma atividade.” | apostar numa hipótese |
| `video-22-aplicar` | Zappy | “Se o meio foi contado duas vezes, eu tiraria duas vezes!” | tentar o engano comum |
| `video-23-aplicar` | Dedé | “Vou no atalho: em cada casa, tiro o menor do maior.” | anunciar o plano |
| `video-25-ideia` | Zappy | “Eu separo de quatro em quatro; só vai levar a tarde inteira!” | propor o caminho lento, com humor |
| `video-25-aplicar` | Dedé | “Sobraram dezessete, então anoto aqui: resto dezessete.” | apostar numa conclusão |
| `video-26-ideia` | Dedé | “Aposto que cada lado faz um triângulo, então são dez.” | apostar numa hipótese |
| `video-27-ideia` | Debinha | “Vou chutando números até encaixar, uma hora dá certo.” | anunciar o plano |
| `video-28-aplicar` | Debinha | “Deixa comigo: desfaço na mesma ordem, primeiro o dois, depois o quatro.” | anunciar o plano |
| `video-29-ideia` | Zappy | “Então é só arredondar sempre para cima?” | propor a regra geral demais |
| `video-30-ideia` | Dedé | “Quatro mil e duzentos já passou muito de cinco, não cabe mais nada!” | apostar, brincando |
| `video-31-ideia` | Zappy | “Para que a bandeirinha, se a live nem para às oito?” | fazer a pergunta de quem assiste |
| `video-32-ideia` | Dedé | “Minha aposta: uma passarela comprida, com uma placa só de largura.” | apostar numa hipótese |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem a Helena e o Dedé e a Debinha na versão Inventor (11 e 12 anos), de frente, com rig completo. Como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md), é a transição para a adolescência, sem antecipar uma aparência adulta: a identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena (uniforme do 6º ano, roupa de treino, roupa de casa); o cabelo e os óculos nunca mudam.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Casaco leve ocre com lapelas coral, blusa clara e calça verde-petróleo do avatar oficial | todas | existe |
| `debinha-inventor` | Debinha | Jaqueta jeans clara sobre a camiseta rosa, saia rosa-escuro com legging e sapatilha rosa (o figurino Inventor do acervo) | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 28, 29, 30, 32 | existe |
| `debinha-inventor-banda` | Debinha | Camiseta rosa da banda da escola com uma clave amarela no peito, a jaqueta jeans clara aberta por cima, saia rosa-escuro com legging e tênis rosa; no dia do show, um crachá de organização no pescoço | 7, 32 | **falta** |
| `debinha-inventor-escola` | Debinha | Uniforme do 6º ano: camiseta branca da escola com gola rosa e o escudo amarelo, a jaqueta jeans clara por cima, calça legging azul-marinho, tênis rosa e mochila rosa | 1, 3, 5, 8, 14, 15, 16, 17, 22, 23, 25, 26, 27, 29, 31 | **falta** |
| `debinha-inventor-esporte` | Debinha | Camiseta de time rosa com o número 10 branco, short esportivo azul-marinho, joelheiras, meia branca e tênis rosa; o cabelo preso num rabo baixo, com a franja de sempre | 1, 4, 6, 7, 9, 14, 15, 21 | **falta** |
| `debinha-inventor-feira` | Debinha | Jaleco branco curto aberto sobre a camiseta rosa, crachá da feira de ciências pendurado no pescoço, saia rosa-escuro com legging e sapatilha rosa | 5, 13 | **falta** |
| `debinha-inventor-horta` | Debinha | Camiseta rosa de manga comprida, avental de lona verde com bolsos, calça legging azul-marinho, luvas de jardinagem e galocha rosa; o cabelo preso num rabo baixo, com a franja de sempre | 24 | **falta** |
| `debinha-inventor-maker` | Debinha | Avental de lona azul-marinho do clube de robótica sobre a camiseta rosa, crachá do clube, saia rosa-escuro com legging e tênis rosa; o cabelo de sempre preso atrás com uma presilha, a franja solta | 10 | **falta** |
| `debinha-inventor-oficina` | Debinha | Avental de lona rosa-escuro sobre a camiseta rosa, a jaqueta jeans clara amarrada na cintura, legging azul-marinho e tênis rosa; o cabelo preso num coque baixo, com a franja de sempre | 25 | **falta** |
| `debinha-inventor-skate` | Debinha | Camiseta rosa com a jaqueta jeans amarrada na cintura, bermuda jeans, joelheiras pretas, capacete rosa por cima do cabelo de sempre e tênis rosa; o skate debaixo do braço | 8 | **falta** |
| `dede-inventor` | Dedé | Camisa vermelha aberta sobre a camiseta azul-marinho, jeans e tênis vermelho (o figurino Inventor do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 23, 26, 28, 29, 30, 31, 32 | existe |
| `dede-inventor-acampamento` | Dedé | Jaqueta corta-vento azul-marinho fechada sobre a camiseta, calça de tactel cinza, tênis vermelho e uma lanterna na mão | 15 | **falta** |
| `dede-inventor-banda` | Dedé | Camiseta azul-marinho da banda da escola com uma clave amarela no peito, jeans, tênis vermelho e as baquetas na mão | 7 | **falta** |
| `dede-inventor-escola` | Dedé | Uniforme do 6º ano: camiseta branca da escola com gola e punhos azul-marinho e o escudo amarelo, calça jeans, tênis vermelho e mochila de uma alça no ombro | 1, 3, 8, 12, 14, 15, 16, 17, 22, 23, 24, 25, 26, 27, 31 | **falta** |
| `dede-inventor-esporte` | Dedé | Camiseta de time azul-marinho com o número 7 vermelho, bermuda esportiva preta, meião branco e tênis vermelho | 1, 6, 7, 9, 15, 21 | **falta** |
| `dede-inventor-feira` | Dedé | Jaleco branco curto aberto sobre a camisa vermelha e a camiseta azul-marinho, crachá da feira de ciências pendurado no pescoço, jeans e tênis vermelho | 5, 13 | **falta** |
| `dede-inventor-horta` | Dedé | Camiseta azul-marinho velha com as mangas dobradas, bermuda cáqui, luvas de jardinagem verdes, chapéu de aba curta por cima do cabelo de sempre e galocha vermelha | 24, 32 | **falta** |
| `dede-inventor-maker` | Dedé | Avental de lona azul-marinho do clube de robótica sobre a camisa vermelha aberta, crachá do clube, jeans e tênis vermelho | 10 | **falta** |
| `dede-inventor-oficina` | Dedé | Avental de lona azul-marinho com bolsos sobre a camisa vermelha aberta e a camiseta azul-marinho, jeans e tênis vermelho | 25 | **falta** |
| `dede-inventor-skate` | Dedé | Camiseta azul-marinho larga, bermuda cargo cinza, joelheiras pretas, capacete azul-marinho por cima do cabelo de sempre e tênis vermelho de cano baixo; o skate na mão | 8, 17 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (7), Dedé (121), Debinha (118) | sim | rig atual |
| `apontar-d` | Helena (25), Dedé (1), Debinha (4) | sim | rig atual |
| `apresentar` | Helena (164), Dedé (1) | sim | rig atual |
| `escuta` | Helena (196) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (40), Debinha (41) | **falta** | mão no queixo ou caneta encostada no queixo, olhar para o objeto |
| `surpresa` | Dedé (14), Debinha (12) | parcial | sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás |
| `comemorar` | Dedé (9), Debinha (6) | **falta** | um punho fechado na altura do peito, sorriso contido; nada de pulo |
| `sentado` | Dedé (33), Debinha (27) | **falta** | sentado na banqueta da bancada, na cadeira da escrivaninha, na cama ou na arquibancada |
| `falando` | Dedé (17), Debinha (11) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (9) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (14) | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que a Faísca, o Explorador e o Construtor pedem, desenhadas no corpo de 11 e 12 anos, com amplitude menor. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Inventor pede vista de costas.

## Cenários

Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição. Base azul e superfícies claras, com magenta e violeta como acentos de trabalho, como pede a linguagem Laboratório de ideias. Os ambientes da escola (sala do 6º ano, quadra, laboratório, clube de programação) podem sair de um mesmo kit; os quartos do Dedé e da Debinha são os de 12 anos, não os de criança.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `quarto-do-dede-inventor` | 1-ideia, 3-ideia, 4-ideia-1, 6-conferir, 9-ideia, 10-ideia-1, 12-ideia-1, 14-conferir, 16-conferir, 18-conferir, 23-ideia, 26-ideia, 30-aplicar, 31-ideia | Quarto do Dedé aos 12 anos: escrivaninha com notebook e headset, pôster de jogo na parede, cama com edredom azul-marinho e uma prateleira de livros e peças de montar |
| `laboratorio-maker` | 2-ideia-1, 10-ideia, 11-ideia-1, 13-ideia-1, 16-ideia-1, 19-ideia, 25-ideia, 28-aplicar | A bancada de projeto do Laboratório de ideias: mesa comprida clara, banquetas, o quadro de investigação na parede com três áreas fixas (Problema, Hipótese, Teste), painel de cortiça, impressora 3D e caixas de peças; a vista de cima da bancada |
| `quarto-da-debinha-inventor` | 4-conferir, 8-ideia-1, 11-ideia, 12-conferir, 19-aplicar, 20-ideia, 21-aplicar, 30-ideia | Quarto da Debinha aos 12 anos: escrivaninha com notebook e luminária, quadro de cortiça com fotos e anotações, cama com almofadas rosa e uma estante com livros e um violão encostado |
| `quadra-da-escola` | 1-conferir, 5-ideia, 6-ideia, 9-conferir, 14-ideia, 21-ideia | Quadra coberta da escola com o placar eletrônico na parede, as traves, a tabela de basquete e a arquibancada de três degraus |
| `sala-do-gremio` | 15-ideia-1, 16-ideia, 18-ideia, 18-ideia-1, 20-aplicar | Sala do grêmio estudantil: mesa comprida e uma mesa redonda com um tabuleiro grande feito pelos alunos, numerado de 1 a 20; cartazes de eventos e da eleição na parede, quadro branco, armário de jogos, uma TV com o placar do campeonato de videogame e um saco de pano para sorteios; a vista de cima da mesa |
| `clube-de-programacao` | 1-ideia-1, 3-ideia-1, 23-aplicar, 27-aplicar | Sala de informática da escola usada pelo clube de programação: bancada comprida com notebooks, o quadro de investigação na parede com três áreas fixas (Problema, Hipótese, Teste) e um painel de cortiça com cartas de jogo presas |
| `sala-de-aula-fundamental` | 8-conferir, 22-aplicar, 26-aplicar, 31-aplicar | Sala do 6º ano de frente: carteiras individuais, quadro branco, projetor no teto, mural de recados e janela; a vista de cima de uma carteira |
| `cozinha-de-casa` | 2-conferir, 13-conferir | Cozinha clara de casa com bancada, fogão, geladeira com ímãs e a mesa de quatro lugares; a vista de cima da bancada |
| `escape-room-da-feira` | 17-ideia, 17-ideia-1 | Sala de fuga montada pela turma na feira cultural da escola: portas de papelão pintadas com cadeados coloridos, baús de madeira com fitas, um cronômetro grande na parede e placas com as regras; a vista de frente de uma placa e de uma porta |
| `feira-de-ciencias` | 5-ideia-1, 13-ideia | Feira de ciências no ginásio da escola: estandes de mesa com toalha e cartazes presos em painéis; no estande do Dedé e da Debinha, o cartaz “Adivinho o resto”; noutro, caixas transparentes, sólidos ocos de acrílico e um balde de areia; a vista de frente da bancada de um estande |
| `acampamento-da-escola` | 15-ideia | Acampamento da escola à noite: barracas de lona, uma mochila aberta e uma sacola de meias no chão de uma barraca, iluminada só por uma lanterna |
| `deposito-da-escola` | 25-aplicar | Depósito da escola no dia da corrida: fardos de garrafinhas de água, caixas de papelão abertas, uma mesa dobrável e uma prancheta; a vista de cima da mesa |
| `estacionamento-da-excursao` | 29-ideia | Estacionamento da escola de manhã cedo, com vans brancas enfileiradas, o portão aberto e uma prancheta com a lista da turma; a vista de cima das vans com os bancos à mostra |
| `horta-comunitaria` | 32-aplicar | Horta comunitária do bairro com canteiros de terra divididos em quadradinhos por barbante, estacas de madeira, um rolo de tela de cerca e um regador; a vista de cima de um canteiro em malha |
| `horta-da-escola-inventor` | 24-aplicar | Horta da escola com canteiros retangulares marcados por barbante em malha, regador, placas com o nome das mudas e uma cerca baixa de madeira; a vista de cima de um canteiro em malha |
| `lanchonete-da-escola` | 14-ideia-1 | Balcão da lanchonete da escola com o cardápio de combos na parede (sanduíches numa coluna, sucos na outra) e a geladeira de vidro ao fundo; a vista de frente do cardápio |
| `loja-de-esportes` | 3-conferir | Loja de esportes de bairro com vitrine de tênis, prateleiras de bolas e o caixa ao fundo; a vista de frente de uma etiqueta de preço grande |
| `mesa-de-jogos` | 6-ideia-1 | Sala do clube de jogos de tabuleiro da escola: mesa grande com tabuleiros, caixas de dominó e de xadrez numa estante e um relógio de xadrez; a vista de cima da mesa |
| `mesa-de-pingue-pongue` | 15-conferir | Pátio coberto da escola com uma mesa de pingue-pongue, raquetes sobre ela e um saco escuro de bolinhas laranjas e brancas pendurado na rede |
| `mural-do-intervalo` | 27-ideia | Corredor da escola com o mural de desafios do intervalo: um quadrado de três por três desenhado num papel grande, canetas presas por barbante e um banco encostado na parede; a vista de frente do quadrado |
| `onibus-da-excursao` | 9-ideia-1 | Interior de um ônibus de excursão escolar: dois bancos lado a lado de frente para a câmera, janela com estrada e árvores passando, mochilas no bagageiro; a vista de frente da tela do celular com a playlist |
| `palco-da-banda` | 32-ideia | Pátio da escola com o palco da banda sendo montado com placas quadradas iguais no chão, caixas de som, um rolo de fita de LED e a bateria encostada; a vista de cima das placas |
| `palco-da-escola` | 12-ideia | Auditório da escola visto da plateia: palco retangular de madeira em placas quadradas, cortina recolhida, uma fita de LED desligada enrolada no canto e a planta do palco presa num cavalete; a vista de cima do chão do palco em malha de placas |
| `parque-da-orientacao` | 4-ideia | Entrada de um parque com árvores e um lago; uma placa grande com o mapa da corrida de orientação, os pontos de controle numerados e a escala no canto; a vista de frente do mapa |
| `parque-de-diversoes` | 5-conferir | Parque de diversões de dia, com a montanha-russa ao fundo, a fila na plataforma e os carrinhos de três lugares; a vista de frente da fila de carrinhos |
| `patio-do-gremio` | 22-ideia | Pátio da escola com a mesa do grêmio estudantil, uma faixa do grêmio, urna de papelão e um mural de cortiça grande para o resultado da pesquisa; a vista de frente do mural |
| `pista-de-atletismo` | 7-conferir | Pista de atletismo oval da escola vista de lado, com a linha de largada pintada, a arquibancada baixa e um cronômetro grande no poste; a vista de cima da pista |
| `pista-de-skate` | 8-ideia | Pista de skate do bairro com rampas, um corrimão baixo, a arquibancada de concreto e o placar de pontos do campeonato preso na grade |
| `praca-com-pista-de-skate` | 17-conferir | Praça do bairro com uma pista de skate pequena, bancos, árvores e um cartaz do passeio de bicicleta de domingo preso num poste, com a regra do capacete escrita grande |
| `praca-do-bairro` | 10-conferir | Praça do bairro com gramado aberto, céu amplo, um banco de madeira usado como bancada, varetas, papel de seda e um carretel de linha; a vista de cima do banco com as pipas |
| `praca-do-coreto` | 11-conferir | Praça com um coreto de dez lados no centro, piso de ladrilhos visto de cima com os dez cantos marcados, bancos e árvores em volta |
| `quarto-com-celular` | 2-ideia | O quarto da Debinha aos 12 anos à noite, com a luminária acesa; a vista de frente do celular na mão dela, com a tela grande e legível |
| `sala-de-estar-com-tv` | 28-ideia | Sala de estar com sofá, tapete, televisão e o console de videogame; a vista de frente da tela, com o placar grande e legível |
| `sala-de-musica` | 7-ideia | Sala de música da escola com bateria, gongo num suporte, estantes de partitura, caixa de som e um painel acústico na parede; uma faixa do tempo pode aparecer sobre a cena |
| `salao-do-churrasco` | 29-aplicar | Salão de festas com mesas quadradas de seis lugares, cadeiras empilhadas num canto, bandeirinhas e a churrasqueira ao fundo; a vista de cima das mesas |
| `teatro-da-escola` | 24-ideia | Teatro da escola com palco de madeira, cortina azul-marinho aberta, fileiras de cadeiras e uma pilha de placas quadradas de borracha; a vista de cima do piso do palco em malha |
| `terminal-de-onibus` | 7-ideia-1 | Terminal de ônibus urbano de manhã, com a plataforma coberta, um painel de horários e dois ônibus, um azul e um amarelo, parados lado a lado |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. A pergunta final do clipe é a aposta que o jogo pede antes de começar. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/` (`k*` são os brinquedos do Construtor que o Inventor reaproveita; `n*`, os do Inventor). Nunca mostrar botões, teclado, registro preenchido, dicas, os cartões do “Por quê?” ou o resultado.

| Aula | Componente | Plano (cartão) | Aposta do jogo | O caso parado na tela |
| --- | --- | --- | --- | --- |
| 1 | `k1-casas.tsx` | Maior na centena · Depois a dezena · Ler o número | Com 0, 4 e 8, o maior número vai passar de 800? | três casas vazias e os cartões 4, 0 e 8 fora delas, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 2 | `k1-fracoes.tsx` | Usar a metade · Terço do resto · Contar o que sobra | De 18, tire metade e depois um terço do resto. Sobram mais ou menos que 9? | a barra de 18 peças do jogo inteira, sem nenhum corte, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 3 | `k3-porcento.tsx` | Aumentar 20% · Nova base · Tirar 25% | Aumenta 20% e depois diminui 25%. Volta a 800? | a barra do jogo inteira, cem por cento igual a oitocentos, sem nenhuma coluna nova, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 4 | `k3-escala.tsx` | Medir no mapa · Cada cm vale 8000 · Passar a metros | Na escala 1 : 8000, 3 cm no mapa representam mais ou menos de 100 m? | o mapa do jogo com o segmento e a régua fora dele, a escala 1 : 8000 no canto e o cartão do plano ao lado: a aposta fica com quem assiste |
| 5 | `n1-restos.tsx` | Grupos de 3 · Ver a sobra · Registrar | 16 em grupos de 3: vai sobrar alguma peça? | as dezesseis peças do jogo soltas, sem nenhum grupo formado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 6 | `n1-paridade.tsx` | Juntar dois · Juntar o terceiro · Concluir | Três ímpares podem somar um número par? | os cartões de números ímpares do jogo, cada um com as suas bolinhas, separados, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 7 | `n1-sinais.tsx` | Toques de A · Toques de B · O primeiro encontro | Um sinal toca a cada 12 s e o outro a cada 18 s. Coincidem de novo antes de 1 minuto? | as duas trilhas de toques do jogo vazias, com o sino A e o apito B no começo e o cartão do plano ao lado: a aposta fica com quem assiste |
| 8 | `n1-barras.tsx` | Tirar a diferença · Repartir · Achar o maior | Soma 7, diferença 3. O maior passa da metade de 7? | as duas barras do jogo, com o pedaço da diferença na do maior e o total sete ao lado, com o cartão do plano: a aposta fica com quem assiste |
| 9 | `k1-ciclo.tsx` | Achar o bloco · Pular blocos · Ver a sobra | Em blocos de 3 figuras, a posição 52 fica no começo, no meio ou no fim? | a fila de estrela, círculo e quadrado do jogo, com a casa 52 vazia e o cartão do plano ao lado: a aposta fica com quem assiste |
| 10 | `n2-malha.tsx` | Andar até B · Os dois lados · A reta AB | São 12 para o lado e 16 para cima. O caminho reto de A a B é menor que 28? | a malha do jogo com A em (0, 0) e B em (12, 16), sem nenhum caminho traçado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 11 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | Quantos triângulos saem de um canto do pentágono? | o pentágono do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 12 | `k2-area.tsx` | Área toda · Tirar o pedaço · O que sobra | Tirar o pedaço do canto diminui a área. E o contorno? | o retângulo de sete linhas de oito do jogo, com o pedaço de três por três marcado no canto e o cartão do plano ao lado: a aposta fica com quem assiste |
| 13 | `n2-piramide.tsx` | O prisma · Encher com a pirâmide · O volume | A pirâmide cabe quantas vezes no prisma de mesma base e altura? | o prisma do jogo, de base 30 e altura 2, ainda vazio, e a pirâmide oca ao lado, com o cartão do plano: a aposta fica com quem assiste |
| 14 | `k2-tabela.tsx` | Todos os pares · Tirar o proibido · Contar | Com 5 símbolos, 4 molduras e um par proibido, há mais de 9 pares possíveis? | a tabela vazia do jogo, com a estrela, a lua, o coração, a gota e o raio nas linhas, as quatro molduras nas colunas e o cadeado numa casa, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 15 | `k3-caixas.tsx` | Pior caso: 2 em cada · Mais uma · Contar | Para garantir 3 numa caixa, com 5 caixas, bastam 3 peças? | as cinco caixas vazias do jogo e as peças fora delas, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 16 | `n2-urna.tsx` | A 1ª retirada · A 2ª retirada · As duas | Há 2 A e 5 B. Sem devolver, tirar duas A é mais ou menos provável que tirar uma? | a urna do jogo com duas peças A e cinco peças B, nenhuma retirada, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 17 | `k3-pistas.tsx` | Ler a regra · Olhar o cartão · Concluir | A regra diz que todo quadrado é liso. Ela diz algo dos círculos? | a placa “todo quadrado é liso” e o cartão quadrado do jogo, sem nada desenhado por dentro, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 18 | `n3-invariante.tsx` | Jogar · Olhar o histórico · Concluir | Começando em 5, com +2 e −2, dá para chegar a 12? | as cinco peças do jogo e o alvo 12 ao lado, sem nenhuma jogada feita, com o cartão do plano: a aposta fica com quem assiste |
| 19 | `k4-codigo.tsx` | Tirar o 9 · Repartir · Conferir | Duas peças e mais 9 somam 17. Cada peça vale mais que 9? | a balança do jogo reta, com as duas peças iguais e nove cubinhos de um lado e dezessete do outro, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 20 | `k3-mediana.tsx` | Pôr em ordem · Achar a do meio | Os valores são 13, 6 e 8. A mediana vai ser um desses números? | as três barras do jogo fora de ordem, 13, 6 e 8, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 21 | `n1-barras.tsx` | Tirar a diferença · Repartir · Achar o maior | Soma 11, diferença 1: os dois números são quase iguais? | as duas barras do jogo, com o pedaço de 1 a mais e o 11 na chave, sem nenhum corte, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 22 | `k4-aros.tsx` | Os dois juntos · Só A e só B · Todos | 26 usam A, 18 usam B e 6 usam ambos. Há 44 pessoas diferentes? | os dois aros vazios do jogo, A e B, com 26, 18 e 6 ao lado e o cartão do plano: a pergunta fica com quem assiste |
| 23 | `k4-trocas.tsx` | Trocar quando falta · Tirar por ordem · Conferir somando | 5007 − 1382 dá mais ou menos que 4000? | o quadro de ordens do jogo com 5007 em fichas e a conta 5007 menos 1382 sem resultado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 24 | `k4-produtos.tsx` | Cortar os lados · Quatro áreas · Somar | 43 × 16 passa de 600? | o retângulo do jogo, de 43 por 16, sobre a malha e sem nenhum corte, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 25 | `k5-divisao.tsx` | Grupos grandes · Grupos menores · O que sobra | 1647 ÷ 8: dá mais de 200 grupos? | o estoque do jogo com mil seiscentos e quarenta e sete peças e o grupo de oito, sem nenhum grupo tirado, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 26 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | De um canto do polígono de 8 lados saem quantos triângulos? | o polígono de oito lados do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 27 | `n3-magico.tsx` | Somar todos · Repartir em 3 · Completar | De 1 a 9, sem repetir, em três linhas de mesma soma. Cada linha passa de 10? | a grade do jogo vazia e os números de 1 a 9 ao lado, com o cartão do plano: a aposta fica com quem assiste |
| 28 | `n3-maquina.tsx` | Desfazer o último · Desfazer o primeiro · Conferir | A máquina dobra e depois soma 5. Para achar a entrada, o que você desfaz primeiro? | a máquina do jogo com a saída 17 e a entrada vazia, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 29 | `k4-guardar.tsx` | Encher caixas · Ver a sobra · Contar caixas | 26 peças em caixas de 5: bastam 5 caixas? | as 26 peças num montinho e as caixas vazias do jogo, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 30 | `k5-unidade.tsx` | Tudo em gramas · Completar até o limite · Quanto falta | A caixa aguenta 8 kg e já tem 7350 g. Ainda cabe mais de meio quilo? | a caixa do jogo na balança de ponteiro, com o ponteiro antes da linha vermelha e o cartão do plano ao lado: a aposta fica com quem assiste |
| 31 | `k5-tempo.tsx` | Até as 9h · O que passa das 9h | O ensaio passa das 9h por mais ou menos de 1 hora? | a linha do tempo do jogo começando às 8h30, com a marca das 9h e os blocos apagados, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 32 | `k5-retangulos.tsx` | Listar todos · Medir o contorno · Escolher o menor | O retângulo mais comprido, 1 × 16, tem o menor contorno? | os dezesseis quadradinhos do jogo soltos e a tabela só com a linha de 1 × 16, com o cartão do plano ao lado: a aposta fica com quem assiste |

## Objetos e diagramas

Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, a parte contada também ganha o número, a hipótese derrubada também é riscada). A notação que a fala explica (como 8 × 100 + 6 × 10 + 1 ou 1 : 5000) aparece embaixo do objeto, com o nome de cada parte.

- **Aula 1**: `abertura-do-curso`, `notebook`, `carta-de-numero`, `quadro-de-investigacao`, `casa-tracejada`, `numeral-grande`, `barra-de-valor`, `tabela-de-ordens`, `cartao-do-plano`, `cartao-do-jogo`, `placar-eletronico`, `cronometro`, `balao-de-pensamento`, `quadro-de-casas-decimais`.
- **Aula 2**: `celular`, `barra-de-tempo`, `linha-de-corte`, `numeral-grande`, `quadro-de-investigacao`, `figurinha`, `album`, `barra-de-quadradinhos`, `folha-de-contas`, `cartao-do-plano`, `barra-do-jogo`, `caixa-de-bombons`, `bombom`, `balao-de-pensamento`.
- **Aula 3**: `notebook`, `grafico-de-inscritos`, `barra-de-cem-por-cento`, `coluna-de-dez-por-cento`, `numeral-grande`, `quadro-de-investigacao`, `personagem-do-jogo`, `barra-de-forca`, `folha-de-contas`, `cartao-do-plano`, `barra-do-jogo`, `tenis-de-corrida`, `etiqueta-de-preco`, `balao-de-pensamento`.
- **Aula 4**: `mapa-da-orientacao`, `regua-de-escola`, `ponto-de-controle`, `numeral-grande`, `quadro-de-investigacao`, `notebook`, `mapa-da-fase`, `folha-de-contas`, `grafico-idade-altura`, `cartao-do-plano`, `mapa-do-jogo`, `planta-do-apartamento`, `balao-de-pensamento`, `piscina-desenhada`.
- **Aula 5**: `prancheta`, `quadro-de-investigacao`, `bolinha-de-pessoa`, `arco-de-grupo`, `numeral-grande`, `cartaz-adivinho-o-resto`, `tabela-de-testes`, `bolinha`, `cartao-do-plano`, `pecas-do-jogo`, `carrinho-de-tres-lugares`, `balao-de-pensamento`.
- **Aula 6**: `quadro-de-investigacao`, `bolinha-de-pessoa`, `arco-de-dupla`, `numeral-grande`, `tabuleiro-tres-por-tres`, `domino`, `casa-vazia`, `cartao-do-plano`, `cartoes-do-jogo`, `notebook`, `planta-quadriculada`, `placa-de-duas-casas`, `balao-de-pensamento`.
- **Aula 7**: `prato-de-bateria`, `gongo`, `quadro-de-investigacao`, `faixa-do-tempo`, `numeral-grande`, `painel-de-horarios`, `onibus-azul`, `onibus-amarelo`, `lista-de-multiplos`, `cartao-do-plano`, `trilhas-do-jogo`, `cronometro`, `balao-de-pensamento`, `marcador-na-pista`.
- **Aula 8**: `placar-de-pontos`, `quadro-de-investigacao`, `barra-de-pontos`, `pedaco-da-diferenca`, `numeral-grande`, `notebook`, `tabela-de-tentativas`, `barra-de-musicas`, `cartao-do-plano`, `barras-do-jogo`, `caixa-de-lapis-de-cor`, `balao-de-pensamento`, `barra-de-lapis`.
- **Aula 9**: `fita-de-led`, `notebook`, `quadro-de-investigacao`, `reta-numerada`, `arco-de-bloco`, `numeral-grande`, `celular`, `caixinha-de-som`, `capa-de-musica`, `folha-de-contas`, `cartao-do-plano`, `figura-do-jogo`, `calendario-de-treino`, `bola-de-volei`, `balao-de-pensamento`.
- **Aula 10**: `drone`, `tapete-quadriculado`, `robo-de-rodinhas`, `barbante`, `quadro-de-investigacao`, `quadrado-nos-lados`, `numeral-grande`, `notebook`, `mapa-em-malha`, `dragao-do-jogo`, `triangulo-ampliado`, `cartao-do-plano`, `malha-do-jogo`, `pipa`, `vareta`, `papel-de-seda`, `balao-de-pensamento`.
- **Aula 11**: `notebook`, `escudo-do-time`, `transferidor`, `diagonal`, `arco-de-angulo`, `quadro-de-investigacao`, `maquete-de-transito`, `placa-de-pare`, `triangulo-colorido`, `cartao-do-plano`, `poligono-do-jogo`, `coreto`, `piso-de-dez-lados`, `balao-de-pensamento`, `numeral-grande`.
- **Aula 12**: `placa-do-palco`, `fita-de-led`, `prancheta`, `malha-de-placas`, `quadro-de-investigacao`, `numeral-grande`, `piso-em-L`, `armario`, `folha-de-contas`, `cartao-do-plano`, `retangulo-do-jogo`, `pedaco-do-jogo`, `placa-de-cortica`, `fita-colorida`, `regua-de-escola`, `balao-de-pensamento`.
- **Aula 13**: `caixa-transparente`, `cubinho`, `rampa-oca`, `balde-de-areia`, `quadro-de-investigacao`, `numeral-grande`, `maquete-de-skate`, `rampa-de-impressao-3d`, `caixa-medidora`, `folha-de-contas`, `cartao-do-plano`, `prisma-do-jogo`, `piramide-oca-do-jogo`, `forma-de-vela`, `parafina`, `balao-de-pensamento`.
- **Aula 14**: `camiseta-do-time`, `short-do-time`, `tabela-de-pares`, `cadeado`, `quadro-de-investigacao`, `numeral-grande`, `cardapio-de-combos`, `folha-de-lista`, `cartao-do-plano`, `tabela-do-jogo`, `notebook`, `avatar-do-jogo`, `bone`, `jaqueta`, `balao-de-pensamento`.
- **Aula 15**: `sacola-de-meias`, `meia-preta`, `meia-branca`, `lanterna`, `quadro-de-investigacao`, `numeral-grande`, `baralho`, `carta-de-naipe`, `monte-de-cartas`, `folha-de-testes`, `cartao-do-plano`, `caixa-do-jogo`, `peca-do-jogo`, `saco-de-bolinhas`, `bolinha-laranja`, `bolinha-branca`, `raquete`, `balao-de-pensamento`.
- **Aula 16**: `saco-de-sorteio`, `papel-premiado`, `papel-em-branco`, `fracao-grande`, `quadro-de-investigacao`, `ficha-dourada`, `ficha-cinza`, `saquinho`, `tabela-de-pares`, `barra-de-chance`, `cartao-do-plano`, `urna-do-jogo`, `pacote-de-figurinhas`, `figurinha-rara`, `figurinha-comum`, `balao-de-pensamento`.
- **Aula 17**: `porta-de-papelao`, `cadeado-vermelho`, `cadeado-azul`, `chave-dourada`, `placa-da-regra`, `seta-da-regra`, `quadro-de-investigacao`, `bau`, `fita-verde`, `pista-de-papel`, `tabela-de-testes`, `cartao-do-plano`, `cartao-do-jogo`, `cartaz-do-passeio`, `capacete`, `skate`, `balao-de-pensamento`.
- **Aula 18**: `tabuleiro-do-gremio`, `peao`, `carta-de-jogada`, `quadro-de-investigacao`, `bolinhas-em-pares`, `cadeado`, `ficha-do-jogo`, `monte-de-fichas`, `tabela-de-tentativas`, `barra-de-fichas`, `cartao-do-plano`, `pecas-do-jogo`, `celular`, `balao-de-pensamento`, `numeral-grande`, `bolinhas-em-grupos-de-tres`.
- **Aula 19**: `balanca-de-pratos`, `caixa-misteriosa`, `pesinho`, `quadro-de-investigacao`, `balao-de-pensamento`, `numeral-grande`, `mensagem-cifrada`, `simbolo-coracao`, `simbolo-sol`, `tabela-de-chutes`, `cartao-do-plano`, `balanca-do-jogo`, `cubinho`.
- **Aula 20**: `notebook`, `pagina-do-canal`, `barra-de-visualizacoes`, `numeral-grande`, `quadro-de-investigacao`, `violao`, `placar-do-campeonato`, `barra-de-pontos`, `folha-de-contas`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 21**: `placar-eletronico`, `quadro-de-investigacao`, `barra-de-medida`, `chave-de-total`, `numeral-grande`, `notebook`, `editor-de-video`, `tabela-de-tentativas`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 22**: `prancheta`, `mural-de-pesquisa`, `quadro-de-investigacao`, `aro-desenhado`, `bolinha-de-pessoa`, `numeral-grande`, `quadro-branco`, `mascara-de-teatro`, `nota-musical`, `conta-armada`, `cartao-do-plano`, `aros-do-jogo`.
- **Aula 23**: `notebook`, `loja-do-jogo`, `quadro-de-ordens`, `ficha-de-mil`, `ficha-de-cem`, `ficha-de-dez`, `ficha-de-um`, `numeral-grande`, `telao-de-ranking`, `conta-armada`, `cartao-do-plano`, `quadro-do-jogo`.
- **Aula 24**: `placa-de-borracha`, `malha-do-palco`, `linha-de-corte`, `numeral-grande`, `expressao-com-produtos`, `canteiro-em-malha`, `muda-de-alface`, `prancheta`, `cartao-do-plano`, `retangulo-do-jogo`.
- **Aula 25**: `parafuso`, `kit-de-robotica`, `pote-de-parafusos`, `quadro-de-investigacao`, `quadro-de-registro`, `numeral-grande`, `garrafinha-de-agua`, `caixa-de-papelao`, `prancheta`, `folha-de-contas`, `cartao-do-plano`, `estoque-do-jogo`.
- **Aula 26**: `notebook`, `emblema-da-guilda`, `decagono`, `canto-amarelo`, `diagonal`, `arco-de-angulo`, `numeral-grande`, `quadro-de-investigacao`, `quadro-branco`, `tabela-de-poligonos`, `quadrilatero`, `pentagono`, `hexagono`, `octogono`, `cartao-do-plano`, `poligono-do-jogo`.
- **Aula 27**: `quadrado-tres-por-tres`, `caneta`, `cartela-de-numeros`, `numeral-grande`, `quadro-de-investigacao`, `notebook`, `folha-de-contas`, `cartao-do-plano`, `grade-do-jogo`.
- **Aula 28**: `televisao`, `controle-de-videogame`, `placar-do-jogo`, `maquina-de-dois-passos`, `quadro-de-investigacao`, `numeral-grande`, `tabela-de-entradas`, `folha-de-contas`, `cartao-do-plano`, `maquina-do-jogo`.
- **Aula 29**: `van`, `prancheta`, `bolinha-de-pessoa`, `quadro-de-investigacao`, `numeral-grande`, `mesa-de-seis-lugares`, `reta-numerada`, `tabuada`, `cartao-do-plano`, `caixas-do-jogo`, `peca-do-jogo`.
- **Aula 30**: `mochila-de-acampamento`, `balanca-de-mao`, `etiqueta-de-limite`, `barra-em-escala`, `numeral-grande`, `quadro-de-investigacao`, `mala-de-mao`, `balanca-digital`, `folha-de-contas`, `reta-numerada`, `cartao-do-plano`, `caixa-do-jogo`, `balanca-de-ponteiro`.
- **Aula 31**: `notebook`, `relogio-digital`, `linha-do-tempo`, `bandeirinha-do-marco`, `numeral-grande`, `quadro-de-investigacao`, `relogio-de-ponteiros`, `folha-de-contas`, `balao-de-pensamento`, `cartao-do-plano`, `linha-do-tempo-do-jogo`.
- **Aula 32**: `placa-quadrada`, `rolo-de-fita-de-led`, `tabela-de-retangulos`, `quadro-de-investigacao`, `numeral-grande`, `canteiro-em-malha`, `rolo-de-tela`, `folha-de-contas`, `cartao-do-plano`, `quadradinho-do-jogo`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 4 | Uma quadra de futebol de salão vista de cima, com uma pessoa dando duas voltas e um pouco mais | “Duzentos metros é pouco mais que duas voltas numa quadra de futebol de salão: faz sentido para o primeiro ponto. Conferir a ordem de grandeza evita um resultado absurdo.” |
| 4 | Um celular com um mapa; o zoom se afasta e, no mesmo pedaço da tela, aparecem mais quarteirões | “É como o zoom do mapa no celular: quando você afasta o zoom, o mesmo centímetro da tela passa a mostrar muito mais rua.” |
| 4 | Uma piscina olímpica comprida e, ao lado, um quarto pequeno com uma cama, na mesma escala | “Quarenta metros é quase o comprimento de uma piscina olímpica: nenhum quarto tem esse tamanho. A ordem de grandeza já avisa que alguma passagem falhou.” |
| 17 | Uma piscina com o aviso da touca; quem está na água usa touca, e quem está sentado na beira aparece com e sem touca | “É como o aviso da piscina: todo mundo que entra na água usa touca. O aviso não diz nada de quem fica sentado na beira.” |
| 25 | Uma mão separa duas notas grandes, depois uma nota pequena e, por último, algumas moedas sobre o balcão | “É como pagar uma compra com as notas maiores primeiro: só no fim entram as moedas.” |
| 28 | Um pé calça a meia e depois o tênis; em seguida, o tênis sai primeiro e a meia depois | “É como tirar a meia e o tênis: quem calçou a meia e depois o tênis tira primeiro o tênis.” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala e mesmo estado inicial: as duas estratégias, hipótese e teste), `barra` (escala fixa), `trajeto` (trechos, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando: a hipótese que falta, a casa que falta), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens, nas contas e nas comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam no Dedé e na Debinha Inventor (as mesmas das outras faixas, no corpo de 11 e 12 anos).
2. O quadro de investigação e o cartão do plano (dois componentes só, com rótulos trocáveis), o `palco-do-jogo` com os 32 casos e os cenários mais usados (`quarto-do-dede-inventor`, `laboratorio-maker`, `quarto-da-debinha-inventor`, `quadra-da-escola`: 36 dos 82 clipes).
3. Os figurinos de escola (`dede-inventor-escola`, `debinha-inventor-escola`) e de treino; depois os de cena.
4. Uma aula piloto inteira: a 2 (frações do resto), com o quarto, o laboratório e a cozinha e objetos simples, para testar a voz, as pausas de 3 s, o quadro de investigação, a comparação das duas estratégias, a aposta antes do jogo, o vídeo depois do Faça você a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 31.
