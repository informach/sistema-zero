# Pensamento computacional em família · Produção em flat 2D

Pasta de produção dos 42 vídeos próprios da formação de Computação para quem acompanha crianças e adolescentes (`computacao-realizador-responsaveis`), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md), linguagem **Entender para aplicar**: situação real, dado, decisão e aplicação. Nas aulas 1 a 15, a primeira parte reaproveita sem mudança os dois vídeos da [Computação do Realizador](../../../realizador/computacao/producao-flat2d/README.md); os vídeos desta pasta são a segunda parte (um com a Debinha, para crianças de 5 a 10 anos, e um com o Dedé, para adolescentes de 11 a 17). Nas aulas 16 a 21, os dois vídeos são desta pasta. O porquê está no [REVIEW](REVIEW.md).

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review da formação: a decisão sobre os vídeos, os achados e o que mudou, aula a aula |
| `aula-1.storyboard.md` … `aula-21.storyboard.md` | Os dois clipes próprios de cada aula, plano a plano, com âncoras na fala; nas aulas 1 a 15, o cabeçalho aponta os dois vídeos reaproveitados do Realizador |
| [cenas.json](cenas.json) | Contrato de cena dos 42 clipes, para montar no EdiSVG |
| [familia.json](familia.json) | A camada da família que o gerador das formações usa (Em família, situação para discutir, pista, proposta sem tela e a fala de cada clipe) |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, pausas, vozes, elenco, manifestos e catálogo |
| [gerador/](gerador/README.md) | Fonte única das falas, dos textos da família e das cenas, e o gerador de tudo o que está acima |

A fala manda e mora em [gerador/familia.py](gerador/familia.py). O storyboard cita a fala exata e nunca a reescreve. A voz da Helena está em [aulas-familia.elevenlabs.txt](../vozes/aulas-familia.elevenlabs.txt), as 42 falas na ordem das aulas, com as direções de voz da casa e `[long pause]` entre elas; as frases da Debinha (10) e do Dedé (7) estão em [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt), uma por bloco. O [roteiro de voz da formação](../roteiros/falas.txt) traz as mesmas falas sem as direções, com os ids que o Estúdio lê.

A conferência roda na raiz do repositório:

```bash
python docs/aulas-interativas/pais/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz da Helena e o tempo de cada caractere. A Helena grava o clipe inteiro, inclusive a frase da Debinha ou do Dedé, quando há; na montagem, a tomada de quem fala (gerada a partir de `debinha-videos` ou `dede-videos.elevenlabs.txt`) entra no lugar dessa frase, e a boca que mexe é a dela ou a dele. A voz da Debinha é de criança de 8 anos e a do Dedé, de adolescente de 12: ouvir um teste antes de gravar o curso; se soar como adulto imitando, a frase volta para a narração da Helena. A duração do storyboard é estimativa (cerca de 13,5 caracteres por segundo, mais as pausas): os clipes ficam entre 59 e 82 s, perto de 47 minutos no curso. A voz conversa de adulto para adulto, como mãe que conta o que fez em casa, sem tom escolar e sem pressa.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio logo depois da pergunta, com a imagem parada, a boca em repouso, a Helena em `escuta` e ninguém se mexendo. São duas por clipe: 4 s para a pergunta de aquecimento, que a Helena confirma em seguida, e 7 s para a pergunta sobre a casa de quem assiste, que fica sem resposta.
5. Conferir o último quadro com o `terminaEm`: o primeiro vídeo das aulas 1 a 15 termina com a Helena apontando o vídeo do Dedé; o primeiro das aulas 16 a 21 convida para a experiência; o segundo de todas as aulas passa a vez para a situação para discutir, sem mostrar nada dela.
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. A cena é **a casa da família, depois o esquema**: o clipe abre num cômodo, com a Helena dentro da cena como mãe ou num canto como narradora, e vira esquema só quando a ideia pede (o caminho de ida e volta, as duas versões lado a lado, a fila com horários). O plano de comparação é a ferramenta principal (o coração e o episódio baixado, a pilha e os números diferentes, a pilha de meias e os montinhos, o caminho decorado e o olhar a cada esquina). Câmera parada em contagem, comparação e leitura; texto curto, sempre ao lado de uma figura; cor nunca é a única pista.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa é de casa, com a cor-assinatura de cada um.

| Id | Quem | Clipes | Figurino neste curso |
| --- | --- | --- | --- |
| `helena` | Helena, a mãe, voz de todos os clipes. Conta o que fez em casa e o que aconteceu; não dá aula para os filhos | 42 | roupa de casa, com o azul-marinho como cor-assinatura |
| `julio` | Júlio, o pai, sem voz, só onde a fala o cita: a apresentação da família (a01-p01), o robô da brincadeira (a11-p01) e quem procura o presente pelo mapa (a17-p01) | 3 | roupa de casa |
| `debinha-crianca` | Debinha, 8 anos, representa quem tem de 5 a 10. Fala uma frase curta em 10 clipes (a01 a a04, a06, a07, a09, a10, a13 e a14, sempre o primeiro clipe da aula) | 21 | rosa, roupa de brincar |
| `dede-inventor` | Dedé, 12 anos, representa quem tem de 11 a 17. Fala uma frase curta em 7 clipes (a05-p02, a08-p02, a11-p02, a12-p02, a15-p02, a19-p02 e a20-p02) | 37 | azul-marinho e tênis vermelho; de pijama na fila do banheiro (a08-p02) e de mochila no caminho da escola (a11-p02) |

A Helena não repete nem conta o que a Debinha e o Dedé disseram. Quando um deles erra (a certeza do coração, salvar por cima, testar só com dez, o aplicativo rápido), o erro é parte da conversa e ninguém ri de quem errou. O Zappy não entra nestes clipes: ele já aparece na abertura e em três vídeos do Realizador que a pessoa vê na primeira parte.

Figurantes, sem voz, com desenho simples e sem rosto detalhado: a avó na tela da chamada (a06-p01, desenho simples, com a imagem congelada), a professora em silhueta (a13-p01), as pessoas do cinema (a18-p01). Colegas, amigos e quem zombou nunca aparecem com rosto; na aula 13, a gravação nunca é mostrada.

## Poses e expressões

As poses vêm do vocabulário do contrato (`repouso`, `apresentar`, `apontar-d`, `apontar-e`, `palma`, `escuta`, `pensar`, `contar-dedos`, `surpresa`, `comemorar`) e da pose `falando` da Debinha e do Dedé. O que falta desenhar ou montar:

| Pose | Quem usa | Estado |
| --- | --- | --- |
| `escuta` | Helena, nas 84 pausas | montar no rig: olhar para a câmera, boca em repouso |
| `falando` | Debinha (10 clipes) e Dedé (7) | montar no rig: as dez bocas seguem a tomada de quem fala; o corpo fica na pose anterior |
| `pensar`, `surpresa`, `comemorar`, `apontar-d` | Debinha criança e Dedé Inventor | conferir no acervo das faixas; o que faltar na proporção deles, desenhar |
| `pensar`, `comemorar`, `repouso` | Júlio | conferir no acervo; ele não tem poses de gesto ainda |

## Cenários

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `sala-da-familia` | 11 (a01-p01, a06-p01, a06-p02, a07-p01, a07-p02, a10-p01, a11-p01, a12-p01, a15-p01, a17-p01, a21-p02) | sala da casa: sofá, estante, mesa de centro, janela e a escrivaninha do Dedé num canto; tablet e notebook sem marca |
| `quarto-do-dede` | 15 (a01-p02, a02-p02, a03-p02, a04-p02, a05-p02, a09-p02, a10-p02, a12-p02, a13-p02, a14-p02, a15-p02, a19-p01, a19-p02, a20-p01, a20-p02) | quarto do Dedé: escrivaninha com notebook, cama, mochila e um pôster de futsal sem marca |
| `cozinha-da-familia` | 7 (a02-p01, a09-p01, a13-p01, a16-p01, a16-p02, a17-p02, a21-p01) | cozinha: mesa de refeições, geladeira com ímãs, fogão e pia |
| `quarto-da-debinha` | 5 (a03-p01, a04-p01, a08-p01, a14-p01, a18-p02) | quarto da Debinha: tapete, prateleira com brinquedos, cama e mesinha de desenho |
| `area-de-servico` | 1 (a05-p01) | área de serviço: varal e cesto de roupa |
| `corredor-do-banheiro` | 1 (a08-p02) | corredor com a porta do único banheiro da casa e um relógio na parede |
| `rua-do-bairro` | 1 (a11-p02) | calçada de bairro com esquinas, uma garagem com portão e a escola ao fundo |
| `cinema` | 1 (a18-p01) | sala de cinema com fileiras marcadas por letras e cadeiras por números, sem marca |

## Objetos por aula

Tudo por desenhar, em SVG, no mesmo traço do elenco. Os ids terminados em `-em-branco` são os lugares vazios da pergunta de 7 s.

| Aula | Objetos |
| --- | --- |
| 1 | `familia-no-sofa`, `dois-videos-por-idade`, `mochila-da-viagem`, `tablet-da-debinha`, `tablet-sem-internet`, `coracao-e-baixado`, `tres-cartoes-virados`, `video-do-aniversario`, `cena-cortada`, `salvar-por-cima`, `duas-versoes-com-nome`, `etiqueta-em-branco` |
| 2 | `tablet-disputado`, `fichas-na-geladeira`, `ficha-de-quem-espera`, `briga-em-branco`, `sala-do-jogo`, `convites-confirmados`, `lugares-e-confirmados`, `etapas-do-combinado`, `etapa-em-branco` |
| 3 | `lojinha-de-adesivos`, `tampinhas-do-ensaio`, `uma-tampinha-dois-pedidos`, `regra-com-espera`, `brincadeira-em-branco`, `jogo-da-ponte`, `teste-com-dez`, `tres-e-quatro`, `beirada-em-branco` |
| 4 | `pilha-de-figurinhas`, `numero-atras`, `figurinhas-repetidas`, `numeros-diferentes`, `colecao-em-branco`, `planilha-dos-uniformes`, `ordenar-por-tamanho`, `quinta-linha`, `camisa-dez`, `codigo-em-branco` |
| 5 | `cesta-de-meias`, `procura-na-pilha`, `montinhos-por-cor`, `dois-jeitos`, `tarefa-em-branco`, `dois-aplicativos`, `teste-de-dez-segundos`, `o-que-sobra`, `tarefa-inteira`, `teste-em-branco` |
| 6 | `chamada-com-a-avo`, `caminho-de-ida-e-volta`, `desenho-no-tablet`, `trechos-do-caminho`, `caminho-em-branco`, `partida-interrompida`, `videogame-novo`, `testes-dos-trechos`, `servico-fora-do-ar`, `compra-em-branco` |
| 7 | `tela-de-cadastro`, `campo-por-campo`, `campo-da-escola`, `perfil-com-apelido`, `dado-em-branco`, `oferta-no-chat`, `relogio-da-pressa`, `pagina-oficial`, `frase-de-parar`, `frase-em-branco` |
| 8 | `lojinha-de-bonecas`, `quatro-banquinhos`, `fim-da-brincadeira`, `risquinhos-na-ordem`, `fim-e-pico`, `relogio-do-fim-do-dia`, `porta-do-banheiro`, `relogio-da-manha`, `fila-dos-horarios`, `fila-das-sete`, `duas-hipoteses`, `fila-em-branco` |
| 9 | `celular-com-audio`, `pergunta-de-quem-decide`, `aviso-da-escola`, `audio-e-aviso`, `balao-de-noticia-vazio`, `resumo-no-notebook`, `livro-da-turma`, `inverno-e-verao`, `frase-marcada`, `texto-mais-provavel`, `credito-da-ajuda`, `trabalho-em-branco` |
| 10 | `tela-de-carregando`, `contagem-ate-cem`, `barrinha-parada`, `limite-de-espera`, `jogo-abriu-no-82`, `ampulheta-vazia`, `gerador-de-desafios`, `lista-no-papel`, `regra-e-papel`, `lista-repetida`, `teste-de-repeticao`, `tarefa-em-branco` |
| 11 | `comandos-do-robo`, `cadeira-no-caminho`, `mesma-lista-e-cadeira`, `sala-em-quadradinhos`, `dois-caminhos`, `caminho-em-branco`, `caminho-da-escola`, `lista-decorada`, `garagem-com-carro`, `lista-e-conferencia`, `mapa-com-pontos`, `mapa-em-branco` |
| 12 | `quadrinhos-a-quatro-maos`, `papeis-combinados`, `um-faz-tudo-e-dois-decidem`, `marca-no-ultimo-quadro`, `cadeira-vazia-de-quem-olha`, `video-com-legenda`, `relogio-de-um-minuto`, `apelidos-errados`, `automatico-e-conferido`, `cinco-minutos`, `tarefa-automatica-em-branco` |
| 13 | `mesa-depois-do-jantar`, `escuta-sem-pressa`, `gravacao-fechada`, `espalhar-e-proteger`, `perto-da-colega`, `adulto-de-confianca`, `celular-de-madrugada`, `relogio-da-meia-noite`, `mensagem-das-onze`, `silenciar-e-avisar`, `caminho-da-urgencia`, `sono-e-disponibilidade`, `horario-em-branco` |
| 14 | `convite-de-aniversario`, `busca-de-imagens`, `pagina-sem-licenca`, `busca-e-autoria`, `unicornio-da-debinha`, `convite-em-branco`, `grupo-do-time`, `horario-nove-e-dez`, `mensagem-apagada`, `apagar-e-corrigir`, `correcao-em-texto`, `balao-de-correcao-vazio` |
| 15 | `computador-das-licoes`, `uma-hora-para-cada`, `agenda-de-licoes`, `troca-de-horas`, `divisao-em-branco`, `plano-da-semana`, `semana-de-provas`, `semana-com-treino`, `dois-testes-lado-a-lado`, `plano-em-branco` |
| 16 | `idade-cinco-seis`, `fila-de-talheres`, `lugar-do-proximo-talher`, `pedaco-que-volta`, `gestos-e-objetos`, `passos-de-guardar`, `rotina-em-branco`, `mostrar-passar-esperar`, `batida-e-estalo`, `maos-conduzidas`, `pedaco-devagar`, `brincadeira-em-branco` |
| 17 | `presente-escondido`, `mapa-da-sala`, `mapa-sem-porta`, `porta-e-caminho`, `modelo-e-tarefa`, `desenho-em-branco`, `mapa-da-cozinha`, `seta-que-faltava`, `pergunta-da-mae`, `decisao-do-mapa`, `pergunta-em-branco` |
| 18 | `ingresso-do-cinema`, `setima-fileira`, `duas-pistas`, `ordem-trocada`, `mesma-ideia-em-tres`, `lugar-em-branco`, `batalha-naval-no-papel`, `folha-amassada`, `pausa-oferecida`, `regua-de-apoio`, `apoio-em-branco` |
| 19 | `placar-do-time`, `camisa-e-gols`, `soma-das-camisas`, `identificar-e-calcular`, `dado-em-branco`, `planilha-por-tras`, `colegas-de-verdade`, `jogadores-inventados`, `projeto-em-branco` |
| 20 | `pilha-de-provas`, `folha-a-folha`, `duas-paradas`, `erros-de-parada`, `dois-testes`, `busca-em-branco`, `mochila-do-personagem`, `tipo-de-ajuda`, `primeiro-item`, `item-do-fim-e-inexistente`, `resposta-estranha`, `ajuda-em-branco` |
| 21 | `conta-das-pizzas`, `festa-da-turma`, `conta-ou-resultado`, `trocar-as-entradas`, `pizza-doce`, `solucao-em-branco`, `idade-quinze-dezessete`, `plano-das-pizzas`, `adulto-no-comando`, `tres-perguntas`, `dia-de-rever`, `projeto-em-branco` |

Cuidados de desenho que vêm da pedagogia:

- **Nada da prática aparece nos clipes.** A situação para discutir de cada aula (outra idade, outra cena) não é desenhada, e o último quadro do segundo clipe é a Helena olhando para quem assiste. Nas aulas 16 a 21, nada da experiência da parte 1 aparece: nada de palma e pé (16), de parque, rio e ponte (17), da grade com estrela, círculo e coração (18), do código 007 (19), da lista de letras (20) nem das contas de materiais e lugares (21).
- **Nenhum dado real.** Telas, mensagens, planilhas e perfis têm ícones e balões ilegíveis; nenhum nome, telefone, marca, rede social, aplicativo ou escola real; a oferta do chat (a07-p02) e a página oficial são desenhos genéricos.
- **Segurança com um adulto na cena:** o golpe e os dados (aula 7), a rua (a11-p02) e o relato da Debinha (a13-p01).
