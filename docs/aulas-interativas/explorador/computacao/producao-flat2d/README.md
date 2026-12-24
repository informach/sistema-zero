# O clube das invenções · Produção em flat 2D

Pasta de produção dos 32 vídeos do curso de Computação do Explorador (7 e 8 anos), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). A direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem Descobrir fazendo.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido na fonte |
| `aula-1.storyboard.md` … `aula-12.storyboard.md` | Os dois ou três clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 32 clipes, para montar no EdiSVG |
| [gerador/](gerador/) | Fonte das falas e das cenas (`dados.py`) e o `gerar.py`, que escreve roteiros, storyboards, `cenas.json`, manifestos e vozes |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, manifestos, vozes (`zappy_no_video.py`) e pausas (`pausas_no_video.py`) |

A fala manda e mora nos [roteiros](../roteiros/). O storyboard cita a fala exata e nunca a reescreve. A voz da professora está em [aulas-explorador.elevenlabs.txt](../vozes/aulas-explorador.elevenlabs.txt), as 32 partes na ordem dos manifestos, com as tags de voz e `[long pause]` entre elas. Os textos que o Zappy lê na atividade (história, pergunta, pistas, retomada, segunda instrução e retornos) ficam à parte, em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy; não entram no áudio da professora.

Para mudar uma fala ou uma cena, edite o [gerador/dados.py](gerador/dados.py) e rode, na raiz do repositório:

```bash
python docs/aulas-interativas/explorador/computacao/producao-flat2d/gerador/gerar.py
python docs/aulas-interativas/explorador/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A duração do storyboard é estimativa (cerca de 13 caracteres por segundo, mais as pausas); o tempo real vem do áudio. O curso tem perto de 32 minutos de vídeo, clipes entre 50 e 65 segundos; o primeiro (a01-p01), com a apresentação do curso, tem cerca de 90. A Helena grava o clipe inteiro, também as frases do Zappy, do Dedé e da Debinha; na montagem, o Estúdio troca cada uma pela tomada com a voz do personagem (`dialogos`).
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio, logo depois da frase âncora, com a boca em repouso. Na **pausa de descobrir**, a Helena fica em `escuta`, quem está em cena só pisca, olha ou pensa, e nada aponta para a resposta. Na **pausa de brincar** (`junto` no `cenas.json`, em dez clipes), a Helena e quem está em cena fazem o gesto com a criança: passos, contagem, joinha, pulo do sapo, dedo no botão, mão de pare. Nada se revela antes do fim da pausa. São 51 pausas nos 26 clipes, de 3 s (apontar, fazer o joinha) ou 4 s (pensar, falar em voz alta, fazer um gesto de corpo inteiro).
5. Conferir o último quadro com o `terminaEm`: ele sempre deixa a vez com a criança (lugar vazio, pergunta aberta ou escolha por fazer).
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. O Explorador começa a ler, mas a cena nunca depende da leitura: o texto que aparece é curto (até seis palavras, no mínimo 56 px), vem sempre ao lado de uma figura e a fala diz a mesma coisa. Os textos previstos são só estes: os números (1 a 4 da contagem, o 5 do bilhete, o visor do elevador e do micro-ondas), NÃO (a05-p02), ovos e dias (a09-p01), os nomes curtos das etiquetas (a10-p01), Parabéns, vovó! no programa de texto (a10-p03) e a palavra tartaruga na caixa de busca (a11-p01). Cor nunca é a única pista: verdadeiro e falso também mudam de forma (visto e x) e de gesto (joinha para cima e para baixo); entrada e saída mudam de sentido da seta. O Zappy entra em nove clipes e o Dedé e a Debinha falam em nove (ver Elenco).

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um (azul-marinho e tênis vermelho na linha do Dedé, rosa na da Debinha, azul-marinho nos professores). O Explorador usa o estágio criança do acervo, com o tronco e as pernas 8% mais longos e a cabeça do mesmo tamanho, para Dedé e Debinha parecerem um pouco mais velhos que na Faísca. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Id | Quem | Clipes | No acervo | Figurino neste curso |
| --- | --- | --- | --- | --- |
| `helena` | Professora do clube, voz de todos os clipes | 32 | Sim, [prototipos/helena.svg](../../../../../art/aulas/flat-2d/prototipos/helena.svg), importada no EdiSVG | Figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`), igual no curso inteiro. **Falta desenhar:** o crachá do clube (cordão azul-marinho com a plaquinha da lâmpada e da engrenagem), que ela usa em todos os clipes. |
| `dede-crianca` | Dedé, 7–8 anos; fala em a04-p01, a05-p02, a09-p01 e a11-p01 | 19 (a01-p01, a02-p01, a02-p02, a03-p02, a04-p01, a05-p01, a05-p02, a06-p02, a07-p01, a08-p01, a08-p03, a09-p01, a09-p02, a10-p01, a11-p01, a11-p03, a12-p01, a12-p02, a12-p03) | Sim, [prototipos/dede-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/dede-crianca.svg) | **Falta desenhar** o figurino do Explorador: moletom azul-marinho com a estrela no peito, calça jeans escura com a barra dobrada, tênis vermelho e óculos pretos. De cena: antena de papelão na cabeça na brincadeira de robô (a02) e chapéu de festa com a cara suja de bolo no aniversário (a09-p02, a12-p01). |
| `debinha-crianca` | Debinha, 7–8 anos; fala em a01-p02, a02-p01, a06-p01, a10-p01 e a12-p01 | 21 (a01-p02, a01-p03, a02-p01, a02-p02, a03-p01, a04-p01, a04-p02, a05-p03, a06-p01, a06-p02, a07-p02, a07-p03, a08-p02, a09-p02, a09-p03, a10-p01, a10-p02, a10-p03, a11-p02, a12-p01, a12-p03) | Sim, [prototipos/debinha-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/debinha-crianca.svg) | **Falta desenhar** o figurino do Explorador: blusa rosa de manga comprida, jardineira jeans, presilha rosa e tênis branco com cadarço rosa. De cena: avental rosa de oficina na prensa e no teatro de bolso (a03-p01, a06) e tiara de festa no aniversário (a09-p02, a12-p01). |
| `zappy` | Zappy, vaga-lume, arte oficial | 9 (a01-p01, a02-p02, a03-p02, a04-p02, a05-p01, a07-p01, a08-p02, a10-p02, a11-p02) | Sim, [prototipos/zappy.svg](../../../../../art/aulas/flat-2d/prototipos/zappy.svg) | Sem figurino. Poses oficiais (`saudacao`, `pensando`, `celebrando`, `dormindo`, `alivio`, `falando`). O Estúdio de aulas move a boca e as asas quando ele fala; o voo pede edição no EdiSVG. |

Helena entra no começo, sai ou fica pequena num canto quando o conteúdo precisa da tela (o chão visto de cima, a planta do clube, os detalhes) e volta em plano médio para o convite final de cada clipe. O Zappy descobre junto: faz a pergunta curta da criança ou tenta o engano comum da aula (jogar o plano fora, bater menos vezes, repetir os três passos, desenhar por cima do original, confiar no palpite que veio com certeza), e na aula 1 se apresenta na abertura do curso. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), a Helena responde pelo nome, ele nunca dá a resposta, fica longe do resultado e parado nas pausas. O Dedé e a Debinha dizem, em nove clipes, uma frase curta deles, de criança de 7 e 8 anos: o que querem, o que fazem ou uma aposta que a cena confere ([dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt), [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt)); no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa. Nos outros momentos a professora narra o que eles fazem e eles atuam. Antes de gravar o curso, ouvir um teste das duas vozes: se soar como adulto imitando criança, a frase volta para a narração da Helena. As regras estão no [contrato](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e em `zappy_no_video.py`. Em a12-p02 a própria Helena é o adulto de confiança que o Dedé chama. Nenhum outro adulto aparece no curso.

## Poses e expressões

O acervo já tem, nos três personagens: mão em repouso, mão de apresentar e mão de apontar (com lado anatômico), braço e antebraço articulados, olhos com pálpebra e pupila, sobrancelhas separadas e as dez bocas (`rest`, `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`, `L`, `SZ`). Com isso, `repouso`, `apresentar`, `apontar-e`, `apontar-d` e `escuta` (olhar para a câmera, boca `rest`, corpo parado) se montam no rig sem desenho novo. As poses abaixo são as mesmas da lista da Faísca: o desenho feito para um curso serve ao outro.

| Pose | Quem usa | Situação | Estado |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-e`, `apontar-d` | todos | em quase todo clipe | existe |
| `escuta` | Helena | as pausas de descobrir | montar no rig: preset de olhar e boca |
| `falando` | Dedé, Debinha e Zappy | as 18 frases com a própria voz (a fala de cada um, no `cenas.json`) | Dedé e Debinha: montar no rig com as dez bocas da versão criança, a boca dele ou dela mexe só na frase dele ou dela; Zappy: pose da arte oficial, a boca é movida pelo Estúdio de aulas |
| `saudacao` | Zappy | entra e sai na apresentação do curso (a01-p01) | existe na arte oficial |
| `pensar` | todos | dúvida antes de uma escolha (a02-p02, a04, a06-p02, a09, a10-p02, a10-p03, a11, a12-p01) | desenhar mão no queixo |
| `surpresa` | todos | o robô bate na parede, a caixa no caminho, a linha embaixo dos pés, o aviso no tablet | desenhar mãos abertas perto do rosto |
| `comemorar` | todos | resultado curto (a03-p01, a05-p01, a06-p01, a07-p01, a09, a10-p03, a11-p03, a12-p01) | desenhar braço erguido com punho fechado |
| `joinha-cima`, `joinha-baixo` | Helena e quem está em cena | verdadeiro e falso (a05) e o palpite da máquina (a11-p02), junto com a criança | desenhar as duas mãos de polegar |
| `apertar-no-ar` | Helena, Dedé | o dedo no botão do elevador (a08-p01), junto com a criança | desenhar indicador empurrando para a frente |
| `mao-pare` | Helena, Dedé | o combinado de proteção (a12-p02), junto com a criança | desenhar palma aberta para a câmera |
| `balancar-cabeca-nao` | Dedé | a recusa da foto (a12-p01) | montar no rig: rotação curta da cabeça, três vezes |
| `passinho` | Dedé, Debinha | o robô anda uma casa de cada vez (a02-p01) e a linha de giz (a04-p01) | montar no rig: um passo curto e volta |
| `pulo-com-a-mao` | Debinha | o pulo do sapo (a06-p01), junto com a criança | desenhar a mão em arco |
| `contar-dedos` | Debinha | os passos até a linha (a04-p02) | desenhar um a cinco dedos levantados |

Expressões (`neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`): as peças existem (sobrancelhas, pálpebras, bocas); falta salvar cada combinação como predefinição no EdiSVG, para que a expressão não mude sozinha durante a fala. Na aula 12 a Helena fala o combinado de proteção com `atencao`, calma e séria, nunca assustada.

## Cenários

Todos estão por desenhar. O clube das invenções é um lugar só, visto em cômodos diferentes, com a mesma paleta e o mesmo piso: a criança reconhece que está no mesmo clube a cada aula.

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `praca-da-feira` | a01-p01, a01-p03 | panorama da praça com rio e ponte, barraca da feira do outro lado, árvores, bancos, chafariz, passarinhos e canteiro de flores; a porta do clube com a placa da lâmpada e da engrenagem é um quadro à parte. A ponte, a barraca e a flor seguem a forma das figuras da atividade |
| `planta-do-clube` | a01-p02 | planta do clube vista de cima: porta, corredor, estante de livros, mesa, pia e vaso na janela |
| `chao-do-clube` | a02-p01, a02-p02 | chão de lajotas grandes em vista lateral e em vista de cima (três por três casas), com a cesta de bolas e a parede. A geometria é outra que a da atividade: a cesta fica duas casas para a frente e uma para o lado |
| `oficina-do-clube` | a03-p01, a03-p02 | bancada com prensa de manivela, rolo de papel e o robozinho de papelão |
| `patio-do-clube` | a04-p01, a04-p02 | pátio de cimento liso, largo o bastante para a linha de giz em três posições; os trilhos do trem com quatro estações são um quadro à parte para o convite de a04-p02 |
| `sala-do-clube` | a05-p01, a05-p02, a05-p03, a12-p02, a12-p03 | sala com cesta de vime no chão, cadeira, mesa baixa e porta ao fundo |
| `teatro-de-bolso` | a06-p01, a06-p02 | caixa de papelão com cortina vermelha que abre, palco com encaixe para fundos trocáveis |
| `mesa-do-computador` | a07-p01, a07-p03, a08-p03, a10-p02, a10-p03 | mesa com computador, teclado, mouse e caixa de som |
| `horta-do-clube` | a07-p02 | horta com alfaces e tomates; o ramo e o sabiá num galho servem também ao fundo do convite de a09-p02 |
| `hall-do-elevador` | a08-p01 | hall com elevador, painel com três botões e visor do andar |
| `cozinha-do-clube` | a08-p02, a09-p01 | bancada com micro-ondas e geladeira com ímãs |
| `sala-do-clube-em-festa` | a09-p02, a09-p03, a12-p01 | a `sala-do-clube` com bandeirinhas, balões e a mesa do bolo |
| `achados-e-perdidos` | a10-p01 | estante com a caixa de achados e perdidos |
| `cantinho-de-leitura` | a11-p01, a11-p02, a11-p03 | cantinho com tapete, almofadas, estante de livros e o computador do clube |

## Objetos e diagramas

Os objetos que também aparecem na atividade seguem a forma das figuras dela (`packages/member-shell/src/components/activity-library/games/explorador/aula-exp-computacao.tsx`), redesenhados no traço flat: a ponte, a barraca, a flor, o robô e a bandeira do tabuleiro, os trilhos do trem, a placa e a campainha só aparecem no fundo do convite, nunca com a resposta montada. Tudo abaixo está por desenhar, em SVG, no mesmo traço do elenco.

| Família | Objetos | Clipes |
| --- | --- | --- |
| Mapas | `porta-do-clube`, `porta-de-casa`, `panorama-da-praca`, `ponte`, `barraca`, `flor`, `chafariz`, `bilhete`, `bilhete-cheio`, `seta-tracejada`, `rua-com-padaria`, `planta-do-clube`, `corredor`, `estante-de-livros`, `pia`, `copo`, `caixa-de-brinquedos`, `carrinho`, `bicicleta`, `barco-de-brinquedo`, `pipa`, `cartao-roda`, `cartao-voa` | a01 |
| Comandos | `chao-quadriculado`, `antena-de-papelao`, `balao-anda`, `estrelinhas-de-tontura`, `seta-grande`, `cesta-de-bolas`, `caixa-de-brinquedos`, `fila-de-setas`, `lixeira-com-x`, `dedo-desenhado`, `tabuleiro-da-entrega` | a02 |
| Repetição | `prensa`, `robo-de-papelao`, `carimbo-sol-nuvem`, `faixa-quatro-pares`, `arco-do-par`, `marca-de-batida`, `pedido-nuvem-sol`, `faixas-de-tamanhos`, `carimbo-de-estrelinha`, `contador-de-batidas` | a03 |
| Condição de parada | `linha-de-giz`, `pegadas-numeradas`, `balao-ja-cheguei`, `duas-tentativas`, `pano`, `cartao-tres-passos`, `cartao-ja-cheguei`, `copo-com-marca`, `trilhos-do-trem` | a04 |
| Verdadeiro, falso e não | `lupa`, `cartao-verdadeiro`, `cartao-falso`, `cartao-nao`, `cesta`, `bola`, `cadeira`, `urso`, `frase-desenhada`, `interrogacao`, `balao-vermelho`, `balao-azul`, `cartao-nao-e-verdade` | a05 |
| Partes de uma cena | `teatro-de-bolso`, `sapo-de-papel`, `cartao-lugar`, `cartao-movimento`, `mochila`, `fundo-lagoa`, `fundo-neve`, `balao-sapo-dormindo`, `balao-sapo-patinando` | a06 |
| Aparelho e programa | `computador`, `teclado`, `mouse`, `caixa-de-som`, `tela-musica`, `tela-corrida`, `violao`, `tablet`, `horta`, `lente-da-camera`, `galeria-de-fotos`, `olho-ouvido-dedo`, `ondas-de-som`, `mesa-do-atelie`, `cartao-hardware`, `cartao-software`, `celular`, `mapa-do-onibus`, `caixa-do-mercado`, `leitor-de-listrinhas`, `historia-comprida` | a07 |
| Entrada e saída | `elevador`, `painel-de-botoes`, `visor-do-andar`, `linha-pontilhada`, `diagrama-entra-sai`, `placa-do-clube`, `micro-ondas`, `saquinho-de-pipoca`, `visor-do-micro-ondas`, `icone-olho`, `icone-ouvido`, `campainha`, `microfone`, `impressora` | a08 |
| Registros | `geladeira`, `bilhete-cinco`, `baloes-de-pensamento`, `etiqueta`, `ovos`, `calendario`, `bolo-com-velas`, `chapeu-de-festa`, `foto-do-bolo`, `notas-musicais`, `gravador`, `cartoes-foto-gravacao-numero`, `sabia`, `quadradinhos-da-foto`, `cartao-data` | a09 |
| Salvar e versões | `caixa-de-achados`, `garrafinhas-com-etiqueta`, `etiqueta-borboleta`, `pasta-com-miniaturas`, `desenho-gato`, `desenho-gato-com-chapeu`, `balao-de-pensamento`, `impressora`, `folha-copia`, `mensagem-parabens`, `desenho-bolo`, `onda-de-som`, `animacao-bolo`, `quatro-formatos`, `oculos` | a10 |
| Pesquisa e palpite | `tartaruga`, `caixa-de-busca`, `resultados-tartaruga`, `bolo-tartaruga`, `icone-prato`, `guia-de-animais`, `balao-de-palpite`, `pinguim-voando`, `palavras-figura`, `livro-de-animais`, `indice-com-figuras`, `pinguim-nadando`, `dois-navegadores`, `site-da-biologa`, `site-da-historia`, `casco` | a11 |
| Privacidade e segurança | `foto-dede-com-bolo`, `icone-grupo`, `seta-parada`, `balao-posso-mandar`, `pasta-com-cadeado`, `jogo-colorido`, `aviso-desenhado-endereco`, `cofre`, `icone-casinha`, `icone-cadeado`, `icone-camera`, `icone-escola`, `quadros-do-combinado`, `desenhos-da-debinha`, `botao-sair`, `janela-fechada`, `cartao-apelido` | a12 |

Cuidados de desenho que vêm da pedagogia (o vídeo ensina noutro objeto; a atividade é a transferência):

- **Nunca as figuras da resposta.** O vídeo não usa estrela e coração na prensa (usa sol e nuvem), robô e caixa na frase verdadeira (usa bola, cesta e urso), barco, mar, balão e céu no teatro (usa sapo, lagoa e neve), tecla, tela, botão e caixa de som na entrada e saída (usa elevador e micro-ondas), coelho na pesquisa (usa tartaruga e pinguim), nem estrela e sol nas etiquetas (a garrafinha da Debinha tem borboleta). As figuras da atividade só aparecem no convite final, paradas e sem resposta.
- O `chao-quadriculado` da aula 2 tem outra geometria que a do `tabuleiro-da-entrega`: nenhum trajeto é desenhado na cena e as setas ficam sempre numa fila fora do chão, como na atividade. O `tabuleiro-da-entrega` só aparece no último quadro de a02-p02, sem setas.
- A `faixa-quatro-pares` tem quatro pares (a atividade pede três) e o `pedido-nuvem-sol` tem dois pares começando pela nuvem; o `contador-de-batidas` fica vazio no último quadro.
- No `cartao-verdadeiro` e no `cartao-falso`, a forma (visto e x) e a posição do polegar dizem o valor, não só a cor.
- A `planta-do-clube` (a01-p02) troca o destino num lugar que não é a praça da atividade, e o bilhete novo termina com um espaço vazio.
- O `aviso-desenhado-endereco` é inerte: casinha com ponto de interrogação e moedas, sem texto, sem campo e sem botão. Nada na cena envia, fotografa ou pede dado de verdade. A `foto-dede-com-bolo` e o `icone-grupo` também não têm botão de enviar.
- O `balao-de-palpite` mostra um robozinho de palpites, nunca o Zappy nem a marca de um produto de inteligência artificial.
- A `etiqueta` de a09-p01 recebe a palavra ovos com o desenho do ovo ao lado; a troca para dias leva o calendário. A palavra nunca aparece sozinha.
