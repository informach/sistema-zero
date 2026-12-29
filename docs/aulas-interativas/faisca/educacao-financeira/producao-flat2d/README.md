# Educação financeira · Faísca · produção em flat 2D

Doze clipes em seis aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). Os pacotes disponíveis para revisão estão nas seções de cada aula. As durações dos storyboards são estimativas.

## Aula 1 · O dinheiro nas trocas

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-1-2026-12-23T10-54-59-460Z-1b74bd.zip) · [Notas de câmera](aula-01.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

O MP4 de validação reúne os dois clipes em 1920 × 1080 a 30 fps. A primeira parte tem 2.320 quadros e a segunda, 2.961. Para separar, corte antes do quadro de índice 2.320, em 01:17,333. Há 45 quadros de margem em cada extremidade de cada clipe. A prática abre depois da segunda parte. O inventário de artes abaixo registra o planejamento inicial. Para produzir de novo, siga as receitas e o [guia do Estúdio](../../../../../scripts/cursos/estudio/README.md).

## Aula 2 · Escolhas que cabem

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-2-2026-12-23T11-18-49-935Z-e2cc3e.zip) · [Notas de câmera](aula-02.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

Em **O que ajuda agora?**, a criança escolhe entre lápis e bola para terminar uma casa e depois para jogar. Em **O que saiu e o que ficou**, compara as sobras de duas compras. Comece cada compra com cinco fichas. A foto mostra as duas que sobraram depois do lápis. Deixe a criança descobrir a outra sobra no Faça você.

O MP4 de revisão tem 5.440 quadros em 1920 × 1080 a 30 fps. Para separar as partes, corte em **01:30,233**, após os primeiros 2.707 quadros. A segunda parte tem 2.733 quadros. Os dois clipes incluem 45 quadros de margem em cada ponta. Preserve as três pausas de resposta e a volta ao desenho no fim da segunda parte.

Para conferir a prática, abra `/faca-voce?manifesto=educacao-financeira/2` na prévia local do Kids. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/faisca-escolhas.spec.ts) verifica os dois momentos em três larguras de tela.

## Aula 3 · Olhar preços e esperar

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-3-2026-12-23T12-02-01-214Z-4540e4.zip) · [Notas de câmera](aula-03.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

Em **O mesmo item com dois preços**, a criança compara o preço de dois lápis iguais formando pares de fichas. No fim, as placas viram e ela dá um palpite. Não mostre o preço novo no vídeo: ele é o segundo desafio do Faça você. Em **Um pouco de cada vez**, uma trilha com seis lugares mostra quanto falta para a bola.

O MP4 de revisão tem 5.172 quadros em 1920 × 1080 a 30 fps. Para separar as partes, corte em **01:16,833**, após os primeiros 2.305 quadros. A segunda parte tem 2.867 quadros. Os dois clipes incluem 45 quadros de margem em cada ponta. Preserve as quatro pausas de resposta: quatro e três segundos na primeira parte, três e quatro na segunda.

A arte sai de [`arte_barracas.py`](../../../../../scripts/cursos/estudio/arte_barracas.py), que gera as peças do vídeo e as da atividade. A animação sai de [`receita_barracas.py`](../../../../../scripts/cursos/estudio/receita_barracas.py).

Para conferir a prática, abra `/faca-voce?manifesto=educacao-financeira/3` na prévia local do Kids. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/faisca-barracas.spec.ts) verifica os dois momentos em três larguras de tela.

## Aula 4 · Guardar e poder usar

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-4-2026-12-23T12-41-06-790Z-235a43.zip) · [Notas de câmera](aula-04.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

Em **Guardar para depois**, a criança confere que a caixa devolve as mesmas fichas que foram guardadas e acompanha a chegada de mais uma. No fim, a tampa fecha com três fichas dentro. Não mostre essa resposta no vídeo: ela é o primeiro desafio do Faça você. Em **Quando vou precisar?**, uma caixa abre hoje e a outra só abre depois de três sóis. O vídeo termina com o cadeado fechado.

O MP4 de revisão tem 4.739 quadros em 1920 × 1080 a 30 fps. Para separar as partes, corte em **01:12,867**, após os primeiros 2.186 quadros. A segunda parte tem 2.553 quadros. Os dois clipes incluem 45 quadros de margem em cada ponta. Preserve as quatro pausas de resposta, de três segundos cada: três na primeira parte e uma na segunda.

A arte sai de [`arte_caixas.py`](../../../../../scripts/cursos/estudio/arte_caixas.py), que gera as peças do vídeo e as da atividade. A animação sai de [`receita_caixas.py`](../../../../../scripts/cursos/estudio/receita_caixas.py).

Para conferir a prática, abra `/faca-voce?manifesto=educacao-financeira/4` na prévia local do Kids. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/faisca-caixas.spec.ts) verifica os dois momentos em três larguras de tela. A pergunta do primeiro momento mudou: importe o manifesto novo da aula junto com a publicação do código.

## Aula 5 · Conhecer um combinado

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-5-2026-12-23T12-33-46-129Z-ea87e0.zip) · [Notas de câmera](aula-05.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

O vídeo de validação reúne **Conhecer o combinado** e **Quem recebeu o empréstimo?** em 1920 × 1080 a 30 fps. Para separar, corte em **01:19,167** após 2.375 quadros. A segunda parte tem 2.831 quadros. Há 45 quadros de margem em cada ponta de cada parte e quatro pausas de três segundos para a criança responder.

Na loja, a primeira ficha paga o suco. Helena dá uma nova ficha ao Dedé no dia seguinte e ele devolve uma ficha à Debinha. O pedido é do [Dedé](../vozes/dede-videos.elevenlabs.txt) e a oferta na praça é da [Debinha](../vozes/debinha-videos.elevenlabs.txt). As receitas ajustam os tempos das bocas nas duas falas. Se trocar as tomadas, reveja os tempos em `dialogos[].retiming`.

Na prévia local do Kids, abra `/faca-voce?manifesto=educacao-financeira/5`. Confira se a ficha acompanha a carteira correta na ida e na volta. Ao chegar à cidade, mantenha a seta do empréstimo durante as duas perguntas. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/faisca-combinado.spec.ts) cobre os dois momentos. As três imagens da prática saem dos SVGs de produção pelo [gerador de ilustrações](../../../../../scripts/cursos/estudio/ilustra-das-atividades.ts).

## Aula 6 · Conhecer uma participação

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-6-2026-12-23T12-50-05-770Z-5c6f26.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/olitef-faisca-fundamentos/olitef-faisca-fundamentos-aula-6-2026-12-23T12-50-05-770Z-5c6f26.pt-BR.vtt) · [Notas de câmera](aula-06.camera.json) · [Receitas de animação](../../../../../art/aulas/receitas/olitef-faisca-fundamentos/)

O MP4 reúne **Um valor que pode mudar** e **O lugar da negociação**. São 4.780 quadros em 1920 × 1080 a 30 fps. Corte em **01:21,667**, após 2.450 quadros. A segunda parte tem 2.330 quadros. Cada clipe inclui 45 quadros de margem nas duas pontas e duas pausas de três segundos.

Mantenha a gravação da Helena e as intervenções do Dedé e da Debinha com os alinhamentos do acervo. Ao revisar a primeira parte, confira a contagem em voz alta e a saída da quinta ficha na chuva. Na segunda, veja se a fruta entra na sacola e se o contorno da resposta só aparece depois da pausa.

Para conferir a atividade, abra `/faca-voce?manifesto=educacao-financeira/6` no ambiente de teste do Kids. O [teste em três telas](../../../../../packages/community-kids/e2e-scenes/faisca-caminhos.spec.ts) cobre as quatro escolhas. Ao alterar os SVGs do cartão, da feira, do sol ou da chuva, regenere os WebPs de Kids e Admin com `bun scripts/cursos/estudio/ilustra-das-atividades.ts`.

## Arquivos de produção

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e de cada aula, com o que foi corrigido na fonte |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-06.storyboard.md](aula-06.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 12 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json` e dos storyboards (só biblioteca padrão) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. Mudou a fala, rode o gerador da Faísca e o `conferir.py` (ver o fim deste arquivo).

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Professora: figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`). | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta e o convite. Nas pausas fica em `escuta`, com a boca em repouso. |
| Debinha criança | `debinha-crianca` | Vestido rosa de gola clara, legging, sapatilha rosa e óculos magenta, como no acervo. | Protagonista das histórias: paga, escolhe, guarda, empresta, ganha o cartão. Fala uma frase curta em 2.2, 4.2, 5.2 e 6.2. |
| Dedé criança | `dede-crianca` | Camiseta azul-marinho com estrela, calça escura, tênis vermelho e óculos pretos, como no acervo. | Brinca no quintal, pede emprestado, devolve, vende limonada, quer comprar o cartão. O Dedé fala em 5.1 e 6.1. |
| Figurantes | `figurante-pipoqueiro`, `figurantes-fila`, `figurantes-feira` | Adultos e crianças de fundo no mesmo traço, sem rosto detalhado: pipoqueiro de boné e avental, fila de clientes, feirante e cliente com sacola. Não são da família. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

A Debinha diz uma frase curta com a própria voz em três clipes: 2.2, 4.2 e 5.2 ([debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt)). O Dedé atua sem falar neste curso.

O Zappy entra em sete clipes (dois na aula 1 e um em cada uma das outras), com uma dúvida curta ou um engano que a criança desfaz. Na aula 5, ele observa o presente em silêncio enquanto Helena pergunta. Nas intervenções faladas, usa sua própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), e a Helena responde pelo nome (arte oficial; regras em `zappy_no_video.py`). Ele fica longe das fichas e nunca dá a resposta. Na página, continua orientando o Faça você. O alinhamento com a BNCC e a OLITEF está em [ALINHAMENTO.md](../../ALINHAMENTO.md).

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal. Falta conferir o apontar com os dois braços. |
| `escuta` | Helena, em todas as pausas | Falta desenhar. É a pose mais usada do curso (27 vezes). |
| `pensar` | Helena, Debinha, Dedé | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena (aulas 1 e 4) | Falta desenhar, com um a cinco dedos levantados. |
| `surpresa` | Helena e Debinha (aulas 1, 2 e 3) | Falta desenhar. |
| `comemorar` | Debinha e Dedé | Falta desenhar, em versão curta (punho para cima, meio pulo). |
| `maos-ao-alto` | Dedé chamando para brincar (aula 2); Helena na variante de uma mão só, para "mão para cima é mais" (aula 2) | Falta desenhar, com a variante de uma mão. |
| Segurar objeto | Debinha (carteira, celular, ficha, cartão, jarra), Dedé (ficha) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Confirmação do combinado | Debinha e Dedé no combinado (aula 5) | Calendário com sol e marca de confirmação. |
| Três quartos | Debinha e Dedé frente a frente (aulas 5 e 6) | Falta a vista de três quartos das duas crianças; espelhar a frente não serve. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita` | Todos | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação. `neutra` existe. |

## Cenários

Nenhum dos cinco cenários do acervo (`art/aulas/flat-2d/ilustracoes.json`) serve a este curso; todos são novos. Para economizar, o curso usa duas peças modulares.

| ID | Aulas | O que é | Construção |
| --- | --- | --- | --- |
| Balcão modular | 1, 2, 3, 5, 6 | Balcão de madeira com tampo, toldo trocável, prateleira e placa de preço que gira. No tampo, de três a seis lugares de ficha. | Base de `loja-brincadeira` (toldo listrado), `pracinha-barracas` (um toldo com sol e outro com lua), `barraca-suco`, `barraca-limonada` (toldo com limões) e das barracas de `feira-rua` e `feira-cartoes`. |
| Mesa modular | 2, 3, 4 | Mesa de madeira vista de frente e de cima. | Base de `mesa-desenho` (folha e lápis), `mesa-trilha` (vista superior com a trilha de seis lugares) e `mesa-caixa` (caixa de guardar). |
| `quintal` | 2 | Grama, muro baixo e uma árvore; espaço para Dedé esperar com a bola. | Novo. |
| `calcada-pipoca` | 4 | Calçada com banco, as duas caixas sobre o banco e espaço para o carrinho entrar pela direita. | Novo. |
| `praca-governo` | 5 | Praça com o prédio azul e o escorregador. | Usar `fin-pracinha`, `fin-governo`, `fin-quebrou` e `fin-parque`. |
| Céu com ciclo do dia | 5 | Céu que escurece e clareia, com o sol se pondo e nascendo. | Camada de fundo reaproveitável. |
| `feira-rua` e `feira-cartoes` | 6 | Feira de rua com barracas de fruta e de pastel; a mesma feira com cartões com estrela nas barracas. | Balcão modular repetido, com figurantes. |

## Objetos

A ficha é a peça central: a mesma arte em todos os clipes e a mesma do Faça você (a moeda amarela com estrela de `FaiscaFinArt` "moeda", no member-shell), para a criança reconhecer o objeto quando passa do vídeo para a atividade. Tamanho fixo: cerca de 72 px no plano de conjunto e 120 px no detalhe, para as quantidades continuarem comparáveis.

| ID | O que é | Estados | Aulas |
| --- | --- | --- | --- |
| `ficha` | Moeda de faz de conta, amarela com estrela | apagada, acesa (na contagem), em movimento | todas |
| `carteira` | Carteira aberta com cinco encaixes | cheia, com duas, vazia | 1, 2 |
| `balcao-lugares` | Lugares de ficha no tampo do balcão | vazio, cheio, pulsando | 1, 2 |
| `lapis`, `lapis-quebrado` | Lápis grande e o mesmo lápis com a ponta quebrada | inteiro, quebrado | 1, 2, 3 |
| `bola`, `picole`, `pipoca`, `copo-suco` | Coisas que se compram nas histórias | parado, na mão | 2 a 5 |
| `celular-brincadeira`, `bolinha-azul` | Celular de brinquedo com tela de cinco bolinhas azuis | bolinha na tela, em trajeto, no balcão | 1 |
| `maquininha` | Inserto de uma mão adulta encostando o celular na maquininha, sem marca, aplicativo ou número | parado | 1 |
| `folha-casa` | Folha com a casa sem telhado e depois com telhado | sem telhado, com telhado | 2 |
| `foto-moldura` | Moldura de foto que guarda a carteira da aula anterior | parada no canto | 2 |
| `icone-mao-cima`, `icone-mao-baixo` | Ícones do gesto de resposta | parado | 2 |
| `barraca-sol`, `barraca-lua`, `placa-preco`, `arco-par` | Barracas com símbolo no toldo, placa que gira e arco que liga um par de fichas | placa inteira, a meio giro | 3 |
| `trilha-seis`, `lugar-vazio` | Trilha de seis lugares tracejados com a bola no fim | vazio, cheio, pulsando | 3 |
| `caixa-guardar`, `trajeto-pontilhado` | Caixa de madeira com tampa e o caminho pontilhado que fica visível | aberta, fechada | 4, 5 |
| `cadeado`, `calendario-sois` | Cadeado e faixa de calendário com um sol por dia | fechado, aberto; um a três sóis | 4, 5 |
| `carrinho-pipoca` | Carrinho de pipoca empurrado pelo pipoqueiro | entrando, parado | 4 |
| `predio-governo`, `parquinho`, `seta` | Prédio do governo, escorregador quebrado com cones e a seta do empréstimo | seta desenhada aos poucos | 5 |
| `cartao-estrela`, `barraca-miniatura` | Cartão com estrela e a barraca em miniatura com uma fatia acesa | parado, em destaque | 6 |
| `sol`, `nuvem-chuva`, `bifurcacao` | Os dois caminhos do valor do cartão, com seis e quatro fichas na mesma escala das cinco | parados, piscando juntos | 6 |
| `laranjas`, `contorno-continuo`, `contorno-tracejado` | O que se vende e o lugar, com dois tipos de traço | contornado, sem contorno | 6 |
| `interrogacao`, `seta-troca` | Ponto de interrogação desenhado e a seta curva de ida e volta da troca | parado, pulsando | 1, 2, 4, 6 |
| `moeda-um-real`, `nota-dois-reais` | Moeda e nota do real em desenho simplificado, sem reproduzir a nota verdadeira | paradas | 1 |
| `cartola`, `meme-bola-sem-traco`, `meme-laco-presente` | Memes vetoriais de 2 s, no traço da aula | só no instante da comparação | 1, 2, 5 |

## Mecanismos do curso

- **Contar:** cada ficha ou bolinha acende quando o número é falado, nunca antes.
- **Mover e trajeto:** origem e chegada sempre à vista; a ficha nunca some no caminho nem se duplica.
- **Lugar vazio pulsando:** os lugares do balcão na aula 1 e da trilha na aula 3 deixam a vez com a criança.
- **Pares com arco:** na aula 3, um arco por par, um de cada vez; a ficha sem par fica sem arco.
- **Comparar lado a lado:** sempre na mesma escala e com o mesmo estado inicial; só o lado em discussão se mexe.
- **Copiar:** a foto da carteira da aula 2 fica no canto até o fim do clipe.
- **Troca de estado:** placa a meio giro, tampa que abre e fecha, céu que escurece e clareia.
- **Dois contornos:** na aula 6, traço contínuo para o que se vende e tracejado para o lugar; cor nunca é a única pista.

## Regras de cena deste curso

- Nenhum número escrito na cena: a quantidade aparece sempre em fichas, bolinhas, sóis ou lugares.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: a edição insere o tempo marcado no storyboard.
- O último quadro de cada clipe deixa a vez com a criança: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra a resposta do momento Agora outro caso.
- Som só confirma uma mudança (o encaixe da ficha, o "tlim" da maquininha) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, cartão de crédito, logotipo, bandeira ou brasão.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

O momento Como no vídeo refaz o gesto que o primeiro clipe modela; o momento Agora outro caso é a pergunta com que o segundo clipe termina, sem a resposta.

| Aula | Clipe 1 modela | Clipe 2 deixa para a criança | Cena da atividade |
| --- | --- | --- | --- |
| 1 | Pagar o lápis com três das cinco fichas e contar as que ficaram | Pagar o lápis e conferir a sobra no cartão. Repetir com o picolé e as bolinhas | `loja` e `celular` |
| 2 | Escolher o lápis para terminar o desenho; a pergunta sobre o quintal fica aberta | Se, usando duas, sobra mais ou menos do que da outra vez | `desenho` e `sobrou` |
| 3 | Comparar o mesmo lápis no Sol e na Lua por pares; a placa vira sem mostrar o preço novo | Quantos lugares ainda estão vazios na trilha | `precos` e `caminho` |
| 4 | A caixa guarda e não cria fichas; a ficha nova veio da mão de Debinha | O que acontece com o cadeado depois dos três dias | `guardar` e `prazo` |
| 5 | A criança prevê a volta da ficha e confere a devolução | Quem recebeu as fichas e quem combinou devolver | `devolver` e `governo` |
| 6 | O valor do cartão pode subir ou descer; ninguém sabe o de amanhã | O que está à venda e qual é o lugar | `valor` e `feira` |

A tela da atividade acompanha o vídeo: o "Ver como" da cena `celular` diz bolinha, e a cena `caminho` mostra a bola no fim da trilha.

## Ordem de produção

1. Ficha, carteira, balcão modular e as poses `escuta`, `pensar`, `contar-dedos` e segurar objeto: servem a todas as aulas.
2. Aulas 1 e 2 (loja, celular, mesa, quintal), que validam o elenco infantil e a contagem.
3. Aulas 3 e 4 (pracinha, trilha, caixa, calendário).
4. Aulas 5 e 6 (praça do governo, céu, barraca de limonada, feira) e a vista de três quartos das crianças.
5. Teste com três crianças da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, direção de voz em `voiceTags`, Na tela em `screenDirection`) e `roteiros/faca-voce.json`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_pratica.py
python docs/aulas-interativas/faisca/educacao-financeira/producao-flat2d/conferir.py
bun test packages/core/tests/aulas-faisca-financas.test.ts
```

O primeiro comando refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila (com `--check`, só confere). O segundo refaz a prática e o lote de voz do Zappy. O HTML, o PDF e o Word da apostila saem no workflow `olitef-review`. Se a fala mudar, o storyboard e o `cenas.json` precisam acompanhar as âncoras: o `conferir.py` recusa âncora que não está na fala.
