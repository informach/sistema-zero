# Ensinar pensamento computacional · Produção em flat 2D

Pasta de produção dos 42 vídeos próprios da formação de Computação para professores e educadores (`computacao-realizador-educadores`), no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md), linguagem **Entender para aplicar**: situação real, dado, decisão e aplicação. Nas aulas 1 a 15, a primeira parte reaproveita sem mudança os dois vídeos da [Computação do Realizador](../../../realizador/computacao/producao-flat2d/README.md), com a Helena; os vídeos desta pasta são a segunda parte, conduzidos pelo Júlio, professor de computação: um com uma turma de 5 a 10 anos e um com uma turma de 11 a 17. Nas aulas 16 a 21, os dois vídeos são desta pasta. O porquê está no [REVIEW](REVIEW.md).

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review da formação: a decisão sobre os vídeos, os achados e o que mudou, aula a aula |
| `aula-1.storyboard.md` … `aula-21.storyboard.md` | Os dois clipes próprios de cada aula, plano a plano, com âncoras na fala; o cabeçalho aponta os dois vídeos reaproveitados do Realizador (aulas 1 a 15) e a BNCC do adulto e da turma |
| [cenas.json](cenas.json) | Contrato de cena dos 42 clipes, para montar no EdiSVG |
| [educadores.json](educadores.json) | A camada da sala de aula que o gerador das formações usa (Na sala de aula, situação para discutir, pista, proposta sem tela e a fala de cada clipe) |
| [conferir.py](conferir.py) | Conferência de clipes, âncoras, pausas, vozes, elenco, BNCC da turma, manifestos e catálogo |
| [gerador/](gerador/README.md) | Fonte única das falas, dos textos da sala de aula e das cenas, e o gerador de tudo o que está acima |

A fala manda e mora em [gerador/educadores.py](gerador/educadores.py). O storyboard cita a fala exata e nunca a reescreve. A voz do Júlio está em [aulas-educadores.elevenlabs.txt](../vozes/aulas-educadores.elevenlabs.txt), as 42 falas na ordem das aulas, com as direções de voz da casa e `[long pause]` entre elas. As frases dos estudantes estão em um lote por versão do acervo, porque o curso passa por turmas de idades diferentes e a voz tem a idade da faixa da turma: [debinha-crianca](../vozes/debinha-crianca-videos.elevenlabs.txt) (5), [dede-crianca](../vozes/dede-crianca-videos.elevenlabs.txt) (7), [dede-arquiteto](../vozes/dede-arquiteto-videos.elevenlabs.txt) (4) e [debinha-visionario](../vozes/debinha-visionario-videos.elevenlabs.txt) (4). O [roteiro de voz da formação](../roteiros/falas.txt) traz as mesmas falas sem as direções, com os ids que o Estúdio lê.

A conferência roda na raiz do repositório:

```bash
python docs/aulas-interativas/educadores/computacao/producao-flat2d/conferir.py
```

## Como montar um clipe

1. Gerar a voz da parte no ElevenLabs com a voz do Júlio e o tempo de cada caractere. O Júlio grava o clipe inteiro, inclusive a frase do estudante, quando há; na montagem, a tomada de quem fala (gerada a partir do lote da versão) entra no lugar dessa frase, e a boca que mexe é a do estudante. Ouvir um teste das quatro vozes antes de gravar o curso: criança de 5 a 10 anos na versão criança, adolescente de 13 a 14 na Arquiteto e de 15 a 17 na Visionário; se soar como adulto imitando, a frase volta para a narração do Júlio. A duração do storyboard é estimativa (cerca de 13,5 caracteres por segundo, mais as pausas): os clipes ficam entre 71 e 106 s (o mais longo é o primeiro, com a apresentação do Júlio), perto de 56 minutos no curso. A voz conversa de professor para professor, como quem conta o que fez com uma turma, sem tom de palestra e sem pressa.
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio no áudio logo depois da pergunta, com a imagem parada, a boca em repouso, o Júlio em `escuta` e ninguém se mexendo. São duas por clipe: 4 s para a pergunta de aquecimento, que o Júlio responde em seguida, e 7 s para a pergunta sobre a turma de quem assiste, que fica sem resposta.
5. Conferir o último quadro com o `terminaEm`: o primeiro vídeo das aulas 1 a 15 termina com o Júlio apontando o vídeo da turma mais velha; o primeiro das aulas 16 a 21 convida para a experiência; o segundo de todas as aulas passa a vez para a situação para discutir, sem mostrar nada dela.
6. Exportar e montar no EdiAula. Sem música por cima das pausas; efeito sonoro só confirma uma mudança e nunca revela uma resposta.

Regras de cena que valem para todos os clipes: quadro 1920 × 1080 a 30 FPS, área segura x 84–1836 e y 92–1008, faixa y 922–1022 livre para a legenda do player. A cena é **a sala da turma, depois o esquema**: o clipe abre na sala, no laboratório ou na roda, com o Júlio dentro da cena como professor, e vira esquema só quando a ideia pede (o caminho de ida e volta, as duas versões lado a lado, a barra do pico, a vista de cima da grade). O plano de comparação é a ferramenta principal (a estrela e o baixado, a pilha e os números diferentes, o fim e o pico, o robô parado e o que confere a cada passo). Câmera parada em contagem, comparação e leitura; texto curto, sempre ao lado de uma figura; cor nunca é a única pista (nas tampinhas da aula 16, as azuis são também redondas e maiores).

## Elenco e figurino

Do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; o figurino é o do acervo de cada versão.

| Id | Quem | Clipes | Figurino neste curso |
| --- | --- | --- | --- |
| `julio` | Júlio, professor de computação numa escola da Educação Infantil ao Ensino Médio, voz de todos os clipes. Conta o que fez com uma turma e o que aconteceu; fala de professor para professor | 42 | o de professor do acervo (`julio-aula`): sobrecamisa cinza sobre camiseta azul-marinho |
| `debinha-crianca`, `dede-crianca` | A Debinha e o Dedé crianças, alunos das turmas de 5 a 10 anos (Educação Infantil ao 5º ano). A Debinha fala em 5 clipes (a01-p01, a06-p01, a11-p01, a13-p01, a16-p02), o Dedé em 7 (a02-p01, a04-p01, a08-p01, a10-p01, a12-p01, a17-p02, a18-p02) | 20 e 18 | roupa de escola da versão criança |
| `dede-inventor`, `debinha-inventor` | Alunos de sexto e sétimo ano (a01-p02, a11-p02, a19-p01, a19-p02, a12-p02); não falam | 5 cada | da versão Inventor |
| `dede-arquiteto`, `debinha-arquiteto` | Alunos de oitavo e nono ano. O Dedé fala em 4 clipes (a03-p02, a07-p02, a09-p02, a20-p02) | 8 cada | da versão Arquiteto |
| `debinha-visionario`, `dede-visionario` | Alunos do Ensino Médio. A Debinha fala em 4 clipes (a05-p02, a14-p02, a15-p02, a21-p02) | 8 cada | da versão Visionário |

O Júlio se apresenta uma vez, no primeiro clipe próprio (a01-p01), depois dos dois vídeos do Realizador em que a Helena abre o curso; a Helena não aparece nos clipes desta pasta. O Júlio não repete nem conta o que os estudantes disseram. Quando um deles erra (a estrela que guardaria a animação, o teste com folga, o post apagado), o erro é parte da aula e ninguém ri de quem errou. O Zappy não entra: ele é o assistente da turma na plataforma e já aparece na abertura e em três vídeos do Realizador da primeira parte; numa cena de sala, ele seria uma voz a mais sem função.

Figurantes, sem voz, em silhueta simples e sem rosto detalhado, para que toda criança com rosto seja a Debinha ou o Dedé: o resto da turma, o colega que testa o mapa (a17-p02), a colega citada na aula 13, que nunca aparece. Na aula 13, a figurinha nunca é mostrada.

## Poses e expressões

As poses vêm do vocabulário do contrato (`repouso`, `apresentar`, `apontar-d`, `apontar-e`, `palma`, `maos-ao-alto`, `escuta`, `pensar`, `contar-dedos`, `surpresa`, `comemorar`, `joinha-cima`) e da pose `falando` dos estudantes. O que falta montar ou conferir:

| Pose | Quem usa | Estado |
| --- | --- | --- |
| `escuta` | Júlio, nas 84 pausas | montar no rig: olhar para a câmera, boca em repouso |
| `apresentar`, `apontar-d`, `apontar-e`, `contar-dedos`, `pensar`, `palma`, `joinha-cima`, `repouso` | Júlio | conferir no rig de `julio-aula` (o modelo de [professores/ensinar-matematica-olimpica](../../../professores/ensinar-matematica-olimpica/producao-flat2d/README.md) já usa as principais) |
| `falando` | Debinha criança (5), Dedé criança (7), Dedé Arquiteto (4), Debinha Visionária (4) | montar no rig: as dez bocas seguem a tomada de quem fala; o corpo fica na pose anterior |
| `surpresa`, `comemorar`, `maos-ao-alto`, `joinha-cima`, `contar-dedos` | Debinha e Dedé nas quatro versões | conferir no acervo de cada versão; o que faltar na proporção dela, desenhar |

## Cenários

| Id | Clipes | O que desenhar |
| --- | --- | --- |
| `sala-anos-iniciais` | 17 (a01-p01, a02-p01, a03-p01, a04-p01, a06-p01, a07-p01, a08-p01, a09-p01, a10-p01, a11-p01, a12-p01, a13-p01, a14-p01, a15-p01, a17-p01, a18-p01, a18-p02) | sala de anos iniciais: mesas em grupos, quadro branco, telão, cantinhos (computador, leitura com almofadas) e espaço para tapete no chão; tablets sem marca |
| `sala-anos-finais` | 10 (a01-p02, a07-p02, a09-p02, a12-p02, a13-p02, a15-p02, a19-p01, a19-p02, a21-p01, a21-p02) | sala de anos finais e Ensino Médio: carteiras em duplas, notebooks, telão e uma janela para a horta |
| `laboratorio-de-informatica` | 10 (a02-p02, a03-p02, a04-p02, a05-p02, a06-p02, a08-p02, a10-p02, a11-p02, a14-p02, a20-p02) | laboratório: bancadas com computadores, telas sem nada legível |
| `roda-educacao-infantil` | 3 (a05-p01, a16-p01, a16-p02) | sala de Educação Infantil: tapete colorido, cadeiras baixas, mesinha baixa |
| `corredor-da-escola` | 1 (a17-p02) | corredor com portas de sala, uma escada e a porta da biblioteca |
| `biblioteca-da-escola` | 1 (a20-p01) | biblioteca: estante comprida com lombadas sem título legível |

## Objetos por aula

Tudo por desenhar, em SVG, no mesmo traço do elenco. Os ids terminados em `-em-branco` são os lugares vazios da pergunta de 7 s. A lista completa, clipe a clipe, está no `cenas.json` e no fim de cada storyboard ("Acervo usado").

Cuidados de desenho que vêm da pedagogia:

- **Nada da prática aparece nos clipes.** A situação para discutir de cada aula (outra turma, outra cena) não é desenhada, e o último quadro do segundo clipe é o Júlio olhando para quem assiste. Nas aulas 16 a 21, nada da experiência da parte 1 aparece: nada de palma e pé (16), de parque, rio e ponte (17), da grade com estrela, círculo e coração (18), do código 007 (19), da lista de letras (20) nem das contas de materiais e lugares (21).
- **Nenhum dado real.** Telas, mensagens, planilhas, fichas e murais têm ícones e balões ilegíveis; nenhum nome, telefone, marca, rede social, aplicativo, site ou escola real. A mensagem do golpe (a07-p02) é inventada, como o Júlio diz, e o brasão é genérico.
- **Segurança com um adulto na cena:** dados pessoais (aula 7), o relato de zombaria (a13-p01, acolhido em particular e levado à coordenação) e os grupos de mensagem de madrugada (a13-p02, com o adulto de referência).
