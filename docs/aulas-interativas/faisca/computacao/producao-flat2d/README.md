# O jardim das ideias · Produção em flat 2D

Na aula 1, consulte a [revisão de direção dos 22 momentos](aula-1.camera.json) junto com o [storyboard](aula-1.storyboard.md). O [guia de câmera](../../../../../scripts/cursos/estudio/CAMERA.md) mostra como gerar a comparação visual com o MP4 e repetir a conferência nas próximas aulas.

Pasta de produção dos 18 vídeos do curso de Computação da Faísca (5 e 6 anos), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). A direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem Descobrir fazendo.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido na fonte |
| `aula-1.storyboard.md` … `aula-9.storyboard.md` | Os dois clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 18 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, voz e manifestos |

A fala manda e mora nos [roteiros](../roteiros/). O storyboard cita a fala exata e nunca a reescreve. A voz da professora está em [aulas-faisca.elevenlabs.txt](../vozes/aulas-faisca.elevenlabs.txt), as 18 partes na ordem dos manifestos, com as tags de voz e `[long pause]` entre elas. Os textos que o Zappy lê na atividade (história, pergunta, pistas, retomada e retornos) ficam à parte, em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy; não entram no áudio da professora.

Depois de mudar uma fala, refaça as âncoras do storyboard e do `cenas.json` que a citam, atualize a história do momento no manifesto e o arquivo de voz, e rode, na raiz do repositório:

```bash
python docs/aulas-interativas/faisca/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A duração do storyboard é estimativa; o tempo real vem do áudio.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio, logo depois da frase âncora, com a imagem parada, a boca em repouso e quem fala em `escuta`. Nada se revela antes do fim da pausa.
5. Conferir o último quadro com o `terminaEm`: ele sempre deixa a vez com a criança (lugar vazio, pergunta aberta ou escolha por fazer).
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. Nenhum texto escrito na cena: a Faísca não lê. Os rótulos são figuras, ícones e o ponto de interrogação. Cor nunca é a única pista: aceso e apagado, parado e andando, cheio e vazio também mudam de forma ou de posição. O Zappy entra em nove clipes, sempre com função e longe do conteúdo (ver Elenco).

## Elenco

| Id | Quem | Clipes | No acervo | Figurino |
| --- | --- | --- | --- | --- |
| `helena` | Professora, voz de todos os clipes | 18 | Sim, [prototipos/helena.svg](../../../../../art/aulas/flat-2d/prototipos/helena.svg), importada no EdiSVG | Figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`). Igual em todo o curso. |
| `debinha-crianca` | Debinha, 5–6 anos; fala em a06-p01 e a07-p01 | a01-p01, a03-p01, a05-p01, a06-p01, a07-p01, a08-p01, a09-p01, a09-p02 | Sim, [prototipos/debinha-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/debinha-crianca.svg) | Vestido rosa com legging. **Falta desenhar:** pijama (a07-p01, hora de dormir). |
| `dede-crianca` | Dedé, 5–6 anos; fala em a03-p02, a08-p02 e a09-p01 | a01-p02, a03-p02, a06-p02, a07-p02, a08-p02, a09-p01 | Sim, [prototipos/dede-crianca.svg](../../../../../art/aulas/flat-2d/prototipos/dede-crianca.svg) | Camiseta azul-marinho com estrela, calça escura e tênis vermelho. **Falta desenhar:** bermuda e boné para o piquenique (a06-p02). |
| `zappy` | Zappy, vaga-lume, arte oficial | a01-p01, a01-p02, a02-p02, a03-p01, a04-p02, a05-p01, a06-p02, a07-p02, a08-p01, a09-p02 | Sim, [prototipos/zappy.svg](../../../../../art/aulas/flat-2d/prototipos/zappy.svg) | Sem figurino. Poses oficiais. O Estúdio de aulas move a boca e as asas quando ele fala; o voo pede edição no EdiSVG. |

O Zappy observa, tem uma dúvida curta ou se engana de um jeito que a criança desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), e a Helena responde pelo nome. Ele nunca dá a resposta e fica parado nas pausas. As regras estão no contrato e em `zappy_no_video.py`.

Helena entra no começo, sai ou fica pequena num canto quando o conteúdo precisa da tela (os tabuleiros das aulas 4 e 5 e os detalhes) e volta em plano médio para o convite final de cada clipe. Os personagens não falam: a professora narra o que eles fazem e eles atuam. Em a09-p02, a própria Helena é o adulto de confiança que chega ao lado da Debinha.

## Poses e expressões

O acervo já tem, nos três personagens: mão em repouso, mão de apresentar e mão de apontar (com lado anatômico), braço e antebraço articulados, olhos com pálpebra e pupila, sobrancelhas separadas e as dez bocas (`rest`, `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`, `L`, `SZ`). Com isso, `repouso`, `apresentar`, `apontar-e`, `apontar-d` e `escuta` (olhar para a câmera, boca `rest`, corpo parado) se montam no rig sem desenho novo.

| Pose | Quem usa | Situação | Estado |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-e`, `apontar-d` | todos | em quase todo clipe | existe |
| `escuta` | Helena | todas as pausas de participação (25) | montar no rig: preset de olhar e boca |
| `pensar` | todos | dúvida antes de uma escolha | desenhar mão no queixo |
| `surpresa` | todos | a torre cai, a pedra, o aviso | desenhar mãos abertas perto do rosto |
| `comemorar` | todos | resultado curto | desenhar braço erguido com punho fechado |
| `palma` | Helena, Debinha, Dedé | a01, gestos da fila | desenhar duas mãos juntas na frente do peito |
| `maos-ao-alto` | Helena, Debinha, Dedé | a01 e a02-p02 | desenhar os dois braços acima da cabeça |
| `bater-asas`, `pes-firmes` | Helena | a02-p02, aquecimento de quem voa | desenhar (braços abertos em dois quadros; pés juntos com braços colados) |
| `vestir-meia`, `calcar-tenis` | Helena | a03-p01, de mentirinha | desenhar (tronco inclinado, mãos na altura do pé) |
| `mao-pare`, `dedos-andando` | Helena | a06-p01, bonequinho do sinal | desenhar (palma para a câmera; dois dedos andando no ar) |
| `bracos-abertos`, `telhado` | Helena | a06-p02, sol e chuva | desenhar (braços abertos; mãos unidas sobre a cabeça) |
| `apertar-no-ar` | Helena | a07, interruptor e botão no ar | desenhar indicador empurrando para a frente |
| `joinha-cima`, `joinha-baixo` | Helena | a05-p02, previsão | desenhar as duas mãos de polegar |
| `balancar-cabeca-nao` | Debinha | a09-p01, recusa | montar no rig: rotação curta da cabeça, três vezes |
| `esticar` | Helena, Debinha | a09-p02, pausa | desenhar braços esticados acima, com dedos entrelaçados |

Expressões (`neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`): as peças existem (sobrancelhas, pálpebras, bocas); falta salvar cada combinação como predefinição no EdiSVG, para que a expressão não mude sozinha durante a fala.

## Cenários

| Id | Clipes | Estado |
| --- | --- | --- |
| `jardim-cordao` | a01-p01 | desenhar: jardim de dia com cordão entre dois postes e seis ganchos |
| `ceu-noturno-cordao` | a01-p02 | variação noturna do anterior (mesmo desenho, paleta de noite) |
| `jardim-casinhas` | a02-p01 | desenhar: duas casinhas iguais no gramado; prateleira com duas caixas para a analogia |
| `jardim-casinhas-alto-e-chao` | a02-p02 | variação: uma casinha num galho alto e outra no chão |
| `varanda-vaso` | a03-p01 | desenhar: varanda com vaso; o pé com meia e tênis é um detalhe à parte |
| `cozinha-bancada` | a03-p02 | desenhar: cozinha com bancada vazia |
| `jardim-tabuleiro-superior` | a04-p01, a04-p02, a05-p01, a05-p02 | desenhar: jardim visto de cima, 2 × 3 casinhas grandes, com a fila de setas embaixo. Mesma geometria da atividade: partida da abelha embaixo à esquerda e flor em cima no meio; partida da borboleta embaixo à direita e flor em cima à esquerda; pedra ao lado da abelha (a05-p01) ou acima da borboleta (a05-p02) |
| `porta-do-quintal` | a06-p01 | adaptar [porta-do-jardim.svg](../../../../../art/aulas/flat-2d/ilustracoes/porta-do-jardim.svg) com cabide e céu trocável; a calçada com o sinal de pedestre é um quadro à parte |
| `jardim-piquenique` | a06-p02 | desenhar: gramado com árvore à esquerda, casinha com telhado à direita, céu trocável (sol, nuvem, gotas) |
| `quarto-da-debinha` | a07-p01 | desenhar: quarto com cama, interruptor e lâmpada de teto, em dois estados (escuro e aceso) |
| `sala-caixinha-de-musica` | a07-p02 | desenhar: sala simples com mesinha |
| `mesa-de-desenho` | a08-p01 | desenhar: mesa com o tablet e o álbum aberto na tela |
| `corredor-da-escola` | a08-p02 | desenhar: cabides com mochilas e prateleira com caixas |
| `sala-de-brincar` | a09-p01 | desenhar: sala com porta ao fundo |
| `sala-com-janela` | a09-p02 | desenhar: sala com mesa e janela grande |

## Objetos e diagramas

Os objetos que também aparecem na atividade seguem a forma das figuras dela (`packages/member-shell/src/components/activity-library/games/explorador/computacao-figuras.tsx`), redesenhados no traço flat: a criança precisa reconhecer no Faça você a flor, a abelha, a lua, a estrela, a árvore, o peixe, a borboleta, o caracol, as setas, a pedra, o sol, a chuva, o guarda-chuva, o chapéu, a casinha, o gramado, o desenho de ligar (`Power`) e o sinal de mais. Tudo abaixo está por desenhar, em SVG, no mesmo traço do elenco.

| Família | Objetos | Clipes |
| --- | --- | --- |
| Padrões | `cordao-seis-lugares`, `flor`, `abelha`, `lua`, `estrela`, `arco-do-par`, `lugar-vazio`, `icone-palma`, `icone-maos-ao-alto` | a01 |
| Grupos | `prateleira-duas-caixas`, `carrinho`, `bloquinho`, `casinha`, `casinha-no-galho`, `casinha-no-chao`, `arvore`, `peixe-no-aquario`, `borboleta`, `caracol`, `cartao-passarinho`, `cartao-cachorro` | a02 |
| Sequências | `pe-meia-tenis`, `meia`, `tenis`, `vaso-com-flor`, `vaso-so-terra`, `interrogacao`, `copo-de-suco`, `bigode-de-suco`, `laranja-inteira`, `espremedor`, `bancada` | a03 |
| Caminhos | `tabuleiro-2x3`, `abelha-vista-de-cima`, `borboleta-vista-de-cima`, `flor-vista-de-cima`, `seta-lado`, `seta-cima`, `seta-outro-lado`, `fila-de-setas`, `pedra`, `sinal-de-parada`, `mapa-do-parque`, `balanco`, `torre-de-blocos`, `icone-joinha` | a04, a05 |
| Condições | `sinal-de-pedestre`, `bonequinho-parado`, `bonequinho-andando`, `cabide`, `guarda-chuva-fechado`, `chapeu`, `sol`, `nuvem`, `gotas`, `gramado-com-arvore`, `casinha-com-telhado`, `toalha`, `cesta`, `quadro-do-combinado` | a06 |
| Aparelhos | `interruptor`, `lampada-apagada`, `lampada-acesa`, `linha-de-ligacao`, `ursinho`, `cama`, `caixinha-de-musica`, `botao-ligar`, `botao-mais`, `notas-musicais`, `televisao-pequena`, `ventilador-pequeno`, `computador-pequeno` | a07 |
| Guardar e marcar | `tablet`, `desenho-flor`, `desenho-abelha`, `album`, `miniatura`, `miniaturas-variadas`, `cabides-com-mochilas`, `marca-sol`, `marca-peixe`, `marca-barquinho`, `prateleira`, `caixa-de-cartoes`, `caixas-marcadas` | a08 |
| Convivência e segurança | `folha-desenho-debinha`, `folha-desenho-dede`, `balao-pergunta`, `pasta`, `primos-ao-longe`, `tablet`, `aviso-desenhado-camera`, `janela`, `mesa` | a09 |

Cuidados de desenho que vêm da pedagogia:

- O `tabuleiro-2x3` é vista superior desenhada para isso, com casinhas grandes e a abelha e a borboleta vistas de cima. As setas ficam sempre fora do tabuleiro, numa fila embaixo, como na atividade; nenhum trajeto da resposta é desenhado nos clipes da aula 4 e da aula 5.
- O `sinal-de-pedestre` tem o bonequinho parado no quadro de cima e o andando no de baixo: a forma e a posição dizem o estado, não só a cor.
- O `aviso-desenhado-camera` é inerte: uma câmera com ponto de interrogação, sem texto, sem campo e sem botão de enviar. Nada na cena tira foto.
- `miniaturas-variadas` mistura desenhos de formas bem diferentes (casa, carro, sol, peixe) com a flor no meio, para que achar a flor seja possível só pelo desenho.
- As marcas das caixas no vídeo (barquinho, nuvem, bola) são diferentes das da atividade (lua, estrela): a criança escolhe a dela sem copiar a do Dedé.
