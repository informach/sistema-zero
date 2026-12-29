"""Registro da revisão de 22/12/2026 da Educação financeira do Arquiteto (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o exemplo resolvido e a ideia para
guardar da apostila (resolvedExample e takeaway) de cada parte, os títulos das aulas e a apresentadora Helena.
O Na tela (screenDirection) é montado a partir das linhas de cena de cenas_dados.py, as mesmas dos storyboards,
para que os dois nunca se contradigam. Em roteiros/faca-voce.json, troca só os textos que davam a resposta antes
da hora (dicas do Zappy e as frases que as repetem, dois enunciados e um dado da consulta que já classificava o
contrato), sem mudar cenas, números, opções nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa arquiteto, faisca_pratica.py --arquiteto, gerar_storyboards.py e
alinhar_prerequisitos.py (ver README.md).
"""
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from cenas_dados import AULAS as CENAS, PONTES  # noqa: E402

PASTA = AQUI.parent / 'roteiros'

AULAS = {
    1: 'Dinheiro, reserva e conta',
    14: 'Ler com calma e conferir',
}

P = {}

P['a01-p01'] = dict(
    objective='Reconhecer o dinheiro como uma medida comum para comparar e somar preços e proteger a reserva antes de testar se uma proposta cabe no orçamento.',
    voiceTags=['[warmly]', '[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Oi, eu sou a Helena. Neste curso, a gente vai decidir com números coisas que já são suas: o primeiro trabalho, a formatura, uma compra pela internet e o celular que trincou. Comigo está o Zappy. Eu faço a conta rápida, e você me pega no erro! Combinado, Zappy! Você vai prever antes de calcular, testar o que muda quando um dado muda e justificar a sua escolha. Primeiro você assiste, e depois é você quem testa no Faça você. Vamos começar?

O clube de fotografia da escola vai montar uma mostra no pátio, e Debinha ficou com as compras. Na gráfica, ela teve uma ideia ousada: pagar as impressões com uma das fotos da mostra. Será que a gráfica topou? O dono até gostou da foto, mas explicou que precisa pagar o papel, a tinta e a conta de luz, e nenhum fornecedor dele aceita foto como pagamento. É para isso que o dinheiro existe: em vez de procurar alguém que queira exatamente o que você tem, todo mundo aceita a mesma medida, o real. E, com tudo em reais, dá para somar, comparar e saber se cabe.

O caixa da mostra tem cento e oitenta reais. Antes de escolher qualquer coisa, o clube protege quarenta para a próxima mostra. Essa é a reserva, e ela sai primeiro, porque é um dinheiro que já tem destino. Sobram cento e quarenta para o pedido. As impressões custam oitenta e nove reais e cinquenta centavos, e com elas o pedido já ocupa boa parte desse espaço.

Falta o suporte para pendurar as fotos, e há duas propostas: um painel, por cinquenta reais, ou um varal, por trinta e dois. Arrisque um palpite antes da conta: sem mexer na reserva, quais suportes cabem no que sobrou, testando um de cada vez?''',
    resolvedExample='O grêmio tem R$ 150 e protege R$ 30 de reserva. Sobram R$ 120 para o pedido. Cordas de R$ 64,50 deixam R$ 55,50: um pedestal de R$ 48 cabe, e um de R$ 60 não cabe sem mexer na reserva.',
    takeaway='Com tudo na mesma medida, o real, dá para somar e comparar; a reserva sai antes da escolha.',
)

P['a01-p02'] = dict(
    title='O que já está na conta hoje?',
    objective='Calcular o saldo do dia só com o que já aconteceu, reconhecer o Pix como meio que move o dinheiro entre contas e separar do saldo o limite, que é crédito, e o que está agendado.',
    voiceTags=['[curious]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Dedé arrumou o primeiro trabalho: editar os vídeos da padaria do bairro para as redes sociais. No fim da semana, a dona mandou um Pix de cinquenta reais, e ele já tinha trinta na conta. Oitenta reais, sou praticamente um empresário! Ele se sentiu rico por uns cinco segundos. O Pix não cria dinheiro: ele só leva o dinheiro de uma conta para outra, da conta da padaria para a dele. Quem guarda a conta e registra cada movimento é o banco. Depois, Dedé pagou catorze reais no débito, e o débito tira na hora do que já está na conta. Trinta mais cinquenta, menos catorze: o saldo de hoje é sessenta e seis.

Só que o aplicativo mostra mais um número, bem grande: limite, cem reais. Dá para somar esse limite ao saldo? Não dá, porque esse dinheiro não é de Dedé. É um valor que o banco aceita emprestar, e o que for usado vira uma conta para pagar depois, muitas vezes com juros. Somar os dois daria uma falsa impressão de riqueza. E ainda tem a mensalidade do curso de edição, agendada para sexta: enquanto sexta não chega, ela está no plano, mas o dinheiro ainda não saiu.

Agora uma conta que começa o dia com noventa e cinco reais. Entra um Pix de sessenta e cinco, sai um débito de quarenta e dois, a tela mostra um limite de oitenta e há uma transferência de trinta marcada para amanhã. Antes de calcular, um palpite: o saldo de hoje passa de cem reais? E o que muda amanhã?''',
    resolvedExample='Uma conta tinha R$ 60, recebeu R$ 25 por Pix e pagou R$ 18 no débito: o saldo de hoje é R$ 67. O limite de R$ 200 fica fora, porque é crédito, e o boleto de R$ 15 agendado para segunda só sai na segunda.',
    takeaway='Saldo é o que já está na conta hoje; o Pix só move o dinheiro, o limite é crédito e o agendado ainda não saiu.',
)

P['a02-p01'] = dict(
    objective='Separar necessidade de uso, preferência e pressão comercial numa escolha de compra e reconhecer que a necessidade depende da situação.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Sabe quando aparece um anúncio com um relógio correndo e dá aquela vontade de comprar antes de pensar? Debinha passou por isso com o tênis de corrida. O dela rasgou na véspera da prova de atletismo da escola, e no mesmo dia surgiu um anúncio do modelo novo, numa cor que ela adorou, com o aviso: só hoje! Essa cor é perfeita, eu compro hoje mesmo! Ali tinha três coisas misturadas: um tênis para correr amanhã, uma cor preferida e um relógio apressando a decisão.

Separar essas três coisas ajuda a decidir. A necessidade de uso é o que trava o objetivo, e ela depende da situação: o mesmo tênis é urgente para quem vai correr amanhã e não é para quem tem outro inteiro. A preferência é legítima, só que pode esperar e entrar no plano com calma. E o relógio do anúncio é pressão comercial: ele fala do prazo da oferta, mas não prova que o preço é bom nem que a compra é urgente. Querer a cor nova é natural; ela só não precisa ser decidida no ritmo do relógio.

Agora duas equipes da turma recebem o mesmo anúncio de cabo, com um contador de dois minutos para o fim da oferta. A equipe L perdeu o único cabo e precisa gravar hoje. A equipe M tem um cabo funcionando, mas gostaria de um de outra cor. Antes de classificar qualquer coisa, um palpite: quem depende de conseguir um cabo hoje?''',
    resolvedExample='Na véspera da apresentação, o carregador do notebook da equipe queimou, e um anúncio de capa nova diz "só hoje". O carregador trava o objetivo, a capa nova é preferência e o "só hoje" é pressão comercial.',
    takeaway='Separe necessidade de uso, preferência e pressão; a necessidade depende da situação, e o relógio do anúncio não prova urgência.',
)

P['a02-p02'] = dict(
    objective='Calcular o resultado de um mês com as entradas e saídas do mesmo período, somar o saldo inicial para achar o saldo final e deixar fora o dinheiro prometido.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé resolveu descobrir para onde vai o que ele ganha editando vídeos para a padaria do bairro. Ele começou maio com vinte e cinco reais guardados. No mês, entraram sessenta das edições de vídeo e trinta de mesada. Saíram quarenta e cinco em lanches e saídas com os amigos e vinte e seis num fone novo. E a padaria já prometeu mais quarenta para junho.

Para entender o mês, ele separa duas contas. A primeira é o resultado de maio: as entradas menos as saídas do mesmo período. Noventa menos setenta e um dá dezenove, e esse é o quanto maio acrescentou. A segunda é o saldo final: o mês não começou do zero, então os vinte e cinco do começo entram agora, e o caixa de Dedé termina com quarenta e quatro. Os quarenta da padaria já são praticamente do Dedé! Calma, Zappy: e os quarenta prometidos? Ficam fora, porque são de junho e ainda não chegaram. Quando as saídas de um mês passam das entradas, o resultado fica negativo, e isso tem nome: déficit.

Agora o caixa do festival da turma. Abril começou com oitenta reais, que vieram de março. No mês, entraram duzentos e sessenta em bilhetes e noventa de apoio, saíram duzentos e dez de locação e cem de transporte, e há uma promessa de cinquenta ainda sem pagamento. Antes de montar o fechamento, um palpite: abril gerou sobra ou falta?''',
    resolvedExample='Junho começou com R$ 40. Entraram R$ 95 e saíram R$ 70: o resultado do mês é R$ 25, e o saldo final é R$ 65. Os R$ 20 prometidos para julho ficam fora de junho.',
    takeaway='Resultado do mês é entradas menos saídas do mesmo período; saldo final é o saldo inicial mais esse resultado. Prometido fica fora.',
)

P['a03-p01'] = dict(
    objective='Comparar ofertas pelo preço por unidade e pelo total da mesma quantidade, com a entrega somada uma vez por pedido.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''A turma vai fazer camisetas para a viagem de formatura, quarenta e oito ao todo, e Dedé ficou com a pesquisa de preço. A loja A vende um pacote com doze camisetas por noventa e seis reais. A loja B vende um pacote com oito por sessenta e oito. Com pacotes de tamanhos diferentes, a etiqueta sozinha engana. Qual parece mais barata?

Um jeito de comparar é achar o preço de cada camiseta: dividir o preço do pacote pelo número de peças. Em A, noventa e seis dividido por doze dá oito reais por camiseta. Em B, sessenta e oito dividido por oito dá oito e cinquenta. Mas quem compra uma camiseta só? Boa, Zappy: a turma não compra uma camiseta, compra quarenta e oito. Por isso, a comparação justa é montar a mesma quantidade nas duas lojas e ver quanto sai do caixa em cada pedido inteiro.

E aí aparece a letrinha embaixo do preço: a loja A cobra trinta reais de entrega por pedido, não importa quantos pacotes, e a B já entrega sem cobrar a mais. Antes de fazer a conta, arrisque: com a entrega incluída, qual pedido de quarenta e oito camisetas sai mais barato?''',
    resolvedExample='Para 30 cadernos, a loja X vende 10 por R$ 45 e cobra R$ 12 de entrega por pedido; a Y vende 6 por R$ 30, entregue. Em X, três pacotes custam R$ 135, mais R$ 12: R$ 147. Em Y, cinco pacotes custam R$ 150. A X sai R$ 3 mais barata.',
    takeaway='Compare a mesma quantidade e o total que sai do caixa, com a entrega somada uma vez por pedido.',
)

P['a03-p02'] = dict(
    objective='Calcular quanto falta para uma meta, conferir o saldo aporte a aporte para achar o prazo e reconhecer o efeito de um aporte menor nos saldos seguintes.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[thoughtful]', '[curious]'],
    script='''A tela do celular de Debinha trincou, e ela decidiu juntar para um aparelho de seiscentos reais. Já tem cento e cinquenta e consegue guardar oitenta no fim de cada mês, do dinheiro que ganha cuidando dos primos à tarde. Cuidar dos primos à tarde vai pagar esse celular. Cada depósito do plano se chama aporte. Antes de contar meses, ela descobre quanto falta: de cento e cinquenta até seiscentos, quatrocentos e cinquenta.

Quatrocentos e cinquenta divididos por oitenta dá cinco e mais um pedaço. Só que não existe meio aporte: o dinheiro só entra no fim de cada mês. Então ela confere o saldo depósito a depósito. Depois do quinto, tem quinhentos e cinquenta, e ainda faltam cinquenta. Depois do sexto, seiscentos e trinta: é aí que a meta fecha. E aqui o dinheiro parado não rende nada, então tudo o que cresce vem dos aportes.

Só que, no segundo mês, ela ganhou menos e guardou quarenta, e não oitenta. Essa diferença acontece uma vez, mas empurra todos os saldos seguintes, e no sexto mês ela chega a quinhentos e noventa. O que dá para fazer? Esperar mais um mês ou reforçar um depósito com dez a mais. Os dois funcionam, e a escolha depende de quando ela precisa do celular.

Agora o projeto da turma: a meta é de quinhentos reais, a equipe já tem cento e quarenta e cinco e guarda sessenta no fim de cada mês, sem rendimento. Antes de calcular, um palpite: quantos depósitos serão necessários para chegar à meta?''',
    resolvedExample='Meta de R$ 300, com R$ 90 guardados e aportes de R$ 50 por mês: faltam R$ 210. Depois de quatro aportes há R$ 290, ainda abaixo da meta; o quinto aporte fecha, com R$ 340.',
    takeaway='Primeiro o que falta; depois confira o saldo aporte a aporte, porque o dinheiro só entra na data combinada.',
)

P['a04-p01'] = dict(
    objective='Reconhecer a fração como uma relação com o total e representar a mesma parte como fração, número decimal e porcentagem, uma representação por vez.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A feira de ciências da escola recebeu seiscentos e quarenta reais de verba, e a comissão decidiu que três oitavos vão para o som. O resto fica com a iluminação. Três oitavos dá quantos reais, afinal? Calma, Zappy: repare que três oitavos não é um valor em reais: é uma relação, a parte do som em cada oito partes iguais da verba. Para virar reais, a fração precisa de um total.

A mesma parte pode aparecer de três jeitos, e vale ver os três num caso pequeno. Quando Dedé divide uma pizza em quatro pedaços iguais com os amigos e fica com um, ele ficou com um quarto, que é uma fração. Em número decimal, um dividido por quatro dá zero vírgula vinte e cinco. E em porcentagem, que é quanto seria em cada cem, isso vira vinte e cinco por cento. Fração, decimal e porcentagem dizem a mesma coisa; o valor em reais é que depende do tamanho do total.

Volte à feira. Antes de calcular, um palpite: a parte do som, três oitavos da verba, passa de trinta e cinco por cento do total?''',
    resolvedExample='Três quintos de R$ 250: cada quinto vale R$ 50, e três quintos, R$ 150. Em decimal, 3 dividido por 5 dá 0,6; em porcentagem, 60%.',
    takeaway='Fração, decimal e porcentagem descrevem a mesma relação; o valor em reais depende do total.',
)

P['a04-p02'] = dict(
    objective='Calcular um aumento e um desconto percentuais seguidos e explicar que a segunda porcentagem usa o preço novo como base.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''O ingresso da festa de formatura custava cinquenta reais, e a comissão avisou que ia subir vinte por cento. Vinte por cento de cinquenta são dez, e o ingresso foi para sessenta. Semanas depois, para vender o resto, anunciaram vinte por cento de desconto. Subiu vinte, desceu vinte: o preço volta para cinquenta?

Não volta, porque o desconto é calculado sobre o preço que está valendo agora, os sessenta, e não sobre os cinquenta do começo. Vinte por cento de sessenta são doze, e o ingresso fica por quarenta e oito. A porcentagem foi a mesma, mas a base mudou, e por isso o valor em reais também mudou. Ou seja, porcentagens seguidas não se cancelam nem se somam direto. Antes de calcular, vale perguntar sempre: por cento de quê?

Agora uma câmera de quatrocentos e oitenta reais ficou vinte e cinco por cento mais cara e, depois, ganhou vinte e cinco por cento de desconto sobre a etiqueta nova. As duas taxas parecem se anular. O preço final fica acima, igual ou abaixo dos quatrocentos e oitenta?''',
    resolvedExample='Um patinete de R$ 300 subiu 10% e foi a R$ 330. Depois, 10% de desconto sobre R$ 330 tiram R$ 33: o preço final é R$ 297, abaixo do preço do começo.',
    takeaway='Cada porcentagem tem a sua base: o desconto sai da etiqueta que está valendo.',
)

P['a05-p01'] = dict(
    objective='Distinguir capital, juros e montante e explicar que, nos juros simples, cada período é calculado sobre o capital do começo, com taxa e prazo na mesma unidade.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Sabe aqueles patinetes elétricos de aluguel? Você usa o patinete de outra pessoa por um tempo e paga por esse uso. Pegar dinheiro emprestado funciona parecido. O valor emprestado se chama capital, o aluguel do dinheiro se chama juros, e o total no fim, capital mais juros, se chama montante. Quem empresta cobra pelo tempo, e por isso a taxa sempre vem com uma unidade de tempo: ao mês, ao ano, por trimestre.

Numa simulação da turma, quinhentos reais rendem juros simples de dois por cento ao mês, por meio ano. Juros simples querem dizer que todo período a conta volta ao capital do começo, os quinhentos, e não ao total que já se juntou. Para achar dois por cento, dá para começar por um por cento: a centésima parte de quinhentos, cinco reais. Repare também nas unidades: antes de multiplicar qualquer coisa, a taxa e o prazo precisam falar a mesma língua. Se a taxa é ao mês, o prazo precisa estar em meses.

Antes de fazer a conta, um palpite: em meio ano, quanto essa simulação acumula só de juros?''',
    resolvedExample='R$ 800 a juros simples de 3% ao mês por quatro meses: 1% de 800 é R$ 8, então 3% são R$ 24 por mês. Em quatro meses, R$ 96 de juros, e o montante é R$ 896.',
    takeaway='Nos juros simples, cada período volta ao capital do começo; taxa e prazo precisam estar na mesma unidade.',
)

P['a05-p02'] = dict(
    objective='Comparar juros simples e compostos pela base de cada período e explicar a diferença como juros sobre juros.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Sabe quando um vídeo começa a circular? Quem assistiu compartilha, quem chegou depois também compartilha, e o número cresce cada vez mais rápido. Os juros compostos crescem de um jeito parecido: os juros de um período passam a render juros no período seguinte.

Imagine trezentos reais a vinte por cento por período, em dois caminhos. No primeiro período, os dois rendem sessenta e chegam a trezentos e sessenta. E no segundo, os dois caminhos somam o mesmo valor? Sessenta de novo nos dois, deu empate! Não, Zappy. Nos juros simples, a conta volta aos trezentos do começo: rende mais sessenta, e o total vai a quatrocentos e vinte. Nos juros compostos, a base passa a ser os trezentos e sessenta, e vinte por cento disso são setenta e dois: o total vai a quatrocentos e trinta e dois. Esses doze a mais são juros sobre juros, os juros que os primeiros sessenta renderam. E o mesmo mecanismo pesa do outro lado, numa dívida que fica parada sem pagamento.

Agora dois caminhos começam com quatrocentos reais, a dez por cento por período, durante dois períodos e sem aportes: um em juros simples e o outro em juros compostos. Antes de calcular, um palpite: de quanto será a diferença no fim, e de onde ela vem?''',
    resolvedExample='R$ 1.000 a 10% por dois períodos: nos juros simples, R$ 1.100 e depois R$ 1.200; nos compostos, R$ 1.100 e depois R$ 1.210. Os R$ 10 a mais são os juros sobre os primeiros R$ 100.',
    takeaway='Nos juros compostos, os juros de antes entram na base; a diferença para os simples são juros sobre juros.',
)

P['a06-p01'] = dict(
    objective='Separar a prestação em juros do mês e amortização e explicar por que só a amortização diminui a dívida.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Aos sábados, Dedé ajuda na oficina de bicicletas do tio, e o tio pediu uma força para entender o empréstimo que fez para comprar ferramentas. A dívida está em seiscentos reais, os juros são de três por cento ao mês sobre o que ainda se deve, e a prestação do mês é de cento e trinta e oito. Dedé fez a conta rápida: seiscentos menos cento e trinta e oito, a dívida cai para quatrocentos e sessenta e dois. Faz sentido?

Não faz, porque, se a prestação inteira saísse da dívida, os juros teriam sumido. A prestação tem duas partes. A primeira paga o aluguel do dinheiro naquele mês, os juros, calculados sobre o saldo devedor. Só o que sobra depois dos juros diminui a dívida, e essa parte se chama amortização. Ou seja, pagar a prestação em dia não quer dizer abater a prestação inteira. Por isso, numa compra a prazo, vale olhar o total de todas as prestações e o prazo, e não só se a parcela cabe no mês.

Agora pense no próximo saldo do tio, sem tarifas. Antes de fazer a conta, um palpite: depois dessa prestação, a dívida fica abaixo de quatrocentos e setenta reais?''',
    resolvedExample='Uma dívida de R$ 1.000 com juros de 2% ao mês e prestação de R$ 150: R$ 20 pagam os juros e R$ 130 amortizam. A dívida cai para R$ 870, e não para R$ 850.',
    takeaway='A prestação paga primeiro os juros do mês; só a amortização diminui a dívida.',
)

P['a06-p02'] = dict(
    objective='Atualizar uma cesta com um preço que subiu, comparar com uma verba que subiu menos e distinguir o preço isolado do índice de inflação.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Debinha gasta, por semana, cinquenta reais de ônibus e cinquenta de lanche, cem ao todo. Neste ano, a passagem subiu vinte por cento, e o lanche ficou igual. A boa notícia é que a mesada também subiu, cinco por cento. Mesada maior, agora vai sobrar dinheiro toda semana! Mas consegue comprar a mesma coisa?

Dá para conferir com calma. Vinte por cento de cinquenta são dez, então o ônibus foi a sessenta, e a semana inteira passou a custar cento e dez. A mesada subiu cinco por cento sobre cem e foi a cento e cinco. Repare que o aumento de vinte por cento vale só para o ônibus: aplicar essa taxa à semana inteira exageraria, porque o lanche não mudou. Mesmo assim, faltam cinco reais. Ela tem mais reais e compra menos, ou seja, perdeu poder de compra. Quando os preços em geral sobem, isso se chama inflação, e o IPCA é um índice que acompanha uma cesta bem ampla de compras das famílias, cada item com o seu peso. Por isso, a cesta de uma pessoa pode subir mais ou menos que essa média.

Agora a cesta da equipe: duzentos reais, com oitenta de transporte e cento e vinte de alimentação. O transporte sobe vinte e cinco por cento, a alimentação fica igual, e o orçamento sobe cinco por cento. Antes de calcular, um palpite: a verba nova cobre a mesma cesta?''',
    resolvedExample='Uma cesta de R$ 300 tem R$ 100 de luz e R$ 200 de comida. A luz sobe 30% e vai a R$ 130; a comida fica igual. A cesta vai a R$ 330, uma alta de 10%, e não de 30%.',
    takeaway='Poder de compra é o que o dinheiro compra; um preço isolado não mede a inflação, que o IPCA acompanha com uma cesta ampla.',
)

P['a07-p01'] = dict(
    objective='Reconhecer a Selic como taxa básica definida pelo Copom, distinguir pontos percentuais de variação relativa e ligar a taxa DI e o IPCA ao que cada um mede.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé estava rolando o celular quando apareceu uma manchete: o Copom subiu a Selic. O tio dele, o da oficina, comentou na hora que o empréstimo podia ficar mais caro. Mas o que é isso? A Selic é a taxa básica de juros da economia, uma espécie de ponteiro grande que puxa as outras taxas. Quem define a meta dessa taxa é o Copom, um comitê do Banco Central que se reúne de tempos em tempos. Ela influencia o crédito, mas não decide sozinha a taxa de cada empréstimo, que depende também do banco, do prazo e do risco. Nas notícias aparecem ainda a taxa DI, ligada ao CDI, que é a referência dos empréstimos entre os bancos, e o IPCA, que mede os preços.

Quando uma taxa muda, a mesma notícia pode ser contada de dois jeitos. Imagine uma taxa que foi de cinco para seis por cento. A diferença é de um ponto percentual: é só a distância entre os dois números. Mas, comparando com os cinco do começo, o aumento foi de um quinto, ou seja, vinte por cento. Por isso, antes de concluir, vale ler a unidade: a pergunta quer pontos percentuais ou o aumento em relação ao valor inicial?

Agora um boletim de exemplo, com dados do mesmo ano: a meta da Selic passou de oito para dez por cento ao ano, a taxa DI acumulou nove por cento, e o IPCA, quatro. Antes de ligar os números, um palpite: de quantos pontos percentuais foi a alta da meta?''',
    resolvedExample='Uma taxa foi de 6% para 9% ao ano: subiu 3 pontos percentuais. Em relação aos 6% do começo, subiu metade, ou 50%.',
    takeaway='Ponto percentual é a distância entre duas taxas; a alta relativa compara essa distância com o valor de antes.',
)

P['a07-p02'] = dict(
    objective='Somar só os bens e serviços finais e novos de um período, cada um uma vez, e reconhecer o que o total da produção não mostra.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Para a feira de ciências, o grupo de Dedé quer mostrar o que uma vila de exemplo produziu no ano. Lá, um sítio produziu leite, que a queijaria transformou em queijo. Uma professora deu aulas de violão. E alguém vendeu um celular usado, comprado anos antes. Tudo isso envolveu dinheiro, mas nem tudo é produção nova.

O PIB, o Produto Interno Bruto, soma o valor dos bens e serviços finais produzidos num lugar, durante um período. Final quer dizer o que chega pronto a quem usa. O leite de cinquenta reais virou queijo vendido por cento e cinquenta, e o preço do queijo já carrega o leite dentro dele: somar os dois contaria o leite duas vezes. As aulas de violão, de sessenta reais, são um serviço feito no período, então entram. Já o celular usado foi produzido antes, e revendê-lo não produz um celular novo. Somando só o que é final e novo, a vila produziu duzentos e dez.

Agora a ilha da atividade: frutas de oitenta reais viram sucos vendidos por duzentos e vinte, consertos novos valem cento e quarenta, e uma bicicleta usada é revendida por cento e vinte, sem comissão. Antes de somar, um palpite: qual é o valor final produzido? E, se esse total subir, o que ele ainda não conta sobre cada pessoa da ilha?''',
    resolvedExample='Numa cidade, trigo de R$ 30 vira pão vendido por R$ 90, e um eletricista faz consertos de R$ 50. Um carro usado é revendido por R$ 400. A produção final é R$ 140: o trigo já está no pão, e o carro foi produzido antes.',
    takeaway='O PIB soma os bens e serviços finais e novos do período, cada um uma vez; um total maior não diz quanto chegou a cada pessoa.',
)

P['a08-p01'] = dict(
    title='Rendimento ou dinheiro novo?',
    objective='Distinguir poupar de investir e separar, num extrato, o dinheiro movido por decisão (aporte e saque) do que a aplicação gerou (rendimento e taxa), deixando fora o prometido.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha é a tesoureira da viagem de formatura, e o dinheiro da turma fica numa aplicação. Ao abrir o extrato, ela levou um susto bom: o saldo estava bem maior que no mês anterior. A aplicação rendeu tudo isso? Antes de comemorar, vale lembrar a diferença entre duas palavras. Poupar é separar dinheiro agora para usar depois. Investir é escolher onde esse dinheiro fica, com uma regra de rendimento, um prazo e um risco. O saldo pode subir porque a aplicação rendeu, mas também porque alguém colocou dinheiro novo.

Por isso, Debinha separa o extrato em dois grupos. De um lado, o que a turma decidiu: um aporte, que é dinheiro novo colocado, e um saque, que é dinheiro tirado. Do outro, o que a aplicação fez sozinha: o rendimento, que entrou, e uma taxa, que saiu. O ganho da aplicação está só nesse segundo grupo. E uma linha prometendo um bônus no mês que vem fica fora, porque prometido ainda não é dinheiro.

O extrato começou em trezentos e vinte reais. Entraram um aporte de oitenta e um rendimento de dezesseis, saíram um saque de trinta e cinco e uma taxa de quatro, e há o bônus prometido de dez. Antes de montar o saldo, um palpite: sem contar aporte e saque, quanto a aplicação acrescentou de verdade?''',
    resolvedExample='Uma conta começou com R$ 200. Entraram um aporte de R$ 50 e R$ 6 de rendimento; saíram R$ 20 de saque e R$ 1 de taxa. O saldo foi a R$ 235, mas a aplicação acrescentou só R$ 5.',
    takeaway='Separe o que você colocou e tirou do que a aplicação rendeu, depois da taxa; prometido ainda não é dinheiro.',
)

P['a08-p02'] = dict(
    objective='Distinguir risco de crédito, de mercado e de liquidez em acontecimentos concretos e verificar a data em que o dinheiro fica disponível antes de comparar valores.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Dedé quer ir ao show da banda favorita, e o ingresso precisa ser pago até sexta. Ele tem dinheiro em três lugares, e cada um tem um problema diferente. Cinquenta reais estão com um amigo, que prometeu devolver e já esqueceu duas vezes. Uma camiseta de edição limitada pode ser vendida, mas ninguém sabe por quanto. E o resto está numa caixinha que só libera o dinheiro daqui a um mês. Eu vendo a camiseta e pronto, ingresso garantido! Qual desses lugares garante o ingresso até sexta?

Nenhum garante, e cada um por um motivo, que tem nome. Quando quem deve pode não pagar, como o amigo esquecido, é risco de crédito. Quando o valor depende de vender por um preço que ainda não se sabe, como a camiseta, é risco de mercado. E quando o dinheiro existe, mas não dá para tirar a tempo, nas condições de que você precisa, é risco de liquidez. Por isso, antes de comparar quanto cada opção paga, vale perguntar quando o dinheiro fica disponível. De pouco adianta um valor maior que chega depois do show.

Agora a turma precisa pagar o transporte no dia dezoito e quer receber a tempo, sem vender nada. A opção A libera quatrocentos e dez reais no dia dezessete, a B libera quatrocentos e vinte e cinco no dia vinte e um, e na C dá para vender antes, a um preço incerto. Antes de comparar os valores, um palpite: qual resgate previsto atende ao prazo?''',
    resolvedExample='Um pagamento vence no dia 10. A opção X libera R$ 300 no dia 8; a Y libera R$ 320 no dia 15. Só a X chega a tempo, mesmo pagando menos.',
    takeaway='Risco de crédito: quem deve pode não pagar. De mercado: o preço de venda pode cair. De liquidez: o dinheiro pode não sair a tempo.',
)

P['a09-p01'] = dict(
    objective='Reconhecer as regras prefixada, pós-fixada e híbrida pelo que já se conhece no começo e explicar que renda fixa não quer dizer risco zero.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A turma juntou dinheiro para a viagem e pediu a Debinha que comparasse onde deixá-lo até lá. Nas opções do banco aparece muito a expressão renda fixa. Parece que fixo é o valor que você vai receber, mas não é bem isso: em renda fixa, o que fica combinado desde o começo é a regra do rendimento. E saber a regra não garante receber, porque quem pegou o dinheiro, o emissor, também pode ter dificuldade para pagar.

Pense em três regras de exemplo. Na primeira, um título paga doze por cento ao ano, e esse número fica travado desde a contratação, como um cadeado: é a regra prefixada. Na segunda, ele paga noventa e cinco por cento do CDI, e o resultado acompanha essa referência, que muda ao longo do tempo, como um ponteiro: é a regra pós-fixada. Na terceira, paga a variação do IPCA mais cinco por cento ao ano, um pedaço travado e um pedaço que acompanha a inflação, cadeado e ponteiro juntos: é a regra híbrida. Nas duas últimas, parte do resultado só se conhece depois.

Agora três contratos para o mesmo período, sem custos: A paga nove por cento combinados na contratação, B acompanha cem por cento do CDI, e C combina o IPCA com quatro por cento. Antes de classificar, um palpite: em qual deles a taxa já é conhecida desde o início?''',
    resolvedExample='Um título paga 11% ao ano, travados na contratação: regra prefixada. Outro paga 100% do CDI: pós-fixada. Um terceiro paga o IPCA mais 6%: híbrida, porque só a parte fixa se conhece no começo.',
    takeaway='Em renda fixa, a regra é combinada no começo; isso não garante o pagamento nem o valor final.',
)

P['a09-p02'] = dict(
    title='Por cento de uma taxa',
    objective='Calcular uma porcentagem do CDI como porcentagem de uma taxa e comparar, na mesma unidade e no mesmo período, com uma taxa prefixada por estimativa proporcional.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Dedé viu um anúncio piscando: cento e vinte por cento do CDI! Com cento e vinte por cento, vou ficar milionário! Não é isso. O CDI é uma taxa de referência que muda com o tempo, e a porcentagem do anúncio vale sobre essa taxa. Se o CDI do período for cinco por cento ao ano, cento e vinte por cento dele são cinco mais um quinto de cinco: seis por cento ao ano. Ou seja, é uma porcentagem de uma taxa, e não do dinheiro.

Para comparar com outro título, os dois precisam estar na mesma unidade: taxa ao ano, no mesmo período. Um título que paga cinco e meio por cento prefixados fica nos cinco e meio, aconteça o que acontecer. O do anúncio, com o CDI em cinco, chega a seis. Essa conta proporcional é uma estimativa para comparar, sem custos nem impostos; o contrato real faz a conta com mais detalhe. E repare numa coisa: só um dos dois números depende do CDI.

Agora dois contratos para o mesmo período: A paga noventa por cento do CDI, e B, dez por cento prefixados. Use um CDI de doze por cento. Antes de calcular, um palpite: qual dos dois rende mais nessa estimativa?''',
    resolvedExample='Com o CDI em 6% ao ano, 110% do CDI rendem 6% mais um décimo de 6%: 6,6% ao ano. Um título de 6,5% prefixados rende um pouco menos nessa estimativa.',
    takeaway='Uma porcentagem do CDI é uma porcentagem de uma taxa; compare na mesma unidade e no mesmo período.',
)

P['a10-p01'] = dict(
    objective='Distinguir o hábito de poupar da poupança e reconhecer que o rendimento de cada depósito é creditado no aniversário, com a regra simplificada da atividade.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Poupar é uma ação: separar parte do dinheiro hoje para usar depois, e dá para fazer isso num cofrinho, numa conta ou num envelope. Poupança é outra coisa: é um produto do banco, com uma regra própria de rendimento. A avó de Dedé gosta da poupança, e ele resolveu entender como ela funciona.

Cada depósito na poupança tem uma data de aniversário: o mesmo dia do mês em que o dinheiro entrou. Se a avó depositou trezentos reais em quinze de agosto, o aniversário desse depósito é quinze de setembro, e é nessa data que o rendimento do ciclo é creditado. Nesta aula, a regra da poupança fica simples: uma parte chamada TR vale zero, e o adicional é de meio por cento ao mês. Meio por cento de trezentos é metade de um por cento: um real e cinquenta, que aparecem no extrato em quinze de setembro. E, quando quiser, a avó pode pedir o dinheiro de volta, em qualquer dia.

Agora um depósito único de oitocentos reais, feito em dez de abril, com a mesma regra: TR igual a zero e meio por cento ao mês. O aniversário é dez de maio. Antes de calcular, um palpite: quanto rende o ciclo completo?''',
    resolvedExample='Um depósito de R$ 600 feito em 3 de março tem aniversário em 3 de abril. Com TR zero e 0,5% ao mês, ele rende R$ 3 no ciclo, creditados no aniversário.',
    takeaway='Poupar é a ação; poupança é o produto. O rendimento de cada depósito é creditado no aniversário.',
)

P['a10-p02'] = dict(
    title='Emprestar ao governo',
    objective='Reconhecer o título público como um empréstimo ao governo e comparar planos de pagamentos mensais pela duração e pelo valor de cada parcela, separadamente.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Quando o governo precisa de dinheiro para pagar escolas, postos de saúde e estradas, ele também pega emprestado, e uma das formas é vender títulos públicos. Quem compra um título está emprestando ao governo, que promete devolver com rendimento, segundo uma regra combinada. O banco ou a corretora só fazem a ponte. E quem precisa vender um título antes do vencimento recebe o preço do dia, que pode ser menor que o esperado.

Alguns títulos foram pensados para um objetivo, como o Educa mais, para pagar estudos, e o Renda mais, para a aposentadoria. Eles não pagam tudo de uma vez: depois de um tempo guardando, pagam uma quantia todo mês, por alguns anos, e cada pagamento devolve um pedaço do dinheiro e um pedaço do rendimento. Não é renda para sempre. E aqui mora uma pegadinha. Imagine um plano que paga cinquenta reais por mês durante três anos e outro que paga duzentos por mês durante um ano. O primeiro tem trinta e seis pagamentos, e o segundo, só doze. Trinta e seis pagamentos ganham de doze, óbvio! Calma, Zappy: mais pagamentos querem dizer mais dinheiro? Não: três anos de cinquenta somam mil e oitocentos, e um ano de duzentos soma dois mil e quatrocentos. Duração e valor de cada parcela são perguntas diferentes.

Agora um modelo com os dois títulos, começando no mesmo mês: o Educa mais paga por cinco anos, e o Renda mais, por vinte anos, cada parcela valendo duzentos reais em poder de compra constante. Antes de contar, um palpite: quantas parcelas a mais tem o Renda mais?''',
    resolvedExample='Um plano paga R$ 40 por mês durante dois anos: 24 pagamentos, R$ 960. Outro paga R$ 120 por mês durante um ano: 12 pagamentos, R$ 1.440. Mais pagamentos não quer dizer soma maior.',
    takeaway='Título público é um empréstimo ao governo; a duração e o valor de cada parcela são perguntas diferentes.',
)

P['a11-p01'] = dict(
    objective='Seguir o dinheiro até o emissor de cada papel e distinguir quem é credor, num título de dívida, de quem é sócio, numa ação.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A avó de Debinha abriu o aplicativo do banco e se assustou com tanta sigla: CDB, LCI, debênture, ação. E fez a pergunta que importa: afinal, com quem fica o meu dinheiro? É a pergunta certa. O aplicativo é só a vitrine, e ele pode mostrar produtos de empresas diferentes. O que decide é seguir a seta do dinheiro até quem emitiu o papel, o emissor.

Quando a avó compra um CDB, ela empresta dinheiro ao banco que o emitiu, e o banco fica devendo a ela: ela é credora. Quando compra uma debênture de uma fábrica de bicicletas, empresta à fábrica, e de novo é credora, agora de uma empresa. Já quando compra uma ação dessa mesma fábrica, ela não empresta nada: vira dona de um pedacinho da empresa, como uma fatia de pizza. É sócia, participa do resultado, bom ou ruim, e ninguém promete devolver o valor. Credor recebe o que foi combinado, se o devedor pagar; sócio divide o que acontecer com a empresa.

Agora quatro papéis no mesmo aplicativo: um banco emite uma LCI, uma cooperativa capta dinheiro com um RDC, e uma empresa emite debêntures e ações. Antes de ligar cada papel a quem o emitiu, um palpite: em quantos desses papéis o titular é credor do emissor?''',
    resolvedExample='Quem compra um CDB empresta ao banco emissor e é credor. Quem compra uma debênture empresta à empresa e também é credor. Quem compra uma ação vira sócio e participa do resultado, sem promessa de devolução.',
    takeaway='Siga a seta do dinheiro até o emissor: o credor recebe o combinado, se o devedor pagar; o sócio divide o resultado.',
)

P['a11-p02'] = dict(
    objective='Reconhecer que o FGC cobre alguns produtos até um limite por pessoa em cada instituição ou grupo e aplicar esse limite a depósitos de um mesmo grupo.',
    voiceTags=['[thoughtful]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Muita gente acha que, se o banco quebrar, todo dinheiro aplicado ali está protegido. Eu também acho, o banco devolve tudo! Não é bem assim, Zappy. Existe uma proteção chamada FGC, o Fundo Garantidor de Créditos, que funciona como um escudo, mas um escudo com régua: ele cobre alguns produtos, como poupança, CDB e RDB, e só até um limite. Ações, cotas de fundos e debêntures ficam fora, mesmo quando aparecem no aplicativo do banco.

O limite, no caso que a gente vai usar, é de duzentos e cinquenta mil reais por pessoa em cada instituição ou grupo de bancos, o chamado conglomerado, já contando os juros. Grupo é o detalhe que mais engana. Imagine que os bancos Aurora e Brisa são do mesmo grupo. Uma pessoa com duzentos mil no Aurora e cem mil no Brisa tem trezentos mil no grupo, e só duzentos e cinquenta mil cabem embaixo do escudo: cinquenta mil ficam fora. Se o Brisa fosse de outro grupo, cada depósito teria o seu próprio limite. Ou seja, o escudo é medido por pessoa e por grupo.

Agora um titular com um CDB de cento e oitenta e cinco mil reais e um RDB de noventa e cinco mil, já com juros, em dois bancos do mesmo conglomerado, os dois elegíveis. Antes de montar a conta, um palpite: quanto passa desse limite?''',
    resolvedExample='Com limite de R$ 250 mil por pessoa e grupo, quem tem R$ 150 mil e R$ 60 mil em dois bancos do mesmo grupo soma R$ 210 mil e fica dentro do limite.',
    takeaway='O FGC cobre alguns produtos, até um limite por pessoa em cada instituição ou grupo; ações, fundos e debêntures ficam fora.',
)

P['a12-p01'] = dict(
    objective='Reconhecer a ação como participação sujeita a oscilação e calcular o resultado só com o dinheiro que passou de mão: compra, venda, dividendos e custos.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Na aula de matemática, a turma de Dedé fez uma simulação: cada grupo comprava uma ação de uma empresa de exemplo e acompanhava o resultado. Comprar uma ação é virar sócio de um pedacinho da empresa. O preço sobe e desce todos os dias, e a empresa pode dividir parte do lucro com os sócios, os dividendos, mas nada disso é garantido.

O grupo de Dedé comprou uma ação de uma empresa de patinetes por cinquenta reais. Num dia de sol, a cotação chegou a setenta. Setenta na tela, a gente já lucrou vinte reais! Ganhou? Não, porque ninguém vendeu naquele dia: cotação que não virou venda é só um preço na tela. O grupo vendeu depois, por cinquenta e seis, recebeu dois de dividendos e pagou um real de custos. Então o resultado conta só o dinheiro que passou de mão: saíram cinquenta, voltaram cinquenta e seis e mais dois, e saiu um de custo. Foram sete reais de ganho.

Agora outra operação: uma ação comprada por cento e vinte reais e vendida por cento e catorze, com nove de dividendos, dois de custos e uma cotação máxima de cento e trinta e um no meio do caminho. Antes de registrar o caixa, um palpite: no fim, foi ganho ou perda, e de quanto?''',
    resolvedExample='Uma ação comprada por R$ 40 e vendida por R$ 38, com R$ 3 de dividendos e R$ 1 de custos, dá resultado zero. A cotação de R$ 50 no meio do caminho não conta, porque ninguém vendeu nela.',
    takeaway='Conte só o dinheiro que passou de mão; cotação sem venda não é dinheiro, e dividendo não é garantido.',
)

P['a12-p02'] = dict(
    objective='Distinguir a bolsa, lugar de negociação, do índice, que resume um grupo de ações, passar cada mudança para reais antes de juntar porcentagens e reconhecer o ETF e o FII como fundos.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Onde as pessoas compram e vendem ações? Num lugar parecido com uma feira gigante, só que organizado por computadores, em que quem quer vender encontra quem quer comprar. Esse lugar é a bolsa de valores, e no Brasil ela se chama B3. Nas notícias aparece também o Ibovespa, que não é lugar nenhum: é um índice, um número que resume como foi um grupo grande de ações, como o placar de um campeonato.

E esse placar tem um detalhe que engana: nem toda ação pesa igual. Imagine um índice de exemplo com duas empresas. Na Gigante estão novecentos reais, e ela sobe dois por cento, dezoito reais. Na Pequena estão cem, e ela cai dez por cento, dez reais. Sobe dois, cai dez, então o grupo caiu oito por cento! Calma, Zappy: a queda foi maior em porcentagem, só que sobre uma base pequena, e o grupo termina com oito reais a mais. Por isso, antes de juntar porcentagens, vale passar cada mudança para reais. Na bolsa também há fundos, cestas que juntam vários investimentos: o ETF tenta acompanhar um índice, e o FII junta imóveis, como prédios e galpões, e paga conforme os aluguéis. Nenhum desses nomes é promessa de ganho.

Agora uma carteira de exemplo com trezentos reais na ação A e cem na ação B. A sobe dez por cento, e B cai vinte por cento. Antes de calcular, um palpite: a carteira termina em alta, em queda ou sem variação?''',
    resolvedExample='Num índice de exemplo, R$ 500 numa ação que sobe 4% somam R$ 20; R$ 100 noutra que cai 15% tiram R$ 15. O grupo sobe R$ 5, mesmo com a queda maior em porcentagem.',
    takeaway='A B3 é o lugar; o Ibovespa é o placar de um grupo de ações. Antes de juntar porcentagens, passe cada mudança para reais.',
)

P['a13-p01'] = dict(
    objective='Distinguir saldo bruto, líquido e real e verificar ganho de poder de compra comparando quantas cestas o saldo líquido compra antes e depois.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha deixou duzentos reais aplicados por um ano, o dinheiro que ganhou cuidando dos primos. O extrato mostrou duzentos e trinta: esse é o saldo bruto, antes dos custos. Descontados seis reais de taxas, ficaram duzentos e vinte e quatro, o saldo líquido, que é dela de verdade. Mas ela não guardou dinheiro por guardar: queria um fone que, um ano antes, custava exatamente duzentos. E o fone, agora, custa duzentos e dezesseis. Com duzentos e vinte e quatro, o fone novo é meu! Ela ganhou ou não ganhou?

Depende do que a gente mede. Em reais, o saldo líquido cresceu doze por cento, e o preço do fone subiu oito. Para saber se ela ganhou poder de compra, a pergunta é quantos fones o dinheiro compra agora. Antes, comprava exatamente um. Agora, duzentos e vinte e quatro divididos por duzentos e dezesseis dá um pouco mais que um: um fone inteiro e uns três vírgula sete por cento de outro. Esse é o ganho real. Repare que ele não é doze menos oito, quatro: subtrair as taxas dá só uma aproximação, porque o preço novo também mudou a base da comparação.

Agora quinhentos reais viraram quinhentos e sessenta antes de dez reais de custos. No mesmo período, uma cesta que custava quinhentos passou a custar quinhentos e vinte e cinco. Antes de calcular, um palpite: o ganho líquido supera a alta da cesta?''',
    resolvedExample='R$ 1.000 viraram R$ 1.090 depois dos custos, e uma cesta de R$ 1.000 passou a R$ 1.040. O dinheiro compra 1.090 dividido por 1.040, cerca de 1,048 cesta: um ganho real de uns 4,8%, e não 9 menos 4.',
    takeaway='Ganho real é ganho em poder de compra: compare quantas cestas o saldo líquido compra antes e depois.',
)

P['a13-p02'] = dict(
    objective='Levar valores de datas diferentes a uma data comum, multiplicando pelo fator para avançar e dividindo para voltar, antes de comparar.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A dona da padaria fez uma proposta a Dedé: pelas edições de vídeo do mês, ele pode receber cem reais agora ou cento e oito daqui a um ano. Cento e oito é mais que cem, então a resposta parece fácil. E se os cem de hoje ficarem aplicados até lá? Boa, Zappy: dinheiro em datas diferentes não se compara direto, porque o dinheiro de hoje pode render até lá.

Por isso, primeiro escolha uma data comum. Imagine que Dedé consiga aplicar o dinheiro a quatro por cento ao ano, sem custos nem risco, só para a conta. Levando os cem de hoje para o fim do ano, quatro por cento de cem são quatro, e eles viram cento e quatro. Na mesma data, cento e oito ganha de cento e quatro, então, nesse modelo, esperar vale mais. Dá para fazer a conta ao contrário também: trazer os cento e oito para hoje, dividindo por um vírgula zero quatro, o que dá cerca de cento e três e oitenta e cinco, ainda mais que cem. Avançar no tempo é multiplicar pelo fator; voltar é dividir por ele.

Agora a escolha é entre receber quatrocentos reais agora ou quatrocentos e cinquenta daqui a um ano, podendo aplicar a dez por cento ao ano, sem risco, custos ou tributos. Antes de calcular, um palpite: qual recebimento vale mais no fim do ano?''',
    resolvedExample='R$ 200 agora ou R$ 212 em um ano, podendo aplicar a 5%: os R$ 200 viram R$ 210 no fim do ano, menos que R$ 212. Nesse modelo, esperar vale mais.',
    takeaway='Para comparar valores em datas diferentes, leve todos à mesma data: avançar multiplica pelo fator, voltar divide.',
)

P['a14-p01'] = dict(
    objective='Comparar ofertas pelo total confirmado, com frete e só o desconto oficial, deixar fora a promessa que pede código e não compartilhar código nem senha.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha está procurando uma mochila para a viagem de formatura e achou o mesmo modelo em duas lojas pela internet. A loja A cobra duzentos e cinquenta reais, mais vinte e quatro de frete, e oferece um cupom oficial de trinta, que aparece no próprio site. A loja B cobra duzentos e quarenta e nove, com a entrega incluída. E, no meio da pesquisa, chega uma mensagem: mande o código que chegou no seu celular e ganhe mais quarenta reais de desconto! Desconto em troca de código está com cara de golpe.

Primeiro, a mensagem. Código e senha não se mandam para ninguém, nem um pedacinho deles, porque eles abrem a sua conta. Uma promessa que pede código fica fora da comparação. O certo é fechar a mensagem e, se quiser conferir a promoção, ir por conta própria ao canal oficial da loja e chamar um adulto de confiança. Depois, a conta. Comparar bem é comparar o mesmo produto, nas mesmas condições: o preço com o frete, menos só o desconto confirmado e válido, aplicado uma vez. Vale olhar também o prazo, a devolução e se a loja é identificável. Uma contagem regressiva ou uma mensagem apressada não substituem nenhum desses dados.

Com os dados confirmados das duas lojas, antes de fazer a conta, um palpite: qual total é menor?''',
    resolvedExample='Uma loja cobra R$ 120 mais R$ 15 de frete, com cupom oficial de R$ 10: total de R$ 125. Outra cobra R$ 128, entregue. A primeira sai R$ 3 mais barata, e nenhum código é enviado.',
    takeaway='Compare o total confirmado, com frete e só o desconto oficial; código e senha não se mandam para ninguém.',
)

P['a14-p02'] = dict(
    objective='Reescrever a pergunta com a unidade da resposta, separar os dados que ela pede, estimar e conferir o resultado por outro caminho.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Numa prova, às vezes a gente erra uma questão que sabia resolver só porque respondeu outra pergunta. Olha este caso: a assinatura de música de Dedé custa vinte e um reais por mês, e a questão pergunta quanto ele gasta no semestre. As alternativas trazem vinte e um, cento e vinte e seis e duzentos e cinquenta e dois. Vinte e um, que é o preço da assinatura! Calma, Zappy: todas parecem contas certas. Qual delas responde a esta pergunta?

Um jeito seguro é reescrever a pergunta com a unidade da resposta: quero reais, por semestre. Semestre são seis meses, então seis vezes vinte e um, cento e vinte e seis. Vinte e um é a conta certa de um mês, e duzentos e cinquenta e dois, a de um ano: contas certas na unidade errada. Por isso, vale seguir quatro passos: ler a pergunta com calma, achar a palavra que decide e a unidade, separar só os dados que ela pede e, no fim, conferir por outro caminho. Aqui, por exemplo, dá para conferir ao contrário: cento e vinte e seis dividido por seis volta aos vinte e um de cada mês.

Agora uma questão de prova: uma equipe recebeu setecentos e cinquenta reais emprestados e devolveu oitocentos e quarenta, num pagamento único, quatro meses depois, em juros simples e sem outras cobranças. A questão pede a taxa total do período. Antes de calcular, estime: essa taxa passa de dez por cento?''',
    resolvedExample='Alguém pegou R$ 400 e devolveu R$ 460 depois de três meses, em juros simples. Os juros foram R$ 60, ou 15% no período todo; por mês, 5%. Conferindo: 5% de 400 são R$ 20, e três meses dão R$ 60.',
    takeaway='Antes de calcular, ache a palavra que decide e a unidade da resposta; no fim, confira por outro caminho.',
)

# Faça você: só texto, mesmas cenas, números, opções e respostas. As dicas (hints) aparecem quando a criança pede e
# se repetem no "ajuste" (dica 1), na "variacao" (dica 2) e no "tente" (dica 3), por isso cada troca vale para todos.
FV_TROCAS = {
    1: [('Compare as duas sobras com R$ 55.',
         'Com a reserva maior, quanto fica livre para gastar? Faça a conta com cada suporte.')],
    2: [('O limite é crédito. Uma ordem futura ainda não saiu.',
         'Pergunte de cada linha: o dinheiro já se mexeu hoje? Ele é mesmo da conta?'),
        ('Retire R$ 30 apenas uma vez, quando a ordem for executada.',
         'O que acontece amanhã com a ordem marcada? Parta do saldo de hoje.'),
        ('Identifique quem guarda o dinheiro e por qual meio ele se move.',
         'Confira cada frase com o extrato: o que é da conta, o que é empréstimo e o que só transfere?')],
    3: [('Compare a tarefa que fica bloqueada com a vantagem estética.',
         'Pergunte de cada fato: o que acontece com a gravação de hoje se ele não for atendido?'),
        ('Pergunte se gravar exige ter a propriedade do cabo.',
         'Com o cabo emprestado, o que ainda impede a gravação de hoje?'),
        ('Compare a tarefa urgente com a necessidade de ser dono do equipamento.',
         'Volte ao objetivo de hoje: do que L precisa para gravar?')],
    4: [('Marque o que entrou ou saiu. Mantenha a promessa fora do caixa.',
         'Pergunte de cada linha: o dinheiro já entrou ou saiu do caixa?'),
        ('Retire o apoio e mantenha os R$ 80 iniciais.',
         'Sem o apoio, refaça o resultado de abril. O saldo final usa só ele?'),
        ('Separe o saldo que veio de março do resultado gerado em abril.',
         'Compare as duas contas: o que abril gerou e o que havia no caixa no fim.')],
    5: [('Faça quatro pacotes de A e seis de B. Some o frete uma vez.',
         'Quantos pacotes de cada loja fazem 48 camisetas? Veja como cada loja cobra a entrega.'),
        ('Compare a diferença entre os custos sem frete com a entrega de A.',
         'Com o frete novo, monte de novo o total de A e compare com o de B.'),
        ('Para A vencer, o frete precisa deixar o custo total abaixo do de B. Empate não basta.',
         'Releia a pergunta: ela pede o empate ou que A fique mais barata?')],
    6: [('Some ao saldo inicial cinco depósitos e depois mais um.',
         'Comece pelo que falta. Depois acompanhe o saldo depósito a depósito.'),
        ('A diferença de R$ 20 ocorre uma vez. Confira o saldo do sexto mês.',
         'O depósito menor muda só aquele mês ou também os saldos seguintes?'),
        ('Compare o saldo do sexto mês com a meta. A equipe recebe juros?',
         'Que dado do quadro mostra se a meta foi atingida no sexto mês?')],
    7: [('Divida o total por oito, tome três partes e reserve as outras cinco.',
         'Quanto vale uma das oito partes? Para a porcentagem, pense em quanto seria em cada cem.'),
        ('A mesma fração passa a incidir sobre R$ 512.',
         'Primeiro ache o novo total. A fração do som continua a mesma?'),
        ('Se o total perde um quinto, observe o que acontece com cada uma das oito partes.',
         'Compare a parte do som antes e depois: em que proporção ela mudou?')],
    8: [('Calcule o desconto sobre o preço aumentado.',
         'Antes de calcular o desconto, confira qual preço está na etiqueta naquele momento.'),
        ('Compare R$ 120 com o valor depois do aumento.',
         'Faça a conta dos 20% sobre a etiqueta que está valendo e compare com o preço do começo.')],
    9: [('Meio ano tem seis meses. O capital de referência continua o mesmo.',
         'Quantos meses cabem no prazo? Em juros simples, sobre qual valor cada mês é calculado?'),
        ('Conte quantos trimestres completos cabem no prazo.',
         'Com a taxa por trimestre, em que unidade o prazo precisa ser contado?'),
        ('Compare quantos meses e quantos trimestres cabem no mesmo intervalo.',
         'Volte ao capital e à taxa: eles mudaram? Então o que mudou na conta?')],
    10: [('O plano composto usa o primeiro saldo como nova base.',
          'Em cada caminho, ache a base do segundo período antes de somar.'),
         ('Calcule um décimo do saldo composto ao fim do segundo período.',
          'No terceiro período, qual é a base do plano composto?'),
         ('Separe o juro sobre o capital inicial do juro sobre o que já foi acumulado.',
          'De onde vem cada parte dos juros do terceiro período?')],
    11: [('Primeiro pague os juros. O restante da prestação reduz a dívida.',
          'Ache primeiro os juros do mês sobre o saldo. Que parte da prestação sobra depois deles?'),
         ('Retire juros e tarifa da prestação antes de abater o principal.',
          'A tarifa sai de dentro da mesma prestação. O que muda na parte que abate a dívida?'),
         ('Divida o pagamento entre juros, tarifa e redução do principal.',
          'Compare as partes da prestação nos dois casos: qual delas encolheu?')],
    12: [('Aplique os 25% só ao transporte e os 5% à verba inteira.',
          'Quais preços mudaram? E sobre qual valor cada porcentagem é calculada?'),
         ('Compare a nova cesta de R$ 208 com a verba atualizada.',
          'Refaça a cesta com a alimentação mais barata e compare com a verba nova.'),
         ('Diferencie o peso do transporte na cesta da equipe e seu peso num índice nacional.',
          'Pense em quem um índice como o IPCA acompanha: só a equipe?')],
    13: [('Divida a diferença pela taxa inicial de 8%.',
          'A alta relativa compara a mudança com qual valor: o de antes ou o de depois?')],
    14: [('O valor das frutas já está nos sucos. A bicicleta já existia.',
          'Pergunte de cada linha: foi produzido agora? Já está dentro de outro produto?'),
         ('Inclua apenas o novo serviço relacionado à bicicleta.',
          'A bicicleta continua usada. O que a revenda produziu de novo neste período?'),
         ('Investigue se o total produzido informa quanto cada pessoa recebeu.',
          'Volte à pergunta: o que você precisaria saber sobre cada pessoa?')],
    15: [('Inclua as entradas e saídas efetivas, inclusive a taxa.',
          'Pergunte de cada linha: o dinheiro já entrou ou saiu da conta?'),
         ('O novo aporte acrescenta R$ 20 à conta anterior.',
          'Só o aporte mudou. O que acontece com o saldo final?'),
         ('Separe o que a pessoa depositou do que a aplicação gerou depois da taxa.',
          'O aporte veio da aplicação ou da própria turma?')],
    16: [('Confira quais alternativas cumprem o prazo antes de comparar seus valores.',
          'O que a mudança de data fez com a lista de opções possíveis?')],
    17: [('A paga 9% prefixados', 'A paga 9% combinados na contratação'),
         ('Uma regra híbrida combina um índice variável e uma taxa fixa.',
          'Para cada contrato, pergunte: o número final já é conhecido hoje, depende de uma referência ou mistura as duas coisas?'),
         ('Compare 100% da referência com 9% sobre o mesmo capital.',
          'Com o CDI em 8%, quanto rende B? Compare com a taxa de A.'),
         ('Procure a informação que ainda falta para calcular o contrato híbrido.',
          'Com os dados do quadro, qual contrato você ainda não consegue calcular?')],
    18: [('Calcule nove décimos de 12%. Depois subtraia a taxa de B.',
          'Comece pela taxa de referência do período e compare com a taxa fixa de B.'),
         ('Use 0,9 vezes a nova referência. A taxa de B é fixa.',
          'Só o CDI mudou. Refaça A e veja se B se mexe.'),
         ('Compare as duas classificações. Qual regra depende da referência variável?',
          'O que mudou entre os dois cenários, e qual contrato reagiu a essa mudança?')],
    19: [('Meio por cento corresponde a cinco milésimos.',
          'Meio por cento é metade de 1%. Como fica isso em número decimal?'),
         ('Localize a data em que é possível sacar e a data em que os juros são creditados.',
          'Pense no que aconteceu em 9 de maio e no que só aconteceria em 10 de maio.')],
    20: [('Use doze parcelas por ano.',
          'Quantos meses tem cada ano? Conte as parcelas de cada plano.'),
         ('Compare 240 vezes R$ 50 com 60 vezes R$ 200.',
          'Com a parcela nova, refaça a soma do plano mais longo e compare.'),
         ('Compare o número de meses e o tamanho das parcelas, mesmo quando as somas coincidem.',
          'Uma soma igual diz quando e quanto se recebe em cada mês?')],
    21: [('A troca elimina uma dívida da lista e acrescenta participação.',
          'Depois da troca, a debênture ainda existe? O que entrou no lugar dela?')],
    22: [('Some antes de comparar com R$ 250 mil.',
          'Veja se os dois bancos são do mesmo grupo antes de aplicar o limite.'),
         ('Teste cada quantia separadamente contra o limite por grupo.',
          'Em grupos diferentes, cada depósito tem o seu limite? Compare.'),
         ('Aplique o limite uma vez ao grupo.', 'Some os depósitos e separe o que fica dentro e acima do limite.')],
    23: [('Inclua custos e dividendos. A máxima não foi preço de venda.',
          'Pense no dinheiro que saiu e no que voltou de verdade para quem comprou.'),
         ('Reduza em R$ 4 apenas a entrada dos dividendos.',
          'Só os dividendos mudaram. Refaça o caixa com o valor novo.'),
         ('Calcule o valor que compensa tanto a diferença de preço quanto os custos.',
          'Para não perder nada, o dividendo precisa cobrir o quê?')],
    24: [('Calcule 10% e 20% sobre R$ 200. Um ganho e uma perda.',
          'Com R$ 200 em cada uma, quanto cada posição ganha ou perde em reais?'),
         ('Compare a distribuição inicial do capital nos dois cenários.',
          'As porcentagens mudaram de um cenário para o outro? Então o que mudou?')],
    25: [('Divida o fator do saldo líquido pelo fator dos preços e retire 1.',
          'Ligue cada número ao que ele mede.'),
         ('Compare R$ 550 com R$ 525. A base do ganho real é o preço novo da cesta.',
          'Primeiro, quanto sobrou depois dos custos? Depois compare esse crescimento com a alta da cesta.')],
    26: [('Para avançar um ano multiplique por 1,10. Para voltar divida pelo mesmo fator.',
          'Leve os dois valores para a mesma data antes de comparar. Onde R$ 400 chegam em um ano a 10%?'),
         ('Leve R$ 400 ao fim do ano com fator 1,15.',
          'Com a taxa nova, onde os R$ 400 chegam no fim do ano?'),
         ('Compare o que R$ 400 geram em cada taxa com o mesmo pagamento futuro.',
          'Qual dos valores do quadro mudou quando a taxa mudou?')],
    27: [('Some produto e entrega sem o cupom. Ignore a promessa da mensagem.',
          'Sem o cupom, refaça o total de A e compare com o de B.')],
    28: [('Divida o acréscimo pelo valor recebido no início.',
          'Quanto foi só de juros? Compare esse valor com o que foi emprestado.'),
         ('Distribua a taxa total igualmente pelos quatro meses no regime indicado.',
          'Em juros simples, os meses rendem igual. O que isso diz sobre a taxa de cada mês?'),
         ('Parta da taxa mensal e reconstrua o pagamento ao fim dos quatro meses.',
          'Volte ao caso: a taxa que você achou leva de R$ 750 a R$ 840?')],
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
            if parte is aula['parts'][1]:
                novo['script'] += '\n\n' + PONTES[n-1]
                novo['voiceTags'] = [*novo['voiceTags'], '[upbeat, encouraging voice]']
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
