# Educação financeira em família · produção em flat 2D

Curso para quem cuida de crianças e adolescentes de 5 a 17 anos, na linguagem Entender para aplicar, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). São 20 aulas e 54 clipes:

- **Aulas 1 a 14 (fundamentos):** os dois clipes do Realizador, sem mudança (28 clipes, produção e storyboards em [realizador/producao-flat2d](../../../realizador/educacao-financeira/producao-flat2d/README.md)), e um terceiro clipe próprio, **Em casa**, que leva a ideia da aula para a família, do tamanho de cada idade (14 clipes, 1310 s, de 86 a 127 s).
- **Aulas 15 a 20 (o papel de quem cuida):** dois clipes próprios por aula (12 clipes, 1246 s, de 89 a 126 s).

Os 26 clipes próprios somam 2556 s pela fala, cada um com uma pausa de participação de 4 s. A decisão e o porquê estão no [REVIEW.md](REVIEW.md).

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review do curso, a decisão sobre os vídeos, o que estava errado e o que mudou |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-20.storyboard.md](aula-20.storyboard.md) | Storyboard de cada aula: nas aulas 1 a 14, o Em casa (os clipes 1 e 2 apontam para o storyboard do Realizador); nas aulas 15 a 20, os dois clipes |
| [cenas.json](cenas.json) | Contrato de cena dos 26 clipes próprios, para montar no EdiSVG |
| [falas.py](falas.py) | Fonte da fala, das direções de voz, do objetivo, da ideia e do exemplo de cada clipe próprio |
| [cenas_dados.py](cenas_dados.py) | Fonte da cena, da atuação, das pausas, das falas da Debinha e do Dedé e do último quadro; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar.py](gerar.py) | Leva a fala ao `roteiros/curso.json` (aulas 15 a 20 e `foundationModule.homeParts`), gera os roteiros, os lotes ElevenLabs, os índices de edição, o `README-producao.md`, os storyboards, o `cenas.json` e os lotes `vozes/debinha-videos` e `dede-videos.elevenlabs.txt` |
| [conferir.py](conferir.py) | Conferência dos 26 clipes: fonte, voz, molde, cena, vozes (pelas regras comuns de [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)), respostas guardadas do Faça você e pontuação (só biblioteca padrão) |

## Elenco e figurino

A família dos cursos para pais vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)). A Helena é a professora e, nas cenas, também a mãe: ela fala com quem assiste como mãe, como no piloto de *Pensar também se treina*, e a família é a mesma (Júlio, Debinha de 8 anos e Dedé de 12).

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Figurino de professora do acervo nas aberturas e nas pausas; roupa de casa (camada do rig) quando está na cena da família, sempre com o pingente dourado. | Voz de todos os clipes próprios. Abre cada clipe com a situação de casa, sai do quadro quando a demonstração precisa da tela inteira (a voz continua) e volta para a pergunta e para o cartão Nesta semana. Nas pausas, fica em `escuta`, com a boca em repouso. |
| Júlio | `julio` | Base do acervo, com a camiseta azul-marinho e roupa de casa. | O pai. Aparece em casa (as contas, as dez fichas, a leitura em voz alta na atividade, o carro lavado, o plano da família) e **não fala**: a voz dos clipes é a da Helena. Não dá aula. |
| Debinha | `debinha-crianca` | Vestido rosa e legging do acervo infantil; pijama, avental ou casaco como camada. | 8 anos, faixa Explorador. Fala uma frase com a própria voz nas aulas 1, 5, 11, 13, 16, 17 e 20 (lote [debinha-videos](../vozes/debinha-videos.elevenlabs.txt)). |
| Dedé | `dede-inventor` | Versão Inventor do acervo, com o azul-marinho e o tênis vermelho; uniforme da escola ou roupa de festa como camada. | 12 anos, faixa Inventor. Fala uma frase com a própria voz nas aulas 2, 3, 4, 6, 7, 9, 12, 14, 18 e 19 (lote [dede-videos](../vozes/dede-videos.elevenlabs.txt)). Aos quinze, imaginado, entra como `dede-visionario` num quadro de borda pontilhada (aula 19, clipe 2), sem fala. |
| Figurantes | a avó, os amigos do Dedé, o caixa, o feirante | Adultos e crianças de fundo, sem rosto detalhado. | Só ambientam; nunca recebem destaque nem voz. |

A Debinha e o Dedé dizem uma frase deles (uma vontade, uma dúvida, uma aposta ou um plano), nunca a resposta, no máximo num clipe por aula e nunca na pausa. A frase é uma frase inteira da fala: a Helena grava o clipe inteiro e o Estúdio troca o trecho pela voz deles (`dialogos`); só articula a boca quem fala; ninguém conta o que eles disseram. O índice de cada troca está no `.edicao.json` do clipe. Ouvir um teste de voz antes de gravar: se soar como adulto imitando criança, a frase volta para a narração da Helena.

O **Zappy** não entra nos clipes dos pais. Ele já abre o curso no primeiro clipe do Realizador ("Eu fico nas atividades, mas hoje vim dar um oi") e, para adultos, fica nas atividades, como pede o contrato.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `apresentar`, `apontar-d`, `apontar-e`, `palma`, `contar-dedos`, `pensar` | Helena | Apresentar e apontar existem na frente; `contar-dedos` (um a quatro), `palma` e `pensar` faltam desenhar. |
| `escuta` | Helena, nas 26 pausas | Falta desenhar; é a pose mais usada. |
| Helena agachada na altura da criança | Helena (aula 17) | Falta desenhar, como variação de `escuta`. |
| `falando` | Debinha criança e Dedé Inventor, uma frase cada | Falta a boca articulada das duas versões. |
| Expressões `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita` e a pose `surpresa` | Debinha, Dedé e Júlio | Faltam os conjuntos de olhos, sobrancelhas e boca de Debinha criança e Dedé Inventor; os do Júlio também. |
| Segurar objeto | Debinha (nota, pote, carteira, lápis), Dedé (celular, tênis, envelope, caderno), Júlio (fichas) | Falta a mão fechada segurando, com o objeto como peça separada. |

## Cenários

A casa da família é a base: os cenários saem de quatro módulos e de telas desenhadas, com painel lateral fixo para a demonstração.

| Base | Cenários do `cenas.json` | Construção |
| --- | --- | --- |
| Casa | `cozinha-casa`, `quarto-dede`, `quarto-debinha`, `sala-jantar`, `sala-celular`, `escritorio-casa`, `mesa-estudo` | Cozinha com a mesa e o calendário da geladeira, os dois quartos, a mesa do jantar com a TV desenhada, o sofá, o canto do computador e a mesa de estudo, cada um com um painel lateral. |
| Comércio | `mercado-caixa`, `vitrine-shopping`, `loja-esportes`, `feira-bairro`, `cantina-escola` | Caixa com a prateleira baixa, vitrine com placa de oferta, parede de tênis, bancas da feira e a cantina com a placa de preços. |
| Fora de casa | `festa-escola`, `sala-avo` | Pátio da festa com duas barracas; sala da avó com o calendário. |
| Imaginação | `imaginacao-futuro` | Quadro com borda pontilhada, para o Dedé de quinze anos. |

Telas (celular, TV, jogo, aplicativo, computador) são desenhadas, sem marca, logotipo, tela real de banco ou de jogo, link legível ou número. Notícia, anúncio, mensagem e vídeo levam selo de exemplo. Nenhum extrato, conta ou valor da casa de verdade aparece.

## Objetos e mecanismos

Os 126 objetos estão por clipe no `cenas.json`. Três se repetem e vêm primeiro:

- **`regua-idades`:** a régua de quatro degraus (5 e 6, 7 a 10, 11 e 12, 13 a 17), na base do painel, presente nos catorze Em casa e na aula 15. Cada degrau acende quando a fala chega naquela idade, com um ícone (ficha, troco, porcentagem, juros). É a marca visual de "do tamanho de cada idade".
- **`cartao-pergunta`:** o cartão da pausa, com o desenho da situação e um lugar vazio (balão, linha, etiqueta ou coluna em branco).
- **`cartao-nesta-semana`:** o cartão do fim de cada clipe, com o ícone da ação da semana e uma linha em branco. É o último quadro.

Os mecanismos são os do contrato: **barra em escala fixa** (a meta, o preço, a mesada que compra menos, o salário em três partes), **contar** (as partes de dez, os lanches, os degraus), **separar e juntar** (a pasta de adulto, a reserva, as duas listas, o presente), **trajeto** (quem guarda o dinheiro, quem paga, o caminho do código até o adulto e o canal oficial), **comparar lado a lado** e **lugar vazio pulsando** no cartão da pergunta e no Nesta semana.

## Regras de cena deste curso

- Cada clipe percorre o molde: situação em casa, ideia, demonstração, pergunta com pausa e o que fazer nesta semana. O último quadro é o cartão Nesta semana, com a linha em branco.
- Números escritos só onde a fala os usa, como cartão ou etiqueta, com no mínimo 56 px; câmera parada enquanto há número para ler.
- Na pausa, a imagem para, a Helena fica em `escuta` com a boca em repouso, ninguém se mexe, nenhum som toca e nada se revela.
- A palavra "pais" não aparece na tela nem na fala: a Helena fala com você, com a família e com quem cuida.
- Som só confirma uma mudança (a maquininha, o cadeado que fecha) e nunca indica certo ou errado.
- A faixa de legenda (y de 922 a 1022) fica livre.

## Ligação com o Faça você

- **Aulas 1 a 14:** os clipes 1 e 2 do Realizador terminam montando dois casos e pedindo um palpite. O Faça você destas aulas resolve exatamente esses dois casos, com os mesmos dados ([praticas-adultos/fundamentos.py](../../../../aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/fundamentos.py), a partir do Faça você do Realizador). O Em casa vem entre os vídeos e a prática e não diz nenhum número dos dois casos (o `conferir.py` recusa). A instrução do segundo momento repete o convite do Em casa (coluna da família de `praticas-adultos/mediacao.txt`).
- **Aulas 15 a 20:** dois casos de acompanhamento por aula ([praticas-adultos/responsaveis.txt](../../../../aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/responsaveis.txt)), sempre numa situação diferente das do vídeo; o vídeo ensina o princípio e a atividade pede que a pessoa o aplique. O `conferir.py` recusa, na fala, a resposta de cada caso.

## Ordem de produção

1. A família na casa: Helena em roupa de casa, Júlio, Debinha criança e Dedé Inventor com as expressões, a mão que segura e a boca articulada; a `regua-idades`, o `cartao-pergunta` e o `cartao-nesta-semana`.
2. Aulas 1 a 3 Em casa (mercado, vitrine, quarto do Dedé), que validam a família, a régua, a pausa e a troca de voz.
3. Aulas 15 a 17 (as contas, a feira, a mesada, as tarefas, o caixa, o jogo).
4. Os demais Em casa e as aulas 18 a 20.
5. Teste com três famílias de idades diferentes antes de fechar a gravação em lote.

## Regenerar e conferir

Na raiz do repositório:

```bash
python docs/aulas-interativas/pais/educacao-financeira/producao-flat2d/gerar.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py
python docs/aulas-interativas/pais/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py --check
```

O `gerar.py` preserva a seção "Faça você nas aulas" que o `praticas-adultos/gerar.ts` escreve no fim do roteiro das aulas 15 a 20 e troca só o miolo dos `.roteiro.html` delas; o HTML inteiro, o PDF e o Word da apostila, o `materiais/apostila-conteudo.json` e o `index.html` saem no workflow `olitef-review`. O `construir.py` desse workflow mantém o Na tela dos pais (ele só escreve o Na tela genérico nos públicos sem storyboard).
