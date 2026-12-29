# Matemática do Explorador em flat 2D: o acervo da produção

Curso **Detetives dos números e das formas** (Explorador, 7 e 8 anos): 32 aulas, 79 clipes, cerca de 76 minutos de vídeo (4.570 s estimados pela fala, com as 162 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). A [revisão de produção](REVISAO-DE-PRODUCAO.md) acompanha os testes e as entregas.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-32.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 79 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e as falas do Zappy, do Dedé e da Debinha em `../vozes/` a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, Rever do jogo, vocabulário, aposentadorias, as pausas (`pausas_no_video.py`) e as vozes (`vozes_no_video.py`, com `zappy_no_video.py`) |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`explorador_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/explorador_video/__init__.py) (`m1.py` aulas 1 a 4, `m2.py` 5 a 8, `m3.py` 9 a 12, `m4.py` 13 a 18, `m5.py` 19 a 25, `m6.py` 26 a 32). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a do Dedé ou da Debinha, cada uma com a própria voz; a âncora é a frase inteira. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/explorador_video/mN.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa explorador
python docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa explorador --check
```

O `--faixa explorador` regera só o Explorador (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-explorador.ts`, atualiza a linha do Explorador no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md` (`--so-faisca` continua valendo para a Faísca). Se a frase mudada é citada no Rever do jogo (`packages/core/src/activity-games/explorador/x1-aulas.ts` a `x5-aulas.ts`), o `conferir.py` acusa: troque o Rever lá e rode o `--faixa explorador` de novo.

## Como cada clipe funciona

- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a criança vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam (“Primeiro a gente assiste, e depois é você quem brinca.”) e pergunta “Vamos começar?”; a abertura sai e a história das figurinhas começa.
- **Clipe 1 (`video-N-ideia`)**: uma situação do dia a dia com o Dedé ou a Debinha (figurinhas, festa junina, sorveteria, feira, cofrinho, quintal), a pergunta, a pausa, a resposta mostrada naquela situação, a ideia numa frase e, na maioria, uma analogia desenhada de 2 a 3 s. Termina num pedido de gesto (mostrar nos dedos, passar o dedo no ar, fazer a balança com os braços). É a ideia do momento 1 do Faça você, num caso diferente do dele e com números pequenos.
- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 13, `video-N-aplicar` nas 14 a 32)**: a ideia do momento 2, noutra situação; abre lembrando o clipe 1 em uma frase e, no fim, mostra o caso do momento 1, no visual do jogo, parado na pergunta. O vídeo nunca mostra a resposta do Faça você.
- **Clipe 3 (`video-N-conferir`, aulas 1 a 13, depois do Faça você)**: "Olho no engano". O Dedé ou a Debinha cometem o engano comum da aula, quem assiste tenta descobrir na pausa, a Helena explica com carinho e o clipe termina num pedido para explicar, mostrar ou medir. Fecha a aula com "Quando terminar, clique em Concluir aula.".
- **Aulas 19 a 32**: duas ideias em dois clipes e depois o Faça você, como nas aulas 14 a 18. A aula 32 tem três clipes (pista, par e ímpar, verdade).
- **Terceiro momento do Faça você** (“Agora crie o seu”, aulas 6, 9, 10, 21, 22 e 23): montar a planta de um quarto, montar contas que dão 12, traçar um caminho na planta e inventar um problema para a conta. O vídeo ensina a ideia antes, num trecho próprio.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. Ninguém fala, e nada se revela antes do fim. Na **pausa de descobrir**, a Helena fica em `escuta` e quem está em cena só pisca, olha ou pensa. Na **pausa de brincar** (`junto` no `cenas.json`), a Helena e a criança em cena fazem o gesto pedido junto com quem assiste. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Crianças**: Dedé e Debinha criança atuam na cena e, em 23 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta com a própria voz, de até dez palavras: o que querem, sentem ou estão fazendo, ou uma opinião que a cena vai conferir (no engano, o Dedé diz a conta dele, e a cena mostra por que não vale), nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, a criança reage com pose e expressão (e, no engano, um balão de pensamento com o número errado).
- **Zappy**: entra só quando a cena precisa dele, em 20 dos 79 clipes (no máximo uma vez por aula; tabela abaixo): na abertura do curso e com a pergunta que a criança faria, uma surpresa ou o engano comum que a cena desfaz, sem tirar sarro de ninguém. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida (2 m, 150 cm, 1 kg, 800 g) e rótulos de tabela de até seis palavras. Nenhuma frase escrita é necessária para entender a cena: a fala diz tudo.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “Detetive de números também usa lupa?” | apresentar o parceiro de descoberta |
| `video-1-conferir` | Dedé | “Quatro e três são sete: sete balas!” | mostrar o engano |
| `video-2-ideia` | Zappy | “Um, três, cinco, sete: quatro pulos!” | tentar o engano comum |
| `video-2-conferir` | Dedé | “O bloco tem duas contas: estrela e bola!” | mostrar o engano |
| `video-3-ideia-1` | Zappy | “Daqui de cima, as três torres parecem iguais!” | observar de cima |
| `video-3-conferir` | Dedé | “Eu contei e deu sete bloquinhos!” | mostrar o engano |
| `video-5-ideia` | Zappy | “Termina no sete, então mede sete!” | tentar o engano comum |
| `video-5-conferir` | Dedé | “A mesa ficou maior quando eu medi!” | mostrar o engano |
| `video-6-ideia-1` | Zappy | “Ué, essa mão está do nosso lado esquerdo!” | surpreender-se com o engano comum |
| `video-6-conferir` | Dedé | “Debinha, vira para a direita!” | mostrar o pedido |
| `video-7-conferir` | Dedé | “Oba, dá para montar cinco roupas diferentes!” | mostrar o engano |
| `video-8-conferir` | Dedé | “Cinco, mais três, mais oito: dezesseis frutas!” | mostrar o engano |
| `video-9-conferir` | Dedé | “Pronto, o abacaxi vale três laranjas!” | mostrar o engano |
| `video-10-conferir` | Dedé | “Um, dois, três, quatro, cinco: cinco passos!” | mostrar o engano |
| `video-11-ideia` | Zappy | “E se a gente cortar o pedaço que sobra?” | propor um jeito bobo que a cena desfaz |
| `video-11-conferir` | Debinha | “Tem o mesmo tanto, então cabe!” | mostrar o engano |
| `video-12-conferir` | Dedé | “Essa tem cinco bloquinhos, porque é a figura cinco!” | mostrar o engano |
| `video-13-conferir` | Dedé | “Duas meias já garantem um par!” | mostrar o engano |
| `video-14-aplicar` | Debinha | “Oba, mais um código para eu descobrir!” | mostrar a vontade dela |
| `video-15-ideia` | Zappy | “Então duas garagens bastam, né?” | tentar o engano comum |
| `video-16-ideia` | Dedé | “O arroz, porque oitocentos é muito mais que um!” | dar a opinião que a cena confere |
| `video-16-aplicar` | Zappy | “Como tira seiscentos gramas de um quilo só?” | fazer a pergunta de quem assiste |
| `video-17-aplicar` | Debinha | “Oba, o meu aniversário está chegando!” | mostrar o que ela sente |
| `video-18-aplicar` | Dedé | “Achei, esse é o meu cercadinho!” | mostrar a pressa |
| `video-19-aplicar` | Zappy | “O trezentos e dezoito tem um oito no fim. Ele ganha?” | fazer a pergunta de quem assiste |
| `video-20-aplicar` | Zappy | “Por que não dar dezenove saltinhos de um?” | fazer a pergunta de quem assiste |
| `video-21-aplicar` | Dedé | “Só tenho três soltos, como tiro oito?” | mostrar a dúvida da cena |
| `video-22-ideia` | Zappy | “E se um vaso tiver só duas flores?” | propor o caso de fronteira |
| `video-22-aplicar` | Debinha | “Vou virar a cartela de lado!” | dizer o que vai fazer |
| `video-23-aplicar` | Zappy | “E o dobro, também reparte?” | fazer a pergunta de quem assiste |
| `video-24-aplicar` | Debinha | “Mas eu não vou cortar os morangos!” | mostrar a dúvida da cena |
| `video-25-ideia` | Zappy | “E a caixa quadradinha igual em todos os lados?” | fazer a pergunta de quem assiste |
| `video-26-ideia` | Dedé | “Olha, agora ele virou um balão!” | dar a opinião que a cena confere |
| `video-26-aplicar` | Zappy | “O maior tem o mesmo jeitinho. Ele também é?” | propor o caso de fronteira |
| `video-27-ideia` | Zappy | “Então é só copiar igualzinho do lado?” | tentar o engano comum |
| `video-27-aplicar` | Dedé | “Vou abrir para ver!” | dizer o que vai fazer |
| `video-28-ideia` | Zappy | “O ponteiro está no dois. Não são dois minutos?” | tentar o engano comum |
| `video-28-aplicar` | Debinha | “Falta muito para as três?” | mostrar o que ela quer saber |
| `video-29-aplicar` | Zappy | “E uma formiga, eu meço em metros?” | fazer a pergunta de quem assiste |
| `video-30-ideia` | Debinha | “Eu tirei a azul!” | mostrar que o menos provável acontece |
| `video-30-aplicar` | Zappy | “E sair vermelha, tem alguma chance?” | fazer a pergunta de quem assiste |
| `video-31-aplicar` | Zappy | “E quantas pessoas responderam ao todo?” | fazer a pergunta de quem assiste |
| `video-32-ideia-1` | Zappy | “E se chegar mais um boneco?” | propor o caso de fronteira |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem Helena, Dedé criança e Debinha criança, de frente, com rig completo. O Explorador usa a mesma versão criança da Faísca, que já vale para 7 e 8 anos (a proposta reserva as versões novas para o Inventor em diante); o amadurecimento aqui fica na roupa e na atuação. A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`) | todas | existe |
| `dede-casa` | Dedé | Camiseta azul-marinho com a estrela amarela, bermuda cáqui de bolsos, meia branca e tênis vermelho | 1, 2, 3, 4, 5, 7, 10, 11, 12, 13, 15, 17 a 32 | existe a camiseta; **falta** a bermuda (o padrão é calça) |
| `dede-festa` | Dedé | Camisa polo azul-marinho para festa, calça escura e tênis vermelho | 1 (vídeo 3) | **falta** |
| `dede-junino` | Dedé | Camisa xadrez azul de festa junina, lenço vermelho no pescoço, chapéu de palha, calça escura e tênis vermelho | 2 (vídeo 2) | **falta** |
| `dede-frio` | Dedé | Jaqueta corta-vento vermelha aberta sobre a camiseta da estrela, calça escura e tênis vermelho | 5 (vídeo 2), 6 (vídeo 3) | **falta** |
| `dede-explorador` | Dedé | Camiseta da estrela, colete cáqui de bolsos, chapéu de explorador, bermuda e tênis vermelho | 6 (vídeo 1) | **falta** |
| `dede-feira` | Dedé | Camiseta da estrela, avental verde de feirante de brincadeira e boné azul-marinho | 8 (vídeo 3), 9, 16 (vídeo 1) | **falta** |
| `dede-pijama` | Dedé | Pijama azul-marinho de estrelinhas amarelas, descalço | 13 (vídeo 3) | **falta** (o mesmo da Faísca: desenhado uma vez, serve às duas faixas) |
| `dede-detetive` | Dedé | Camiseta da estrela, capa bege de detetive aberta e lupa na mão | 14 (vídeo 1), 32 (vídeo 1) | **falta** |
| `debinha-casa` | Debinha | Vestido rosa de gola clara, legging azul-marinho e sapatilha rosa | 2, 3, 4, 8, 9, 11, 12, 15, 17, 19, 21 a 24, 26 a 30, 32 | existe (figurino padrão) |
| `debinha-jardineira` | Debinha | Jardineira jeans clara sobre camiseta rosa listrada, tênis rosa | 1, 2, 5, 6, 7, 10, 16, 18, 20, 25, 31, 32 | **falta** |
| `debinha-junina` | Debinha | Vestido xadrez rosa de festa junina com babado, chapéu de palha sobre o cabelo de sempre | 6 (vídeo 2) | **falta** |
| `debinha-pijama` | Debinha | Pijama rosa de bolinhas, pantufa rosa | 13 (vídeo 2) | **falta** |
| `debinha-detetive` | Debinha | Casaquinho rosa-escuro de botões grandes sobre o vestido, lupa na mão | 14 (vídeo 2) | **falta** |

O cabelo e os óculos nunca mudam com o figurino: o chapéu de palha e o boné ficam por cima do cabelo do acervo.

## Poses, expressões e vistas

| Pose | Quem usa | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Dedé, Debinha | sim | rig atual |
| `escuta` | Helena (nas pausas) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (40), Debinha (36) | **falta** | mão no queixo, olhar para cima |
| `comemorar` | Dedé (21), Debinha (14) | **falta** | braços para cima com punhos fechados |
| `sentado` | Dedé (24), Debinha (19) | **falta** | sentado à mesa e sentado no chão de pernas cruzadas |
| `surpresa` | Dedé (5), Debinha (2) | parcial | boca `O`, ombros para cima, sobrancelhas altas |
| `contar-dedos` | Dedé (8), Debinha (6), junto com quem assiste | **falta** | 1 a 5 dedos levantados, trocados no número falado |
| `maos-paralelas` | Dedé e Debinha (aula 4) | **falta** | duas mãos abertas, uma em cima da outra, para comparar comprimentos |
| `mao-direita` | Dedé e Debinha (aula 6) | **falta** | só a mão direita levantada, de frente e depois da meia-volta |
| `braco-balanca` | Dedé (aula 9) | **falta** | os dois braços abertos como os pratos da balança: retos e tortos |
| `girar-as-maos` | Debinha (aula 11) | **falta** | as mãos girando uma peça no ar |
| `maos-ao-alto` | Debinha (3) | parcial | testar o braço estendido sem fissura no ombro |
| `palma` | Helena, Dedé e Debinha (aula 2, vídeo 3) | **falta** | duas mãos se encontrando na frente do peito |
| `agachado` | Debinha (aula 11) | **falta** | ajoelhada diante da casa de bonecas |
| `falando` | Dedé (16), Debinha (7) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` (1), `pensando` (13), `falando` (20), `celebrando` (3) | Zappy | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que a Faísca pede: desenhadas uma vez, servem às duas faixas. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`.

**Vista de costas (nova).** Na aula 6, a Debinha aparece de frente e de costas lado a lado (vídeo 2) e o Dedé fica de costas para a câmera, de frente para a Debinha (vídeo 3). A vista de costas dos dois precisa ser desenhada, nunca espelhada da frontal: o lado da mão direita é a ideia da aula.

## Cenários

Reaproveitar os da Faísca quando já desenhados (`sala-tapete`, `mesa-da-cozinha`, `palco-do-jogo`). Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `mesa-da-cozinha` | 2-conferir, 3-ideia-1, 4-ideia-1, 4-conferir, 5-ideia, 5-conferir, 7-ideia-1, 9-ideia-1, 11-ideia-1 | O da Faísca, com a vista de cima da mesa para barras, régua e chocolate |
| `quarto-da-debinha` | 4-ideia, 11-ideia, 11-conferir, 12-ideia, 12-conferir, 14-aplicar, 17-aplicar, 21-ideia, 22-aplicar, 27-ideia, 28-aplicar, 29-aplicar | Cama, calendário de parede, casa de bonecas aberta (com a vista de cima do chão dela) |
| `sala-mesa` | 1-ideia, 8-ideia, 8-ideia-1, 10-conferir, 15-aplicar, 19-aplicar, 21-aplicar, 23-ideia, 24-ideia, 26-aplicar, 27-aplicar, 29-ideia, 31-aplicar, 32-aplicar | Mesa da sala de frente, com a vista de cima para figurinhas, gráfico e malha de pontos |
| `sala-tapete` | 1-ideia-1, 3-ideia, 3-conferir, 15-ideia, 17-ideia, 20-aplicar, 23-aplicar, 25-ideia, 28-ideia, 30-ideia | O da Faísca, com uma televisão e um relógio de ponteiros na parede (aula 17) |
| `quarto-do-dede` | 7-conferir, 12-ideia-1, 13-ideia, 14-ideia, 19-ideia, 25-aplicar, 26-ideia, 30-aplicar, 32-ideia | Cama, prateleira, caixas de brinquedo abertas |
| `feira` | 8-conferir, 9-ideia, 9-conferir, 16-ideia, 24-aplicar | Banca de feira de brincadeira com toldo, balança de dois pratos e caixas de fruta |
| `praca` | 5-ideia-1, 6-conferir, 16-aplicar, 20-ideia, 31-ideia, 32-ideia-1 | Bancos, árvore, escorregador; vista de cima da praça para as setas da aula 6 |
| `quintal-festa-junina` | 2-ideia-1, 6-ideia-1 | Quintal com barbante para bandeirinhas e enfeites |
| `quarto-escuro` | 13-ideia-1, 13-conferir | O quarto à noite em tons azulados, sem escurecer a gaveta nem as meias; a Helena fica iluminada |
| `mapa-do-bairro` | 10-ideia, 10-ideia-1 | Vista de cima das ruas em malha (quarteirões iguais), casa, padaria e praça; e a vista de frente da rua para a abertura |
| `escada-do-predio` | 2-ideia | Escada vista de lado com os degraus numerados de 1 a 8 |
| `quintal-com-piso` | 6-ideia | Piso de quadradinhos e a vista de cima dele, com o baú |
| `sorveteria` | 7-ideia | Balcão com dois potes de sorvete e três potinhos de cobertura |
| `mesa-da-festa` | 1-conferir | Mesa com bexigas ao fundo e pacotinhos de bala |
| `quintal` | 18-ideia, 18-aplicar, 22-ideia | Gramado com placas de grama, coelho e a vista de cima dos cercadinhos |
| `palco-do-jogo` | fim do último clipe antes do Faça você, nas 32 aulas | O fundo claro do Faça você, com o caso do momento 1 (tabela abaixo) |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, para o "Como no vídeo" ser reconhecível. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/`. Nunca mostrar botões, cartas de resposta marcadas, dicas ou o resultado.

| Aula | Componente | O caso parado na tela |
| --- | --- | --- |
| 1 | `x1-casas.tsx` | 5 placas, 3 barras e 2 cubinhos; três casas vazias e os cartões 2, 5 e 3 fora delas |
| 2 | `x1-saltos.tsx` | a reta de casas numeradas e o sapo no 5, sem nenhum salto |
| 3 | `x1-vistas.tsx` | o bloco de 2 camadas de 2 filas de 5 cubinhos, visto de frente |
| 4 | `x1-barras.tsx` | o trilho de 8, a barra de 5 fora dele e as peças 2, 3 e 4 |
| 5 | `x2-regua.tsx` | a régua de 10 cm com a fita do 5 ao 8 |
| 6 | `x2-direita.tsx` | a malha com a Debinha no canto e a estrela, sem passos |
| 7 | `x2-tabela.tsx` | a tabela de 5 símbolos por 3 molduras, vazia |
| 8 | `x2-grafico.tsx` | as barras de maçã, banana e uva, sem total |
| 9 | `x2-balanca.tsx` | a balança reta com 2 grandes e 6 pequenas |
| 10 | `x3-caminhos.tsx` | a malha de pontos com o lápis num canto e a estrela no outro |
| 11 | `x3-area.tsx` | o retângulo de 4 linhas de 3 e as três peças coloridas fora |
| 12 | `x3-crescer.tsx` | as figuras 1, 2 e 3 com as peças novas em laranja e a figura 4 tracejada |
| 13 | `x3-caixas.tsx` | 5 caixas vazias e 6 peças fora |
| 14 | `x4-codigo.tsx` | a balança com 2 peças iguais e 6 cubinhos de um lado e 16 do outro |
| 15 | `x4-guardar.tsx` | as caixas vazias e as 31 peças |
| 16 | `x4-unidade.tsx` | a caixa na balança com a linha vermelha do limite de 6 kg |
| 17 | `x4-tempo.tsx` | a linha do tempo começando às 9h45, com a marca das 10h |
| 18 | `x4-retangulos.tsx` | 12 quadradinhos soltos e a tabela vazia |
| 19 | `aula-exp-ano.tsx`, quadro `valor` | o quadro de casas vazio e as peças de cem, de dez e de um |
| 20 | quadro da reta | a reta de 0 a 500 com o pino no zero |
| 21 | quadro da conta armada | 38 + 25, com cinco dezenas e treze unidades sem trocar |
| 22 | quadro dos grupos | nenhum grupo montado, com os lápis ao lado |
| 23 | quadro de repartir | doze maçãs e três pratos vazios |
| 24 | quadro das partes | a barra de quatro partes iguais. Pintar, apagar e conferir. Depois, destacar as cinco colunas e os dez quadrinhos |
| 25 | quadro de separar | objetos em cima e sólidos embaixo. Tocar no chapéu e depois no cone. Corrigir um par e conferir |
| 26 | separar e copiar na malha | cinco figuras e duas caixas. Depois, contar quatro casas para a direita sem incluir a azul e pintar só a quarta |
| 27 | quadro de pintar | a malha com a figura azul de um lado da linha |
| 28 | quadro do relógio | o relógio de ponteiros em 3 horas |
| 29 | quadro da jarra | a jarra vazia e os dois tipos de copo |
| 30 | quadro do saco | o saco vazio e as bolas das duas cores |
| 31 | quadro do gráfico | os cartões misturados e as três colunas vazias |
| 32 | quadro das pistas | três crianças, três bichos e as duas pistas |

## Objetos e diagramas

Todos faltam no acervo. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (a barra nova também é tracejada, o cadeado também é um desenho, a fila escondida também fica atrás).

- **Aula 1**: `figurinha`, `elastico`, `pacote-de-dez`, `caixa-de-cem`, `numeral-grande`, `carta-de-numero`, `casa-tracejada`, `placa`, `barra`, `cubinho`, `cartao-do-jogo`, `bala`, `balao-de-pensamento`.
- **Aula 2**: `degrau-numerado`, `arco-de-salto`, `bandeirinha`, `barbante`, `arco-de-grupo`, `sapo`, `reta-de-casas`, `conta-estrela`, `conta-bola`, `fio-do-colar`.
- **Aula 3**: `bloquinho-de-montar`, `muro-de-bloquinhos`, `torre-de-bloquinhos`, `bloco-de-cubinhos`, `cubo-de-bloquinhos`, `vista-de-cima`, `vista-de-frente`.
- **Aula 4**: `album`, `adesivo`, `barra-em-escala` (quadradinhos de tamanho fixo, a parte desconhecida tracejada), `pote`, `bolinha-de-gude`, `barra-do-jogo`, `folha-de-desenho`.
- **Aula 5**: `regua-quebrada`, `lapis`, `tracinho-de-centimetro`, `corda-de-pular`, `fita-metrica`, `barra-de-cem`, `regua-do-jogo`, `fita-do-jogo`, `palmo-desenhado`.
- **Aula 6**: `piso-quadriculado`, `bau`, `pino-do-dede`, `pino-da-debinha`, `seta-de-passo`, `seta-direita`, `malha-do-jogo`, `estrela-do-jogo`, `arvore`, `escorregador`.
- **Aula 7**: `casquinha`, `bola-de-sorvete`, `cobertura`, `tabela-de-pares`, `pao`, `recheio`, `cadeado`, `tabela-do-jogo`, `camiseta`, `bermuda`.
- **Aula 8**: `grafico-de-colunas`, `quadradinho-de-grafico`, `icone-cachorro`, `icone-gato`, `icone-peixe`, `vovo-retrato`, `grafico-do-jogo`, `tabela-da-banca`, `caixa-de-fruta`.
- **Aula 9**: `balanca-de-pratos` (reta e torta, com o fiel no meio), `melao`, `laranja`, `abacaxi`, `caixinha-misteriosa`, `bolinha-de-gude`, `balanca-do-jogo`.
- **Aula 10**: `quarteirao`, `padaria`, `praca-desenhada`, `caminho-colorido` (azul, laranja, verde), `galeria-de-caminhos`, `malha-de-pontos`, `lapis`.
- **Aula 11**: `casa-de-bonecas`, `peca-de-piso` (quadrada 2 por 2 e comprida 1 por 2), `buraco-comprido`, `barra-de-chocolate`, `retangulo-do-jogo`, `peca-de-cobrir`.
- **Aula 12**: `trem-de-bloquinhos` (azul o antigo, laranja o novo), `vagao`, `cofrinho`, `moeda`, `reta-de-dias`, `figura-do-jogo`.
- **Aula 13**: `caixa-de-brinquedo`, `bola`, `gaveta-de-meias`, `meia-azul`, `meia-branca`, `caixas-do-jogo`, `peca-do-jogo`.
- **Aula 14**: `bilhete-secreto`, `simbolo-coracao`, `simbolo-sol`, `simbolo-nuvem`, `balanca-do-jogo`, `cubinho`.
- **Aula 15**: `carrinho-de-brinquedo`, `garagem-de-quatro-vagas`, `adesivo`, `envelope`, `caixas-do-jogo`, `peca-do-jogo`.
- **Aula 16**: `pacote-de-feijao`, `pacote-de-arroz`, `etiqueta-de-peso`, `balanca-de-ponteiro`, `bicicleta-com-cesta` (parada), `fruta`, `barra-de-cem`, `caixa-do-jogo`.
- **Aula 17**: `roda-da-semana` (os sete dias em volta, com um pino), `cartao-de-mes` (doze cartões, com a quantidade de dias), `calendario` (a folha que vira de abril para maio), `relogio-de-ponteiros`, `televisao`, `linha-do-tempo`, `bloco-de-quinze-minutos`, `calendario-de-parede`, `pino`, `linha-do-tempo-do-jogo`.
- **Aula 18**: `placa-de-grama`, `cercadinho`, `coelho`, `tabela-de-escolhas`, `quadradinho-do-jogo`.
- **Aula 19**: `figurinha`, `pacote-de-dez-figurinhas`, `caixa-de-cem-figurinhas`, `quadro-de-casas`, `numeral-grande`, `analogia-moedas`, `album-de-figurinhas`, `placa-de-mil`, `pecas-do-jogo`.
- **Aula 20**: `reta-no-chao`, `bandeirinha`, `numeral-grande`, `analogia-escada`, `pote-de-botoes`, `reta-numerica`, `pino-do-jogo`.
- **Aula 21**: `conta-colorida`, `colar-de-dez`, `conta-armada`, `numeral-grande`, `analogia-caixa-de-ovos`, `bloquinho`, `barra-de-dez`, `blocos-do-jogo`.
- **Aula 22**: `vaso`, `flor`, `numeral-grande`, `sinal-de-vezes`, `analogia-pacotes`, `cartela-de-adesivos`, `adesivo`, `tabuada`, `lapis`.
- **Aula 23**: `biscoito`, `prato`, `numeral-grande`, `sinal-de-dividir`, `analogia-cartas`, `carrinho-de-brinquedo`, `caixa-de-brinquedo`, `maca`.
- **Aula 24**: `bolo-retangular`, `faca-de-bolo`, `numeral-grande`, `analogia-chocolate`, `morango`, `pote`, `barra-do-jogo`.
- **Aula 25**: `lata`, `chapeu-de-festa`, `caixa-de-presente`, `bola`, `rampa`, `solidos-com-nome`, `planificacao-do-cubo`, `planificacao-da-piramide`, `planificacao-do-cilindro`, `objetos-do-jogo`.
- **Aula 26**: `pipa-quadrada`, `quadrado`, `retangulo`, `triangulo`, `trapezio`, `paralelogramo`, `trilho`, `papel-quadriculado`, `figura-recortada`, `figuras-do-jogo`.
- **Aula 27**: `malha-quadriculada`, `linha-de-espelho`, `borboleta-de-quadradinhos`, `analogia-poca`, `papel-dobrado`, `furador`.
- **Aula 28**: `relogio-de-ponteiros`, `relogio-digital`, `numeral-grande`, `analogia-pizza-de-minutos`, `linha-do-tempo`, `relogio-do-jogo`.
- **Aula 29**: `jarra-com-marca`, `copo-de-duzentos`, `caixa-de-leite`, `balanca-de-ponteiro`, `pacote-com-rotulo`, `numeral-grande`, `fita`, `regua`, `formiga`, `metro-de-costura`, `jarra-do-jogo`.
- **Aula 30**: `saco-de-pano`, `bola-amarela`, `bola-azul`, `analogia-nuvem`, `bola-verde`, `bola-vermelha`, `saco-do-jogo`.
- **Aula 31**: `cartao-de-resposta`, `tabela-de-votos`, `grafico-de-colunas`, `suco`, `tabela-de-dupla-entrada`, `cartoes-do-jogo`.
- **Aula 32**: `caixa-vermelha`, `caixa-azul`, `caixa-verde`, `cartao-de-pista`, `tabela-de-pistas`, `pessoa-de-papel`, `numeral-grande`, `fila-de-pares`, `analogia-sapatos`, `pote-amarelo`, `pote-azul`, `pote-roxo`, `botao`, `placa-de-frase`, `bichos-do-jogo`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 1 | Uma nota de dez e dez moedas de um real com um sinal de igual | “É como dinheiro: uma nota de dez reais vale o mesmo que dez moedas de um real.” |
| 2 | Uma mão aberta com os quatro espacinhos entre os dedos | “É igual aos dedos da mão: são cinco dedos e quatro espacinhos entre eles.” |
| 3 | Uma fila de crianças vista de frente, só a primeira inteira | “É como uma fila de pessoas: de frente, você só vê quem está na frente.” |
| 4 | Uma barra de carregamento de videogame quase cheia | “É como a barrinha de carregar do videogame” |
| 5 | O painel do elevador com o 2 e o 7 acesos | “É como subir do segundo ao sétimo andar no elevador” |
| 7 | Duas camisetas, três bermudas e as linhas que combinam cada uma | “É como combinar roupa: cada camiseta pode ir com cada bermuda.” |
| 9 | Dedé e Debinha numa gangorra reta | “É como na gangorra” |
| 12 | Um trem ganhando dois vagões numa estação | “É como um trem que ganha dois vagões em cada estação.” |
| 13 | Quatro amigos e um sofá de três lugares | “É como quatro amigos querendo sentar num sofá de três lugares” |
| 14 | Um coração com um crachá escrito 4 | “É como um apelido” |
| 15 | Dois carros cheios e um terceiro com uma pessoa só | “É como um passeio de carro” |
| 16 | Uma moeda de um real e cem moedinhas de um centavo | “É como um real e cem centavos” |
| 19 | Uma nota de dez reais ao lado de uma moeda de um real | “É como dinheiro: uma nota de dez e uma moeda de um têm o mesmo algarismo, e valem diferente.” |
| 20 | Uma escada com um número em cada degrau | “É como uma escada: subir aumenta, descer diminui, e cada degrau conta.” |
| 21 | Dez ovos entram numa caixa, que se fecha | “É como guardar ovos numa caixa de dez” |
| 22 | Três pacotes iguais de biscoito, com quatro em cada | “É como comprar pacotes” |
| 23 | Cartas indo, uma a uma, para três lugares na mesa | “É como dar as cartas de um jogo” |
| 24 | Barras de mesmo tamanho divididas em dois e em dez pedaços | “Olhe essas duas barras de chocolate do mesmo tamanho” |
| 25 | Uma torre com o telhado em pirâmide | “E o telhado da torre? Parece uma pirâmide!” |
| 27 | Uma árvore e o reflexo dela numa poça | “É como olhar uma árvore numa poça de água” |
| 30 | Uma nuvem escura e um guarda-chuva fechado | “É como olhar o céu cheio de nuvens escuras” |
| 31 | Três pilhas de blocos de alturas diferentes | “É como arrumar brinquedos em pilhas” |
| 32 | Uma peça de canto no quebra-cabeça; depois, três pares de sapatos e um pé sozinho | “É como montar um quebra-cabeça” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar` (a galeria de caminhos e a tabela de escolhas), `separar-juntar` (montinhos de dez, grupos iguais), `comparar` (lado a lado, mesma escala), `barra` (escala fixa, a parte desconhecida tracejada), `trajeto` (pulos, passos e caminhos), `troca-estado`, `lugar-vazio` (pulsando), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens e comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam (os mesmos da Faísca), e a vista de costas do Dedé e da Debinha para a aula 6.
2. `mesa-da-cozinha`, `quarto-da-debinha`, `sala-mesa` e `sala-tapete` (45 dos 79 clipes) e o `palco-do-jogo` com os 32 casos.
3. Os figurinos `dede-casa` (bermuda), que está em 27 aulas, e `debinha-jardineira`, em 12; depois os de cena.
4. Uma aula piloto inteira: a 4 (barras), com dois cenários e objetos simples, para testar a voz, as pausas de 3 s, o vídeo depois do Faça você, a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 31.
