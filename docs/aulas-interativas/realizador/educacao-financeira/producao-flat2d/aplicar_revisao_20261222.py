"""Registro da revisão de 22/12/2026 da Educação financeira do Realizador (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o exemplo resolvido e a ideia para
guardar da apostila (resolvedExample e takeaway) de cada parte, os títulos que mudaram e a apresentadora Helena. O
Na tela (screenDirection) é montado a partir das linhas de cena de cenas_dados.py, as mesmas dos storyboards, para
que os dois nunca se contradigam. Em roteiros/faca-voce.json, troca só os textos que davam a resposta antes da hora
(dicas do Zappy e as frases que as repetem, um enunciado e dois dados da consulta que já classificavam a resposta),
sem mudar cenas, números, opções nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa realizador, faisca_pratica.py --realizador, gerar_storyboards.py e
alinhar_prerequisitos.py (ver README.md).
"""
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from cenas_dados import AULAS as CENAS  # noqa: E402

PASTA = AQUI.parent / 'roteiros'

AULAS = {
    1: 'Dinheiro, reserva e conta',
}

P = {}

P['a01-p01'] = dict(
    objective='Reconhecer o dinheiro como meio de troca, unidade de conta e reserva de valor e separar a reserva antes de testar se uma proposta cabe no orçamento.',
    voiceTags=['[warmly]', '[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Oi, eu sou a Helena. Neste curso, a gente vai usar números para decidir coisas da vida adulta: o salário que cai na conta, o aluguel, o cartão, uma dívida, a primeira aplicação. Comigo está o Zappy. Eu fico nas atividades, mas hoje vim dar um oi. Que bom, Zappy! Você vai comparar propostas pelo custo total, testar o que muda quando uma condição muda e conferir cada resposta por outro caminho. Primeiro você assiste, e depois é você quem testa no Faça você. Vamos começar?

Débora trabalha como designer e acabou de entregar a identidade visual de uma padaria do bairro. O dono propôs pagar com pão e café pelo mês inteiro. Ela gostou da ideia, mas o aluguel da quitinete vence no dia dez, e a dona do imóvel não aceita pão. Por que não dá para pagar tudo com troca?

Porque a troca direta só funciona quando os dois querem exatamente o que o outro tem, na mesma hora. O dinheiro resolve isso, e por isso ele tem três funções. É meio de troca: a padaria paga em reais, e Débora usa os mesmos reais para pagar o aluguel. É unidade de conta: serviço, aluguel e conta de luz ganham preço na mesma medida, e dá para somar e comparar. E é reserva de valor: o que sobra hoje pode ser usado depois, mesmo que os preços mudem até lá. Num orçamento, a reserva sai primeiro, porque é um dinheiro que já tem destino. Se Débora recebe dois mil e quatrocentos reais por um projeto e separa quatrocentos para os meses sem cliente, as escolhas do mês cabem nos dois mil que sobram, e cada gasto é testado contra esses dois mil, nunca contra o valor inteiro.

Agora a mostra de fotografia de uma associação de bairro: oitocentos e vinte reais em caixa, com cem reservados. O espaço custa quatrocentos e vinte, e há duas impressões possíveis: a fosca, por duzentos e sessenta, ou a brilhante, por duzentos e noventa e cinco. O café é opcional e fica de fora. Antes de fazer a conta, um palpite: testando uma de cada vez, quais impressões cabem sem mexer na reserva?''',
    resolvedExample='Um caixa de R$ 1.500 protege R$ 250 de reserva: as escolhas cabem em R$ 1.250. Um aluguel de R$ 900 deixa R$ 350. Uma proposta de R$ 330 cabe; uma de R$ 380 só caberia mexendo na reserva.',
    takeaway='O dinheiro é meio de troca, unidade de conta e reserva de valor; num orçamento, a reserva sai antes da escolha.',
)

P['a01-p02'] = dict(
    title='O que já está na conta hoje?',
    objective='Calcular o saldo do dia só com o que já aconteceu, separar dele o limite, que é crédito, e a fatura, que ainda vai sair, e reconhecer o Pix como meio que move o dinheiro.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André começou no primeiro emprego com carteira assinada, numa distribuidora, e o salário caiu hoje. O aplicativo do banco mostra, na mesma tela, três números: saldo, mil e oitocentos reais; limite disponível, mil e quinhentos; e a fatura do cartão, novecentos, que vence na semana que vem. Qual desses números é dinheiro dele?

Só o saldo, que é o dinheiro que já está na conta. O limite é crédito: um valor que o banco aceita emprestar, e o que for usado vira dívida, quase sempre com juros altos, como no cheque especial. A fatura é o contrário: uma conta que ainda vai sair, numa data marcada. O cartão separa as duas coisas. No débito, a compra sai do saldo na hora. No crédito, o saldo de hoje não muda, mas a compra entra na fatura e vira uma conta do mês seguinte. E o Pix não cria dinheiro: ele só leva o dinheiro de uma conta para outra, por um sistema que o Banco Central opera. Se o colega de apartamento manda trezentos e cinquenta por Pix com a parte dele do aluguel, e André paga oitenta e cinco no débito do mercado, o saldo vai de mil e oitocentos para dois mil e sessenta e cinco. Já a conta de internet agendada para sexta ainda não saiu: enquanto sexta não chega, ela é um plano, e não um movimento.

Agora uma conta que abriu o dia com quinhentos e quarenta reais. Entrou um Pix de cento e oitenta e cinco e saiu um débito de noventa. O aplicativo mostra ainda duzentos e cinquenta de limite e uma fatura de trezentos e dez para sexta. Antes de calcular, um palpite: o saldo próprio de hoje paga duas faturas iguais a essa?''',
    resolvedExample='Uma conta tinha R$ 1.200, recebeu R$ 300 por Pix e pagou R$ 140 no débito: o saldo de hoje é R$ 1.360. Uma compra de R$ 200 no crédito não muda esse saldo, mas entra na fatura; o limite de R$ 2.000 fica fora, porque é crédito.',
    takeaway='Saldo é o que já está na conta hoje. O Pix só move o dinheiro, o limite é crédito, a compra no crédito vira fatura e o agendado ainda não saiu.',
)

P['a02-p01'] = dict(
    objective='Separar a necessidade de uso da pressão do anúncio, comparar comprar e alugar pelo mesmo número de usos confirmados e reconhecer o custo de oportunidade de uma escolha.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André mudou para um apartamento dividido com um amigo e precisa montar dois armários e uma estante. No celular aparece um anúncio: furadeira por trezentos e vinte reais, com um relógio dizendo que a promoção acaba em uma hora. O relógio prova que ele precisa comprar a furadeira?

Não prova. O relógio fala do prazo da oferta, e não da necessidade dele. O que André precisa é de dois dias de furadeira, e comprar é só um jeito de conseguir esse uso. Uma loja do bairro aluga a mesma ferramenta por quarenta e cinco reais a diária. Para comparar com justiça, as duas opções têm de atender ao mesmo número de usos confirmados: duas diárias custam noventa, contra os trezentos e vinte da compra, e a compra só ficaria mais barata a partir de oito diárias. A decisão também depende do contexto: quem monta móveis todo mês, ou trabalha com isso, tem outros usos para contar. E tem uma conta que não aparece no anúncio. Os duzentos e trinta reais que ele deixaria de gastar pagam a conta de luz do mês. O que você deixa de fazer quando escolhe uma coisa tem nome: custo de oportunidade.

Agora um plano de mobilidade. A bicicleta compartilhada custa oito reais por viagem. O passe de trinta dias custa noventa e seis e inclui até vinte viagens, e a campanha do passe termina hoje. No mês, estão previstas dez viagens. Antes de comparar, um palpite: o passe custa menos para esse uso?''',
    resolvedExample='Uma lavadora de alta pressão custa R$ 540 ou R$ 60 por dia alugada, e há três dias de uso certos. Alugar custa R$ 180, e a compra só passa a valer a partir de dez diárias. Os R$ 360 da diferença podem pagar outra coisa: esse é o custo de oportunidade.',
    takeaway='Compare comprar e alugar pelo mesmo número de usos confirmados; o prazo do anúncio não prova necessidade, e o que você deixa de fazer também é custo.',
)

P['a02-p02'] = dict(
    objective='Distinguir orçamento de fluxo de caixa, acompanhar o saldo data a data e localizar o menor saldo do mês, que o fechamento esconde.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André montou o orçamento do mês numa planilha. Ele começa o mês com cento e cinquenta reais. O salário, de dois mil e cem, cai no dia sete. A parte dele no aluguel, novecentos, vence no dia cinco, e as outras despesas, mil reais, ficam para depois do salário. No fim do mês, sobram trezentos e cinquenta. Fechou no azul, então dá para pagar tudo em dia. Fechar o mês com sobra garante dinheiro no dia de cada pagamento?

Não garante. O orçamento olha o mês inteiro de uma vez: tudo o que deve entrar e tudo o que deve sair. O fluxo de caixa olha as datas, uma linha depois da outra, e o saldo de cada linha abre a seguinte. No dia cinco, André tem só os cento e cinquenta do começo, porque o salário ainda não chegou, e o aluguel é de novecentos. Faltam setecentos e cinquenta naquele dia, mesmo com o mês terminando com sobra. Se ele não fizer nada, a falta vira multa e juros de atraso, ou vira cheque especial. O fechamento esconde o pior momento do caminho; por isso vale procurar o menor saldo do mês, e não só o último. Enxergar a falta antes da data dá tempo de procurar uma saída mais barata que o crédito.

Agora um caixa que começa com oitenta reais. No dia dois entram trezentos e sessenta, no dia seis saem quatrocentos, no dia quinze entram duzentos e oitenta e no dia dezoito saem duzentos e vinte. Antes de montar o caixa na ordem das datas, um palpite: ele fica negativo em alguma dessas datas?''',
    resolvedExample='Um caixa começa com R$ 300. No dia 4 sai uma conta de R$ 500, e no dia 10 entram R$ 1.800. O mês fecha com R$ 1.600, mas no dia 4 faltam R$ 200: o menor saldo vem antes da entrada.',
    takeaway='O orçamento olha o mês inteiro; o fluxo de caixa olha as datas. Procure o menor saldo, e não só o último.',
)

P['a03-p01'] = dict(
    objective='Fixar a mesma quantidade antes de comparar ofertas, calcular o preço por unidade e somar o custo completo da compra, com a entrega ou o deslocamento contados uma vez.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André e o colega de apartamento fazem a compra do mês juntos, e o arroz acabou: eles precisam de dez quilos. No mercado do bairro, o pacote de um quilo custa cinco reais e noventa. No atacado, o pacote de cinco quilos custa vinte e sete reais. O pacote grande é mais barato?

Para responder, primeiro fixe a quantidade: as duas propostas têm de entregar os mesmos dez quilos. No bairro são dez pacotes, cinquenta e nove reais. No atacado são dois pacotes, cinquenta e quatro. Dividindo pelo peso, o quilo sai por cinco e noventa num e cinco e quarenta no outro. Até aqui, o atacado ganha. Só que o atacado fica do outro lado da cidade, e as passagens de ônibus de ida e volta somam nove reais. Esse custo existe só por causa dessa compra, então entra na conta, e entra uma vez, como um frete. Com ele, o atacado vai a sessenta e três, e o bairro passa à frente. O preço da etiqueta é só o começo: o que decide é o custo completo da mesma quantidade.

Agora o café para um encontro: são precisos dois quilos. A loja A vende pacotes de duzentos e cinquenta gramas a nove reais e cobra seis de entrega por pedido. A loja B vende pacotes de quinhentos gramas a dezenove reais, com retirada gratuita. Antes de contar os pacotes, um palpite: qual opção tem o menor custo informado?''',
    resolvedExample='Para 6 litros de detergente: frascos de 500 ml a R$ 3 somam 12 frascos, R$ 36, mais R$ 8 de entrega, R$ 44. Galões de 2 litros a R$ 11 somam 3 galões, R$ 33, mais R$ 12 de transporte, R$ 45.',
    takeaway='Fixe a mesma quantidade, compare o preço por unidade e some o custo completo, com a entrega ou o deslocamento contados uma vez.',
)

P['a03-p02'] = dict(
    objective='Calcular o aporte que leva a uma meta pelo que falta e pelo número de depósitos, conferir somando e refazer o plano quando um depósito falha, contando só os depósitos que restam.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora trabalha como designer, com MEI, e o computador dela já não aguenta os arquivos dos clientes. O novo custa quatro mil e oitocentos reais. Ela já tem mil e duzentos guardados e quer comprar daqui a seis meses, depositando o mesmo valor no fim de cada mês, numa conta sem rendimento. Quanto precisa guardar por mês?

Primeiro, o que falta: de mil e duzentos até quatro mil e oitocentos, três mil e seiscentos. Depois, em quantos depósitos: seis. Três mil e seiscentos divididos por seis dão seiscentos por mês, e dá para conferir somando: mil e duzentos, mais seis depósitos de seiscentos, chegam a quatro mil e oitocentos. Seiscentos por mês eu consigo, o computador novo sai em junho. No terceiro mês, um cliente atrasou o pagamento, e o depósito não saiu. O que já foi guardado continua lá: depois de dois depósitos, ela tem dois mil e quatrocentos. Faltam dois mil e quatrocentos, e agora restam três depósitos, de oitocentos cada. Se oitocentos não cabem no que ela fatura, a conta não decide sozinha: Débora pode mudar o prazo, escolher outro computador ou cortar outra despesa. A matemática mostra o tamanho do problema; a decisão leva em conta a vida real.

Agora uma ferramenta de novecentos e trinta reais. Já há duzentos e dez guardados, e cabem seis depósitos mensais iguais antes da compra, sem juros, retiradas ou mudança de preço. Antes de calcular, um palpite: cento e dez reais por mês bastam?''',
    resolvedExample='Meta de R$ 3.000 em cinco meses, com R$ 500 guardados: faltam R$ 2.500, ou R$ 500 por mês. Se o segundo depósito falhar, depois do primeiro há R$ 1.000; faltam R$ 2.000 em três depósitos, cerca de R$ 666,67 cada.',
    takeaway='Aporte é o que falta dividido pelos depósitos que restam; confira somando e, se o plano mudar, refaça só com os depósitos que ainda vêm.',
)

P['a04-p01'] = dict(
    objective='Identificar a base de cada porcentagem numa regra em etapas e calcular a participação no total multiplicando as frações de cada etapa.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André recebeu o salário líquido do mês: três mil reais. Ele decidiu duas regras. Um terço vai para o aluguel e as contas da casa. E quinze por cento do que sobrar vão para a reserva de emergência. Na pressa, ele pensou em calcular os quinze por cento sobre o salário inteiro, de uma vez. Dá no mesmo?

Não dá, porque toda porcentagem vale sobre uma base, e a base é a que a regra diz. Primeiro sai um terço, mil reais, e sobram dois mil. Os quinze por cento valem sobre esses dois mil: trezentos reais para a reserva. Calcular sobre o salário inteiro daria quatrocentos e cinquenta, mais do que a regra pede. E, se André quiser saber quanto do salário inteiro foi para a reserva, ele compara os trezentos com os três mil: um décimo, dez por cento. Há um atalho para isso. Dois terços do salário ficam depois da primeira regra, e quinze por cento de dois terços dão o mesmo um décimo. É uma parte de uma parte, e as frações se multiplicam. Por isso, antes de toda conta, vale a pergunta: por cento de quê?

Agora um grupo que arrecadou novecentos e sessenta reais. Um quarto fica para a manutenção, e a formação recebe quarenta por cento do que resta depois disso. O saldo fica livre para outros usos. Antes de identificar a base de cada parte, um palpite: a formação recebe mais de um terço do total?''',
    resolvedExample='De R$ 4.000, um quinto vai para as contas e sobram R$ 3.200. Se 25% do resto vão para um curso, são R$ 800, que valem 20% do total: quatro quintos vezes um quarto dá um quinto.',
    takeaway='Toda porcentagem tem uma base. Numa parte de uma parte, as frações se multiplicam.',
)

P['a04-p02'] = dict(
    objective='Aplicar aumentos e descontos percentuais seguidos, cada um sobre o preço que está valendo, e explicar por que as porcentagens não se somam nem se anulam e os fatores se multiplicam.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''O plano de internet que Débora usa para trabalhar custava cento e cinquenta reais por mês. Na renovação, subiu vinte por cento. Ela reclamou, e a operadora ofereceu vinte por cento de desconto sobre o preço novo. Subiu vinte por cento, caiu vinte por cento, voltou ao preço de antes! Calma, Zappy. Será que voltou?

Não voltou, porque as duas porcentagens não usam a mesma base. O aumento vale sobre os cento e cinquenta: vinte por cento são trinta, e o plano vai a cento e oitenta. O desconto vale sobre os cento e oitenta: vinte por cento agora são trinta e seis, e o plano fica em cento e quarenta e quatro. Ela paga menos do que antes do aumento, porque o desconto foi calculado sobre uma base maior. Outro jeito de ver é olhar o que fica. Um aumento de vinte por cento multiplica o preço por um vírgula dois; um desconto de vinte por cento deixa oitenta por cento, multiplica por zero vírgula oito. Um vírgula dois vezes zero vírgula oito dá zero vírgula noventa e seis. Porcentagens seguidas não se somam nem se anulam: os fatores se multiplicam, e cada um usa o preço que está valendo.

Agora um serviço de duzentos reais que fica vinte e cinco por cento mais caro na renovação. No mês seguinte, a empresa oferece vinte por cento de desconto sobre o preço reajustado, sem outras taxas. Antes de recalcular a base a cada mudança, um palpite: o preço final fica acima, abaixo ou igual ao inicial?''',
    resolvedExample='Uma mensalidade de R$ 400 sobe 10% e vai a R$ 440. Um desconto de 10% sobre R$ 440 tira R$ 44, e ela fica em R$ 396. Os fatores: 1,1 vezes 0,9 dá 0,99.',
    takeaway='Cada mudança usa o preço que está valendo; os fatores se multiplicam, e as porcentagens não se somam nem se anulam.',
)

P['a05-p01'] = dict(
    objective='Distinguir capital, juros e montante, converter a taxa para a unidade do prazo e calcular juros simples sobre a base fixa, reconhecendo o crescimento linear.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André pegou dois mil reais emprestados com um primo para pagar o depósito do aluguel novo. Eles combinaram por escrito: juros simples de dezoito por cento ao ano, e tudo pago de uma vez daqui a quatro meses. Dezoito por cento de dois mil? Trezentos e sessenta de juros! É isso que ele vai pagar de juros?

Não é, porque a taxa é ao ano e o prazo é de quatro meses: as duas precisam falar a mesma língua antes da conta. Juros são o preço do dinheiro no tempo. O valor emprestado é o capital, o preço são os juros, e capital mais juros é o montante. Nos juros simples, a base fica fixa: todo mês a conta volta ao capital do começo. Então dezoito por cento ao ano viram um e meio por cento ao mês, a décima segunda parte. Um e meio por cento de dois mil são trinta reais por mês, e em quatro meses, cento e vinte. O montante é de dois mil cento e vinte. Num gráfico, os saldos de cada mês ficam numa reta, porque todo mês soma o mesmo valor. Antes de usar a calculadora, confira três coisas: a unidade da taxa, a do prazo e o regime.

Agora um contrato de setecentos e cinquenta reais com juros simples de vinte e quatro por cento ao ano, por cinco meses, sem pagamentos no meio nem outras cobranças, com o ano de doze meses. Antes de converter a taxa, um palpite: os juros chegam a noventa reais?''',
    resolvedExample='R$ 3.000 a juros simples de 12% ao ano por seis meses: 1% ao mês, R$ 30 por mês, R$ 180 em seis meses. O montante é R$ 3.180.',
    takeaway='Taxa e prazo na mesma unidade; nos juros simples a base fica fixa, e os saldos crescem em linha reta.',
)

P['a05-p02'] = dict(
    objective='Ler numa planilha a fórmula dos juros simples e dos compostos, explicar por que os saldos só se separam depois do primeiro período e arredondar só no resultado final.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André está atrasado com uma conta e quer entender quanto a dívida pode crescer. Numa planilha, ele simula dois mil reais a cinco por cento ao mês, em duas colunas: uma com juros simples e outra com juros compostos. Na primeira linha, as duas mostram dois mil e cem. Se as duas colunas começam iguais, como saber qual é a composta?

Abrindo a fórmula de cada célula. Na coluna simples, cada linha soma os mesmos cem reais, os cinco por cento do capital do começo. Na composta, cada linha multiplica a linha de cima por um vírgula zero cinco: os juros de cada período são calculados sobre o saldo que já tem juros dentro. Por isso, na segunda linha, a simples vai a dois mil e duzentos e a composta a dois mil duzentos e cinco. Os cinco reais a mais são juros sobre os juros do primeiro período. A diferença começa pequena e cresce a cada linha, e é assim que uma dívida no crédito caro escapa do controle. Mais um cuidado de planilha: formatar a célula com duas casas só muda o que aparece, não o valor guardado. Arredonde para centavos só no resultado final.

Agora duas simulações que começam com oitocentos reais a dois por cento ao mês. A usa juros simples, e B incorpora os juros todo mês, sem outros fluxos. Antes de comparar as duas colunas, um palpite: em que mês os saldos começam a ser diferentes?''',
    resolvedExample='R$ 500 a 10% por período: na coluna simples, 550, 600 e 650; na composta, 550, 605 e 665,50. A fórmula composta multiplica a linha de cima por 1,1; a simples soma sempre R$ 50.',
    takeaway='Nos juros compostos, cada linha multiplica o saldo anterior; os juros entram na base e a diferença cresce a cada período. Arredonde só no fim.',
)

P['a06-p01'] = dict(
    objective='Somar todas as saídas de uma compra parcelada, cada uma na sua data, distinguir a diferença em reais da taxa, reconhecer o CET e separar juros e amortização numa parcela.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora precisa de um notebook mais forte para os trabalhos de design. À vista, custa três mil reais. Parcelado, a loja pede quinhentos de entrada, mais dez parcelas de duzentos e noventa e nove e uma tarifa de cadastro de quarenta. Duzentos e noventa e nove cabe no faturamento, posso fechar hoje. A parcela que cabe no mês diz quanto custa a compra?

Não diz. A parcela é um pedaço do compromisso, e o compromisso inteiro é a soma de tudo o que sai, cada valor na sua data: a entrada e a tarifa hoje, e as dez parcelas nos meses seguintes. Somando, são três mil quinhentos e trinta reais, quinhentos e trinta a mais que à vista. Essa diferença ainda não é a taxa de juros, porque o dinheiro sai em datas diferentes: a mesma diferença paga em dois meses custaria muito mais caro que em dez. Por isso o contrato precisa informar o custo efetivo total, o CET, uma taxa que junta juros, tarifas e datas e serve para comparar propostas. Dentro de cada parcela há duas partes. Os juros pagam o uso do dinheiro no mês, calculados sobre o que ainda se deve. A amortização é o resto, e só ela diminui a dívida. Se a loja cobra três por cento ao mês sobre os dois mil e quinhentos financiados, a primeira parcela tem setenta e cinco de juros e só duzentos e vinte e quatro de amortização.

Agora o orçamento de um conserto: novecentos reais à vista, ou cento e oitenta de entrada, uma tarifa inicial de trinta e seis parcelas mensais de cento e trinta, a primeira daqui a um mês. Antes de montar o total pago em todas as datas, um palpite: o acréscimo passa de oito por cento do preço à vista?''',
    resolvedExample='Uma geladeira de R$ 2.000 à vista ou R$ 400 de entrada mais 8 parcelas de R$ 230: R$ 2.240 no total, R$ 240 a mais. Com juros de 2% ao mês sobre os R$ 1.600 financiados, a primeira parcela tem R$ 32 de juros e R$ 198 de amortização.',
    takeaway='O custo do parcelado é a soma de todas as saídas, cada uma na sua data; a diferença em reais não é a taxa, e só a amortização reduz a dívida.',
)

P['a06-p02'] = dict(
    objective='Calcular a variação de uma cesta como média ponderada pelos gastos, relacionar o IPCA a uma cesta com pesos e explicar o poder de compra.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora mora sozinha e gasta dois mil reais por mês entre aluguel, mil e duzentos, e mercado, oitocentos. Neste ano, o aluguel foi reajustado em seis por cento, e o mercado ficou três por cento mais barato. Um amigo fez a conta rápida: seis menos três, dividido por dois, um e meio por cento. O custo de vida dela subiu um e meio por cento?

Não subiu isso, porque a média simples trata os dois gastos como se pesassem igual, e o aluguel pesa mais no orçamento dela. Calcule cada parte em reais. Seis por cento de mil e duzentos são setenta e dois reais a mais. Três por cento de oitocentos são vinte e quatro a menos. A conta do mês sobe quarenta e oito reais sobre dois mil: dois vírgula quatro por cento. Cada variação pesa conforme a parte que o gasto ocupa no total; isso é uma média ponderada. A inflação oficial funciona do mesmo jeito. O IPCA, calculado pelo IBGE, acompanha uma cesta de produtos e serviços com pesos de uma população de referência. A sua inflação pode ser diferente da oficial, porque a sua cesta tem outros pesos. E quando os preços sobem mais que a renda, o mesmo dinheiro compra menos: é o poder de compra que cai.

Agora uma cesta mensal de seiscentos reais: quatrocentos e cinquenta em transporte e cento e cinquenta em comunicação. O transporte sobe oito por cento, e a comunicação cai quatro, com as mesmas quantidades. Antes de recalcular cada parte, um palpite: a alta total passa de quatro por cento?''',
    resolvedExample='Uma cesta de R$ 1.000 tem R$ 700 de moradia, que sobe 5%, e R$ 300 de lazer, que cai 10%. São R$ 35 a mais e R$ 30 a menos: a cesta sobe R$ 5, ou 0,5%, e não a média simples de menos 2,5%.',
    takeaway='Numa cesta, cada variação pesa pela parte do gasto; o IPCA é uma cesta com pesos, e a sua inflação pode ser outra.',
)

P['a07-p01'] = dict(
    objective='Ligar a Selic, o Copom, a taxa DI e o IPCA à sua função e distinguir a diferença em pontos percentuais da variação relativa de uma taxa.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André viu a notícia no celular: o Copom subiu a Selic. No grupo do trabalho, um colega que está financiando um carro já reclamou. O que essa notícia diz? A Selic é a taxa básica de juros da economia, e quem define a meta dela é o Copom, um comitê do Banco Central, que sobe ou desce essa meta para tentar manter a inflação perto do alvo. A taxa básica influencia o custo do crédito novo e o rendimento de muitas aplicações, com atraso. Nas notícias aparecem ainda a taxa DI, ligada ao CDI, que é a referência dos empréstimos de um dia entre os bancos, e o IPCA, que acompanha os preços ao consumidor.

Num exemplo, a meta passa de dez para treze por cento ao ano. A Selic foi de dez para treze, subiu três por cento. Quase, Zappy. Três o quê?

A diferença entre duas taxas se mede em pontos percentuais: de dez para treze, são três pontos percentuais. Já a variação relativa compara essa diferença com a taxa de partida: três sobre dez, trinta por cento. As duas contas estão certas, mas respondem a perguntas diferentes, e a notícia precisa dizer qual está usando.

Agora um boletim de exemplo: a meta Selic passa de oito para dez por cento ao ano. No mesmo ano, a taxa DI acumulada é de nove por cento, e o IPCA, de quatro. Antes de ligar cada número à sua função, um palpite: em termos relativos, a meta aumentou dois por cento?''',
    resolvedExample='Uma taxa vai de 6% para 9% ao ano: são 3 pontos percentuais e uma alta relativa de 50%, porque 3 dividido por 6 dá 0,5.',
    takeaway='A diferença entre duas taxas se mede em pontos percentuais; a variação relativa divide essa diferença pela taxa de partida.',
)

P['a07-p02'] = dict(
    objective='Separar no PIB o efeito dos preços e o do volume por fatores, calcular o PIB por habitante como média e reconhecer o que a média não mostra.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Uma reportagem sobre a cidade de André comemora: o valor da produção subiu trinta e dois por cento em um ano. O prefeito disse que a cidade produziu um terço a mais. Isso é verdade?

Não dá para saber só com esse número. O produto interno bruto, o PIB, soma o valor dos bens e serviços finais produzidos num lugar durante um período, em reais. Se os reais sobem, pode ser porque se produziu mais ou porque os preços subiram. Para separar as duas coisas, use fatores. O valor cresceu trinta e dois por cento: fator um vírgula trinta e dois. Os preços da produção subiram dez por cento: fator um vírgula um. Dividindo um vírgula trinta e dois por um vírgula um, sobra um vírgula dois: o volume real cresceu vinte por cento, e não trinta e dois. Para olhar por habitante, divida ainda pelo fator da população: o PIB por habitante é uma média. E média não conta tudo: a mesma média cabe numa cidade em que quase todos ganham parecido e numa em que poucos ficam com quase tudo.

Agora uma cidade cujo PIB nominal passa de quatrocentos para quatrocentos e sessenta e dois milhões de reais. O índice de preços da produção sobe dez por cento, e a população cresce cinco por cento. Antes de separar preços e volume, um palpite: o volume produzido por habitante subiu, caiu ou ficou igual?''',
    resolvedExample='Um PIB nominal cresce 26,5%, com preços 15% mais altos: 1,265 dividido por 1,15 dá 1,10, alta real de 10%. Com a população 10% maior, o volume por habitante fica igual.',
    takeaway='Divida os fatores para separar preço e volume; o PIB por habitante é uma média e não mostra como a renda se distribui.',
)

P['a08-p01'] = dict(
    title='Rendimento ou dinheiro novo?',
    objective='Separar, num extrato, o resultado da aplicação dos aportes e saques da própria pessoa e calcular a taxa líquida sobre o dinheiro que estava aplicado.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora guarda a reserva de emergência do trabalho numa aplicação. Poupar é a decisão de separar dinheiro hoje para usar depois; investir é escolher onde esse dinheiro fica, buscando um resultado, com prazo e risco. No começo do mês, a reserva tinha cinco mil reais. No fim, o aplicativo mostra cinco mil quatrocentos e trinta. Quatrocentos e trinta a mais, essa aplicação está rendendo muito bem. Quanto a aplicação rendeu de verdade?

O extrato tem dois grupos de movimentos, e a pergunta é de onde veio cada real. Um grupo é o resultado da aplicação: cinquenta de rendimento e cinco de imposto e taxas, quarenta e cinco líquidos. O outro é dinheiro que a própria Débora pôs e tirou: um aporte de quinhentos, de um projeto pago, e um saque de cento e quinze, para pagar o contador. O aporte aumenta o saldo, mas não é rendimento: é dinheiro novo. Para medir o desempenho, divida o resultado líquido pelo dinheiro que estava aplicado durante o mês, os cinco mil do começo: quarenta e cinco sobre cinco mil, zero vírgula nove por cento. Se um aporte tivesse entrado no começo do mês, ele também teria rendido, e a conta teria de considerar por quanto tempo ficou aplicado.

Agora um extrato que começa com seiscentos e quarenta reais. No fechamento do mês entram trinta e dois de rendimento e saem oito de custos. Só depois entram cento e vinte de aporte e saem quarenta de saque, e há ainda uma previsão de rendimento futuro. Antes de separar os fluxos, um palpite: o ganho líquido passa de cinquenta reais?''',
    resolvedExample='Uma aplicação de R$ 2.000 rende R$ 18 e paga R$ 2 de custos: ganho líquido de R$ 16, ou 0,8%. Um aporte posterior de R$ 300 leva o saldo a R$ 2.316, mas não muda a taxa.',
    takeaway='Separe o resultado da aplicação do dinheiro que você pôs ou tirou; a taxa líquida divide o ganho pelo que estava aplicado.',
)

P['a08-p02'] = dict(
    objective='Distinguir risco de crédito, de mercado e de liquidez e escolher, para uma conta com data marcada, a opção que chega a tempo antes de olhar o rendimento.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André precisa pagar mil e quinhentos reais de caução do apartamento novo no dia vinte. O dinheiro dele está em três lugares. Um CDB que rende mais, mas só libera no dia vinte e cinco. Um título que dá para vender em qualquer dia, pelo preço daquele dia. E mil e quinhentos que ele emprestou a um amigo, que prometeu devolver no dia dezoito. Qual desses lugares garante a caução?

Nenhum garante sozinho, e cada um falha de um jeito. O amigo pode não pagar na data: é o risco de crédito, o de quem deve não conseguir pagar. O título pode valer menos no dia em que for vendido: é o risco de mercado, o de o preço mudar. E o CDB pode render mais e mesmo assim chegar depois do vencimento: é o risco de liquidez, o de o dinheiro demorar a ficar disponível. Por isso, numa conta com data marcada, a pergunta vem nesta ordem: primeiro, o dinheiro chega até a data? Depois, chega o valor necessário? Só então, quanto rende. Um valor maior que chega tarde não paga a conta de hoje.

Agora uma despesa de setecentos e sessenta reais que vence no dia nove. A opção A libera setecentos e sessenta e cinco no dia oito. A opção B libera oitocentos e quinze no dia doze. E a C pode ser vendida no mercado por cerca de oitocentos, com preço variável. Antes de ligar cada obstáculo ao seu risco, um palpite: qual opção prevê o valor suficiente a tempo, sem vender nada antes?''',
    resolvedExample='Uma conta de R$ 1.000 vence no dia 15. Uma opção libera R$ 1.020 no dia 14; outra, R$ 1.100 no dia 20. Só a primeira chega a tempo, mesmo rendendo menos. Uma terceira, vendida por R$ 1.050 com tarifa de R$ 10, pode cair até R$ 40 e ainda pagar.',
    takeaway='Numa conta com data, pergunte primeiro se o dinheiro chega a tempo, depois se chega o valor, e só então quanto rende.',
)

P['a09-p01'] = dict(
    objective='Reconhecer as regras prefixada, pós-fixada e híbrida da renda fixa, explicar que a regra não garante o pagamento e multiplicar os fatores de inflação e taxa real.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora juntou a primeira reserva de verdade e foi ver onde deixá-la por um ano. A expressão que mais aparece é renda fixa. Fixo, nesse nome, é o valor que ela vai receber?

Não é. Em renda fixa, o que fica combinado na contratação é a regra do rendimento. E a regra não garante o pagamento: quem recebeu o dinheiro, o emissor, pode ter dificuldade para pagar. Há três tipos de regra. Na prefixada, a taxa inteira já é conhecida no começo, como um cadeado. Na pós-fixada, o rendimento acompanha uma referência que só se conhece depois, como o CDI, feito um ponteiro. Na híbrida, um índice de preços, como o IPCA, se junta a uma taxa real travada: cadeado e ponteiro juntos. Nesse caso, os dois pedaços se multiplicam, não se somam. Com inflação de seis por cento e taxa real de dois, o fator é um vírgula zero seis vezes um vírgula zero dois, um vírgula zero oito um dois: oito vírgula doze por cento no ano, um pouco mais que a soma. E vender antes do vencimento é outra história: o preço do dia pode ser maior ou menor.

Agora três propostas para um ano, até o vencimento, sem custos nem impostos. A paga dez por cento combinados na contratação. B acompanha cem por cento do CDI. C combina o IPCA do cenário, cinco por cento, com uma taxa real de quatro. Antes de associar cada proposta à sua regra, um palpite: entre A e C, qual rende mais no cenário inicial?''',
    resolvedExample='Uma proposta híbrida com inflação de 3% e taxa real de 5%: 1,03 vezes 1,05 dá 1,0815, ou 8,15% no ano, contra 8% da soma simples. Uma prefixada de 8,5% fica à frente nesse cenário.',
    takeaway='Na renda fixa, o combinado é a regra, e não o valor; no híbrido, os fatores de inflação e de taxa real se multiplicam.',
)

P['a09-p02'] = dict(
    title='Por cento de uma taxa',
    objective='Calcular a porcentagem de uma taxa de referência, comparar propostas na mesma unidade e no mesmo período, tirar os custos em reais e reconhecer o limite da estimativa.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André recebeu no celular o anúncio de um banco: CDB a cento e vinte por cento do CDI. Cento e vinte por cento do CDI? Então o dinheiro dobra e ainda sobra! Calma, Zappy. Quanto esse anúncio paga de verdade?

Os cento e vinte por cento não valem sobre o dinheiro: valem sobre a taxa do CDI. O CDI é uma taxa de referência entre os bancos, que anda perto da Selic. Num modelo simples, se o CDI acumular nove por cento no ano, cento e vinte por cento de nove dão dez vírgula oito por cento. É isso que o dinheiro rende no ano, antes de custos e impostos. Sobre cinco mil reais, são quinhentos e quarenta. Para comparar com outra proposta, as duas taxas precisam estar na mesma unidade e no mesmo período, e os custos saem em reais, depois. E é uma estimativa: na vida real o CDI muda de um dia para o outro, o cálculo é diário e o imposto de renda também entra.

Agora oitocentos reais aplicados por um período. X rende cento e dez por cento do CDI e desconta quatro reais de custos. Y rende dez por cento, sem custos. Use um CDI de dez por cento e o cálculo proporcional, sem impostos. Antes de transformar as taxas em reais, um palpite: quem entrega o maior ganho líquido?''',
    resolvedExample='R$ 2.000 a 95% do CDI, com CDI de 12% no período: 0,95 vezes 12% dá 11,4%, ou R$ 228 brutos. Com R$ 8 de custos, sobram R$ 220. Uma proposta de 11% sem custos daria R$ 220: empate.',
    takeaway='Uma porcentagem do CDI vale sobre a taxa, e não sobre o dinheiro; compare na mesma unidade e no mesmo período e tire os custos em reais.',
)

P['a10-p01'] = dict(
    objective='Distinguir poupar de poupança, aplicar a regra da poupança ligada à Selic e localizar o aniversário de cada depósito antes de somar rendimentos.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Poupar é uma ação: separar parte do dinheiro hoje para usar depois, em qualquer lugar. Poupança é um produto: a caderneta de poupança, com regras próprias. André recebeu a primeira parcela do décimo terceiro e quer saber como a poupança paga antes de depositar. Se ele depositar hoje, quando aparece o primeiro rendimento?

Não aparece todo dia. Na poupança, cada depósito tem o seu aniversário: o rendimento entra uma vez por mês, no mesmo dia do mês em que o dinheiro foi depositado. A regra dos depósitos novos soma a taxa referencial, a TR, a uma parte que depende da Selic: quando a meta da Selic está acima de oito e meio por cento ao ano, essa parte é de meio por cento ao mês; até esse limite, é setenta por cento da Selic. Num exemplo com TR zero e meio por cento ao mês, mil e duzentos reais depositados em dez de março rendem seis reais em dez de abril. Quem tira o dinheiro antes do aniversário perde o rendimento daquele ciclo. E, se André fizer outro depósito no meio do mês, esse dinheiro novo começa o próprio ciclo.

Agora uma pessoa que depositou quinhentos reais em quatro de abril e trezentos em dezoito de abril, com TR zero e meio por cento ao mês, sem retiradas. Ela consulta o extrato em doze de maio. Antes de associar cada depósito ao seu primeiro crédito, um palpite: nessa data, já foram creditados quatro reais?''',
    resolvedExample='Depósitos de R$ 1.000 em 2 de junho e R$ 600 em 25 de junho, com 0,5% ao mês e TR zero: em 10 de julho, só o primeiro rendeu, R$ 5. Em 25 de julho entram mais R$ 3.',
    takeaway='Poupar é uma ação; a poupança é um produto. Cada depósito rende no seu aniversário, e o rendimento do mês só entra quando o ciclo fecha.',
)

P['a10-p02'] = dict(
    objective='Reconhecer o Tesouro Nacional como emissor dos títulos públicos, o preço do dia na venda antes do vencimento e o calendário do Educa mais e do Renda mais, e distinguir a soma das parcelas do valor no tempo.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Quem paga um título público? O governo federal, por meio do Tesouro Nacional, que é o emissor. Quando o governo precisa de dinheiro para escolas, hospitais e estradas, ele pega emprestado vendendo títulos, e o Tesouro Direto é o caminho para uma pessoa comprar, por um banco ou uma corretora. Há títulos prefixados, títulos que acompanham a Selic e títulos que acompanham a inflação pelo IPCA. Débora quer começar uma reserva para a aposentadoria e outra para uma pós-graduação. Faz sentido usar o mesmo título para os dois objetivos?

Pode não fazer, porque alguns títulos têm um calendário pensado para um objetivo. O Educa mais junta dinheiro por anos e depois paga uma renda mensal por cinco anos, como mensalidades de um curso. O Renda mais junta para a aposentadoria e depois paga por vinte anos. Quem vende antes do vencimento recebe o preço do dia, que pode ser maior ou menor que o esperado. E um cuidado com as contas: somar parcelas mostra o total em reais, mas não diz quanto o fluxo vale hoje. Quinhentos reais por mês durante dois anos somam doze mil, só que doze mil espalhados em vinte e quatro meses valem menos do que doze mil na mão agora. Para comparar valores no tempo, falta uma taxa e as datas, que ficam para a aula treze.

Agora uma simulação depois da fase de acumulação, em reais de hoje: o Educa mais paga oitocentos reais por mês durante cinco anos, e o Renda mais paga cento e noventa por mês durante vinte anos. Nesta primeira soma, ignore o valor do dinheiro no tempo. Antes de converter os anos em meses, um palpite: qual dos dois fluxos tem a maior soma?''',
    resolvedExample='Uma renda de R$ 300 por mês durante 3 anos são 36 parcelas e R$ 10.800. Para a mesma soma em 10 anos, seriam 120 parcelas de R$ 90. As somas empatam, mas os calendários atendem objetivos diferentes.',
    takeaway='O Tesouro Nacional é o emissor; o Educa mais e o Renda mais têm calendários de pagamento, e somar parcelas não diz o valor no tempo.',
)

P['a11-p01'] = dict(
    objective='Seguir o dinheiro até o emissor de cada título, separar o distribuidor do emissor e o credor do sócio e calcular a exposição da carteira a um emissor.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora abriu conta numa corretora para começar a investir o dinheiro do trabalho. Na mesma tela aparecem um CDB, um RDC, uma debênture e uma ação, todos com a marca da corretora. Comprei tudo pela corretora, então é a corretora que me deve. Quem recebe o dinheiro em cada caso?

Na maioria dos casos, não é a corretora. Ela é a distribuidora: a vitrine que mostra e executa a compra. Quem recebe o dinheiro e promete devolver é o emissor, e o nome dele está nos detalhes de cada produto. Num CDB, o emissor é um banco. Num RDC, uma cooperativa de crédito. Numa debênture, uma empresa que pegou dinheiro emprestado. Em todos esses, quem compra é credor: tem um pagamento combinado, se o emissor conseguir pagar. Já quem compra uma ação vira sócio de um pedaço da empresa, sem pagamento combinado. Por isso vale medir a exposição a cada emissor: quanto da carteira depende de quem. Numa carteira de cinco mil reais com dois mil em debêntures da mesma empresa, quarenta por cento dependem dela, mesmo que tudo tenha sido comprado no mesmo aplicativo.

Agora uma carteira de mil reais: quinhentos num CDB, trezentos num RDC e duzentos em debêntures, todos distribuídos pela mesma plataforma. Antes de ligar cada título ao seu emissor, um palpite: o banco responde por metade da carteira?''',
    resolvedExample='Uma carteira de R$ 3.000 tem R$ 1.500 em CDB, R$ 600 em RDC e R$ 900 em debêntures de uma empresa. A exposição à empresa é de 30%; se R$ 300 do CDB forem para a debênture, sobe para 40%.',
    takeaway='Quem recebe o dinheiro é o emissor, e não a vitrine; quem compra dívida é credor, quem compra ação é sócio. Meça quanto da carteira depende de cada emissor.',
)

P['a11-p02'] = dict(
    objective='Reconhecer o que o FGC cobre e o que fica fora, aplicar o limite por titular e conglomerado somando os valores do mesmo grupo e reconhecer o teto total por pessoa.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora ouviu de uma colega que o dinheiro aplicado em banco tem seguro. Ela quer saber se isso vale para tudo o que aparece no aplicativo, e até quanto. O que você acha: tudo o que aparece no aplicativo do banco tem a mesma proteção?

Não tem. O FGC, Fundo Garantidor de Créditos, protege alguns produtos, como a poupança, o CDB e o RDB, se a instituição quebrar. Ações, debêntures, cotas de fundos e títulos do Tesouro ficam fora, mesmo quando aparecem no aplicativo do banco. E a proteção tem limite: duzentos e cinquenta mil reais por pessoa em cada instituição ou conglomerado, que é o grupo de instituições do mesmo controle, já contando os juros. Num exemplo com valores grandes, se alguém tem cento e noventa mil num CDB do banco Aurora e cento e quarenta mil num RDB da financeira Brisa, e as duas são do mesmo grupo, são trezentos e trinta mil num grupo só, e oitenta mil ficam fora. Há ainda um teto total por pessoa, de um milhão de reais a cada quatro anos, que pode reduzir o que sobra. As regras podem mudar: confira sempre no site do FGC.

Agora uma pessoa com valores já com juros, em milhares de reais: no grupo A, um CDB de cento e sessenta e um RDB de cento e trinta; no grupo B, um CDB de cento e oitenta. Todos são elegíveis, o limite é de duzentos e cinquenta por grupo, e o teto total está livre. Antes de somar por grupo, um palpite: o limite por grupo cobre os quatrocentos e setenta mil?''',
    resolvedExample='Em milhares: CDB de 120 e poupança de 150 no grupo C somam 270, e 20 ficam fora; um CDB de 90 no grupo D fica todo dentro. Dos 360, 340 estão cobertos se o teto total estiver livre.',
    takeaway='O FGC cobre alguns produtos até um limite por titular e conglomerado; some o grupo antes de comparar, e lembre do teto total por pessoa.',
)

P['a12-p01'] = dict(
    objective='Distinguir credor e sócio, reconstruir o caixa de uma ação só com o dinheiro que passou de mão, incluir dividendos e custos e calcular o retorno.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Comprar uma ação é virar sócio de um pedaço de uma empresa. O preço sobe e desce todo dia, e a empresa pode dividir parte do lucro com os sócios, os dividendos, mas nada disso é prometido. Já quem compra um título de dívida, como uma debênture, é credor: tem um pagamento combinado, se a empresa conseguir pagar. André comprou ações pela primeira vez. Pagou mil reais, viu a posição chegar a mil e trezentos e, depois de uma queda, vendeu por novecentos. Ele ganhou ou perdeu?

Depende só do dinheiro que passou de mão. Os mil e trezentos foram uma cotação, um preço que ninguém pagou a André: não entram na conta. O caixa tem o que saiu e o que voltou. Saíram mil na compra e cinco de custos. Voltaram novecentos na venda e setenta de dividendos recebidos enquanto ele era sócio. Novecentos mais setenta, menos mil e cinco: o resultado é de trinta e cinco reais negativos. Os dividendos diminuíram a perda, mas não a apagaram. E o retorno compara o resultado com o que foi aplicado: trinta e cinco sobre mil, uma perda de três vírgula cinco por cento. Nesse exemplo, sem impostos.

Agora outra posição: ações compradas por seiscentos e quarenta reais. A posição chegou a valer setecentos e vinte, foi vendida por seiscentos e dez e rendeu quarenta e oito de dividendos. Os custos somaram oito reais, sem impostos. Antes de reconstruir o caixa, um palpite: o resultado final foi positivo?''',
    resolvedExample='Ações compradas por R$ 1.200, com máxima de R$ 1.500, vendidas por R$ 1.260, com R$ 30 de dividendos e R$ 6 de custos: 1.260 + 30 − 1.200 − 6 = R$ 84 de ganho, ou 7%. A máxima não entra.',
    takeaway='Credor tem pagamento combinado; sócio divide o resultado. No caixa da ação, só conta o dinheiro que passou de mão, com dividendos e custos.',
)

P['a12-p02'] = dict(
    objective='Distinguir a bolsa, lugar de negociação, do índice, que resume uma carteira, calcular a variação de uma carteira pelos pesos e reconhecer ETF, FII, Fiagro e BDR pela sua função.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Onde as ações são compradas e vendidas? Na bolsa de valores, um mercado organizado em que quem quer vender encontra quem quer comprar. No Brasil, ela se chama B3. Já o Ibovespa não é lugar nenhum: é um índice, um número que resume o desempenho de uma carteira teórica de ações, com regras próprias, como o placar de um campeonato. Débora tem uma carteira pequena de duas ações, e a maior delas subiu no mês. A carteira inteira subiu?

Não dá para saber sem os pesos, porque cada ação pesa conforme quanto dinheiro está nela. Na carteira de Débora há dois mil reais: mil e quinhentos na ação X, que subiu quatro por cento, e quinhentos na ação Y, que caiu vinte. Em reais: X ganhou sessenta, Y perdeu cem, e a carteira terminou quarenta reais menor, uma queda de dois por cento, mesmo com a ação maior em alta. Com outros pesos, o mesmo par de variações daria outro resultado. Na bolsa também há fundos e certificados, cada um com uma função. O ETF de índice tenta acompanhar um índice. O FII junta imóveis, como galpões e salas comerciais, e o Fiagro, negócios das cadeias do agronegócio. O BDR é um certificado negociado aqui que representa ações de empresas de fora. Nenhum desses nomes é promessa de ganho: vale olhar a composição, os custos e os riscos.

Agora uma carteira de estudo com sessenta por cento na ação A e quarenta na ação B. No período, A sobe dez por cento e B cai quinze, sem custos e sem mudar os pesos durante o período. Antes de distinguir os instrumentos da bolsa, um palpite: a carteira sobe, cai ou fica estável?''',
    resolvedExample='Uma carteira com 25% em M, que sobe 12%, e 75% em N, que cai 2%: contribuições de mais 3 e menos 1,5 ponto percentual. A carteira sobe 1,5%.',
    takeaway='A bolsa é o lugar; o índice é o placar de uma carteira teórica. A variação de uma carteira depende dos pesos, e cada fundo ou certificado tem uma função.',
)

P['a13-p01'] = dict(
    objective='Distinguir saldo bruto, líquido e real, reconhecer o imposto de renda sobre o rendimento e calcular o ganho real dividindo os fatores, com a diferença de taxas como aproximação.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Há um ano, Débora aplicou cinco mil reais da reserva do trabalho, e hoje a tela mostra cinco mil trezentos e cinquenta. Esse é o saldo bruto, antes dos descontos. Sobre o rendimento incide imposto de renda, com uma alíquota que diminui quanto mais tempo o dinheiro fica aplicado, e podem incidir taxas. Aqui, os descontos somam cinquenta, e o saldo líquido, o que ela leva de fato, é de cinco mil e trezentos: seis por cento a mais. Seis por cento a mais de reais quer dizer seis por cento a mais de coisas?

Só se os preços não tivessem mudado. Débora almoça perto do trabalho, e o prato do dia passou de vinte e cinco para vinte e seis reais: quatro por cento mais caro. Conte o saldo em almoços. Antes, cinco mil pagavam duzentos pratos. Agora, cinco mil e trezentos pagam cerca de duzentos e quatro. O ganho real, em coisas, é de uns dois por cento, e não seis. A conta exata divide os fatores: um vírgula zero seis do saldo dividido por um vírgula zero quatro dos preços dá cerca de um vírgula zero dois. Subtrair as taxas, seis menos quatro, dá uma aproximação que serve para estimar, mas se afasta da conta exata quando as taxas crescem.

Agora setecentos e cinquenta reais que viram oitocentos e cinquenta e cinco em um ano, antes dos custos. Taxas e tributos somam quinze, e a cesta de referência fica oito por cento mais cara, sem aportes nem saques. Antes de calcular o ganho depois dos custos, um palpite: o retorno real líquido passa de quatro por cento?''',
    resolvedExample='R$ 2.000 viram R$ 2.300 brutos; com R$ 20 de descontos, R$ 2.280 líquidos, alta de 14%. Com preços 5% mais altos, 1,14 dividido por 1,05 dá cerca de 1,0857: ganho real perto de 8,6%, e não 9%.',
    takeaway='Bruto, líquido e real são três perguntas. O ganho real divide o fator do saldo líquido pelo fator dos preços; subtrair as taxas só aproxima.',
)

P['a13-p02'] = dict(
    objective='Levar valores de datas diferentes a uma data comum com uma taxa de comparação, multiplicando para avançar e dividindo para voltar, e comparar propostas pelo valor presente.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''André vai vender a moto antiga para um colega de trabalho, que fez duas propostas: dois mil e novecentos reais hoje, ou mil seiscentos e cinquenta daqui a um ano e mil oitocentos e quinze daqui a dois anos. Somando as parcelas dá mais, então fico com o parcelado. Dá para somar valores de datas diferentes e comparar?

Não dá, porque um real hoje vale mais que um real daqui a um ano: o de hoje pode ser aplicado e crescer, ou pagar uma dívida que cobraria juros. Para comparar, leve todos os valores para uma data comum, com uma taxa de comparação. Num modelo com dez por cento ao ano, avançar um ano multiplica por um vírgula um, e voltar um ano divide por um vírgula um. Mil seiscentos e cinquenta daqui a um ano equivalem a mil e quinhentos hoje. Mil oitocentos e quinze daqui a dois anos voltam duas vezes: viram mil seiscentos e cinquenta e depois mil e quinhentos. Juntas, as parcelas valem três mil hoje, mais que os dois mil e novecentos à vista, nesse modelo. Com outra taxa, ou com o risco de o colega não pagar, a resposta pode mudar. Esse valor trazido para hoje tem nome: valor presente.

Agora uma prestação de serviço que pode ser paga com setecentos e noventa reais hoje, ou com quatrocentos e vinte no fim do primeiro mês e quatrocentos e quarenta e um no fim do segundo. Use juros compostos de cinco por cento ao mês, sem custos nem risco. Antes de trazer as parcelas para hoje, um palpite: qual proposta vale mais hoje?''',
    resolvedExample='Com 20% por período, R$ 600 daqui a um período valem R$ 500 hoje, e R$ 720 daqui a dois períodos também valem R$ 500. Juntos, R$ 1.000 hoje, contra R$ 1.320 da soma simples.',
    takeaway='Valores de datas diferentes só se comparam numa data comum: avançar multiplica pelo fator da taxa, voltar divide.',
)

P['a14-p01'] = dict(
    objective='Calcular o custo mínimo de uma oferta com assinatura obrigatória, reconhecer o pedido de código como golpe e procurar a instituição pelo canal oficial, inclusive se o código já foi enviado.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora precisa de um fone com microfone para as reuniões com clientes. Na primeira loja, custa duzentos e cinquenta reais, mais vinte de frete. Na segunda, cento e noventa e nove, com entrega grátis e um asterisco: a compra exige assinar o clube da loja por pelo menos quatro meses, a vinte e cinco por mês. O preço da vitrine é o preço da compra?

Não é. O custo mínimo junta tudo o que é obrigatório para comprar. Na primeira loja, duzentos e setenta. Na segunda, cento e noventa e nove mais quatro mensalidades de vinte e cinco: duzentos e noventa e nove, e isso se ela lembrar de cancelar o clube a tempo. Antes de decidir, vale ler a duração, a renovação e o jeito de cancelar. Aí chega uma mensagem que promete cinquenta reais de desconto, se ela enviar o código que acabou de receber por SMS. Código de acesso não se manda para ninguém: quem pede é quem quer entrar na sua conta. Não clique no link nem responda; procure a loja ou o banco pelo aplicativo ou pelo site que você mesmo digita. E, se o código já foi enviado, avise na hora a instituição pelo canal oficial, troque a senha e acompanhe o extrato.

Agora duas ofertas. A cobra trezentos e vinte reais, com entrega. B cobra duzentos e setenta, mais doze de frete, e exige pelo menos três mensalidades de quinze. E chega uma mensagem que promete quarenta reais de desconto em troca de um código de acesso. Antes de somar o custo mínimo de B, um palpite: qual oferta confirmada custa menos?''',
    resolvedExample='Um curso custa R$ 480 de uma vez ou R$ 390 com matrícula de R$ 30 e três meses obrigatórios de plataforma a R$ 25: o mínimo da segunda é R$ 495. Um desconto que pede código não entra na conta: é golpe.',
    takeaway='Compare o custo mínimo com tudo o que é obrigatório; código de acesso não se manda, e a confirmação vem do canal oficial que você mesmo procura.',
)

P['a14-p02'] = dict(
    objective='Identificar a unidade da resposta, calcular a taxa composta por período pelo fator, evitar os enganos da taxa acumulada e da divisão simples e conferir reconstruindo o saldo.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Débora está num processo seletivo para uma vaga de atendimento numa empresa de crédito, e o teste é sem calculadora. Numa questão, mil reais viram mil seiscentos e noventa em dois anos, a uma taxa composta anual constante, e a questão pede a taxa anual. Antes de qualquer conta, ela sublinha a pergunta: o que se quer é a taxa de um ano, e não a do período inteiro. Qual é a unidade da resposta?

Uma taxa por ano. O saldo final dividido pelo inicial dá o fator do período inteiro: um vírgula sessenta e nove, sessenta e nove por cento em dois anos. Essa é a primeira armadilha: sessenta e nove é a alta acumulada, e não a anual. No regime composto, o fator de um ano aparece duas vezes, multiplicado por ele mesmo: um vírgula três vezes um vírgula três dá um vírgula sessenta e nove, então a taxa é de trinta por cento ao ano. A segunda armadilha é dividir sessenta e nove por dois, como se os juros fossem simples. E como você confere isso sem repetir a mesma conta? Boa pergunta, Zappy. Um caminho é reconstruir o saldo ano a ano: mil, depois mil e trezentos, depois mil seiscentos e noventa. Se o caminho chega ao número do enunciado, a resposta combina com a regra. Na revisão, marque a unidade, aponte a regra que usou e teste a resposta no enunciado.

Agora a questão da atividade: quatrocentos reais passam a quatrocentos e oitenta e quatro em dois períodos completos, em regime composto, com a mesma taxa por período e sem outros fluxos. A pergunta pede a taxa por período. Antes de testar fatores, um palpite: qual taxa reproduz esse saldo?''',
    resolvedExample='R$ 200 viram R$ 288 em dois períodos compostos: o fator é 1,44, e 1,2 vezes 1,2 dá 1,44, taxa de 20% por período. Confere: 200, 240, 288. No regime simples, a mesma alta daria 22% por período.',
    takeaway='Antes da conta, a unidade; no regime composto, procure o fator que se repete, e confira reconstruindo o saldo por outro caminho.',
)

# Textos do Faça você que davam a resposta antes da hora (cena: [(antes, depois)]). A troca vale para a dica e
# para as frases que a repetem (ajuste, variacao, tente), porque a troca é feita no texto inteiro do caso.
FV_TROCAS = {
    2: [('O limite é crédito e o vencimento ainda não chegou.',
         'De cada linha, pergunte: isso já aconteceu hoje? O dinheiro é do titular?'),
        ('Desconte a fatura uma vez. A comparação inicial era hipotética.',
         'Parta do saldo próprio de hoje. O que sai na sexta?'),
        ('Identifique quem fornece os recursos se o saldo próprio acabar.',
         'Releia o que acontece quando o limite é usado.')],
    3: [('Divida o passe pelo preço unitário para descobrir quando os custos se igualam.',
         'Compare as duas opções para o mesmo número de viagens. Com quantas viagens elas custam igual?'),
        ('As 16 viagens ficam dentro da franquia de 20.',
         'Confira se as viagens novas ainda cabem no que o passe inclui.'),
        ('Verifique até onde vale o preço fixo anunciado.',
         'Releia o que o passe inclui e o que ele não diz.')],
    4: [('O dinheiro do dia 8 não está disponível no dia 6.',
         'Com a entrada atrasada, o que já entrou até o dia 6?'),
        ('Reorganize o pagamento para depois da entrada.',
         'Qual opção resolve sem pegar dinheiro emprestado?')],
    5: [('Em A, a entrega já está incluída nos R$ 78.',
         'Refaça B com o transporte e compare com o total de A, entrega incluída.'),
        ('Isole o custo que apareceu na segunda situação.',
         'O que mudou entre a primeira e a segunda comparação?')],
    6: [('Divida o que falta pelos seis depósitos e some dois deles ao saldo inicial.',
         'Quanto falta para a meta? Em quantos depósitos?'),
        ('O mês sem depósito não apaga os dois anteriores.',
         'Quanto já há depois de dois depósitos? Quantos depósitos ainda restam?'),
        ('Conte quantas vezes R$ 120 cabem no valor que ainda falta.',
         'O novo plano depende de quê para dar certo?')],
    7: [('Um quarto é 25%. Retire essa parte antes de aplicar os 40%.',
         'Os 40% valem sobre qual valor?'),
        ('Com 20% separados, ficam 80% para a segunda operação.',
         'Com a manutenção nova, que fração do total fica para a segunda divisão?')],
    8: [('O desconto é uma parte do preço reajustado.',
         'Cada mudança usa qual preço como base?'),
        ('Compare o aumento em reais com o preço já reajustado.',
         'Quanto o preço subiu em reais? Que parte do preço novo isso representa?')],
    9: [('No regime simples, divida a taxa anual por doze. Use o capital original em todos os meses.',
         'A taxa e o prazo estão na mesma unidade? Sobre qual valor os juros de cada mês são calculados?'),
        ('Calcule sete acréscimos iguais. Acrescente o capital uma vez.',
         'Cada mês acrescenta o mesmo valor. Quantos meses são agora?')],
    10: [('No segundo mês, compare 2% do capital inicial com 2% do saldo do mês anterior.',
          'Em cada coluna, sobre qual valor os 2% são calculados?'),
         ('Procure uma regra que inclua os juros incorporados.',
          'Teste cada fórmula numa linha de B. Qual reproduz o valor da planilha?')],
    11: [('Calcule 2% de R$ 720. A tarifa já foi paga na entrada.',
          'Primeiro, os juros do mês sobre o valor financiado. O que sobra da parcela?'),
         ('Diferencie a soma das saídas da taxa por período.',
          'Uma diferença em reais diz quando cada valor foi pago?')],
    12: [('Com pesos iguais, cada categoria começa com R$ 300.',
          'Com pesos iguais, quanto cada grupo vale na cesta? Refaça a conta.'),
         ('Compare os itens e a população de referência.',
          'Que cesta e que pessoas o índice oficial acompanha?')],
    13: [('A taxa inicial deste segundo movimento é 10%, e a diferença é de 1,5 ponto percentual.',
          'Na queda, a variação é comparada com qual taxa?'),
         ('Distinga uma referência econômica da regra contratual.',
          'O que decide a taxa de um contrato já assinado?')],
    14: [('Divida 462 por 400 e depois pelo fator de preços. Compare o volume com o crescimento da população.',
          'Quanto do crescimento veio só dos preços? E quanto sobra para cada habitante?'),
         ('População constante significa fator 1.',
          'Com a população parada, por qual fator você divide?'),
         ('Distinga média de produção de renda individual.',
          'O que uma média diz e o que ela não diz?')],
    15: [('A previsão futura fica de fora. Separe o resultado da aplicação dos depósitos e saques.',
          'Confira de cada linha: o dinheiro já entrou ou saiu? Quem o movimentou, a aplicação ou a pessoa?'),
         ('O aporte e o saque aconteceram depois do rendimento. Use a base de R$ 640.',
          'Só o custo mudou. Quanto a aplicação ganhou agora, e sobre qual saldo?')],
    16: [('O preço bruto precisa cobrir a tarifa e os R$ 760.',
          'Quanto o valor de C pode cair e ainda pagar a tarifa e a conta? Compare com o preço de hoje.'),
         ('Verifique a data de liquidação do negócio.',
          'Releia as hipóteses do cálculo: o que ele supôs sobre a data?')],
    17: [('A paga 10% fixos', 'A paga 10% combinados na contratação'),
         ('Calcule o produto dos dois fatores de C antes de comparar com A.',
          'Os dois pedaços de C se somam ou se multiplicam?'),
         ('Multiplique 1,07 por 1,04 antes de retirar a unidade.',
          'Com a inflação nova, refaça o fator de C.')],
    18: [('Em X, multiplique a referência por 1,10. A cobrança de R$ 4 ocorre uma vez.',
          'O percentual de X vale sobre qual taxa? Os custos saem em reais, quantas vezes?'),
         ('Use 0,08 como referência e mantenha a cobrança de R$ 4.',
          'Só o CDI mudou. Refaça X com a referência nova.')],
    19: [('Em 12 de maio, apenas um dos depósitos completou o ciclo.',
          'Cada depósito tem o seu aniversário. Qual é a data de cada um?'),
         ('Some os dois capitais e os juros. A pergunta pede o saldo.',
          'Quanto cada depósito rende no seu ciclo? A pergunta pede o saldo.'),
         ('A data de início determina o fechamento de cada ciclo.',
          'O que cada depósito tem de próprio?')],
    20: [('Distribua a soma em 240 meses.',
          'Qual soma o RendA+ precisa igualar? Em quantas parcelas?')],
    21: [('R$ 300 em RDC de cooperativa e R$ 200 em debêntures de uma empresa',
          'R$ 300 em RDC e R$ 200 em debêntures'),
         ('Some R$ 120 à posição de R$ 300 sem alterar o total.',
          'Depois da troca, quanto fica no RDC? E o total da carteira, mudou?')],
    22: [('No grupo A, o CDB e o RDB compartilham o limite.',
          'Em cada grupo, some os valores antes de comparar com o limite.'),
         ('Compare o máximo de 430 mil nos dois grupos com o teto restante. Subtraia do total de 470 mil.',
          'Quanto os limites dos grupos cobririam? E quanto o teto restante permite?')],
    23: [('O preço de venda continua em R$ 610. Só o dividendo mudou.',
          'Só o dividendo mudou. Refaça o caixa e compare com o que foi aplicado.')],
    24: [('Some as contribuições com os sinais corretos.',
          'Com os pesos novos, quanto cada ação contribui? Some com os sinais.')],
    25: [('Calcule o ganho após custos e depois desconte a inflação pela razão dos fatores.',
          'Ligue cada número ao que ele mede.'),
         ('Divida o saldo líquido pelo inicial e depois pelo fator 1,08. Retire 1 e converta em percentual.',
          'Primeiro, quanto sobrou depois dos custos? Depois compare esse crescimento com a alta dos preços.'),
         ('Use 1,12 no numerador e 1,10 no denominador.',
          'Só a alta de preços mudou. Refaça a comparação com o fator novo.')],
    26: [('Divida a primeira parcela por 1,05 e a segunda por 1,05 duas vezes.',
          'Leve cada pagamento para hoje. Quantos meses cada um precisa voltar?')],
    27: [('Use seis cobranças de R$ 15, sem incluir o suposto desconto.',
          'Só a duração da assinatura mudou. Refaça B e compare com A.')],
    28: [('Divida o saldo final pelo inicial. Procure um fator que multiplicado por si mesmo dê essa razão.',
          'Compare o saldo final com o inicial. Que fator por período, usado duas vezes, chega lá?'),
         ('No regime simples, os R$ 84 de ganho se dividem em duas partes iguais.',
          'No regime simples, sobre qual valor os juros de cada período são calculados?')],
}

NUMEROS = {3: 'três', 4: 'quatro', 5: 'cinco'}


def na_tela(linhas):
    """Monta o Na tela a partir das linhas de cena do storyboard."""
    frases = []
    for linha in linhas:
        imagem = re.sub(r'\*\*Pausa de (\d+) s\.\*\*', lambda m: f'Pausa de {NUMEROS[int(m[1])]} segundos.', linha['imagem']).strip()
        frases.append(f'No "{linha["ancora"]}", {imagem[0].lower() + imagem[1:]}')
    return ' '.join(frases)


if __name__ == '__main__':
    cenas = {chave.split('fundamentos-')[1]: clipe for aula in CENAS.values() for chave, clipe in aula['clipes'].items()}
    curso_path = PASTA / 'curso.json'
    curso = json.loads(curso_path.read_text(encoding='utf-8'))
    curso['presenterAvatar'] = 'Helena'
    for n, aula in enumerate(curso['lessons'], 1):
        if n in AULAS:
            aula['title'] = AULAS[n]
        for parte in aula['parts']:
            chave = parte['key'].split('fundamentos-')[1]
            novo = dict(P[chave])
            novo['screenDirection'] = na_tela(cenas[chave]['linhas'])
            paragrafos = novo['script'].split('\n\n')
            assert len(paragrafos) == len(novo['voiceTags']), chave
            for citacao in re.findall(r'No "([^"]+)"', novo['screenDirection']):
                assert citacao in novo['script'], (chave, citacao)
            for campo in ('title', 'objective', 'script', 'screenDirection', 'takeaway', 'resolvedExample'):
                if campo in novo:
                    parte[campo] = novo[campo]
            itens = [(k, v) for k, v in parte.items() if k != 'voiceTags']
            parte.clear()
            for k, v in itens:
                parte[k] = v
                if k == 'macro':
                    parte['voiceTags'] = novo['voiceTags']
    curso_path.write_bytes(json.dumps(curso, ensure_ascii=False, indent=2).encode('utf-8'))

    fv_path = PASTA / 'faca-voce.json'
    fv = json.loads(fv_path.read_text(encoding='utf-8'))
    cena = 0
    for aula in fv:
        for i, caso in enumerate(aula['casos']):
            cena += 1
            assert caso['cena'] == cena
            texto = json.dumps(caso, ensure_ascii=False)
            for de, para in FV_TROCAS.get(cena, []):
                assert de in texto or para in texto, (cena, de)
                texto = texto.replace(de, para)
            aula['casos'][i] = json.loads(texto)
    fv_path.write_bytes(json.dumps(fv, ensure_ascii=False, indent=2).encode('utf-8'))

    for chave, novo in P.items():
        tudo = json.dumps(novo, ensure_ascii=False)
        assert chr(0x2014) not in tudo and chr(0x2013) not in tudo, chave
    print(f'{len(P)} partes aplicadas em curso.json; faca-voce.json alinhado.')
