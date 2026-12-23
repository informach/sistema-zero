# Educação financeira · Explorador · produção em flat 2D

Vinte e seis clipes em treze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). Duração estimada pela fala: 1632 s no total, de 51 a 93 s por clipe, já com 3 a 10 s de pausas de participação em cada um.

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e de cada aula, com o que foi corrigido na fonte |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-13.storyboard.md](aula-13.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 26 clipes, para montar no EdiSVG |
| [gerar_storyboards.py](gerar_storyboards.py) | Fonte dos storyboards, do `cenas.json` e dos lotes de voz do Zappy, do Dedé e da Debinha (`vozes/*-videos.elevenlabs.txt`): a cena, a atuação, as pausas e as falas de cada um, num só conjunto de dados |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Registro da revisão de 22/12/2026 aplicada a `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json` e dos storyboards (só biblioteca padrão) |
| [alinhar_prerequisitos_vila.py](alinhar_prerequisitos_vila.py) | Alinha o pré-requisito das missões da Vila das Moedas ao título atual de cada parte (com `--check`, só confere) |
| [vila_dicas_20261222.ts](vila_dicas_20261222.ts) | Registro das 184 trocas de texto da Vila das Moedas que davam a resposta antes da hora (com `--dry`, só confere) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. Mudou a fala, rode o gerador da faixa, o `gerar_storyboards.py` e o `conferir.py` (ver o fim deste arquivo).

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. No Explorador, Dedé e Debinha usam o desenho infantil oficial, o mesmo da Faísca. O que marca os 7 e 8 anos é a atuação (escolhem, conferem, explicam com gesto) e o figurino de cena, mais variado que na Faísca. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Professora: figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`). Na aula 2, guarda-chuva azul-marinho na rua com chuva. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta e o convite. Na primeira aula, ela se apresenta e abre o curso. Nas pausas fica em `escuta`, com a boca em repouso. |
| Debinha criança | `debinha-crianca` | Base: vestido rosa de gola clara, legging azul-marinho, sapatilha rosa e óculos magenta. Figurinos de cena, sempre com um rosa: capa de chuva amarela com gola rosa e galocha (aula 2), camiseta rosa do time da Vila e short no treino (aula 2), mochila rosa no piquenique (aula 3), colete de gincana com o círculo azul (aula 4), roupa de casa, camiseta rosa larga e calça de moletom (aulas 8 e 10), capacete na mão na oficina (aula 7) e uniforme da escola com casaco rosa (aula 13). | Protagonista de metade das histórias: troca, escolhe na chuva, compara lojas, compra a bicicleta, guarda no cofrinho, abre os envelopes, segue as setas, compra o pedacinho da sorveteria, compara a mochila. Fala uma frase curta com a própria voz em 2.1, 6.1, 7.2, 9.2 e 12.1. |
| Dedé criança | `dede-crianca` | Base: camiseta azul-marinho com estrela amarela, calça escura, tênis vermelho e óculos pretos. Figurinos de cena, sempre com o tênis vermelho: mochila azul de passeio (aulas 2 e 8), colete de gincana com o triângulo verde (aula 4), boné azul-marinho e, meses depois, casaco azul-marinho com zíper (aula 6) e roupa de casa (aula 10). | Protagonista das outras histórias: anota o que entrou e saiu, junta para o livro, quer o carrinho, pega fichas emprestadas, compra maçãs, guarda nas caixas A e B, confere a pergunta. Fala uma frase curta com a própria voz em 3.2, 4.2 e 8.2. |
| A avó | `figurante-avo` | Figurante adulta da família, no mesmo traço e sem rosto detalhado: cabelo branco curto, cardigã lilás e bolsa. Nunca fala. | É o adulto de confiança das cenas de dinheiro de verdade: paga o Pix (aula 1), guarda na poupança e compra o título (aula 10), ajuda na compra pela internet (aula 13). |
| Figurantes | `figurante-livreiro`, `figurante-caixa-banco`, `figurantes-feira`, `figurante-padeiro`, `figurante-mecanico`, `figurante-amigo`, `figurantes-copom`, `figurantes-time`, `figurantes-fila` | Adultos e crianças de fundo, sem rosto detalhado, vestidos pela função: livreiro de avental verde, atendente do banco de brincadeira de camisa clara e crachá sem logotipo, feirante de avental e lenço, padeiro de touca e avental branco, mecânico de macacão, membros do Copom de terno e blazer, time de camiseta da Vila, fila da sorveteria de roupa de verão. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

O Zappy entra em nove clipes (1.1, 2.2, 3.1, 4.1, 5.1, 6.2, 7.1, 10.1 e 13.1), a abertura do curso incluída (1.1), com uma dúvida curta ou um engano de um exemplo do próprio vídeo que a cena desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), uma frase só, e a Helena responde pelo nome na frase seguinte, sem repetir o que ele disse (arte oficial, pose `falando`; regras em `zappy_no_video.py`). Ele fica longe do resultado, não se mexe nas pausas e nunca dá a resposta do vídeo nem do Faça você. Na página, continua orientando o Faça você.

A Debinha diz uma frase curta com a própria voz em cinco clipes (2.1, 6.1, 7.2, 9.2 e 12.1) e o Dedé, em três (3.2, 4.2 e 8.2), nos lotes [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt): o que querem, sentem ou estão fazendo, ou uma opinião que a cena confere, até 10 palavras, no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você. A voz é de criança de 7 e 8 anos; ouvir um teste antes de gravar o curso e, se soar como adulto imitando, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém. Júlio não entra neste curso.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal. Falta conferir o apontar com os dois braços. |
| `escuta` | Helena, em todas as pausas e no fim de cada clipe | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena, Debinha, Dedé | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena (aulas 1, 3, 5, 6 e 13) | Falta desenhar, com um a cinco dedos levantados. |
| `surpresa` | Helena (aulas 7 e 9), Debinha e Dedé | Falta desenhar. |
| `comemorar` | Helena (aula 5), Debinha e Dedé | Falta desenhar, em versão curta (punho para cima, meio pulo). |
| Segurar objeto | Debinha (bola, carteira, jornal, cartões, pedacinho), Dedé (livro, fichas, bilhete, sacola), a avó (celular, cartão do título) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Vestir a capa | Debinha (aula 2) | Falta: troca de figurino em dois quadros, sem animar o pano. |
| Três quartos | Debinha e Dedé frente a frente (aula 1) e Debinha virando para a avó (aula 13) | Falta a vista de três quartos das duas crianças; espelhar a frente não serve. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita` | Todos | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação. `neutra` existe. |
| `falando` | Dedé (3.2, 4.2 e 8.2) e Debinha (2.1, 6.1, 7.2, 9.2 e 12.1), uma frase cada | Falta a boca articulada da versão criança; só articula a boca quem está falando. |
| Zappy `falando` | Zappy, uma vez em cada um dos seus nove clipes | Pose oficial do projeto do Zappy. |

## Cenários

Nenhum dos cinco cenários do acervo (`art/aulas/flat-2d/ilustracoes.json`) serve a este curso. Para economizar, ele usa quatro peças modulares e reaproveita o balcão e a mesa da Faísca.

| ID | Aulas | O que é | Construção |
| --- | --- | --- | --- |
| Balcão modular | 1, 4, 5, 6, 7, 12 | O balcão de madeira da Faísca, com toldo trocável e placa de preço. | Base de `calcada-livraria`, `vitrine-brinquedos`, `banco-brincadeira`, `loja-calendario`, `jornal-padaria` (padaria) e `sorveteria`. |
| Vitrine modular | 2, 3, 11, 13 | Fachada com vitrine, toldo com letra ou símbolo e etiqueta. | Base de `vitrine-chuva`, `vitrines-ab` (loja A e loja B), `vitrine-banco` e das duas páginas de loja desenhadas na tela de `computador-casa`. |
| Mesa modular | 2, 4, 5, 8, 9, 11, 13 | Mesa de madeira vista de frente e de cima. | Base de `folha-colunas`, `mesa-gincana`, `mesa-trilhas`, `mesa-cofrinho`, `caixas-calendario`, `mesa-envelopes`, `mesa-cartoes`, `cartoes-setas` e `mesa-fichas`. |
| Rua da Vila | 1, 6, 7, 10, 12 | Rua com calçada, casas baixas, uma pracinha e um prédio de colunas sem bandeira, brasão nem texto. | Base de `calcada-livraria`, `feira-frutas`, `rua-manha`, `rua-governo` e `feira-bolsa`. |
| `contas-pix` | 1 | Quadro com as duas caixas de conta, a seta do Pix e o prédio do banco ao fundo. | Novo, em diagrama. |
| `estante-cofrinho` | 3 | Estante da livraria e o cofrinho transparente de seis lugares. | Estante nova; o cofrinho volta na aula 8. |
| `casa-calendario` | 10 | Sala de casa e o calendário de dois meses. | Novo. |
| Quadra | 2 | Quadra com sol, trave e o time. | Novo, entra por fusão no fim do clipe 1. |
| Painel fictício | 12 | Painel de computadores sem botões, números reais nem marca. | Novo. |

## Objetos

A ficha é a peça central: a mesma arte em todos os clipes e a mesma do Faça você (a moeda `coin` de `vila/art.json`, no member-shell), para a criança reconhecer o objeto quando passa do vídeo para a atividade. Tamanho fixo: cerca de 64 px no plano de conjunto e 110 px no detalhe, para as quantidades continuarem comparáveis. Nos juros, a ficha azul é a emprestada e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista.

| ID | O que é | Estados | Aulas |
| --- | --- | --- | --- |
| `ficha`, `ficha-azul`, `ficha-dourada` | Moeda de faz de conta; azul para o emprestado e dourada para o juro | apagada, acesa na contagem, em movimento | todas |
| `carteira`, `cofrinho`, `cofrinho-seis-lugares` | Carteira aberta e cofrinho transparente | cheia, com parte, vazia; aberto, fechado | 1, 2, 3, 8, 10 |
| `seta-troca`, `seta-pix`, `seta-emprestimo`, `seta-volta` | Setas de troca, de Pix, de empréstimo e a de volta tracejada | desenhada aos poucos, apagada, tracejada | 1, 9, 10, 11 |
| `caixa-conta`, `predio-banco`, `celular`, `meme-notas-asas` | Contas, banco sem logotipo, celular com tela de Pix sem marca e o meme das notas que voam | tela acesa, apagada | 1, 11 |
| `capa-chuva`, `bola`, `placa-desconto`, `retrato-quarto`, `bola-furada` | A escolha da chuva e do treino | parado, piscando uma vez, murcha | 2 |
| `folha-colunas`, `seta-entrou`, `seta-saiu`, `lanche`, `copo-suco`, `caderno` | Folha de duas colunas e o caderno de quatro fichas | vazia, com fichas | 2 |
| `caixa-suco`, `etiqueta`, `caminhao-entrega`, `quadro-tres-colunas` | Preço, entrega e total | coluna fechada, aberta | 3, 13 |
| `calendario-semanas`, `calendario-dias`, `calendario-dois-meses`, `calendario-folhas`, `nuvem-cinza`, `bolo-aniversario` | Calendários do curso | dia destacado, folha virando | 3, 6, 8, 10 |
| `cartao-azul-circulo`, `cartao-verde-triangulo`, `etiqueta-50` | Equipes da gincana e a etiqueta da metade | parado | 4 |
| `carrinho`, `cartaz-desconto`, `area-paga`, `area-desconto-tesoura` | Desconto e preço a pagar | áreas vazias, com fichas | 4 |
| `quadro-rodadas`, `trilha-quadrado`, `trilha-estrela`, `contorno-pontilhado`, `meme-bola-neve`, `selo-brincadeira` | Rodadas de juros e as duas trilhas | coluna vazia pulsando, cópia pontilhada | 5 |
| `bicicleta-brinquedo`, `total-corrido`, `maca`, `sacola`, `foto-moldura`, `interrogacao` | Parcelas e poder de compra | total 3, 6, 9; foto no canto | 6 |
| `jornal-vila`, `selo-exemplo`, `mostrador-ponteiro`, `mesa-copom`, `predio-banco-central`, `etiqueta-pao` | Notícia da Selic | ponteiro em 10%, em 12% | 7, 9 |
| `pao`, `bicicleta`, `folha-calendario`, `caixa-pib`, `casas-interrogacao` | Produção e PIB | caixa pequena, grande | 7 |
| `meme-cofrinho-cartola`, `extrato-tres-linhas`, `bilhete-passeio`, `caixa-a-aberta`, `caixa-b-cadeado` | Depósito, rendimento e liquidez | linha vazia; cadeado fechado | 8 |
| `envelope`, `cartao-taxa`, `cadeado`, `ponteiro`, `legenda-lateral`, `cartao-sigla`, `meme-sopa-letrinhas`, `cesta-compras` | Regras de renda fixa e cartões de preços e de juros | fechado, aberto; solto, no grupo | 9 |
| `caderneta`, `escola`, `posto-saude`, `pracinha`, `predio-tesouro`, `cartao-titulo`, `calendario-data`, `linhas-do-tempo` | Poupança e Tesouro | linha curta, comprida | 10 |
| `cartao-cdb`, `cartao-debenture`, `cartao-acao`, `cartao-cooperativa`, `fabrica-bicicletas`, `meme-pizza`, `escudo-fgc`, `folha-regras` | Quem deve e a proteção | escudo cobrindo, parado | 11, 12 |
| `fachada-quebra-cabeca`, `bifurcacao`, `sol`, `casacos` | Preço de uma ação | dois caminhos com o mesmo destaque | 12 |
| `pedacinhos-lojas`, `feira-pedacinhos`, `painel-ficticio`, `cartao-b3`, `cartao-ibovespa`, `contorno-tracejado`, `meme-placar`, `jogadores`, `cartoes-virados` | Bolsa e índice | contorno tracejado, cartões virados | 12 |
| `computador`, `anuncio-mochila`, `relogio-contagem`, `balao-mensagem`, `balao-pergunta`, `icone-olho`, `icone-lupa`, `icone-visto` | Pressa, senha e pergunta | sem link, botão nem campo de dados | 13 |

## Mecanismos do curso

- **Contar:** cada ficha acende quando o número é falado, nunca antes. Na contagem a partir de um número (aula 3), só as fichas novas acendem.
- **Mover e trajeto:** origem e chegada sempre à vista; a ficha nunca some no caminho nem se duplica (Pix, depósito, empréstimo, título).
- **Lugar vazio pulsando:** os lugares do cofrinho (aula 3), a coluna da próxima rodada (aula 5) e os espaços dos grupos (aulas 9 e 11) deixam a vez com a criança.
- **Separar e juntar:** metade por alternância (aula 4), desconto e preço a pagar (aula 4), grupos de cinco das maçãs (aula 6).
- **Comparar lado a lado:** sempre na mesma escala e com o mesmo estado inicial; só o lado em discussão se mexe (lojas A e B, sacolas, caminhos do preço, caixas A e B).
- **Copiar:** a cópia pontilhada do grupo da trilha de baixo (aula 5) e a foto da sacola de antes (aula 6) ficam até o fim do clipe.
- **Troca de estado:** placa que pisca uma vez, cadeado, ponteiro, folha do calendário, tela do celular que apaga.
- **Legenda fixa:** na aula 9 a legenda abre na lateral e não sai mais; ela mostra os desenhos (cadeado, ponteiro, cesta) e nunca a resposta de um cartão que a criança ainda vai ligar.

## Regras de cena deste curso

- Números escritos só onde a fala os usa e a criança vai encontrá-los no Faça você (etiquetas, totais, 10% e 12%, 9% ao ano, 50%); fora disso, a quantidade aparece em fichas. Letras e siglas (A, B, CDI, IPCA, IGP-M, Selic, CDB, B3, Ibovespa, FGC) entram como cartão, com no mínimo 56 px.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: a edição insere o tempo marcado no storyboard.
- O último quadro de cada clipe deixa a vez com a criança: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra a resposta do momento Agora outro caso.
- Som só confirma uma mudança (o encaixe da ficha, o cadeado que abre) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, logotipo, bandeira, brasão, tela real de Pix ou de corretora. Jornal, notícia e anúncio levam selo de exemplo.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

O momento Como no vídeo refaz o que o primeiro clipe modela; o momento Agora outro caso começa no que o segundo clipe mostra e termina na pergunta com que ele para, sem a resposta.

| Aula | Clipe 1 modela | Clipe 2 deixa para a criança | Cenas da atividade |
| --- | --- | --- | --- |
| 1 | Pagar o livro com três das cinco fichas; o jogo de cartas fica em aberto | Quanto ficou na conta da família quando o celular desliga | 1 e 2 |
| 2 | Capa primeiro na chuva; no treino, o que faz falta fica em aberto | Quantas saíram, quantas ficaram e se o saldo paga o caderno | 3 e 4 |
| 3 | Preço com entrega: a loja B custa menos | Em que semana o cofrinho enche e o que muda se uma semana ficar vazia | 5 e 6 |
| 4 | Metade por alternância e 50%; as duas fichas novas ficam no meio | Quanto se paga com metade de desconto | 7 e 8 |
| 5 | Juro de cada rodada e juro simples; a terceira rodada fica em aberto | Quantas fichas entram na trilha que dobra | 9 e 10 |
| 6 | Três parcelas de três dão nove, três a mais | Se o preço da maçã basta para falar de inflação | 11 e 12 |
| 7 | Só a Selic subiu, e quem decide é o Copom | Se o PIB mostra quanto cada família ganhou | 13 e 14 |
| 8 | O aumento veio do depósito; o cofrinho não cria fichas | Quais caixas servem se o passeio for no dia cinco | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida com a legenda; saber a regra não garante | Em qual grupo procurar o preço da cesta | 17 e 18 |
| 10 | No dia vinte sai só o que foi guardado; guardar em casa também é poupar | Quem recebeu o empréstimo do título | 19 e 20 |
| 11 | CDB e debênture são empréstimo; ação é participação | Se estar na vitrine do banco basta para ter o escudo | 21 e 22 |
| 12 | O preço do pedacinho pode subir, cair ou ficar igual | Se o Ibovespa em alta quer dizer que toda ação subiu | 23 e 24 |
| 13 | Frete no total e parar diante do pedido de senha | Quantas fichas ficaram, com a mesma mesa | 25 e 26 |

## Ordem de produção

1. Ficha (as três cores), carteira, cofrinho, balcão, vitrine e mesa modulares, a avó e as poses `escuta`, `pensar`, `contar-dedos` e segurar objeto: servem a quase todas as aulas.
2. Aulas 1 a 3 (troca, Pix, chuva, colunas, lojas A e B, cofrinho), que validam o elenco, a contagem e as pausas.
3. Aulas 4 a 8 (gincana, desconto, juros, parcelas, feira, Selic, PIB, caixas).
4. Aulas 9 a 13 (legenda, cartões e siglas, Tesouro, escudo, sorveteria, bolsa, compra pela internet) e a vista de três quartos das crianças.
5. Teste com três crianças da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, direção de voz em `voiceTags`, Na tela em `screenDirection`) e `roteiros/faca-voce.json`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa explorador
(cd docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais && python faisca_pratica.py --explorador)
node_modules/.bin/biome format --write docs/aulas-interativas/explorador/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/alinhar_prerequisitos_vila.py
bun docs/aulas-interativas/explorador/bibliotecas/educacao-financeira/gerar-vila.ts
bun test packages/core/tests/aulas-explorador-financas.test.ts
```

O primeiro comando refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Explorador em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O segundo refaz a prática e o lote de voz do Zappy (com `--check`, só confere). O `gerar_storyboards.py` refaz os treze storyboards, o `cenas.json` e os lotes de voz do Zappy, do Dedé e da Debinha e recusa âncora que não está na fala. Se um título de parte mudou, o `alinhar_prerequisitos_vila.py` e o `gerar-vila.ts` levam o título novo às missões da Vila das Moedas. O HTML, o PDF e o Word da apostila saem no workflow `olitef-review`.
