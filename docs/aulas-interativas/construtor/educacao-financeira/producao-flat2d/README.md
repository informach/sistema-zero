# Educação financeira · Construtor · produção em flat 2D

Antes de gravar, use o [mapa de roteiros, cenas e manifestos](../../REVISAO-2026-12-28.md). Nas aulas com computador, siga o [passo a passo da tela](../../simuladores/producao.md) e use o manifesto em `simuladores/cursos`.

Vinte e seis clipes em treze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). Duração estimada pela fala: 2053 s no total, de 64 a 109 s por clipe, já com 3 a 7 s de pausas de participação em cada um (uma ou duas pausas por clipe).

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e de cada aula, com o que foi corrigido na fonte |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-13.storyboard.md](aula-13.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 26 clipes, para montar no EdiSVG |
| [gerar_storyboards.py](gerar_storyboards.py) | Fonte dos storyboards, do `cenas.json` e dos lotes de voz do Zappy, do Dedé e da Debinha (`vozes/*-videos.elevenlabs.txt`): a cena, a atuação, as pausas e as falas de cada um, num só conjunto de dados |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Histórico de 22/12/2026. Não reaplicar sobre a revisão de 28/12. As fontes atuais são `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json` e dos storyboards (só biblioteca padrão) |
| [alinhar_prerequisitos.py](alinhar_prerequisitos.py) | Alinha o pré-requisito das atividades dos jogos ao título atual de cada parte (com `--check`, só confere) |
| [jogos_dicas_20261222.ts](jogos_dicas_20261222.ts) | Registro das 144 trocas de texto dos jogos do Construtor que davam a resposta antes da hora (com `--dry`, só confere) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. Mudou a fala, rode o gerador da faixa, o `gerar_storyboards.py` e o `conferir.py` (ver o fim deste arquivo).

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. No Construtor, Dedé e Debinha ainda usam o desenho infantil oficial, o mesmo da Faísca e do Explorador; a versão de 11 a 12 anos (`dede-inventor`, `debinha-inventor`) só entra no Inventor. O que marca os 9 e 10 anos é a atuação (cuidam do caixa da turma, anotam, comparam, conferem a conta) e um figurino de cena mais variado e mais de rua: avental da feira, mochila, boné, casaco, uniforme. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Professora, como no acervo: blusa transpassada em tom de amora, pingente dourado, calça grafite e sapatilha caramelo. Sem troca de figurino: ela conduz de fora da história. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta e o convite. Na primeira aula, ela se apresenta e abre o curso. Nas pausas fica em `escuta`, com a boca em repouso. |
| Debinha criança | `debinha-crianca` | Base: vestido rosa de gola clara, legging azul-marinho, sapatilha rosa e óculos magenta. Figurinos de cena, sempre com um rosa: avental da feira com crachá rosa (aula 1), roupa de casa, camiseta rosa larga e calça de moletom (aulas 2, 8 e 10), mochila rosa nova nas costas (aula 6) e uniforme da escola com casaco rosa (aula 13). | Protagonista das histórias de casa e da família: os cartazes, o lanche da semana, o jogo de tabuleiro, a mochila, a excursão, a poupança da avó, o título dos estudos, a compra pela internet. Fala uma frase curta com a própria voz em 6.1, 8.1, 10.1 e 13.1. |
| Dedé criança | `dede-crianca` | Base: camiseta azul-marinho com estrela amarela, calça escura, tênis vermelho e óculos pretos. Figurinos de cena, sempre com o tênis vermelho: avental da feira com crachá azul (aulas 1, 4 e 5), mochila azul (aulas 2 e 8), boné azul-marinho e, meses depois, casaco azul-marinho com zíper (aula 6) e casaco na venda da ação (aula 12). | Protagonista das histórias da turma e da rua: a papelaria, a caixa de tintas, a faixa de papel, o empréstimo de brincadeira, a banca, o passeio, a ação da sorveteria, as figurinhas. Fala uma frase curta com a própria voz em 2.1, 3.1, 5.1 e 12.1. |
| A avó | `figurante-avo` | Figurante adulta da família, no mesmo traço e sem rosto detalhado: cabelo branco curto, cardigã lilás e bolsa. Nunca fala. | Adulto de confiança das cenas de dinheiro de verdade: paga o Pix (aula 1), deposita (aula 8), guarda na poupança e compra o título (aula 10), tem os depósitos protegidos (aula 11) e ajuda na compra pela internet (aula 13). |
| Figurantes | `figurante-papeleiro`, `figurante-padeiro`, `figurante-atendente`, `figurante-jornaleiro`, `figurantes-copom`, `figurante-mecanico`, `figurantes-familias`, `figurante-familia`, `figurante-vizinho`, `figurantes-fila`, `figurante-amigo` | Adultos e crianças de fundo, sem rosto detalhado, vestidos pela função: dono da papelaria de colete, padeiro de touca e avental branco, atendente do banco de brincadeira de camisa clara e crachá sem logotipo, jornaleiro de boné, membros do Copom de terno e blazer, mecânico de macacão, vizinho aposentado de cardigã, fila da sorveteria de roupa de verão, amigo de Dedé com camiseta listrada. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

O Zappy entra em dez clipes (1.1, 2.2, 3.2, 4.1, 5.2, 6.2, 7.1, 9.1, 11.2 e 13.2), a abertura do curso incluída (1.1), com uma dúvida curta ou um engano de um exemplo do próprio vídeo que a cena desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), uma frase só, e a Helena responde pelo nome na frase seguinte, sem repetir o que ele disse (arte oficial, pose `falando`; regras em `zappy_no_video.py`). Ele fica longe do resultado, não se mexe nas pausas e nunca dá a resposta do vídeo nem do Faça você. Na página, continua orientando o Faça você.

A Debinha diz uma frase curta com a própria voz em quatro clipes (6.1, 8.1, 10.1 e 13.1) e o Dedé, em quatro (2.1, 3.1, 5.1 e 12.1), nos lotes [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt): o que querem, sentem ou estão fazendo, ou uma opinião que a cena confere, até 10 palavras, no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você. A voz é de criança de 9 e 10 anos; ouvir um teste antes de gravar o curso e, se soar como adulto imitando, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém. Júlio não entra neste curso.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal. |
| `escuta` | Helena, em todas as pausas e no fim de cada clipe | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena (quase todas as aulas), Debinha e Dedé | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena (aulas 1 a 8, 11 a 13), com até quatro dedos | Falta desenhar, com um a cinco dedos levantados. |
| `surpresa` | Helena (aulas 7, 9 e 11) e Debinha (aula 13) | Falta desenhar. |
| `comemorar` | Debinha (aula 6) e Dedé (aula 12), em versão curta | Falta desenhar (punho para cima, meio pulo). |
| Segurar objeto | Debinha (carteira, moeda, mochila), Dedé (faixa de papel, barra azul, pedacinho da ação, figurinhas), a avó (celular, cartão do título) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Dobrar e abrir a faixa | Dedé (aula 4) | Falta: dois quadros de dobra, sem animar o papel por inteiro. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita` | Todos | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação. `neutra` existe. |
| `falando` | Dedé (2.1, 3.1, 5.1 e 12.1) e Debinha (6.1, 8.1, 10.1 e 13.1), uma frase cada | Falta a boca articulada da versão criança; só articula a boca quem está falando. |
| Zappy `falando` | Zappy, uma vez em cada um dos seus dez clipes | Pose oficial do projeto do Zappy. |

## Cenários

Nenhum dos cinco cenários do acervo (`art/aulas/flat-2d/ilustracoes.json`) serve inteiro a este curso. Para economizar, ele usa as peças modulares do Explorador (balcão, vitrine, mesa e rua) e acrescenta poucas peças novas.

| ID | Aulas | O que é | Construção |
| --- | --- | --- | --- |
| Mesa modular | 1, 2, 4, 8, 9, 11, 13 | Mesa de madeira vista de frente e de cima. | Base de `sala-turma`, `mesa-colunas`, `mesa-faixa`, `mesa-caixas`, `mesa-contratos`, `mesa-siglas`, `cartoes-setas` e `mesa-figurinhas`. |
| Vitrine modular | 2, 4, 6, 11 | Fachada com vitrine, toldo e etiqueta. | Base de `vitrine-papelaria`, `vitrine-bicicleta`, `vitrine-mochila` e `vitrine-escudo`. |
| Balcão modular | 1, 5, 6, 12 | Balcão de madeira com toldo trocável. | Base de `padaria-contas`, `banco-brincadeira`, `banca-cesta` e `sorveteria`. |
| Rua da cidade | 7, 10, 12 | Rua com calçada, casas baixas, padaria, oficina, escola, posto de saúde, pracinha e um prédio de colunas sem bandeira, brasão nem texto. | Base de `rua-manha`, `rua-governo` e `feira-bolsa`. |
| Casa de Debinha | 2, 3, 8, 10, 13 | Sala com estante, mesa e computador desenhado. | Base de `computador-lojas`, `estante-cofrinho`, `casa-extrato`, `casa-calendario` e `computador-casa`. |
| `quadro-planos` | 5 | Quadro de duas linhas e três colunas, em diagrama. | Novo. |
| `jornal-copom` | 7 | Jornal com selo de exemplo, mesa do Copom e escala da taxa. | Novo; o prédio de colunas é o da rua. |
| Painel fictício | 12 | Painel de computadores sem botões, números reais nem marca. | O mesmo do Explorador. |

## Objetos

O dinheiro aparece como notas e moedas desenhadas, sem a arte real do Banco Central, e como barras e blocos em escala fixa quando a conta passa de dez: cada clipe que compara valores usa a mesma escala nos dois lados. Nos juros, a barra azul é o capital e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista. Letras e siglas entram como cartão, com no mínimo 56 px.

| ID | O que é | Estados | Aulas |
| --- | --- | --- | --- |
| `barra-blocos`, `barra-meta`, `barra-saldo`, `barra-cem`, `barra-cento-dez`, `barra-resultado` | Barras de valor em escala fixa | vazia, com parte, cheia, com cadeado | 1, 3, 6, 8, 12 |
| `nota-dez`, `nota-cinquenta`, `moeda`, `moeda-centavos` | Dinheiro desenhado, sem arte real | parado, em movimento | 1, 2, 6, 10 |
| `cadeado-reserva`, `cadeado`, `ponteiro` | Reserva travada; o combinado travado e o que acompanha uma referência | fechado; ponteiro parado ou balançando | 1, 6, 9, 10, 13 |
| `caixa-conta`, `seta-pix`, `predio-banco`, `celular`, `meme-notas-asas`, `etiqueta-limite`, `extrato-quatro-linhas` | Pix, saldo e limite | tela acesa, etiqueta tracejada | 1 |
| `meme-bolo-balcao` | Meme da troca direta | 2 s | 1 |
| `cartaz-relogio`, `balao-pensamento`, `tres-colunas`, `cartolina`, `verba` | Escolha e pressão do anúncio | piscando uma vez, lugar vazio pulsando | 2 |
| `folha-colunas`, `bilhete-passeio`, `quadro-plano`, `cartoes-despesa` | Entradas, saídas e o que fica no plano | dentro ou fora das colunas | 2 |
| `paginas-loja`, `linha-frete`, `selo-entrega`, `quadro-tres-colunas`, `quadro-quatro-colunas` | Preço com tudo junto | coluna fechada, aberta, tracejada | 3, 13 |
| `cofrinho`, `bloco-dez`, `faixa-semanas` | Meta e aportes | semana vazia pulsando | 3, 10 |
| `faixa-papel`, `etiqueta-porcento` | Partes de um total | dobrada, aberta, com contorno | 4 |
| `barra-segmentos`, `tesoura`, `etiqueta-desconto` | Décima parte e nova base | segmento cortado | 4 |
| `barra-azul`, `barra-dourada`, `seta-base`, `chave-montante`, `quadro-planos`, `meme-bola-neve`, `selo-brincadeira` | Capital, juros e montante; simples e compostos | coluna vazia pulsando | 5, 9 |
| `cartaz-parcelas`, `recibo`, `calendario-meses`, `total-parcelado` | Parcelas como compromisso | em fila, em pares, com cadeado | 6 |
| `pacote-figurinhas`, `foto-moldura`, `etiquetas-cidade`, `lupa`, `cesta-compras` | Poder de compra e inflação | foto no canto | 6 |
| `jornal`, `selo-exemplo`, `etiqueta-pao`, `noticia-selic`, `mostrador-ponteiro`, `mesa-copom`, `cartao-unidade`, `escala-taxa` | Notícia da Selic | escala em 10 e em 12, cartão riscado | 7, 9 |
| `barra-pao`, `saco-farinha`, `barra-farinha`, `bicicleta`, `caixa-pib`, `casas-interrogacao` | Produção e PIB | barra encaixada, caixa pequena e grande | 7 |
| `extrato`, `bloco-quinze`, `etiqueta-prevista`, `calendario` | Aporte e rendimento | etiqueta tracejada fora da barra | 8 |
| `calendario-semana`, `onibus`, `caixa-aberta`, `caixa-cadeado`, `linha-data`, `lugares-vazios` | Liquidez | trancada, aberta | 8 |
| `cartao-contrato`, `legenda-lateral`, `seta-emprestimo`, `seta-volta` | Renda fixa | legenda montada aos poucos | 9, 10, 11 |
| `cartao-sigla`, `meme-sopa-letrinhas`, `grupo-ponteiro`, `grupo-cesta` | Referências de juros e de preços | solto, no grupo | 9 |
| `gaveta`, `caderneta`, `calendario-dois-meses`, `bolo-aniversario`, `linha-tempo` | Poupança e aniversário | caminho dividido | 10, 12 |
| `escola`, `posto-saude`, `pracinha`, `predio-governo`, `balao-contas`, `legenda-regras`, `cartao-titulo` | Título público | seta pela metade | 10 |
| `cartao-cdb`, `cartao-rdc`, `cartao-rdb`, `cartao-debenture`, `cartao-acao`, `casa-cooperativa`, `fabrica-bicicletas`, `meme-pizza` | Quem deve e quem é sócio | com seta, sem seta | 11, 12 |
| `escudo-fgc`, `folha-regras`, `faixa-grupo`, `ficha` | Proteção com limite | escudo cobrindo, parado | 11 |
| `fachada-quebra-cabeca`, `sol` | Ação da sorveteria | pedacinho na mão | 12 |
| `pedacinhos-lojas`, `feira-pedacinhos`, `painel-ficticio`, `cartao-b3`, `cartao-ibovespa`, `contorno-tracejado`, `meme-placar`, `jogadores`, `cartoes-virados` | Bolsa e índice | contorno tracejado, cartões virados | 12 |
| `computador`, `anuncio-mochila`, `relogio-contagem`, `pagina-loja`, `balao-mensagem` | Pressa e senha | sem link, botão nem campo de dados | 13 |
| `balao-pergunta`, `figurinhas`, `icone-olho`, `icone-sublinhado`, `icone-lupa`, `icone-visto`, `cartao-questao` | Ler a pergunta | palavra sublinhada | 13 |

## Mecanismos do curso

- **Barra em escala fixa:** reserva, meta, saldo, cesta, resultado da ação e as barras da questão de prova. Duas barras comparadas ficam alinhadas pela esquerda, na mesma escala.
- **Separar e juntar:** centavos que formam um real (aula 1), a décima parte (aulas 4 e 5), a farinha dentro do pão (aula 7), o desconto que sai uma vez só (aula 13).
- **Mover e trajeto:** origem e chegada sempre à vista; o dinheiro nunca some no caminho nem se duplica (Pix, depósito, empréstimo, título).
- **Lugar vazio pulsando:** a semana da meta (aula 3), a coluna do segundo período (aula 5), os lugares das outras perguntas de risco (aula 8) deixam a vez com a criança.
- **Copiar:** a foto da compra de antes (aula 6) fica até o fim do clipe.
- **Legenda fixa:** na aula 9 a legenda abre na lateral e não sai mais; ela mostra cadeado, ponteiro e os dois juntos, e nunca a resposta de um cartão que a criança ainda vai classificar.
- **Troca de estado:** placa que pisca uma vez, cadeado, ponteiro, folha do calendário, seta que se apaga.

## Regras de cena deste curso

- Números escritos só onde a fala os usa e a criança vai encontrá-los no Faça você; letras e siglas entram como cartão, com no mínimo 56 px.
- Preserve o ritmo da conversa. Após uma pergunta, complete apenas o tempo que faltar para a criança observar ou responder. Mantenha o quadro visível, sem pistas de acerto. Confira a troca de voz e a boca de quem está falando. Em vídeo conjunto, reserve três segundos de corte entre as partes.
- Ao terminar a primeira parte, deixe uma pergunta sobre o exemplo. No fim da segunda, mostre os dois casos em sequência e volte ao primeiro, com os espaços vazios. Nenhuma peça entra sozinha.
- Som só confirma uma mudança (o encaixe, o cadeado que abre) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, logotipo, bandeira, brasão, tela real de Pix ou de corretora. Jornal, notícia, contrato e anúncio levam selo de exemplo.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

O momento Como no vídeo retoma a primeira situação e propõe uma pergunta nova. Agora outro caso muda a situação. Ao mostrar os cartões, acompanhe a ordem do enunciado. Quando há mais peças do que espaços, a criança é avisada de que uma peça sobra. Não aponte qual.

| Aula | Clipe 1 modela | Clipe 1 deixa em aberto | Clipe 2 deixa para a criança | Cenas |
| --- | --- | --- | --- | --- |
| 1 | Reserva de quarenta e kit de papel e canetas por quarenta | O troco de uma nota de cinquenta | Quais movimentos já mudaram o saldo de hoje | 1 e 2 |
| 2 | Já tem, faz falta, cria pressa | O que fazer quando a cartolina é doada | Quais despesas entram no saldo da semana da turma | 3 e 4 |
| 3 | Total com entrega: B sai dois reais mais barata | O que muda se o frete de A baixar | Em que semana a meta de noventa e cinco chega | 5 e 6 |
| 4 | Metade, um quarto e o todo da faixa de quarenta | Quanto vale um quarto de oitenta | O preço do jogo de cem depois de dois descontos | 7 e 8 |
| 5 | Juros simples de dois períodos sobre oitenta | Quanto do montante é só de juros | O total de cada plano no segundo período | 9 e 10 |
| 6 | Quatro parcelas somam cem | O que os dois preços permitem afirmar | O que acontece com a cesta de cento e dez | 11 e 12 |
| 7 | Selic de dez para doze, dois pontos percentuais | Se a padaria é obrigada a aumentar o pão | Se o PIB mostra quanto cada família ganhou | 13 e 14 |
| 8 | Saldo de hoje com o aporte, sem a previsão | De onde veio a diferença do mês seguinte | O que mais pode dar errado além da data | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida com a legenda | Que parte da regra híbrida continua igual | Se a notícia de preços basta para o contrato do CDI | 17 e 18 |
| 10 | Depósito, retirada possível e aniversário | O que leva quem tirou tudo no dia vinte | Se o devedor muda de um título para o outro | 19 e 20 |
| 11 | CDB, RDC e debênture são dívida; ação é participação | Como muda o papel de quem troca a debênture pela ação | Se dois depósitos do mesmo grupo contam juntos no limite | 21 e 22 |
| 12 | Compra, dividendo e venda: dois reais, sem taxas | A conta com a venda por quarenta e seis | Se o Ibovespa em alta quer dizer que toda ação subiu | 23 e 24 |
| 13 | Frete e desconto: as lojas empatam; senha não se manda | (a regra da senha é ensinada por ser de segurança) | A palavra que decide e os dados da questão dos juros | 25 e 26 |

## Ordem de produção

1. Barras em escala fixa, notas e moedas desenhadas, mesa, vitrine e balcão modulares, a avó e as poses `escuta`, `pensar`, `contar-dedos` e segurar objeto: servem a quase todas as aulas.
2. Aulas 1 a 3 (caixa da turma, Pix, papelaria, colunas, lojas A e B, cofrinho), que validam o elenco, as barras e as pausas.
3. Aulas 4 a 8 (faixa, descontos, juros, parcelas, figurinhas, Selic, PIB, liquidez).
4. Aulas 9 a 13 (legenda, siglas, poupança, Tesouro, cartões e setas, escudo, sorveteria, bolsa, compra pela internet, questão de prova).
5. Teste com três crianças da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, direção de voz em `voiceTags`, Na tela em `screenDirection`) e `roteiros/faca-voce.json`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa construtor
(cd docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais && python faisca_pratica.py --construtor)
node_modules/.bin/biome format --write docs/aulas-interativas/construtor/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/alinhar_prerequisitos.py
bun docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/gerar-jogos.ts
bun test packages/core/tests/aulas-construtor-financas.test.ts
```

O primeiro comando refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Construtor em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O segundo refaz a prática e o lote de voz do Zappy (com `--check`, só confere). O `gerar_storyboards.py` refaz os treze storyboards, o `cenas.json` e os lotes de voz do Zappy, do Dedé e da Debinha e recusa âncora que não está na fala. Se um título de parte mudou, o `alinhar_prerequisitos.py` e o `gerar-jogos.ts` levam o título novo às atividades dos jogos. Os textos dos jogos ficam em `packages/core/src/activity-games/construtor-*.json`; depois de mexer neles, rode o `gerar-jogos.ts` e `bun test packages/core/tests/activity-games-construtor-financas.test.ts`. O HTML, o PDF e o Word da apostila, os HTML das bibliotecas e o `roteiros/README-producao.md` saem no workflow `olitef-review`.
