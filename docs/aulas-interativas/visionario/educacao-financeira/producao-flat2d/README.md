# Educação financeira · Visionário · produção em flat 2D

Vinte e oito clipes em catorze aulas, animados no EdiSVG e montados no EdiAula, seguindo o contrato de [STORYBOARD-EDISVG.md](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias (11 a 17 anos), para estudantes de 15 a 17 anos. Duração estimada pela fala: 3332 s no total, de 101 a 145 s por clipe, já com 7 s de pausas de participação em cada um (duas pausas por clipe). O primeiro clipe abre o curso, como pede o contrato: a Helena se apresenta, o Zappy diz uma frase, ela conta as três coisas que o estudante vai fazer e como as aulas funcionam, e termina em "Vamos começar?" antes da história. O tempo é o que o conteúdo pede: cada clipe tem uma ideia, a situação, o exemplo com números próprios, o porquê de cada conta e a pergunta que passa a vez.

| Arquivo | Para que serve |
| --- | --- |
| [REVIEW.md](REVIEW.md) | Review pedagógico do curso, de cada aula, do Faça você e dos jogos, com o que foi corrigido na fonte |
| [ALINHAMENTO.md](ALINHAMENTO.md) | Aula por aula: habilidades da BNCC do Ensino Médio, alcance, matriz do curso e o que prepara para a OLITEF Nível 3 |
| [aula-01.storyboard.md](aula-01.storyboard.md) a [aula-14.storyboard.md](aula-14.storyboard.md) | Storyboard de cada aula, com os dois clipes, âncoras na fala, pausas, voz do Zappy e último quadro |
| [cenas.json](cenas.json) | Contrato de cena dos 28 clipes, para montar no EdiSVG |
| [cenas_dados.py](cenas_dados.py) | Fonte única da cena, da atuação, das pausas, das falas do Zappy, do Dedé e da Debinha e do último quadro de cada clipe; dela saem os storyboards, o `cenas.json`, os lotes de voz e o Na tela do `curso.json` |
| [gerar_storyboards.py](gerar_storyboards.py) | Gera os catorze storyboards, o `cenas.json` e os lotes `vozes/zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt` a partir de `cenas_dados.py` |
| [aplicar_revisao_20261222.py](aplicar_revisao_20261222.py) | Registro da revisão de 22/12/2026 aplicada a `roteiros/curso.json` e `roteiros/faca-voce.json` |
| [conferir.py](conferir.py) | Conferência dos roteiros, do `cenas.json`, dos storyboards, do Zappy (pelas regras comuns de [zappy_no_video.py](../../../../propostas/aulas-animadas-2026-12-21/zappy_no_video.py)), das respostas guardadas e das dicas do Faça você (só biblioteca padrão) |
| [alinhar_prerequisitos.py](alinhar_prerequisitos.py) | Alinha o pré-requisito das atividades dos jogos ao título atual de cada parte (com `--check`, só confere) |
| [jogos_dicas_20261222.ts](jogos_dicas_20261222.ts) | Registro das trocas de texto e dos casos dos jogos do Visionário que davam a resposta ou repetiam outra faixa (com `--dry`, só confere) |
| [exemplos_20261222.ts](exemplos_20261222.ts) | Registro do "Ver exemplo" dos jogos do Visionário refeito para não passar pela resposta (com `--dry`, só confere) |
| [jogos_casos_tipos.ts](jogos_casos_tipos.ts), `jogos_casos_basico.ts`, `jogos_casos_intermediario*.ts`, `jogos_casos_avancado*.ts`, [jogos_textos_20261222.ts](jogos_textos_20261222.ts) | Os casos próprios das rodadas que repetiam outra faixa e as trocas de texto, lidos por `jogos_dicas_20261222.ts` |
| [jogos_laboratorios_20261222.ts](jogos_laboratorios_20261222.ts), [jogos_laboratorios_textos_20261222.ts](jogos_laboratorios_textos_20261222.ts), [laboratorios_base_20261222.json](laboratorios_base_20261222.json) | Registro dos laboratórios: escala do dinheiro por jogo, enunciados próprios e Ouvir, a partir do retrato dos laboratórios (com `--dry`, só confere) |
| [jogos_pratica_vi_20261222.py](jogos_pratica_vi_20261222.py), [jogos_pratica_va_20261222.py](jogos_pratica_va_20261222.py) | Registros dos bônus do intermediário e do "Outro cenário" do avançado sobre os casos novos (com `--check`, só confere) |

A fala manda e mora em [`roteiros/curso.json`](../roteiros/curso.json). O storyboard cita a fala exata e prende cada evento visual a uma frase dela; ele nunca reescreve a fala. O Na tela de cada parte é montado das mesmas linhas de cena do storyboard, então os dois não se contradizem. Mudou a fala ou a cena, rode a sequência do fim deste arquivo.

## Elenco e figurino

A família vem do acervo canônico ([`art/aulas/flat-2d/prototipos.json`](../../../../../art/aulas/flat-2d/prototipos.json)): rosto, cabelo e óculos são a identidade; a roupa acompanha a idade e a função, com a cor-assinatura de cada um. No Visionário entram as versões de 15 a 17 anos, `dede-visionario` (jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho) e `debinha-visionario` (blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco): proporções quase adultas, postura de quem decide, confere e revê, expressões contidas e humor que vem da situação. Aos 15 a 17 anos o desenho não volta à miniatura infantil. O figurino de cena é uma camada própria do rig, trocada sem redesenhar o personagem.

| Personagem | ID | Figurino neste curso | Papel nas cenas |
| --- | --- | --- | --- |
| Helena | `helena` | Figurino de professora do acervo, sem troca: ela conduz de fora da história. | Voz de todas as aulas. Entra no começo de cada clipe, sai quando a cena precisa da tela inteira e volta para a pergunta. Nas pausas fica em `escuta`, com a boca em repouso. Júlio não entra neste curso; ele fica para as aulas de design e a formação de professores. |
| Dedé Visionário | `dede-visionario` | Base do acervo. Figurinos de cena, sempre com o tênis vermelho: colete e crachá de jovem aprendiz da loja de material de construção (aulas 1, 4, 6 e 10), baixo nas costas no corredor dos estúdios (aula 3), casaco de ônibus no anúncio do CDI (aula 9), camiseta do uniforme na sala de aula (aula 12). | Protagonista das cenas do primeiro emprego com carteira assinada e da banda: o primeiro salário, o festival, o orçamento do mês, os estúdios, o salário dividido com a casa, a guitarra, o celular parcelado, a manchete, o décimo terceiro, a simulação da ação, a bolsa, a venda da guitarra, o fone e a mensagem do código. Fala uma frase curta com a própria voz em 2.2, 5.1, 6.1, 13.2 e 14.1. |
| Debinha Visionário | `debinha-visionario` | Base do acervo. Figurinos de cena, sempre com um rosa: crachá do estágio (aulas 3, 5, 8 e 9), roupa de ficar em casa (aulas 2, 6, 8 e 13), blazer de base na corretora, no escudo e na prova (aulas 11 e 14). | Protagonista das cenas do estágio e da faculdade: o vídeo da vaga, o cursinho, o notebook, a planilha, a cesta da casa, a cidade vizinha, a aplicação da faculdade, a matrícula, a renda fixa, os títulos públicos, a corretora, o FGC, o fone e a questão da OLITEF. Fala uma frase curta com a própria voz em 3.2, 8.1, 9.1 e 11.1. |
| Zappy | `zappy` | Arte oficial, sem redesenho. Poses do projeto oficial; aqui, só `falando`. | Na abertura do curso (1.1) e como parceiro de teste ou contraponto em outros oito clipes (1.2, 3.1, 4.2, 7.1, 9.2, 12.1, 13.1 e 14.2). Fala com a própria voz: diz uma frase só, de até 14 palavras, e a Helena não a cita nem repete, responde pelo nome ("Calma, Zappy.", "Boa pergunta, Zappy!"). Diz o engano comum do exemplo próprio do vídeo (somar o limite ao saldo, aplicar o preço menor a todas as horas, somar descontos, chamar ponto percentual de por cento, ler 110% do CDI sobre o dinheiro, contar a cotação sem venda, subtrair taxas) ou pergunta como conferir. Nunca fala do caso do Faça você, nunca fica perto do resultado e não se mexe nas pausas. A frase dele é uma frase inteira da fala; a Helena grava o clipe inteiro e, no Estúdio, `dialogos` troca só aquele trecho pela tomada com a voz dele (lote em `vozes/zappy-videos.elevenlabs.txt`). Dedé e Debinha falam em outros clipes, nunca no dele. |
| Figurantes | `figurante-baterista`, `figurante-locador`, a mãe de Dedé, a mãe de Debinha, a colega da chamada de vídeo, o vendedor da guitarra, o vendedor de celulares, a mesa do Copom | Adultos e adolescentes de fundo, sem rosto detalhado, vestidos pela função. | Só ambientam; nunca recebem destaque nem gesto que concorra com o conteúdo. |

A Debinha diz uma frase curta com a própria voz em quatro clipes (3.2, 8.1, 9.1 e 11.1) e o Dedé, em cinco (2.2, 5.1, 6.1, 13.2 e 14.1), nos lotes [debinha-videos.elevenlabs.txt](../vozes/debinha-videos.elevenlabs.txt) e [dede-videos.elevenlabs.txt](../vozes/dede-videos.elevenlabs.txt): uma frase de adolescente (aposta, objeção ou plano), até 14 palavras, no máximo um clipe por aula, nunca no clipe do Zappy, na abertura ou na pausa, e nunca a resposta do vídeo ou do Faça você. A voz é de adolescente de 15 a 17 anos; ouvir um teste antes de gravar o curso e, se soar como adulto imitando, a frase volta para a narração da Helena. A Helena grava o clipe inteiro com a frase, e o Estúdio troca o trecho pela voz de quem fala (`dialogos`); só articula a boca quem está falando. Ninguém cita a fala de ninguém.

### Atuação na faixa

O jovem aparece propondo, comparando ou revendo uma decisão de quase adulto: o primeiro salário, o estágio, a faculdade, a compra parcelada, a aplicação, a mensagem de golpe. O humor vem da situação (o aluguel pago com ingressos, os óculos que levam o depósito do cursinho, a pilha de moedas que dobra no anúncio, os confetes da cotação que ninguém vendeu). Ninguém é ridicularizado por errar: quando Dedé faz a conta rápida dos juros da guitarra (aula 5) ou o Zappy diz o engano comum, a cena para e pergunta antes de mostrar o porquê.

### Poses e expressões

| Pose ou expressão | Quem usa | No acervo |
| --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Debinha, Dedé | Existem as mãos de repouso, apresentar e apontar na vista frontal de Helena; nas versões Visionário, só a frente em repouso. |
| `escuta` | Helena, nas 56 pausas e no fim de cada clipe | Falta desenhar. É a pose mais usada do curso. |
| `pensar` | Helena, em quase todos os clipes | Falta desenhar (dedo no queixo, olhar para cima). |
| `contar-dedos` | Helena, com até cinco dedos | Falta desenhar, com um a cinco dedos levantados. |
| `palma` | Helena (aula 14, código) | Falta desenhar: mão aberta, firme e calma, sem susto. |
| `comemorar` curto | Debinha (aula 8) | Falta desenhar (punho fechado, sem pulo). |
| `surpresa` contida | Dedé (aula 5), Debinha (aula 3) | Falta desenhar nas versões Visionário. |
| Segurar objeto | Debinha (celular, crachá, cartão da questão), Dedé (contracheque, baixo, celular, envelope do décimo terceiro) | Falta a mão fechada segurando, com o objeto como peça separada. |
| Expressões `curiosa`, `duvida`, `descoberta`, `satisfeita`, `atencao` | Todos, mais contidas que no Arquiteto | Faltam os conjuntos de olhos, sobrancelhas, boca e inclinação das versões Visionário. `neutra` existe. |
| Zappy `falando` | Zappy, uma vez em cada um dos nove clipes | Pose oficial do projeto do Zappy. |
| `falando` de Dedé e Debinha | Dedé (2.2, 5.1, 6.1, 13.2 e 14.1) e Debinha (3.2, 8.1, 9.1 e 11.1), uma frase cada | Falta a boca articulada das versões Visionário (o acervo só tem a boca em repouso). |

## Cenários

A cena é uma bancada de projeto: o objeto, o estado e a hipótese ocupam áreas fixas, com base azul, superfícies claras e acentos magenta e violeta. Para economizar, os 28 cenários do `cenas.json` saem de cinco bases modulares e de telas desenhadas.

| Base | Cenários do `cenas.json` | Construção |
| --- | --- | --- |
| Trabalho e estudo | `balcao-loja`, `escritorio-estagio`, `mesa-cursinho`, `calendario-matricula`, `mesa-prova`, `sala-aula-simulacao` | Balcão da loja de material de construção, mesa do escritório do estágio com a tela grande, mesa de estudos com luminária e calendário; sala de aula com o painel da simulação. |
| Casa | `quarto-debinha`, `quarto-debinha-extrato`, `quarto-debinha-fone`, `escrivaninha-dede`, `quarto-dede-compra`, `cozinha-dede`, `cozinha-debinha`, `sala-manchete` | Quartos de Dedé e de Debinha, cozinhas das duas casas e a sala de Dedé, cada um com um painel lateral para o extrato, o calendário, a barra ou os cartões. |
| Comércio | `loja-notebook`, `loja-guitarra`, `loja-guitarra-propostas`, `loja-celular`, `estudio-ensaio`, `agencia-poupanca` | Lojas de eletrônicos, de instrumentos e de celulares, o corredor de dois estúdios e uma agência genérica, sem marca. |
| Cidade de exemplo | `praca-festival`, `rua-governo`, `mapa-cidade`, `bolsa-placar` | Praça com o palco do festival; rua com escola, hospital, estrada e prédio de colunas sem bandeira, brasão nem texto; mapa desenhado da cidade vizinha; o mercado de bancas que vira painel fictício. |
| Telas e painéis desenhados | `simulador-renda-fixa`, `anuncio-cdi`, `corretora-tela`, `painel-escudo` | Celular, notebook e painéis desenhados, sem marca, logotipo real, link, botão de compra ou campo de dados. |

## Objetos

O dinheiro aparece como barras em escala fixa quando a conta passa de dez; duas barras comparadas ficam alinhadas pela base ou pela esquerda, na mesma escala. Nos juros, a barra azul é o capital e a dourada é o juro, com a mesma forma e um brilho no contorno da dourada, para a cor não ser a única pista. Letras, siglas e números entram como cartão, com no mínimo 56 px. A lista completa, por clipe, está no `cenas.json`; os grupos abaixo orientam a ordem de desenho.

| Grupo | Objetos | Aulas |
| --- | --- | --- |
| Barras em escala fixa | `barra-banda`, `barra-festival`, `barras-tres-diarias`, `barras-estudios`, `barra-meta`, `barra-meta-grupo`, `barra-salario`, `barra-evento`, `barra-preco`, `barra-fica`, `barra-saidas`, `blocos-grupos`, `barra-cdi`, `barra-prefixado`, `barra-carteira`, `barra-grupo`, `carteira-xy`, `carteira-caso`, `barras-custo-minimo` | 1 a 4, 6, 9, 11, 12, 14 |
| Dinheiro e conta | `caixa-saldo`, `etiqueta-limite`, `cartao-debito`, `cartao-credito`, `fatura`, `seta-pix`, `predio-banco-central`, `cadeado-reserva`, `caderneta`, `cofre-poupar` | 1, 10 |
| Extratos, folhas e tabelas | `extrato-cinco-linhas`, `orcamento-mes`, `tabela-caixa-projeto`, `extrato-debinha`, `painel-dois-grupos`, `extrato-caso`, `extrato-bruto-liquido`, `planilha-duas-colunas`, `planilha-ab`, `tabela-grupos` | 1, 2, 5, 8, 11 a 13 |
| Regras e faixas | `placa-norte`, `placa-sul`, `faixas-norte`, `bloco-taxa`, `cartao-grafica-a`, `cartao-grafica-b`, `faixas-regra`, `tres-funcoes` | 1, 3, 10 |
| Partes e porcentagens | `fatia-casa`, `fatia-faculdade`, `quadrado-fracoes`, `etiqueta-notebook`, `etiqueta-equipamento`, `balanca-pesos`, `cesta-mes`, `cesta-caso` | 4, 6 |
| Tempo | `calendario-semana`, `calendario-mes`, `linha-caixa`, `linha-meses`, `regua-unidades`, `reta-saldos`, `calendario-pagamentos`, `calendario-dias`, `calendario-aniversario`, `linhas-parcelas`, `linhas-caso`, `linha-tempo-dois-anos`, `linha-tempo-caso`, `setas-fator`, `linha-dois-anos` | 1 a 3, 5, 6, 8, 10, 13, 14 |
| Indicadores e contratos | `celular-manchete`, `mesa-copom`, `ponteiro-selic`, `cartao-di`, `cartao-ipca`, `escala-taxas`, `boletim-tres-linhas`, `regua-fatores`, `mapa-ipca`, `etiqueta-cet`, `cadeado`, `ponteiro`, `cadeado-ponteiro`, `cartoes-contratos`, `cartoes-xy` | 6, 7, 9, 13 |
| Quem deve e quem protege | `tela-corretora`, `cartoes-papeis`, `setas-emissores`, `fatia-pizza`, `predio-governo`, `seta-emprestimo`, `preco-do-dia`, `escudo-regua`, `fora-do-escudo`, `teto-total`, `bancos-lume-sereno`, `cofre-cdb`, `cofre-titulo`, `cofre-debenture`, `tres-riscos` | 8, 10, 11 |
| Ação, bolsa e fundos | `credor-socio`, `painel-simulacao`, `linha-cotacao`, `caixa-operacao`, `mercado-bolsa`, `placar-indice`, `fichas-fundos` | 12 |
| Segurança | `mensagem-codigo`, `escudo-codigo`, `passos-se-enviou`, `asterisco-clube` | 14 |
| Abertura do curso | `abertura-curso`, `desenho-comparar`, `desenho-testar`, `desenho-conferir` | 1 |
| Memes vetoriais de 2 s | `meme-ingresso-locadora` (o aluguel pago com ingressos), `oculos-quebrados` (o depósito que vai para a ótica) | 1, 3 |

## Mecanismos do curso

- **Barra em escala fixa:** caixa e reserva, comprar e alugar, estúdios, meta e depósitos, salário em etapas, descontos, saídas da compra parcelada, cesta, CDI e prefixado, carteira, FGC, custo mínimo. A escala não muda durante a comparação; a parte desconhecida fica pontilhada.
- **Regra ao lado do exemplo:** a função por partes do estúdio, a fórmula de cada coluna da planilha, a régua dos fatores (deflacionar, combinar inflação e taxa real, retorno real, data comum). O exemplo é sempre do vídeo, com números próprios.
- **Separar e juntar:** a reserva que sai primeiro, o salário em etapas, o que fica depois de cada desconto, a parcela que se divide em juros e amortização, os dois grupos do extrato, o grupo de bancos sob o mesmo escudo.
- **Trajeto:** origem e chegada sempre à vista; o dinheiro nunca some nem se duplica (Pix, fórmula composta, seta até o emissor, empréstimo ao governo, levar valores a uma data comum).
- **Lugar vazio pulsando:** o saldo do extrato, a coluna do caixa, as faixas das gráficas, as casas da meta, a régua dos fatores, as setas que não chegam aos emissores e as barras das ofertas deixam a vez com quem assiste.
- **Câmera parada na leitura de números:** toda linha com conta, escala ou tabela é marcada no storyboard; a aproximação acontece antes ou depois, nunca durante.

## Regras de cena deste curso

- Números escritos só onde a fala os usa; letras, siglas e números entram como cartão, com no mínimo 56 px.
- Nas pausas de participação a imagem para, Helena fica em `escuta` com a boca em repouso, o Zappy não se mexe, não toca som e nada brilha antes do fim da pausa. O áudio gerado não garante esse silêncio: a edição insere o tempo marcado no storyboard.
- O último quadro de cada clipe deixa a vez: uma pergunta, um lugar vazio ou uma escolha sem resposta. O vídeo nunca mostra o resultado da previsão, da montagem ou da mudança do Faça você, nem a justificativa com os dados do caso.
- Som só confirma uma mudança (o encaixe, o cadeado que fecha) e nunca indica certo ou errado.
- Sem marca real, aplicativo, banco, corretora, logotipo, bandeira, brasão, tela real de Pix, de banco, de corretora ou da bolsa. Jornal, manchete, boletim, contrato, anúncio e mensagem levam selo de exemplo; a mensagem de golpe não mostra link legível nem número real.
- A faixa de legenda (y de 922 a 1022) fica livre de conteúdo.
- Helena e o conteúdo não disputam a tela: quando a cena precisa do quadro inteiro, ela sai e a voz continua.

## Ligação com o Faça você

No Visionário, cada momento do Faça você tem quatro passos: uma previsão livre, a montagem no quadro, a mudança de uma condição calculada (a revisão, com resposta numérica) e a escolha da justificativa. O clipe 1 monta o caso do momento Como no vídeo, com os mesmos dados, depois de ensinar a ideia com um exemplo próprio, e termina na pergunta da previsão; o clipe 2 faz o mesmo com o momento Agora outro caso. Nenhum dos dois diz o resultado da previsão, da montagem ou da mudança, nem a justificativa com os dados do caso; quando a justificativa pedida é a própria definição da aula (o limite como crédito, a média ponderada, o PIB por habitante como média, o valor do dinheiro no tempo), o vídeo ensina a definição em geral e a atividade pede que o estudante a aplique. A regra do código de acesso (aula 14) é ensinada de propósito, por ser de segurança.

| Aula | Clipe 1 ensina com exemplo próprio | Clipe 1 deixa para o estudante | Clipe 2 deixa para o estudante | Cenas |
| --- | --- | --- | --- | --- |
| 1 | Três funções do dinheiro; a reserva sai primeiro (600 e 100) | Quais coberturas cabem, o teto com o som mais caro e o plano | O saldo de hoje da conta de 360, o saldo de amanhã e a frase dos papéis | 1 e 2 |
| 2 | Prazo da oferta não é necessidade; comprar e alugar pelo mesmo uso; custo de oportunidade (câmera) | A opção mais barata para seis sessões, o empate e a manutenção | O menor saldo do caixa, a falta com a entrada atrasada e o que o fechamento esconde | 3 e 4 |
| 3 | Tarifa por faixas e taxa por pedido (estúdios) | A gráfica mais barata, as faixas e a tiragem de 120 | Se 115 bastam, o aporte exato e o plano depois do mês sem depósito | 5 e 6 |
| 4 | Base de cada porcentagem; parte de uma parte (salário de Dedé) | Se a criação fica com 30% do total, as bases e a reserva nova | O preço depois dos dois descontos, o desconto único e a ordem | 7 e 8 |
| 5 | Taxa e prazo na mesma unidade; base fixa; reta (guitarra) | Se os juros passam de 100, o montante e o prazo maior | Quando B passa A, a planilha, o período seguinte e a fórmula de B | 9 e 10 |
| 6 | Todas as saídas; diferença não é taxa; CET; juros e amortização (celular) | Se a diferença passa de 50, as saídas e a amortização | Se a cesta sobe mais de 3%, as partes, os pesos iguais e o porquê | 11 e 12 |
| 7 | Selic, Copom, taxa DI e IPCA; ponto percentual e variação relativa (4 para 5) | Se a alta relativa passa de 10%, as medidas e a volta | O volume real da região, os fatores, o PIB por pessoa e o limite da média | 13 e 14 |
| 8 | Poupar e investir; os dois grupos do extrato; taxa líquida (aplicação de Debinha) | Se o aumento passa de 10%, os fluxos, os custos maiores e o porquê | A opção que chega a tempo, os riscos, a queda máxima de C e o limite | 15 e 16 |
| 9 | Prefixada, pós-fixada e híbrida; fatores que se multiplicam (3% e 7%) | Se C passa A, a classificação, a inflação de 4% e a troca de posição | Quem lidera, as taxas no mesmo período, o CDI do empate e o limite | 17 e 18 |
| 10 | Poupar e poupança; regra; aniversário (depósito de 800 em 20 de março) | Se os dois depósitos já renderam, os ciclos e a soma dos créditos | A maior soma, os meses, a parcela que iguala e a ressalva | 19 e 20 |
| 11 | Distribuidor e emissor; credor e sócio; exposição (carteira de 2.000) | Se a empresa supera o banco, as ligações e a troca de 150 | Se tudo fica coberto, os limites, o grupo único e o dado que mudou | 21 e 22 |
| 12 | Só o dinheiro que passou de mão; cotação sem venda (simulação de 200) | O sinal do resultado, o caixa, a venda por 490 e a interpretação | Se a carteira sobe, as funções, os pesos 80 e 20 e o porquê | 23 e 24 |
| 13 | Bruto, líquido e real com imposto; contar em fones (1.000 para 1.120) | Se o real passa de 4%, os números, a inflação de 8% e o porquê | Qual proposta vale mais hoje, os valores presentes e a parcela maior | 25 e 26 |
| 14 | Custo mínimo com assinatura; código não se manda; o que fazer se enviou (fone) | A oferta mais barata, o custo de B, os cinco meses e o procedimento | A taxa anual, o fator, o regime simples e o engano dos 10,5% | 27 e 28 |

## Ordem de produção

1. Barras em escala fixa, a régua dos fatores, a bancada e as poses `escuta`, `pensar`, `contar-dedos`, as expressões e a mão que segura das versões Visionário: servem a quase todas as aulas.
2. Aulas 1 a 3 (abertura do curso, festival, primeiro salário, câmera, orçamento, estúdios, cursinho), que validam o elenco, as barras, as pausas e a entrada do Zappy com a voz dele.
3. Aulas 4 a 8 (salário em etapas, notebook, guitarra, planilha, celular, cesta, manchete, cidade vizinha, aplicação, matrícula).
4. Aulas 9 a 14 (renda fixa, CDI, poupança, governo, corretora, escudo, simulação da ação, bolsa, fone, guitarra, compra pela internet, questão da OLITEF).
5. Teste com três adolescentes da faixa, como pede a proposta, antes de fechar a gravação em lote.

## Regenerar e conferir

A fonte é `roteiros/curso.json` (fala em `script`, voz em `voiceTags`, Na tela em `screenDirection`, apostila em `resolvedExample` e `takeaway`) e `roteiros/faca-voce.json`; a cena de cada clipe está em `cenas_dados.py`. Depois de editar, na raiz do repositório:

```bash
python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py --faixa visionario
python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_pratica.py --visionario
node_modules/.bin/biome format --write docs/aulas-interativas/visionario/educacao-financeira/roteiros/faca-voce.json docs/aulas-interativas/visionario/educacao-financeira/nativo/aula-*.manifesto.json
python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/gerar_storyboards.py
python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/conferir.py
python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/alinhar_prerequisitos.py
bun docs/aulas-interativas/visionario/bibliotecas/educacao-financeira/gerar-jogos.ts
cd packages/core && bun test tests/aulas-visionario-financas.test.ts
```

No Windows, o `faisca_pratica.py` grava os manifestos e o lote de voz com CRLF; o repositório guarda esses arquivos com LF (o Git normaliza ao adicionar, e o Biome também). O `aplicar_revisao_20261222.py` só é preciso quando a mudança é nele (ele sobrescreve a fala, o Na tela e os textos do Faça você com o texto que guarda); uma mudança só de cena pede rodá-lo de novo, porque o Na tela sai de `cenas_dados.py`. O `faisca_derivados.py` refaz roteiros, falas, HTML dos roteiros, manifestos, apoio do adulto e conteúdo da apostila e troca só a entrada do Visionário em `cursos-compilados.json` e `catalogo-nativo.json` (com `--check`, só confere). O `faisca_pratica.py` refaz a prática e o lote de voz do Faça você (com `--check`, só confere). Se um título de parte mudou, o `alinhar_prerequisitos.py` e o `gerar-jogos.ts` levam o título novo às atividades dos jogos. Os textos dos jogos ficam em `packages/core/src/activity-games/visionario-*.json`, e os registros dos jogos rodam nesta ordem, na raiz: `bun .../jogos_dicas_20261222.ts`, `bun .../exemplos_20261222.ts`, `bun .../jogos_laboratorios_20261222.ts`, `python .../jogos_pratica_vi_20261222.py`, `python .../jogos_pratica_va_20261222.py` e `bun .../bibliotecas/gerar-jogos.ts`. Não edite os laboratórios dos `visionario*-cenas.json` à mão: eles saem de `jogos_laboratorios_20261222.ts`. Depois, rode os testes `activity-games-visionario.test.ts` e `activity-games-exemplos-visionario.test.ts` (core) e `visionario-ver-exemplo.test.ts` e `visionario-laboratorios.test.ts` (member-shell). O HTML, o PDF e o Word da apostila, os HTML das bibliotecas e o `roteiros/README-producao.md` saem no workflow `olitef-review`.
