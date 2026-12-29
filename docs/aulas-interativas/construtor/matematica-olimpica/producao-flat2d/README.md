# Matemática do Construtor em flat 2D: o acervo da produção

Curso **Construindo soluções matemáticas** (Construtor, 9 e 10 anos, 4º e 5º anos): 45 aulas, 138 clipes, cerca de 149 minutos de vídeo (8925 s estimados pela fala, com as 296 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-45.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 138 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, plano do jogo, Rever, respostas, vocabulário, acervo e aposentadorias |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`construtor_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/__init__.py) (`m1.py` a `m9.py`, uma por módulo, cinco aulas em cada; os nomes e a ordem ficam em `MODULOS`). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`). O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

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

O `--faixa construtor` regera só o Construtor (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-construtor.ts`, atualiza a linha do Construtor no `catalogo-cursos.json` e formata os JSON. Atualiza também o `modulos.md` e a lista de aulas do README do curso. Não toca nas outras faixas, na apostila nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo (`packages/core/src/activity-games/explorador/construtor-ano-1.ts` a `construtor-ano-3.ts`), o `checar.py` acusa: troque o Rever lá e rode o `--faixa construtor` de novo.

## Como cada clipe funciona

- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.
- **Primeiro clipe (`video-N-ideia`)**: uma situação do dia a dia de quem tem 9 ou 10 anos, com o Dedé ou a Debinha (gincana, treino, feira de ciências, cozinha, excursão, videogame), a pergunta, a pausa, o caso resolvido passo a passo naquela situação, a ideia numa frase e, quando ajuda, uma analogia desenhada de 2 a 3 s. É a ideia do momento 1 do Faça você, num caso diferente do dele.
- **Clipe antes do jogo (`video-N-ideia-1`; nas aulas 31, 33 e 40, que têm três ideias, `video-N-ideia-2`)**: a ideia seguinte, com um caso novo ou duas estratégias comparadas (em geral a do Dedé e a da Debinha). No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na pergunta. O vídeo nunca mostra a resposta do Faça você.
- **Último clipe (`video-N-conferir`, depois do Faça você, em todas as aulas)**: "Olho no engano". O Dedé ou a Debinha cometem o engano típico da aula (o mesmo que o jogo corrige), quem assiste tenta descobrir na pausa, a Helena explica sem julgar e o clipe termina com um convite para pensar na explicação ou conferir a cena. A criança pode responder em silêncio, sem microfone ou ajuda externa. A fala termina no desafio. Mantenha a imagem durante a resposta e deixe a navegação por conta da plataforma.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Crianças**: Dedé e Debinha criança atuam na cena e, em 45 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta com a própria voz, de até dez palavras: o que querem, sentem ou estão fazendo, ou uma opinião que a cena vai conferir, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, a criança reage com pose e expressão (e, no engano, um balão de pensamento com a conta errada).
- **Zappy**: entra só quando a cena precisa dele, em 30 dos 138 clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e com a pergunta que quem assiste faria, o caso de fronteira ou o engano comum que a cena desfaz, sem tirar sarro de ninguém. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida e as linhas do cartão do plano, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “Posso construir junto com vocês, peça por peça?” | apresentar o parceiro |
| `video-1-conferir` | Debinha | “Dezenove é mais que nove, então eu ganhei!” | mostrar o engano |
| `video-2-ideia-1` | Zappy | “E um vídeo com oito mil e cem visualizações tem mais?” | propor a comparação |
| `video-2-conferir` | Dedé | “O meu começa com nove, então eu ganhei!” | mostrar o engano |
| `video-3-conferir` | Debinha | “Uau, onze mil duzentas e catorze figurinhas!” | mostrar o engano |
| `video-4-ideia-1` | Zappy | “Então eu troco uma ficha da casa das dezenas!” | tentar o engano comum |
| `video-4-conferir` | Dedé | “Faltam trezentas e quarenta e cinco páginas!” | mostrar o engano |
| `video-5-conferir` | Dedé | “Oba, dá para pedir sete brotinhos diferentes!” | mostrar o engano |
| `video-6-conferir` | Dedé | “Duzentos mais doze: são duzentas e doze cadeiras!” | mostrar o engano |
| `video-7-ideia-1` | Zappy | “Esses cinco que sobraram, posso comer?” | fazer a pergunta de quem assiste |
| `video-7-conferir` | Debinha | “Vinte saquinhos e resto sete: acabei a conta!” | mostrar o engano |
| `video-8-conferir` | Dedé | “Um e dois, então são só doze caixas!” | mostrar o engano |
| `video-9-conferir` | Debinha | “Tem a mais, então eu somo: cinquenta e cinco conchas!” | mostrar o engano |
| `video-10-ideia` | Zappy | “Eu tiro três bolinhas e pronto, todas da mesma cor!” | dizer o que muita gente pensa |
| `video-10-conferir` | Dedé | “Para garantir, cada balde precisa de cinco bolinhas!” | mostrar o engano |
| `video-11-ideia` | Zappy | “Vou ter que desenhar as dezoito miçangas, uma por uma?” | fazer a pergunta de quem assiste |
| `video-11-conferir` | Debinha | “Deu certinho, então volta para o começo: é vermelho!” | mostrar o engano |
| `video-12-conferir` | Dedé | “São dez saltos: quarenta mais cinco, quarenta e cinco!” | mostrar o engano |
| `video-13-conferir` | Debinha | “Pronto, dois potes pesam dezenove pesinhos!” | mostrar o engano |
| `video-14-ideia-1` | Zappy | “Posso chutar o coração e o sol ao mesmo tempo?” | propor um jeito que não ajuda |
| `video-14-conferir` | Dedé | “Então vieram só dezenove sementes!” | mostrar o engano |
| `video-15-conferir` | Debinha | “Vieram catorze convidados para a minha festa!” | mostrar o engano |
| `video-16-ideia-1` | Zappy | “Ué, metade de quais morangos?” | fazer a pergunta de quem assiste |
| `video-16-conferir` | Dedé | “Um terço de trinta é dez: toma, Debinha!” | mostrar o engano |
| `video-17-ideia-1` | Zappy | “Duas tortas para três? Alguém vai ficar sem!” | dizer a dúvida de quem assiste |
| `video-17-conferir` | Debinha | “Sete é mais que quatro: quero um sétimo!” | mostrar o engano |
| `video-18-conferir` | Dedé | “Mexi igual nos dois: continua a mesma quantidade!” | mostrar o engano |
| `video-19-ideia-1` | Zappy | “Então ele pulou dois metros ou três?” | fazer a pergunta de quem assiste |
| `video-19-conferir` | Dedé | “Doze é mais que três: o meu ganhou!” | mostrar o engano |
| `video-20-ideia-1` | Zappy | “E se uma parte da roda fosse bem maior?” | propor o caso de fronteira |
| `video-20-conferir` | Debinha | “Agora tem que dar coroa!” | mostrar o engano |
| `video-21-ideia-1` | Zappy | “E se a gente for completando até chegar no dez?” | propor um caminho |
| `video-21-conferir` | Dedé | “Deu um vírgula sessenta metros!” | mostrar o engano |
| `video-22-ideia-1` | Zappy | “Quinze é menos que quarenta e dois!” | dizer a dúvida de quem assiste |
| `video-22-conferir` | Dedé | “Pronto! Esse real que sobrou vai para o cofrinho.” | mostrar o engano |
| `video-23-ideia-1` | Zappy | “Subiu e desceu, e não voltou para quinhentas!” | notar o que surpreende |
| `video-23-conferir` | Debinha | “Subiu e desceu igual: voltou para oitenta!” | mostrar o engano |
| `video-24-conferir` | Debinha | “O dobro de quinze é trinta: eu fico com trinta!” | mostrar o engano |
| `video-25-ideia-1` | Zappy | “Não! Todo mundo canta junto, ao mesmo tempo!” | responder com a turma |
| `video-25-conferir` | Dedé | “Então são dois limões a mais: seis!” | mostrar o engano |
| `video-26-ideia` | Zappy | “Então eu chego ao lago com um pulinho só!” | tentar o engano comum |
| `video-26-conferir` | Dedé | “Nossa, são setecentos metros de caminho!” | mostrar o engano |
| `video-27-ideia` | Zappy | “A planilha do computador também tem letras e números!” | lembrar outro lugar que usa a ideia |
| `video-27-conferir` | Dedé | “A sorveteria está à direita, então vire à direita!” | mostrar o engano |
| `video-28-ideia-1` | Zappy | “Agora são cinco para cima, porque o ponto diz cinco?” | tentar o engano comum |
| `video-28-conferir` | Debinha | “O tesouro está bem aqui, pode deixar comigo!” | mostrar o engano |
| `video-29-ideia-1` | Dedé | “Será que eu esqueci algum caminho?” | mostrar o limite da estratégia 1 |
| `video-30-conferir` | Dedé | “Somei dois em cada lado, ficou o dobro!” | mostrar o engano |
| `video-31-ideia-1` | Zappy | “E se ela começar por outro canto, muda?” | propor outro caso |
| `video-31-conferir` | Debinha | “Olha só, agora ele não é mais quadrado!” | mostrar o engano |
| `video-32-ideia-1` | Zappy | “Então espelhar e deslizar são a mesma coisa?” | tentar o engano comum |
| `video-32-conferir` | Dedé | “Copiei e colei: já tenho o par!” | mostrar o engano |
| `video-33-ideia-1` | Zappy | “E o dominó em pé não ocupa menos lugar?” | tentar o engano comum |
| `video-33-conferir` | Debinha | “Oba, dei quinze voltas na chave!” | mostrar o engano |
| `video-34-ideia` | Zappy | “Três! Eu contei todas as que estou vendo.” | tentar o engano comum |
| `video-34-conferir` | Dedé | “Tem seis quadrados, então fecha um cubo!” | mostrar o engano |
| `video-35-ideia-1` | Zappy | “Os cubos escondidos também entram na conta?” | levantar a dúvida |
| `video-35-conferir` | Debinha | “Pronto, contei tudo: são seis caixas de leite!” | mostrar o engano |
| `video-36-ideia` | Zappy | “Quatro mil e duzentos é muito mais que cinco, então passou?” | tentar o engano comum |
| `video-36-conferir` | Debinha | “Pronto: ele pesa cento e cinquenta gramas!” | mostrar o engano |
| `video-37-conferir` | Dedé | “Fácil, vou precisar de onze mudas!” | mostrar o engano |
| `video-38-ideia-1` | Zappy | “A volta é igual, então cabem as mesmas flores?” | tentar o engano comum |
| `video-38-conferir` | Dedé | “Doze quadrados na beirada: doze metros de tela!” | mostrar o engano |
| `video-39-ideia` | Zappy | “Eu ponho todas numa fila comprida e pronto!” | tentar o engano comum |
| `video-39-conferir` | Debinha | “Vinte e seis metros! Esse já é o menor!” | mostrar o engano |
| `video-40-ideia` | Zappy | “E se o Dedé pegar um pacote verde?” | propor o caso de fronteira |
| `video-40-conferir` | Dedé | “Se não são todas, nenhuma está acesa!” | mostrar o engano |
| `video-41-conferir` | Dedé | “São uma hora e setenta minutos de ônibus!” | mostrar o engano |
| `video-42-ideia` | Zappy | “Já sei! Eu conto os dezessete, um por um!” | propor o caminho comprido |
| `video-42-conferir` | Debinha | “Segunda, terça, quarta, quinta, sexta: é na sexta!” | mostrar o engano |
| `video-43-conferir` | Debinha | “Seis bolinhas: o time azul fez seis gols!” | mostrar o engano |
| `video-44-ideia-1` | Zappy | “O dia tem duas temperaturas! Qual eu anoto?” | abrir a pergunta |
| `video-44-conferir` | Dedé | “Sábado foi o mais quente, então mudou mais!” | mostrar o engano |
| `video-45-ideia-1` | Zappy | “Eu faço um gráfico de linha para tudo!” | tentar o engano comum |
| `video-45-conferir` | Debinha | “Descobri: o Brasil inteiro prefere cachorro!” | mostrar o engano |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem Helena, Dedé criança e Debinha criança, de frente, com rig completo. O Construtor usa a mesma versão criança da Faísca e do Explorador, como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md) para 9 e 10 anos; o amadurecimento fica na roupa, na atuação e nas situações (escola, esporte, cozinha, excursão). A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena; o cabelo e os óculos nunca mudam, e o boné e o capacete ficam por cima do cabelo do acervo.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo | todas | existe |
| `debinha-arte` | Debinha | Avental de pintura comprido, manchado de tinta, sobre a camiseta rosa listrada, legging azul-marinho e tênis rosa | 6, 17, 18, 24, 31, 37 | **falta** |
| `debinha-casa` | Debinha | Vestido rosa de gola clara, legging azul-marinho e sapatilha rosa | 1, 2, 3, 5, 7, 10, 11, 12, 14, 15, 16, 20, 22, 23, 28, 29, 30, 31, 32, 33, 35, 36, 42 | existe (figurino padrão) |
| `debinha-ciclista` | Debinha | Capacete rosa, camiseta rosa de manga comprida, bermuda azul-marinho, luvinhas sem dedos e tênis rosa | 18, 22, 27 | **falta** |
| `debinha-coral` | Debinha | Camiseta rosa do coral com notas musicais brancas, saia azul-marinho até o joelho, meia branca e sapatilha rosa | 25, 41 | **falta** |
| `debinha-cozinha` | Debinha | Vestido rosa com avental rosa-claro de bolinhas e o cabelo preso por uma tiara | 13, 16, 17 | **falta** |
| `debinha-danca` | Debinha | Collant rosa com saia de tule curta, legging azul-marinho, sapatilha rosa e uma tiara de estrelinhas | 38 | **falta** |
| `debinha-detetive` | Debinha | Casaquinho rosa-escuro de botões grandes sobre o vestido, lupa na mão | 14 | **falta** (o mesmo do Explorador) |
| `debinha-educacao-fisica` | Debinha | Camiseta branca de educação física da escola com gola rosa e o escudo amarelo, bermuda de lycra azul-marinho, meia branca e tênis rosa | 19, 20, 33, 39, 43 | **falta** |
| `debinha-escola` | Debinha | Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo, saia-calça azul-marinho, meia branca, tênis rosa e mochila rosa | 5, 7, 8, 11, 13, 15, 21, 23, 26, 40, 44, 45 | **falta** |
| `debinha-horta` | Debinha | Chapéu de aba larga sobre o cabelo de sempre, camiseta rosa, avental verde de jardinagem com bolsos, luvas de jardim e galochas amarelas | 6, 24 | **falta** |
| `debinha-jardineira` | Debinha | Jardineira jeans clara sobre camiseta rosa listrada, tênis rosa | 4, 19, 25, 28, 33, 36, 39, 42, 43 | **falta** (a mesma do Explorador) |
| `debinha-junina` | Debinha | Vestido xadrez rosa de festa junina com babado, chapéu de palha sobre o cabelo de sempre | 20 | **falta** (o mesmo do Explorador) |
| `debinha-parque-aquatico` | Debinha | Camiseta de banho rosa de manga comprida, bermuda azul-marinho até o joelho, chinelo rosa e toalha no ombro | 27 | **falta** |
| `debinha-passeio` | Debinha | Camiseta rosa, bermuda jeans, boné rosa, mochila pequena de passeio com garrafinha e tênis rosa | 9, 18, 22, 24, 25, 26, 27, 31, 34, 40, 43 | **falta** |
| `debinha-pijama` | Debinha | Pijama rosa de bolinhas, pantufa rosa | 19, 33, 40 | **falta** (o mesmo do Explorador) |
| `debinha-praia` | Debinha | Vestido leve amarelo de alcinha, chapéu de sol e chinelo | 44 | **falta** |
| `dede-casa` | Dedé | Camiseta azul-marinho com a estrela amarela, bermuda cáqui de bolsos, meia branca e tênis vermelho | 1, 2, 4, 5, 10, 12, 14, 16, 17, 19, 20, 22, 23, 24, 27, 28, 29, 30, 32, 33, 34, 36, 38, 39, 40, 42 | existe a camiseta; **falta** a bermuda (a mesma do Explorador) |
| `dede-casaco` | Dedé | Casaco acolchoado verde, cachecol laranja, calça comprida azul-marinho e botinha | 44 | **falta** |
| `dede-cozinha` | Dedé | Camiseta da estrela com avental azul-marinho de bolso grande, mangas dobradas, calça escura e tênis vermelho | 16, 25 | **falta** |
| `dede-detetive` | Dedé | Camiseta da estrela, capa bege de detetive aberta e lupa na mão | 14 | **falta** (a mesma do Explorador) |
| `dede-educacao-fisica` | Dedé | Camiseta branca de educação física da escola com o escudo amarelo, short azul-marinho, meia branca e tênis vermelho | 8, 17, 19, 35, 43 | **falta** |
| `dede-escola` | Dedé | Uniforme da escola: camiseta polo branca com gola e punhos azul-marinho e o escudo amarelo no peito, bermuda azul-marinho, tênis vermelho e mochila nas costas | 1, 3, 6, 9, 15, 21, 23, 26, 37, 39, 40, 41, 45 | **falta** |
| `dede-feira` | Dedé | Camiseta da estrela, avental verde de feirante de brincadeira e boné azul-marinho | 8, 13, 25 | **falta** (o mesmo do Explorador) |
| `dede-festa` | Dedé | Camisa polo azul-marinho para festa, calça escura e tênis vermelho | 11, 16 | **falta** (a mesma do Explorador) |
| `dede-futebol` | Dedé | Camisa de time azul-marinho com o número 10 amarelo nas costas, calção branco, meião vermelho e chuteira preta | 2, 20, 41 | **falta** |
| `dede-horta` | Dedé | Camiseta da estrela, chapéu de palha de aba larga sobre o cabelo, luvas de jardinagem verdes, bermuda cáqui e galocha vermelha | 14, 24, 37, 38 | **falta** |
| `dede-junino` | Dedé | Camisa xadrez azul de festa junina, lenço vermelho no pescoço, chapéu de palha, calça escura e tênis vermelho | 7, 10 | **falta** (o mesmo do Explorador) |
| `dede-natacao` | Dedé | Roupão azul-marinho com capuz sobre a sunga de listra vermelha, chinelo vermelho e a touca de natação na mão (os óculos de sempre no rosto) | 24, 44 | **falta** |
| `dede-parque-aquatico` | Dedé | Camiseta de banho azul-marinho de manga comprida com a estrela amarela, bermuda de banho vermelha até o joelho, chinelo e toalha no ombro | 27 | **falta** |
| `dede-passeio` | Dedé | Camiseta da estrela, boné azul-marinho, mochila pequena de passeio com garrafinha, bermuda cáqui e tênis vermelho | 9, 18, 21, 22, 26, 29, 31, 34, 36, 43 | **falta** |
| `dede-pintura` | Dedé | Macacão jeans de pintor com respingos de tinta sobre a camiseta da estrela, boné azul-marinho e tênis vermelho | 6, 12, 18 | **falta** |
| `dede-skatista` | Dedé | Camiseta amarela, bermuda azul-marinho até o joelho, tênis de skate, capacete vermelho e joelheiras | 31 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (25), Dedé (177), Debinha (161) | sim | rig atual |
| `apontar-e` | Dedé (1) | sim | rig atual |
| `apontar-d` | Helena (11), Dedé (9), Debinha (10) | sim | rig atual |
| `apresentar` | Helena (267), Dedé (1), Debinha (1) | sim | rig atual |
| `palma` | Helena (1), Dedé (3), Debinha (2) | **falta** | duas mãos se encontrando na frente do peito |
| `maos-ao-alto` | Dedé (1), Debinha (2) | parcial | testar o braço estendido sem fissura no ombro |
| `escuta` | Helena (300) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (83), Debinha (69) | **falta** | mão no queixo, olhar para cima |
| `contar-dedos` | Dedé (5), Debinha (4) | **falta** | 1 a 5 dedos levantados, trocados no número falado |
| `surpresa` | Dedé (43), Debinha (25) | parcial | boca `O`, ombros para cima, sobrancelhas altas |
| `comemorar` | Helena (1), Dedé (41), Debinha (49) | **falta** | braços para cima com punhos fechados |
| `sentado` | Dedé (23), Debinha (21) | **falta** | sentado à mesa, no sofá e no chão de pernas cruzadas |
| `agachado` | Dedé (2), Debinha (2) | **falta** | ajoelhado ou de cócoras diante do objeto |
| `olhos-fechados` | Debinha (1) | **falta** | olhos fechados, cabeça levemente baixa |
| `falando` | Dedé (25), Debinha (20) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (12) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (30) | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que a Faísca e o Explorador pedem: desenhadas uma vez, servem às três faixas. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Construtor pede vista de costas.

## Cenários

Reaproveitar os da Faísca e do Explorador quando já desenhados (`sala-mesa`, `sala-tapete`, `mesa-da-cozinha`, `quarto-do-dede`, `quarto-da-debinha`, `praca`, `feira`). Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `quarto-da-debinha` | 3-conferir, 5-ideia-1, 10-ideia-1, 11-ideia, 19-ideia, 31-conferir, 32-ideia-1, 33-conferir, 35-ideia-1, 42-conferir | Cama, calendário de parede, escrivaninha e estante (o mesmo do Explorador) |
| `sala-de-aula` | 13-ideia, 15-ideia, 26-ideia-1, 37-ideia, 39-ideia, 45-ideia | Sala de aula clara de frente: quadro branco, carteiras duplas, mural de cortiça e janela; a vista de cima de uma carteira |
| `sala-tapete` | 4-ideia, 4-ideia-1, 22-conferir, 29-ideia-1, 34-ideia | O tapete da sala da Faísca e do Explorador, com um relógio de ponteiros na parede |
| `auditorio-da-escola` | 6-conferir, 21-conferir, 25-ideia-1, 41-ideia-1 | Auditório da escola com palco baixo, cortina vermelha, fileiras de cadeiras e um relógio de parede ao lado do palco |
| `mapa-do-bairro` | 27-ideia-1, 27-conferir, 29-ideia, 29-conferir | A rua do bairro de frente, com casas e a padaria; e a vista de cima das ruas em malha de quarteirões quadrados, com a casa do Dedé, a casa da vó e a padaria (a mesma do Explorador) |
| `parque-da-cidade` | 8-conferir, 9-ideia, 18-ideia-1, 26-ideia | Entrada de um parque com árvores, lago e uma placa grande com o mapa das trilhas; a vista de frente do mapa |
| `patio-da-escola` | 8-ideia-1, 23-ideia-1, 37-ideia-1, 45-conferir | Pátio da escola com o portão aberto, um ônibus de excursão estacionado e um relógio de parede grande sobre a porta |
| `quarto-do-dede` | 4-conferir, 14-ideia-1, 30-ideia-1, 36-ideia | Cama, prateleira com caixas de brinquedo e uma escrivaninha pequena (o mesmo do Explorador) |
| `sala-de-materiais` | 7-ideia, 9-ideia-1, 11-conferir, 35-ideia | Sala de materiais da escola: prateleiras com caixas, uma mesa comprida com uma montanha de lápis de cor e pilhas de estojos vazios |
| `salao-de-festa` | 7-conferir, 11-ideia-1, 15-conferir, 16-conferir | Salão de festa de aniversário com mesa de doces, balões vermelhos e amarelos presos nas cadeiras e bandeirinhas |
| `campinho` | 20-conferir, 28-ideia-1, 41-ideia | Campinho de terra batida com uma trave pequena, arquibancada de madeira e um relógio de ponteiros grande no alto do muro |
| `computador-do-dede` | 32-ideia, 32-conferir, 34-conferir | Mesa do quarto do Dedé com um computador aberto num programa de desenho, de frente; a vista da tela inteira, com a malha de casas |
| `horta-da-escola` | 6-ideia, 24-ideia-1, 37-conferir | Horta da escola com canteiros retangulares quadriculados por barbante, mudas de feijão em fila com uma régua de madeira fincada na terra, regador e cerca baixa de madeira; a vista de frente das mudas e a vista de cima de um canteiro em malha |
| `mesa-da-cozinha` | 13-conferir, 16-ideia, 16-ideia-1 | A cozinha da Faísca, com a vista de cima da mesa para barras, frutas e travessas |
| `mesa-de-artes` | 12-conferir, 17-conferir, 24-conferir | Mesa de artes da escola com papéis coloridos, cola e um mosaico de papel começado na parede; a vista de cima da mesa |
| `muro-do-patio` | 6-ideia-1, 18-conferir, 31-ideia-1 | Muro comprido do pátio da escola com um painel retangular demarcado para azulejos, latas de tinta e uma escadinha; a vista de frente do painel quadriculado |
| `quadra-da-escola` | 1-ideia, 33-ideia, 43-conferir | Quadra coberta da escola com o placar eletrônico na parede, a trave e a arquibancada de três degraus |
| `quermesse` | 10-ideia, 20-ideia-1, 33-ideia-2 | Pátio da escola enfeitado de quermesse, com bandeirinhas, barracas de toldo listrado, uma roda de brincadeiras com seta e sino, saco de pano de sorteio, baldes coloridos e bolinhas de pingue-pongue; a vista de frente da roda |
| `sala-mesa` | 1-ideia-1, 12-ideia-1, 23-ideia | Mesa da sala de frente, com a vista de cima da mesa para cartas, papéis e peças (a mesma do Explorador) |
| `biblioteca-da-escola` | 15-ideia-1, 40-ideia-1 | Biblioteca da escola com estantes baixas, livros com etiquetas coloridas na lombada, mesa redonda de leitura e um cartaz de pesquisa em branco na parede |
| `caixa-de-areia` | 19-ideia-1, 28-conferir | Caixa de areia grande da praça, com barbantes esticados que formam uma malha, números na beirada de baixo e na da esquerda e baldinhos em volta; a vista de cima |
| `computador-da-sala` | 30-ideia, 30-conferir | Mesa da sala com um computador aberto num programa de fotos, de frente; a vista da tela inteira, com a malha de quadradinhos atrás das fotos |
| `galpao-da-reciclagem` | 3-ideia, 3-ideia-1 | Pátio coberto da escola com dois tonéis grandes de latinhas, um cartaz de coleta em cima de cada um e um quadro branco ao lado |
| `hortifruti` | 8-ideia, 36-ideia-1 | Hortifrúti do bairro com caixas de frutas, cestas de vime e uma balança digital de bancada de frente, com o visor grande |
| `padaria-do-bairro` | 21-ideia, 21-ideia-1 | Balcão de padaria com vitrine de pães, plaquinhas de preço e uma caixa registradora; a vista de cima do balcão |
| `papelaria` | 14-ideia, 23-conferir | Balcão de papelaria com caixas de lápis de cor na prateleira e uma etiqueta de preço grande pendurada em cada caixa |
| `praia` | 9-conferir, 24-ideia | Praia com areia clara, guarda-sol, baldinhos e o mar ao fundo; a vista de cima da areia |
| `sala-do-videogame` | 1-conferir, 2-conferir | Sofá, televisão com o placar do jogo e tapete; a vista da tela da televisão de frente |
| `varanda-com-vasos` | 14-conferir, 39-ideia-1 | Varanda com chão de cerâmica, uma prateleira larga de madeira, vasinhos de planta iguais e um regador |
| `banca-de-figurinhas` | 40-ideia | Banca de jornal com pacotes de figurinhas azuis e verdes pendurados e uma placa de promoção no alto |
| `banca-de-pasteis` | 25-ideia | Banca de pastéis da feira, com uma bandeja no balcão e uma lousa de preços |
| `banca-de-sucos` | 22-ideia | Banca de sucos na calçada, com jarras coloridas, copos e uma lousa de preços |
| `barraca-da-festa` | 7-ideia-1 | Festa junina no pátio da escola: barraca de doces e barraca de pipoca lado a lado, bandeirinhas, balcão de madeira e, ao fundo, um palquinho; a vista de cima do balcão para bandejas, caixinhas e cestas |
| `canteiro-da-praca` | 38-ideia-1 | Canto de uma praça com terra preparada, mudas de flores em caixinhas e plaquinhas de cerca de um metro empilhadas; a vista de cima do terreno em quadradinhos de um metro |
| `cantina-da-escola` | 5-ideia | Balcão da cantina com o cardápio desenhado na parede (sanduíches e sucos), geladeira de porta de vidro e a vista de cima do balcão |
| `clinica-veterinaria` | 36-conferir | Consultório de veterinário claro, com uma balança de mesa de visor grande, um cartaz de patinhas na parede e uma caixinha de transporte aberta |
| `clube-de-xadrez` | 42-ideia | Sala clara com tabuleiros de xadrez sobre as mesas e um calendário grande de parede |
| `corredor-da-escola` | 45-ideia-1 | Corredor largo da escola com um mural de gráficos, um banco comprido e as portas das salas |
| `corredor-dos-carrinhos` | 19-conferir | Corredor comprido de casa com uma rampa de papelão numa ponta e uma fita métrica colada no chão; a vista de cima do chão |
| `cozinha-com-geladeira` | 20-ideia | Cozinha de frente, com a geladeira aberta em cima e uma caixa de isopor cheia de picolés na bancada |
| `despensa` | 35-conferir | Despensa da cozinha com prateleiras fundas e uma pilha de caixas de leite; a vista de cima da prateleira |
| `duas-cidades` | 44-ideia | Tela dividida ao meio: de um lado, uma rua de serra com neblina; do outro, uma praia com sol; em cada lado, um termômetro grande |
| `entrada-do-zoologico` | 26-conferir | Portão do zoológico com um painel grande do mapa, os desenhos dos recintos e a régua da escala no canto |
| `estacao-do-tempo` | 44-ideia-1 | Cantinho do tempo no pátio da escola, com um termômetro grande na parede, uma biruta e um painel de gráficos |
| `estadio` | 2-ideia | Arquibancada de um estádio de futebol cheia, com o gramado ao fundo e um telão grande no alto |
| `feira` | 13-ideia-1 | Banca de feira com toldo, balança de dois pratos e caixas de fruta (a mesma do Explorador) |
| `festival-de-pipas` | 31-ideia-2 | Gramado do parque com céu azul e muitas pipas grandes, cada uma com uma forma; a vista de frente do céu, com espaço para as pipas ganharem contorno |
| `ginasio` | 39-conferir | Ginásio do clube com espelho na parede e uma pilha de placas de tatame quadradas, de um metro de lado; a vista de cima do chão |
| `janela-a-noite` | 40-conferir | Janela do quarto à noite, com a vista de um prédio de oito janelas do outro lado da rua |
| `jardim-da-casa` | 42-ideia-1 | Jardim pequeno na frente de uma casa, com um portão, uma mala de rodinhas perto dele e um calendário de duas páginas ao lado |
| `loja-de-esportes` | 22-ideia-1 | Loja de esportes com prateleira de patins, capacetes e bolas, e um cartaz de preço grande |
| `loja-de-presentes` | 34-ideia-1 | Loja de presentes com prateleiras de caixas de várias formas, um balcão largo na frente e fitas coloridas penduradas |
| `mercado` | 12-ideia | Corredor de mercado de bairro, de frente, com prateleiras de sucos e um carrinho de compras; a vista de cima do carrinho |
| `mesa-de-piquenique` | 18-ideia | Mesa de piquenique debaixo de uma árvore, com uma tábua comprida de pão; a vista de cima da tábua |
| `mesa-do-computador` | 2-ideia-1 | Escrivaninha com um computador aberto numa página de vídeos de bichos, de frente; a vista da tela inteira |
| `mirante-dos-passaros` | 43-ideia | Mirante de madeira na praça, com árvores em volta, um binóculo no apoio e um painel com uma tabela |
| `onibus-da-excursao` | 41-conferir | Ônibus de excursão visto por dentro, com poltronas azuis em dupla, janelas grandes e a estrada passando lá fora |
| `palco-do-show` | 38-ideia | Pátio da escola à tarde com um palco baixo em forma de L, uma cortina de estrelas ao fundo e um rolo de fita de luzinhas no chão; a vista de cima do palco, com a medida de cada lado |
| `parque-aquatico` | 27-ideia | Entrada de um parque aquático com palmeiras, um tobogã colorido ao fundo e uma placa grande com o mapa dividido em casas; a vista de frente do mapa |
| `piscina-do-clube` | 44-conferir | Beira da piscina coberta do clube, com raias, uma arquibancada baixa e um relógio de ponteiros grande na parede |
| `pista-de-corrida` | 17-ideia | Pista reta de corrida num parque, vista de lado, com a largada à esquerda, a chegada à direita e bandeirinhas fincadas na beira |
| `pista-de-skate` | 31-ideia | Pista de skate da praça vista de lado: o chão liso, uma rampa que sobe para a direita, um poste de luz bem em pé e árvores ao fundo |
| `pizzaria` | 5-conferir | Pizzaria de bairro com mesa de toalha xadrez, cardápio de sabores e bordas e o forno ao fundo |
| `quintal-a-noite` | 28-ideia | Quintal à noite com céu estrelado, uma manta no chão e um tablet aberto num aplicativo de estrelas; a vista da tela inteira |
| `quintal-com-cesta` | 10-conferir | Quintal de piso claro com uma cesta de basquete baixa presa no muro e um quadro de giz para marcar pontos |
| `quintal-com-ladrilhos` | 33-ideia-1 | Quintal cimentado com uma pilha de ladrilhos de seis lados, um banquinho de madeira e um muro baixo; a vista de cima de um ladrilho |
| `quintal-com-limoeiro` | 25-conferir | Quintal com um limoeiro carregado e uma mesa comprida com jarra, copos e limões |
| `quintal-do-cachorro` | 38-conferir | Quintal com o piso de quadrados grandes de um metro, uma casinha de cachorro, um cachorro caramelo e um rolo de tela; a vista de cima do piso |
| `rua-com-mudas` | 43-ideia-1 | Rua do bairro com mudas de árvore plantadas na calçada e um painel grande de gráficos |
| `rua-dos-gatos` | 40-ideia-2 | Rua calma de casas baixas com muros e janelas, onde sete gatos tomam sol |
| `varanda-da-avo` | 17-ideia-1 | Varanda com mesa de madeira comprida, toalha florida e plantas penduradas; a vista de cima da mesa |

### O palco do jogo em cada aula

O fim do clipe que vem antes do jogo mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/`. Nunca mostrar botões, teclado, registro preenchido, dicas ou o resultado.

| Aula | Componente | Plano (cartão) | O caso parado na tela |
| --- | --- | --- | --- |
| 1 | `k1-casas.tsx` | Maior na centena · Depois a dezena · Ler o número | três casas vazias e os cartões 3, 0 e 4 fora delas, com o cartão do plano ao lado: a pergunta fica com quem assiste |
| 2 | `con-numeros.tsx · QuadroCasas` | Pôr nas casas · Separar os milhares | seis casas vazias do jogo, com o ponto dos milhares, e o número escrito em palavras ao lado: a pergunta fica com quem assiste |
| 3 | `con-numeros.tsx · QuadroFichas` | Pensar antes · Trocar dez por uma · Escrever a soma | as quatro casas do jogo com as fichas de 1.980 e de 3.450 juntas e nenhuma troca feita, com o cartão do plano ao lado |
| 4 | `k4-trocas.tsx` | Trocar quando falta · Tirar por ordem · Conferir somando | o quadro de ordens do jogo com 4.006 em fichas e a conta 4.006 menos 1.756 sem resultado, com o cartão do plano ao lado |
| 5 | `k2-tabela.tsx` | Todos os pares · Tirar o proibido · Contar | a tabela vazia do jogo, com a estrela e a lua nas linhas, as cinco molduras nas colunas e o cadeado numa casa, e o cartão do plano ao lado |
| 6 | `k4-produtos.tsx` | Cortar os lados · Quatro áreas · Somar | o retângulo do jogo, com 26 num lado e 15 no outro, sem nenhum corte, e o cartão do plano ao lado |
| 7 | `k5-divisao.tsx` | Grupos grandes · Grupos menores · O que sobra | o estoque do jogo com 1.125 e nenhum grupo tirado, e o cartão do plano ao lado |
| 8 | `k5-divisao.tsx` | Grupos de dez · Grupos de um · O que sobra | o estoque do jogo com 480 e nenhum pacote pronto, e o cartão do plano ao lado |
| 9 | `con-numeros.tsx · QuadroLigar` | Ligar à conta · Calcular | as histórias do jogo e as contas soltas, nenhuma ligada, e o cartão do plano ao lado |
| 10 | `k3-caixas.tsx` | Pior caso: 3 em cada · Mais uma · Contar | as duas caixas do jogo vazias e as peças fora delas, com o cartão do plano ao lado |
| 11 | `k1-ciclo.tsx` | Achar o bloco · Pular blocos · Ver a sobra | a fila de estrela, círculo e quadrado do jogo, com a posição 23 vazia e o cartão do plano ao lado |
| 12 | `con-numeros.tsx · QuadroMarcar` | Marcar a fila · Conferir o 96 | os números do jogo soltos, nenhum marcado, e o cartão do plano ao lado |
| 13 | `k1-balanca.tsx` | Tirar dos dois lados · Repartir · Conferir | a balança do jogo reta, com duas caixas e duas peças contra doze, e o cartão do plano ao lado |
| 14 | `con-numeros.tsx · QuadroMaquina` | Desfazer os passos · Achar o número | a história do jogo com o número escondido no começo e o caminho de volta vazio, e o cartão do plano ao lado |
| 15 | `k4-aros.tsx` | Os dois juntos · Só skate e só patins · Todos | os dois aros vazios do jogo, skate e patins, com 13, 11 e 3 ao lado e o cartão do plano |
| 16 | `k1-fracoes.tsx` | Usar a metade · Terço do resto · Contar o que sobra | a barra de 12 peças do jogo inteira, sem nenhum corte, e o cartão do plano ao lado |
| 17 | `con-partes.tsx · QuadroPosicoes` | Pôr as bandeiras · Comparar pedaços | as três retas do jogo sem corte, com as bandeiras no zero e as frações ao lado, e o cartão do plano |
| 18 | `con-partes.tsx · QuadroCortar` | Cortar igual · Contar os pintados · Comparar | as duas barras do jogo, uma com um meio e outra com dois terços, sem nenhum corte novo, e o cartão do plano ao lado |
| 19 | `con-partes.tsx · QuadroDinheiro` | Juntar as moedas · Ler casa por casa | a mesa vazia do jogo, com as moedas embaixo e R$ 0,00, e o cartão do plano ao lado |
| 20 | `ano-quadros.tsx · QuadroSaco` | Encher o saco · Pensar na chance | o saco vazio do jogo, com as três cores e os botões, e o cartão do plano ao lado |
| 21 | `con-numeros.tsx · QuadroFichas` | Juntar e trocar · Escrever a soma | as casas do jogo com os dois preços e o resultado vazio, e o cartão do plano ao lado |
| 22 | `con-partes.tsx · QuadroDinheiro` | Repartir tudo · Escrever o valor | os quatro quadros do jogo vazios, com o dinheiro ainda na mesa, e o cartão do plano ao lado |
| 23 | `con-partes.tsx · QuadroPosicoes` | Pintar as barras · Calcular as partes | as duas barras do jogo vazias, sem nenhum corte, e o cartão do plano ao lado |
| 24 | `con-partes.tsx · QuadroRazao` | Pôr as barras · Contar as figurinhas | as três linhas do jogo, com os nomes e sem nenhuma barra, e o cartão do plano ao lado |
| 25 | `con-partes.tsx · QuadroProporcao` | Completar a tabela · Ir além da tabela | a tabela da receita do jogo, com a primeira coluna pronta e as outras em zero, e o cartão do plano ao lado |
| 26 | `k3-escala.tsx` | Medir no mapa · Cada cm vale 2.000 · Passar a metros | o mapa do jogo com o segmento e a régua fora dele, a escala 1 : 2.000 no canto e o cartão do plano ao lado |
| 27 | `con-mapa.tsx · QuadroMapa` | Achar os lugares · Dizer o lugar | o mapa do jogo em casas, com letras em cima e números do lado, os lugares desenhados e nenhuma marca, e o cartão do plano ao lado |
| 28 | `con-mapa.tsx · QuadroMapa` | Achar os pontos · Comparar os pontos | a malha de pontos do jogo, com os números embaixo e do lado e nenhum ponto marcado, e o cartão do plano ao lado |
| 29 | `k2-caminhos.tsx` | Um caminho · Somar as entradas · Chegar à estrela | a malha do jogo com o lápis no canto e a estrela três para a direita e dois para cima, sem nenhum número, e o cartão do plano ao lado |
| 30 | `con-malha.tsx · QuadroDesenhar` | Desenhar o dobro · Conferir a medida · Olhar os cantos | a casinha azul do jogo na malha de pontos, com o espaço ao lado vazio, e o cartão do plano |
| 31 | `con-malha.tsx · QuadroEsquadro` | Medir os cantos · Contar os retos · Dar o nome | a figura de quatro lados do jogo com o esquadro no primeiro canto e nenhum canto medido, e o cartão do plano ao lado |
| 32 | `ano-quadros.tsx · QuadroMalha` | Completar o desenho · Dizer a regra | a metade da borboleta do jogo à esquerda da linha do espelho, com o outro lado vazio, e o cartão do plano ao lado |
| 33 | `k2-giros.tsx` | Uma volta tem 4 · Tirar voltas · O que sobra | a roda do jogo com a seta para cima e o cartão do plano ao lado, sem nenhum passo dado |
| 34 | `con-solidos.tsx · QuadroSolido` | Marcar as faces · Contar o resto · Dar o nome | o sólido do jogo parado, com as setas de girar embaixo e nenhuma face marcada, e o cartão do plano ao lado |
| 35 | `k2-montar.tsx` | Uma camada · Quantas camadas · O bloco todo | o bloco de cubos do jogo, visto de frente e sem nenhum número, com o cartão do plano ao lado |
| 36 | `k5-unidade.tsx` | Tudo em gramas · Completar até o limite · Quanto falta | a caixa do jogo na balança, com o ponteiro em 5.650 g, a etiqueta “aguenta 6 kg” e o cartão do plano ao lado |
| 37 | `k2-area.tsx` | Área toda · Tirar o pedaço · O que sobra | o retângulo de cinco linhas de sete do jogo, com o pedaço de três por dois marcado no canto e o cartão do plano ao lado, sem nenhum número |
| 38 | `con-malha.tsx · QuadroVolta` | Dar a volta · Somar os lados | o jardim em L do jogo, com nenhum lado aceso, e o cartão do plano ao lado: a pergunta fica com quem assiste |
| 39 | `k5-retangulos.tsx` | Listar todos · Medir o perímetro · Escolher o menor | os doze quadradinhos do jogo soltos e a tabela só com a linha de uma linha de doze, com o cartão do plano ao lado |
| 40 | `k3-pistas.tsx` | Ler a regra · Olhar o cartão · Concluir | a placa “todo triângulo é listrado” e o cartão triangular do jogo, sem nada desenhado por dentro, com o cartão do plano ao lado |
| 41 | `ano-quadros.tsx · QuadroRelogio` | Acertar o relógio · Contar o tempo | o relógio do jogo marcando sete horas em ponto, com o cartão do plano ao lado e os espaços vazios |
| 42 | `con-dados.tsx · QuadroCalendario` | Andar 23 dias · Contar as semanas · Dizer o dia | o calendário de maio do jogo com o dia 4 marcado, nenhum salto dado, e o cartão do plano ao lado |
| 43 | `ano-quadros.tsx · QuadroTabela` | Achar o número · Comparar os meses | a tabela de livros lidos do jogo, com nenhum número marcado, e o cartão do plano ao lado |
| 44 | `ano-quadros.tsx · QuadroReta` | Marcar a tarde · Achar a diferença | o termômetro do jogo em 17 °C, com a marca “de manhã”, e o cartão do plano ao lado |
| 45 | `ano-quadros.tsx · QuadroPesquisa` | Contar as respostas · Achar o total | a primeira resposta no alto do Laboratório e as quatro colunas vazias, sem destacar a escolha |

## Objetos e diagramas

Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, o trecho aceso também ganha o número, o proibido também tem o cadeado).

- **Aula 1**: `abertura-do-curso`, `ficha-azul`, `ficha-verde`, `ficha-amarela`, `placar-de-tres-casas`, `numeral-grande`, `carta-de-numero`, `folha-de-lista`, `casa-tracejada`, `placa`, `barra`, `cubinho`, `cartao-do-plano`, `cartao-do-jogo`, `televisao`, `placar-do-videogame`, `controle-de-videogame`, `balao-de-pensamento`.
- **Aula 2**: `telao`, `casas-com-nome`, `ponto-dos-milhares`, `numeral-grande`, `pagina-de-videos`, `pedaco-de-numero`, `cartao-do-plano`, `casas-do-jogo`, `televisao`, `placar-do-videogame`.
- **Aula 3**: `tonel-de-latinhas`, `cartaz-de-coleta`, `reta-numerica`, `quadro-branco`, `numeral-grande`, `ficha-roxa`, `ficha-azul`, `ficha-verde`, `ficha-amarela`, `casas-com-nome`, `conta-armada`, `cartao-do-plano`, `fichas-do-jogo`, `album-de-figurinhas`.
- **Aula 4**: `tabuleiro`, `ficha-azul`, `ficha-verde`, `ficha-amarela`, `quadro-de-ordens`, `numeral-grande`, `conta-armada`, `cartao-do-plano`, `quadro-do-jogo`, `livro-grosso`.
- **Aula 5**: `cardapio`, `sanduiche`, `suco`, `tabela-de-pares`, `numeral-grande`, `cartao-de-bichinho`, `sapo`, `gato`, `peixe`, `fundo-colorido`, `cadeado`, `folha-de-lista`, `cartao-do-plano`, `tabela-do-jogo`, `cardapio-da-pizzaria`, `pizza-brotinho`, `borda`, `balao-de-pensamento`.
- **Aula 6**: `canteiro-em-malha`, `alface`, `barbante`, `numeral-grande`, `painel-de-azulejos`, `azulejo`, `linha-de-corte`, `cartao-do-plano`, `retangulo-do-jogo`, `fileiras-de-cadeiras`, `retangulo-em-pedacos`, `balao-de-pensamento`.
- **Aula 7**: `lapis-de-cor`, `estojo`, `pilha-de-estojos`, `quadro-do-que-sobra`, `numeral-grande`, `saquinho-de-pipoca`, `cesta`, `cartao-de-pergunta`, `cartao-do-plano`, `estoque-do-jogo`, `bala`, `saquinho-de-lembranca`.
- **Aula 8**: `ovo`, `caixa-de-duzia`, `pilha-de-dez-caixas`, `quadro-do-que-sobra`, `reta-numerada`, `bandeirinha`, `cordao-de-bandeirinhas`, `cartao-do-plano`, `estoque-do-jogo`, `garrafinha`, `caixa-de-garrafinhas`, `numeral-grande`, `casas-com-nome`, `balao-de-pensamento`.
- **Aula 9**: `morango`, `potinho`, `desenho-da-historia`, `cartao-de-conta`, `caixa-de-doacao`, `par-de-meias`, `cartao-de-numero`, `cartao-do-plano`, `cartoes-do-jogo`, `concha`, `baldinho`, `barra-de-comparar`, `balao-de-pensamento`.
- **Aula 10**: `saco-de-sorteio`, `bolinha-azul`, `bolinha-vermelha`, `placa-da-brincadeira`, `peca-de-montar`, `saco-de-pecas`, `caixa-de-cor`, `cartao-do-plano`, `caixas-do-jogo`, `balde`, `bolinha-de-pingue-pongue`, `quadro-de-giz`, `balao-de-pensamento`.
- **Aula 11**: `micanga`, `fio-da-pulseira`, `arco-de-grupo`, `reta-numerada`, `numeral-grande`, `cordao-de-luzes`, `lampada-colorida`, `cortina`, `cartao-do-plano`, `fila-do-jogo`, `pote-de-tinta`, `prateleira`, `balao-de-pensamento`.
- **Aula 12**: `pacote-de-sucos`, `caixinha-de-suco`, `fila-de-numeros`, `numeral-grande`, `palito`, `triangulo-de-palitos`, `arco-de-salto`, `cartao-do-plano`, `numeros-do-jogo`, `quadradinho-de-papel`, `cruz-de-quadradinhos`, `balao-de-pensamento`.
- **Aula 13**: `balanca-de-pratos`, `lata`, `pesinho`, `ponteiro-da-balanca`, `sinal-de-igual`, `melao`, `laranja`, `cartao-do-plano`, `balanca-do-jogo`, `pote-de-mel`, `balao-de-pensamento`.
- **Aula 14**: `carteira`, `cartao-da-conta`, `quadradinho-vazio`, `caminho-de-ida`, `caminho-de-volta`, `bilhete-secreto`, `simbolo-coracao`, `simbolo-sol`, `lupa`, `cartao-do-plano`, `historia-do-jogo`, `pacote-de-sementes`, `semente`, `vasinho`, `balao-de-pensamento`.
- **Aula 15**: `quadro-branco`, `aro-azul`, `aro-laranja`, `bolinha-de-pessoa`, `touca-de-natacao`, `faixa-de-judo`, `cartaz-de-pesquisa`, `mascara-de-teatro`, `peca-de-xadrez`, `cartao-do-plano`, `aros-do-jogo`, `bolo`, `brigadeiro`, `balao-de-pensamento`.
- **Aula 16**: `barra-de-chocolate`, `linha-de-corte`, `fracao-escrita`, `numeral-grande`, `morango`, `travessa`, `forma-de-bolo`, `liquidificador`, `barra-de-quadradinhos`, `cartao-do-plano`, `barra-do-jogo`, `balao-de-festa`, `cordao`, `balao-de-pensamento`.
- **Aula 17**: `pista-reta`, `bandeirinha`, `reta-numerica`, `fracao-escrita`, `torta-de-maca`, `prato`, `cartao-do-plano`, `reta-do-jogo`, `fita-de-cetim`, `linha-de-corte`.
- **Aula 18**: `pao-comprido`, `barra-de-fracao`, `linha-de-corte`, `fracao-escrita`, `garrafinha`, `cartao-do-plano`, `barras-do-jogo`, `painel-do-muro`, `pincel`, `linha-do-meio`.
- **Aula 19**: `cofrinho`, `moeda`, `ficha-amarela`, `ficha-rosa`, `ficha-laranja`, `casas-com-nome`, `numeral-grande`, `fita-metrica`, `reta-numerica`, `bandeirinha`, `cartao-do-plano`, `moedas-do-jogo`, `carrinho`, `rampa`.
- **Aula 20**: `dado`, `folha-de-lista`, `picole-de-uva`, `picole-de-limao`, `caixa-de-isopor`, `roda-de-brincadeiras`, `estrela`, `seta-da-roda`, `fracao-escrita`, `cartao-do-plano`, `saco-do-jogo`, `moeda-de-cara-e-coroa`.
- **Aula 21**: `pao-de-queijo`, `suco`, `plaquinha-de-preco`, `ficha-amarela`, `ficha-rosa`, `ficha-laranja`, `casas-com-nome`, `conta-armada`, `nota-de-dez`, `moeda`, `nota-de-dois`, `reta-de-valores`, `cartao-do-plano`, `fichas-do-jogo`, `fita-de-enfeite`, `numeral-grande`.
- **Aula 22**: `copo-de-suco`, `moeda`, `nota-de-dois`, `conta-em-partes`, `numeral-grande`, `capacete`, `cartaz-de-preco`, `barra-de-preco`, `barra-de-parcelas`, `cartao-do-plano`, `dinheiro-do-jogo`, `cofrinho`.
- **Aula 23**: `quebra-cabeca`, `barra-de-porcentagem`, `fracao-escrita`, `numeral-grande`, `tampinha`, `pote-transparente`, `cartao-do-plano`, `barras-do-jogo`, `caixa-de-lapis-de-cor`, `etiqueta-de-preco`.
- **Aula 24**: `concha`, `baldinho`, `barra-de-valor`, `numeral-grande`, `muda-de-planta`, `canteiro`, `conta-em-partes`, `cartao-do-plano`, `barras-do-jogo`, `conta-de-pulseira`, `potinho`.
- **Aula 25**: `pastel`, `bandeja`, `tabela-de-valores`, `numeral-grande`, `coral`, `relogio`, `partitura`, `garrafinha`, `cartao-do-plano`, `tabela-do-jogo`, `limao`, `copo-de-limonada`, `jarra`.
- **Aula 26**: `mapa-das-trilhas`, `regua-de-escola`, `trecho-da-trilha`, `numeral-grande`, `planta-da-escola`, `quadro-branco`, `fita-de-um-metro`, `cartao-do-plano`, `mapa-do-jogo`, `segmento-do-jogo`, `mapa-do-zoologico`, `balao-de-pensamento`, `campo-de-futebol-desenhado`.
- **Aula 27**: `mapa-em-casas`, `toboga`, `lanchonete`, `planilha`, `numeral-grande`, `mapa-de-ruas`, `bicicleta`, `seta-de-quem-anda`, `esquadro`, `cartao-do-plano`, `mapa-em-casas-do-jogo`, `telefone`, `sorveteria`.
- **Aula 28**: `tablet-das-estrelas`, `malha-de-pontos`, `estrela`, `numeral-grande`, `drone-de-brinquedo`, `controle-do-drone`, `cartao-do-plano`, `malha-do-jogo`, `malha-de-barbante`, `pazinha`, `bau-de-brinquedo`.
- **Aula 29**: `quarteirao`, `esquina`, `casa-do-dede`, `caminho-colorido`, `seta-de-entrada`, `numeral-grande`, `tabuleiro-quadriculado`, `peao`, `castelo-de-brinquedo`, `cartao-do-plano`, `malha-do-jogo`, `lapis`, `estrela-do-jogo`, `padaria`, `balao-de-pensamento`.
- **Aula 30**: `foto-do-cachorro`, `malha-de-quadradinhos`, `numeral-grande`, `canto-marcado`, `foguete-de-pecas`, `foto-do-foguete`, `chaveiro`, `cartao-do-plano`, `malha-do-jogo`, `foto-do-skate`.
- **Aula 31**: `esquadro`, `rampa`, `poste`, `arco-de-canto`, `escudo-do-time`, `linha-de-canto-a-canto`, `canto-marcado`, `numeral-grande`, `pipa-quadrada`, `pipa-retangular`, `pipa-losango`, `pipa-paralelogramo`, `pipa-trapezio`, `pipa-hexagono`, `cartao-do-plano`, `figura-do-jogo`, `quadro-na-parede`, `prego`, `fita-de-medir`.
- **Aula 32**: `robozinho-de-quadradinhos`, `linha-do-espelho`, `malha-de-casas`, `numeral-grande`, `tablet-do-quarto`, `cama-vista-de-cima`, `peixe-de-adesivo`, `cartao-do-plano`, `borboleta-do-jogo`, `tenis-visto-de-cima`.
- **Aula 33**: `seta-no-chao`, `placar`, `trave`, `arquibancada`, `porta`, `marca-de-quarto`, `domino-gigante`, `tabuleiro-no-chao`, `numeral-grande`, `roda-de-brincadeiras`, `seta-da-roda`, `sino`, `cartao-do-plano`, `roda-do-jogo`, `caixinha-de-musica`, `chave-de-corda`, `balao-de-pensamento`.
- **Aula 34**: `dado-gigante`, `numeral-grande`, `caixa-piramide`, `molde-da-piramide`, `caixa-prisma`, `lata`, `chapeu-de-festa`, `molde-do-cubo`, `cartao-do-plano`, `solido-do-jogo`, `molde-em-fila`, `molde-em-cruz`, `cubo-aberto`.
- **Aula 35**: `cubo-de-espuma`, `bloco-de-cubos`, `vista-de-frente`, `vista-de-cima`, `numeral-grande`, `cubo-de-madeira`, `pilha-com-degraus`, `bicho-de-pelucia`, `cartao-do-plano`, `bloco-do-jogo`, `caixa-de-leite`, `pilha-de-caixas`, `balao-de-pensamento`.
- **Aula 36**: `mochila`, `etiqueta-de-limite`, `balanca-digital`, `pacote-de-um-quilo`, `pacotinho-de-cem-gramas`, `cartaz-de-unidades`, `garrafa-de-um-litro`, `regua`, `cesta-de-vime`, `fruta`, `conta-armada`, `barra-em-escala`, `cartao-do-plano`, `caixa-do-jogo`, `regua-da-balanca`, `gatinho`, `ficha-do-gatinho`, `maca`, `casas-com-nome`, `numeral-grande`.
- **Aula 37**: `mural`, `quadradinho-colorido`, `metade-de-quadradinho`, `numeral-grande`, `muro-quadriculado`, `janela`, `lata-de-tinta`, `cartao-do-plano`, `retangulo-do-jogo`, `pedaco-do-jogo`, `canteiro-quadriculado`, `muda`, `balao-de-pensamento`.
- **Aula 38**: `palco-em-l`, `fita-de-luzinhas`, `medida-do-lado`, `numeral-grande`, `plaquinha-de-cerca`, `muda-de-flor`, `canteiro-quadriculado`, `cartao-do-plano`, `jardim-do-jogo`, `cachorro-caramelo`, `casinha-de-cachorro`, `rolo-de-tela`, `piso-quadriculado`.
- **Aula 39**: `foto-quadrada`, `mural-de-cortica`, `rolo-de-fita`, `tabela-de-escolhas`, `vasinho`, `prateleira`, `regador`, `cartao-do-plano`, `quadradinho-do-jogo`, `placa-de-tatame`, `numeral-grande`.
- **Aula 40**: `pacote-azul`, `pacote-verde`, `figurinha-brilhante`, `placa-da-regra`, `livro-de-dinossauro`, `livro-de-planetas`, `etiqueta-verde`, `gato-preto`, `gato-malhado`, `placa-da-frase`, `cartao-do-plano`, `cartao-do-jogo`, `predio-de-oito-janelas`, `janela-acesa`, `janela-apagada`.
- **Aula 41**: `relogio-de-ponteiros`, `linha-do-tempo`, `trecho-da-linha`, `bola`, `numeral-grande`, `cronometro`, `bandeirinha-do-horario`, `chave-de-total`, `cartao-do-plano`, `relogio-do-jogo`, `janela-do-onibus`, `conta-de-horas`, `barra-de-minutos`.
- **Aula 42**: `calendario-de-parede`, `tabuleiro-de-xadrez`, `marcador-do-dia`, `mala-de-rodinhas`, `calendario-de-duas-paginas`, `cartao-do-plano`, `calendario-do-jogo`, `faixa-da-semana`, `balao-de-festa`.
- **Aula 43**: `binoculo`, `passaro`, `tabela-de-dupla-entrada`, `numeral-grande`, `muda-de-arvore`, `grafico-de-figuras`, `legenda`, `grafico-de-colunas`, `cartao-do-plano`, `tabela-do-jogo`, `planilha`, `bolinha`.
- **Aula 44**: `termometro`, `marca-de-dez`, `seta-de-diferenca`, `grafico-de-duas-colunas`, `cartao-do-plano`, `termometro-do-jogo`, `painel-do-tempo`.
- **Aula 45**: `tablet`, `tabela-de-respostas`, `tracinho`, `icone-de-transporte`, `numeral-grande`, `grafico-de-colunas`, `grafico-de-linha`, `girassol`, `cartaz-da-conclusao`, `cartao-do-plano`, `respostas-do-jogo`, `mapa-do-brasil`, `medalha-do-caminho`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 1 | Uma fila de três poltronas de cinema com um balde de pipoca nas duas das pontas e a do meio vazia; a vazia some e a da direita escorrega para o lado | “O zero é como uma poltrona vazia na fila do cinema: ninguém está sentado nela, mas, se você tirar a poltrona, quem estava depois dela muda de lugar.” |
| 5 | Um tabuleiro de batalha naval com letras nas linhas, números nas colunas e um navio numa casa | “É como a batalha naval: cada casa do tabuleiro é o encontro de uma linha com uma coluna.” |
| 6 | Um caminhãozinho leva uma pilha de caixas até uma casa, volta e leva a segunda pilha; na casa, as duas pilhas ficam juntas | “É como fazer uma mudança em duas viagens: as caixas são as mesmas, só que cada viagem fica mais leve.” |
| 7 | Uma mala aberta recebe dois casacos dobrados e, depois, meias enroladas nos espaços que sobraram | “É como arrumar a mala: primeiro entram os casacos, e as meias vão por último, nos cantinhos.” |
| 11 | Sete quadrinhos de calendário em fila, o sétimo acende; o oitavo aparece na linha de baixo | “É como a semana: ela termina no sétimo dia, e o oitavo dia já é o começo da outra.” |
| 15 | Duas ruas que se cruzam vistas de cima, com a placa de cada rua; o quadradinho da esquina acende | “O meio é como a esquina de duas ruas: ela fica nas duas ao mesmo tempo, mas é um lugar só.” |
| 16 | Um copo grande e um copinho de café, os dois pela metade, lado a lado | “É como a água no copo: metade de um copo grande é muito mais água do que metade de um copinho de café.” |
| 26 | Um carrinho de brinquedo na palma da mão ao lado de um carro de verdade, com a etiqueta 1 : 40 na caixinha | “É como um carrinho em miniatura: cada centímetro dele vale muitos centímetros do carro de verdade.” |
| 28 | Uma pessoa pequena anda por um corredor no térreo, entra no elevador, e ele sobe | “É como visitar alguém num prédio: primeiro você anda pelo corredor até o elevador, e só depois sobe.” |
| 29 | Dois riachos se encontram e formam um rio mais largo | “É como um rio que recebe dois riachos: a água que segue é a dos dois juntos.” |
| 31 | Um computador portátil visto de lado; a tampa abre um pouco, para em pé e depois deita para trás | “É como a tampa do computador: quase fechada, agudo; bem em pé, reto; bem aberta, obtuso.” |
| 32 | Um rosto sorridente com uma linha em pé no nariz e duas setas iguais até os olhos | “É como um rosto: um olho de cada lado do nariz, os dois com a mesma distância.” |
| 33 | Um relógio redondo; o ponteiro grande sai do doze, passa pelo três, pelo seis e pelo nove e volta ao doze | “É como o ponteiro grande do relógio: ele sai do alto, passa pelos quatro quartos e chega ao alto de novo.” |
| 34 | Uma barraca; o pano acende, depois as varetas e depois as pontas onde elas se juntam | “É como uma barraca de acampar: o pano faz as faces, as varetas são as arestas, e elas se juntam nos vértices.” |
| 35 | Um prédio de quatro andares com três janelas em cada; um andar acende e depois os outros, um por um | “É como um prédio: você conta os apartamentos de um andar e depois quantos andares iguais ele tem.” |
| 37 | Uma caixa de ovos de três fileiras de cinco; uma fileira acende e depois as outras | “É como uma caixa de ovos: você conta uma fileira e vê quantas fileiras ela tem.” |
| 38 | Um quadro com um barquinho; a moldura acende em toda a volta, e o desenho de dentro fica apagado | “É como a moldura de um quadro: ela passa pela beirada, e não pelo meio do desenho.” |
| 39 | A planta de uma casa com quatro cômodos; cada cômodo ganha um visto, um de cada vez | “É como procurar uma chave perdida: você só diz que ela não está em casa depois de olhar em todos os cômodos.” |
| 40 | Uma pilha de camisetas do uniforme, todas com o escudo; uma sai da pilha e o escudo dela acende | “É como o uniforme: se toda camiseta dele tem o escudo, qualquer uma que você pegar vai ter o escudo.” |
| 42 | Uma roda-gigante de sete cadeiras coloridas dá uma volta; a cadeira vermelha volta ao lugar de embarque | “É como uma roda-gigante de sete cadeiras: a cada volta inteira, a mesma cadeira passa lá embaixo.” |
| 42 | Uma amarelinha no chão; um tênis sai de uma casa e pula para a próxima, onde aparece o 1 | “É como na amarelinha: a casa onde você está não conta, e o pulo um leva à casa seguinte.” |
| 43 | Um cinema visto de cima; a fileira C acende, o lugar 5 acende, e a poltrona do encontro brilha | “É como achar a poltrona no cinema: a letra diz a fileira, e o número diz o lugar.” |
| 44 | Uma régua deitada gira, fica em pé e vira um termômetro | “O termômetro é como uma régua em pé: quanto mais alto o vermelho, mais quente está.” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala: as duas estratégias, os dois números), `barra` (escala fixa), `trajeto` (trechos da linha do tempo, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens e comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam (os mesmos da Faísca e do Explorador).
2. Os cenários mais usados (`quarto-da-debinha`, `sala-de-aula`, `sala-tapete`, `quarto-do-dede`: 25 dos 138 clipes), o `palco-do-jogo` com os 45 casos e o cartão do plano (um componente só, com três linhas).
3. Os figurinos de escola (`dede-escola`, `debinha-escola`) e os de casa; depois os de cena.
4. Uma aula piloto inteira: a 16 (frações), com a cozinha e objetos simples, para testar a voz, as pausas de 3 s, o cartão do plano, o vídeo depois do Faça você, a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 44.
