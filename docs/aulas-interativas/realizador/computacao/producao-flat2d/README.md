# Oficina do Bairro · Produção em flat 2D

Pasta de produção dos 30 vídeos do curso de Computação do Realizador (18 anos ou mais, adultos e EJA), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). A direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem **Entender para aplicar**: situação real, dado, decisão e aplicação, com personagem só quando ajuda. Cada vídeo parte de uma cena que um adulto reconhece (o ingresso no estádio, o currículo, a marmita confirmada antes de olhar a panela, a vaquinha do futebol, o golpe do número novo, a lotérica no dia de pagamento, a conta de luz resumida pela inteligência artificial, a atualização parada em 99 por cento, o portão da garagem, o grupo do trabalho), mostra o dado que decide, nomeia a ideia e passa a vez. A Oficina do Bairro, uma associação que conserta coisas da vizinhança e organiza inscrições, fica para a atividade e aparece no fundo do convite final de cada clipe.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido na fonte, nos vídeos e na atividade |
| [ALINHAMENTO.md](ALINHAMENTO.md) | O que cada aula trabalha da BNCC Computação e do Guia de Perfis, com o alcance honesto para adultos |
| `aula-1.storyboard.md` … `aula-15.storyboard.md` | Os dois clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 30 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, voz, manifestos, atividade, elenco, Zappy, André e Débora, pausas e do fecho de cada vídeo |
| [gerador/](gerador/README.md) | Fonte única das falas e das cenas e o gerador de tudo o que está acima |
| [leituras.json](leituras.json) | A versão para leitura de cada parte, sem a voz do vídeo, usada pelas formações de pais e de educadores |

A fala manda e mora nos [roteiros](../roteiros/), que são gerados a partir do [gerador](gerador/README.md). O storyboard cita a fala exata e nunca a reescreve. A voz da professora está em [aulas-realizador.elevenlabs.txt](../vozes/aulas-realizador.elevenlabs.txt), as 30 partes na ordem dos manifestos, com as direções de voz da casa e `[long pause]` entre elas. As quatro falas do Zappy nos vídeos estão em [zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt), e as frases curtas do André e da Débora, em [andre-videos.elevenlabs.txt](../vozes/andre-videos.elevenlabs.txt) (cinco) e [debora-videos.elevenlabs.txt](../vozes/debora-videos.elevenlabs.txt) (cinco), uma por bloco. Os textos que o Zappy lê na atividade (história, pedido, pistas, retomada e retornos) ficam à parte, em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt); não entram no áudio da professora.

A conferência roda na raiz do repositório:

```bash
python docs/aulas-interativas/realizador/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A Helena grava o clipe inteiro, inclusive a frase do Zappy, do André ou da Débora, quando há; na montagem, a tomada de quem fala (gerada a partir de `zappy-videos`, `andre-videos` ou `debora-videos.elevenlabs.txt`) entra no lugar dessa frase, e a boca que mexe é a dele ou a dela. A voz do André e da Débora é de adulto jovem: ouvir um teste antes de gravar o curso; se soar artificial, a frase volta para a narração da Helena. A duração do storyboard é estimativa (cerca de 13,5 caracteres por segundo, mais as pausas); o tempo real vem do áudio. O curso tem perto de 35 minutos de vídeo, com clipes entre 65 e 76 segundos e a abertura do curso (a01-p01) com 114. A voz conversa de adulto para adulto, sem tom escolar e sem pressa: acelerar não resolve um clipe longo.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio, logo depois da pergunta e do pedido que a seguem (pensar e responder, dizer um número, apontar), com a imagem parada, a boca em repouso e a Helena em `escuta`. Nada se revela antes do fim da pausa, e o Zappy não se mexe. São 60 pausas nos 30 clipes: 4 s para a pergunta de aquecimento, que a Helena confirma em seguida (30), e 7 s para a pergunta de porquê, de teste ou de aplicação na vida da pessoa, que fica sem resposta e prepara a atividade (30). O tempo é maior que no Visionário porque o Guia não pede rapidez de resposta de adultos, e a abertura do curso diz que dá para pausar o vídeo quando a pessoa precisar de mais tempo.
5. Conferir o último quadro com o `terminaEm`: ele sempre deixa a vez com quem assiste (a cena da oficina parada na tela grande, com os números escondidos).
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. A cena é **um lugar real, depois o esquema**: o clipe abre no lugar da situação (a cozinha, a feira, a lotérica, o posto), com a Helena num canto como narradora, e vira esquema quando a ideia precisa da tela (a regra com entrada e saída, o caminho da rede, as barras na mesma escala, a grade de comparações, a ficha de correção). O plano de comparação é a ferramenta principal: dois casos com a mesma escala (o link e o arquivo, as doze promessas e as dez marmitas, os dois andares, a lista de dez e a de vinte, os dois aplicativos, o dia comum e o dia de pagamento, o resumo e a conta, a segunda e a sexta), e só o lado em discussão se mexe. A câmera fica parada durante a leitura de números, regras, tabelas, gráficos e esquemas (as linhas marcadas com câmera parada), e nenhuma anotação cobre a informação usada para responder. O texto que aparece é curto (até seis palavras, no mínimo 56 px), vem sempre ao lado de uma figura ou de um ícone, e a fala diz a mesma coisa. Cor nunca é a única pista: confirmado e aguarde têm formas diferentes (redondo e quadrado), o que foi descartado fica esmaecido e com textura de rascunho, certo e errado mudam de forma (círculo e xis), e o sinal de parar tem forma própria.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade e a função, com a cor-assinatura de cada um. No Realizador, o Dedé e a Debinha adultos são o **André** e a **Débora**, já desenhados e importados no EdiSVG; o curso não diz que eles são irmãos nem conta a infância deles, porque quem assiste não fez as outras faixas. Proporção adulta, gestos contidos, expressões discretas; o humor vem da situação, nunca de quem errou.

| Id | Quem | Clipes | No acervo | Figurino neste curso |
| --- | --- | --- | --- | --- |
| `helena` | Professora, voz de todos os clipes; acompanha a Oficina do Bairro | 30 | Sim, [prototipos/helena.svg](../../../../../art/aulas/flat-2d/prototipos/helena.svg) | O figurino do acervo. Nas cenas fora da oficina, ela aparece num canto como narradora. |
| `andre` | André, adulto: vende marmitas, faz feira, trabalha numa equipe e cuida das contas do próprio negócio. Fala em a01-p02, a02-p02, a04-p02, a05-p02 e a12-p01 | 11 (a01-p02, a02-p02, a04-p02, a05-p02, a06-p02, a10-p02, a11-p01, a12-p01, a13-p01, a13-p02, a15-p02) | Sim, [prototipos/andre.svg](../../../../../art/aulas/flat-2d/prototipos/andre.svg) | Camisa azul-marinho de manga dobrada, cinto, calça preta e tênis marinho, como no acervo. **Falta desenhar:** o avental e a touca de cozinha (a02-p02, a04-p02, a13-p02, a15-p02), o avental de feirante (a06-p02) e o crachá de trabalho no intervalo (a13-p01). |
| `debora` | Débora, adulta: procura emprego, mora num prédio, vai casar, é da diretoria da associação de moradores, trabalha à noite e na recepção do posto de saúde. Fala em a07-p02, a09-p01, a11-p02, a14-p01 e a15-p01 | 13 (a01-p02, a02-p01, a03-p02, a05-p01, a06-p01, a07-p02, a09-p01, a09-p02, a10-p01, a11-p02, a12-p02, a14-p01, a15-p01) | Sim, [prototipos/debora.svg](../../../../../art/aulas/flat-2d/prototipos/debora.svg) | Camisa rosa de manga dobrada, cinto fino, calça azul-marinho e sapatilha creme, como no acervo. **Falta desenhar:** a prancheta da associação (a03-p02), o uniforme do turno da noite (a12-p02), o crachá de recepcionista do posto (a15-p01) e as sacolas de compras (a11-p02). |
| `zappy` | Zappy, vaga-lume, arte oficial | 4 (a01-p01, a06-p01, a09-p02, a10-p02) | Sim, [prototipos/zappy.svg](../../../../../art/aulas/flat-2d/prototipos/zappy.svg) | Sem figurino. Poses oficiais (`saudacao`, `pensando`, `falando`). |

Helena entra no começo, fica num canto quando o conteúdo precisa da tela e volta em plano médio para o convite final de cada clipe, no balcão da Oficina do Bairro, com a cena da atividade parada na tela grande. O André e a Débora vivem as situações, e em dez clipes um dos dois diz uma frase curta com a própria voz, no máximo um clipe por aula e nunca no clipe do Zappy, na abertura nem na pausa: uma decisão apressada, um atalho tentador ou uma dúvida prática de adulto ("Confirmo logo, depois eu vejo se tem.", "Tem a foto do meu sobrinho, então posso fazer o Pix agora?", "Seis e seis é o mais justo, ninguém pode reclamar."), que a cena confere e que nunca é a resposta. A Helena não repete nem conta o que eles disseram; no resto, ela narra o que eles fazem. Quando um dos dois erra (salvar por cima, confirmar antes de conferir, mudar a linha errada, ficar com o aplicativo rápido, repassar a mensagem, desligar o sensor, mandar a planilha sem conferir, usar a foto da busca), o erro é parte do método e ninguém ri de quem errou. Nas aulas 3, 6, 8, 10 e 13, eles não falam: a cena não pedia, e o Guia pede personagem só quando ajuda.

**O Zappy** entra em quatro clipes, no máximo um por aula, como o contrato pede para 18 anos ou mais ("fica nas atividades; no vídeo, raramente"). No primeiro (a01-p01), ele se apresenta na abertura do curso: a Helena diz do que é o curso a partir do que um adulto já faz (marcar consulta pelo aplicativo, pagar com Pix, receber aviso no grupo da família), o Zappy diz "Eu pergunto o que dá vergonha de perguntar, combinado?", ela responde pelo nome ("Combinado, Zappy."), conta as três coisas do curso, cada uma num quadro sem número nem resposta, diz como as aulas funcionam e que dá para pausar o vídeo, e termina em "Vamos começar?". Nos outros três, ele diz em voz própria a ideia comum que a cena desfaz: os risquinhos do wi-fi como prova de internet (a06-p01), o texto bem escrito como prova de acerto (a09-p02) e o programa vigia que descobriria se outro travou (a10-p02). Ele fica num canto, longe do esquema e do resultado, nunca dá a resposta, nunca atua na pausa e não volta no convite final.

Figurantes, sem voz e com desenho simples, no mesmo traço, sempre sem rosto detalhado: os torcedores da fila (a01-p01), as pessoas do restaurante e da lotérica (a08), os passageiros da van (a03-p02), o grupo de caminhada (a07-p01), as pessoas da diretoria e da reunião virtual (a12-p02, a13), os clientes e a colega do grupo do trabalho (a13-p01) e as pessoas que esperam consulta (a15-p01). Nas aulas 4, 7, 9, 13 e 14, nenhum dado pessoal aparece: os comprovantes, as mensagens e os grupos são balões e cartões ilegíveis, o sobrinho é um desenho genérico, a figurinha do grupo do trabalho não tem rosto de ninguém, e nenhuma marca, banco, empresa, rede social, aplicativo ou órgão real aparece.

## Poses e expressões

O acervo já tem, nos três personagens humanos: mão em repouso, mão de apresentar e mão de apontar (com lado anatômico), braço e antebraço articulados, olhos com pálpebra e pupila, sobrancelhas separadas e as dez bocas. Com isso, `repouso`, `apresentar`, `apontar-d`, `apontar-e` e `escuta` (olhar para a câmera, boca em repouso, corpo parado) se montam no rig sem desenho novo. O que falta:

| Pose | Quem usa | Situação | Estado |
| --- | --- | --- | --- |
| `escuta` | Helena | as 60 pausas de participação | montar no rig: preset de olhar e boca |
| `pensar` | André, Débora e Helena | diante de uma decisão ou durante uma pausa (André em 8 clipes, Débora em 8, Helena em 3) | desenhar a mão no queixo na proporção adulta do André e da Débora; a da Helena já foi feita para as outras faixas |
| `surpresa` | André e Débora | algo dá errado ou muda (André em 5 clipes, Débora em 6) | desenhar mãos abertas perto do rosto, com amplitude contida |
| `falando` | André e Débora | a frase de cada um (cinco clipes cada, ver Elenco) | montar no rig: as dez bocas seguem a tomada de quem fala; o resto do corpo fica na pose de antes |
| `contar-dedos` | Helena | listas e números ditos em voz alta (17 clipes) | o desenho feito para as outras faixas serve |
| `joinha-baixo`, `joinha-cima` | Helena | a confirmação do aquecimento (15 e 4 clipes) | o desenho feito para as outras faixas serve |
| `palma`, `comemorar` | Helena | o combinado da pausa e o "Vamos começar?" da abertura (a01-p01) | o desenho feito para as outras faixas serve |

Expressões (`neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`): as peças existem; falta salvar cada combinação como predefinição no EdiSVG para o André e a Débora, na versão mais contida da família.

## Cenários

Todos estão por desenhar, menos o que já existir de outras faixas com o mesmo uso. O **balcão da Oficina do Bairro** é a base do curso: um balcão de atendimento de associação, ferramentas penduradas na parede, um mural com fichas de inscrição e uma agenda de turnos sem nomes legíveis, e uma tela grande ao fundo, onde a cena da atividade aparece parada no convite final de todos os clipes. As outras cenas são lugares da vida adulta, de bairro, sem luxo e sem marca:

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `entrada-do-estadio` | a01-p01 (e a abertura no balcão da oficina) | catraca de estádio com uma fila de torcedores sem rosto detalhado |
| `cozinha-da-debora` | a01-p02, a09-p01, a09-p02, a10-p01 | cozinha simples com mesa, notebook, geladeira com ímãs e um bilhete |
| `portaria-do-predio` | a02-p01 | portaria com calendário do salão de festas na parede e um balcão |
| `cozinha-das-marmitas` | a02-p02, a04-p02, a15-p02 | cozinha de produção caseira: fogão com panela grande, bancada com marmitas, notebook e caderno; no a15-p02, duas bancadas, uma com sol e outra com lua |
| `estacionamento-do-mercado` | a03-p01 | cancela e painel de vagas livres com duas linhas, térreo e subsolo |
| `sede-da-associacao` | a03-p02, a12-p02 | frente da sede da associação de moradores com uma van (a03-p02); por dentro, mesa de reunião e uma tela (a12-p02) |
| `campinho-do-bairro` | a04-p01 | campinho de terra ao fundo, com traves; em primeiro plano, o celular |
| `mesa-da-debora` | a05-p01 | mesa com caderno de convidados e uma pilha de convites |
| `onibus` | a05-p02 | banco de ônibus urbano, janela e barra de apoio |
| `sala-da-debora` | a06-p01 | sala com sofá, estante e roteador de luzes acesas |
| `feira-de-rua` | a06-p02 | duas barracas de feira lado a lado, toldo e maquininhas de cartão |
| `praca-da-caminhada` | a07-p01 | praça de manhã cedo com um grupo de caminhada ao fundo |
| `ponto-de-onibus` | a07-p02 | ponto de ônibus com cobertura e banco |
| `restaurante-por-quilo` | a08-p01 | balcão de comida, 25 cadeiras em fileiras e um caixa com caderno |
| `loterica` | a08-p02 | fachada de lotérica com um caixa, faixa de fila no chão e relógio |
| `sala-do-andre` | a10-p02, a11-p01 | sala com sofá, porta, janela e relógio de parede; no a11-p01, a planta em quadradinhos vista de cima |
| `garagem-do-predio` | a11-p02 | portão de garagem de correr com sensor perto do chão e calçada |
| `mesa-do-andre` | a12-p01 | mesa à noite com pilha de comprovantes, caderno e notebook |
| `intervalo-do-trabalho` | a13-p01 | canto de intervalo de trabalho, com banco e armários |
| `quarto-do-andre` | a13-p02 | quarto à noite com mesa de cabeceira e relógio; corte para a cozinha de manhã |
| `salao-da-igreja` | a14-p01 | salão com araras de roupa para o bazar e uma mesa com notebook |
| `grupos-do-bairro` | a14-p02 | um celular grande com três grupos de mensagens lado a lado |
| `posto-de-saude` | a15-p01 | recepção de posto de saúde com quadro de consultas de doze casinhas |

## Objetos e diagramas

Os objetos que também aparecem na atividade (o aviso e a agenda da oficina, as fichas de pedido, as salas de manhã e de tarde, a tabela de reservas, a lista de inscrições, os formulários, o aparelho e os cartões do caminho da rede, os balcões ligados ao serviço, a ficha de presença e a senha impressa, a sala com cadeiras, as agendas de chegada, o anúncio de formação, o aviso de vagas, o emissor de senhas e o verificador, a grade com o carrinho e a pista com a caixa, as dez fichas e o relógio, a reunião virtual, os três avisos noturnos, os três materiais do aviso e o áudio no grupo de inscritos) seguem a forma das figuras dela (`packages/member-shell/src/components/activity-library/games/explorador/oficina-painel.tsx`), redesenhados no traço flat, e só aparecem no fundo do convite final, virados ou com os números escondidos. Tudo abaixo está por desenhar, em SVG, no mesmo traço do elenco.

| Aula | Objetos |
| --- | --- |
| 1 | `telas-do-dia-a-dia`, `quadros-do-curso`, `botao-de-pausa`, `mural-da-oficina`, `catraca-do-estadio`, `celular-sem-sinal`, `link-e-copia`, `documentos-do-dia-a-dia`, `aviso-da-oficina`, `curriculo-em-dois-arquivos`, `anuncio-da-vaga`, `versoes-com-data`, `agenda-da-oficina` |
| 2 | `salao-de-festas`, `grupo-dos-moradores`, `aviso-organizar-melhor`, `entrada-regra-saida`, `fila-da-oficina`, `cozinha-das-marmitas`, `pedidos-no-celular`, `promessas-e-marmitas`, `etapas-do-atendimento` |
| 3 | `painel-de-vagas`, `regra-do-painel`, `dois-andares`, `turnos-da-oficina`, `van-da-excursao`, `regra-ate-16`, `casos-de-fronteira` |
| 4 | `vaquinha-no-grupo`, `planilha-de-comprovantes`, `consulta-filtro-contagem`, `tabela-de-reservas`, `planilha-de-clientes`, `codigo-do-cliente` |
| 5 | `lista-de-convidados`, `grade-de-comparacoes`, `passagem-unica`, `barras-de-custo`, `lista-da-oficina`, `formulario-no-celular`, `dois-aplicativos`, `tarefa-inteira` |
| 6 | `sala-da-debora`, `caminho-do-pedido`, `rede-da-oficina`, `barraca-da-feira`, `maquininhas`, `sistema-do-banco`, `caderno-de-pendencias` |
| 7 | `praca-da-caminhada`, `colunas-da-ficha`, `link-aberto`, `ficha-da-oficina`, `mensagem-do-sobrinho`, `foto-de-perfil`, `canal-independente` |
| 8 | `restaurante-por-quilo`, `caderno-do-caixa`, `ocupacao-hora-a-hora`, `grafico-da-ocupacao`, `sala-da-oficina`, `loterica`, `ritmo-do-caixa`, `chegadas-no-tempo`, `fila-da-loterica` |
| 9 | `mensagem-do-beneficio`, `fontes-oficiais`, `anuncio-da-oficina`, `resumo-e-conta`, `assistente-de-ia`, `credito-do-resumo` |
| 10 | `receita-e-celular`, `gerador-de-alarmes`, `relogio-do-celular`, `bilhete-na-geladeira`, `senhas-da-oficina`, `atualizacao-do-celular`, `limite-de-tempo`, `vigia-impossivel` |
| 11 | `sala-do-andre`, `planta-da-sala`, `fita-de-movimentos`, `carrinho-da-oficina`, `portao-da-garagem`, `sensor-do-portao`, `regra-do-sensor`, `lista-fixa` |
| 12 | `fechamento-do-mes`, `importacao-do-extrato`, `tempos-do-mes`, `registro-da-oficina`, `ata-da-associacao`, `permissao-do-documento`, `tres-combinados` |
| 13 | `grupo-do-trabalho`, `print-espalhado`, `resposta-que-protege`, `reuniao-da-oficina`, `quarto-do-andre`, `pedido-da-noite`, `regras-de-disponibilidade` |
| 14 | `cartaz-do-bazar`, `foto-da-busca`, `tres-licencas`, `aviso-da-oficina`, `folheto-da-vacinacao`, `endereco-errado`, `correcao-completa`, `leitor-de-tela` |
| 15 | `posto-de-saude`, `procura-por-turno`, `agenda-da-oficina`, `cozinha-das-marmitas`, `dois-cenarios`, `divisao-do-andre`, `ficha-de-apresentacao` |

A cozinha das marmitas é a mesma em a02-p02, a04-p02 e a15-p02, e a cozinha da Débora é a mesma nas aulas 1, 9 e 10. O balcão da Oficina e a tela grande são os mesmos em todos os convites finais.

Cuidados de desenho que vêm da pedagogia (o vídeo ensina noutro objeto; a atividade é a transferência):

- **Nunca as figuras nem os números da resposta.** O vídeo não usa o site e o PDF do aviso da oficina nem a agenda v1, v2 e v3 (usa o ingresso do estádio e o currículo da Débora); os pedidos A, B e C, as duas vagas e os quatro passos da confirmação (usa o salão de festas e as marmitas de feijoada); as salas de 6 e 4 lugares e o saldo maior ou igual a zero (usa o estacionamento de 30 e 18 vagas e a van de 16 lugares com a regra até 16); os códigos 31, 32 e 33 (usa a vaquinha com doze comprovantes e o cliente de código 7); as quatro e oito linhas e os aplicativos X e Y de 1 e 2 segundos (usa a lista de dez e vinte convidados e os aplicativos de 2 e 6 segundos); o roteador da associação e os dois balcões (usa o roteador da casa da Débora e as maquininhas da feira); a senha e o turno, e o código de verificação (usa a planilha da caminhada e o falso sobrinho); a sala com 4, 2, 5 e 3 pessoas e as chegadas de 4 e 4 ou 6 e 2 (usa o restaurante de 25 cadeiras e a lotérica com 80 pessoas); o anúncio de certificado e as 10 vagas para 8 lugares (usa a mensagem do benefício e a conta de luz do dia 10); as senhas 41 a 43 e o limite de 5 passos (usa os seis alarmes do remédio e a atualização em 99 por cento); a grade de 2 por 3 e a pista com três casas livres (usa a sala com o sofá e o portão da garagem); os registros de 40, 10 e 12 minutos (usa o fechamento do mês de uma hora, 5 e 15 minutos); os avisos das 20 h e o resumo das 7 h (usa os pedidos das 23 h); o ícone Banco de Iara e o horário de 9 para 10 h (usa a foto do bazar e o endereço de 120 para 210); as oito vagas para 5 e 3 pedidos e os cenários de 6 e 3 e 4 e 5 (usa as 12 consultas para 9 e 3 e a cozinha da segunda e da sexta).
- As figuras da oficina só aparecem no fundo do convite final, paradas e com os números escondidos.
- Os lugares vazios são as perguntas: os cartões virados dos documentos (a01-p01), a etiqueta de nome em branco (a01-p02), a caixa de regra com a nuvem (a02-p01), as quatro casas de etapa (a02-p02), as casas de teste da régua (a03-p02), a linha em branco da planilha (a12-p01), o balão vazio da mensagem de apoio (a13-p01), o quadro do sino (a13-p02), o balão vazio da correção (a14-p02), a linha do limite na ficha de apresentação (a15-p02).
- Tudo o que parece dado pessoal, conta ou marca é inventado e inerte: nenhum nome, valor, código de transação ou telefone é legível, o endereço da vacinação é de uma rua fictícia, o folheto não tem órgão real, e nada na cena envia, paga, publica ou pede dado de verdade.
