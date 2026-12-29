# Educação financeira · Inventor · produção em flat 2D

Vinte e seis clipes em treze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias (11 a 17 anos). Duração estimada pela fala: 2358 s no total, de 72 a 127 s por clipe, já com 4 a 7 s de pausas de participação em cada um (uma ou duas pausas por clipe).

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso e de cada aula, com o que foi corrigido na fonte |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-13.storyboard.md](aula-13.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 26 clipes, para montar no EdiSVG |
| [cenas_dados.py](cenas_dados.py) | Fonte única da cena, da atuação, das pausas, das falas do Zappy, do Dedé e da Debinha e do último quadro de cada clipe; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar_storyboards.py](gerar_storyboards.py) | Gera os treze storyboards, o `cenas.json` e os lotes `vozes/zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt` a partir de `cenas_dados.py` |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Registro da revisão de 22/12/2026 aplicada a `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json`, dos storyboards e das respostas guardadas (só biblioteca padrão) |
| [alinhar_prerequisitos.py](alinhar_prerequisitos.py) | Alinha o pré-requisito das atividades dos jogos ao título atual de cada parte (com `--check`, só confere) |
| [jogos_dicas_20261222.ts](jogos_dicas_20261222.ts) | Registro das 234 trocas de texto dos jogos do Inventor que davam a resposta antes da hora (com `--dry`, só confere) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. O Na tela de cada parte é montado das mesmas linhas de cena do storyboard, então os dois não se contradizem. Mudou a fala ou a cena, rode a sequência do fim deste arquivo.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade, o sexo e a função, com a cor-assinatura de cada um. No Inventor entram as versões de 11 a 12 anos, `dede-inventor` e `debinha-inventor`: proporção que se aproxima da adulta sem antecipá-la, expressões mais contidas e gesto de quem propõe, confere e revê. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Professora, como no acervo: casaco leve ocre com lapelas coral, blusa clara e calça verde-petróleo. Sem troca de figurino: ela conduz de fora da história. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta. Na primeira aula, ela se apresenta e abre o curso. Nas pausas fica em `escuta`, com a boca em repouso. Júlio não entra neste curso. |
| Debinha Inventor | `debinha-inventor` | Base do acervo: jaqueta jeans clara sobre camiseta rosa, saia rosa-escuro com legging, sapatilha rosa e óculos magenta. Figurinos de cena, sempre com um rosa: fone de estúdio no pescoço (aula 2), moletom rosa de ficar em casa (aulas 1, 8 e 13), uniforme da escola com a jaqueta por cima (aulas 4 e 9) e casaco leve na casa da avó (aulas 6, 10 e 11). | Protagonista das cenas de dinheiro de verdade: a conta digital, o fanzine, o empréstimo da avó, a viagem da turma, o aplicativo do banco, a compra pela internet. Fala uma frase curta com a própria voz em 1.2, 11.1 e 13.1. |
| Dedé Inventor | `dede-inventor` | Base do acervo: camisa vermelha aberta sobre camiseta azul-marinho, jeans, tênis vermelho e óculos pretos. Figurinos de cena, sempre com o tênis vermelho: crachá do clube (aulas 1, 3 e 4), fone grande de estúdio (aula 2), mochila azul e uniforme na cantina (aula 6), moletom azul-marinho em casa (aulas 2, 7 e 13), boné azul-marinho no festival e na sorveteria (aulas 8 e 12). | Protagonista das cenas do clube e da rua: a papelaria, o podcast, a mesada, o fone, a manchete do Copom, o ingresso do festival, o anúncio do CDI, a ação da sorveteria, a questão de prova. Fala uma frase curta com a própria voz em 2.1, 3.2, 6.2, 8.2 e 9.2. |
| A avó | `figurante-avo` | Figurante adulta da família, no mesmo traço e sem rosto detalhado: cabelo branco curto, cardigã lilás e bolsa. Nunca fala. | Adulto de confiança: manda o Pix (aula 1), toma o empréstimo da geladeira (aula 6), guarda na poupança (aula 10), pergunta quem fica com o dinheiro (aula 11) e ajuda na compra pela internet (aula 13). |
| Figurantes | `figurante-papeleiro`, `figurantes-clube`, `figurantes-turma-vizinha`, `figurantes-copom`, `figurante-costureira`, `figurante-cabeleireiro`, `figurante-amigo`, `figurantes-familia`, `figurantes-fila` | Adultos e adolescentes de fundo, sem rosto detalhado, vestidos pela função: dono da papelaria de colete, colegas do clube com camisetas lisas, membros do Copom de terno e blazer, costureira com fita métrica, cabeleireiro de avental preto, amigo de Dedé de camiseta listrada, fila da sorveteria de roupa de verão. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

O Zappy entra em nove clipes (1.1, 2.2, 3.1, 4.2, 5.1, 7.1, 10.1, 12.1 e 13.2), a abertura do curso incluída (1.1), como parceiro de teste ou contraponto, com humor breve: a pergunta de quem testa ou o engano comum de um exemplo do próprio vídeo, que a cena desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), uma frase só, e a Helena responde pelo nome na frase seguinte, sem repetir o que ele disse (arte oficial, pose `falando`; regras em `zappy_no_video.py`). Ele fica longe do resultado, não se mexe nas pausas e nunca dá a resposta do vídeo nem do Faça você. Na página, continua orientando o Faça você.

A Debinha diz uma frase curta com a própria voz em três clipes (1.2, 11.1 e 13.1) e o Dedé, em cinco (2.1, 3.2, 6.2, 8.2 e 9.2), nos lotes [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt): uma frase de adolescente (aposta, objeção ou plano), até 14 palavras, no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você. A voz é de adolescente de 11 e 12 anos; ouvir um teste antes de gravar o curso e, se soar como adulto imitando, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém.

### Atuação na faixa

O adolescente aparece propondo, verificando ou revendo uma decisão, e o humor vem da situação: Dedé tentando pagar o papel com um desenho, imaginando o estúdio todo iluminado, comemorando a mesada até ver o preço do lanche, o amigo famoso por esquecer. Ninguém é ridicularizado por errar: quando Debinha faz a conta rápida da prestação (aula 6), a cena para e pergunta "Faz sentido?" antes de mostrar as duas partes.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal de Helena; nas versões Inventor, só a frente em repouso. |
| `escuta` | Helena, em todas as pausas e no fim de cada clipe (49 vezes) | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena (quase todas as aulas) | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena, com até quatro dedos | Falta desenhar, com um a cinco dedos levantados. |
| `surpresa` | Dedé (aulas 2 e 6), Debinha (aula 13) | Falta desenhar nas versões Inventor. |
| `comemorar` curto | Dedé (aula 6) | Falta desenhar (punho fechado, sem pulo). |
| Segurar objeto | Debinha (celular, papel do banco, cabo), Dedé (ilustração, microfone, faixa de 240, pedaço da ação, dinheiro), a avó (celular, papel do banco) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita`, `atencao` | Todos, mais contidas que no Construtor | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação das versões Inventor. `neutra` existe. |
| `falando` | Dedé (2.1, 3.2, 6.2, 8.2 e 9.2) e Debinha (1.2, 11.1 e 13.1), uma frase cada | Falta a boca articulada das versões Inventor; só articula a boca quem está falando. |
| Zappy `falando` | Zappy, uma vez em cada um dos seus nove clipes | Pose oficial do projeto do Zappy. |

## Cenários

A cena é uma bancada de projeto: o objeto, o estado e a hipótese ocupam áreas fixas, com base azul, superfícies claras e acentos magenta e violeta. Para economizar, os 26 cenários do `cenas.json` saem de quatro bases modulares e de três telas desenhadas.

| Base | Cenários do `cenas.json` | Construção |
| --- | --- | --- |
| Sala do clube | `sala-clube`, `estudio-podcast`, `bancada-lojas`, `linha-meta`, `bancada-juros`, `quadro-caminhos`, `simulador-contratos`, `anuncio-cdi`, `calendario-festival`, `mesa-prova` | Bancada de madeira clara, painel de comparação na parede (duas colunas ou uma grade), estante com fones e cartolinas. O painel recebe barras, quadros e cartões. |
| Casa | `quarto-debinha`, `extrato-viagem`, `quarto-loja-online`, `escrivaninha-dede`, `cozinha-avo`, `calendario-poupanca`, `sala-avo-app` | Quarto de Debinha (sofá, notebook), escrivaninha de Dedé e a casa da avó (cozinha e sala), cada um com um painel lateral para o extrato, o calendário ou os cartões. |
| Escola | `cantina-escola`, `quadra-festival` | Cantina com balcão e etiqueta de preço; quadra com o palco do festival. |
| Cidade | `cidade-exemplo`, `rua-governo`, `sorveteria`, `feira-bolsa`, `vitrine-etiquetas` | Rua com casas baixas, costureira, cabeleireiro, escola, posto de saúde, pracinha, prédio de colunas sem bandeira, brasão nem texto, sorveteria, vitrine e a feira que vira painel fictício. |
| Telas desenhadas | `manchete-copom`, `painel-escudo` e as páginas de loja, aplicativo e simulador | Celular, notebook e painéis desenhados, sem marca, logotipo, link, botão de compra ou campo de dados. |

## Objetos

O dinheiro aparece como notas e moedas desenhadas, sem a arte real do Banco Central, e como barras em escala fixa quando a conta passa de dez; duas barras comparadas ficam alinhadas pela esquerda, na mesma escala. Nos juros, a barra azul é o capital e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista. Letras, siglas e números entram como cartão, com no mínimo 56 px. A lista completa, por clipe, está no `cenas.json`; os grupos abaixo orientam a ordem de desenho.

| Grupo | Objetos | Aulas |
| --- | --- | --- |
| Barras em escala fixa | `barra-caixa`, `barra-meta`, `barra-meta-clube`, `barra-saldo`, `barra-divida`, `barra-mesada`, `barras-cesta`, `barra-azul`, `barra-dourada`, `barra-centesimos`, `barra-segmentos`, `barra-tecido`, `barra-camisetas`, `barra-cortes`, `barra-saiu`, `barra-voltou`, `barra-dinheiro`, `barras-questao` | 1 a 8, 9, 12, 13 |
| Dinheiro e conta | `notas`, `moeda-centavos`, `caixa-conta`, `seta-pix`, `predio-banco`, `etiqueta-limite`, `cartao-agendado`, `cofrinho`, `caderneta` | 1, 2, 3, 10 |
| Extratos, folhas e quadros | `extrato-cinco-linhas`, `extrato-quatro-linhas`, `folha-colunas`, `folha-clube`, `bilhete-promessa`, `tres-colunas`, `quadro-caminhos`, `quadro-caminhos-vazio`, `quadro-total`, `carrinho` | 1, 2, 5, 8, 13 |
| Partes e porcentagens | `faixa-verba`, `faixa-oitavos`, `faixa-tercos`, `cartao-fracao`, `cartao-decimal`, `cartao-porcento`, `etiqueta-cem`, `etiqueta-cento-dez`, `etiqueta-noventa-nove`, `seta-aumento`, `seta-desconto`, `cartao-base`, `etiquetas-vazias` | 4 |
| Tempo | `linha-semanas`, `linha-meses`, `linhas-meses`, `calendario`, `calendario-semana`, `calendario-mes`, `calendario-meses`, `calendario-dois-meses`, `calendario-maio-junho`, `calendario-ano`, `bolo-aniversario`, `linha-ciclo`, `linha-tempo`, `linha-tempo-nova` | 1, 3, 5, 6, 8, 10, 12, 13 |
| Indicadores e contratos | `celular-manchete`, `mostrador-ponteiro`, `mesa-copom`, `escala-taxa`, `escala-taxas`, `cartao-di`, `cartao-ipca`, `boletim-exemplo`, `cartao-contrato`, `contratos-novos`, `legenda-lateral`, `cadeado`, `ponteiro`, `anuncio-cdi`, `cartoes-contrato` | 6, 7, 9 |
| Quem deve e quem protege | `cartao-cdb`, `cartao-debenture`, `cartao-acao`, `fabrica-bicicletas`, `casa-cooperativa`, `seta-emprestimo`, `seta-volta`, `escudo-fgc`, `regua-limite`, `folha-regras`, `cartoes-fora`, `faixa-grupo`, `predios-grupo-sol`, `predios-grupo-lua`, `cartoes-cdb-rdb`, `predio-governo`, `celular-banco`, `cartao-titulo`, `cartoes-educa-renda` | 9, 10, 11 |
| Ação, bolsa e fundos | `fachada-quebra-cabeca`, `etiqueta-cotacao`, `pedacos-lojas`, `feira-pedacos`, `painel-ficticio`, `cartao-b3`, `cartao-ibovespa`, `jogadores`, `cesta-fundo`, `cartao-etf`, `cartao-fii`, `cartoes-virados` | 12 |
| Memes vetoriais de 2 a 3 s | `meme-ilustracao-balcao` (o desenho no balcão), `meme-bicicleta-alugada` (juros como aluguel), `meme-bola-neve` (juros compostos), `meme-pizza` (ação), `meme-placar` (índice), `meme-dinheiro-dobrando` (150% do CDI) | 1, 5, 6, 9, 11, 12 |

## Mecanismos do curso

- **Barra em escala fixa:** caixa e reserva, meta e semanas, saldo, dívida, mesada, cesta, produção e resultado da ação. A escala não muda durante a comparação; a parte desconhecida fica pontilhada.
- **Hipótese ao lado do teste:** duas condições com o mesmo estado inicial (preço por unidade e mesma quantidade, aumento e desconto, simples e compostos, esperar ou reforçar). Só o lado em discussão se mexe.
- **Separar e juntar:** centavos que formam um real, a prestação que se divide em juros e amortização, o tecido dentro das camisetas, o dinheiro que voltou da ação.
- **Trajeto:** origem e chegada sempre à vista; o dinheiro nunca some nem se duplica (Pix, empréstimo, título, CDB, debênture).
- **Legenda fixa:** na aula 9 a legenda abre na lateral e não sai mais; ela mostra cadeado, ponteiro e os dois juntos, e nunca classifica um contrato que a criança ainda vai classificar.
- **Lugar vazio pulsando:** o total das lojas, o fim da meta, as colunas do segundo período, a amortização, a caixa do PIB, as setas que não chegam deixam a vez com quem assiste.
- **Câmera parada na leitura de números:** toda linha com conta, escala ou tabela é marcada no storyboard; a aproximação acontece antes ou depois, nunca durante.

## Regras de cena deste curso

- Números escritos só onde a fala os usa; letras, siglas e números entram como cartão, com no mínimo 56 px.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: meça o intervalo depois da fala completa e acrescente só o que faltar para a pausa prevista. Entre partes do mesmo MP4, reserve 3 segundos limpos para o corte.
- O último quadro de cada clipe deixa a vez: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra o resultado da previsão nem a explicação do momento Como no vídeo, nem a resposta do momento Agora outro caso.
- Som só confirma uma mudança (o encaixe, o cadeado que fecha) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, logotipo, bandeira, brasão, tela real de Pix, de banco ou de corretora. Jornal, manchete, boletim, contrato e anúncio levam selo de exemplo.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

No Inventor, cada momento do Faça você tem três passos: uma previsão que não vale nota, a montagem no quadro e a escolha da explicação. O clipe 1 monta o caso do momento Como no vídeo, com os mesmos dados, e modela o raciocínio até o ponto de prever; o clipe 2 ensina a ideia com outro caso e termina montando o caso do momento Agora outro caso. Nenhum dos dois diz o resultado da previsão, o resultado da montagem ou a explicação com os dados do caso; quando a explicação pedida é a própria definição da aula (juros simples, renda fixa, ação), o vídeo ensina a definição em geral e a atividade pede que a criança a aplique.

| Aula | Clipe 1 modela | Clipe 1 deixa em aberto | Clipe 2 deixa para a criança | Cenas |
| --- | --- | --- | --- | --- |
| 1 | Reserva de 25 e materiais de 75 no caixa de 120 | Se espiral e grampo cabem, uma de cada vez | Se o saldo de hoje do clube passa de cem, e o de amanhã | 1 e 2 |
| 2 | O que impede, o que já existe e o que faz pressão | Se a compra continua urgente com o cabo emprestado | O resultado de abril e o saldo final, sem o patrocínio de maio | 3 e 4 |
| 3 | Preço por unidade e a mesma quantidade nas duas lojas | Qual pedido de sessenta adesivos sai mais barato com a entrega | Se a meta de 210 fecha na quinta semana, e o ajuste | 5 e 6 |
| 4 | Três oitavos de 240 em reais, decimal e porcentagem | Se a parte do som é maior que um terço | O preço da mesa depois de mais 20% e menos 20% | 7 e 8 |
| 5 | Capital, juros, montante e 1% de 300 | Se os juros de três meses passam de vinte | A diferença entre os dois caminhos de 200 e de onde ela vem | 9 e 10 |
| 6 | A prestação com duas partes; amortização | Quanto da prestação de 95 diminui a dívida | Se o orçamento com 5% a mais cobre a cesta com 10% a mais | 11 e 12 |
| 7 | Selic, Copom e pontos percentuais com outro exemplo | Quanto a meta mudou e qual número fala dos preços | A produção da outra cidade e o que o total não mostra | 13 e 14 |
| 8 | As quatro linhas do extrato e o bônus fora | Se o saldo cresceu mais que o rendimento | Qual opção responde à data do ônibus, e qual risco aparece | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida com a legenda, em contratos de exemplo | Qual dos três contratos da atividade trava a taxa | Quanto rendem 90% e 110% do CDI de 10% | 17 e 18 |
| 10 | Poupar e poupança; aniversário e menor saldo, em agosto | A primeira data de crédito do depósito de 8 de maio | Quantos pagamentos têm o Educa Mais e o Renda Mais e o que isso permite concluir | 19 e 20 |
| 11 | Seguir a seta até quem emitiu; credor e sócio | Se o depósito na cooperativa é dívida ou participação | Se os dois depósitos do mesmo grupo dividem um escudo, e quanto fica fora | 21 e 22 |
| 12 | Só o dinheiro que passou de mão; cotação fora | O sinal do resultado da ação de 80 | Se o Ibovespa em alta quer dizer que toda ação subiu | 23 e 24 |
| 13 | Total com frete e desconto uma vez só; código não se manda | Qual loja sai mais barata com os dados confirmados | A palavra que decide e os dados da questão da taxa do período | 25 e 26 |

## Ordem de produção

1. Barras em escala fixa, notas e moedas desenhadas, a bancada do clube e as poses `escuta`, `pensar`, `contar-dedos`, as expressões e a mão que segura das versões Inventor: servem a quase todas as aulas.
2. Aulas 1 a 3 (fanzine, conta digital, podcast, mesada, lojas, meta), que validam o elenco, as barras e as pausas.
3. Aulas 4 a 8 (faixas, etiquetas, juros, prestação, cantina, Copom, cidade, extrato, riscos).
4. Aulas 9 a 13 (legenda, CDI, poupança, governo, cartões e setas, escudo, sorveteria, bolsa, compra pela internet, questão de prova).
5. Teste com três adolescentes da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, voz em `voiceTags`, Na tela em `screenDirection`, apostila em `resolvedExample` e `takeaway`) e `roteiros/faca-voce.json`; a cena de cada clipe está em `cenas_dados.py`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa inventor
(cd docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais && python faisca_pratica.py --inventor)
node_modules/.bin/biome format --write docs/aulas-interativas/inventor/educacao-financeira/roteiros/faca-voce.json docs/aulas-interativas/inventor/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/alinhar_prerequisitos.py
bun docs/aulas-interativas/inventor/bibliotecas/educacao-financeira/gerar-jogos.ts
bun test packages/core/tests/aulas-inventor-financas.test.ts
```

O `aplicar_revisao_20261222.py` só é preciso quando a mudança é nele (ele sobrescreve a fala, o Na tela e os textos do Zappy com o texto que guarda); uma mudança só de cena pede rodá-lo de novo, porque o Na tela sai de `cenas_dados.py`. O `faisca_derivados.py` refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Inventor em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O `faisca_pratica.py` refaz a prática e o lote de voz do Zappy (com `--check`, só confere). Se um título de parte mudou, o `alinhar_prerequisitos.py` e o `gerar-jogos.ts` levam o título novo às atividades dos jogos. Os textos dos jogos ficam em `packages/core/src/activity-games/inventor-*.json`; depois de mexer neles, rode o `gerar-jogos.ts` e os testes `activity-games-inventor-*.test.ts`. O HTML, o PDF e o Word da apostila, os HTML das bibliotecas e o `roteiros/README-producao.md` saem no workflow `olitef-review`.
