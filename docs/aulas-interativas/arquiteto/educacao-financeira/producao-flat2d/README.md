# Educação financeira · Arquiteto · produção em flat 2D

> Para gravar, use o [caderno integrado por aula](../../simuladores/producao/educacao-financeira/) e o [manifesto correspondente](../../simuladores/cursos/educacao-financeira/). Este acervo documenta as cenas de base. O caderno inclui as demonstrações adicionais.

Vinte e oito clipes em catorze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias (11 a 17 anos). Duração estimada pela fala: 2923 s no total, de 83 a 137 s por clipe, já com 4 a 7 s de pausas de participação em cada um (uma ou duas pausas por clipe). O tempo é o que o conteúdo pede: cada clipe tem uma ideia, a situação, o exemplo com números e a pergunta que passa a vez.

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso, de cada aula, do Faça você e dos jogos, com o que foi corrigido na fonte |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-14.storyboard.md](aula-14.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 28 clipes, para montar no EdiSVG |
| [cenas_dados.py](cenas_dados.py) | Fonte única da cena, da atuação, das pausas, das falas do Zappy, do Dedé e da Debinha e do último quadro de cada clipe; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar_storyboards.py](gerar_storyboards.py) | Gera os catorze storyboards, o `cenas.json` e os lotes `vozes/zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt` a partir de `cenas_dados.py` |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Registro da revisão de 22/12/2026 aplicada a `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json`, dos storyboards, das respostas guardadas e das dicas do Faça você (só biblioteca padrão) |
| [alinhar_prerequisitos.py](alinhar_prerequisitos.py) | Alinha o pré-requisito das atividades dos jogos ao título atual de cada parte (com `--check`, só confere) |
| [jogos_dicas_20261222.ts](jogos_dicas_20261222.ts) | Registro das trocas de texto dos jogos do Arquiteto que davam a resposta antes da hora (com `--dry`, só confere) |
| [exemplos_20261222.ts](exemplos_20261222.ts) | Registro do "Ver exemplo" dos jogos do Arquiteto refeito para não passar pela resposta (com `--dry`, só confere) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. O Na tela de cada parte é montado das mesmas linhas de cena do storyboard, então os dois não se contradizem. Mudou a fala ou a cena, rode a sequência do fim deste arquivo.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. No Arquiteto entram as versões de 13 a 14 anos, `dede-arquiteto` e `debinha-arquiteto`: proporção mais próxima da adulta que no Inventor, postura de quem compara, justifica e revê, expressões contidas e humor que vem da situação. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Figurino de professora do acervo, sem troca: ela conduz de fora da história. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta. Na primeira aula, ela se apresenta e abre o curso. Nas pausas fica em `escuta`, com a boca em repouso. Júlio não entra neste curso; ele fica para as aulas de design e a formação de professores. |
| Debinha Arquiteto | `debinha-arquiteto` | Base do acervo: cardigã rosa sobre blusa creme, jeans, tênis claro e óculos magenta. Figurinos de cena, sempre com um rosa: camiseta do clube de fotografia (aula 1), roupa de treino com o tênis rasgado (aula 2), moletom de ficar em casa (aulas 3, 8, 9 e 13), mochila da escola no ponto de ônibus (aula 6), casaco leve na casa da avó (aula 11) e o cardigã de base na compra pela internet (aula 14). | Protagonista das cenas de dinheiro que ela administra: a mostra de fotos, o tênis, o celular trincado, a semana de ônibus e lanche, a tesouraria da viagem, os contratos, as siglas da avó, o fone, a mochila. Fala uma frase curta com a própria voz em 2.1, 3.2, 6.2, 13.1 e 14.1. |
| Dedé Arquiteto | `dede-arquiteto` | Base do acervo: moletom azul-marinho com capuz, jeans, tênis vermelho e óculos pretos. Figurinos de cena, sempre com o tênis vermelho: fone no pescoço editando vídeos (aulas 1, 2 e 13), crachá da comissão de formatura (aula 3), avental de oficina (aula 6), boné azul-marinho no show e na feira (aulas 7 e 8), camiseta do uniforme na sala de aula (aulas 12 e 14). | Protagonista das cenas do primeiro trabalho e da turma: a padaria, o mês das finanças dele, as camisetas, a pizza, a oficina do tio, a manchete, a vila da feira de ciências, o show, o anúncio do CDI, a avó e a poupança, a simulação da ação, a assinatura de música. Fala uma frase curta com a própria voz em 1.2, 8.2, 9.2 e 12.1. |
| A avó | `figurante-avo` | Figurante adulta da família, no mesmo traço e sem rosto detalhado: cabelo branco curto, cardigã lilás e bolsa. Nunca fala. | Adulto de confiança: a poupança (aula 10) e as siglas do aplicativo (aula 11). |
| Figurantes | `figurante-grafico`, `figurantes-clube`, `figurante-padeira`, `figurante-tio`, `figurante-amigo`, `figurante-adulto`, a mesa do Copom | Adultos e adolescentes de fundo, sem rosto detalhado, vestidos pela função: dono da gráfica de avental, colegas do clube de camiseta lisa, dona da padaria de avental e touca, tio de macacão de oficina, amigo de camiseta listrada, membros do Copom de terno e blazer. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

O Zappy entra em dez clipes (1.1, 2.2, 3.1, 4.1, 5.2, 10.2, 11.2, 12.2, 13.2 e 14.2), a abertura do curso incluída (1.1), como parceiro de teste ou contraponto, com humor breve: a pergunta de quem testa ou o engano comum de um exemplo do próprio vídeo, que a cena desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), uma frase só, e a Helena responde pelo nome na frase seguinte, sem repetir o que ele disse (arte oficial, pose `falando`; regras em `zappy_no_video.py`). Ele fica longe do resultado, não se mexe nas pausas e nunca dá a resposta do vídeo nem do Faça você. Na página, continua orientando o Faça você.

A Debinha diz uma frase curta com a própria voz em cinco clipes (2.1, 3.2, 6.2, 13.1 e 14.1) e o Dedé, em quatro (1.2, 8.2, 9.2 e 12.1), nos lotes [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt): uma frase de adolescente (aposta, objeção ou plano), até 14 palavras, no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você. A voz é de adolescente de 13 e 14 anos; ouvir um teste antes de gravar o curso e, se soar como adulto imitando, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém.

### Atuação na faixa

O adolescente aparece propondo, comparando ou revendo uma decisão, e o humor vem da situação: Debinha tentando pagar a gráfica com uma foto, Dedé se sentindo rico por cinco segundos com o primeiro Pix, a pizza dividida em quatro que some em segundos, o grupo comemorando uma cotação que ninguém vendeu. Ninguém é ridicularizado por errar: quando Dedé faz a conta rápida da prestação do tio (aula 6) ou comemora a cotação (aula 12), a cena para e pergunta "Faz sentido?" ou "Ganhou?" antes de mostrar o porquê.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal de Helena; nas versões Arquiteto, só a frente em repouso. |
| `escuta` | Helena, em todas as pausas e no fim de cada clipe (44 vezes) | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena (27 vezes), Dedé (aulas 6 e 12) | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena, com até quatro dedos (27 vezes) | Falta desenhar, com um a cinco dedos levantados. |
| `surpresa` contida | Debinha (aulas 3, 8, 13 e 14) | Falta desenhar nas versões Arquiteto. |
| `comemorar` curto | Dedé (aulas 1 e 12) | Falta desenhar (punho fechado, sem pulo). |
| Segurar objeto | Debinha (foto, tênis, celular, papel do banco), Dedé (papel do banco do tio, cartão da empresa, lápis), a avó (celular, caderneta), o tio (papel do banco) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita`, `atencao` | Todos, mais contidas que no Inventor | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação das versões Arquiteto. `neutra` existe. |
| `falando` | Dedé (1.2, 8.2, 9.2 e 12.1) e Debinha (2.1, 3.2, 6.2, 13.1 e 14.1), uma frase cada | Falta a boca articulada das versões Arquiteto; só articula a boca quem está falando. |
| Zappy `falando` | Zappy, uma vez em cada um dos seus dez clipes | Pose oficial do projeto do Zappy. |

## Cenários

A cena é uma bancada de projeto: o objeto, o estado e a hipótese ocupam áreas fixas, com base azul, superfícies claras e acentos magenta e violeta. Para economizar, os 28 cenários do `cenas.json` saem de cinco bases modulares e de telas desenhadas.

| Base | Cenários do `cenas.json` | Construção |
| --- | --- | --- |
| Escola | `sala-clube-foto`, `sala-comissao`, `bancada-lojas`, `feira-ciencias`, `vitrine-ingresso`, `bancada-juros`, `quadro-caminhos`, `ponto-onibus`, `sala-aula-simulacao`, `mesa-prova` | Bancada de madeira clara, painel de comparação na parede (duas colunas ou uma grade), quadro de cortiça; o pátio da feira com dois postes para a faixa; o ponto de ônibus com a cantina ao fundo. |
| Casa | `quarto-dede`, `quarto-dede-show`, `escrivaninha-dede`, `quarto-debinha`, `linha-meta`, `extrato-viagem`, `quarto-debinha-fone`, `quarto-loja-online`, `sala-avo`, `sala-avo-app` | Quarto de Dedé (notebook de edição, pôster da banda), quarto de Debinha (escrivaninha, notebook) e a sala da avó, cada um com um painel lateral para o extrato, o calendário, a barra ou os cartões. |
| Bairro | `padaria`, `oficina-tio` | Balcão da padaria e a oficina de bicicletas, com bancada e parede de ferramentas. |
| Cidade de exemplo | `vila-exemplo`, `rua-governo`, `feira-bolsa` | Vila com sítio, queijaria, sala de violão e vitrine de usados; rua com escola, posto de saúde, estrada e prédio de colunas sem bandeira, brasão nem texto; a feira gigante que vira painel fictício. |
| Telas e painéis desenhados | `manchete-copom`, `simulador-contratos`, `anuncio-cdi`, `painel-escudo` | Celular, notebook e painéis desenhados, sem marca, logotipo, link, botão de compra ou campo de dados. |

## Objetos

O dinheiro aparece como notas e moedas desenhadas, sem a arte real do Banco Central, e como barras em escala fixa quando a conta passa de dez; duas barras comparadas ficam alinhadas pela base ou pela esquerda, na mesma escala. Nos juros, a barra azul é o capital e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista. Letras, siglas e números entram como cartão, com no mínimo 56 px. A lista completa, por clipe, está no `cenas.json`; os grupos abaixo orientam a ordem de desenho.

| Grupo | Objetos | Aulas |
| --- | --- | --- |
| Barras em escala fixa | `barra-caixa`, `barra-meta`, `barra-meta-turma`, `blocos-aporte`, `bloco-menor`, `barra-saldo-inicial`, `barra-resultado`, `barra-divida`, `barra-onibus`, `barra-lanche`, `barra-mesada`, `barras-cesta-equipe`, `barra-azul`, `barra-dourada`, `barra-centesimos`, `barra-leite`, `barra-queijo`, `barra-grupo`, `barras-gigante-pequena`, `carteira-a-b`, `barra-bruto`, `barra-liquido`, `barra-cinco-mais-um-quinto` | 1 a 3, 5 a 7, 9 a 13 |
| Dinheiro e conta | `caixa-conta`, `seta-pix`, `predio-banco`, `cartao-debito`, `etiqueta-limite`, `cartao-agendado`, `cofrinho`, `envelope`, `caderneta`, `cadeado-reserva`, `cadeado-conta` | 1, 8, 10, 14 |
| Extratos, folhas e quadros | `extrato-cinco-linhas`, `extrato-quatro-linhas`, `extrato-bruto-liquido`, `folha-colunas`, `folha-festival`, `bilhete-promessa`, `bilhete-bonus`, `tres-colunas`, `coluna-decisao`, `coluna-aplicacao`, `quadro-caminhos`, `quadro-caminhos-vazio`, `quadro-mesma-quantidade`, `quadro-total` | 1, 2, 3, 5, 8, 13, 14 |
| Partes e porcentagens | `faixa-verba`, `faixa-oitavos`, `cartao-relacao`, `cartao-fracao`, `cartao-decimal`, `cartao-porcento`, `etiqueta-cinquenta`, `etiqueta-sessenta`, `etiqueta-quarenta-e-oito`, `seta-aumento`, `seta-desconto`, `cartao-base`, `cartao-camera`, `etiquetas-vazias`, `cartao-preco-unidade`, `letrinha-frete` | 3, 4, 6 |
| Tempo | `linha-meses`, `linha-meses-vazia`, `calendario-semana`, `calendario-sexta`, `calendario-dezoito`, `calendario-dois-meses`, `calendario-abril-maio`, `calendario-seis-meses`, `bolo-aniversario`, `linha-tempo-acao`, `linha-tempo-nova`, `linha-tempo-ano`, `linhas-pagamentos`, `seta-avancar`, `seta-voltar`, `cartao-fator` | 1, 3, 5, 8, 10, 12 a 14 |
| Indicadores e contratos | `celular-manchete`, `mostrador-ponteiro`, `mesa-copom`, `escala-taxa`, `escala-taxas`, `cartao-di`, `cartao-ipca`, `cesta-ampla`, `boletim-exemplo`, `cartao-renda-fixa`, `cartao-emissor`, `legenda-lateral`, `cadeado`, `ponteiro`, `contratos-exemplo`, `cartoes-contrato`, `anuncio-cdi`, `cartao-cdi`, `cartao-prefixado`, `cartao-estimativa`, `cartoes-a-b` | 6, 7, 9 |
| Quem deve e quem protege | `cartoes-siglas`, `seta-emissor`, `fabrica-bicicletas`, `cartao-credor`, `cartao-socio`, `cartoes-quatro-papeis`, `escudo-fgc`, `regua-limite`, `cartoes-cobertos`, `cartoes-fora`, `faixa-grupo`, `predios-aurora-brisa`, `predios-mesmo-grupo`, `predio-governo`, `seta-emprestimo`, `seta-volta`, `banco-ponte`, `etiqueta-preco-dia`, `cartoes-educa-renda` | 10, 11 |
| Ação, bolsa e fundos | `painel-simulacao`, `cartao-dividendo`, `etiqueta-cotacao`, `setas-caixa`, `feira-pedacos`, `painel-ficticio`, `cartao-b3`, `cartao-ibovespa`, `cesta-fundo`, `cartao-etf`, `cartao-fii` | 12 |
| Memes vetoriais de 2 a 3 s | `meme-foto-balcao` (a foto oferecida na gráfica), `meme-pizza-quatro` (a pizza que some), `meme-patinete-alugado` (juros como aluguel), `meme-video-compartilhado` (juros compostos), `meme-dinheiro-dobrando` (120% do CDI), `meme-pizza` (ação), `meme-placar` (índice) | 1, 4, 5, 9, 11, 12 |

## Mecanismos do curso

- **Barra em escala fixa:** caixa e reserva, meta e meses, saldo e resultado, dívida, semana de ônibus e lanche, cesta, produção, grupo do FGC, posições de uma carteira, saldo bruto e líquido. A escala não muda durante a comparação; a parte desconhecida fica pontilhada.
- **Hipótese ao lado do teste:** duas condições com o mesmo estado inicial (preço por unidade e mesma quantidade, aumento e desconto, simples e compostos, esperar ou reforçar, prefixado e porcentagem do CDI, hoje e daqui a um ano). Só o lado em discussão se mexe.
- **Separar e juntar:** a reserva que sai primeiro, o resultado do mês e o saldo de antes, a prestação que se divide em juros e amortização, o leite dentro do queijo, o grupo de bancos sob o mesmo escudo.
- **Trajeto:** origem e chegada sempre à vista; o dinheiro nunca some nem se duplica (Pix, base dos juros, emissor, título público, levar valores a uma data comum).
- **Legenda fixa:** na aula 9 a legenda abre na lateral e não sai mais; ela mostra cadeado, ponteiro e os dois juntos, e nunca classifica um contrato que o estudante ainda vai classificar.
- **Lugar vazio pulsando:** o trecho do suporte, o saldo do extrato, as colunas do mês, as linhas de 48 camisetas, a amortização, a caixa do PIB, as setas que não chegam aos emissores deixam a vez com quem assiste.
- **Câmera parada na leitura de números:** toda linha com conta, escala ou tabela é marcada no storyboard; a aproximação acontece antes ou depois, nunca durante.

## Regras de cena deste curso

- Números escritos só onde a fala os usa; letras, siglas e números entram como cartão, com no mínimo 56 px.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: a edição insere o tempo marcado no storyboard.
- O último quadro de cada clipe deixa a vez: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra o resultado da previsão, da montagem ou da mudança do Faça você, nem a explicação com os dados do caso.
- Som só confirma uma mudança (o encaixe, o cadeado que fecha) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, logotipo, bandeira, brasão, tela real de Pix, de banco, de corretora ou da bolsa. Jornal, manchete, boletim, contrato e anúncio levam selo de exemplo.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

No Arquiteto, cada momento do Faça você tem quatro passos: uma previsão livre, a montagem no quadro, a mudança de uma condição (a revisão) e a escolha da justificativa. O clipe 1 monta o caso do momento Como no vídeo, com os mesmos dados, e modela o raciocínio até o ponto de prever; o clipe 2 ensina a ideia com outro caso, com números próprios, e termina montando o caso do momento Agora outro caso. Nenhum dos dois diz o resultado da previsão, da montagem ou da mudança, nem a justificativa com os dados do caso; quando a justificativa pedida é a própria definição da aula (o Pix como meio, o índice como cesta ampla, a ação como participação), o vídeo ensina a definição em geral e a atividade pede que o estudante a aplique. A regra do código e da senha (aula 14) é ensinada de propósito, por ser de segurança.

| Aula | Clipe 1 modela | Clipe 1 deixa em aberto | Clipe 2 deixa para o estudante | Cenas |
| --- | --- | --- | --- | --- |
| 1 | A reserva de 40 sai antes; o caixa de 180 e as impressões de 89,50 | Quais suportes cabem, um de cada vez, sem mexer na reserva | O saldo de hoje da conta de 95 e o que muda amanhã | 1 e 2 |
| 2 | Necessidade de uso, preferência e pressão, com o tênis de Debinha | Quem depende do cabo hoje, e o papel de cada fato | Se abril gerou sobra, o saldo final e o efeito do apoio atrasado | 3 e 4 |
| 3 | Preço por unidade e a mesma quantidade de 48 camisetas | Qual pedido sai mais barato com a entrega, e o frete que empata | Quantos depósitos fecham a meta de 500, e o efeito do aporte menor | 5 e 6 |
| 4 | Fração como relação; um quarto em fração, decimal e porcentagem | Se três oitavos passam de 35%, a distribuição e o corte de 20% | O preço final da câmera e o desconto que desfaz o aumento | 7 e 8 |
| 5 | Capital, juros e montante; base fixa; 1% de 500; taxa e prazo na mesma unidade | Os juros de meio ano e o efeito da taxa por trimestre | A diferença dos dois caminhos de 400 e o terceiro período | 9 e 10 |
| 6 | A prestação com duas partes; amortização | Se a dívida fica abaixo de 470, e o efeito da tarifa | Se a verba nova cobre a cesta da equipe, e a alimentação mais barata | 11 e 12 |
| 7 | Selic, Copom, taxa DI e IPCA; ponto percentual e variação relativa | A alta da meta em pontos, a ligação dos números e a alta relativa | O valor final produzido na ilha, a comissão e o que o total não mostra | 13 e 14 |
| 8 | Poupar e investir; os dois grupos do extrato; o bônus fora | O que a aplicação acrescentou, o saldo e o aporte maior | Qual resgate atende ao dia 18, a ligação dos riscos e a data nova | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida com a legenda, em contratos de exemplo | Em qual contrato a taxa é conhecida, a classificação e o CDI de 8% | Quem rende mais com o CDI de 12%, e com o CDI de 10% | 17 e 18 |
| 10 | Poupar e poupança; aniversário e crédito do rendimento | O rendimento do ciclo de 800 e o saque em 9 de maio | Quantas parcelas tem cada título, a soma e a parcela de 50 | 19 e 20 |
| 11 | Seguir a seta até o emissor; credor e sócio | Em quantos papéis o titular é credor, a ligação e a troca por ação | Quanto passa do limite no mesmo grupo, e em grupos independentes | 21 e 22 |
| 12 | Só o dinheiro que passou de mão; cotação sem venda fora | O resultado da ação de 120, o dividendo menor e o que cobre a perda | Como termina a carteira de 300 e 100, e com pesos iguais | 23 e 24 |
| 13 | Bruto, líquido e real; quantos fones o dinheiro compra | Se o ganho líquido supera a cesta, o retorno real e a cesta de 550 | Qual recebimento vale mais na mesma data, e com 15% ao ano | 25 e 26 |
| 14 | Total confirmado com frete e só o desconto oficial; código não se manda | Qual total é menor, e o cupom vencido | A palavra que decide e a taxa do período e do mês | 27 e 28 |

## Ordem de produção

1. Barras em escala fixa, notas e moedas desenhadas, a bancada da escola e as poses `escuta`, `pensar`, `contar-dedos`, as expressões e a mão que segura das versões Arquiteto: servem a quase todas as aulas.
2. Aulas 1 a 3 (mostra de fotos, conta de Dedé, tênis, mês de Dedé, camisetas, celular), que validam o elenco, as barras e as pausas.
3. Aulas 4 a 8 (feira de ciências, ingresso, juros, oficina, ponto de ônibus, Copom, vila, extrato da viagem, show).
4. Aulas 9 a 14 (legenda, CDI, poupança, governo, siglas, escudo, simulação da ação, bolsa, fone, padaria, mochila, questão de prova).
5. Teste com três adolescentes da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, voz em `voiceTags`, Na tela em `screenDirection`, apostila em `resolvedExample` e `takeaway`) e `roteiros/faca-voce.json`; a cena de cada clipe está em `cenas_dados.py`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa arquiteto
(cd docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais && python faisca_pratica.py --arquiteto)
node_modules/.bin/biome format --write docs/aulas-interativas/arquiteto/educacao-financeira/roteiros/faca-voce.json docs/aulas-interativas/arquiteto/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/alinhar_prerequisitos.py
bun docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/gerar-jogos.ts
bun test packages/core/tests/aulas-arquiteto-financas.test.ts
```

O `aplicar_revisao_20261222.py` só é preciso quando a mudança é nele (ele sobrescreve a fala, o Na tela e os textos do Faça você com o texto que guarda); uma mudança só de cena pede rodá-lo de novo, porque o Na tela sai de `cenas_dados.py`. O `faisca_derivados.py` refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Arquiteto em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O `faisca_pratica.py` refaz a prática e o lote de voz do Zappy (com `--check`, só confere). Se um título de parte mudou, o `alinhar_prerequisitos.py` e o `gerar-jogos.ts` levam o título novo às atividades dos jogos. Os textos dos jogos ficam em `packages/core/src/activity-games/arquiteto-*.json`; depois de mexer neles, rode o `gerar-jogos.ts` e os testes `activity-games-arquiteto.test.ts` e `activity-games-exemplos-arquiteto.test.ts`. O HTML, o PDF e o Word da apostila, os HTML das bibliotecas e o `roteiros/README-producao.md` saem no workflow `olitef-review`.

O clipe `olitef-arquiteto-fundamentos-a01-p01` é o piloto 2 da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/gerar-html.py): se a fala dele mudar, atualize as falas do piloto 2 na lista `PILOTS` e rode `python docs/propostas/aulas-animadas-2026-12-21/gerar-html.py`.
