# Matemática do Construtor em flat 2D: o acervo da produção

Curso **Construindo soluções matemáticas** (Construtor, 9 e 10 anos, 4º e 5º anos): 25 aulas, 65 clipes, cerca de 80 minutos de vídeo (4828 s estimados pela fala, com as 141 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-25.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 65 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, plano do jogo, Rever, respostas, vocabulário, acervo e aposentadorias |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`construtor_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/__init__.py) (`m1.py` aulas 1 a 5, `m2.py` 6 a 10, `m3.py` 11 a 15, `m4.py` 16 a 20, `m5.py` 21 a 25). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`). O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/mN.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/checar.py      # a fonte contra o jogo
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa construtor
python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/construtor/matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa construtor --check
```

O `--faixa construtor` regera só o Construtor (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-construtor.ts`, atualiza a linha do Construtor no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo (`packages/core/src/activity-games/explorador/k1-aulas.ts` a `k5-aulas.ts`), o `checar.py` acusa: troque o Rever lá e rode o `--faixa construtor` de novo.

## Como cada clipe funciona

- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.
- **Clipe 1 (`video-N-ideia`)**: uma situação do dia a dia de quem tem 9 ou 10 anos, com o Dedé ou a Debinha (gincana, treino, feira de ciências, cozinha, excursão, videogame), a pergunta, a pausa, o caso resolvido passo a passo naquela situação, a ideia numa frase e, quando ajuda, uma analogia desenhada de 2 a 3 s. É a ideia do momento 1 do Faça você, num caso diferente do dele.
- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 15, `video-N-aplicar` nas 16 a 25)**: a ideia do momento 2, com duas estratégias comparadas (em geral a do Dedé e a da Debinha) e a pergunta sobre qual funciona melhor e por quê. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na pergunta. O vídeo nunca mostra a resposta do Faça você.
- **Clipe 3 (`video-N-conferir`, aulas 1 a 15, depois do Faça você)**: "Olho no engano". O Dedé ou a Debinha cometem o engano típico da aula (o mesmo que o jogo corrige), quem assiste tenta descobrir na pausa, a Helena explica sem julgar e o clipe termina num pedido para explicar em voz alta ou mostrar com um gesto. Fecha a aula com "Quando terminar, clique em Concluir aula.". Nas aulas 16 a 25, o Faça você fecha a aula.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Crianças**: Dedé e Debinha criança atuam na cena e, em 21 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta com a própria voz, de até dez palavras: o que querem, sentem ou estão fazendo, ou uma opinião que a cena vai conferir, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, a criança reage com pose e expressão (e, no engano, um balão de pensamento com a conta errada).
- **Zappy**: entra só quando a cena precisa dele, em 11 dos 65 clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e com a pergunta que quem assiste faria, o caso de fronteira ou o engano comum que a cena desfaz, sem tirar sarro de ninguém. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida e as linhas do cartão do plano, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “Posso construir junto com vocês, peça por peça?” | apresentar o parceiro |
| `video-1-conferir` | Debinha | “Dezenove é mais que nove, então eu ganhei!” | mostrar o engano |
| `video-2-conferir` | Dedé | “Pronto: a viagem dura uma hora e setenta minutos!” | mostrar o engano |
| `video-3-ideia` | Zappy | “Vou ter que desenhar as dezoito miçangas, uma por uma?” | fazer a pergunta de quem assiste |
| `video-3-conferir` | Dedé | “Deu certinho, então volta para o começo: é azul!” | mostrar o engano |
| `video-4-ideia-1` | Zappy | “Ué, metade de quais morangos?” | fazer a pergunta de quem assiste |
| `video-4-conferir` | Dedé | “Um terço de trinta é dez: toma, Debinha!” | mostrar o engano |
| `video-5-conferir` | Dedé | “Achei: duas abóboras pesam dezessete quilos!” | mostrar o engano |
| `video-6-conferir` | Debinha | “Pronto, contei tudo: são seis caixas de leite!” | mostrar o engano |
| `video-7-conferir` | Debinha | “Oba, dei quinze voltas na chave!” | mostrar o engano |
| `video-8-conferir` | Dedé | “Fácil, vou precisar de onze mudas!” | mostrar o engano |
| `video-9-conferir` | Dedé | “Oba, dá para pedir sete brotinhos diferentes!” | mostrar o engano |
| `video-10-ideia-1` | Dedé | “Será que eu esqueci algum caminho?” | mostrar o limite da estratégia 1 |
| `video-11-conferir` | Dedé | “A mediana é catorze, que está no meio da lista!” | mostrar o engano |
| `video-12-ideia` | Zappy | “E se o Dedé pegar um balão amarelo?” | propor o caso de fronteira |
| `video-12-conferir` | Dedé | “A quadra está fechada, então está chovendo!” | mostrar o engano |
| `video-13-conferir` | Debinha | “Subiu vinte e cinco e desceu vinte e cinco: voltou!” | mostrar o engano |
| `video-14-ideia` | Zappy | “Então eu chego ao lago com um pulinho só!” | tentar o engano comum |
| `video-14-conferir` | Dedé | “Nossa, são setecentos metros de caminho!” | mostrar o engano |
| `video-15-ideia` | Zappy | “Eu tiro três bolinhas e pronto, todas da mesma cor!” | tentar o engano comum |
| `video-15-conferir` | Dedé | “Para garantir, cada balde precisa de cinco bolinhas!” | mostrar o engano |
| `video-16-aplicar` | Dedé | “Oito mais seis: catorze colegas leram nas férias!” | mostrar a estratégia 1 |
| `video-17-ideia` | Dedé | “Detetive não abre o saquinho, descobre pela balança!” | combinar o desafio |
| `video-18-ideia` | Zappy | “Se sobraram três brigadeiros, posso comer esses?” | errar de um jeito bobo |
| `video-19-ideia` | Debinha | “Mas eu só tenho duas fichas de um!” | mostrar o problema |
| `video-19-aplicar` | Zappy | “Então eu troco uma ficha da casa das dezenas!” | tentar o engano comum |
| `video-20-aplicar` | Dedé | “Ih, me perdi na quinta fileira!” | mostrar o limite da estratégia 1 |
| `video-22-ideia` | Zappy | “Quatro mil e duzentos é muito mais que cinco, então passou?” | tentar o engano comum |
| `video-23-aplicar` | Dedé | “Fácil: é só fazer oitenta menos trinta e cinco!” | mostrar o engano |
| `video-24-ideia` | Zappy | “Eu ponho todas numa fila comprida e pronto!” | tentar o engano comum |
| `video-24-aplicar` | Dedé | “Achei dois jeitos, então não tem mais nenhum!” | mostrar o limite da estratégia 1 |
| `video-25-ideia` | Zappy | “E num triângulo bem comprido e fininho, também dá meia volta?” | propor o caso de fronteira |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem Helena, Dedé criança e Debinha criança, de frente, com rig completo. O Construtor usa a mesma versão criança da Faísca e do Explorador, como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md) para 9 e 10 anos; o amadurecimento fica na roupa, na atuação e nas situações (escola, esporte, cozinha, excursão). A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena; o cabelo e os óculos nunca mudam, e o boné e o capacete ficam por cima do cabelo do acervo.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo | todas | existe |
| `debinha-arte` | Debinha | Avental de pintura comprido, manchado de tinta, sobre a camiseta rosa listrada, legging azul-marinho e tênis rosa | 8, 20 | **falta** |
| `debinha-casa` | Debinha | Vestido rosa de gola clara, legging azul-marinho e sapatilha rosa | 1, 3, 4, 6, 9, 10, 11, 13, 15, 21, 25 | existe (figurino padrão) |
| `debinha-ciclista` | Debinha | Capacete rosa, camiseta rosa de manga comprida, bermuda azul-marinho, luvinhas sem dedos e tênis rosa | 2 | **falta** |
| `debinha-coral` | Debinha | Camiseta rosa do coral com notas musicais brancas, saia azul-marinho até o joelho, meia branca e sapatilha rosa | 23 | **falta** |
| `debinha-cozinha` | Debinha | Vestido rosa com avental rosa-claro de bolinhas e o cabelo preso por uma tiara | 4 | **falta** |
| `debinha-detetive` | Debinha | Casaquinho rosa-escuro de botões grandes sobre o vestido, lupa na mão | 17 | **falta** (o mesmo do Explorador) |
| `debinha-educacao-fisica` | Debinha | Camiseta branca de educação física da escola com gola rosa e o escudo amarelo, bermuda de lycra azul-marinho, meia branca e tênis rosa | 7, 11 | **falta** |
| `debinha-escola` | Debinha | Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo, saia-calça azul-marinho, meia branca, tênis rosa e mochila rosa | 5, 9, 12, 13, 14, 16, 25 | **falta** |
| `debinha-horta` | Debinha | Chapéu de aba larga sobre o cabelo de sempre, camiseta rosa, avental verde de jardinagem com bolsos, luvas de jardim e galochas amarelas | 11, 20 | **falta** |
| `debinha-jardineira` | Debinha | Jardineira jeans clara sobre camiseta rosa listrada, tênis rosa | 7, 19, 22, 24 | **falta** (a mesma do Explorador) |
| `debinha-junina` | Debinha | Vestido xadrez rosa de festa junina com babado, chapéu de palha sobre o cabelo de sempre | 18 | **falta** (o mesmo do Explorador) |
| `debinha-passeio` | Debinha | Camiseta rosa, bermuda jeans, boné rosa, mochila pequena de passeio com garrafinha e tênis rosa | 14 | **falta** |
| `debinha-pijama` | Debinha | Pijama rosa de bolinhas, pantufa rosa | 7 | **falta** (o mesmo do Explorador) |
| `dede-casa` | Dedé | Camiseta azul-marinho com a estrela amarela, bermuda cáqui de bolsos, meia branca e tênis vermelho | 1, 2, 3, 4, 6, 7, 9, 10, 11, 13, 15, 19, 21, 22, 24, 25 | existe a camiseta; **falta** a bermuda (a mesma do Explorador) |
| `dede-cozinha` | Dedé | Camiseta da estrela com avental azul-marinho de bolso grande, mangas dobradas, calça escura e tênis vermelho | 4 | **falta** |
| `dede-detetive` | Dedé | Camiseta da estrela, capa bege de detetive aberta e lupa na mão | 17 | **falta** (a mesma do Explorador) |
| `dede-educacao-fisica` | Dedé | Camiseta branca de educação física da escola com o escudo amarelo, short azul-marinho, meia branca e tênis vermelho | 11 | **falta** |
| `dede-escola` | Dedé | Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo no peito, bermuda azul-marinho, tênis vermelho e mochila nas costas | 1, 2, 5, 6, 8, 12, 13, 14, 16, 21, 23, 24 | **falta** |
| `dede-feira` | Dedé | Camiseta da estrela, avental verde de feirante de brincadeira e boné azul-marinho | 5 | **falta** (o mesmo do Explorador) |
| `dede-festa` | Dedé | Camisa polo azul-marinho para festa, calça escura e tênis vermelho | 12 | **falta** (a mesma do Explorador) |
| `dede-futebol` | Dedé | Camisa de time azul-marinho com o número 10 amarelo nas costas, calção branco, meião vermelho e chuteira preta | 2 | **falta** |
| `dede-horta` | Dedé | Camiseta da estrela, chapéu de palha de aba larga sobre o cabelo, luvas de jardinagem verdes, bermuda cáqui e galocha vermelha | 8 | **falta** |
| `dede-junino` | Dedé | Camisa xadrez azul de festa junina, lenço vermelho no pescoço, chapéu de palha, calça escura e tênis vermelho | 18 | **falta** (o mesmo do Explorador) |
| `dede-natacao` | Dedé | Roupão azul-marinho com capuz sobre a sunga de listra vermelha, chinelo vermelho e a touca de natação na mão (os óculos de sempre no rosto) | 23 | **falta** |
| `dede-passeio` | Dedé | Camiseta da estrela, boné azul-marinho, mochila pequena de passeio com garrafinha, bermuda cáqui e tênis vermelho | 10, 14, 22 | **falta** |
| `dede-pintura` | Dedé | Macacão jeans de pintor com respingos de tinta sobre a camiseta da estrela, boné azul-marinho e tênis vermelho | 20 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (23), Dedé (80), Debinha (74) | sim | rig atual |
| `apontar-d` | Helena (26), Dedé (8), Debinha (3) | sim | rig atual |
| `apresentar` | Helena (124), Debinha (1) | sim | rig atual |
| `escuta` | Helena (145) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (46), Debinha (36) | **falta** | mão no queixo, olhar para cima |
| `contar-dedos` | Dedé (4), Debinha (1) | **falta** | 1 a 5 dedos levantados, trocados no número falado |
| `surpresa` | Dedé (17), Debinha (4) | parcial | boca `O`, ombros para cima, sobrancelhas altas |
| `comemorar` | Dedé (9), Debinha (13) | **falta** | braços para cima com punhos fechados |
| `sentado` | Dedé (15), Debinha (13) | **falta** | sentado à mesa, no sofá e no chão de pernas cruzadas |
| `agachado` | Debinha (1) | **falta** | ajoelhado ou de cócoras diante do objeto |
| `falando` | Dedé (16), Debinha (5) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (4) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (11) | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que a Faísca e o Explorador pedem: desenhadas uma vez, servem às três faixas. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Construtor pede vista de costas.

## Cenários

Reaproveitar os da Faísca e do Explorador quando já desenhados (`sala-mesa`, `sala-tapete`, `mesa-da-cozinha`, `quarto-do-dede`, `quarto-da-debinha`, `praca`, `feira`). Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `sala-de-aula` | 5-ideia, 5-ideia-1, 8-ideia, 13-ideia-1, 14-ideia-1, 16-ideia, 24-ideia | Sala de aula clara de frente: quadro branco, carteiras duplas, mural de cortiça e janela; a vista de cima de uma carteira |
| `quarto-da-debinha` | 3-ideia, 3-ideia-1, 6-ideia-1, 7-conferir, 9-ideia-1 | Cama, calendário de parede, escrivaninha e estante (o mesmo do Explorador) |
| `quarto-do-dede` | 3-conferir, 4-conferir, 17-ideia, 17-aplicar, 22-ideia | Cama, prateleira com caixas de brinquedo e uma escrivaninha pequena (o mesmo do Explorador) |
| `horta-da-escola` | 8-conferir, 11-ideia, 20-ideia | Horta da escola com canteiros retangulares quadriculados por barbante, mudas de feijão em fila com uma régua de madeira fincada na terra, regador e cerca baixa de madeira; a vista de frente das mudas e a vista de cima de um canteiro em malha |
| `mesa-da-cozinha` | 4-ideia, 4-ideia-1, 21-aplicar | A cozinha da Faísca, com a vista de cima da mesa para barras, frutas e travessas |
| `patio-da-escola` | 2-conferir, 8-ideia-1, 12-conferir | Pátio da escola com o portão aberto, um ônibus de excursão estacionado e um relógio de parede grande sobre a porta |
| `quadra-da-escola` | 1-ideia, 7-ideia, 11-ideia-1 | Quadra coberta da escola com o placar eletrônico na parede, a trave e a arquibancada de três degraus |
| `quermesse` | 7-ideia-1, 15-ideia, 15-conferir | Pátio da escola enfeitado de quermesse, com bandeirinhas, barracas de toldo listrado, uma roda de brincadeiras com seta e sino, saco de pano de sorteio, baldes coloridos e bolinhas de pingue-pongue; a vista de frente da roda |
| `sala-mesa` | 1-ideia-1, 13-ideia, 15-ideia-1 | Mesa da sala de frente, com a vista de cima da mesa para cartas, papéis e peças (a mesma do Explorador) |
| `sala-tapete` | 10-ideia-1, 19-ideia, 19-aplicar | O tapete da sala da Faísca e do Explorador, com um relógio de ponteiros na parede |
| `barraca-da-festa` | 18-ideia, 18-aplicar | Festa junina no pátio da escola: barraca de doces e barraca de pipoca lado a lado, bandeirinhas, balcão de madeira e, ao fundo, um palquinho; a vista de cima do balcão para bandejas, caixinhas e cestas |
| `biblioteca-da-escola` | 12-ideia-1, 16-aplicar | Biblioteca da escola com estantes baixas, livros com etiquetas coloridas na lombada, mesa redonda de leitura e um cartaz de pesquisa em branco na parede |
| `cantina-da-escola` | 6-ideia, 9-ideia | Balcão da cantina com o cardápio desenhado na parede (sanduíches e sucos), geladeira de porta de vidro e a vista de cima do balcão |
| `mapa-do-bairro` | 10-ideia, 10-conferir | A rua do bairro de frente, com casas e a padaria; e a vista de cima das ruas em malha de quarteirões quadrados, com a casa do Dedé, a casa da vó e a padaria (a mesma do Explorador) |
| `auditorio-da-escola` | 23-aplicar | Auditório da escola com palco baixo, cortina vermelha, fileiras de cadeiras e um relógio de parede ao lado do palco |
| `campinho` | 2-ideia | Campinho de terra batida com uma trave pequena, arquibancada de madeira e um relógio de ponteiros grande no alto do muro |
| `despensa` | 6-conferir | Despensa da cozinha com prateleiras fundas e uma pilha de caixas de leite; a vista de cima da prateleira |
| `entrada-do-zoologico` | 14-conferir | Portão do zoológico com um painel grande do mapa, os desenhos dos recintos e a régua da escala no canto |
| `feira` | 5-conferir | Banca de feira com toldo, balança de dois pratos e caixas de fruta (a mesma do Explorador) |
| `hortifruti` | 22-aplicar | Hortifrúti do bairro com caixas de frutas, cestas de vime e uma balança digital de bancada de frente, com o visor grande |
| `mesa-de-artes` | 25-ideia | Mesa de artes da escola com papéis coloridos, cola e um mosaico de papel começado na parede; a vista de cima da mesa |
| `muro-do-patio` | 20-aplicar | Muro comprido do pátio da escola com um painel retangular demarcado para azulejos, latas de tinta e uma escadinha; a vista de frente do painel quadriculado |
| `papelaria` | 13-conferir | Balcão de papelaria com caixas de lápis de cor na prateleira e uma etiqueta de preço grande pendurada em cada caixa |
| `parque-da-cidade` | 14-ideia | Entrada de um parque com árvores, lago e uma placa grande com o mapa das trilhas; a vista de frente do mapa |
| `piscina-do-clube` | 23-ideia | Beira da piscina coberta do clube, com raias, uma arquibancada baixa e um relógio de ponteiros grande na parede |
| `pizzaria` | 9-conferir | Pizzaria de bairro com mesa de toalha xadrez, cardápio de sabores e bordas e o forno ao fundo |
| `praca` | 2-ideia-1 | Bancos, árvore e escorregador, com a vista de cima da praça (a mesma do Explorador) |
| `quintal-com-cesta` | 11-conferir | Quintal de piso claro com uma cesta de basquete baixa presa no muro e um quadro de giz para marcar pontos |
| `quintal-com-ladrilhos` | 25-aplicar | Quintal cimentado com uma pilha de ladrilhos de seis lados, um banquinho de madeira e um muro baixo; a vista de cima de um ladrilho |
| `sala-de-materiais` | 21-ideia | Sala de materiais da escola: prateleiras com caixas, uma mesa comprida com uma montanha de lápis de cor e pilhas de estojos vazios |
| `sala-do-videogame` | 1-conferir | Sofá, televisão com o placar do jogo e tapete; a vista da tela da televisão de frente |
| `salao-de-festa` | 12-ideia | Salão de festa de aniversário com mesa de doces, balões vermelhos e amarelos presos nas cadeiras e bandeirinhas |
| `varanda-com-vasos` | 24-aplicar | Varanda com chão de cerâmica, uma prateleira larga de madeira, vasinhos de planta iguais e um regador |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/`. Nunca mostrar botões, teclado, registro preenchido, dicas ou o resultado.

| Aula | Componente | Plano (cartão) | O caso parado na tela |
| --- | --- | --- | --- |
| 1 | `k1-casas.tsx` | Maior na centena · Depois a dezena · Ler o número | três casas vazias e os cartões 3, 0 e 4 fora delas, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 2 | `k1-duracao.tsx` | Até a hora cheia · Horas inteiras · Minutos que faltam | a linha do tempo do jogo começando às 8h20, com a bandeira nas 10h10 e o cartão do plano ao lado, sem nenhum trecho aceso |
| 3 | `k1-ciclo.tsx` | Achar o bloco · Pular blocos · Ver a sobra | a fila de estrela, círculo e quadrado do jogo, com a casa 23 vazia e o cartão do plano ao lado, sem nenhum bloco marcado |
| 4 | `k1-fracoes.tsx` | Usar a metade · Terço do resto · Contar o que sobra | a barra de 12 peças do jogo inteira, sem nenhum corte, e o cartão do plano ao lado |
| 5 | `k1-balanca.tsx` | Tirar dos dois lados · Repartir · Conferir | a balança do jogo reta, com duas caixas e duas peças pequenas contra doze, e o cartão do plano ao lado |
| 6 | `k2-montar.tsx` | Uma camada · Quantas camadas · O bloco todo | o bloco de cubinhos do jogo, seis por dois por dois, visto de frente e sem nenhum número, com o cartão do plano ao lado |
| 7 | `k2-giros.tsx` | Uma volta tem 4 · Tirar voltas · O que sobra | a roda do jogo com a seta para cima e o cartão do plano ao lado, sem nenhum passo dado |
| 8 | `k2-area.tsx` | Área toda · Tirar o pedaço · O que sobra | o retângulo de cinco linhas de sete do jogo, com o pedaço de três por dois marcado no canto e o cartão do plano ao lado, sem nenhum número |
| 9 | `k2-tabela.tsx` | Todos os pares · Tirar o proibido · Contar | a tabela vazia do jogo, com a estrela e a lua nas linhas, as cinco molduras nas colunas e o cadeado numa casa, e o cartão do plano ao lado |
| 10 | `k2-caminhos.tsx` | Um caminho · Somar as entradas · Chegar à estrela | a malha de pontos do jogo com o lápis no canto e a estrela três para a direita e dois para cima, sem nenhum número, e o cartão do plano ao lado |
| 11 | `k3-mediana.tsx` | Pôr em ordem · Achar a do meio | as três barras do jogo fora de ordem, 9, 2 e 4, com o cartão do plano ao lado, sem nenhuma barra no meio marcada |
| 12 | `k3-pistas.tsx` | Ler a regra · Olhar o cartão · Concluir | a placa “todo triângulo é listrado” e o cartão triangular do jogo, sem nada desenhado por dentro, com o cartão do plano ao lado |
| 13 | `k3-porcento.tsx` | Aumentar 20% · Nova base · Tirar 25% | a barra do jogo inteira, cem por cento igual a duzentos, sem nenhuma coluna nova, com o cartão do plano ao lado |
| 14 | `k3-escala.tsx` | Medir no mapa · Cada cm vale 2000 · Passar a metros | o mapa do jogo com o segmento e a régua fora dele, a escala 1 : 2000 no canto e o cartão do plano ao lado |
| 15 | `k3-caixas.tsx` | Pior caso: 3 em cada · Mais uma · Contar | as duas caixas vazias do jogo e as peças fora delas, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 16 | `k4-aros.tsx` | Os dois juntos · Só A e só B · Todos | os dois aros vazios do jogo, A e B, com 13, 11 e 3 ao lado e o cartão do plano: a pergunta fica com quem assiste |
| 17 | `k4-codigo.tsx` | Tirar o 6 · Repartir · Conferir | a balança do jogo reta, com as duas peças iguais e seis cubinhos de um lado e dezesseis do outro, e o cartão do plano ao lado |
| 18 | `k4-guardar.tsx` | Encher caixas · Ver a sobra · Contar caixas | as 31 peças num montinho e as caixas vazias do jogo, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 19 | `k4-trocas.tsx` | Trocar quando falta · Tirar por ordem · Conferir somando | o quadro de ordens do jogo com 4006 em fichas e a conta 4006 menos 1756 sem resultado, com o cartão do plano ao lado |
| 20 | `k4-produtos.tsx` | Cortar os lados · Quatro áreas · Somar | o retângulo do jogo, de 26 por 15, sobre a malha e sem nenhum corte, com o cartão do plano ao lado |
| 21 | `k5-divisao.tsx` | Grupos grandes · Grupos menores · O que sobra | o estoque do jogo com mil cento e vinte e cinco peças e o grupo de sete, sem nenhum grupo tirado, e o cartão do plano ao lado |
| 22 | `k5-unidade.tsx` | Tudo em gramas · Completar até o limite · Quanto falta | a caixa do jogo na balança de ponteiro, com o ponteiro antes da linha vermelha e o cartão do plano ao lado |
| 23 | `k5-tempo.tsx` | Até as 10h · O que passa das 10h | a linha do tempo do jogo começando às 9h45, com a marca das 10h e os blocos apagados, e o cartão do plano ao lado |
| 24 | `k5-retangulos.tsx` | Listar todos · Medir o contorno · Escolher o menor | os doze quadradinhos do jogo soltos e a tabela só com a linha de uma linha de doze, com o cartão do plano ao lado |
| 25 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | o polígono de nove lados do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado |

## Objetos e diagramas

Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, o trecho aceso também ganha o número, o proibido também tem o cadeado).

- **Aula 1**: `abertura-do-curso`, `ficha-verde`, `ficha-azul`, `ficha-amarela`, `placar-de-tres-casas`, `numeral-grande`, `carta-de-numero`, `folha-de-lista`, `casa-tracejada`, `placa`, `barra`, `cubinho`, `cartao-do-plano`, `cartao-do-jogo`, `televisao`, `placar-do-videogame`, `controle-de-videogame`, `balao-de-pensamento`.
- **Aula 2**: `relogio-de-ponteiros`, `linha-do-tempo`, `trecho-da-linha`, `bola`, `numeral-grande`, `bicicleta`, `cartao-do-plano`, `linha-do-tempo-do-jogo`, `bandeira`, `onibus`, `balao-de-pensamento`, `conta-armada`.
- **Aula 3**: `micanga`, `fio-da-pulseira`, `arco-de-grupo`, `reta-numerada`, `numeral-grande`, `cartao-do-plano`, `figura-do-jogo`, `livro-azul`, `livro-vermelho`, `livro-verde`, `estante`, `balao-de-pensamento`.
- **Aula 4**: `barra-de-chocolate`, `linha-de-corte`, `numeral-grande`, `morango`, `travessa`, `forma-de-bolo`, `liquidificador`, `barra-de-quadradinhos`, `folha-de-contas`, `cartao-do-plano`, `barra-do-jogo`, `figurinha`, `album`, `balao-de-pensamento`.
- **Aula 5**: `balanca-de-pratos`, `latinha`, `pesinho`, `fiel-da-balanca`, `quadro-de-chutes`, `cartao-do-plano`, `balanca-do-jogo`, `caixa-do-jogo`, `abobora`, `peso-de-um-quilo`, `balao-de-pensamento`.
- **Aula 6**: `caixinha-de-suco`, `bloco-de-caixinhas`, `vista-de-frente`, `vista-de-cima`, `numeral-grande`, `placa-de-eva`, `canto-quadriculado`, `folha-de-contas`, `cartao-do-plano`, `bloco-do-jogo`, `caixa-de-leite`, `pilha-de-caixas`, `balao-de-pensamento`.
- **Aula 7**: `seta-no-chao`, `placar`, `trave`, `arquibancada`, `porta`, `marca-de-quarto`, `roda-de-brincadeiras`, `seta-da-roda`, `sino`, `cartao-do-plano`, `roda-do-jogo`, `caixinha-de-musica`, `chave-de-corda`, `balao-de-pensamento`.
- **Aula 8**: `mural`, `quadradinho-de-papel`, `numeral-grande`, `muro-quadriculado`, `janela`, `lata-de-tinta`, `folha-de-contas`, `cartao-do-plano`, `retangulo-do-jogo`, `pedaco-do-jogo`, `canteiro-quadriculado`, `muda`, `balao-de-pensamento`.
- **Aula 9**: `cardapio`, `sanduiche`, `suco`, `tabela-de-pares`, `numeral-grande`, `cartao-de-bichinho`, `sapo`, `gato`, `peixe`, `fundo-colorido`, `cadeado`, `folha-de-lista`, `cartao-do-plano`, `tabela-do-jogo`, `cardapio-da-pizzaria`, `pizza-brotinho`, `borda`, `balao-de-pensamento`.
- **Aula 10**: `quarteirao`, `esquina`, `casa-do-dede`, `caminho-colorido`, `seta-de-entrada`, `numeral-grande`, `tabuleiro-quadriculado`, `peao`, `castelo-de-brinquedo`, `cartao-do-plano`, `malha-do-jogo`, `lapis`, `estrela-do-jogo`, `padaria`, `balao-de-pensamento`.
- **Aula 11**: `muda-de-feijao`, `regua-de-madeira`, `barra-de-medida`, `numeral-grande`, `fita-metrica`, `marca-de-salto`, `folha-de-anotacao`, `cartao-do-plano`, `barra-do-jogo`, `cesta-de-basquete`, `bola-de-basquete`, `quadro-de-giz`, `balao-de-pensamento`.
- **Aula 12**: `balao-vermelho`, `balao-amarelo`, `bala`, `placa-da-regra`, `livro-de-dinossauro`, `livro-de-planetas`, `etiqueta-verde`, `cartao-do-plano`, `cartao-do-jogo`, `quadra-com-portao`, `cadeado`, `nuvem-de-chuva`, `lata-de-tinta`, `balao-de-pensamento`.
- **Aula 13**: `livro-fino`, `livro-grosso`, `barra-de-cem-por-cento`, `coluna-de-dez-por-cento`, `numeral-grande`, `tampinha`, `pote-de-reciclagem`, `folha-de-contas`, `cartao-do-plano`, `barra-do-jogo`, `caixa-de-lapis-de-cor`, `etiqueta-de-preco`, `balao-de-pensamento`.
- **Aula 14**: `mapa-das-trilhas`, `regua-de-escola`, `trecho-da-trilha`, `numeral-grande`, `planta-da-escola`, `folha-de-contas`, `fita-de-um-metro`, `cartao-do-plano`, `mapa-do-jogo`, `segmento-do-jogo`, `mapa-do-zoologico`, `balao-de-pensamento`, `campo-de-futebol-desenhado`.
- **Aula 15**: `saco-de-sorteio`, `bolinha-vermelha`, `bolinha-azul`, `numeral-grande`, `carta-de-baralho`, `monte-de-cartas`, `cartao-do-plano`, `caixa-do-jogo`, `peca-do-jogo`, `balde-colorido`, `bolinha-de-pingue-pongue`, `balao-de-pensamento`.
- **Aula 16**: `quadro-branco`, `aro-desenhado`, `bolinha-de-pessoa`, `touca-de-natacao`, `faixa-de-judo`, `numeral-grande`, `prancheta`, `gibi`, `livro-de-aventura`, `balao-de-pensamento`, `cartao-do-plano`, `aros-do-jogo`.
- **Aula 17**: `placa-do-clube`, `balanca-de-pratos`, `saquinho`, `bolinha-de-gude`, `lupa`, `bilhete-secreto`, `simbolo-coracao`, `simbolo-sol`, `balao-de-pensamento`, `cartao-do-plano`, `balanca-do-jogo`, `cubinho`.
- **Aula 18**: `brigadeiro`, `caixinha-de-quatro`, `bandeja`, `numeral-grande`, `saquinho-de-pipoca`, `cesta`, `reta-numerada`, `palquinho`, `cartao-do-plano`, `caixas-do-jogo`, `peca-do-jogo`.
- **Aula 19**: `tabuleiro`, `ficha-verde`, `ficha-azul`, `ficha-amarela`, `quadro-de-ordens`, `numeral-grande`, `conta-armada`, `cartao-do-plano`, `quadro-do-jogo`.
- **Aula 20**: `muda-de-alface`, `canteiro`, `regador`, `malha-de-quadradinhos`, `linha-de-corte`, `numeral-grande`, `painel-de-azulejos`, `azulejo`, `balao-de-pensamento`, `cartao-do-plano`, `retangulo-do-jogo`.
- **Aula 21**: `lapis-de-cor`, `estojo`, `quadro-de-registro`, `numeral-grande`, `bala`, `saquinho-de-lembranca`, `pote`, `cartao-do-plano`, `estoque-do-jogo`.
- **Aula 22**: `mochila`, `etiqueta-de-limite`, `balanca-digital`, `pacote-de-um-quilo`, `pacotinho-de-cem-gramas`, `barra-em-escala`, `cesta-de-vime`, `fruta`, `conta-armada`, `cartao-do-plano`, `caixa-do-jogo`, `balanca-de-ponteiro`.
- **Aula 23**: `relogio-de-ponteiros`, `linha-do-tempo`, `bandeirinha-do-marco`, `chave-de-total`, `balao-de-pensamento`, `conta-armada`, `cartao-do-plano`, `linha-do-tempo-do-jogo`.
- **Aula 24**: `foto-quadrada`, `mural-de-cortica`, `rolo-de-fita`, `tabela-de-escolhas`, `vasinho`, `prateleira`, `regador`, `cartao-do-plano`, `quadradinho-do-jogo`.
- **Aula 25**: `triangulo-de-papel`, `transferidor-desenhado`, `arco-de-angulo`, `cartao-quadrado`, `ladrilho-de-seis-lados`, `diagonal`, `canto-amarelo`, `cartao-do-plano`, `poligono-do-jogo`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 1 | Uma fila de três poltronas de cinema com um balde de pipoca nas duas das pontas e a do meio vazia; a vazia some e a da direita escorrega para o lado | “O zero é como uma poltrona vazia na fila do cinema: ninguém está sentado nela, mas, se você tirar a poltrona, quem estava depois dela muda de lugar.” |
| 2 | Um balcão de padaria, moedas completando um valor até uma nota redonda e, depois, mais moedas ao lado | “É como o troco na padaria: a moça do caixa primeiro completa até o valor redondo e só depois junta o resto.” |
| 3 | Uma roda com os sete dias da semana dá uma volta inteira e para no mesmo dia | “É como os dias da semana: a cada sete dias o nome volta, por isso dá para saber o dia de daqui a muito tempo sem olhar o calendário inteiro.” |
| 4 | Um copo grande e um copinho de café, os dois pela metade, lado a lado | “É como meio copo: meio copo de um copo grande enche muito mais do que meio copinho de café.” |
| 5 | Dois times de adultos, de camiseta azul e de camiseta laranja, puxando uma corda; sai uma pessoa de cada lado e a fita do meio da corda não se mexe | “É como um cabo de guerra empatado: se sai uma pessoa de cada lado, continua empatado.” |
| 6 | Um prédio de quatro andares com três janelas em cada; um andar acende e depois os outros, um por um | “É como contar os apartamentos de um prédio: você conta os de um andar e depois quantos andares iguais ele tem.” |
| 7 | Uma pizza em quatro fatias, que se juntam uma de cada vez até fechar o círculo | “É como uma pizza cortada em quatro: quatro quartos fazem a pizza inteira.” |
| 8 | Uma caixa de ovos de duas fileiras de seis; uma fileira acende e depois a outra | “É como uma caixa de ovos: você conta uma fileira e vê quantas fileiras ela tem.” |
| 9 | Um tabuleiro de batalha naval com letras nas linhas, números nas colunas e um navio numa casa | “É como a batalha naval: cada casa do tabuleiro é o encontro de uma linha com uma coluna.” |
| 10 | Dois riachos se encontram e formam um rio mais largo | “É como um rio que recebe dois riachos: a água que segue é a dos dois juntos.” |
| 11 | Cinco bonecas russas de tamanhos diferentes, misturadas, que se arrumam da menor para a maior; a terceira ganha contorno | “É como as bonecas russas enfileiradas da menor para a maior: só depois da fila arrumada dá para apontar a boneca do meio.” |
| 12 | Uma pilha de camisetas do uniforme, todas com o escudo; uma sai da pilha e o escudo dela acende | “Uma regra com todo vale para cada um daquele tipo. É como o escudo do uniforme: se toda camiseta do uniforme tem o escudo, qualquer camiseta do uniforme que você pegar vai ter o escudo.” |
| 13 | Um celular pequeno e um carregador portátil grande, os dois com a bateria cheia marcada 100% | “É como a bateria cheia: cem por cento da bateria do celular dura muito menos do que cem por cento de um carregador grande.” |
| 14 | Um carrinho de brinquedo na palma da mão ao lado de um carro de verdade, com a etiqueta 1 : 40 na caixinha | “É como um carrinho em miniatura: cada centímetro do carrinho vale muitos centímetros do carro de verdade, e a escala da caixa diz quantos.” |
| 15 | Uma mochila aberta com um guarda-chuva dentro, sob um céu de sol com uma nuvem pequena | “É como pôr o guarda-chuva na mochila num dia de sol: quem quer garantir se prepara para o caso mais difícil.” |
| 16 | Duas ruas que se cruzam vistas de cima, com a placa de cada rua; o quadradinho da esquina acende | “É como a esquina de duas ruas: ela fica nas duas ruas ao mesmo tempo, mas é um lugar só.” |
| 18 | Carrinhos de montanha-russa cheios de adultos saindo e, por último, um carrinho com só dois passageiros e um banco vazio | “É como os carrinhos de uma montanha-russa: se sobram duas pessoas na fila, sai mais um carrinho para elas, mesmo meio vazio.” |
| 21 | Uma mala aberta recebe primeiro um casaco dobrado e um tênis, e depois meias e um boné nos cantos | “É como arrumar uma mala: primeiro entram as coisas grandes, e as pequenas vão nos cantinhos que sobram.” |
| 22 | Um bolo com uma vela e a etiqueta 1 ano, ao lado de um calendário de doze folhas, com um sinal de igual | “É como a idade em anos e em meses: um ano e doze meses são o mesmo tempo, mas o doze parece maior se você esquecer a unidade.” |
| 23 | Uma fita com uma marca de caneta; uma tesoura sem ponta corta na marca e os dois pedaços ficam lado a lado, com o comprimento todo em cima | “É como uma fita cortada numa marca: o pedaço antes da marca e o pedaço depois dela, juntos, dão a fita inteira.” |
| 24 | A planta de uma casa com quatro cômodos; cada cômodo ganha um visto, um de cada vez | “É como procurar uma chave perdida: você só pode dizer que ela não está em casa depois de olhar em todos os cômodos.” |
| 25 | Uma seta no chão gira meia volta, de frente para trás | “É como dar meia volta no lugar: você estava de frente e fica de costas, girando cento e oitenta graus.” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala: as duas estratégias, os dois números), `barra` (escala fixa), `trajeto` (trechos da linha do tempo, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens e comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam (os mesmos da Faísca e do Explorador).
2. Os cenários mais usados (`sala-de-aula`, `quarto-da-debinha`, `quarto-do-dede`, `quadra-da-escola`: 20 dos 65 clipes), o `palco-do-jogo` com os 25 casos e o cartão do plano (um componente só, com três linhas).
3. Os figurinos de escola (`dede-escola`, `debinha-escola`) e os de casa; depois os de cena.
4. Uma aula piloto inteira: a 4 (frações do resto), com a cozinha e objetos simples, para testar a voz, as pausas de 3 s, o cartão do plano, o vídeo depois do Faça você a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 24.
