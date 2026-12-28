# Estação da Mata · Produção em flat 2D

Antes de gravar, use o [mapa de roteiros, cenas e manifestos](../../REVISAO-2026-12-28.md). Nas aulas com computador, siga o [passo a passo da tela](../../simuladores/producao.md) e use o manifesto em `simuladores/cursos`.

Pasta de produção dos 28 vídeos do curso de Computação do Construtor (9 e 10 anos), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). A direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem Descobrir fazendo, no degrau mais alto dela: o Construtor compara, justifica e transfere, sempre com o exemplo concreto à vista.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido na fonte |
| `aula-1.storyboard.md` … `aula-14.storyboard.md` | Os dois clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 28 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, voz, manifestos e do fecho de cada vídeo |
| [gerador/](gerador/README.md) | Fonte única das falas e das cenas (`dados.py`) e o gerador de tudo o que está acima |

A fala manda e mora nos [roteiros](../roteiros/), que são gerados a partir de [`gerador/dados.py`](gerador/dados.py). O storyboard cita a fala exata e nunca a reescreve. A voz da professora está em [aulas-construtor.elevenlabs.txt](../vozes/aulas-construtor.elevenlabs.txt), as 28 partes na ordem dos manifestos, com as tags de voz e `[long pause]` entre elas. Os textos que o Zappy lê na atividade (história, pergunta, pistas, retomada e retornos) ficam à parte, em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy; não entram no áudio da professora. As falas próprias do Zappy, do Dedé e da Debinha nos vídeos ficam em [zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt), [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt) e [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt), uma por bloco, na ordem dos clipes. A Helena grava o clipe inteiro, com essas frases, para dar o tempo; na montagem, o Estúdio troca o trecho pela tomada do personagem (`dialogos`), e a boca que mexe é a dele.

Para mudar uma fala ou uma cena, edite `gerador/dados.py` e siga o [README do gerador](gerador/README.md). A conferência roda na raiz do repositório:

```bash
python docs/aulas-interativas/construtor/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A duração do storyboard é estimativa (cerca de 13,5 caracteres por segundo, mais as pausas); o tempo real vem do áudio. O curso tem perto de 31 minutos de vídeo, com clipes entre 56 e 68 segundos; a01-p01 tem 94 s, porque abre com a apresentação do curso.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Nas pausas de participação, complete apenas o tempo que falta depois da pergunta. Mantenha a pista em cena e a boca em repouso. Se a criança deve apontar ou contar nos dedos, mostre um personagem fazendo o gesto sem antecipar a resposta. Preserve a conversa entre frases. Na troca de voz, ouça a emenda dos dois lados com fone e confira se só a boca do falante se move.
5. Confira o último quadro com o `terminaEm`. A primeira parte retoma a previsão da criança e mostra o resultado daquele exemplo. A segunda parte abre os dois desafios na ordem da atividade e dá destaque ao primeiro gesto. Preserve as respostas do exercício.
6. Vincule o EdiSVG editável ao EdiAula e guarde o pacote com as mídias. Na prévia conjunta, reserve três segundos limpos entre partes, já contando o silêncio da tomada. Confira o começo e o fim de cada fala, inclusive depois do corte.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. O Construtor lê, mas a cena não depende da leitura: o texto que aparece é curto (até seis palavras, no mínimo 56 px), vem sempre ao lado de uma figura ou de um ícone, e a fala diz a mesma coisa. Os textos previstos são só estes: as letras A, B e C e os números 1 a 4 do armário e do cinema, a palavra matriz (a01-p01); BI-4, C3, disponível e emprestado na ficha (a01-p02); os números de posição da lista (a02-p01); os números da contagem das cadeiras, 1 a 4 e 12 (a03); E, OU e NÃO nos cartões (a04); 0, 1 e os pares 00, 01, 10 e 11 (a06); remoto e local (a08-p01); a data do convite (a08-p02); a frase do cartaz, traga seu lixo de volta (a09-p01); 40 nas tampinhas e as molduras 1 e 2 (a09-p02); a etiqueta ideia do assistente, conferida pela equipe ou pela turma (a05-p02, a10-p02); 2 no álbum (a14-p01); 30 na manchete (a14-p02). Cor nunca é a única pista: verdadeiro e falso também mudam de forma (visto e x) e de gesto (joinha); as cores da legenda de pixels têm textura própria (liso, listrado, pontilhado, quadriculado); permissão é lápis, olho e cadeado. O robozinho de palpites das aulas 5 e 10 não é o Zappy nem a marca de nenhum produto.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um (azul-marinho e tênis vermelho na linha do Dedé, rosa na da Debinha). O acervo tem o estágio criança (6 anos) e o estágio Inventor (11 e 12 anos). O Construtor usa o estágio criança com o tronco e as pernas 15% mais longos, os ombros um pouco mais largos e a cabeça do mesmo tamanho, para Dedé e Debinha ficarem visivelmente mais velhos que no Explorador (8%) e ainda mais novos que no Inventor. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Id | Quem | Clipes | No acervo | Figurino neste curso |
| --- | --- | --- | --- | --- |
| `helena` | Professora e coordenadora da expedição, voz de todos os clipes | 28 | Sim, [prototipos/helena.svg](../../../../../art/aulas/flat-2d/prototipos/helena.svg), importada no EdiSVG | Blusa transpassada em tom de amora, pingente dourado, calça grafite e sapatilha caramelo, como no acervo. **Falta desenhar:** o crachá da Estação da Mata (cordão verde-musgo com a plaquinha da folha e da lupa), que ela usa em todos os clipes, e o figurino de campo para os clipes ao ar livre (a02-p02, a04-p01, a12-p02, a13-p01): colete cáqui com bolsos por cima da blusa e botina marrom no lugar da sapatilha. |
| `dede-crianca` | Dedé, 9–10 anos; fala com a própria voz em a01-p02, a02-p01, a03-p02, a10-p01, a11-p01, a12-p01 e a14-p01 | 16 (a01-p02, a02-p01, a03, a04-p02, a06-p01, a07-p01, a08, a09-p02, a10-p01, a11-p01, a12-p01, a13-p01, a14) | Sim, [prototipos/dede-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/dede-crianca.svg) | **Falta desenhar** o figurino do Construtor: camiseta raglan azul-marinho com mangas cinza-claro e a estrela amarela pequena no peito, bermuda cargo cáqui, relógio digital preto, tênis vermelho e óculos pretos. De campo, no acampamento (a13-p01): colete verde-oliva com bolsos. Na varanda (a04-p02), o boné do cabideiro é objeto de cena e só vai para a cabeça dele no quadro do resultado. |
| `debinha-crianca` | Debinha, 9–10 anos; fala com a própria voz em a04-p01, a06-p01, a07-p02, a08-p01, a09-p01 e a13-p01 | 18 (a01-p01, a02, a03-p02, a04-p01, a05, a06, a07-p02, a08-p01, a09-p01, a10-p02, a11-p02, a12-p02, a13, a14-p02) | Sim, [prototipos/debinha-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/debinha-crianca.svg) | **Falta desenhar** o figurino do Construtor: blusa rosa de manga três-quartos com gola redonda, calça jeans clara com a barra dobrada, tênis branco com cadarço rosa, presilha rosa e óculos magenta. De campo: colete verde-oliva com bolsos nas plataformas e no drone (a02-p02, a12-p02), colete salva-vidas laranja no lago (a04-p01, objeto de cena que ela tira e deixa no banco) e lanterna de cabeça no acampamento (a13-p01). |
| `zappy` | Zappy, vaga-lume, arte oficial; fala com a própria voz em todos os clipes em que entra | 12 (a01-p01, a02-p02, a04-p02, a05-p02, a06-p02, a07-p01, a08-p02, a09-p02, a11-p02, a12-p02, a13-p02, a14-p02) | Sim, [prototipos/zappy.svg](../../../../../art/aulas/flat-2d/prototipos/zappy.svg) | Sem figurino. Poses oficiais (`saudacao`, `pensando`, `celebrando`, `dormindo`, `alivio`, `falando`); asas, voo e fala pelos controles do projeto oficial. Objetos de cena pequenos: a borracha (a08-p02), a tampinha (a09-p02), o lápis (a13-p02) e o percevejo (a14-p02). |

Helena entra no começo, sai ou fica pequena num canto quando o conteúdo precisa da tela (os diagramas vistos de cima, os detalhes, as comparações) e volta em plano médio para o convite final de cada clipe. Dedé e Debinha dizem, cada um, uma frase curta com a própria voz em alguns clipes (no máximo um clipe por aula, até 10 palavras, nunca no clipe do Zappy, na abertura ou numa pausa): o que querem, sentem ou estão fazendo, ou uma opinião que a cena confere, e nunca a resposta. No resto, a professora narra o que eles fazem e eles atuam; ela não repete nem conta o que eles disseram e só fala com o Dedé uma vez, para frear a pressa dele ("Calma, Dedé", a10-p01).

O Zappy entra em um clipe por aula, menos nas aulas 3 e 10, e diz uma frase só: a abertura do curso (a01-p01), a pergunta de criança (a07-p01, a09-p02) ou o engano comum que a cena desfaz (a02-p02, a04-p02, a05-p02, a08-p02, a11-p02, a12-p02, a13-p02, a14-p02), e uma vontade em a06-p02. A Helena responde pelo nome, sem repetir a fala. Ele nunca dá a resposta, fica longe do resultado e não se mexe nem fala nas pausas. As regras estão no [contrato](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e em [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py), usado pelo `conferir.py`.

Figurantes adultos, sem voz e com desenho simples, no mesmo traço: a guarda-parque de chapéu, só no desenho do aviso (a10-p01); a avó da Helena, moça, de avental, numa lembrança em sépia, e a operadora do caixa de hoje (a12-p01); o brigadista de capacete (a12-p02); o tio, como silhueta (a11-p02); e o visitante de boné da foto do rascunho (a14-p02). A plateia da apresentação aparece de costas, em silhueta (a09-p02). As pessoas que o drone filma são silhuetas sem rosto.

## Poses e expressões

O acervo já tem, nos três personagens: mão em repouso, mão de apresentar e mão de apontar (com lado anatômico), braço e antebraço articulados, olhos com pálpebra e pupila, sobrancelhas separadas e as dez bocas (`rest`, `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`, `L`, `SZ`). Com isso, `repouso`, `apresentar`, `apontar-d` e `escuta` (olhar para a câmera, boca `rest`, corpo parado) se montam no rig sem desenho novo. As poses abaixo são as mesmas das listas da Faísca e do Explorador: o desenho feito para um curso serve aos outros.

| Pose | Quem usa | Situação | Estado |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d` | todos | em quase todo clipe | existe |
| `escuta` | Helena | as 57 pausas de participação | montar no rig: preset de olhar e boca |
| `pensar` | todos | dúvida antes de uma escolha (a02-p02, a03-p02, a04-p02, a05, a07-p02, a10-p02, a12-p02) | desenhar mão no queixo |
| `surpresa` | todos | algo dá errado ou muda (a02-p01, a02-p02, a03-p02, a06-p01, a07, a08, a09-p02, a10-p01, a12-p01, a13) | desenhar mãos abertas perto do rosto |
| `comemorar` | todos | resultado curto (a03, a04, a06, a08-p01, a09-p01, a10-p02, a11-p01, a13-p01, a14-p01) | desenhar braço erguido com punho fechado |
| `contar-dedos` | Helena | listas e contagens ditas em voz alta (a02-p01, a05-p01, a06, a10-p01, a13, a14-p02) | desenhar mão com dedos abertos um a um |
| `joinha-cima`, `joinha-baixo` | Helena | o resultado de uma condição (a04), de um pedido (a07-p02), do link sem sinal (a08-p01) e do que a máquina não percebe (a12-p01) | desenhar as duas mãos de polegar |
| `falando` | Dedé e Debinha, versão criança | a frase própria de cada um (Dedé: a01-p02, a02-p01, a03-p02, a10-p01, a11-p01, a12-p01, a14-p01; Debinha: a04-p01, a06-p01, a07-p02, a08-p01, a09-p01, a13-p01) | montar no rig da versão criança: as dez bocas acompanham a tomada da voz dele ou dela, e o corpo faz o gesto da frase; só articula a boca quem está falando. O Zappy usa a pose oficial `falando`, movida pelo Estúdio |

Expressões (`neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`): as peças existem (sobrancelhas, pálpebras, bocas); falta salvar cada combinação como predefinição no EdiSVG, para que a expressão não mude sozinha durante a fala.

## Cenários

Todos estão por desenhar. A Estação da Mata é uma base de pesquisa de madeira no meio da reserva, e quase toda aula acontece nela ou em volta dela, com a mesma paleta e o mesmo piso: a criança reconhece que está na mesma expedição a cada aula. As duas viagens de van e as aulas 12 a 14 saem da reserva, porque falam do trabalho e da escola.

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `sala-da-estacao` | a01, a07-p02, a08-p02, a09-p01, a10-p01, a11, a14-p01 | sala principal com o armário de escaninhos (três prateleiras A–C, quatro colunas 1–4), o mural de cortiça, a mesa grande, o computador com mouse e uma janela para o lago com garças. A fachada da estação, com a placa da folha e da lupa, é um quadro à parte para a abertura de a01-p01 |
| `van-da-expedicao` | a02-p01, a08-p01, a10-p02 | interior da van, com banco de três lugares, telinha no encosto da frente e janela; na janela, a mata (a02), a serra (a08) e o pasto (a10) |
| `copa-das-arvores` | a02-p02 | quatro plataformas de observação no alto das árvores, com as placas do tucano, do macaco, da preguiça e da coruja, e as pontes de corda; a vista de cima vira o grafo |
| `patio-da-estacao` | a03, a05, a09-p02 | pátio coberto com o telão de pano, a pilha de cadeiras dobráveis, a mesa do som e a bancada das lanternas |
| `beira-do-lago` | a04-p01 | deque de madeira com um banco, barco a remo amarrado e o lago |
| `varanda-da-estacao` | a04-p02 | varanda com o cabideiro (casaco, boné, capa de chuva) e o céu por cima da mata, em três estados: aberto, nublado parado e nublado com vento |
| `radio-da-estacao` | a06 | duas salas lado a lado, cada uma com um rádio de mesa; numa, a folha do T; na outra, a grade vazia |
| `jardim-da-estacao` | a07-p01 | jardim com flores e a borboleta azul |
| `mercado-da-cidade` | a12-p01 | caixa de mercado de hoje, com leitor de código de barras e telinha; a versão antiga, em sépia, com a máquina de somar, é um quadro à parte |
| `mata-com-torre` | a12-p02 | torre de vigia de madeira acima das árvores, clareira de decolagem e, na beira da reserva, a casinha com varal e quintal |
| `clareira-do-acampamento` | a13-p01 | clareira à noite, com barracas, fogueira apagada com pedras em volta, lanternas e um tronco para sentar |
| `cidade-tres-casas` | a13-p02 | mapa desenhado de uma cidade com três casas em bairros diferentes e outras casas apagadas em volta |
| `corredor-da-escola` | a14-p02 | corredor da escola com o mural vazio |

## Objetos e diagramas

Os objetos que também aparecem na atividade (o mapa da reserva em grade, a mochila, o mapa de trilhas com a base, o lago, a torre e o mirante, o viveiro com a cerca, a porta da irrigação, o alerta, os vasos e o robô da rega, a grade do símbolo da trilha, as peças do caminho do som, o tablet e o servidor, o cartaz da trilha, o mural com os avisos da ponte e a planilha de aves, a ficha de contagem, a caderneta, a câmera noturna, o caderno de registros e o boletim) seguem a forma das figuras dela (`packages/member-shell/src/components/activity-library/games/explorador/estacao-mata.tsx`), redesenhados no traço flat, e só aparecem no fundo do convite final, parados e sem resposta montada. Tudo abaixo está por desenhar, em SVG, no mesmo traço do elenco.

| Aula | Objetos |
| --- | --- |
| 1 | `placa-da-estacao`, `armario-de-escaninhos`, `letras-das-prateleiras`, `numeros-das-colunas`, `grade-desenhada`, `dedo-desenhado`, `poltronas-do-cinema`, `binoculo`, `armario-so-numeros`, `computador-da-estacao`, `ficha-do-binoculo`, `campo-codigo`, `campo-situacao`, `pilha-de-fichas`, `garcas-no-lago`, `mapa-da-reserva` |
| 2 | `van-da-expedicao`, `telinha-do-encosto`, `lista-de-musicas`, `capinhas-das-musicas`, `numeros-da-posicao`, `cartao-passarinho`, `copa-das-arvores`, `plataformas-com-placas`, `grafo-das-plataformas`, `ponte-de-corda`, `bolinha-do-trajeto`, `x-tracejado`, `mochila-da-expedicao`, `mapa-de-trilhas` |
| 3 | `telao-de-pano`, `cadeiras`, `arco-de-dentro`, `arco-de-fora`, `numero-doze`, `plateias-lado-a-lado`, `mesa-do-som`, `cadeira-tracejada`, `balao-olho`, `placa-de-pare`, `prateleira-de-livros`, `fileiras-de-tamanhos`, `viveiro` |
| 4 | `deque`, `barco-a-remo`, `colete-salva-vidas`, `banco-do-deque`, `cartao-colete`, `cartao-adulto`, `cartao-e`, `cartao-barco`, `quadro-de-combinacoes`, `cabideiro`, `casaco`, `bone`, `cartao-frio`, `cartao-chuva`, `cartao-ou`, `cartao-nao`, `tres-casos-ou`, `cartao-sol`, `cartao-vento`, `ceu-nublado`, `ceu-com-vento`, `porta-da-irrigacao`, `alerta-da-equipe` |
| 5 | `bancada-das-lanternas`, `lanterna`, `fila-de-lanternas`, `pote-de-pilhas`, `ciclo-da-lanterna`, `seta-circular`, `balanca-de-decisao`, `tablet-assistente`, `robozinho-de-palpites`, `balao-de-palpite`, `etiqueta-da-origem`, `vasos-da-estacao`, `robo-da-rega` |
| 6 | `radio-da-estacao`, `folha-com-t`, `numeros-no-ar`, `grade-tres-por-tres`, `legenda-um-zero`, `grade-da-debinha`, `pixel`, `par-de-casas`, `quatro-combinacoes`, `legenda-de-cores`, `recado-em-numeros`, `tampa-dos-cartoes`, `grade-do-simbolo` |
| 7 | `borboleta`, `tablet-da-estacao`, `tablet-por-dentro`, `camera`, `processador`, `armazenamento`, `tela-do-tablet`, `linha-pontilhada`, `computador-da-estacao`, `cartaz-da-borboleta`, `programa-de-desenho`, `camada-do-sistema`, `recepcao-da-estacao`, `impressora-da-sala`, `impressora-da-secretaria`, `ave-no-galho`, `pecas-do-som` |
| 8 | `icone-de-sinal`, `celular-da-musica`, `notas-musicais`, `servidor-remoto`, `gaveta-do-celular`, `endereco-e-casa`, `musica-nova`, `convite-do-sapo`, `projeto-em-camadas`, `imagem-exportada`, `borracha`, `bolo-e-receita`, `tablet-e-servidor`, `cartaz-da-trilha` |
| 9 | `mural-da-estacao`, `cartaz-claro`, `cartaz-contraste`, `sorvete`, `luva-e-garrafinha`, `tiras-de-contraste`, `versoes-do-cartaz`, `plateia-em-silhueta`, `controle`, `tela-descoberta`, `tela-pedido`, `molduras-numeradas`, `mesa-do-atelie` |
| 10 | `balao-de-mensagem`, `tres-perguntas`, `print-antigo`, `mensagens-encaminhadas`, `aviso-da-guarda`, `fontes-lado-a-lado`, `foto-do-pasto`, `balao-vazio`, `caderno-de-viagem` |
| 11 | `mesa-da-sala`, `cartaz-da-festa`, `ficha-do-sorvete`, `pergunta-para-que`, `pasta-com-cadeado`, `mural-vazio`, `foto-sem-dono`, `foto-do-tio`, `bilhete-de-autorizacao`, `desenho-da-debinha`, `silhuetas-dos-autores`, `tres-imagens`, `faixa-de-credito`, `icones-de-som` |
| 12 | `caixa-antigo`, `maquina-de-somar`, `caixa-com-leitor`, `codigo-de-barras`, `caixa-de-ovos`, `ovo-rachado`, `operadora-do-caixa`, `quadro-maquina-e-pessoa`, `torre-de-vigia`, `brigadista`, `drone`, `tela-do-drone`, `casinha-com-quintal`, `cartoes-vantagem-e-cuidado`, `manchete-vazia`, `caderneta-de-campo`, `camera-noturna` |
| 13 | `barracas`, `lanternas`, `tres-ferramentas`, `caderno-de-campo`, `tablet-sem-bateria`, `icones-das-condicoes`, `predio-da-cidade`, `tres-casas`, `foto-da-folha`, `cursor`, `documento-compartilhado`, `icones-de-permissao`, `icone-professora` |
| 14 | `album-da-reserva`, `pacotinhos`, `filtro-duas-perguntas`, `fila-de-figurinhas`, `numero-dois`, `mural-da-escola`, `rascunho-da-noticia`, `pegadas-repetidas`, `foto-do-visitante`, `tatu-desenhado`, `tres-conferencias`, `caderno-de-registros`, `boletim-da-estacao` |

Os objetos repetidos entre aulas são o mesmo desenho e aparecem na tabela só na primeira aula: `computador-da-estacao` (a01, a07, a08, a11), `pilha-de-fichas` (a01, a11), `mapa-da-reserva` (a01, a13), `van-da-expedicao` (a02, a08, a10), `telao-de-pano` (a03, a09), `tablet-da-estacao` (a07, a10), `tablet-assistente`, `robozinho-de-palpites`, `balao-de-palpite` e `etiqueta-da-origem` (a05, a10), `icone-de-sinal` (a08, a13), `mural-da-estacao` (a09, a10), `mesa-da-sala` (a11, a14) e `faixa-de-credito` (a11, a14).

Cuidados de desenho que vêm da pedagogia (o vídeo ensina noutro objeto; a atividade é a transferência):

- **Nunca as figuras nem os números da resposta.** O vídeo não usa a nascente, o abrigo, B3 nem C1 (usa o armário, B2 e C3); a mochila (usa a lista de músicas); a base, o lago, a torre e o mirante (usa as plataformas dos bichos); o canteiro de duas fileiras de três nem a cerca depois de 2 e 4 (usa a plateia de três por quatro e a fileira de três); sol, solo, vento e luz (usa colete, adulto, frio, chuva, sol e vento do boné); vasos (usa lanternas); o símbolo da trilha nem a legenda de areia, água, mata e sol (usa o T e branco, vermelho, azul e amarelo); o microfone e a caixa de som (usa a foto e a impressora); o mapa de ontem e de hoje (usa a música); o título da trilha (usa o convite do sapo); a ponte e as aves azuis (usa a trilha do lago e o pasto); a contagem de aves e a trilha sonora (usa o sorvete e o tucano); a caderneta e a câmera noturna (usa o caixa do mercado e o drone); o vale e o mapa das duas equipes (usa o acampamento e o roteiro da peça); o filtro das aves e o boletim da estação (usa as figurinhas e a notícia da gincana).
- O `diagrama` da camada do sistema (a07-p02) não tem caixa de som nem fones entre as peças: a saída de som é a resposta do segundo momento.
- Os `cartoes` 01 e 10 de a06-p02 ficam com a cor coberta no quadro da pergunta; a legenda do vídeo não é a da atividade.
- No `quadro-de-combinacoes` (a04-p01), o espaço novo leva só um ponto de interrogação: o número de combinações é a pergunta.
- Na `fila-de-lanternas` (a05-p01), nenhuma lanterna é destacada no quadro da pergunta sobre quando parar.
- O `balao-de-palpite` mostra um robozinho de palpites, nunca o Zappy nem a marca de um produto de inteligência artificial. A `etiqueta-da-origem` registra que a ideia veio do assistente e quem conferiu.
- Tudo o que parece dado pessoal é inventado e inerte: a `ficha-do-sorvete` tem os campos vazios; a `foto-do-visitante` e as pessoas da `tela-do-drone` têm desenho simples ou silhueta; nada na cena envia, publica ou pede dado de verdade.

## Montagem para edição

A entrega de Computação tem 14 MP4s. Cada um reúne os dois clipes da aula em ordem e vem com legenda externa e um ZIP editável. O pacote contém o EdiAula e as duas cenas EdiSVG. Preserve os dois arquivos de cena ao transferir a aula. O editor pode abrir o projeto, corrigir a animação e só depois exportar o vídeo. A vinheta e a música ficam para essa etapa.

Use as instruções de instalação e de importação das vozes no [Estúdio](../../../../../scripts/cursos/estudio/README.md). O código do curso é `computacao-construtor`. As gravações e os alinhamentos ficam no acervo privado. Não solicite outra gravação se a tomada estiver lá.

No PowerShell, a partir da raiz, revise o roteiro e a atividade da aula, depois execute uma aula por vez. Substitua o número em `$n`.

```powershell
$n = 1
$env:EDISVG_SOMENTE_CONSTRUTOR = '1'
$e = 'scripts/cursos/estudio'
python -B -X utf8 docs/aulas-interativas/construtor/conferir-producao.py
python -B -X utf8 "$e/revisar.py"
python -B -X utf8 "$e/estacao_mata.py" $n
bun "$e/producao.ts" montar computacao-construtor $n
bun "$e/conferir-dialogos.ts" computacao-construtor $n
```

Veja os quadros das duas partes e escute as trocas de locutor. Só avance quando a fala do personagem anterior terminar por inteiro, a nova voz entrar sozinha e a boca correta se mover. A direção do Zappy deixa uma folga acima do cabelo e desloca o personagem para o lado. Nas atividades do computador, compare também a última tela de cada parte com a missão jogada. Cada espera começa depois da instrução ou pergunta completa. As marcas de tempo manuais dependem do áudio identificado pelo SHA-256 na receita. Se a gravação mudar, confira o áudio de novo.

```powershell
bun "$e/unidade.ts" lote computacao-construtor $n
bun "$e/unidade.ts" unir computacao-construtor $n
```

O comando de união cria uma revisão em `Vídeos/Sistema Zero - Estudio SVG/Projetos/computacao-construtor/aula-N`. O arquivo `unidade.json` indica as partes, o quadro de corte e o ZIP dessa revisão. Para entregar, copie o MP4 e a legenda para `Construtor/Computação` com o mesmo nome, por exemplo `Construtor - Computacao - Aula 01 - O mapa da reserva.mp4` e `.pt-BR.vtt`. Deixe um só par por aula. Copie o ZIP para `Editaveis/computacao-construtor/computacao-construtor-aula-01.zip`. Confira a cópia que o editor vai receber.

```powershell
python -B -X utf8 "$e/conferir_entrega_construtor.py" $n
# Sem o número, verifica as 14 aulas e detecta arquivos extras.
python -B -X utf8 "$e/conferir_entrega_construtor.py"
Remove-Item Env:EDISVG_SOMENTE_CONSTRUTOR
```

O Estúdio reserva 1,5 segundo de cada lado do corte. A verificação mede o silêncio efetivo no MP4, a distância das legendas ao corte, o volume integrado e o pico real. Confira o som no arquivo final, sobretudo os fins de pergunta e o reencontro da voz da Helena com a imagem. A exportação para revisão mantém a trava de vídeo e o cadastro da plataforma intactos.
