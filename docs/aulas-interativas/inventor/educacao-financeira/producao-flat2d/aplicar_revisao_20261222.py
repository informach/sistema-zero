"""Registro da revisão de 22/12/2026 da Educação financeira do Inventor (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o exemplo resolvido e a ideia para
guardar da apostila (resolvedExample e takeaway) e a mediação de cada parte, os títulos das aulas e a apresentadora
Helena. O Na tela (screenDirection) é montado a partir das linhas de cena de cenas_dados.py, as mesmas dos
storyboards, para que os dois nunca se contradigam. Em roteiros/faca-voce.json, troca só os textos do Zappy que
davam a resposta antes da hora, sem mudar cenas, números, opções nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa inventor, faisca_pratica.py --inventor, gerar_storyboards.py e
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
K = 'olitef-inventor-fundamentos-'

AULAS = {
    1: 'Dinheiro, reserva e saldo',
    7: 'Notícias da economia',
    11: 'Quem deve e quem protege',
    12: 'Ser sócio e a bolsa',
    13: 'Ler com calma e conferir',
}

P = {}

P['a01-p01'] = dict(
    objective='Reconhecer o dinheiro como uma medida comum para comparar e somar preços, proteger a reserva antes de escolher e somar valores com centavos.',
    voiceTags=['[warmly]', '[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Oi, eu sou a Helena. Neste curso, a gente vai pensar com números em situações que vamos simular juntos. Tem lanche, compra pela internet e até o caixa de um clube. Comigo está o Zappy. Eu dou o palpite, e você confere a conta! Combinado, Zappy! Você vai prever antes de calcular, comparar opções pelo total e explicar por que a conta fecha. Primeiro você assiste, e depois é você quem testa no Faça você. Vamos começar?

O clube de criação da escola resolveu lançar um fanzine, uma revista feita à mão. Na papelaria, Dedé teve uma ideia ousada: pagar o papel com uma ilustração dele. Será que o dono aceitou? Ele achou o desenho bonito, mas explicou que precisava de dinheiro para pagar quem fornece o papel. É para isso que o dinheiro existe: em vez de procurar alguém que queira exatamente o que você tem, todo mundo aceita a mesma medida, o real, e aí dá para comparar e somar qualquer preço.

O caixa do clube tem cento e vinte reais, e vinte e cinco ficam guardados como reserva, para um imprevisto. O papel custa trinta e oito reais e cinquenta centavos, e a tinta, trinta e seis e cinquenta. Então junte primeiro os centavos: cinquenta mais cinquenta formam um real. Depois os reais: trinta e oito mais trinta e seis dão setenta e quatro, e com aquele real, setenta e cinco.

Ainda falta a encadernação, e há duas opções: espiral, por dezoito reais, ou grampo, por doze. Guarde o seu palpite antes de fazer a conta: sem mexer na reserva, as duas cabem no caixa, uma de cada vez?''',
    resolvedExample='Uma banda tem R$ 90 e guarda R$ 20 de reserva. Cordas de R$ 24,50 e palhetas de R$ 5,50 somam R$ 30, porque os centavos formam um real. Ficam R$ 40 livres, e a reserva continua intacta.',
    takeaway='Todos os preços na mesma medida, o real, deixam comparar e somar; a reserva sai antes da escolha.',
)

P['a01-p02'] = dict(
    title='O que já está na conta hoje?',
    objective='Acompanhar um Pix como dinheiro que muda de conta, calcular o saldo do dia e separar dele o limite, que é crédito, e o que está agendado.',
    voiceTags=['[curious]', '[thoughtful]', '[upbeat, encouraging voice]', '[upbeat, encouraging voice]'],
    script='''Sabe quando o celular avisa que o Pix caiu e parece que o dinheiro chegou voando? Ele só mudou de conta. Debinha tinha quarenta reais na conta digital dela. A avó mandou um Pix de trinta, e esses trinta saíram da conta da avó e entraram na dela. Depois, Debinha pagou dezoito no débito, na cantina. Quarenta mais trinta dão setenta, e tirando dezoito ficam cinquenta e dois. O celular só leva as ordens; quem anota cada movimento é o banco, e o que ficou na conta é o saldo de hoje.

Só que o aplicativo mostra mais um número: limite, cem reais. Aposto que dá para gastar cento e cinquenta e dois! Dá para somar esse limite ao saldo? Não dá, porque esse dinheiro não é de Debinha. É um valor que o banco aceita emprestar, e o que for usado vira uma conta para pagar depois. Isso é crédito. E um pagamento agendado para amanhã também não sai do saldo de hoje: ele está no plano, mas o dinheiro ainda não se mexeu.

Agora o extrato do clube: começou o dia com cinquenta, entrou um Pix de noventa, saiu um débito de sessenta e cinco, aparece um limite de cem e tem uma cobrança de vinte marcada para amanhã. Antes de calcular, dá um palpite: o saldo de hoje passa de cem reais?

Monte uma tiragem do fanzine sem tocar na reserva. Depois, confira o saldo do clube.''',
    resolvedExample='Uma conta tinha R$ 20, recebeu R$ 35 por Pix e pagou R$ 12 no débito: o saldo de hoje é R$ 43. O limite de R$ 50 do cartão fica fora, porque é crédito, e a conta de R$ 10 agendada para sexta só sai na sexta.',
    takeaway='Saldo é o que já está na conta hoje; limite é crédito e agendado ainda não saiu.',
)

P['a02-p01'] = dict(
    objective='Separar o que impede um objetivo, o que já se tem e o que só cria pressa numa escolha de compra, e rever a prioridade quando um dado muda.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Faltam vinte minutos para o clube gravar o primeiro episódio do podcast, e Dedé descobre que o único cabo do microfone quebrou. Na mesma hora, pisca no celular um anúncio de luzes coloridas para estúdio, com um relógio contando os últimos minutos da promoção. São dois relógios correndo. Com essas luzes, o podcast vai parecer coisa de profissional! Qual dos dois prazos atrapalha mesmo a gravação?

O da gravação, porque sem cabo o som não chega ao gravador. Por isso, antes de comprar qualquer coisa, vale separar três coisas: o que impede o objetivo de hoje, o que o clube já tem e o que só está fazendo pressão. O cabo quebrado impede, o microfone já está na mesa, e o relógio do anúncio é pressão, feito para a gente decidir antes de pensar. Querer as luzes é natural, e elas podem até entrar no plano, só que depois, com calma e comparando preços.

Agora imagine que uma turma vizinha oferece um cabo emprestado, e a gravação continua no mesmo horário. Só um dado mudou. Comprar alguma coisa continua sendo urgente?''',
    resolvedExample='A apresentação da equipe é amanhã e falta a pilha do controle do projetor; um anúncio de mochila diz "só hoje". A pilha impede o objetivo, a mochila velha ainda serve e o "só hoje" é pressão. Se a escola emprestar a pilha, nada mais é urgente.',
    takeaway='Separe o que impede o objetivo, o que já existe e o que só faz pressão; quando um dado muda, a prioridade pode mudar.',
)

P['a02-p02'] = dict(
    objective='Calcular o resultado de um mês com as entradas e saídas do mesmo período, somar o saldo inicial para achar o saldo final e deixar fora o dinheiro prometido para depois.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]', '[upbeat, encouraging voice]'],
    script='''Dedé resolveu descobrir para onde vai a mesada. Ele começou março com quinze reais guardados. No mês, entraram cinquenta de mesada e vinte de um trabalho de fim de semana, ajudando a tia na feira. Saíram vinte e cinco em lanches e doze na recarga do celular. E a tia já prometeu mais vinte para abril.

Então ele separa o que é de março. Entradas: cinquenta mais vinte, setenta. Saídas: vinte e cinco mais doze, trinta e sete. Setenta menos trinta e sete dão trinta e três, e esse é o resultado do mês, o quanto março acrescentou. Só que o mês não começou do zero: com os quinze que já estavam lá, o saldo final de março é quarenta e oito. Já soma os vinte da tia, que é dinheiro certo! Calma, Zappy: e os vinte prometidos entram nessa conta? Ainda não, porque são de abril e nem chegaram.

Agora o caixa do clube: abril começou com trinta reais, entraram cento e quarenta, saíram oitenta e cinco de materiais e vinte e cinco de transporte, e o patrocínio de maio já foi prometido. Qual foi o resultado de abril, e com quanto o caixa termina o mês?

Primeiro, separe o que impede a gravação do que pode esperar. Depois, organize o caixa de abril.''',
    resolvedExample='Junho começou com R$ 10. Entraram R$ 60 e saíram R$ 45: o resultado do mês é R$ 15, e o saldo final é R$ 25. Os R$ 30 prometidos para julho ficam fora de junho.',
    takeaway='Resultado do mês é entradas menos saídas do mesmo período; saldo final é o saldo inicial mais esse resultado.',
)

P['a03-p01'] = dict(
    objective='Comparar ofertas pelo preço por unidade e pelo total da mesma quantidade, incluindo a entrega.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''O clube precisa de sessenta adesivos para distribuir na feira. Na loja A, um pacote com vinte custa catorze reais. Na loja B, um pacote com trinta custa vinte e três. Com pacotes de tamanhos diferentes, a etiqueta sozinha engana. Qual parece mais vantajosa?

Um jeito é achar o preço de cada adesivo: dividir o preço pela quantidade. Em A, catorze dividido por vinte dá setenta centavos. Em B, vinte e três dividido por trinta dá um pouco menos de setenta e sete. Tem jeito de comparar sem arredondar nada? Tem, Zappy: é montar a mesma quantidade nas duas lojas, e sessenta adesivos são três pacotes de A ou dois de B. Assim a comparação é justa, porque o clube recebe a mesma coisa.

Só que tem uma letrinha embaixo do preço: a loja A cobra seis reais de entrega por pedido, e a B entrega sem cobrar a mais. Faça o seu palpite antes da conta: com a entrega incluída, qual pedido de sessenta adesivos sai mais barato?''',
    resolvedExample='Para 40 cadernos, a loja X vende 10 por R$ 30 e cobra R$ 8 de entrega; a Y vende 20 por R$ 64, entregue. Em X, quatro pacotes custam R$ 120, mais R$ 8, total de R$ 128. Em Y, dois pacotes custam R$ 128. Com tudo junto, empatam.',
    takeaway='Compare a mesma quantidade e o total que sai do caixa, com a entrega incluída.',
)

P['a03-p02'] = dict(
    objective='Calcular quanto falta para uma meta, prever o prazo com aportes iguais e comparar dois ajustes quando um aporte muda.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]', '[upbeat, encouraging voice]'],
    script='''Dedé quer um fone de ouvido de cento e cinco reais e já tem trinta guardados. Antes de contar semanas, ele descobre quanto falta: de trinta até cento e cinco, setenta e cinco. Cada depósito do plano se chama aporte, e o plano dele é um aporte de quinze por semana, então setenta e cinco divididos por quinze dão cinco semanas. Aqui o dinheiro parado não rende nada: tudo o que cresce vem dos aportes.

Só que, na terceira semana, ele gastou parte da mesada com o presente de aniversário de um amigo e só conseguiu guardar cinco. Valeu a pena, o presente do meu amigo vinha primeiro. Os saldos seguintes ficam todos dez reais para trás, e no fim da quinta semana faltam dez. Como fechar essa diferença? Dá para resolver de dois jeitos: esperar uma sexta semana ou reforçar dois aportes com cinco a mais. Os dois funcionam, e a escolha depende de quando ele quer o fone.

Agora a meta do clube: um equipamento de duzentos e dez reais. O clube já tem sessenta e planeja guardar trinta por semana, mas, na terceira semana, só vai conseguir guardar dez. No fim da quinta semana, a meta fecha?

Compare os pedidos de adesivos com a entrega. Depois, acompanhe a meta semana a semana.''',
    resolvedExample='Meta de R$ 100, com R$ 40 guardados e aportes de R$ 20 por semana: faltam R$ 60, que fecham em três semanas. Se a segunda semana tiver só R$ 10, faltam R$ 10 no fim: dá para esperar mais uma semana ou reforçar um aporte.',
    takeaway='Primeiro o que falta; depois quantos aportes. Se um aporte muda, todos os saldos seguintes mudam.',
)

P['a04-p01'] = dict(
    objective='Representar a mesma parte de um total como fração, valor em reais, número decimal e porcentagem, uma representação por vez.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''O festival de bandas da escola recebeu duzentos e quarenta reais de verba, e a equipe decidiu que três oitavos vão para o som. Três oitavos é muito ou pouco? Antes de calcular, um palpite: essa parte é maior ou menor que um terço da verba?

Para saber, divida a verba em oito partes iguais: duzentos e quarenta dividido por oito dá trinta, então cada oitavo vale trinta reais, e três oitavos juntam noventa. A mesma parte também pode ser escrita como número decimal: três dividido por oito dá zero vírgula trezentos e setenta e cinco. E em porcentagem, que é o quanto de cada cem, ela vira trinta e sete vírgula cinco por cento.

Repare que a fração, o decimal e a porcentagem continuam iguais se a verba mudar; o valor em reais é que muda. Agora volte ao seu palpite: quanto é um terço dessa mesma verba, e a parte do som é maior ou menor?''',
    resolvedExample='Dois quintos de R$ 150: cada quinto vale R$ 30, e dois quintos, R$ 60. Em decimal, 2 dividido por 5 dá 0,4; em porcentagem, 40%.',
    takeaway='A mesma parte pode ser fração, decimal ou porcentagem; o valor em reais depende do total.',
)

P['a04-p02'] = dict(
    objective='Calcular um aumento e um desconto percentuais seguidos e explicar que a segunda porcentagem usa o preço novo como base.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Um fone custava cem reais e subiu dez por cento. Dez por cento de cem são dez, e o fone foi para cento e dez. Semanas depois, a loja anunciou dez por cento de desconto. Subiu dez, desceu dez: o preço volta para cem?

Volta para cem, um desconto cancela o aumento! Não volta, Zappy, porque o desconto é calculado sobre o preço que está na etiqueta agora, cento e dez, e não sobre os cem do começo. Dez por cento de cento e dez são onze, e o fone fica por noventa e nove. A porcentagem é a mesma, mas a base mudou, e por isso o valor em reais também mudou. Antes de calcular uma porcentagem, então, vale perguntar: por cento de quê?

Agora uma mesa de duzentos reais ficou vinte por cento mais cara e, na semana seguinte, ganhou vinte por cento de desconto. As duas taxas parecem se cancelar. O preço final volta a duzentos, fica acima ou fica abaixo?

Comece pela verba do som. Depois, acompanhe cada mudança no preço da mesa.''',
    resolvedExample='Um jogo de R$ 50 subiu 10% e foi a R$ 55. Depois, 10% de desconto sobre R$ 55 tiram R$ 5,50: o preço final é R$ 49,50, abaixo dos R$ 50 do começo.',
    takeaway='Cada porcentagem tem a sua base: o segundo desconto sai da etiqueta nova.',
)

P['a05-p01'] = dict(
    objective='Distinguir capital, juros e montante e explicar que, nos juros simples, os juros de cada mês são calculados sobre o capital do começo, com taxa e prazo na mesma unidade.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Pegar dinheiro emprestado é como alugar uma bicicleta: você usa o que é de outra pessoa por um tempo e paga por esse uso. No dinheiro, o valor emprestado se chama capital, o aluguel se chama juros, e o total devolvido, capital mais juros, se chama montante. Numa simulação, o clube pega trezentos reais de capital, com juros simples de dois por cento ao mês, por três meses.

Juros simples querem dizer que todo mês a conta volta ao capital do começo, os trezentos, e não ao total que já se juntou. Para achar dois por cento, comece por um por cento: um por cento de trezentos é a centésima parte, três reais. Repare também nas unidades: a taxa é ao mês e o prazo está em meses, então a conta combina. E se a taxa viesse ao ano, com o prazo em meses? Aí, Zappy, ia precisar de outro cuidado: as duas unidades têm de combinar.

Agora, antes de fazer a conta inteira, um palpite: nos três meses, os juros passam de vinte reais?''',
    resolvedExample='Capital de R$ 400 a 3% ao mês, em juros simples, por dois meses: 1% de R$ 400 é R$ 4, então 3% são R$ 12 por mês. Em dois meses, R$ 24 de juros, e o montante é R$ 424.',
    takeaway='Nos juros simples, cada período usa o capital do começo; taxa e prazo precisam estar na mesma unidade.',
)

P['a05-p02'] = dict(
    objective='Comparar juros simples e compostos período a período e explicar que, nos compostos, os juros de antes entram na base do período seguinte.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Sabe a bola de neve que desce o morro e vai ficando maior? Ela cresce porque a neve nova gruda em tudo o que ela já juntou. Com os juros pode acontecer a mesma coisa.

Imagine quinhentos reais a dez por cento por período. No primeiro período, dez por cento de quinhentos são cinquenta, e o total vai a quinhentos e cinquenta. E no segundo período, os dois caminhos somam o mesmo valor? Não, e é aí que eles se separam. Nos juros simples, a conta volta aos quinhentos do começo: mais cinquenta, e o total chega a seiscentos. Nos juros compostos, a base passa a ser os quinhentos e cinquenta, juros de antes incluídos: dez por cento disso são cinquenta e cinco, e o total chega a seiscentos e cinco. Esses cinco a mais são juros sobre juros.

E isso vale para os dois lados: numa dívida que fica parada, os juros de antes também passam a ter juros. Agora dois caminhos começam com duzentos reais, a dez por cento por período, por dois períodos, um com juros simples e o outro com juros compostos. Eles terminam iguais? Se não, de quanto é a diferença e de onde ela vem?

Calcule os juros do empréstimo. Depois, compare os dois caminhos de crescimento.''',
    resolvedExample='R$ 1.000 a 10% por período, em dois períodos: nos simples, 1.100 e depois 1.200; nos compostos, 1.100 e depois 1.210. Os R$ 10 a mais são 10% dos R$ 100 de juros do primeiro período.',
    takeaway='Nos juros compostos, os juros de antes entram na base: é a bola de neve, que também faz uma dívida crescer.',
    optionalActivity=dict(
        title='Qual saldo serviu de base?',
        format='comparação de tabelas, com controle de um período por vez',
        reason='Distingue a regra que soma sempre o mesmo da regra que atualiza a base; evita decorar uma fórmula sem compreender.',
        instructions='Prepare duas tabelas com outros números, diferentes dos do vídeo e da atividade: simples 100, 110, 120; composto 100, 110, 121. Mostre uma passagem por vez. Peça que a criança aponte a base do segundo período em cada tabela e diga o tamanho do segundo acréscimo. Não exija digitação nem cálculo de porcentagem nesta conversa.',
        feedback='No composto, a base passa a 110 e o segundo acréscimo é 11. No simples, a referência continua em 100 e o acréscimo é 10. O real a mais vem dos juros sobre os primeiros juros.',
        evidence='Aponta a mudança de base e compara um terceiro estado mostrado; se só copiou, retome a passagem de um período para o outro.',
    ),
)

P['a06-p01'] = dict(
    title='O que a prestação paga?',
    objective='Separar a prestação de um empréstimo em juros do mês e amortização e explicar por que só a amortização diminui a dívida.',
    voiceTags=['[thoughtful]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''A avó de Debinha pegou trezentos reais emprestados no banco para consertar a geladeira e vai pagar em prestações de noventa e cinco. Debinha fez a conta rápida: pagou noventa e cinco, a dívida cai noventa e cinco. Faz sentido?

Ainda não, porque a prestação faz dois serviços ao mesmo tempo. Lembra do aluguel do dinheiro? Primeiro, ela paga os juros do mês, calculados sobre o que a avó ainda deve. Neste empréstimo, são cinco por cento ao mês sobre os trezentos. O que sobra da prestação, depois dos juros, é a parte que de fato devolve o dinheiro e diminui a dívida, e ela tem um nome: amortização. Cada prestação também é um compromisso: ela precisa caber no orçamento de todos os meses do empréstimo.

Agora é com você: antes de calcular, dá um palpite. Dos noventa e cinco da primeira prestação, quanto vai mesmo diminuir a dívida?''',
    resolvedExample='Dívida de R$ 200 com 10% de juros no mês e prestação de R$ 50: R$ 20 pagam os juros e R$ 30 são amortização. A dívida passa a R$ 170, e não a R$ 150.',
    takeaway='A prestação paga primeiro os juros do mês; só a amortização diminui a dívida.',
)

P['a06-p02'] = dict(
    objective='Comparar um aumento de renda com um aumento de preço, reconhecer a perda de poder de compra e distinguir o preço de uma cesta da inflação medida por um índice.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''A mesada de Dedé subiu dez por cento, de cinquenta para cinquenta e cinco reais. Dez por cento a mais, finalmente uma mesada de respeito! A festa durou até ele ver que o lanche da cantina subiu de cinco para seis. Antes, cinquenta reais pagavam dez lanches. E agora, com cinquenta e cinco?

Agora pagam nove, e ainda sobra um real. Ele tem mais reais na mão, mas compra menos lanches: o dinheiro dele perdeu poder de compra. Quando muitos preços sobem ao longo do tempo, isso tem um nome: inflação. E ela não é medida por um produto só. Um índice de preços, como o IPCA, acompanha uma cesta grande de produtos e serviços, por isso o lanche de Dedé sozinho não mede a inflação, e cada família pode sentir uma alta diferente da média.

Agora a cesta de compras de uma família: antes, duzentos reais pagavam tudo. O orçamento cresceu cinco por cento, e a mesma cesta ficou dez por cento mais cara. Com o orçamento novo, dá para repetir a mesma compra?

Separe as partes da prestação. Depois, compare o novo orçamento com o preço da cesta.''',
    resolvedExample='Uma verba de R$ 80 subiu 5% e foi a R$ 84; o kit que ela comprava subiu 10% e foi a R$ 88. Faltam R$ 4: a verba cresceu em reais, mas compra menos desse kit.',
    takeaway='Ter mais reais não basta: compare com quanto os preços subiram. A inflação é medida por um índice de muitos preços.',
)

P['a07-p01'] = dict(
    objective='Reconhecer a Selic como taxa básica decidida pelo Copom, ler a unidade e o período de cada indicador e calcular uma mudança em pontos percentuais.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Dedé estava rolando o celular quando apareceu a manchete: Copom sobe a Selic. Que siglas são essas? A Selic é a taxa básica de juros do país, uma referência que outros juros acompanham, como um ponteiro grande que puxa os pequenos. Quando ela sobe, pegar dinheiro emprestado tende a ficar mais caro. E quem decide a Selic é o Copom, um comitê do Banco Central que olha principalmente a inflação.

Agora repare na unidade: a Selic vem em por cento ao ano. Se ela passa de dez para treze por cento ao ano, ela não subiu treze por cento. Então subiu três por cento, simples assim! Quase, Zappy: na escala, foram três passos, e cada passo se chama ponto percentual: subiu três pontos percentuais. Perto dela, os boletins costumam trazer a taxa DI, o juro dos empréstimos entre os bancos, que anda perto da Selic, e o IPCA, que mede os preços.

Agora um boletim de exemplo: a meta da Selic foi de nove para onze por cento ao ano, a taxa DI acumulou dez por cento, e o IPCA, quatro. Qual deles fala dos preços, e quanto a meta mudou?''',
    resolvedExample='Se a meta da Selic passa de 12% para 10,5% ao ano, ela caiu 1,5 ponto percentual. A notícia não diz quanto vai custar cada empréstimo: cada contrato tem a sua taxa.',
    takeaway='A Selic é a taxa básica, decidida pelo Copom; a diferença entre duas taxas se mede em pontos percentuais.',
)

P['a07-p02'] = dict(
    objective='Explicar que o PIB soma os bens e serviços finais produzidos num lugar e num período, sem contar duas vezes nem incluir revendas, e discutir o que esse total não mostra.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]', '[upbeat, encouraging voice]'],
    script='''Numa cidade de exemplo, a fábrica vendeu trinta reais de tecido para uma costureira, que fez camisetas e vendeu todas por cem. Um cabeleireiro fez vinte reais de cortes, e alguém revendeu uma bicicleta usada por quarenta. Se a gente quiser medir o que essa cidade produziu, soma tudo isso?

Não, porque o tecido já está dentro das camisetas: o preço delas já pagou o tecido, e somar de novo seria contar duas vezes. A bicicleta usada também fica de fora, porque foi produzida em outro ano; revender não cria nada novo. Entram as camisetas, que chegam prontas para quem vai usar, e o serviço do cabeleireiro: cem mais vinte, cento e vinte. Somar o valor de tudo o que foi produzido de novo num lugar, durante um período, dá o PIB, o Produto Interno Bruto.

Agora outra cidade: sessenta reais de farinha viraram pães vendidos por cento e cinquenta, houve noventa reais de consertos e um celular usado foi revendido por oitenta. Quanto essa cidade produziu? E esse total, sozinho, conta como vive cada pessoa de lá?

Volte ao boletim e identifique cada indicador. Depois, monte o total da cidade.''',
    resolvedExample='Madeira de R$ 40 vira mesas vendidas por R$ 150; há R$ 30 de aulas de música e a revenda de um sofá usado por R$ 60. O PIB do exemplo é R$ 180: as mesas e as aulas.',
    takeaway='O PIB soma o que foi produzido de novo, sem contar duas vezes; um total não mostra como as pessoas vivem.',
)

P['a08-p01'] = dict(
    title='De onde veio o aumento?',
    objective='Separar aporte, saque e rendimento num extrato, deixar fora o que foi só prometido e explicar de onde veio o aumento do saldo.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha está juntando dinheiro para a viagem da turma e abriu o aplicativo: a conta passou de cento e cinquenta para cento e oitenta e um reais. Uau, rendeu trinta e um em um mês? Antes de comemorar, vale abrir o extrato, porque nem todo aumento é rendimento.

No extrato aparecem quatro linhas: um depósito de quarenta, que ela mesma fez e que se chama aporte, um saque de quinze, que ela tirou para um ingresso, um rendimento, que é o que a aplicação acrescentou pelas regras dela, e um bônus de vinte que o banco anunciou, mas ainda não pagou. O bônus fica fora da conta de hoje, porque dinheiro prometido não é dinheiro que entrou. E o aporte e o saque são dinheiro dela entrando e saindo; só o rendimento veio da aplicação.

Então, antes de separar o que veio da própria Debinha, dá um palpite: o saldo cresceu mais ou menos do que o rendimento?''',
    resolvedExample='Um saldo foi de R$ 100 para R$ 128: houve aporte de R$ 30, saque de R$ 5 e rendimento de R$ 3. A própria pessoa explica R$ 25 do aumento; só R$ 3 são rendimento.',
    takeaway='Antes de dizer que rendeu, separe aporte, saque e rendimento; o que só foi prometido fica fora.',
)

P['a08-p02'] = dict(
    title='Três riscos, três perguntas',
    objective='Reconhecer os riscos de liquidez, de mercado e de crédito por três perguntas e comparar opções pela data em que o dinheiro é necessário.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Dedé precisa de cem reais para o ingresso do festival, no sábado, e pensa onde deixar esse dinheiro até lá. Um amigo promete devolver com cinco a mais, só que esse amigo é famoso por esquecer. Outra ideia é comprar figurinhas raras e revender na sexta, se o preço não cair. E tem uma caixinha que rende um pouco, mas só abre no fim do mês. Aposto nas figurinhas raras, figurinha rara sempre valoriza! Qual dessas ideias te deixa mais tranquilo?

Cada ideia esconde uma pergunta. A caixinha: o dinheiro chega a tempo? Conseguir usar o dinheiro na hora em que precisa, sem perder valor, se chama liquidez. As figurinhas: e se o preço cair justo quando ele precisar vender? Isso é risco de mercado. O amigo: e se quem deve não pagar? Isso é risco de crédito. Render mais não adianta nada se o dinheiro só chega depois do festival.

Agora o clube precisa pagar o ônibus no dia doze. A opção A libera o dinheiro no dia onze. A opção B promete render mais, mas só libera no dia quinze. A opção C pode ser vendida antes, por um preço que ninguém sabe. Qual pergunta pesa mais aqui, e qual opção responde a ela?

Confira o extrato da conta. Depois, compare os riscos no caso do ônibus.''',
    resolvedExample='A mensalidade do curso vence no dia 5. Uma opção libera no dia 3; outra rende mais e libera no dia 9. Pela data, só a primeira serve; ainda vale perguntar quem paga e se o valor pode cair.',
    takeaway='Liquidez: chega a tempo? Mercado: o preço pode cair? Crédito: quem deve vai pagar?',
)

P['a09-p01'] = dict(
    objective='Classificar regras de renda fixa em prefixada, pós-fixada e híbrida e explicar que o que fica fixo é a regra de cálculo, não o resultado nem a garantia de receber.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Lembra do aluguel do dinheiro? Na renda fixa, quem aplica é quem empresta, e quem recebe o dinheiro combina desde o começo a regra dos juros. Por isso o nome: fixa é a regra de cálculo, e não o resultado. O simulador do clube mostra três contratos de exemplo.

O primeiro paga dez por cento ao ano. Esse número fica travado desde o primeiro dia, como um cadeado, e a regra se chama prefixada. O segundo paga noventa e cinco por cento do CDI, uma taxa que muda com o tempo, então o contrato acompanha esse ponteiro, que pode subir ou descer: é pós-fixada. O terceiro junta os dois, IPCA mais cinco por cento ao ano: um pedaço segue um ponteiro e o outro fica travado. Essa regra é híbrida. E saber a regra não garante receber, porque quem pegou o dinheiro ainda precisa conseguir pagar.

Agora outros três contratos: oito por cento ao ano, cem por cento do CDI, e IPCA mais quatro por cento ao ano. Qual deles já deixa a taxa travada desde o primeiro dia, e o que ainda pode mudar nos outros dois?''',
    resolvedExample='12% ao ano é prefixada; 90% do CDI é pós-fixada; IPCA mais 3% ao ano é híbrida. Nas três, a regra é conhecida hoje, mas o CDI e o IPCA do futuro, não.',
    takeaway='Na renda fixa, o que fica fixo é a regra; o resultado pode mudar, e receber depende de quem deve pagar.',
)

P['a09-p02'] = dict(
    title='Cento e dez por cento de quê?',
    objective='Calcular a porcentagem de uma taxa de referência, aplicando-a à taxa e não ao dinheiro aplicado, e manter separado o índice de preços.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Um anúncio diz: rende cento e cinquenta por cento do CDI! Cento e cinquenta por cento, meu dinheiro vai voar! Será que o dinheiro vai mais que dobrar? Calma, porque a pergunta que decide é: cento e cinquenta por cento de quê?

Do CDI, que é uma taxa. Se o CDI do período foi doze por cento, cem por cento do CDI são doze por cento; cinquenta por cento do CDI são seis; e cento e cinquenta por cento do CDI são dezoito por cento. A porcentagem vale sobre a taxa, e não sobre o dinheiro aplicado. Essa é uma estimativa simples, de um período: contratos de verdade fazem a conta dia a dia e podem ter custos. E o IPCA, que mede preços, fica separado dessa conta.

Agora o CDI do período é dez por cento. Um contrato paga noventa por cento do CDI e outro, cento e dez por cento. O de cento e dez fica acima ou abaixo de dez por cento? E quanto fica cada um?

Compare as regras dos três contratos. Depois, calcule as taxas do anúncio.''',
    resolvedExample='Com CDI de 8% no período, 50% do CDI dá 4% e 125% do CDI dá 10%. A porcentagem incide sobre a taxa de 8%, não sobre o dinheiro.',
    takeaway='X% do CDI é uma parte da taxa, não do dinheiro aplicado.',
)

P['a10-p01'] = dict(
    objective='Distinguir o hábito de poupar da caderneta de poupança e comparar, no calendário, o dia em que se pode sacar com o dia em que o rendimento é creditado.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Poupar é guardar uma parte do dinheiro para depois, num cofrinho, numa gaveta ou num banco. Já a poupança é um produto do banco, com regras próprias. Parece tudo a mesma coisa? Não é: uma é o que você faz, e a outra é onde o dinheiro pode ficar.

Uma regra da poupança é o aniversário do depósito. Se a avó de Debinha deposita no dia quinze de agosto, o aniversário é no dia quinze de setembro, e é nesse dia que o rendimento do mês entra, calculado sobre o menor saldo do período. Então o dinheiro fica preso até o aniversário? Não fica, Zappy: o dinheiro fica à mão, e ela pode sacar no dia vinte de agosto, se precisar. Só que, se tirar tudo antes do dia quinze de setembro, aquele depósito não completa o ciclo, e o rendimento dele não vem. Poder sacar é uma data; receber o rendimento é outra.

Agora um depósito único foi feito no dia oito de maio. A pessoa pode precisar tirar tudo no dia sete de junho. Se o dinheiro ficar na conta, qual é a primeira data em que o rendimento entra?''',
    resolvedExample='Depósito em 3 de outubro: o aniversário é 3 de novembro. Dá para sacar no dia 20 de outubro, mas quem tira tudo antes de 3 de novembro não recebe o rendimento daquele ciclo.',
    takeaway='Poupar é um hábito; a poupança é um produto. Sacar e receber o rendimento acontecem em datas diferentes.',
)

P['a10-p02'] = dict(
    title='Emprestar ao governo',
    objective='Reconhecer o título público federal como um empréstimo ao governo federal, separar quem emite de quem distribui e comparar a duração de rendas mensais sem concluir o valor recebido.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''A escola pública, o posto de saúde e a pracinha custam dinheiro, e às vezes o governo federal pega dinheiro emprestado para pagar as contas do país. Um jeito de emprestar para ele é comprar um título público, do Tesouro Nacional. A compra pode acontecer pelo aplicativo de um banco ou de uma corretora, mas quem deve é o governo federal: o banco só faz a ponte.

Alguns títulos têm um objetivo no próprio nome, como juntar para os estudos ou garantir uma renda mensal por muitos anos. Imagine um que paga renda por dois anos e outro, por seis. Dois anos são vinte e quatro meses, e seis anos, setenta e dois: o segundo tem três vezes mais pagamentos. Dá para dizer que ele paga três vezes mais dinheiro? Não dá, porque contar pagamentos não diz o valor de cada um.

Agora dois títulos do Tesouro, o Educa Mais e o Renda Mais, começam a pagar no mesmo ano. Um paga renda mensal por cinco anos, e o outro, por vinte. Quantos pagamentos tem cada um, e o que essa comparação permite concluir?

Marque as datas da poupança. Depois, compare os pagamentos dos dois títulos.''',
    resolvedExample='Uma renda de 3 anos tem 36 pagamentos mensais; uma de 9 anos, 108. São três vezes mais pagamentos, mas sem o valor de cada um não dá para comparar quanto dinheiro cada uma paga.',
    takeaway='No título público, quem deve é o governo federal; contar pagamentos não diz quanto cada um vale.',
)

P['a11-p01'] = dict(
    objective='Seguir o dinheiro até quem emitiu cada papel, separar a dívida do banco ou da empresa da ação, que é participação, e não confundir quem emite com quem oferece.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Debinha estava ao lado da avó quando o aplicativo do banco mostrou uma lista: CDB, debênture, ação. A avó perguntou: e quem fica com o meu dinheiro? Aposto que fica tudo com o banco do aplicativo, vó. O segredo é seguir a seta até quem emitiu o papel, que nem sempre é o dono do aplicativo.

Num CDB, a pessoa empresta para um banco: quem emite e deve é o banco que aparece no papel, mesmo quando a oferta está no aplicativo de outro. Numa debênture, quem pega o dinheiro emprestado é uma empresa, como uma fábrica de bicicletas. Nesses casos, quem aplica é credor: tem o direito de receber de volta, com juros, se o emissor conseguir pagar. Já a ação é diferente. Ela não é empréstimo, é um pedaço da empresa, como uma fatia de pizza, e quem tem uma ação é sócio: pode ganhar ou perder junto com a empresa.

Agora pense numa cooperativa de crédito, que funciona como um banco dos próprios associados. Quando alguém deposita nela, para onde aponta a seta, e esse depósito é dívida ou participação?''',
    resolvedExample='Um CDB do Banco Lua, oferecido no aplicativo do Banco Sol, é dívida do Banco Lua. Uma debênture da fábrica é dívida da fábrica; uma ação da mesma fábrica é um pedaço dela.',
    takeaway='Siga a seta até quem emitiu: credor empresta e recebe de volta; sócio é dono de um pedaço e divide resultados.',
)

P['a11-p02'] = dict(
    objective='Reconhecer o FGC como uma proteção com regras e limite, que cobre alguns produtos e não outros, e aplicar o limite por pessoa em cada grupo de bancos.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Lembra do CDB, em que a pessoa empresta para o banco? E se o banco quebrar e não conseguir devolver? Para alguns produtos, como o CDB, o RDB e a poupança, existe uma proteção chamada FGC, o Fundo Garantidor de Créditos. Ele funciona como um escudo: se o banco não pagar, o FGC devolve o dinheiro, até um limite.

Só que o escudo tem regras escritas. Ele não cobre tudo: ação, debênture e título do Tesouro ficam de fora, mesmo quando aparecem no aplicativo de um banco. E o limite é de duzentos e cinquenta mil reais por pessoa, em cada grupo de bancos. Grupo, aqui, é uma família de bancos com o mesmo dono, que os contratos chamam de conglomerado. Se alguém tem duzentos mil num banco do grupo Sol e cento e cinquenta mil num banco do grupo Lua, são dois grupos, cada um com o seu limite, e tudo fica coberto.

Agora uma pessoa tem cento e setenta mil reais num CDB e noventa e cinco mil num RDB, em dois bancos com nomes diferentes, mas do mesmo grupo. Cada banco ganha o seu escudo, ou os dois dividem um só? E quanto ficaria fora?

Comece ligando cada aplicação a quem deve o dinheiro. Depois, confira o limite do grupo.''',
    resolvedExample='Com R$ 150 mil e R$ 120 mil em dois bancos do mesmo grupo, a soma é R$ 270 mil e o limite de R$ 250 mil vale uma vez: R$ 20 mil ficam fora. Em grupos diferentes, cada um teria o seu limite.',
    takeaway='O FGC cobre só alguns produtos e tem limite por pessoa em cada grupo de bancos.',
)

P['a12-p01'] = dict(
    title='O resultado de uma ação',
    objective='Calcular o resultado bruto de uma ação com compra, dividendo e venda, deixar fora a cotação de um dia sem venda e não tratar dividendo como garantido.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Lembra da fatia de pizza? Numa simulação do clube, Dedé comprou uma ação da sorveteria da cidade por quarenta reais. No verão, a sorveteria lucrou e dividiu uma parte com os sócios: Dedé recebeu três reais, e essa parte do lucro se chama dividendo. Num dia de calor, a cotação chegou a quarenta e cinco. Opa, então ele ganhou cinco reais nesse dia! Calma, Zappy, ele não vendeu. Meses depois, vendeu por trinta e oito. Ele perdeu dinheiro?

Para saber, conte só o dinheiro que passou de verdade pela mão dele. Saíram quarenta na compra. Voltaram trinta e oito na venda e três de dividendo, quarenta e um. Então sobrou um real, sem contar taxas e impostos, e esse é o resultado bruto. Os quarenta e cinco daquele dia de calor não entram, porque ele não vendeu: cotação não é dinheiro no bolso. E o dividendo não é garantido; depende de a empresa ter lucro e decidir dividir.

Agora outra ação: comprada por oitenta, vendida por setenta e seis, com um dividendo de seis enquanto a pessoa era sócia, e uma cotação de oitenta e oito num outro dia. Antes da conta, um palpite: o resultado fica positivo, negativo ou zero?''',
    resolvedExample='Compra por R$ 60, dividendo de R$ 2 e venda por R$ 55: voltaram R$ 57, e o resultado bruto é uma perda de R$ 3. Uma cotação de R$ 70 num dia sem venda não entra.',
    takeaway='Conte só o dinheiro que saiu e voltou: compra, venda e dividendo. Cotação sem venda não é dinheiro.',
)

P['a12-p02'] = dict(
    title='A bolsa, o placar e os fundos',
    objective='Distinguir a bolsa, lugar onde se negociam ações, do índice, que resume um grupo de ações, e reconhecer o ETF e o FII como fundos que variam conforme o que guardam.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Onde as pessoas compram e vendem pedaços de empresas? Num lugar parecido com uma feira, só que organizado por computadores, em que quem quer vender encontra quem quer comprar. Esse lugar é a bolsa de valores, e no Brasil ela se chama B3.

Nas notícias aparece também o Ibovespa. Ele não é um lugar: é um índice, um número que resume como foi um grupo grande de ações, como o placar de um time. O placar conta como o time foi no jogo, mas não conta o que cada jogador fez. Na bolsa também se negociam fundos, que são como cestas que juntam vários investimentos. O ETF é um fundo que tenta acompanhar um índice. O FII junta imóveis, como prédios e galpões, e o que ele paga e o preço da cota mudam conforme esses imóveis. Nenhum desses nomes é promessa de ganho.

Agora a manchete do dia diz que o Ibovespa subiu. Só com essa notícia, dá para dizer que todas as ações do grupo subiram?

Marque o que entrou e saiu na negociação. Depois, ligue cada sigla ao que representa.''',
    resolvedExample='Num índice de exemplo com três ações, uma subiu 6%, outra caiu 2% e a terceira ficou parada. O placar do grupo subiu, mesmo com uma ação em queda.',
    takeaway='A B3 é o lugar; o Ibovespa é o placar de um grupo de ações. Um fundo é uma cesta, e o nome não promete ganho.',
)

P['a13-p01'] = dict(
    objective='Comparar ofertas pelo total confirmado, com entrega e desconto oficial, mesmo sob pressão, e não compartilhar código nem senha.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Debinha quer um tênis novo e achou o mesmo modelo em duas lojas pela internet. Na loja A, o anúncio mostra cento e quarenta reais, com um relógio piscando: só hoje! Relógio piscando, eu compro agora mesmo! Na loja B, cento e quarenta e quatro, com a entrega incluída. Qual parece mais barata?

Antes de correr, abra o carrinho, porque é ali que aparece o total. Na loja A, o carrinho acrescenta dezoito de frete e tira doze de um desconto oficial da loja. Então monte o total de A juntando o produto e o frete e tirando o desconto uma vez só, e só depois compare com B. Quem decide é a conta, não o relógio do anúncio.

E, de repente, chega uma mensagem: mande o código que chegou no seu celular e ganhe mais vinte reais de desconto! Código e senha não se mandam para ninguém, nem um pedacinho deles, porque eles abrem a sua conta. O certo é parar, fechar a mensagem e chamar um adulto de confiança para conferir no canal oficial da loja. Com os dados confirmados, qual loja sai mais barata?''',
    resolvedExample='Um fone custa R$ 90 na loja X, com R$ 15 de frete e R$ 10 de desconto oficial: total de R$ 95. Na Y, custa R$ 97 entregue. A X sai R$ 2 mais barata, e nenhum código é enviado.',
    takeaway='Compare o total confirmado, com frete e desconto oficial; código e senha não se mandam para ninguém.',
)

P['a13-p02'] = dict(
    title='O que a pergunta pede?',
    objective='Achar a palavra que decide uma pergunta, a unidade e o período da resposta, separar os dados que ela pede e conferir o resultado por estimativa.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]', '[upbeat, encouraging voice]'],
    script='''Numa prova, às vezes a gente erra uma conta que sabia fazer só porque respondeu outra pergunta. Olha este caso: o plano de celular de Dedé custa trinta reais por mês, e a questão pergunta quanto ele gasta no ano. Trinta reais, essa foi fácil! Calma, Zappy: qual é a palavra que decide?

É ano. Então a resposta não é trinta, que é o valor de um mês, e sim doze vezes trinta, trezentos e sessenta reais por ano. Por isso vale seguir quatro passos: ler a pergunta com calma, achar a palavra que decide e a unidade da resposta, separar só os dados que ela pede e, no fim, conferir por estimativa se a resposta faz sentido. Palavras como total, por mês e exceto mudam tudo.

Agora uma questão de prova: uma equipe pegou duzentos e quarenta reais emprestados e devolveu duzentos e setenta e seis, três meses depois, sem outras cobranças. A questão pede a taxa total do período. Qual é a palavra que decide, e quais dados você vai usar?

Confira a compra na loja. Depois, descubra a taxa do período inteiro.''',
    resolvedExample='Alguém pegou R$ 200 e devolveu R$ 230 depois de dois meses. Os juros foram R$ 30, e 30 dividido por 200 dá 15% no período todo; 7,5% seria a taxa de cada mês, no modelo simples.',
    takeaway='Antes de calcular, ache a palavra que decide e a unidade da resposta; no fim, confira por estimativa.',
)

# Falas do Zappy no Faça você: só texto, mesmas cenas, números, opções e respostas.
FV_TROCAS = {
    4: [('O valor inicial já está no painel. Deixe o mês seguinte fora.',
         'O valor inicial já está no painel. Confira em que mês cada lançamento acontece.')],
    5: [('Use três pacotes de A e dois de B. Some um frete ao pedido de A.',
         'Quantos pacotes de cada loja fazem sessenta adesivos? Veja como cada loja cobra a entrega.')],
    7: [('Divida por oito e junte três partes. Para obter a porcentagem, use 3 dividido por 8.',
         'Quanto vale uma das oito partes? Para a porcentagem, pense em quanto seria em cada cem.')],
    9: [('Calcule 1% de R$ 300, dobre e repita a parcela três vezes.',
         'Comece por 1% de R$ 300. Depois pense em quanto entra em cada um dos meses.')],
    10: [('No segundo período, use R$ 200 em um caso e R$ 220 no outro.',
          'Em cada caminho, ache a base do segundo período antes de somar.')],
    11: [('Calcule 5% de R$ 300. Retire os juros da prestação para achar a amortização.',
          'Ache primeiro os juros do mês sobre o saldo. Que parte da prestação sobra depois deles?')],
    14: [('O preço do pão já contém a farinha. O celular foi produzido em outro período.',
          'Pergunte de cada linha: foi produzido agora? Já está dentro de outro produto?'),
         ('Um total da cidade não mostra quanto chegou a cada família.',
          'Volte à pergunta: o que você precisaria saber sobre cada pessoa?')],
    15: [('Retire o saque do aporte. Compare essa parte com a mudança total.',
          'Separe o que a própria pessoa colocou e tirou do que a aplicação acrescentou.')],
    16: [('Liquidez é acesso a tempo. Mercado envolve preço. Crédito depende do pagamento pelo emissor.',
          'Para cada acontecimento, pergunte o que está em jogo: a data, o preço ou quem paga.')],
    18: [('Use 0,9 e 1,1 vezes a taxa de referência. Deixe o IPCA separado.',
          'Comece pela taxa de referência do período. O IPCA mede outra coisa.')],
    22: [('Some os dois valores antes de aplicar o limite uma única vez.',
          'Confira se os dois bancos são do mesmo grupo antes de aplicar o limite.')],
    23: [('Considere a compra, a venda e o pagamento recebido. Uma cotação não é dinheiro em caixa.',
          'Pense no dinheiro que saiu e no que voltou de verdade para quem comprou.')],
    26: [('Subtraia o capital. Divida apenas os juros pelo capital recebido.',
          'Quanto foi só de juros? Compare esse valor com o que foi emprestado.')],
}

NUMEROS = {3: 'três', 4: 'quatro', 5: 'cinco'}


def na_tela(linhas):
    """Monta o Na tela a partir das linhas de cena do storyboard."""
    frases = []
    for linha in linhas:
        imagem = re.sub(r'\*\*Pausa de (\d+) s\.\*\*', lambda m: f'Pausa de {NUMEROS[int(m[1])]} segundos.', linha['imagem']).strip()
        frases.append(f'No "{linha["ancora"]}", {imagem[0].lower() + imagem[1:]}')
    return ' '.join(frases)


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
        for campo in ('title', 'objective', 'script', 'screenDirection', 'optionalActivity', 'takeaway', 'resolvedExample'):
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
