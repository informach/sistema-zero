# Estação Aberta · Produção em flat 2D

Pasta de produção dos 30 vídeos do curso de Computação do Arquiteto (13 e 14 anos), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). A direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem Laboratório de ideias, no degrau do meio: o Arquiteto integra componentes, compara soluções e revisa com critérios, então a cena mostra dois casos lado a lado, o cálculo ao lado do resultado e a hipótese ao lado do teste.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido na fonte, nos vídeos e na atividade |
| `aula-1.storyboard.md` … `aula-15.storyboard.md` | Os dois clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 30 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, voz, manifestos, atividade, elenco, pausas e do fecho de cada vídeo |
| [gerador/](gerador/README.md) | Fonte única das falas e das cenas e o gerador de tudo o que está acima |

A fala manda e mora nos [roteiros](../roteiros/), que são gerados a partir do [gerador](gerador/README.md). O storyboard cita a fala exata e nunca a reescreve. A voz da professora está em [aulas-arquiteto.elevenlabs.txt](../vozes/aulas-arquiteto.elevenlabs.txt), as 30 partes na ordem dos manifestos, com as tags de voz e `[long pause]` entre elas. Os textos que o Zappy lê na atividade (história, pedido, pistas, retomada e retornos) ficam à parte, em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy; não entram no áudio da professora.

A conferência roda na raiz do repositório:

```bash
python docs/aulas-interativas/arquiteto/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A duração do storyboard é estimativa (cerca de 13,5 caracteres por segundo, mais as pausas); o tempo real vem do áudio. O curso tem perto de 33 minutos e meio de vídeo, com clipes entre 63 e 69 segundos. Para 13 e 14 anos, a voz conversa de igual para igual, sem voz infantil, sem pressa e sem forçar gíria: acelerar a voz não resolve um clipe longo.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio, logo depois da frase âncora, com a imagem parada, a boca em repouso e a Helena em `escuta`. Nada se revela antes do fim da pausa. São 60 pausas nos 30 clipes: 3 s para apontar ou responder com o polegar (23), 4 s para dizer um número em voz alta ou mostrar uma divisão com os dedos (7), 5 s para explicar um porquê (7) e 6 s para as perguntas de duas partes, em que o estudante justifica e pensa num teste ou numa consequência (23). O tempo maior é próprio do Arquiteto: a pergunta pede critério, não só a resposta.
5. Conferir o último quadro com o `terminaEm`: ele sempre deixa a vez com o estudante (lugar vazio, pergunta aberta, comparação sem veredito ou a cena da atividade parada).
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. A cena é uma **bancada de projeto**: na sala de projetos, o objeto fica sempre à esquerda (área do objeto), o estado no meio (painel de estado) e a hipótese, a regra ou o critério à direita (quadro de hipótese), nas mesmas posições em todas as aulas; fora da sala, a mesma divisão aparece quando a cena vira esquema. O plano de comparação é a ferramenta principal: dois casos com o mesmo estado inicial e a mesma escala (as duas mochilas com o mesmo total, a faixa em ordem e a embaralhada, as duas barras de tempo, as duas cópias do horário, o número de pessoas e a proporção), e só o lado em discussão se mexe. A câmera fica parada durante a leitura de números, regras, esquemas e fluxos (as linhas marcadas com câmera parada), e nenhuma anotação cobre a informação usada para justificar uma previsão. O texto que aparece é curto (até seis palavras, no mínimo 56 px), vem sempre ao lado de uma figura ou de um ícone, e a fala diz a mesma coisa. Cor nunca é a única pista: estados têm ícone (cadeado aberto e fechado, pegadas lentas e rápidas), o que foi descartado fica esmaecido e com outra textura, regiões de acesso desigual têm textura própria, e certo e errado mudam de forma. O Zappy não aparece nem fala nos vídeos; o balão de resumo da aula 11 tem um ícone genérico de assistente e não é o Zappy nem a marca de nenhum produto.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. Este curso usa o estágio Arquiteto dos dois, que já está desenhado e importado no EdiSVG: proporção de 13 e 14 anos, mais perto da adulta sem antecipá-la, gestos de amplitude média e expressões contidas; o humor vem da situação. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Id | Quem | Clipes | No acervo | Figurino neste curso |
| --- | --- | --- | --- | --- |
| `helena` | Professora que acompanha a turma que organiza a feira na Estação Aberta, voz de todos os clipes | 30 | Sim, [prototipos/helena.svg](../../../../../art/aulas/flat-2d/prototipos/helena.svg), importada no EdiSVG | O figurino do acervo. **Falta desenhar:** o crachá da feira (cordão azul com a plaquinha da Estação Aberta), que ela usa nas cenas da escola; nas cenas de casa, da praça e do ponto de ônibus, em que ela aparece num canto como narradora, sem crachá. |
| `dede-arquiteto` | Dedé, 13–14 anos, sem voz própria | 22 (a01, a02, a03-p01, a04-p01, a05, a06, a07-p01, a08-p01, a09-p01, a10-p01, a11-p01, a12, a13-p01, a14, a15) | Sim, [prototipos/dede-arquiteto.svg](../../../../../art/aulas/flat-2d/prototipos/dede-arquiteto.svg) | Moletom azul-marinho com capuz, jeans e tênis vermelho, como no acervo. **Falta desenhar:** o fone de ouvido no pescoço no estúdio da rádio (a01-p01, a14-p01), o crachá da feira nas cenas da sala de projetos e o controle de videogame na mão (a05-p01). Na quadra (a11-p01, a12-p02), a bola é objeto de cena. |
| `debinha-arquiteto` | Debinha, 13–14 anos, sem voz própria | 19 (a01-p02, a02, a03-p02, a04-p02, a05, a06, a07-p02, a08-p02, a09, a10-p02, a11-p02, a13, a15) | Sim, [prototipos/debinha-arquiteto.svg](../../../../../art/aulas/flat-2d/prototipos/debinha-arquiteto.svg) | Cardigã rosa sobre blusa creme, jeans e tênis claro, como no acervo. **Falta desenhar:** a mochila nas costas no ponto de ônibus (a07-p02) e o crachá da feira nas cenas da sala de projetos. Em casa e na praça, sem crachá. |

Helena entra no começo, sai ou fica pequena num canto quando o conteúdo precisa da tela (os esquemas, as grades, as comparações) e volta em plano médio para o convite final de cada clipe. Dedé e Debinha não falam: a professora narra o que eles fazem e eles atuam, propondo, testando ou revendo uma decisão. A professora não chama nenhum dos dois pelo nome como interlocutor; ela conta a cena para quem assiste. Quando um dos dois erra (a mochila do Dedé, a pilha arrumada no olho, a estampa sem parada, o celular sem bloqueio, a versão impossível da fase), o erro é parte do método e ninguém ri de quem errou: o humor está na consequência (as flechas que viram 3, a ventoinha do notebook, a foto de careta no papel de parede, o Dedé caindo para trás na cadeira).

Figurantes, sem voz e com desenho simples, no mesmo traço, sempre em silhueta: os colegas da fila do show (a03-p02), a pessoa na rede da praça (a09-p02), o goleiro da foto (a12-p02), as turmas em grade (a13-p01), a prima da Debinha e a família dela (a13-p02), o primo do Dedé (a14-p02), o apresentador do vídeo patrocinado (a11-p02) e um adulto de confiança (a08). Nas aulas 8 a 12, ninguém tem rosto: o amigo da mensagem é um avatar genérico, as fotos são silhuetas, os balões de conversa são cinza e ilegíveis, e nenhuma marca, loja, jogo, rede social ou site real aparece.

## Poses e expressões

O acervo já tem, nos três personagens: mão em repouso, mão de apresentar e mão de apontar (com lado anatômico), braço e antebraço articulados, olhos com pálpebra e pupila, sobrancelhas separadas e as dez bocas (`rest`, `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`, `L`, `SZ`). Com isso, `repouso`, `apresentar`, `apontar-d` e `escuta` (olhar para a câmera, boca `rest`, corpo parado) se montam no rig sem desenho novo. As poses abaixo são as mesmas das listas da Faísca ao Inventor; para a Helena, o desenho feito para um curso serve aos outros, e para a dupla falta a versão no estágio Arquiteto, com mãos e gestos na proporção de 13 e 14 anos.

| Pose | Quem usa | Situação | Estado |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d` | todos | em quase todo clipe | existe |
| `escuta` | Helena | as 60 pausas de participação | montar no rig: preset de olhar e boca |
| `pensar` | Dedé e Debinha | durante as pausas e diante de uma decisão (os 30 clipes) | desenhar mão no queixo, no estágio Arquiteto |
| `surpresa` | Dedé e Debinha | algo dá errado ou muda (a01-p02, a02-p02, a03-p01, a05, a06-p02, a07-p02, a08-p02, a09-p01, a10-p02, a12-p01, a14, a15-p02) | desenhar mãos abertas perto do rosto, com amplitude contida |
| `comemorar` | Dedé e Debinha | resultado curto (18 clipes) | desenhar braço erguido com punho fechado, contido, no estágio Arquiteto |
| `contar-dedos` | Helena | listas e contagens ditas em voz alta (23 clipes) | desenhar mão com dedos abertos um a um |
| `joinha-cima`, `joinha-baixo` | Helena | a resposta ao sinal com o polegar (sim: a05-p02, a07-p02, a09-p01, a10-p02; não: a08-p01, a09-p02, a12-p02, a14-p02) | desenhar a mão de polegar, para cima e para baixo |

Expressões (`neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`): as peças existem (sobrancelhas, pálpebras, bocas); falta salvar cada combinação como predefinição no EdiSVG, para que a expressão não mude sozinha durante a fala. Nesta faixa, a predefinição de cada expressão usa a versão contida: sobrancelha e boca se movem menos que no Inventor.

## Cenários

Todos estão por desenhar. A sala de projetos é a base do curso, com a mesma paleta (base azul e superfícies claras, magenta e violeta como acentos de trabalho, como pede a direção do Laboratório de ideias) e a mesma bancada em todas as aulas; as outras cenas são lugares da escola, de casa e do bairro, para que cada ideia venha de uma situação da vida de quem tem 13 e 14 anos.

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `sala-de-projetos` | a03-p01, a04-p01, a06, a09-p01, a13, a14-p02, a15 e a abertura de a01-p01 | sala de projetos com a bancada de três áreas fixas (área do objeto à esquerda, painel de estado no meio, quadro de hipótese à direita), notebooks, uma tela grande na parede e uma prateleira com a maquete da Estação Aberta, uma estação de trem antiga com a faixa da feira de ciência |
| `estudio-da-radio` | a01-p01, a14-p01 | estúdio pequeno da rádio da escola: mesa de som, microfone, notebook e um computador de playlist |
| `quarto-da-debinha` | a01-p02, a05-p01 | quarto com escrivaninha, computador com o jogo na tela e uma cadeira extra |
| `patio-da-escola` | a02, a05-p02 | pátio no intervalo, com bancos, mesas e a fila da cantina ao fundo |
| `corredor-da-escola` | a03-p02, a12-p01 | corredor que dobra uma esquina, com a porta do auditório numa ponta; a vista de cima da fila é um quadro à parte (a03-p02) |
| `sala-de-casa` | a04-p02, a07-p01, a08, a10, a11-p02 | sala de casa com sofá, estante e o roteador piscando |
| `ponto-de-onibus` | a07-p02 | ponto de ônibus em frente à escola, com banco, placa e um ônibus passando |
| `praca-do-bairro` | a09-p02 | praça com bancos, uma placa de wi-fi grátis e pessoas em silhueta |
| `quadra-da-escola` | a11-p01, a12-p02 | quadra coberta com arquibancada baixa |

## Objetos e diagramas

Os objetos que também aparecem na atividade (a lista dos postos, a bandeja de crachás, a árvore de luz e as fileiras do palco, o totem e o mapa da feira, a catraca, os balcões e o estoque, o celular do visitante e o mapa, o convite com anexo e o computador da feira, o aparelho e o relatório, os termos dos lembretes, o resumo da consulta e o vídeo da catraca, o aviso e a página da feira, os bairros e a inscrição, o painel de avisos e a fila do atendimento, o mapa da Estação com a oficina, o painel solar e o palco) seguem a forma das figuras dela (`packages/member-shell/src/components/activity-library/games/explorador/estacao-painel.tsx` e `estacao-resgate.tsx`), redesenhados no traço flat, e só aparecem no fundo do convite final, parados e sem resposta montada. Tudo abaixo está por desenhar, em SVG, no mesmo traço do elenco.

| Aula | Objetos |
| --- | --- |
| 1 | `maquete-da-estacao`, `mesa-de-som`, `lista-de-musicas`, `duracoes`, `seta-de-leitura`, `regra-ate-tres`, `playlist-do-intervalo`, `regra-menos-de-tres`, `lista-dos-postos`, `tela-do-jogo`, `mochila-do-jogo`, `posicoes-da-mochila`, `bau-com-macas`, `escrita-na-posicao-2`, `escrita-na-posicao-3`, `antes-e-depois`, `total-da-mochila` |
| 2 | `figurinhas`, `pilha-de-figurinhas`, `fila-pronta`, `fila-do-dede`, `seta-de-selecao`, `figurinha-sete`, `figurinha-quinze`, `bandeja-de-crachas`, `reta-de-1-a-100`, `chutes-do-dede`, `chute-cinquenta`, `metade-descartada`, `dois-meios`, `chute-vinte-e-cinco`, `numeros-embaralhados` |
| 3 | `bancada-tres-areas`, `estampa-da-camiseta`, `regra-do-triangulo`, `triangulo-nivel-dois`, `triangulos-do-nivel-um`, `notebook-do-dede`, `aviso-de-seguranca`, `mesmo-nivel`, `arvore-de-luz`, `fila-do-show`, `colegas-na-fila`, `balao-da-pergunta`, `primeiro-da-fila`, `numeros-de-volta`, `pilha-de-perguntas`, `repassar-sem-somar`, `fileiras-do-palco` |
| 4 | `celular-do-dede`, `chat-de-suporte`, `pergunta-pagamento`, `pergunta-trava`, `destinos-do-suporte`, `arvore-de-decisao`, `caminho-do-dede`, `totem-da-feira`, `celular-da-debinha`, `mapa-do-bairro`, `ponto-casa`, `ponto-terminal`, `ponto-praca`, `ponto-padaria`, `ponto-cinema`, `ligacoes-do-bairro`, `vizinhos-da-casa`, `rua-fechada`, `mapa-da-feira` |
| 5 | `guarda-do-castelo`, `caixa-patrulhando`, `caixa-perseguindo`, `seta-ve-o-jogador`, `seta-perde-de-vista`, `seta-a-mais`, `catraca-da-feira`, `caixa-bloqueado`, `caixa-desbloqueado`, `seta-da-digital`, `seta-do-botao`, `papel-de-parede-careta`, `seta-do-tempo`, `relogio-sem-uso` |
| 6 | `urnas-do-gremio`, `barra-de-tempo-sozinha`, `barras-de-tempo-lado-a-lado`, `subtotais`, `urna-contada-duas-vezes`, `balcoes-da-feira`, `planilha-do-placar`, `leitura-do-dede`, `leitura-da-debinha`, `gravacao-treze`, `gravacao-quinze`, `linha-do-tempo-das-operacoes`, `placar-certo`, `estoque-dos-balcoes` |
| 7 | `video-na-tela`, `roteador-de-casa`, `provedor`, `redes-do-meio`, `servidor-do-video`, `bolinha-do-pedido`, `ligacao-caida`, `celular-do-visitante`, `print-do-horario`, `app-da-empresa`, `servidor-da-empresa`, `wifi-da-escola`, `dados-moveis`, `datas-das-copias` |
| 8 | `mensagem-do-amigo`, `arquivo-do-mod`, `tres-sinais`, `disfarce-do-programa`, `arquivo-fechado`, `outro-canal`, `convite-com-anexo`, `tablet-da-debinha`, `app-de-papel-de-parede`, `pagina-inicial-trocada`, `anuncios-pulando`, `duas-explicacoes`, `frase-do-que-viu`, `frase-do-palpite`, `adulto-que-cuida`, `computador-da-feira` |
| 9 | `pen-drive`, `pasta-disfarcada`, `dados-embaralhados`, `chave-do-sistema`, `celular-desbloqueado-na-mesa`, `aparelho-da-feira`, `wifi-da-praca`, `cadeado-do-endereco`, `caminho-embaralhado`, `pessoa-na-mesma-rede`, `site-do-jogo`, `site-falso`, `grupo-errado`, `relatorio-da-feira` |
| 10 | `app-de-quiz`, `pedido-camera`, `pedido-localizacao`, `pedido-contatos`, `rotina-no-mapa`, `contatos-expostos`, `sorteio-do-fone`, `campos-do-cadastro`, `termos-rolando`, `frase-dos-parceiros`, `tres-perguntas`, `calendario-sem-fim`, `termos-dos-lembretes` |
| 11 | `enquete-do-time`, `votos-do-time`, `balao-de-resumo`, `conta-certa`, `time-e-escola`, `resumo-da-consulta`, `video-do-fone`, `marca-de-publi`, `link-de-compra`, `tres-perguntas-da-medida`, `comentarios-elogiando`, `teste-da-bateria`, `video-da-catraca` |
| 12 | `print-sem-data`, `grupo-da-turma`, `grupo-da-familia`, `canal-oficial`, `cadeia-de-reenvios`, `aviso-da-feira`, `cartaz-do-campeonato`, `foto-do-goleiro`, `desenho-do-ilustrador`, `escudo-do-dede`, `alcance-da-autorizacao`, `credito-e-autorizacao`, `ficha-de-credito`, `pagina-da-feira` |
| 13 | `notebooks-para-emprestar`, `turma-a`, `turma-b`, `barras-de-pessoas`, `barras-de-proporcao`, `criterio`, `mapa-dos-bairros`, `inscricao-por-video`, `casa-com-wifi`, `celular-da-prima`, `plano-de-dados`, `video-pesado`, `mapa-do-acesso`, `balcao-de-inscricao` |
| 14 | `computador-da-radio`, `playlist-automatica`, `potencia-cinquenta`, `barra-de-24-horas`, `barra-de-2-horas`, `bandas-da-escola`, `quem-escolhe`, `painel-de-avisos`, `primo-entregador`, `sistema-de-escala`, `tempo-medio`, `pausas-cortadas`, `botao-de-contestar`, `duas-medidas`, `fila-dos-atendentes` |
| 15 | `tela-do-jogo-do-patinete`, `mapa-do-patinete`, `barra-de-carga`, `rota-direta`, `rota-da-tomada`, `portao-do-podio`, `trofeu`, `chegada-sem-trofeu`, `mapa-da-estacao`, `versao-do-dede`, `tomada-que-devolve`, `ficha-de-registro`, `manual-do-jogo` |

Os objetos repetidos entre aulas são o mesmo desenho e aparecem na tabela só na primeira aula: `bancada-tres-areas` (a03, a04, a06, a09, a13, a14, a15), `celular-do-dede` (a04, a05, a07, a08, a10, a11, a12), `celular-da-debinha` (a04, a07, a09, a10, a11), `tela-do-jogo` (a01, a05), `mapa-da-feira` (a04, a07, a10). O jogo do patinete das duas partes da aula 15 é o mesmo, com o mesmo mapa e a mesma barra de carga.

Cuidados de desenho que vêm da pedagogia (o vídeo ensina noutro objeto; a atividade é a transferência):

- **Nunca as figuras nem os números da resposta.** O vídeo não usa os postos A a D nem os kits 4, 1, 3 e 2 (usa a playlist de 4, 3, 5 e 2 minutos e a mochila do jogo); os crachás 24, 12, 6, 39 e 18 (usa as figurinhas 31, 7, 22 e 15 e o número de 1 a 100); a árvore de luz de duas pontas nem as fileiras 4, 3, 2 e 1 (usa a estampa de três cantos e a fila do show); o totem, o pátio, o estúdio e a bancada nem o mapa da Entrada ao Palco (usa o atendimento do jogo e o bairro da Debinha); a catraca, o ingresso e o prazo (usa o guarda do jogo e o celular do Dedé); as caixas 2, 5, 4 e 1 nem o saldo 5 com retiradas de 2 e 1 (usa as seis urnas e o placar 10 com 3 e 5); o celular, a rede da feira, o provedor e o serviço do mapa nem a cópia e a réplica do mapa (usa o vídeo em casa e o horário do ônibus); o convite da equipe nem as janelas do computador da feira (usa o mod do amigo e o tablet da Debinha); a lista do aparelho e o relatório da escola (usa o pen drive, o celular e o site do jogo); o portão, o GPS e os lembretes (usa o quiz de personagem e o sorteio do fone); os 8 de 10 do clube nem a catraca patrocinada (usa a enquete do time e o fone gamer); o recorte da feira cancelada, a foto do visitante e o ícone da Lia (usa o print da escola fechada e o cartaz do campeonato); o Centro e o Vale nem os 2 MB (usa as turmas 8º A e 8º B e a inscrição por vídeo); o painel de 100 W, as 8 horas e os planos A e B (usa a rádio de 50 W e o aplicativo de entregas); a bateria, a Oficina, o Solar e o Palco (usa o patinete, a tomada, a secretaria e o pódio).
- Em a05-p01 o espaço da seta a mais fica vazio pulsando; em a05-p02, a seta do tempo não é desenhada: o espaço pulsa e o esquema riscado fica ao lado, sem veredito.
- Em a06-p02, a ordem certa das quatro operações nunca aparece; só a linha do tempo do que aconteceu.
- Em a08-p01 o outro canal é um espaço vazio; em a12-p02 a ficha de crédito fica vazia; em a14-p02 a barra de pausas fica vazia: são as perguntas.
- O `balao-de-resumo` mostra um assistente genérico, nunca o Zappy nem a marca de um produto de inteligência artificial.
- Tudo o que parece dado pessoal, conta ou marca é inventado e inerte: a `mensagem-do-amigo` não traz nome de jogo ou loja, nenhum arquivo, senha ou código aparece legível, as fotos são silhuetas sem rosto, os termos são linhas cinza com só os dois pedaços citados legíveis, os grupos de conversa têm balões ilegíveis, e nada na cena envia, publica ou pede dado de verdade.
