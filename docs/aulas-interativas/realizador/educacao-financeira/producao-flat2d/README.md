# Educação financeira · Realizador · produção em flat 2D

Vinte e oito clipes em catorze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (18 anos ou mais): situação real, dado, decisão e aplicação, com personagem só quando ajuda. Duração estimada pela fala: 3388 s no total, de 104 a 164 s por clipe, já com 7 s de pausas de participação em cada um (duas pausas por clipe). O primeiro clipe abre o curso, como pede o contrato: a Helena se apresenta, o Zappy diz uma frase, ela conta as três coisas que a pessoa vai fazer e como as aulas funcionam, e termina em "Vamos começar?" antes da história. O tempo é o que o conteúdo pede: cada clipe tem uma ideia, a situação de adulto, o exemplo com números próprios, o porquê de cada conta e a pergunta que passa a vez.

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso, de cada aula, do Faça você e dos jogos, com o que foi corrigido na fonte |
| [ALINHAMENTO.md](ALINHAMENTO.md) | Aula por aula: habilidades da BNCC como referência de retomada, alcance, matriz do curso e o que a OLITEF permite ou não a esse público |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-14.storyboard.md](aula-14.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas, vozes do Zappy, do André e da Débora e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 28 clipes, para montar no EdiSVG |
| [cenas_dados.py](cenas_dados.py) | Fonte única da cena, da atuação, das pausas, das falas do Zappy, do André e da Débora e do último quadro de cada clipe; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar_storyboards.py](gerar_storyboards.py) | Gera os catorze storyboards, o `cenas.json` e os lotes `vozes/zappy-videos`, `andre-videos` e `debora-videos.elevenlabs.txt` a partir de `cenas_dados.py` |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Registro da revisão de 22/12/2026 aplicada a `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json`, dos storyboards, das vozes (pelas regras comuns de [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)), das respostas guardadas e das dicas do Faça você (só biblioteca padrão) |
| [alinhar_prerequisitos.py](alinhar_prerequisitos.py) | Alinha o pré-requisito das atividades dos jogos ao título atual de cada parte (com `--check`, só confere) |
| [regerar_pais_educadores.py](regerar_pais_educadores.py) | Regera as aulas 1 a 14 das formações para pais e para educadores, que reaproveitam as aulas do Realizador, e as entradas delas no `catalogo-nativo.json`, pelo gerador oficial (`nativo.courses()`, `praticas-adultos/fundamentos.py`, que leva os dois casos do Faça você daqui à prática delas, e `praticas-adultos/gerar.ts`); rode depois de mudar títulos, objetivos, partes ou o Faça você do Realizador (com `--check`, só confere). O terceiro vídeo dos pais, Em casa, e as aulas 15 a 20 deles são produzidos em [pais/educacao-financeira/producao-flat2d](../../../pais/educacao-financeira/producao-flat2d/README.md) |
| `jogos_*`, `exemplos_*`, `laboratorios_base_*` | Registros dos jogos dos três níveis (casos próprios de adulto, textos, "Ver exemplo", laboratórios com a escala do dinheiro do Realizador e práticas); a ordem de execução está no fim deste arquivo |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. O Na tela de cada parte é montado das mesmas linhas de cena do storyboard, então os dois não se contradizem. Mudou a fala ou a cena, rode a sequência do fim deste arquivo.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade e a função, com a cor-assinatura de cada um. No Realizador entram as versões adultas, `andre` (camisa azul-marinho de manga dobrada, cinto, calça preta e tênis marinho) e `debora` (camisa rosa de manga dobrada, cinto fino, calça azul-marinho e sapatilha creme): proporções de adulto, postura de quem trabalha, decide e confere, expressões contidas e humor que vem da situação, nunca da pessoa. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Figurino de professora do acervo, sem troca: ela conduz de fora da história. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta. Nas pausas fica em `escuta`, com a boca em repouso. Júlio não entra neste curso; ele fica para as aulas de design e a formação de professores. |
| André | `andre` | Base do acervo. Figurinos de cena, sempre com o azul-marinho: crachá e camisa polo da distribuidora onde tem o primeiro emprego com carteira assinada (aulas 1, 7 e 13), roupa de casa no apartamento dividido (aulas 2, 3, 4 e 5), jaqueta de ônibus no anúncio do CDB (aula 9). | Protagonista das cenas do primeiro emprego e do apartamento dividido: o salário que cai, a furadeira, o fluxo do mês, a compra do mês, o salário em etapas, o empréstimo do primo, a dívida na planilha, a notícia do Copom, a cidade, a caução, o anúncio do CDB, o décimo terceiro, as primeiras ações e a venda da moto. Fala uma frase com a própria voz em 2.2, 5.1 e 13.2. |
| Débora | `debora` | Base do acervo. Figurinos de cena, sempre com um rosa: roupa de trabalho em casa, designer com MEI (aulas 1, 3, 4, 8, 9 e 14), roupa de ficar em casa na quitinete (aula 6), blazer de base na corretora, no escudo e no processo seletivo (aulas 11, 12 e 14). | Protagonista das cenas do trabalho por conta própria e da quitinete: a padaria que quer pagar com pão, o computador novo, a internet, o notebook parcelado, a cesta do mês, a reserva de emergência, a renda fixa, o Tesouro, a corretora, o FGC, a carteira de ações, o almoço, o fone e o teste de seleção. Fala uma frase com a própria voz em 3.2, 6.1, 8.1 e 11.1. |
| Zappy | `zappy` | Arte oficial, sem redesenho. Poses do projeto oficial; aqui, só `falando`. | Na abertura do curso (1.1), onde diz que fica nas atividades, e como contraponto ou parceiro de teste em outros quatro clipes (4.2, 7.1, 9.2 e 14.2): no Realizador ele aparece raramente no vídeo, como pede o contrato para 18 anos ou mais. Fala com a própria voz: uma frase só, de até 14 palavras, e a Helena não a cita nem repete, responde pelo nome ("Calma, Zappy.", "Quase, Zappy.", "Boa pergunta, Zappy."). Diz o engano comum do exemplo próprio do vídeo (dois percentuais que se anulam, ponto percentual lido como por cento, a porcentagem do CDI lida sobre o dinheiro) ou pergunta como conferir. Nunca fala do caso do Faça você, nunca fica perto do resultado e não se mexe nas pausas. A frase dele é uma frase inteira da fala; a Helena grava o clipe inteiro e, no Estúdio, `dialogos` troca só aquele trecho pela tomada com a voz dele (lote em `vozes/zappy-videos.elevenlabs.txt`). André e Débora falam em outros clipes, nunca no dele. |
| Figurantes | o colega de apartamento, o primo, o dono da padaria, a dona do imóvel, o colega do trabalho, o amigo da mensagem, a colega da chamada de vídeo, a mesa do Copom | Adultos de fundo, sem rosto detalhado, vestidos pela função. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. O engano do amigo (a média simples, aula 6) é contado pela Helena, sem voz própria. |

André e Débora dizem uma frase de adulto (uma decisão, uma dúvida prática ou um atalho tentador), até 14 palavras, no máximo num clipe por aula e nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você, nos lotes [andre-videos.elevenlabs.txt](../vozes/andre-videos.elevenlabs.txt) e [debora-videos.elevenlabs.txt](../vozes/debora-videos.elevenlabs.txt). A voz é de adulto jovem; ouvir um teste antes de gravar o curso e, se não soar natural, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém.

### Atuação na faixa

O adulto aparece decidindo com dinheiro de verdade da vida dele: o primeiro salário, o aluguel dividido, uma dívida com o primo, a compra parcelada para o trabalho, a reserva de emergência, a caução, a primeira aplicação, a mensagem de golpe. O humor vem da situação (o aluguel pago com pão, a pilha de moedas que dobra no anúncio) e dura 2 s. Ninguém é ridicularizado por errar: quando André faz a conta rápida dos juros (aula 5) ou Débora aceita a parcela que cabe no mês (aula 6), a cena para e pergunta antes de mostrar o porquê. Nada de tom infantil, diminutivo ou moral sobre consumo; a pessoa que assiste nunca é perguntada sobre a própria renda ou dívida.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, André, Débora | Existem as mãos de repouso, apresentar e apontar na vista frontal de Helena; nas versões adultas, só a frente em repouso. |
| `escuta` | Helena, nas 56 pausas e no fim de cada clipe | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena, em quase todos os clipes | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena, com até quatro dedos | Falta desenhar, com um a quatro dedos levantados. |
| `palma` | Helena (aula 14, código) | Falta desenhar: mão aberta, firme e calma, sem susto. |
| Segurar objeto | André (celular, peça do armário, caneta, chave, papel da venda), Débora (celular, cartão, compras, lápis) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita`, `atencao` | André e Débora, contidas, de adulto | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação das versões adultas. `neutra` existe. |
| Zappy `falando` | Zappy, uma vez em cada um dos cinco clipes | Pose oficial do projeto do Zappy. |
| `falando` de André e Débora | André (2.2, 5.1 e 13.2) e Débora (3.2, 6.1, 8.1 e 11.1), uma frase cada | Falta a boca articulada das versões adultas (o acervo só tem a boca em repouso). |

## Cenários

A cena é uma bancada de trabalho adulta: a situação de um lado, o dado e a decisão em áreas fixas do painel, com base verde-escura do Realizador, superfícies claras e acentos dourados. Para economizar, os 26 cenários do `cenas.json` saem de cinco bases modulares e de telas desenhadas.

| Base | Cenários do `cenas.json` | Construção |
| --- | --- | --- |
| Trabalho | `distribuidora`, `sala-noticia`, `estacionamento-moto`, `sala-selecao`, `mesa-trabalho-debora`, `reuniao-online` | Mesa do escritório da distribuidora, copa do trabalho, estacionamento com a moto, sala de seleção com uma mesa e um lápis, mesa de trabalho de Débora com o computador e a chamada de vídeo. |
| Casa | `estudio-debora`, `quitinete-cesta`, `extrato-reserva`, `apartamento-andre`, `escrivaninha-andre`, `cozinha-andre`, `calendario-caucao` | Quitinete de Débora (mesa de trabalho e cozinha), apartamento dividido de André (sala com caixas, escrivaninha, cozinha), cada um com um painel lateral para extrato, calendário, barra ou cartões. |
| Comércio | `mercado-bairro`, `loja-notebook`, `agencia-poupanca`, `restaurante-trabalho` | Mercado de bairro com o mapa até o atacado, loja de eletrônicos, agência genérica sem marca, restaurante perto do trabalho com a placa do prato do dia. |
| Cidade de exemplo | `rua-governo`, `mapa-cidade`, `bolsa-placar` | Rua com escola, hospital, estrada e prédio de governo sem bandeira, brasão nem texto; mapa desenhado da cidade de André; o mercado organizado que vira painel fictício. |
| Telas e painéis desenhados | `planilha-divida`, `simulador-renda-fixa`, `anuncio-cdi`, `corretora-tela`, `painel-escudo`, `tela-acoes` | Notebook e celular desenhados, sem marca, logotipo real, link, botão de compra ou campo de dados. |

## Objetos

O dinheiro aparece como barras em escala fixa quando a conta passa de dez; duas barras comparadas ficam alinhadas pela base ou pela esquerda, na mesma escala. Nos juros, a barra azul é o capital e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista. Letras, siglas e números entram como cartão, com no mínimo 56 px. A lista completa, por clipe, está no `cenas.json`; os grupos abaixo orientam a ordem de desenho.

| Grupo | Objetos | Aulas |
| --- | --- | --- |
| Barras em escala fixa | `barra-projeto`, `barra-mostra`, `barras-duas-diarias`, `barras-dez-quilos`, `barra-meta`, `barra-meta-caso`, `barra-salario`, `barra-fundo-caso`, `barra-preco`, `barra-capital`, `barra-saidas`, `barra-aluguel`, `barra-mercado`, `barra-preco-volume`, `barra-cdi`, `barra-carteira`, `barras-custo-minimo` | 1 a 7, 9, 12, 14 |
| Dinheiro e conta | `caixa-saldo`, `etiqueta-limite`, `folha-fatura`, `cartao-debito`, `cartao-credito`, `seta-pix`, `predio-banco-central`, `cadeado-reserva`, `caderneta`, `envelope-decimo`, `contracheque` | 1, 4, 10 |
| Extratos, folhas e tabelas | `extrato-caso`, `orcamento-mes`, `tabela-caixa-caso`, `extrato-reserva`, `coluna-aplicacao`, `coluna-pessoa`, `planilha-duas-colunas`, `planilha-caso`, `extrato-bruto-liquido`, `extrato-acao-caso`, `tabela-grupos`, `papel-acordo`, `contrato-caso` | 1, 2, 5, 8, 11 a 13 |
| Ofertas e preços | `anuncio-relogio`, `furadeira`, `cartao-locacao`, `cartao-passe`, `cartao-viagem`, `pacote-1kg`, `pacote-5kg`, `pacote-cafe-250`, `pacote-cafe-500`, `cartao-entrega`, `passagem-onibus`, `mapa-atacado`, `etiqueta-internet`, `selo-aumento`, `selo-desconto`, `etiqueta-servico-caso`, `etiqueta-notebook`, `duas-lojas`, `asterisco-clube`, `ofertas-caso`, `prato-do-dia`, `fila-pratos` | 2 a 4, 6, 13, 14 |
| Partes e porcentagens | `fatia-casa`, `fatia-reserva`, `quadrado-fracoes`, `balanca-pesos`, `mapa-ipca`, `cesta-caso`, `fatia-pizza`, `fracao-taxa`, `fracao-retorno` | 4, 6, 8, 11, 12 |
| Tempo | `calendario-semana`, `calendario-mes`, `linha-caixa`, `marca-menor-saldo`, `linha-meses`, `cartao-cliente-atrasado`, `regua-unidades`, `reta-saldos`, `blocos-juros`, `calendario-parcelas`, `calendario-caso`, `calendario-aniversario`, `linha-educa`, `linha-renda`, `linhas-parcelas`, `linhas-caso`, `linha-tempo-dois-anos`, `setas-fator`, `pilha-hoje`, `linha-tempo-caso`, `linha-dois-anos` | 1 a 3, 5, 6, 8, 10, 13, 14 |
| Indicadores e contratos | `celular-noticia`, `mesa-copom`, `ponteiro-selic`, `cartao-di`, `cartao-ipca`, `escala-taxas`, `boletim-tres-linhas`, `manchete-cidade`, `regua-fatores`, `grafico-distribuicao`, `painel-pib-caso`, `etiqueta-cet`, `parcela-dividida`, `cadeado`, `ponteiro`, `cadeado-ponteiro`, `cartoes-contratos`, `anuncio-celular`, `pilha-moedas`, `cartoes-xy`, `cartao-regra`, `formula-simples`, `formula-composta`, `destaque-cinco-reais`, `casas-decimais` | 5 a 7, 9, 10, 13 |
| Quem deve e quem protege | `chave-apartamento`, `cofre-cdb`, `cofre-titulo`, `cofre-amigo`, `tres-riscos`, `opcoes-caso`, `predio-governo`, `seta-emprestimo`, `preco-do-dia`, `tela-corretora`, `cartoes-produtos`, `setas-emissores`, `credor-socio`, `carteira-caso`, `escudo-regua`, `fora-do-escudo`, `bancos-aurora-brisa`, `teto-total` | 8, 10, 11 |
| Ação, bolsa e fundos | `linha-cotacao`, `caixa-operacao`, `mercado-bolsa`, `placar-indice`, `fichas-fundos` | 12 |
| Segurança | `mensagem-codigo`, `escudo-codigo`, `passos-se-enviou` | 14 |
| Prova e conferência | `cartao-questao`, `regua-fator`, `alternativas`, `cartao-questao-caso` | 14 |
| Abertura do curso | `abertura-curso`, `desenho-comparar`, `desenho-testar`, `desenho-conferir` | 1 |
| Meme vetorial de 2 s | `meme-aluguel-paes` (a dona do imóvel recebe pães no lugar do aluguel), com `cesta-paes` | 1 |

## Mecanismos do curso

- **Barra em escala fixa:** reserva, comprar e alugar, arroz e café na mesma quantidade, meta e depósitos, salário em etapas, aumento e desconto, saídas do parcelado, cesta, CDI, carteira, FGC, custo mínimo. A escala não muda durante a comparação; a parte desconhecida fica pontilhada.
- **Regra ao lado do exemplo:** a fórmula de cada coluna da planilha, a régua dos fatores (aumento e desconto, PIB real, híbrido, ganho real, data comum), a regra da poupança. O exemplo é sempre do vídeo, com números próprios.
- **Separar e juntar:** a reserva que sai primeiro, o salário em etapas, a parcela que se divide em juros e amortização, os dois grupos do extrato, o grupo de instituições sob o mesmo escudo.
- **Trajeto:** origem e chegada sempre à vista; o dinheiro nunca some nem se duplica (Pix, seta até o emissor, empréstimo ao governo, levar valores a uma data comum).
- **Lugar vazio pulsando:** o saldo do extrato, a coluna do caixa, as casas da meta, a régua dos fatores, as setas que não chegam aos emissores e as barras das ofertas deixam a vez com quem assiste.
- **Câmera parada na leitura de números:** toda linha com conta, escala ou tabela é marcada no storyboard; a aproximação acontece antes ou depois, nunca durante.

## Regras de cena deste curso

- Números escritos só onde a fala os usa; letras, siglas e números entram como cartão, com no mínimo 56 px.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, o Zappy não se mexe, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: a edição insere o tempo marcado no storyboard.
- O último quadro de cada clipe deixa a vez: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra o resultado da previsão, da montagem ou da mudança do Faça você, nem a justificativa com os dados do caso.
- Som só confirma uma mudança (o encaixe, o cadeado que fecha) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, corretora, logotipo, bandeira, brasão, tela real de Pix, de banco, de corretora ou da bolsa. Os nomes Aurora e Brisa são fictícios. Notícia, boletim, contrato, anúncio e mensagem levam selo de exemplo; a mensagem de golpe não mostra link legível nem número real.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

No Realizador, cada momento do Faça você tem quatro passos: uma previsão livre, a montagem no quadro, a mudança de uma condição calculada (a revisão, com resposta numérica) e a escolha da justificativa. O clipe 1 monta o caso do momento Como no vídeo, com os mesmos dados, depois de ensinar a ideia com um exemplo próprio, e termina na pergunta da previsão; o clipe 2 faz o mesmo com o momento Agora outro caso. Nenhum dos dois diz o resultado da previsão, da montagem ou da mudança, nem a justificativa com os dados do caso; quando a justificativa pedida é a própria definição da aula (o limite como crédito, o CET, a média ponderada, o aniversário de cada depósito, o valor no tempo), o vídeo ensina a definição em geral e a atividade pede que a pessoa a aplique. A regra do código de acesso (aula 14) é ensinada de propósito, por ser de segurança.

| Aula | Clipe 1 ensina com exemplo próprio | Clipe 1 deixa para quem estuda | Clipe 2 deixa para quem estuda | Cenas |
| --- | --- | --- | --- | --- |
| 1 | Três funções do dinheiro; a reserva sai primeiro (2.400 e 400) | Quais impressões cabem, o teto com o espaço mais caro e a decisão | O saldo próprio de hoje, o saldo da sexta e por que o limite fica fora | 1 e 2 |
| 2 | Prazo da oferta não é necessidade; comprar e alugar pelo mesmo uso; custo de oportunidade (furadeira) | Se o passe custa menos, a economia com mais viagens e o dado que falta | O menor saldo, a falta com a entrada atrasada e o que resolve sem juros | 3 e 4 |
| 3 | Mesma quantidade, preço por unidade e custo completo (arroz) | A opção de menor custo, o transporte de B e por que a escolha mudou | Se 110 bastam, o aporte depois do mês sem depósito e o ajuste no teto | 5 e 6 |
| 4 | Base de cada porcentagem; parte de uma parte (salário de André) | Se a formação passa de um terço, a manutenção nova e o que ficou constante | O preço final, o desconto que desfaz 60% e por que não basta o mesmo percentual | 7 e 8 |
| 5 | Taxa e prazo na mesma unidade; base fixa; reta (empréstimo do primo) | Se os juros chegam a 90, o total com sete meses e a mudança de fórmula | Quando os saldos se separam, a diferença no mês 3 e a fórmula de B | 9 e 10 |
| 6 | Todas as saídas; diferença não é taxa; CET; juros e amortização (notebook) | Se o acréscimo passa de 8%, a amortização e por que a diferença não é taxa | Se a cesta passa de 4%, os pesos iguais e a diferença para o IPCA | 11 e 12 |
| 7 | Selic, Copom, taxa DI e IPCA; ponto percentual e variação relativa (10 para 13) | Se a meta subiu 2% relativos, a queda relativa e o contrato a taxa fixa | O volume por habitante, a população constante e o limite da média | 13 e 14 |
| 8 | Poupar e investir; os dois grupos do extrato; taxa líquida (reserva de Débora) | Se o ganho passa de 50, a taxa com custos menores e por que o saldo subiu mais | A opção que chega a tempo, a queda máxima de C e a hipótese da data | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida; fatores que se multiplicam (6% e 2%) | Quem rende mais entre A e C, C com inflação de 7% e o dado que falta | Quem entrega o maior ganho líquido, X com CDI de 8% e a conclusão | 17 e 18 |
| 10 | Poupar e poupança; regra; aniversário (1.200 em 10 de março) | Se já entraram 4 reais, o saldo em 18 de maio e os ciclos | A maior soma, a renda que iguala e por que somas iguais não bastam | 19 e 20 |
| 11 | Distribuidor e emissor; credor e sócio; exposição (carteira de 5.000) | Se o banco responde por metade, a troca para o RDC e a posição na empresa | Se o limite cobre tudo, o teto restante menor e o dado que mudou | 21 e 22 |
| 12 | Só o dinheiro que passou de mão; cotação sem venda (ações de André) | Se o resultado foi positivo, a perda com dividendos menores e o porquê | O movimento da carteira, os pesos 80 e 20 e o resultado diferente | 23 e 24 |
| 13 | Bruto, líquido e real; contar em almoços (5.000 para 5.300) | Se o real passa de 4%, a cesta 10% mais cara e por que a subtração não é exata | Qual proposta vale mais hoje, a tarifa e a escolha que passa à frente | 25 e 26 |
| 14 | Custo mínimo com assinatura; código não se manda; o que fazer se enviou (fone) | A oferta confirmada mais barata, seis meses de assinatura e a verificação segura | A taxa por período, o regime simples e como conferir | 27 e 28 |

## Ordem de produção

1. Barras em escala fixa, a régua dos fatores, a bancada e as poses `escuta`, `pensar`, `contar-dedos`, as expressões e a mão que segura das versões adultas: servem a quase todas as aulas.
2. Aulas 1 a 3 (abertura do curso, padaria, primeiro salário, furadeira, fluxo do mês, arroz, computador novo), que validam o elenco, as barras, as pausas e a entrada do Zappy e das vozes do André e da Débora.
3. Aulas 4 a 8 (salário em etapas, internet, empréstimo do primo, planilha da dívida, notebook, cesta da quitinete, notícia do Copom, cidade, reserva, caução).
4. Aulas 9 a 14 (renda fixa, CDB, poupança, Tesouro, corretora, escudo, ações, carteira, almoço, moto, fone, teste de seleção).
5. Teste com três adultos da faixa, de escolaridades diferentes, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, voz em `voiceTags`, Na tela em `screenDirection`, apostila em `resolvedExample` e `takeaway`) e `roteiros/faca-voce.json`; a cena de cada clipe está em `cenas_dados.py`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa realizador
(cd docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais && python faisca_pratica.py --realizador)
node_modules/.bin/biome format --write docs/aulas-interativas/realizador/educacao-financeira/roteiros/faca-voce.json docs/aulas-interativas/realizador/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/alinhar_prerequisitos.py
bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts
cd packages/core && bun test tests/aulas-realizador-financas.test.ts
```

No Windows, o `faisca_pratica.py` grava os manifestos e o lote de voz com CRLF; o repositório guarda esses arquivos com LF (o Git normaliza ao adicionar, e o Biome também). O `aplicar_revisao_20261222.py` só é preciso quando a mudança é nele (ele sobrescreve a fala, o Na tela e os textos do Faça você com o texto que guarda); uma mudança só de cena pede rodá-lo de novo, porque o Na tela sai de `cenas_dados.py`. O `faisca_derivados.py` refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Realizador em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O `faisca_pratica.py` refaz a prática e o lote de voz do Faça você (com `--check`, só confere). Se um título de parte mudou, o `alinhar_prerequisitos.py` e o `gerar-jogos.ts` levam o título novo às atividades dos jogos. O HTML, o PDF e o Word da apostila, os HTML das bibliotecas e o `roteiros/README-producao.md` saem no workflow `olitef-review`.

Os textos dos jogos ficam em `packages/core/src/activity-games/realizador*-cenas.json` e nos gabaritos, e os registros dos jogos rodam nesta ordem, na raiz, para cada nível (`basico`, `intermediario`, `avancado`): `bun .../jogos_dicas_<nível>_20261222.ts`, `bun .../exemplos_<nível>_20261222.ts` e `bun .../jogos_laboratorios_<nível>_20261222.ts`; depois `python .../jogos_pratica_ri_20261222.py` e `python .../jogos_pratica_ra_20261222.py` e, por fim, `bun .../bibliotecas/gerar-jogos.ts`. Todos são idempotentes e aceitam `--dry` (os Python, `--check`). Não edite os jogos à mão: os laboratórios saem dos retratos `laboratorios_base_<nível>_20261222.json`. Depois, rode no core `activity-games-realizador.test.ts` e `activity-games-exemplos-realizador-<nível>.test.ts` e, no member-shell, `realizador-<nível>-ver-exemplo.test.ts` e `realizador-<nível>-laboratorios.test.ts`.
