# Pensar também se treina · Produção em flat 2D

Pasta de produção dos 22 vídeos do curso para pais, mães e responsáveis por crianças e adolescentes de 5 a 17 anos, no formato do [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). É o piloto dos pais da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), linguagem **Entender para aplicar**: situação real da casa, ideia, demonstração, pergunta com pausa e o que fazer nesta semana. Como a proposta decide, a Helena abre o curso, a família entra pela cena da quinta à noite e a folha do Dedé mostra cinco pedidos "urgentes": o papel desliza, cobre quatro linhas e a primeira fica legível.

| Arquivo | Para quê |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e o que foi corrigido |
| [ALINHAMENTO.md](ALINHAMENTO.md) | O Guia de Perfis Pedagógicos (o papel do responsável e as orientações por faixa do filho) e a BNCC que os filhos praticam nas atividades de casa |
| `aula-1.storyboard.md` … `aula-8.storyboard.md` | Os clipes de cada aula, plano a plano, com âncoras na fala |
| [cenas.json](cenas.json) | Contrato de cena dos 22 clipes, para montar no EdiSVG |
| [conferir.py](conferir.py) | A conferência do curso |
| [gerador/](gerador/) | `cenas_dados.py` (cena, atuação, pausas e último quadro de cada clipe) e `gerar.py` |

A fala manda e mora nos roteiros (`../pensar-tambem-se-treina-aula-N.roteiro.md`, bloco "Fala para ElevenLabs"). O storyboard cita a fala exata e nunca a reescreve. A voz da Helena de cada aula está no `.elevenlabs.txt` da aula, com as direções de voz da casa e `[long pause]` entre os clipes. As falas do Zappy, da Debinha e do Dedé estão em [vozes/](../vozes/): `zappy-videos`, `debinha-videos` e `dede-videos.elevenlabs.txt`, uma fala por bloco, na ordem dos clipes.

## Como mudar uma fala ou uma cena

1. Mude a fala no roteiro da aula; a cena, em `gerador/cenas_dados.py` (a âncora precisa ser um trecho exato da fala, sem as tags).
2. Na raiz do repositório:

```sh
python docs/aulas-interativas/pais/pensar-tambem-se-treina/producao-flat2d/gerador/gerar.py --escrever
bun docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts pensar-tambem-se-treina
python docs/aulas-interativas-tecnico/recursos/pensar-tambem-se-treina/gerar-leitura.py
python docs/aulas-interativas-tecnico/recursos/pensar-tambem-se-treina/gerar-fichas.py
python docs/aulas-interativas/pais/pensar-tambem-se-treina/producao-flat2d/conferir.py
```

`gerar.py --escrever` refaz o Na tela de cada clipe nos roteiros, os storyboards, o `cenas.json` (formatado com o Biome) e os lotes de voz. Sem `--escrever`, só confere e mostra o tamanho, a duração estimada, as pausas e quem fala. Ele recusa âncora ausente, repetida ou fora de ordem, `[short pause]` sem pausa no storyboard (e o contrário), clipe sem pausa, pausa com alguém se mexendo além da Helena em `escuta`, plano, mecanismo, pose ou expressão fora do vocabulário do contrato, alvo fora do acervo do clipe, direção de voz fora da lista da casa, travessão, a frase de quem fala sem o tom do lote na voz da Helena, o Zappy, a Debinha e o Dedé fora do contrato (`conferir_zappy` e `conferir_criancas` de [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)), o Zappy fora da abertura ou em mais de dois clipes e a Debinha ou o Dedé em mais de um clipe por aula. O `conferir.py` roda o gerador, prova que nada gerado está desatualizado (e devolve os arquivos como estavam), confere a voz, a edição, a leitura e as fichas, recusa "o Dedé disse…", "pais" na fala e marca de brinquedo, e recusa prática ou desafio que repita o caso que o vídeo já resolveu.

As fichas das aulas (`pensar-tambem-se-treina-aula-N.md`) saem do manifesto por `gerar-fichas.py`; a leitura, das falas e dos blocos por `gerar-leitura.py` (com as frases do Zappy, da Debinha e do Dedé entre aspas); a apostila, por `gerar-apostila.py`. Editar uma ficha, a leitura ou o Na tela à mão faz a próxima geração desfazer a edição.

## Como montar um clipe

1. Gerar a voz da aula no ElevenLabs com a voz da Helena e o tempo de cada caractere. A Helena grava o clipe inteiro, inclusive a frase do Zappy, da Debinha ou do Dedé; na montagem, a tomada de quem fala (dos lotes em `vozes/`) entra no lugar dessa frase (`dialogos` do Estúdio), e só a boca de quem fala mexe. A Debinha tem voz de criança de 8 anos e o Dedé, de 12: ouvir um teste antes de gravar o curso; se soar como adulto imitando criança, a frase volta para a narração da Helena (o master já a tem). A duração do storyboard é estimativa (13,5 caracteres por segundo mais as pausas).
2. Abrir o cenário e o elenco do clipe no EdiSVG (`cenas.json` → `cenario`, `elenco`, `objetos`).
3. Para cada linha da tabela, prender o evento à âncora: o primeiro caractere da âncora no áudio é o instante do evento.
4. Onde houver **Pausa de N s**, inserir N segundos de silêncio logo depois da pergunta, com a imagem parada, a boca em repouso e a Helena em `escuta`. Nada se revela antes do fim, ninguém se mexe e nenhum som toca. São 31 pausas nos 22 clipes: 5 a 6 s para uma conta curta ou uma previsão, que a Helena confirma em seguida, e 8 a 10 s para levar a ideia para a casa de quem assiste (que cena, que pergunta, que plano), que fica sem resposta.
5. Conferir o último quadro com o `terminaEm`.
6. Exportar e montar no EdiAula. Música baixa só na abertura e no fecho, nunca nas pausas; efeito sonoro só confirma uma mudança que já aconteceu.

Regras de cena: quadro 1920 × 1080 a 30 FPS, área segura x de 84 a 1836 e y de 92 a 1008, faixa y de 922 a 1022 livre para a legenda do player. Sem logo, nome do curso ou número da aula no quadro. Texto na cena só em números, rótulos curtos (no mínimo 56 px, até seis palavras) e nos cartões de comparação; a fala explica. A cena é **a casa, depois o esquema**: o clipe abre num lugar da família e vira diagrama no `quadro-de-ideias` quando a ideia precisa da tela (o mapa das funções, a tabela das pistas, a barra em escala fixa, a curva média). Câmera parada em conta, comparação e leitura. Quando a aula fala da plataforma (o cartão do Família, o Pensa, o pedido do Mural, a dica do mês), usar captura real com dados fictícios; o desenho nunca imita a interface. Nenhum dado pessoal aparece: cadernos, mensagens e arquivos são desenhos sem texto legível.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)), como a proposta pede para os cursos de pais: Helena, Júlio, Debinha criança e Dedé Inventor. Rosto, cabelo, óculos e cor-assinatura não mudam; o figurino é uma camada do rig.

| Id | Quem | Clipes | Figurino neste curso |
| --- | --- | --- | --- |
| `helena` | Professora e mãe, voz de todos os clipes | 22 | O figurino do acervo na abertura; em casa, o mesmo casaco aberto. Nas cenas do quadro de ideias, fica num canto como narradora. |
| `julio` | Pai, sem voz e sem dar aula | 4 (a1-abertura, a3-passos, a5-mostrar, a6-comparar) | Sobrecamisa cinza sobre a camiseta azul-marinho, como no acervo; na cozinha (a3-passos), um pano de prato no ombro (**falta desenhar**). |
| `debinha-crianca` | Filha, 8 anos. Fala em a5-mostrar, a6-mesada, a7-ponte e a8-plano | 14 | Vestido rosa com legging, como no acervo; na porta de casa (a8), mochila nas costas (**falta desenhar** a mochila). |
| `dede-inventor` | Filho, 12 anos. Fala em a4-persistir | 12 | Camisa aberta e jaqueta jeans do Inventor; no computador (a4-testar, a8-fechamento), o mesmo figurino, sentado (**falta a pose sentada**). |
| `zappy` | Vaga-lume, arte oficial. Fala na abertura (a1) e em a3-regra | 2 | Sem figurino. Poses `saudacao`, `falando`, `pensando`. |

**O Zappy** entra só em dois clipes, como o contrato pede para adultos ("no vídeo, raramente"). Na abertura, ele se apresenta ("Eu acompanho as crianças nas atividades, e hoje vim aprender junto.") e a Helena responde pelo nome. Em a3-regra, ele faz o palpite apressado que muita gente faz ("Essa é fácil: vai dobrando, então o próximo é oito."), e a Helena mostra que o sete também serve. Ele nunca dá a resposta e fica longe do cartão vazio.

**A Debinha e o Dedé** dizem uma frase curta com a própria voz em cinco clipes, no máximo um por aula, nunca no clipe do Zappy, na abertura ou numa pausa: o Dedé, desanimado ("Eu não sou bom em matemática.", tom `[thoughtful]`); a Debinha, chamando o irmão para testar o jogo, montando o plano dela (tom `[confident, clear, unhurried voice]`), reconhecendo a estratégia da gata e dizendo o que quer da manhã. Nenhuma frase responde a pergunta do vídeo, e a Helena nunca conta o que eles disseram.

Figurantes, sem voz, no mesmo traço e sem rosto detalhado: a criança do futebol (a1-treino), o menino do passe e os adversários (a7-ponte), a colega da sala de aula (a2-base) e o grupo do cartaz e da pesquisa (a7).

## Cenários

| Id | Lugar | Clipes |
| --- | --- | --- |
| `sala-de-jantar` | a mesa, os pratos e o relógio de parede, à noite | a1-abertura, a5-dividir, a6-comparar |
| `quadro-de-ideias` | fundo claro com a área de esquemas | a1-por-que, a2-base, a2-em-cima, a2-obra, a3-se-entao (e os cortes para o esquema dos outros clipes) |
| `campo-de-futebol` | campinho de bairro com cones e trave | a1-treino, a7-ponte |
| `mesa-de-estudos` | caderno, lápis e luminária | a3-regra, a4-nunca-viu, a4-testar, a4-persistir |
| `cozinha` | geladeira e mesa do café | a3-passos, a6-meta |
| `sala-de-estar` | sofá, tapete e TV desligada | a5-criar, a5-mostrar, a6-mesada, a7-conversa |
| `porta-de-casa` | porta, cabide, mochila e tênis | a8-plano, a8-fechamento |

## Objetos e diagramas

São 155 ids de objeto no `cenas.json`, todos vetoriais e no traço da família. Os que voltam em mais de uma aula e precisam ser iguais: a folha do pedido com cinco linhas e o papel que cobre quatro (a1, a2, a5), o caderno de registro (a1, a2), o caderno da Debinha (a1, a2, a4), as figurinhas e o brinquedo na vitrine (a1, a6), os blocos de montar (a2, a5), o cartão "Se ... então ..." (a3, a6), a caixa de ideias para depois (a5) e a garrafinha (a8). Os diagramas do quadro de ideias seguem a proposta: escala fixa nas barras (Pisa, cem reais), uma mudança por vez, resultado parado 2 s antes da próxima mudança e cor nunca como a única pista (forma e rótulo acompanham). A lista completa de cada clipe está na linha **Acervo usado** do storyboard.

**Falta desenhar** (além dos objetos): o pano de prato do Júlio, a mochila nas costas da Debinha e a pose sentada do Dedé. As poses de gesto da Helena usadas aqui (`apresentar`, `palma`, `contar-dedos`, `apontar-d`, `apontar-e`, `pensar`, `escuta`, `comemorar`, `repouso`) são as do contrato.
