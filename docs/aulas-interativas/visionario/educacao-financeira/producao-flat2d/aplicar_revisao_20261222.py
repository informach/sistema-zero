"""Registro da revisão de 22/12/2026 da Educação financeira do Visionário (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o exemplo resolvido e a ideia para
guardar da apostila (resolvedExample e takeaway) de cada parte, os títulos das aulas que mudaram e a apresentadora
Helena. O Na tela (screenDirection) é montado a partir das linhas de cena de cenas_dados.py, as mesmas dos
storyboards, para que os dois nunca se contradigam. Em roteiros/faca-voce.json, troca só os textos que davam a
resposta antes da hora (dicas do Zappy e as frases que as repetem, um enunciado e dois dados da consulta que já
classificavam a resposta), sem mudar cenas, números, opções nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa visionario, faisca_pratica.py --visionario, gerar_storyboards.py e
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
    voiceTags=['[warmly]', '[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Oi, eu sou a Helena. Neste curso, a gente vai decidir com números coisas que já estão chegando para você: o primeiro salário, a faculdade, o cartão e o primeiro investimento. Comigo está o Zappy. Eu testo as ideias, e você me ajuda a conferir. Combinado, Zappy! Você vai comparar propostas pelo custo total, testar o que muda quando uma condição muda e conferir cada resposta por outro caminho. Primeiro você assiste, e depois é você quem testa no Faça você. Vamos começar?

O coletivo de música de Dedé vai fazer um festival independente na praça, e a locadora de som quer o pagamento adiantado. O baterista teve uma ideia: pagar o aluguel com ingressos do próprio festival. Será que a locadora aceita?

Só aceitaria se quisesse exatamente ingressos, e na data em que o coletivo pode entregar. O dinheiro resolve as duas coisas, e por isso ele tem três funções. É meio de troca: a locadora recebe reais e paga com eles a conta de luz. É unidade de conta: som, lona e cartaz ganham preço na mesma medida, e dá para somar e comparar. E é reserva de valor: o que sobra hoje pode ser usado depois, mesmo que os preços mudem até lá. Num orçamento, a reserva sai primeiro, porque é um dinheiro que já tem destino. Se uma banda da escola tem seiscentos reais e protege cem, as escolhas cabem nos quinhentos que sobram, e cada proposta é testada contra esses quinhentos, nunca contra os seiscentos.

Agora o caixa do festival: novecentos reais, com cento e cinquenta guardados de reserva. O som custa quatrocentos e sessenta, e o coletivo precisa de uma cobertura para o palco: uma tenda por duzentos e oitenta ou uma lona por duzentos e quinze. O letreiro fica de fora. Antes de fazer a conta, um palpite: testando uma de cada vez, quais coberturas cabem sem mexer na reserva?''',
    resolvedExample='O grêmio tem R$ 1.200 e protege R$ 200 de reserva: as escolhas cabem em R$ 1.000. Um palco de R$ 640 deixa R$ 360. Uma cobertura de R$ 330 cabe; uma de R$ 390 só caberia mexendo na reserva.',
    takeaway='O dinheiro é meio de troca, unidade de conta e reserva de valor; num orçamento, a reserva sai antes da escolha.',
)

P['a01-p02'] = dict(
    title='O que já está na conta hoje?',
    objective='Calcular o saldo do dia só com o que já aconteceu, separar dele o limite, que é crédito, e o que está agendado, e reconhecer o Pix como meio que move o dinheiro e a compra no crédito como obrigação futura.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé começou como jovem aprendiz numa loja de material de construção, com carteira assinada, e o primeiro salário acabou de cair na conta digital. O aplicativo mostra dois números: saldo, trezentos reais, e limite, mil. Então dá mil e trezentos para gastar, que primeiro salário! Calma, Zappy. De qual desses números dá para gastar sem pegar dinheiro emprestado?

Só do saldo, que é o dinheiro que já é de Dedé. O limite é crédito: um valor que o banco aceita emprestar, e o que for usado vira dívida, muitas vezes com juros. O cartão separa as duas coisas do mesmo jeito. No débito, a compra sai do saldo na hora. No crédito, o saldo de hoje não muda, mas a compra entra na fatura e vira uma conta para pagar no mês seguinte. E o Pix não cria dinheiro: ele só leva o dinheiro de uma conta para outra, por um sistema que o Banco Central opera. Quando um amigo manda quarenta reais por Pix para dividir a pizza e Dedé paga vinte e cinco no débito, o saldo vai de trezentos para trezentos e quinze. Já a conta de luz agendada para sexta ainda não saiu: enquanto sexta não chega, ela é um plano, e não um movimento.

Agora uma conta que começou o dia com trezentos e sessenta reais. Hoje entrou um Pix de duzentos e setenta e cinco e saiu um débito de cento e quarenta e oito. A tela mostra trezentos de limite, e há um Pix de oitenta agendado para amanhã. Antes de calcular, um palpite: o saldo de hoje passa de quinhentos reais?''',
    resolvedExample='Uma conta tinha R$ 150, recebeu R$ 90 por Pix e pagou R$ 35 no débito: o saldo de hoje é R$ 205. Uma compra de R$ 60 no crédito não muda esse saldo, mas entra na fatura; o limite de R$ 500 fica fora, porque é crédito.',
    takeaway='Saldo é o que já está na conta hoje. O Pix só move o dinheiro, o limite é crédito, a compra no crédito vira fatura e o agendado ainda não saiu.',
)

P['a02-p01'] = dict(
    objective='Separar a necessidade de uso da pressão do anúncio, comparar comprar e alugar pelo mesmo número de usos e reconhecer o custo de oportunidade de uma escolha.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha precisa gravar um vídeo de apresentação para uma vaga de estágio, e a câmera do celular não dá conta. No mesmo dia aparece um anúncio: câmera profissional por quatrocentos e noventa reais, com um relógio dizendo que a oferta acaba em duas horas. O relógio prova que ela precisa comprar a câmera?

Não prova. Ele fala do prazo da oferta, e não da necessidade dela. O que Debinha precisa é usar uma câmera por três dias de gravação, e comprar é só um jeito de conseguir esse uso. Uma locadora aluga a mesma câmera por setenta reais a diária. Para comparar com justiça, as duas opções precisam atender ao mesmo número de usos: três diárias custam duzentos e dez, contra os quatrocentos e noventa da compra, e a compra só empataria com sete diárias. Tem mais uma conta, que não aparece no anúncio. Os duzentos e oitenta que ela deixaria de gastar pagam a inscrição do vestibular. O que você deixa de fazer quando escolhe uma coisa tem nome: custo de oportunidade.

Agora o podcast do grêmio. Um microfone custa trezentos e sessenta reais ou pode ser alugado por quarenta e cinco por sessão, e seis sessões de gravação estão confirmadas. A oferta da compra termina hoje. Sem outros custos, um palpite: qual opção custa menos para seis sessões?''',
    resolvedExample='Uma mesa de som custa R$ 600 ou R$ 80 por evento alugada, e há quatro eventos certos. Alugar custa R$ 320, e a compra só empata com sete eventos e meio. Os R$ 280 da diferença podem pagar outra coisa: esse é o custo de oportunidade.',
    takeaway='Compare comprar e alugar pelo mesmo número de usos confirmados; o prazo do anúncio não prova necessidade, e o que você deixa de fazer também é custo.',
)

P['a02-p02'] = dict(
    objective='Distinguir orçamento de fluxo de caixa, acompanhar o saldo data a data e localizar o menor saldo do mês, que o fechamento esconde.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé montou o orçamento do mês e ficou orgulhoso: fecha no azul. Ele começa com cinquenta reais, o salário de setecentos cai no dia vinte, a mensalidade do curso de inglês, de cento e vinte, vence no dia dez, e as outras despesas, quatrocentos reais, ficam todas para depois do salário. No fim do mês, sobram duzentos e trinta. Sobrou no fim, então o mês inteiro está garantido. Fechar no azul garante dinheiro no dia de cada pagamento?

Não garante. O orçamento olha o mês inteiro de uma vez: tudo o que deve entrar e tudo o que deve sair. O fluxo de caixa olha as datas, uma linha depois da outra, e cada saldo abre a linha seguinte. No dia dez, Dedé tem só os cinquenta do começo, porque o salário ainda não chegou, e a mensalidade é de cento e vinte. Faltam setenta naquele dia, mesmo com o mês terminando com sobra. O fechamento esconde o pior momento do caminho. Para enxergar esse momento, vale procurar o menor saldo do mês, e não só o último. E dá para agir antes: pedir para mudar o vencimento para depois do dia vinte, por exemplo.

Agora o caixa do projeto, que começa com cento e vinte reais. No dia cinco entram cento e oitenta, no dia dez saem duzentos e setenta, no dia vinte entram duzentos e sessenta e no dia vinte e cinco saem cento e sessenta. Antes de montar o caixa na ordem das datas, um palpite: o menor saldo do mês fica abaixo de cinquenta reais?''',
    resolvedExample='Um caixa começa com R$ 40. No dia 3 sai uma conta de R$ 90, e no dia 15 entram R$ 300. O mês fecha com R$ 250, mas no dia 3 faltam R$ 50: o menor saldo vem antes da entrada.',
    takeaway='O orçamento olha o mês inteiro; o fluxo de caixa olha as datas. Procure o menor saldo, e não só o último.',
)

P['a03-p01'] = dict(
    objective='Calcular o custo de uma tarifa por faixas, em que cada faixa tem o seu preço, somar uma taxa fixa uma vez por pedido e comparar propostas pelo mesmo serviço.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A banda de Dedé precisa ensaiar cinco horas antes do festival, e dois estúdios responderam. O Estúdio Norte cobra trinta e cinco reais por hora nas duas primeiras horas e vinte por hora depois disso. O Estúdio Sul cobra trinta por hora, mais uma taxa de limpeza de vinte por ensaio. Cinco horas a vinte dá cem reais, fechado! Calma, Zappy. Será que é isso?

Não é, porque o preço do Norte muda de regra no meio do caminho. As duas primeiras horas custam trinta e cinco cada, setenta reais, e só as três horas seguintes custam vinte, mais sessenta: o ensaio sai por cento e trinta. No Sul, cinco horas a trinta dão cento e cinquenta, e a taxa entra uma vez só: cento e setenta. Uma regra por faixas, como a do Norte, é uma função definida por partes: cada faixa tem a sua conta, e o total soma as faixas. Já a taxa por ensaio pesa mais quando o ensaio é curto, porque se divide por menos horas. E antes de comparar preço, vale conferir se o serviço é o mesmo: a mesma sala, o mesmo equipamento e o mesmo horário.

Agora as impressões do cartaz do festival, cento e cinquenta folhas, com o mesmo papel e o mesmo prazo. A gráfica A cobra oitenta centavos por folha até cem folhas e cinquenta centavos só nas folhas que passarem disso. A gráfica B cobra sessenta e cinco centavos por folha, mais dez reais por pedido. Antes de separar as faixas, um palpite: qual gráfica tem o menor total?''',
    resolvedExample='Um plano de dados cobra R$ 2 por gigabyte até 10 GB e R$ 1 por gigabyte acima disso. Para 14 GB: R$ 20 da primeira faixa e R$ 4 da segunda, R$ 24. Um plano de R$ 1,50 por gigabyte com taxa de R$ 5 sai por R$ 26.',
    takeaway='Numa tarifa por faixas, cada faixa tem a sua conta, e o total soma as faixas; a taxa por pedido entra uma vez.',
)

P['a03-p02'] = dict(
    objective='Calcular o aporte que leva a uma meta pelo que falta e pelo número de depósitos, conferir somando e refazer o plano quando um depósito falha, contando só os depósitos que restam.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha conseguiu um estágio de meio período e decidiu juntar para a matrícula do cursinho: mil e duzentos reais, daqui a cinco meses. Ela já tem trezentos e vai depositar o mesmo valor no fim de cada mês, numa conta sem rendimento. Cinco meses de estágio e a matrícula está paga. Quanto precisa guardar por mês?

Primeiro, o que falta: de trezentos até mil e duzentos, novecentos. Depois, em quantos depósitos: cinco, um no fim de cada mês até a matrícula. Novecentos divididos por cinco dão cento e oitenta por mês, e dá para conferir somando: trezentos, mais cinco depósitos de cento e oitenta, chegam a mil e duzentos certinho. Só que, no quarto mês, os óculos quebraram e o depósito foi para a ótica. O que já foi guardado continua lá: depois de três depósitos, ela tem oitocentos e quarenta. Faltam trezentos e sessenta, e agora resta um único depósito. Se esse valor não cabe no que ela recebe, a conta não decide sozinha: Debinha pode adiar a matrícula, procurar um cursinho mais barato ou cortar outra despesa. A matemática mostra o tamanho do problema, e a decisão leva em conta a vida real.

Agora a meta do grupo: novecentos e cinquenta reais em seis meses. O grupo já tem duzentos e trinta, e os depósitos iguais entram no fim de cada mês, sem juros nem retiradas. Antes de calcular, um palpite: cento e quinze reais por mês bastam?''',
    resolvedExample='Meta de R$ 800 em quatro meses, com R$ 200 guardados: faltam R$ 600, ou R$ 150 por mês. Se o segundo depósito falhar, depois do primeiro há R$ 350; faltam R$ 450 em dois depósitos, R$ 225 cada.',
    takeaway='Aporte é o que falta dividido pelos depósitos que restam; confira somando e, se o plano mudar, refaça só com os depósitos que ainda vêm.',
)

P['a04-p01'] = dict(
    objective='Identificar a base de cada porcentagem numa regra em etapas e calcular a participação no total multiplicando as frações de cada etapa.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé recebeu o primeiro salário completo de jovem aprendiz: mil e duzentos reais. Ele combinou com a mãe que um terço vai para as contas da casa e que quinze por cento do que sobrar vão para a poupança da faculdade. Na pressa, ele pensou em calcular os quinze por cento sobre o salário inteiro, de uma vez. Dá no mesmo?

Não dá, porque a porcentagem vale sobre a base que a regra diz. Primeiro sai um terço para a casa, quatrocentos reais, e sobram oitocentos. Os quinze por cento valem sobre esses oitocentos: cento e vinte reais para a faculdade. Calcular sobre o salário inteiro daria mais do que o combinado. E, se Dedé quiser saber quanto do salário inteiro foi para a faculdade, ele compara os cento e vinte com os mil e duzentos: um décimo, dez por cento. Há um atalho para isso. Dois terços do salário ficam disponíveis, e quinze por cento de dois terços dão o mesmo um décimo. É uma parte de uma parte, e as frações se multiplicam. Por isso, antes de toda conta, vem a pergunta: por cento de quê?

Agora o orçamento de um evento: oitocentos reais. Um quarto vai para a reserva, e a equipe de criação recebe trinta por cento do que resta depois dessa reserva. Antes de identificar a base de cada parte, um palpite: a criação fica com trinta por cento do orçamento inteiro?''',
    resolvedExample='De R$ 2.000, um quinto vai para a reserva e sobram R$ 1.600. Se 25% do resto vão para a divulgação, são R$ 400, que valem 20% do total: quatro quintos vezes um quarto dá um quinto.',
    takeaway='Toda porcentagem tem uma base. Numa parte de uma parte, as frações se multiplicam.',
)

P['a04-p02'] = dict(
    objective='Aplicar descontos percentuais seguidos, cada um sobre o preço que está valendo, e explicar por que as porcentagens não se somam e os fatores do que fica se multiplicam.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha achou o notebook para a faculdade numa promoção dupla: vinte e cinco por cento de desconto e, no caixa, mais vinte por cento sobre o preço já reduzido. A etiqueta original é de dois mil reais. Vinte e cinco mais vinte, quarenta e cinco por cento de desconto! Espera aí, Zappy. Vale somar as porcentagens?

Não vale, porque o segundo desconto não usa a mesma base. Vinte e cinco por cento de dois mil são quinhentos, e o notebook vai a mil e quinhentos. O desconto do caixa é calculado sobre esses mil e quinhentos: vinte por cento são trezentos, e o preço final fica em mil e duzentos. Ela economizou oitocentos de dois mil, quarenta por cento, e não quarenta e cinco. Outro jeito de ver é olhar o que fica, e não o que sai. Um desconto de vinte e cinco por cento deixa setenta e cinco por cento do preço, e um de vinte deixa oitenta. Setenta e cinco por cento de oitenta por cento dão sessenta por cento: ela paga sessenta e economiza quarenta. Os fatores do que fica se multiplicam; as porcentagens do que sai não se somam.

Agora um equipamento de setecentos e cinquenta reais com dois descontos seguidos: vinte por cento e, depois, dez por cento sobre a etiqueta já reduzida, sem outros custos. Antes de aplicar as reduções em sequência, um palpite: o desconto total chega a trinta por cento?''',
    resolvedExample='Um fone de R$ 400 tem 50% de desconto e depois mais 10% sobre o preço reduzido: R$ 200 e depois R$ 180. A economia é de R$ 220, ou 55%, e não 60%. Os fatores: 0,5 vezes 0,9 dá 0,45.',
    takeaway='Cada desconto usa o preço que está valendo; os fatores do que fica se multiplicam, e as porcentagens não se somam.',
)

P['a05-p01'] = dict(
    objective='Distinguir capital, juros e montante, converter a taxa para a unidade do prazo e calcular juros simples sobre a base fixa, reconhecendo o crescimento linear.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé quer uma guitarra usada de mil reais, e o vendedor topou receber em três meses, com juros simples de vinte e quatro por cento ao ano. Dedé fez a conta rápida e se assustou. Vinte e quatro por cento de mil, duzentos e quarenta de juros! Será que é isso?

Não é, porque a taxa é ao ano e o prazo é de três meses: as duas precisam falar a mesma língua antes da conta. Juros são o aluguel do dinheiro. O valor emprestado é o capital, o aluguel são os juros, e capital mais juros é o montante. Nos juros simples, a base fica fixa: todo mês a conta volta ao capital do começo. Então vinte e quatro por cento ao ano viram dois por cento ao mês, a décima segunda parte. Dois por cento de mil são vinte reais por mês, e em três meses, sessenta. O montante é de mil e sessenta. Num gráfico, os saldos de cada mês ficam numa reta, porque todo mês soma o mesmo valor, como numa progressão aritmética.

Agora um contrato de exemplo cobra juros simples de dezoito por cento ao ano sobre oitocentos reais, por oito meses, sem outros custos e com o ano de doze meses. Antes de converter a taxa, um palpite: os juros passam de cem reais?''',
    resolvedExample='R$ 2.000 a juros simples de 30% ao ano por quatro meses: 30% ao ano são 2,5% ao mês, ou R$ 50 por mês. Em quatro meses, R$ 200 de juros, e o montante é R$ 2.200.',
    takeaway='Nos juros simples, a base fica fixa; taxa e prazo precisam estar na mesma unidade antes da conta.',
)

P['a05-p02'] = dict(
    objective='Comparar numa planilha juros simples e compostos pela fórmula de cada coluna e explicar a diferença entre crescer por acréscimos iguais e crescer por fatores iguais.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha abriu uma planilha no estágio para simular uma aplicação de mil reais a dez por cento por período, em duas colunas: uma com juros simples e outra com juros compostos. Na primeira linha, as duas mostram mil e cem. Se as duas colunas começam iguais, como saber qual é a composta?

A diferença está no que cada fórmula usa como base. Na coluna simples, a fórmula soma sempre cem, os juros sobre o capital do começo: mil e cem, mil e duzentos, mil e trezentos. É crescimento linear, por acréscimos iguais. Na coluna composta, a fórmula multiplica o saldo da linha anterior por um vírgula um: mil e cem, depois mil duzentos e dez, depois mil trezentos e trinta e um. Os dez reais a mais da segunda linha são juros sobre os primeiros cem de juros. É crescimento exponencial, por fatores iguais, como numa progressão geométrica. E um cuidado de planilha: o valor guardado na célula pode ter mais casas do que o valor que aparece, então arredonde para centavos só no final.

Agora duas simulações começam com seiscentos reais a cinco por cento por período: A com juros simples e B com juros compostos, sem aportes nem custos. Antes de preencher a planilha, um palpite: em qual período B começa a passar A?''',
    resolvedExample='R$ 2.000 a 20% por período: no simples, R$ 2.400, R$ 2.800 e R$ 3.200; no composto, R$ 2.400, R$ 2.880 e R$ 3.456. A fórmula composta multiplica o saldo anterior por 1,2.',
    takeaway='Juros simples crescem por acréscimos iguais; compostos, por fatores iguais, porque os juros entram na base.',
)

P['a06-p01'] = dict(
    objective='Somar todas as saídas de uma compra parcelada, reconhecer que a diferença para o preço à vista não é a taxa de juros e separar a parcela em juros e amortização.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''O celular de Dedé morreu, e a loja ofereceu duas formas de pagar um aparelho de mil e duzentos reais: à vista, ou trezentos de entrada, mais cinco parcelas de duzentos e uma tarifa de cadastro de trinta. Duzentos por mês cabe no meu salário, então está ótimo. Isso basta para saber quanto custa a compra parcelada?

Não basta. Primeiro, todas as saídas de dinheiro, cada uma uma vez: trezentos de entrada, mil das cinco parcelas e trinta de tarifa, mil trezentos e trinta. São cento e trinta a mais que à vista. Só que essa diferença não é a taxa de juros. O dinheiro emprestado de verdade é o que ficou para pagar depois da entrada, novecentos, e ele vai sendo devolvido aos poucos, em datas diferentes. Por isso existe o custo efetivo total, o CET, que junta juros, tarifas e as datas de cada pagamento numa taxa só. E cada parcela tem duas partes. Com juros de três por cento ao mês sobre os novecentos, a primeira parcela paga vinte e sete de juros, e só os cento e setenta e três que sobram diminuem a dívida. Essa parte se chama amortização.

Agora uma compra de oitocentos reais à vista. A outra opção pede cento e sessenta de entrada, quatro parcelas de cento e setenta, a primeira daqui a um mês, e uma tarifa inicial de vinte. Antes de listar as saídas, um palpite: a diferença para o preço à vista passa de cinquenta reais?''',
    resolvedExample='Um curso de R$ 1.000 sai por R$ 200 de entrada e quatro parcelas de R$ 220: R$ 1.080, ou R$ 80 a mais. Com juros de 1% ao mês sobre os R$ 800 financiados, a primeira parcela paga R$ 8 de juros e amortiza R$ 212.',
    takeaway='Some todas as saídas, cada uma uma vez; a diferença para o preço à vista não é a taxa, e só a amortização diminui a dívida.',
)

P['a06-p02'] = dict(
    objective='Calcular a variação de uma cesta como média ponderada das variações dos seus grupos, relacionar inflação e poder de compra e reconhecer o IPCA como um índice com cesta e pesos próprios.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha divide com a mãe as contas da casa e acompanha uma cesta de oitocentos reais por mês: duzentos de transporte e seiscentos de alimentação. Neste ano, o transporte subiu vinte por cento, e a alimentação ficou cinco por cento mais barata. Uma colega fez a média na hora: subiu vinte, caiu cinco, sete e meio por cento mais caro. A cesta subiu sete e meio por cento?

Não subiu, porque os dois grupos não pesam igual. Passe cada mudança para reais: vinte por cento de duzentos são quarenta a mais no transporte, e cinco por cento de seiscentos são trinta a menos na alimentação. A cesta sobe dez reais sobre oitocentos, um vírgula vinte e cinco por cento. O transporte mudou muito, mas pesa só um quarto; a alimentação mudou pouco e pesa três quartos. Isso é uma média ponderada: cada variação conta conforme o seu peso. É assim que funciona um índice de preços como o IPCA, que o IBGE calcula com as compras das famílias de várias cidades, cada item com o seu peso. Por isso, a inflação de uma família pode ser maior ou menor que o índice: a cesta dela é outra. E, quando os preços sobem mais que o dinheiro, o mesmo dinheiro compra menos: é a perda de poder de compra.

Agora uma cesta fixa de quinhentos reais, com sessenta por cento em alimentação e quarenta em transporte. A alimentação sobe dez por cento, e o transporte cai cinco. As quantidades não mudam. Antes de calcular cada parte pelo peso, um palpite: a cesta sobe mais de três por cento?''',
    resolvedExample='Uma cesta de R$ 1.000 tem R$ 800 de aluguel e R$ 200 de lazer. O lazer sobe 30% (mais R$ 60) e o aluguel cai 5% (menos R$ 40): a cesta sobe R$ 20, ou 2%, e não a média simples de 12,5%.',
    takeaway='A variação de uma cesta é a média das variações ponderada pelos pesos; o IPCA tem a sua cesta e os seus pesos, e a de cada família é outra.',
)

P['a07-p01'] = dict(
    objective='Reconhecer a Selic como taxa básica definida pelo Copom, ligar a taxa DI e o IPCA ao que cada um mede e distinguir pontos percentuais de variação relativa.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé abriu o celular e deu de cara com a manchete: o Copom subiu a Selic. No grupo da família, o tio que financiou uma moto já reclamou. Mas o que essa notícia diz? A Selic é a taxa básica de juros da economia, e quem define a meta dela é o Copom, um comitê do Banco Central. Ele sobe ou desce essa meta para tentar manter a inflação perto do alvo. A taxa básica influencia o crédito e o consumo, mas com atraso, e não decide sozinha os juros de cada contrato, que dependem também do prazo e do risco. Nas notícias aparecem ainda a taxa DI, ligada ao CDI, que é a referência dos empréstimos de um dia entre os bancos, e o IPCA, que acompanha os preços ao consumidor.

Quando uma taxa muda, a mesma notícia pode ser contada de dois jeitos. Imagine uma taxa que foi de quatro para cinco por cento. De quatro para cinco, subiu um por cento, simples assim. Será mesmo, Zappy? Qual leitura está certa? A distância entre os dois números é de um ponto percentual. Comparada com os quatro do começo, a alta foi de um quarto, ou seja, de vinte e cinco por cento. As duas contas estão certas, cada uma na sua unidade: pontos percentuais medem a distância entre taxas, e a variação relativa divide essa distância pela taxa de antes. O que não vale é chamar um ponto percentual de um por cento.

Agora um boletim de exemplo, com dados do mesmo ano: a meta da Selic sobe de dez para doze por cento ao ano, a taxa DI acumula onze por cento e o IPCA, cinco. Antes de separar as três medidas, um palpite: em termos relativos, a meta cresceu mais de dez por cento?''',
    resolvedExample='Uma taxa vai de 8% para 10% ao ano: sobe 2 pontos percentuais. Em relação aos 8% de antes, a alta relativa é de 2 dividido por 8, 25%.',
    takeaway='Ponto percentual é a distância entre duas taxas; a variação relativa divide essa distância pela taxa de antes.',
)

P['a07-p02'] = dict(
    objective='Reconhecer o PIB como soma dos bens e serviços finais, separar crescimento nominal e real dividindo fatores e explicar que o PIB por habitante é uma média.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Uma cidade vizinha publicou: o valor da produção subiu vinte e um por cento em um ano. A prefeitura comemorou como se a cidade tivesse produzido vinte e um por cento a mais de coisas. Isso é verdade?

Depende dos preços. O PIB, Produto Interno Bruto, soma em reais o valor dos bens e serviços finais produzidos num lugar, num período, cada coisa uma vez. Como ele é medido em reais, pode subir porque se produziu mais ou porque tudo ficou mais caro. Para separar as duas coisas, use fatores. Crescer vinte e um por cento é multiplicar por um vírgula vinte e um. Se os preços da produção subiram dez por cento, o fator deles é um vírgula um. Dividindo um pelo outro, sobra um vírgula um: o volume produzido cresceu dez por cento, e não vinte e um. Esse é o crescimento real. E mais um cuidado: dividir o PIB pela população dá o PIB por habitante, que é uma média. A mesma média cabe numa cidade em que todos recebem parecido e noutra em que poucos recebem quase tudo.

Agora uma região que produziu seiscentos milhões de reais em bens e serviços finais e tem trinta mil habitantes. O PIB nominal cresceu vinte por cento, e o índice de preços da produção também cresceu vinte por cento. Antes de deflacionar, um palpite: o volume real produzido cresceu, caiu ou ficou igual?''',
    resolvedExample='Um PIB nominal cresce 15%, e os preços da produção sobem 15%: 1,15 dividido por 1,15 dá 1, e o volume ficou igual. Se os preços tivessem subido 5%, o volume teria crescido cerca de 9,5%.',
    takeaway='O PIB nominal mistura volume e preço; o real divide os fatores. O PIB por habitante é uma média e não mostra como a renda se divide.',
)

P['a08-p01'] = dict(
    title='Rendimento ou dinheiro novo?',
    objective='Distinguir poupar de investir, separar num extrato o dinheiro movido pela pessoa (aporte e saque) do resultado da aplicação (rendimento e custos) e calcular a taxa líquida sobre o saldo que rendeu.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha guarda o que sobra do estágio para a faculdade, numa aplicação. Poupar é a decisão de separar dinheiro hoje para usar depois; investir é escolher onde esse dinheiro fica, buscando um resultado, com um prazo e um risco. No fim do mês, o saldo tinha passado de dois mil para dois mil duzentos e vinte e seis reais. A aplicação rendeu duzentos e vinte e seis! Quanto disso a aplicação rendeu de verdade?

Para responder, separe o extrato em dois grupos. De um lado, o que Debinha fez: um aporte de trezentos, dinheiro novo que ela colocou, e um saque de cem, que ela tirou. Do outro, o que a aplicação fez: trinta de rendimento e quatro de custos. O ganho da aplicação está só nesse segundo grupo, vinte e seis reais. Para transformar isso numa taxa, divida o ganho líquido pelo dinheiro que estava rendendo: vinte e seis sobre dois mil, um vírgula três por cento no mês. Dividir a alta inteira do saldo pelo saldo do começo misturaria o esforço de Debinha com o trabalho da aplicação. E repare na ordem: aqui, o aporte e o saque vieram depois do rendimento, então a base é o saldo do começo. Uma previsão de rendimento para o mês que vem não entra, porque previsão ainda não é dinheiro.

Agora um extrato que começa em setecentos reais. No fechamento entram quarenta e dois de rendimento e saem sete de custos. Só depois entram cento e trinta de aporte e saem sessenta e cinco de saque, e há uma previsão de rendimento futuro. Antes de registrar os fluxos, um palpite: o aumento do saldo passa de dez por cento do valor inicial?''',
    resolvedExample='Um saldo de R$ 1.500 rende R$ 24 e paga R$ 3 de custos; depois entram R$ 200 de aporte. O saldo sobe R$ 221, mas a aplicação ganhou R$ 21, ou 1,4% sobre R$ 1.500.',
    takeaway='Separe o que você colocou e tirou do que a aplicação rendeu depois dos custos; a taxa líquida usa o saldo que rendeu.',
)

P['a08-p02'] = dict(
    objective='Distinguir risco de crédito, de mercado e de liquidez em situações concretas e verificar quando o dinheiro fica disponível antes de comparar valores.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha precisa pagar a matrícula da faculdade, mil reais, no dia cinco. O dinheiro dela está em três lugares. Um CDB que paga mais, mas só libera no dia dez. Um título que dá para vender a qualquer momento, só que pelo preço do dia. E uma debênture de uma empresa, que vence no dia três, se a empresa pagar. Qual desses lugares garante a matrícula?

Nenhum garante, e cada um por um motivo que tem nome. Quando o dinheiro existe, mas não sai a tempo nas condições de que você precisa, é risco de liquidez: é o caso do CDB que só libera depois da matrícula. Quando o valor depende de um preço de venda que pode cair, é risco de mercado: o título vale mil e cinquenta hoje, mas ninguém garante esse preço no dia em que ela vender. E quando quem deve pode não pagar, é risco de crédito, como na debênture da empresa. Por isso, antes de comparar quanto cada opção rende, a primeira pergunta é quando o dinheiro fica disponível. A segunda é o que pode dar errado no caminho. Um valor maior que chega depois do vencimento não paga a conta.

Agora uma conta de setecentos e vinte reais que vence no dia doze. A opção A libera setecentos e trinta e cinco no dia onze. A opção B libera setecentos e setenta no dia quinze. E a C vale setecentos e cinquenta hoje, mas só pode ser vendida a preço de mercado. Sem taxas. Antes de ligar cada evento ao seu risco, um palpite: qual opção garante o valor a tempo, sem vender nada antes?''',
    resolvedExample='Uma conta de R$ 500 vence no dia 20. X libera R$ 510 no dia 18; Y libera R$ 540 no dia 25. Só X chega a tempo, mesmo pagando menos. Se a conta pudesse esperar até o dia 25, Y também entraria na comparação.',
    takeaway='Risco de crédito: quem deve pode não pagar. De mercado: o preço de venda pode cair. De liquidez: o dinheiro pode não sair a tempo.',
)

P['a09-p01'] = dict(
    objective='Reconhecer as regras prefixada, pós-fixada e híbrida pelo que se conhece no início, combinar inflação e taxa real multiplicando fatores e lembrar que renda fixa não quer dizer risco zero.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Com o primeiro dinheiro guardado do estágio, Debinha foi comparar onde deixá-lo por um ano, e a expressão que mais aparece é renda fixa. Renda fixa, então já sei quanto vou ter daqui a um ano. Fixo não é o valor que ela vai receber: em renda fixa, o que fica combinado na contratação é a regra do rendimento. E a regra não garante o pagamento, porque quem pegou o dinheiro, o emissor, pode ter dificuldade para pagar. Há três tipos de regra. Na prefixada, a taxa inteira já é conhecida no começo, como um cadeado. Na pós-fixada, o rendimento acompanha uma referência que só se conhece depois, como o CDI, feito um ponteiro. Na híbrida, um índice de preços, como o IPCA, se junta a uma taxa travada: cadeado e ponteiro juntos.

No contrato híbrido, os dois pedaços não se somam: se multiplicam. Imagine que a inflação do ano foi de três por cento e a taxa travada é de sete. Somando, daria dez. Mas o dinheiro primeiro acompanha os preços, fator um vírgula zero três, e depois ganha os sete por cento sobre o valor já corrigido, fator um vírgula zero sete. Multiplicando, dá um vírgula um zero dois um, ou seja, dez vírgula vinte e um por cento no ano. Por que o resultado passa um pouco de dez? Porque os sete por cento também incidem sobre a correção da inflação.

Agora três contratos para um ano, até o vencimento, sem custos. A paga onze por cento combinados na contratação. B acompanha cem por cento do CDI. C junta a inflação do cenário, seis por cento, com uma taxa real de cinco. Antes de associar cada contrato à sua regra, um palpite: ao combinar os fatores, C passa A?''',
    resolvedExample='Um título paga a inflação mais 4% ao ano. Com inflação de 5%, o fator é 1,05 vezes 1,04, igual a 1,092: 9,2% no ano, um pouco mais que a soma de 9%.',
    takeaway='Em renda fixa, a regra é combinada no início; no híbrido, os fatores da inflação e da taxa real se multiplicam. Regra combinada não é risco zero.',
)

P['a09-p02'] = dict(
    title='Por cento de uma taxa',
    objective='Calcular uma porcentagem do CDI como porcentagem de uma taxa, comparar com uma taxa prefixada na mesma unidade e no mesmo período e reconhecer os limites da estimativa proporcional.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé recebeu no celular um anúncio piscando: CDB a cento e dez por cento do CDI. Cento e dez por cento do CDI, o dinheiro vai mais que dobrar! Calma, Zappy. Quanto esse anúncio paga de verdade?

O CDI é uma taxa de referência, que acompanha os empréstimos de um dia entre os bancos e muda com o tempo. A porcentagem do anúncio vale sobre essa taxa, e não sobre o dinheiro. Se o CDI do ano for de oito por cento, cento e dez por cento dele são oito mais um décimo de oito: oito vírgula oito por cento ao ano. Para comparar com um título prefixado de nove por cento, os dois precisam estar na mesma unidade e no mesmo período, taxa ao ano, para o mesmo ano. Nessa estimativa, o prefixado fica à frente. Só que um dos dois números depende do CDI e o outro não: se o CDI mudar, a comparação pode mudar. E essa conta proporcional é uma simplificação para comparar, porque o contrato real acumula a taxa dia a dia e ainda tem impostos e custos.

Agora dois contratos para o mesmo período, num modelo simplificado: X paga cento e vinte por cento do CDI, e Y, uma taxa fixa de doze por cento, sem custos nem impostos. No cenário inicial, o CDI acumulado é de nove por cento. Antes de comparar, um palpite: quem fica na frente?''',
    resolvedExample='Com o CDI em 6% ao ano, 115% do CDI rendem 6% mais 15% de 6%: 6,9% ao ano. Um prefixado de 7% fica um pouco à frente nessa estimativa, sem custos nem impostos.',
    takeaway='Uma porcentagem do CDI é uma porcentagem de uma taxa; compare na mesma unidade e no mesmo período, sabendo que a conta proporcional é uma estimativa.',
)

P['a10-p01'] = dict(
    objective='Distinguir o hábito de poupar da caderneta de poupança, conhecer a regra de rendimento ligada à Selic e reconhecer que o rendimento de cada depósito é creditado no seu aniversário.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Poupar é uma ação: separar parte do dinheiro hoje para usar depois, em qualquer lugar. Poupança é um produto: a caderneta de poupança, com regras próprias. Dedé recebeu a primeira parcela do décimo terceiro do emprego de aprendiz e quer entender como a poupança funciona antes de depositar.

A regra tem duas partes: a taxa referencial, a TR, e um adicional. Quando a meta da Selic está acima de oito e meio por cento ao ano, o adicional é de meio por cento ao mês. Quando está nesse nível ou abaixo, o adicional passa a ser setenta por cento da Selic, convertidos para o mês. Nesta aula, a TR vale zero e o adicional é de meio por cento ao mês. E o rendimento não pinga todo dia: o rendimento entra na data de aniversário. Para os dias vinte e nove, trinta e trinta e um, a referência é o primeiro dia do mês seguinte. Se Dedé depositar oitocentos reais em vinte de março, o aniversário é vinte de abril. Meio por cento de oitocentos é metade de um por cento, quatro reais. Se ele consultar o extrato em quinze de abril, quanto de rendimento aparece? Nada ainda, porque o ciclo não terminou. Se houver um saque parcial antes do aniversário, o rendimento considera o menor saldo daquele ciclo.

Agora dois depósitos de uma pessoa: seiscentos reais em cinco de maio e quatrocentos em quinze de maio, com a mesma regra, TR zero e meio por cento ao mês, sem saques. Ela consulta o extrato em dez de junho. Antes de separar os dois ciclos, um palpite: nessa data, os dois depósitos já receberam rendimento?''',
    resolvedExample='Um depósito de R$ 1.200 feito em 8 de agosto tem aniversário em 8 de setembro. Com TR zero e 0,5% ao mês, ele rende R$ 6, creditados em 8 de setembro; em 1º de setembro, o extrato ainda não mostra esse rendimento.',
    takeaway='Poupar é a ação; poupança é o produto. Cada depósito tem o seu aniversário, e o rendimento do ciclo é creditado nele.',
)

P['a10-p02'] = dict(
    objective='Reconhecer o título público como empréstimo ao governo, o Tesouro Direto como acesso e o preço antes do vencimento como variável, e comparar planos de parcelas mensais pela duração, pelo valor e pela data de cada parcela.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Quem paga um título público? O governo federal, por meio do Tesouro Nacional, que é o emissor. Quando o governo precisa de dinheiro para escolas, hospitais e estradas, ele pega emprestado vendendo títulos, e o Tesouro Direto é o caminho para uma pessoa comprar, por um banco ou uma corretora. Há títulos prefixados, títulos que acompanham a Selic e títulos que acompanham a inflação pelo IPCA. E quem vende antes do vencimento recebe o preço do dia, que pode ser maior ou menor que o esperado.

Dois títulos foram pensados para um objetivo: o Educa mais, para pagar os estudos, e o Renda mais, para a aposentadoria. Depois de um período guardando, eles devolvem o dinheiro em parcelas mensais, por um prazo definido, e não de uma vez. Aí aparece uma armadilha de comparação. Um plano paga quatrocentos reais por mês durante três anos; outro paga cem por mês durante quinze anos. O primeiro tem trinta e seis parcelas e soma catorze mil e quatrocentos; o segundo tem cento e oitenta parcelas e soma dezoito mil. O segundo vale mais? Só pela soma não dá para dizer. Ele paga mais reais, mas espalhados por muito mais tempo, e uma parcela distante vale menos hoje do que uma parcela próxima. Somar parcelas de datas diferentes é um primeiro passo, e não a resposta.

Agora uma simulação em reais de hoje: o Educa mais paga seiscentos reais por mês durante cinco anos, e o Renda mais paga cento e oitenta por mês durante vinte anos. Nesta primeira soma, ignore o valor do dinheiro no tempo. Antes de converter anos em meses, um palpite: qual dos dois tem a maior soma de parcelas?''',
    resolvedExample='Um plano paga R$ 500 por mês durante dois anos: 24 parcelas, R$ 12.000. Outro paga R$ 100 por mês durante dez anos: 120 parcelas, R$ 12.000. A soma é igual, mas o primeiro entrega o dinheiro muito antes.',
    takeaway='Título público é um empréstimo ao governo; numa renda mensal, duração, valor de cada parcela e data são perguntas diferentes.',
)

P['a11-p01'] = dict(
    objective='Seguir o dinheiro até o emissor de cada papel, separar o distribuidor do emissor e o credor do sócio e calcular a exposição da carteira a um emissor.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha abriu a conta numa corretora pela primeira vez e viu, na mesma tela, um CDB, um título do Tesouro, uma debênture e uma ação. A marca da corretora aparece em tudo. Aposto que é tudo dinheiro emprestado para a corretora. Então é a corretora que fica com o dinheiro?

Não é. A corretora é a vitrine, o distribuidor: ela mostra o papel e executa a compra. Quem recebe o dinheiro e assume a obrigação é o emissor, e cada papel diz quem ele é. O título do Tesouro é uma dívida do governo federal. Uma debênture é uma dívida de uma empresa, e quem a compra vira credor dela. Uma ação da mesma empresa é outra coisa: quem compra vira sócio e divide o resultado, sem promessa de devolução. Os nomes ajudam a seguir a seta. Num certificado de depósito bancário, o emissor é um banco; num recibo de depósito cooperativo, uma cooperativa. E há um cuidado com a carteira inteira. Se Debinha tem dois mil reais aplicados e quinhentos estão em debêntures de uma só empresa, um quarto do dinheiro depende de essa empresa pagar. Essa fatia é a exposição ao emissor.

Agora uma simulação com mil reais: quatrocentos num CDB, trezentos num RDC e trezentos numa debênture, todos exibidos pela mesma corretora. Antes de ligar cada dívida ao seu emissor, um palpite: a posição na empresa é maior que a posição no banco?''',
    resolvedExample='Numa carteira de R$ 3.000, há R$ 1.200 num CDB, R$ 900 em título do Tesouro e R$ 900 em debêntures de uma empresa. A exposição a essa empresa é de 30%. Se mais R$ 300 forem para ela, passa a 40%.',
    takeaway='O distribuidor mostra; o emissor deve. Credor recebe o combinado, se o emissor pagar; sócio divide o resultado. Exposição é a parte da carteira que depende de um emissor.',
)

P['a11-p02'] = dict(
    objective='Reconhecer que o FGC cobre alguns produtos até um limite por titular em cada instituição ou conglomerado e aplicar esse limite somando os depósitos de um mesmo grupo.',
    voiceTags=['[thoughtful]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha decidiu guardar o dinheiro da faculdade em CDBs e ouviu que existe uma proteção se o banco quebrar. Existe, mas ela tem regras. O FGC, Fundo Garantidor de Créditos, cobre alguns produtos, como poupança, CDB e RDB, até um limite: duzentos e cinquenta mil reais por pessoa em cada instituição ou conglomerado, que é o grupo de instituições do mesmo controle, já contando os juros. Ações, debêntures, cotas de fundos e títulos do Tesouro ficam fora, mesmo quando aparecem no aplicativo do banco. E há um teto total por pessoa, de um milhão de reais a cada quatro anos, que não substitui o limite por grupo.

O grupo é o detalhe que mais engana. Imagine os bancos Lume e Sereno, do mesmo conglomerado, cada um com o seu aplicativo. Uma pessoa tem duzentos e vinte mil no Lume e sessenta mil no Sereno. Dois aplicativos, dois limites? Pense antes de responder. Pelo mesmo grupo, ela tem duzentos e oitenta mil, e o limite vale uma vez só: trinta mil ficam fora da proteção. Se o Sereno fosse de outro grupo, cada depósito teria o seu próprio limite, e tudo ficaria coberto. Por isso, a pergunta vem antes da conta: de que grupo é cada instituição?

Agora um titular com valores já com juros, em milhares de reais: no grupo A, um CDB de cento e oitenta e um RDB de cento e dez; no grupo B, um CDB de duzentos e dez. Os produtos são elegíveis, o limite é de duzentos e cinquenta por grupo, e o teto total ainda está disponível. Antes de aplicar o limite a cada grupo, um palpite: todo o valor fica dentro dos limites?''',
    resolvedExample='Uma pessoa tem R$ 150 mil e R$ 70 mil em dois bancos do mesmo grupo: soma R$ 220 mil e fica dentro do limite de R$ 250 mil. Se fossem R$ 150 mil e R$ 130 mil, R$ 30 mil ficariam fora.',
    takeaway='O FGC cobre alguns produtos, até um limite por titular em cada instituição ou conglomerado: some o grupo antes de aplicar o limite.',
)

P['a12-p01'] = dict(
    objective='Reconhecer a ação como participação sujeita a oscilação, calcular o resultado só com o dinheiro que passou de mão e medir o retorno sobre o valor aplicado.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Comprar uma ação é virar sócio de um pedaço de uma empresa. O preço sobe e desce todo dia, e a empresa pode dividir parte do lucro com os sócios, os dividendos, mas nada disso é prometido. Já quem compra um título de dívida, como uma debênture, é credor: tem um pagamento combinado, se a empresa conseguir pagar. São papéis diferentes.

Na simulação da aula de matemática, o grupo de Dedé comprou ações por duzentos reais. Num dia bom, a posição chegou a valer duzentos e sessenta. A cotação bateu duzentos e sessenta, a gente ganhou sessenta! Calma, Zappy. Ganhou? Não ganhou, porque ninguém vendeu naquele dia: cotação sem venda é só um preço na tela. O grupo vendeu depois, por duzentos e trinta e seis, recebeu seis de dividendos e pagou quatro de custos. O resultado conta só o dinheiro que passou de mão: saíram duzentos na compra e quatro de custos, e voltaram duzentos e trinta e seis da venda e mais seis de dividendos. Foram trinta e oito reais de ganho. Dividindo pelos duzentos aplicados, o retorno foi de dezenove por cento.

Agora outra operação: ações compradas por quinhentos reais e vendidas por quatrocentos e setenta e cinco, com quarenta e cinco de dividendos e cinco de custos pagos na venda. No meio do caminho, a posição chegou a valer quinhentos e quarenta. Sem impostos. Antes de reconstruir o caixa, um palpite: depois dos custos, o resultado é negativo, nulo ou positivo?''',
    resolvedExample='Ações compradas por R$ 300 e vendidas por R$ 330, com R$ 9 de dividendos e R$ 3 de custos, dão R$ 36 de resultado, 12% sobre R$ 300. Uma cotação de R$ 380 no meio do caminho não conta, porque ninguém vendeu nela.',
    takeaway='Conte só o dinheiro que passou de mão; cotação sem venda não é dinheiro, e dividendo não é garantido.',
)

P['a12-p02'] = dict(
    objective='Distinguir a bolsa, lugar de negociação, do índice, que resume uma carteira, calcular a variação de uma carteira pelos pesos e reconhecer ETF, FII, Fiagro e BDR pela sua função.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Onde as ações são compradas e vendidas? Na bolsa de valores, um mercado organizado por computadores em que quem quer vender encontra quem quer comprar. No Brasil, ela se chama B3. Já o Ibovespa não é lugar nenhum: é um índice, um número que resume o desempenho de uma carteira teórica de ações, com regras próprias, como o placar de um campeonato. E um placar pode subir mesmo quando parte do time vai mal.

Isso acontece porque cada ação pesa conforme quanto dinheiro está nela. Imagine uma carteira de mil reais: seiscentos na ação X, que sobe cinco por cento, e quatrocentos na ação Y, que cai dez. A carteira sobe ou cai? Passe para reais: X ganha trinta, Y perde quarenta, e a carteira termina dez reais menor. Com outros pesos, o mesmo par de variações daria outro resultado. Na bolsa também há fundos e certificados, cada um com uma função. O ETF de índice tenta acompanhar um índice. O FII junta imóveis, como galpões e salas, e o Fiagro, negócios das cadeias do agronegócio. O BDR é um certificado negociado aqui que representa ações de empresas de fora. Nenhum desses nomes é promessa de ganho: vale olhar a composição, os custos e os riscos.

Agora uma carteira de exemplo com setenta por cento na ação A e trinta na ação B. No período, A sobe dez por cento e B cai vinte, sem custos nem rebalanceamento. Antes de ligar cada instrumento à sua função, um palpite: a carteira sobe, cai ou empata?''',
    resolvedExample='Uma carteira tem 50% em X, que sobe 6%, e 50% em Y, que cai 2%: a variação é 3 menos 1, 2%. Com 25% em X e 75% em Y, seria 1,5 menos 1,5, zero.',
    takeaway='A B3 é o lugar; o índice é o placar de uma carteira. A variação da carteira soma cada variação pelo seu peso.',
)

P['a13-p01'] = dict(
    objective='Distinguir saldo bruto, líquido e real, com imposto e custos, e calcular o ganho de poder de compra dividindo o fator líquido pelo fator dos preços.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Há um ano, Debinha aplicou mil reais do estágio, e hoje a tela mostra mil cento e cinquenta. Esse é o saldo bruto, antes dos descontos. Sobre o rendimento incide imposto de renda, com uma alíquota que diminui quanto mais tempo o dinheiro fica aplicado, e podem incidir taxas. Aqui, os descontos somam trinta, e o saldo líquido, o que ela leva de fato, é de mil cento e vinte: doze por cento a mais. Doze por cento a mais de reais. Ela consegue comprar mais coisas?

Pense no fone que ela quer, que custava cem reais e hoje custa cento e cinco, com os preços cinco por cento mais altos. Rendeu doze, a inflação foi cinco, então ganhei sete, pronto. Quase, Zappy. Conte em fones. Há um ano, mil reais compravam dez fones. Hoje, mil cento e vinte divididos por cento e cinco dão dez fones e dois terços. O poder de compra cresceu dois terços de fone em dez, cerca de seis vírgula sete por cento, um pouco menos que sete. Esse é o retorno real. Na conta com fatores, é dividir um vírgula doze por um vírgula zero cinco e tirar um. Subtrair as taxas dá só uma aproximação, porque o ganho também precisa ser medido com os preços novos.

Agora oitocentos reais que viram novecentos e quatro brutos em um ano. Custos e impostos somam vinte e quatro, e o índice de preços sobe cinco vírgula seis por cento no mesmo ano, sem outros fluxos. Antes de calcular o fator líquido, um palpite: o retorno real líquido passa de quatro por cento?''',
    resolvedExample='R$ 2.000 viram R$ 2.180 depois do imposto e dos custos, 9% a mais. Se os preços subirem 4%, o retorno real é 1,09 dividido por 1,04, menos 1: cerca de 4,8%, e não 9 menos 4.',
    takeaway='Bruto é antes dos descontos, líquido é depois deles, real é em poder de compra: divida o fator líquido pelo fator dos preços.',
)

P['a13-p02'] = dict(
    objective='Levar valores de datas diferentes a uma data comum com juros compostos, dividindo pelo fator para trazer ao presente, e só então somar e comparar.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé vai vender a guitarra, e o comprador fez duas propostas: setecentos reais hoje, ou seiscentos daqui a um ano e trezentos e sessenta daqui a dois anos. Novecentos e sessenta é mais que setecentos, fico com a proposta parcelada. Dá para somar valores de datas diferentes e comparar?

Não dá, porque o dinheiro de hoje pode render até lá. Para comparar, escolha uma data comum e leve todos os valores para ela. Num modelo didático com juros compostos de vinte por cento ao ano, avançar um ano é multiplicar por um vírgula dois, e voltar um ano é dividir por um vírgula dois. Os seiscentos de daqui a um ano, trazidos para hoje, valem quinhentos. Os trezentos e sessenta de daqui a dois anos precisam voltar dois anos: divididos por um vírgula dois duas vezes, valem duzentos e cinquenta. Esse é o valor presente. Agora sim, na mesma data, dá para somar: setecentos e cinquenta hoje, contra setecentos à vista. Com outra taxa, a comparação pode mudar, e ela ainda não conta riscos, como o comprador deixar de pagar.

Agora compare receber seiscentos reais hoje ou receber trezentos e trinta no fim do primeiro ano e trezentos e sessenta e três no fim do segundo. A taxa de comparação é de dez por cento ao ano, com juros compostos, sem custos nem risco. Antes de descontar cada pagamento, um palpite: qual proposta vale mais hoje?''',
    resolvedExample='A 5% ao ano, R$ 210 daqui a um ano valem R$ 200 hoje, e R$ 441 daqui a dois anos valem R$ 400 hoje. Juntos, valem R$ 600 hoje: mais que R$ 580 à vista.',
    takeaway='Antes de somar valores de datas diferentes, leve todos à mesma data: avançar multiplica pelo fator, voltar divide.',
)

P['a14-p01'] = dict(
    objective='Comparar ofertas pelo custo mínimo confirmado, com assinatura e frete obrigatórios, deixar fora a promessa que pede código, não compartilhar código e saber o que fazer se ele já foi enviado.',
    voiceTags=['[engaging, energetic, conversational voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé achou o fone que queria em duas lojas. Na primeira, cento e cinquenta reais, mais vinte de frete. Na segunda, cento e trinta, com entrega grátis e um asterisco: a compra exige assinar o clube da loja por pelo menos dois meses, a vinte e cinco por mês. Cento e trinta com entrega grátis, essa é a minha loja. O preço da vitrine é o preço da compra?

Não é. O custo mínimo junta tudo o que é obrigatório: na segunda loja, cento e trinta mais duas mensalidades, cento e oitenta, contra cento e setenta da primeira. E, se ele esquecer de cancelar, a assinatura continua cobrando. Aí chega uma mensagem: cinquenta reais de desconto, é só responder com o código que chegou por SMS. Pare aí. Um código de acesso pode autorizar operações na sua conta, como uma senha, e nenhuma loja ou banco pede esse código por mensagem. Não mande o código e não clique no link. Para saber se a promoção existe, procure a loja pelo site ou pelo aplicativo oficial, digitando o endereço você mesmo. E, se o código já foi enviado, conte a um adulto de confiança e avise a instituição pelos canais oficiais na hora, porque quanto mais cedo, melhor.

Agora duas ofertas. A cobra duzentos e sessenta reais, mais dezoito de frete. B cobra duzentos e quarenta, com entrega, mas exige pelo menos três mensalidades de catorze. E chega uma mensagem que promete trinta reais de desconto em troca de um código de acesso. Antes de montar o custo mínimo de B, um palpite: qual oferta confirmada custa menos?''',
    resolvedExample='Uma loja cobra R$ 90 mais R$ 15 de frete: R$ 105. Outra cobra R$ 80, entregue, mas exige duas mensalidades de R$ 12: no mínimo R$ 104. Com quatro mensalidades, a segunda passa a R$ 128. Nenhum código é enviado.',
    takeaway='Compare o custo mínimo confirmado, com tudo o que é obrigatório; código de acesso não se manda, e, se foi enviado, avise logo um adulto e a instituição.',
)

P['a14-p02'] = dict(
    objective='Identificar o que a questão pede e a unidade da resposta, usar o fator do período para achar uma taxa composta e conferir o resultado por outro caminho.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha está se preparando para a OLITEF com questões antigas. Numa delas, mil reais viram mil quatrocentos e quarenta em dois anos, a uma taxa composta anual constante, e a questão pede a taxa anual. Antes de qualquer conta, ela sublinha a pergunta: o que se quer é a taxa de um ano, e não a do período inteiro. Na prova não há calculadora, então vale procurar um caminho com números redondos.

O saldo final dividido pelo inicial dá o fator do período inteiro, um vírgula quarenta e quatro. Que número multiplicado por ele mesmo dá esse fator? Um vírgula dois, porque um vírgula dois vezes um vírgula dois é um vírgula quarenta e quatro. A taxa anual é de vinte por cento. Uma alternativa dizia vinte e dois por cento, a metade dos quarenta e quatro do período inteiro: é o engano de quem divide como se os juros fossem simples. Como você confere sem fazer a mesma conta de novo? Boa pergunta, Zappy! Pense num jeito antes de seguir. Um caminho é reconstruir o saldo ano a ano: mil a vinte por cento vão a mil e duzentos, e mil e duzentos a vinte por cento vão a mil quatrocentos e quarenta. Bateu. Ler a pergunta, achar a unidade e o prazo e conferir por outro caminho são passos que servem para qualquer questão.

Agora a questão da atividade: quinhentos reais passam a seiscentos e cinco em dois anos completos, a uma taxa composta anual constante, sem custos nem novos depósitos. A pergunta pede a taxa anual. Antes de testar fatores, um palpite: qual taxa anual reproduz esse saldo?''',
    resolvedExample='R$ 400 viram R$ 484 em dois anos com taxa composta constante. O fator do período é 1,21, e 1,1 vezes 1,1 dá 1,21: a taxa é de 10% ao ano. Conferindo: R$ 440 no primeiro ano e R$ 484 no segundo.',
    takeaway='Antes de calcular, ache o que a questão pede e a unidade; no fim, confira reconstruindo o caminho por outra via.',
)

# Faça você: só texto, mesmas cenas, números, opções e respostas. As dicas (hints) aparecem quando o estudante pede e
# a dica 3 se repete no "tente"; desde a revisão do Faça você (22/12/2026, REVIEW.md), o "ajuste" e a "variacao" têm
# texto próprio. A troca é feita no texto inteiro do caso.
FV_TROCAS = {
    1: [('Some o som a uma só cobertura e confira se restam pelo menos R$ 150.',
         'Monte o som com uma cobertura de cada vez. A reserva continua inteira?'),
        ('Aplique o fator 1,08 só ao som.',
         'O aumento vale para qual item? Recalcule só ele e veja quanto sobra para a cobertura.')],
    2: [('Saldo disponível não inclui o limite nem antecipa a saída de amanhã.',
         'Pergunte de cada linha: o dinheiro já se mexeu hoje? Ele é mesmo da conta?'),
        ('Parta dos R$ 487 conferidos e retire as duas saídas.',
         'Parta do saldo de hoje. O que sai amanhã, além do Pix marcado?')],
    3: [('Multiplique o aluguel por sessão pelo número de usos. Divida o preço de compra pelo valor por sessão para obter o empate.',
         'Compare as duas opções para o mesmo número de sessões. A partir de quantas sessões a compra deixa de ser mais cara?'),
        ('Localize o empate e avance uma sessão para obter vantagem estrita.',
         'Some a manutenção à compra e compare sessão a sessão. A pergunta pede empate ou vantagem?'),
        ('A urgência do anúncio não aumenta o número de usos confirmados.',
         'O que o relógio do anúncio muda nos usos confirmados?')],
    4: [('Até o dia 10 só o saldo inicial estará disponível.',
         'Com a entrada atrasada, o que já entrou até o dia 10?'),
        ('Procure o primeiro compromisso que vence antes de haver recursos suficientes.',
         'Compare o saldo do fim do mês com o saldo de cada data. O que um esconde do outro?')],
    5: [('Só cinquenta folhas recebem o segundo preço em A. A taxa de B entra uma vez.',
         'Em A, quantas folhas passam de cem? Em B, quantas vezes a taxa do pedido entra?'),
        ('Inclua os R$ 10 de B e compare com o novo total de A.',
         'Refaça B com a tiragem nova, sem esquecer a taxa do pedido.')],
    6: [('Divida o que falta por seis e teste o acumulado no quarto mês.',
         'Quanto falta para a meta? Em quantos depósitos?'),
        ('Depois de dois aportes o saldo é R$ 470. Os meses 4, 5 e 6 ainda estão disponíveis.',
         'Quanto o grupo já tem depois de dois depósitos? Quantos depósitos ainda restam?'),
        ('Separe a conta matemática da capacidade real de guardar mais.',
         'O novo plano depende de quê para dar certo?')],
    7: [('Retire a reserva antes de usar o fator 0,30.',
         'Os 30% valem sobre qual valor?'),
        ('Multiplique 0,80 por 0,30 e converta para porcentagem.',
         'Com a reserva nova, que fração do orçamento fica disponível? Aplique a ela a regra da criação.')],
    8: [('Multiplique por 0,80 e depois por 0,90.',
         'Cada desconto usa qual etiqueta? O que fica depois de cada um?'),
        ('Identifique a operação que combina os dois fatores de preço.',
         'Troque a ordem num exemplo pequeno e compare os preços finais.')],
    9: [('No regime simples, divida a taxa anual por doze. A base continua em R$ 800.',
         'A taxa e o prazo estão na mesma unidade? Sobre qual valor os juros de cada mês são calculados?'),
        ('O acréscimo mensal é R$ 12. Some onze acréscimos ao capital.',
         'Cada mês acrescenta o mesmo valor. Quantos meses são agora?')],
    10: [('A soma R$ 30 a cada linha. B multiplica o saldo anterior por 1,05.',
          'Em cada coluna, sobre qual valor os 5% são calculados?'),
         ('Use R$ 661,50 como base. Se a terceira casa for 5, aumente um centavo.',
          'Parta do último saldo de B. Arredonde para centavos só no fim.'),
         ('Uma fórmula de saldo precisa incluir o saldo anterior e seu rendimento.',
          'Teste cada fórmula na segunda linha de B. Qual reproduz o valor da planilha?')],
    11: [('Calcule 2% de R$ 640 antes de retirar os juros da prestação.',
          'Primeiro, os juros do mês sobre o valor financiado. O que sobra da parcela?')],
    12: [('As bases são R$ 300 e R$ 200. Aplique 1,10 e 0,95.',
          'Quanto da cesta é alimentação e quanto é transporte, em reais? Aplique cada variação só à sua parte.'),
         ('Use metade de 10% e metade de menos 5%.',
          'Com pesos iguais, quanto cada grupo vale na cesta? Refaça a conta.'),
         ('Compare os pesos antes de comparar taxas e não generalize uma cesta local.',
          'O que mudou entre os dois cenários: as variações ou os pesos?')],
    13: [('Na primeira linha subtraia as taxas. Nas outras, identifique a função da referência.',
          'Qual número mede uma distância entre taxas? E o que medem os outros?'),
         ('A base da volta é 12. Use a diferença de dois pontos percentuais.',
          'Na volta, a variação é comparada com qual taxa?')],
    14: [('Divida por 1,20 para voltar ao valor nominal anterior. Compare os dois fatores.',
          'Quanto valia o PIB antes de crescer 20%? Que parte do crescimento veio só dos preços?'),
         ('Pergunte se o cálculo informa quem recebeu os valores.',
          'O que uma média diz e o que ela não diz?')],
    15: [('O aporte e o saque mudam o saldo, mas ocorreram depois do rendimento.',
          'Confira de cada linha: o dinheiro já entrou ou saiu? Quem o movimentou, a aplicação ou a pessoa?'),
         ('Retire R$ 14 dos R$ 42 e use a base antes dos fluxos finais.',
          'Só o custo mudou. Quanto a aplicação ganhou agora, e sobre qual saldo?'),
         ('Separe a movimentação externa do resultado da aplicação.',
          'O aporte veio da aplicação ou da própria pessoa?')],
    16: [('O valor pode cair R$ 30. A base é o preço de R$ 750.',
          'Quanto o valor de C pode cair e ainda cobrir a conta? Compare com o preço de hoje.'),
         ('Uma margem admissível não é uma previsão do mercado.',
          'Releia a hipótese da mudança: o que ela supôs sobre a venda?')],
    17: [('A paga 11% prefixados', 'A paga 11% combinados na contratação'),
         ('No híbrido, o fator de inflação multiplica o fator da taxa real.',
          'Para cada contrato, pergunte: o número final já é conhecido hoje, depende de uma referência ou mistura as duas coisas?'),
         ('Multiplique 1,04 por 1,05. Retire 1 antes de converter em percentual.',
          'Com a inflação nova, refaça o fator de C. Os dois pedaços se somam ou se multiplicam?')],
    18: [('Multiplique a taxa de referência por 1,20.',
          'O percentual de X vale sobre qual taxa? Compare as duas na mesma unidade.'),
         ('Divida os 12% por 1,20. Não aplique o multiplicador ao capital.',
          'No empate, X rende o mesmo que Y. Que CDI, com o percentual de X, chega lá?')],
    19: [('Só o primeiro depósito completou um mês até a data da consulta.',
          'Cada depósito tem o seu aniversário. Qual é a data de cada um?'),
         ('Some 0,5% de R$ 600 e 0,5% de R$ 400.',
          'Quanto cada depósito rende no seu ciclo? Some os dois.')],
    20: [('Distribua R$ 36 mil por 240 meses.',
          'Qual soma o RendA+ precisa igualar? Em quantas parcelas?')],
    21: [('em CDB de um banco, R$ 300 em RDC de cooperativa e R$ 300 em debênture de empresa',
          'em CDB, R$ 300 em RDC e R$ 300 em debênture'),
         ('A posição da empresa aumenta e o total da carteira continua em R$ 1.000.',
          'Depois da troca, quanto fica na empresa? E o total da carteira, mudou?')],
    22: [('Some A antes de limitar. Em B os 210 já estão abaixo do teto.',
          'Em cada grupo, some os valores antes de comparar com o limite.'),
         ('Use 180 + 110 + 210 e subtraia um único limite de 250.',
          'Num grupo só, quantos limites existem? Refaça a soma.')],
    23: [('A cotação máxima não gerou entrada no caixa. Inclua a distribuição e os custos.',
          'Pense no dinheiro que saiu e no que voltou de verdade para quem comprou.'),
         ('Some venda e dividendos. Retire a compra e os custos antes de dividir.',
          'Só a venda mudou. Refaça o caixa e compare o resultado com o que foi aplicado.')],
    24: [('Use 0,80 × 10 e desconte 0,20 × 20.',
          'Com os pesos novos, quanto cada ação contribui? Some com os sinais.')],
    25: [('Calcule o fator líquido e divida pelo fator de preços.',
          'Ligue cada número ao que ele mede.'),
         ('Use R$ 880 sobre R$ 800, divida por 1,056 e retire 1.',
          'Primeiro, quanto sobrou depois dos custos? Depois compare esse crescimento com a alta dos preços.'),
         ('Calcule 1,10 dividido por 1,08. Retire uma unidade e multiplique por cem.',
          'Só a alta de preços mudou. Refaça a comparação com o fator novo.')],
    26: [('Divida R$ 330 por 1,10 e R$ 363 por 1,21.',
          'Leve cada pagamento para hoje. Quantos anos cada um precisa voltar?'),
         ('A primeira parcela continua valendo R$ 300 hoje. Desconte a segunda por dois períodos.',
          'Só a segunda parcela mudou. Refaça só ela e some de novo.')],
    27: [('Inclua as três cobranças obrigatórias e exclua o pedido de código.',
          'O que é obrigatório para comprar B? E a mensagem, é uma condição confirmada?'),
         ('O custo de A permanece em R$ 278. Use cinco cobranças em B.',
          'Só a duração da assinatura mudou. Refaça B e compare com A.')],
    28: [('Divida 605 por 500. Teste um fator cujo quadrado dê essa razão.',
          'Compare o saldo final com o inicial. Que fator anual, usado duas vezes, chega lá?'),
         ('Os dois acréscimos usam a mesma base inicial de R$ 500.',
          'No regime simples, sobre qual valor os juros de cada ano são calculados?'),
         ('Confira se o modelo permite dividir a taxa acumulada pelo número de anos.',
          'Reconstrua o saldo ano a ano com cada alternativa.')],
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
