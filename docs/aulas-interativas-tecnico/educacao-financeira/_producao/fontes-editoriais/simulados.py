import json,random
from atividades import choice, clean
from perfis import PROFILE_NAMES
from projeto import BASE
from simulados_maiores import arquiteto, realizador, visionario

def cq(prompt,good,bad,explanation):
    assert len(bad)==4 and good not in bad and len(set(bad))==4
    return dict(prompt=clean(prompt),options=[clean(good)]+[clean(x) for x in bad],correctAnswer=clean(good),explanation=clean(explanation),responseType='choice')


def questao(tema, missao, prompt, good, porques, explanation):
    """Questão com o assunto e a missão do Básico que o treina, e um porquê para cada alternativa errada."""
    q = cq(prompt, good, list(porques), explanation)
    q.update(tema=tema, missao=missao, feedbackByChoice={clean(k): clean(v) for k, v in porques.items()})
    return q


def construtor():
    return [
        questao('Escolher o que cabe no dinheiro', 3,
                'Debinha tem R$ 40. O material da escola custa R$ 28 e a capinha custa R$ 19. Qual plano cabe no dinheiro e garante o material?',
                'Comprar o material e guardar R$ 12 para a capinha.',
                {
                    'Comprar os dois, pois cada um custa menos de R$ 40.': 'Separados, os dois cabem. Juntos, custam R$ 47 e passam dos R$ 40.',
                    'Comprar a capinha e guardar R$ 21.': 'Com R$ 21 não dá para comprar o material, que custa R$ 28.',
                    'Comprar os dois e ficar com R$ 7.': 'R$ 7 é o que falta para comprar os dois: 47 − 40. Não é o que sobra.',
                    'Comprar o material e guardar R$ 9.': 'R$ 9 é a diferença entre os dois preços: 28 − 19. O que sobra é 40 − 28.',
                },
                'Os dois juntos custam 28 + 19 = R$ 47 e não cabem em R$ 40. Comprando o material, sobram 40 − 28 = R$ 12 para a capinha.'),
        questao('Conferir se o Pix entrou', 2,
                'Helena vende uma pulseira na feira. A pessoa mostra a foto de um comprovante de Pix e quer levar na hora. O que confirma que o dinheiro entrou?',
                'O Pix no extrato da conta de Helena.',
                {
                    'A foto do comprovante.': 'Uma foto pode ser falsa. Também pode ser de um Pix marcado para outro dia.',
                    'O valor digitado no celular da pessoa.': 'Digitar o valor não envia o Pix. O dinheiro ainda pode não ter saído.',
                    'O nome do banco escrito no comprovante.': 'O nome do banco só diz de onde o dinheiro viria. Não mostra que ele chegou.',
                    'O limite do cartão de crédito de Helena.': 'O limite é quanto Helena pode gastar no crédito. Um Pix recebido não aparece ali.',
                },
                'O extrato mostra tudo o que entrou e saiu da conta. Se o Pix não está lá, o dinheiro não chegou.'),
        questao('Comparar avulsos e kit com entrega', 43,
                'Quatro cadernos avulsos custam R$ 9 cada. O kit com quatro custa R$ 30, mais R$ 2 de entrega. Quanto se economiza com o kit?',
                'R$ 4',
                {
                    'R$ 2': 'R$ 2 é só o preço da entrega.',
                    'R$ 6': 'Você comparou R$ 36 com R$ 30. Faltou somar a entrega ao kit.',
                    'R$ 9': 'R$ 9 é o preço de um caderno avulso.',
                    'R$ 32': 'Esse é o preço do kit com a entrega. Falta comparar com os avulsos.',
                },
                'Os avulsos custam 4 × 9 = R$ 36. O kit com a entrega custa 30 + 2 = R$ 32. A diferença é 36 − 32 = R$ 4.'),
        questao('Quanto o dinheiro ainda compra', 41,
                'No ano passado, R$ 60 compravam 12 cadernos. Hoje, cada caderno custa R$ 6. O que mudou para quem tem os mesmos R$ 60?',
                'Compra 2 cadernos a menos.',
                {
                    'Compra 2 cadernos a mais.': 'A diferença é mesmo de 2 cadernos. Mas o preço subiu, e o mesmo dinheiro compra menos.',
                    'Compra a mesma quantidade.': 'O dinheiro é o mesmo, mas cada caderno custava R$ 5 e agora custa R$ 6.',
                    'Compra 6 cadernos a menos.': 'Seis é o preço de hoje, em reais. Não é a quantidade que faltou.',
                    'Compra 10 cadernos a menos.': 'Dez é quanto se compra hoje. Antes eram 12.',
                },
                'Hoje, 60 ÷ 6 = 10 cadernos. Antes eram 12. Quando os preços sobem, o mesmo dinheiro compra menos coisas.'),
        questao('Desconto e troco', 1,
                'Um jogo de R$ 36 teve desconto de R$ 7. Debinha pagou com uma nota de R$ 50. Qual foi o troco?',
                'R$ 21',
                {
                    'R$ 14': 'Você tirou 36 de 50. Faltou o desconto de R$ 7.',
                    'R$ 29': 'Esse é o preço com o desconto. Falta tirar de R$ 50.',
                    'R$ 43': 'Você tirou 7 de 50. O 7 é o desconto, não o preço.',
                    'R$ 7': 'R$ 7 é só o desconto.',
                },
                'Com o desconto, o jogo custa 36 − 7 = R$ 29. O troco é 50 − 29 = R$ 21.'),
        questao('À vista ou em parcelas', 11,
                'Uma bola custa R$ 90 à vista. A prazo, são R$ 15 de entrada e mais 4 parcelas de R$ 20. Quanto se paga a mais a prazo?',
                'R$ 5',
                {
                    'R$ 10': 'Você comparou R$ 90 com as parcelas, que somam R$ 80. Faltou a entrada de R$ 15.',
                    'R$ 15': 'R$ 15 é só a entrada.',
                    'R$ 20': 'R$ 20 é só uma das parcelas.',
                    'R$ 95': 'Esse é o total a prazo. Falta comparar com os R$ 90 à vista.',
                },
                'As parcelas somam 4 × 20 = R$ 80. Com a entrada, são 80 + 15 = R$ 95. A diferença é 95 − 90 = R$ 5.'),
        questao('Quanto sobra depois da reserva', 15,
                'A turma tem R$ 56 no caixa e separou R$ 18 para a tinta. Também vai comprar madeira por R$ 31, mais a entrega. Quanto a entrega pode custar, no máximo, sem mexer no dinheiro da tinta?',
                'R$ 7',
                {
                    'R$ 18': 'R$ 18 é o dinheiro separado para a tinta.',
                    'R$ 25': 'Você tirou só a madeira. Os R$ 18 da tinta também não podem ser usados.',
                    'R$ 31': 'R$ 31 é o preço da madeira.',
                    'R$ 38': 'R$ 38 é o que resta depois da tinta. Falta pagar a madeira.',
                },
                'Sem o dinheiro da tinta, restam 56 − 18 = R$ 38. Depois da madeira, 38 − 31 = R$ 7.'),
        questao('Juros simples', 9,
                'Júlio emprestou R$ 200. Todo mês, ele recebe 5% de juros simples sobre esse valor. Quanto recebe só de juros em 3 meses?',
                'R$ 30',
                {
                    'R$ 10': 'R$ 10 são os juros de um mês. São 3 meses.',
                    'R$ 15': 'Você fez 3 × 5. Mas 5% de R$ 200 são R$ 10, não R$ 5.',
                    'R$ 210': 'Aqui estão os R$ 200 e os juros de um mês. A pergunta pede só os juros, de 3 meses.',
                    'R$ 230': 'Aqui entraram os R$ 200 emprestados. A pergunta pede só os juros.',
                },
                '10% de R$ 200 são R$ 20. Então 5%, que é a metade, são R$ 10. Nos juros simples, o valor é igual todo mês: 3 × 10 = R$ 30.'),
        questao('Título público e CDB', 20,
                'Júlio tem um título do Tesouro e um CDB de um banco. Em qual deles o dinheiro emprestado vai para o governo?',
                'No título do Tesouro.',
                {
                    'No CDB.': 'Quem compra um CDB empresta ao banco, não ao governo.',
                    'Nos dois, porque valem em reais.': 'Os dois valem em reais, mas cada um empresta para alguém diferente.',
                    'No que tiver o prazo mais longo.': 'O prazo diz quando o dinheiro volta. Não diz quem ficou com ele.',
                    'Em nenhum dos dois.': 'Um deles é um empréstimo ao governo federal: o que é do Tesouro.',
                },
                'Quem compra um título do Tesouro empresta ao governo federal. Quem compra um CDB empresta ao banco.'),
        questao('Sinais de golpe', 25,
                'Um anúncio promete dobrar o dinheiro até amanhã e pede segredo. O que fazer?',
                'Não pagar nada e contar para a família.',
                {
                    'Pagar pouco, só para testar.': 'Quem paga pouco também perde. E o golpista costuma pedir mais depois.',
                    'Pagar logo, antes que a oferta acabe.': 'A pressa faz parte do golpe: ela não deixa você pensar.',
                    'Ver se o anúncio tem muitas curtidas.': 'Curtidas podem ser compradas. Elas não provam que a oferta é verdadeira.',
                    'Aceitar, se aparecer o nome de um banco.': 'Qualquer pessoa pode copiar o nome e a marca de um banco.',
                },
                'Ganho alto demais, pressa e segredo são sinais de golpe. Investimento de verdade não promete dobrar o dinheiro em um dia.'),
        questao('Dia do rendimento da poupança', 29,
                'Helena depositou R$ 100 na poupança no dia 5. No dia 2 do mês seguinte, tirou tudo. O que aconteceu com o rendimento desse mês?',
                'Não recebeu, pois faltou chegar ao dia 5.',
                {
                    'Recebeu o rendimento inteiro.': 'O rendimento só entra quando o depósito completa um mês, no dia 5.',
                    'Recebeu metade do rendimento.': 'A poupança não paga uma parte do mês. Antes do dia 5, não entra nada.',
                    'Recebeu no dia em que tirou o dinheiro.': 'Tirar o dinheiro não faz o rendimento entrar. O que conta é chegar ao dia 5.',
                    'Vai receber no dia 5, mesmo sem saldo.': 'No dia 5, a conta já está vazia. Sem dinheiro na conta, não há rendimento.',
                },
                'O rendimento da poupança entra no dia do aniversário do depósito. Aqui, é o dia 5. Helena tirou o dinheiro três dias antes.'),
        questao('Taxa que já se conhece', 17,
                'O investimento A rende 8% ao ano. O B rende 100% do CDI. O C rende o IPCA mais 3% ao ano. Em qual deles já se conhece a taxa inteira no dia da aplicação?',
                'Só no A.',
                {
                    'Só no B.': 'O CDI muda com o tempo. Hoje ninguém sabe quanto ele vai ser.',
                    'Só no C.': 'Os 3% já são conhecidos. Mas o IPCA, que mede os preços, ainda vai mudar.',
                    'No A e no C.': 'No C, só uma parte é conhecida: os 3%. O IPCA ainda vai mudar.',
                    'Nos três.': 'O CDI e o IPCA mudam com o tempo. Só uma das três taxas já está pronta.',
                },
                'No A, os 8% já estão combinados: ele é prefixado. O B depende do CDI, e o C depende do IPCA. Os dois mudam com o tempo.'),
        questao('Limite da proteção', 22,
                'Júlio tem R$ 200 mil em um CDB do Banco Sol e R$ 100 mil em outro CDB do mesmo banco. O FGC protege até R$ 250 mil de cada pessoa em cada grupo de bancos. Sem contar os juros, quanto fica de fora?',
                'R$ 50 mil',
                {
                    'R$ 0': 'Cada CDB cabe no limite. Mas os dois são do mesmo banco, e o limite vale para a soma.',
                    'R$ 100 mil': 'O segundo CDB não fica todo de fora. R$ 50 mil dele ainda cabem no limite.',
                    'R$ 250 mil': 'Essa é a parte protegida. A pergunta pede o que fica de fora.',
                    'R$ 300 mil': 'Esse é o total dos dois CDBs. A maior parte está protegida.',
                },
                'Os dois CDBs são do mesmo banco e se somam: 200 + 100 = R$ 300 mil. O FGC protege R$ 250 mil. Ficam de fora 300 − 250 = R$ 50 mil.'),
        questao('O preço da ação pode cair', 23,
                'Júlio comprou ações de uma loja. Agora a loja está perdendo muitos clientes. O que pode acontecer com o preço dessas ações?',
                'Pode cair, pois a loja deve vender menos.',
                {
                    'Não muda, pois a ação já foi comprada.': 'Comprar não prende o preço. Ele muda conforme as pessoas compram e vendem a ação.',
                    'Sobe, pois sobram mais produtos na loja.': 'Produto parado não ajuda a loja. Vendendo menos, ela costuma ganhar menos.',
                    'Fica igual ao preço de um produto da loja.': 'O preço da ação não é o preço do que a loja vende. São coisas diferentes.',
                    'Volta ao preço da compra, pois a loja garante.': 'A loja não garante o preço. Quem compra ação pode perder dinheiro.',
                },
                'Quem compra ação vira sócio, dono de uma pequena parte. Se a loja vai mal, menos gente quer a ação, e o preço pode cair.'),
        questao('O índice é uma cesta de ações', 24,
                'O Ibovespa mostra como anda um grupo de ações da bolsa. Hoje ele subiu, mas uma ação do grupo caiu. Como isso é possível?',
                'Outras ações do grupo subiram o bastante.',
                {
                    'A ação que caiu saiu do grupo na hora.': 'O grupo só é revisto de tempos em tempos. Cair um dia não tira a ação dele.',
                    'O Ibovespa mede quanto cada loja vendeu.': 'Ele olha o preço das ações. Não olha as vendas das lojas.',
                    'O Ibovespa mede só a ação que mais subiu.': 'Ele junta muitas ações. Cada uma conta uma parte no resultado.',
                    'É um engano, pois todas mudam juntas.': 'Cada ação tem o seu preço. No mesmo dia, umas sobem e outras caem.',
                },
                'O Ibovespa junta o resultado de muitas ações. Se as que subiram pesam mais que a que caiu, ele sobe.'),
    ]


def inventor():
    return [
        questao('Troco com entrega', 26,
                'Na feira da escola, um kit custa R$ 60 e a entrega custa R$ 6. A equipe tem R$ 76. Quanto sobra depois da compra?',
                'R$ 10',
                {
                    'R$ 6': 'R$ 6 é só o preço da entrega.',
                    'R$ 16': 'Você tirou só o kit. Faltou a entrega de R$ 6.',
                    'R$ 22': 'Você tirou o kit e somou a entrega. A entrega também é gasto.',
                    'R$ 66': 'Esse é o total da compra. Falta tirar dos R$ 76.',
                },
                'O kit com a entrega custa 60 + 6 = R$ 66. Sobram 76 − 66 = R$ 10.'),
        questao('Desconto em porcentagem', 8,
                'Uma conta de R$ 250 tem 10% de desconto para quem paga hoje. Quanto se paga hoje?',
                'R$ 225',
                {
                    'R$ 25': 'R$ 25 é o desconto. Falta tirar dos R$ 250.',
                    'R$ 200': 'Aqui saíram R$ 50, que são 20% de R$ 250.',
                    'R$ 240': 'Você tirou R$ 10. Mas 10% de R$ 250 são R$ 25.',
                    'R$ 275': 'Você somou os R$ 25. Desconto diminui o preço.',
                },
                '10% de R$ 250 são R$ 25. Com o desconto, 250 − 25 = R$ 225.'),
        questao('O que já saiu do caixa', 4,
                'Na feira da escola, a equipe recebeu R$ 250. Os materiais custam R$ 90, e metade já foi paga. Quanto há no caixa agora?',
                'R$ 205',
                {
                    'R$ 45': 'R$ 45 é o que já foi pago. Falta tirar dos R$ 250.',
                    'R$ 160': 'Você tirou os R$ 90 inteiros. Só metade já saiu do caixa.',
                    'R$ 250': 'Esse era o dinheiro antes do pagamento. Metade dos materiais já foi paga.',
                    'R$ 295': 'Você somou os R$ 45. Pagamento tira dinheiro do caixa.',
                },
                'Metade de R$ 90 são R$ 45. No caixa há 250 − 45 = R$ 205. A outra metade ainda vai sair.'),
        questao('Aumento em porcentagem', 8,
                'Uma cesta de frutas custava R$ 60 e passou a custar R$ 66. De quanto por cento foi o aumento?',
                '10%',
                {
                    '5%': '5% de R$ 60 são só R$ 3. O preço subiu R$ 6.',
                    '6%': 'O preço subiu R$ 6, não 6%. Compare esses R$ 6 com os R$ 60 de antes.',
                    '9%': 'Você comparou os R$ 6 com o preço novo. O aumento se compara com o preço antigo, de R$ 60.',
                    '110%': 'O preço novo é 110% do antigo. O aumento é só a parte que passou de 100%.',
                },
                'O preço subiu 66 − 60 = R$ 6. Como 10% de R$ 60 são R$ 6, o aumento foi de 10%.'),
        questao('Compra no cartão entra no orçamento', 4,
                'Em março, Júlio comprou um tênis no cartão de crédito. A fatura vence em abril. Quando essa compra entra no orçamento dele?',
                'Já em março, com o valor e a data da fatura.',
                {
                    'Só no mês em que a fatura for paga.': 'Se deixar para abril, Júlio pode gastar em março um dinheiro que já tem dono.',
                    'Só se ele pagar a fatura com atraso.': 'O atraso traz juros. Mas a compra conta mesmo com a fatura em dia.',
                    'Só quando o limite do cartão acabar.': 'O limite é quanto o banco deixa gastar. Ele não é dinheiro de Júlio.',
                    'Nunca, porque quem paga é o banco.': 'O banco paga a loja, e depois Júlio paga o banco, na fatura.',
                },
                'A compra foi feita em março, e a conta chega em abril. Anotar logo separa o dinheiro da fatura e evita gastar duas vezes o mesmo valor.'),
        questao('Juros simples', 9,
                'Helena aplicou R$ 250 a juros simples de 10% ao ano. Quanto ela ganha só de juros em 3 anos?',
                'R$ 75',
                {
                    'R$ 25': 'R$ 25 são os juros de um ano. São 3 anos.',
                    'R$ 30': 'Você fez 3 × 10. Mas 10% de R$ 250 são R$ 25 por ano, não R$ 10.',
                    'R$ 82,75': 'Essa é a conta dos juros compostos. Nos juros simples, os 10% são sempre sobre os R$ 250.',
                    'R$ 325': 'Esse é o saldo no fim. A pergunta pede só os juros.',
                },
                '10% de R$ 250 são R$ 25 por ano. Em 3 anos, são 3 × 25 = R$ 75.'),
        questao('Meta com depósitos', 6,
                'A equipe quer juntar R$ 250 para a feira. Já tem R$ 90 e vai guardar R$ 60 por mês, durante 3 meses. No fim, quanto vai passar da meta?',
                'R$ 20',
                {
                    'R$ 90': 'R$ 90 é o que a equipe já tinha no começo.',
                    'R$ 160': 'R$ 160 é o que falta no começo: 250 − 90.',
                    'R$ 180': 'R$ 180 são os três depósitos. Faltou somar os R$ 90 que já havia.',
                    'R$ 270': 'Esse é o total guardado. A pergunta pede só o que passa dos R$ 250.',
                },
                'Os três depósitos somam 3 × 60 = R$ 180. Com os R$ 90 do começo, são R$ 270. Passa da meta em 270 − 250 = R$ 20.'),
        questao('Rendimento e inflação no mesmo período', 12,
                'Em um ano, o dinheiro de Helena rendeu 6%, já sem o imposto. No mesmo ano, os preços subiram 8%. O que mudou para ela?',
                'Tem mais reais, mas compra menos.',
                {
                    'Tem mais reais e compra mais.': 'Ela tem mais reais. Mas os preços subiram mais que o dinheiro dela.',
                    'Tem menos reais e compra menos.': 'O dinheiro rendeu 6%. Em reais, ela tem mais que antes.',
                    'Tem menos reais, mas compra mais.': 'É o contrário: os reais aumentaram, e os preços subiram ainda mais.',
                    'Tem os mesmos reais e compra menos.': 'Ela compra menos, sim. Mas o dinheiro rendeu 6% e não ficou igual.',
                },
                'Quem tinha R$ 100 ficou com R$ 106. Mas o que custava R$ 100 passou a custar R$ 108. O dinheiro cresceu menos que os preços.'),
        questao('Juros compostos', 10,
                'Júlio aplicou R$ 250 a juros compostos de 10% ao ano. Qual é o saldo depois de 2 anos?',
                'R$ 302,50',
                {
                    'R$ 52,50': 'Esses são só os juros. O saldo inclui os R$ 250 aplicados.',
                    'R$ 270': 'Você somou R$ 10 por ano. A taxa é de 10%, e 10% de R$ 250 são R$ 25.',
                    'R$ 275': 'Esse é o saldo depois de um ano. Falta o segundo.',
                    'R$ 300': 'Essa é a conta dos juros simples. No segundo ano, os 10% são sobre R$ 275.',
                },
                'No primeiro ano, 250 + 25 = R$ 275. No segundo, 10% de R$ 275 são R$ 27,50. O saldo chega a R$ 302,50.'),
        questao('Quanto custa a mais a prazo', 11,
                'À vista, um jogo custa R$ 200. A prazo, são R$ 50 de entrada e 3 parcelas de R$ 60. Quanto por cento a mais custa a prazo?',
                '15%',
                {
                    '13%': 'Você comparou os R$ 30 a mais com o total a prazo. A comparação é com o preço à vista.',
                    '25%': 'R$ 50 são 25% de R$ 200. Mas R$ 50 é a entrada, não a diferença.',
                    '30%': 'São R$ 30 a mais, não 30%. Compare os R$ 30 com os R$ 200 à vista.',
                    '115%': 'O total a prazo é 115% do preço à vista. A pergunta pede só a parte a mais.',
                },
                'A prazo, são 50 + 3 × 60 = R$ 230, ou R$ 30 a mais. 10% de R$ 200 são R$ 20, e 5% são R$ 10. Juntos, 15%.'),
        questao('Quem deve a quem', 20,
                'O aplicativo do Banco Sol vende um CDB feito pelo Banco Lua. Quem tem de devolver o dinheiro a quem comprou?',
                'O Banco Lua.',
                {
                    'O Banco Sol.': 'O Banco Sol só vendeu, como uma loja. Quem pegou o dinheiro emprestado foi outro banco.',
                    'Os dois bancos, metade cada um.': 'Vender não divide a dívida. Ela é toda de quem fez o CDB.',
                    'O governo federal.': 'O governo deve nos títulos do Tesouro. CDB é dívida de banco.',
                    'A bolsa de valores.': 'A bolsa é o lugar onde se compram e vendem ações. Ela não fez esse CDB.',
                },
                'Quem faz o CDB pega o dinheiro emprestado e tem de devolver. Aqui, foi o Banco Lua.'),
        questao('Título que acompanha a inflação', 30,
                'Júlio quer um título público que acompanhe a alta dos preços e ainda pague uma taxa combinada. Qual combina com ele?',
                'Tesouro IPCA+',
                {
                    'Tesouro Selic': 'O Tesouro Selic acompanha a taxa básica de juros, não os preços.',
                    'Tesouro Prefixado': 'No Prefixado, a taxa inteira é combinada no começo. Ela não acompanha os preços.',
                    'Uma LCI': 'Quem compra uma LCI empresta a um banco. Ela não é título público.',
                    'Um CDB': 'Quem compra um CDB empresta a um banco. Ele não é título público.',
                },
                'O IPCA mede a alta dos preços. O Tesouro IPCA+ paga essa alta e mais uma taxa combinada no começo.'),
        questao('Carência e vencimento', 44,
                'Um investimento tem carência de 90 dias e vence em um ano. Depois da carência, dá para resgatar em qualquer dia. Quando é possível fazer o primeiro resgate?',
                'Depois de completar 90 dias.',
                {
                    'No dia da aplicação.': 'Carência é tempo de espera. Nesse dia, ela está só começando.',
                    'Depois de 30 dias.': 'Com 30 dias, ainda faltam 60 para a carência acabar.',
                    'Só depois de um ano.': 'Um ano é o vencimento, o fim do contrato. Aqui o resgate pode vir antes.',
                    'Depois de um ano e 90 dias.': 'Os dois prazos não se somam. A carência corre dentro do ano.',
                },
                'Carência é o tempo em que o dinheiro fica preso. Passados os 90 dias, o resgate fica livre até o vencimento.'),
        questao('Risco de crédito', 16,
                'Uma empresa pegou dinheiro emprestado com Helena. No dia combinado, a empresa ficou sem dinheiro para pagar. Que risco apareceu?',
                'O risco de crédito.',
                {
                    'O risco de liquidez.': 'Liquidez é a facilidade de vender o investimento e pegar o dinheiro. Aqui, quem deve não pagou.',
                    'O risco de mercado.': 'Esse é o risco de o preço mudar antes do fim do prazo. Aqui, o problema foi o pagamento.',
                    'O risco de inflação.': 'Esse é o risco de o dinheiro voltar comprando menos. Aqui, ele nem voltou.',
                    'O risco de câmbio.': 'Câmbio é a troca de moedas, como real por dólar. Aqui não há outra moeda.',
                },
                'Risco de crédito é a chance de quem deve não pagar. Ele existe mesmo com a data e o valor combinados.'),
        questao('Taxa que muda', 17,
                'Um CDB paga 90% do CDI, uma taxa que muda com o tempo. O que já se sabe no dia da aplicação?',
                'A regra da conta, que é 90% do CDI.',
                {
                    'O valor em reais no fim do prazo.': 'O CDI ainda vai mudar. Sem ele, não dá para saber o valor no fim.',
                    'Que o dinheiro vai crescer 90%.': 'São 90% do CDI, não 90% do dinheiro. Com o CDI a 10%, o ganho é de 9%.',
                    'Que o CDI não vai cair.': 'O CDI pode subir ou cair. O contrato não promete isso.',
                    'Que ele vai render mais que a inflação.': 'A inflação também muda. No começo, ninguém sabe qual das duas vai ser maior.',
                },
                'A regra já está combinada, mas o número depende do CDI. Se o CDI for de 10% no ano, por exemplo, o CDB rende 9%.'),
        questao('Debênture', 21,
                'O aplicativo de um banco vende uma debênture de uma fábrica. Quem deve o dinheiro? O FGC protege?',
                'A fábrica deve, e o FGC não protege.',
                {
                    'A fábrica deve, e o FGC protege.': 'Quem deve é mesmo a fábrica. Mas a venda no aplicativo do banco não dá a proteção do FGC.',
                    'O banco deve, e o FGC protege.': 'O banco só vendeu. A dívida é da fábrica, e o FGC não protege debênture.',
                    'O banco deve, e o FGC não protege.': 'O FGC não protege mesmo. Mas quem pegou o dinheiro emprestado foi a fábrica.',
                    'Ninguém deve, pois quem compra vira sócio.': 'Vira sócio quem compra ação. Quem compra debênture empresta, e a fábrica tem de pagar.',
                },
                'Debênture é um empréstimo a uma empresa. Aqui, quem deve é a fábrica. O FGC cobre produtos de banco, como CDB, LCI e poupança.'),
        questao('Aniversário da poupança', 29,
                'Helena depositou R$ 1.000 na poupança no dia 10. No dia 4 do mês seguinte, tirou R$ 400. No dia 10, o rendimento entra sobre qual valor?',
                'R$ 600, o menor saldo do mês.',
                {
                    'R$ 1.000, o maior saldo do mês.': 'Os R$ 400 saíram antes do dia 10. Eles não completaram o mês.',
                    'R$ 400, o valor que saiu.': 'Esses R$ 400 já não estão na conta. Rende o que ficou.',
                    'R$ 800, a média dos dois saldos.': 'A poupança não faz média. Ela usa o menor saldo do mês.',
                    'R$ 0, pois houve um saque.': 'O saque só tira o rendimento da parte que saiu. O resto ficou o mês inteiro.',
                },
                'Só rende o dinheiro que ficou o mês todo. Depois do saque, restaram 1.000 − 400 = R$ 600.'),
        questao('Selic e parcela fixa', 13,
                'O Copom baixou a meta da Selic. Júlio tem um empréstimo com parcela fixa de R$ 120. Quanto ele paga no mês seguinte?',
                'R$ 120, como está no contrato.',
                {
                    'Menos de R$ 120, pois a Selic caiu.': 'A Selic mexe com os juros dos contratos novos. A parcela fixa já estava combinada.',
                    'Mais de R$ 120, para o banco não perder.': 'O banco não pode mudar uma parcela fixa por causa da Selic.',
                    'Nada, até a próxima reunião do Copom.': 'A reunião do Copom não adia contas. A parcela vence no dia combinado.',
                    'O valor que o Copom decidir.': 'O Copom decide a meta da Selic. Ele não muda o contrato de cada pessoa.',
                },
                'O Copom decide a meta da Selic, que influencia os juros dos contratos novos. Na parcela fixa, vale o que foi combinado.'),
        questao('Ação e dividendo', 23,
                'Júlio comprou uma ação por R$ 40, recebeu R$ 3 de dividendo e vendeu a ação por R$ 38. Sem custos, qual foi o resultado?',
                'Ganhou R$ 1.',
                {
                    'Ganhou R$ 3.': 'R$ 3 é só o dividendo. A venda foi por R$ 2 a menos que a compra.',
                    'Ganhou R$ 41.': 'R$ 41 é tudo o que entrou. Falta tirar os R$ 40 da compra.',
                    'Perdeu R$ 2.': 'Você comparou só os preços, 40 e 38. Faltou o dividendo de R$ 3.',
                    'Perdeu R$ 5.': 'Você tirou o dividendo. Dividendo é dinheiro que entra.',
                },
                'Entraram 38 + 3 = R$ 41. A ação custou R$ 40. O ganho foi de 41 − 40 = R$ 1.'),
        questao('Fundo imobiliário', 36,
                'Helena comprou uma cota de um FII, um fundo que investe em imóveis. Dedé pensa que ela vai receber um aluguel fixo e garantido. O que está errado nessa ideia?',
                'O pagamento e o preço da cota podem mudar.',
                {
                    'O pagamento só muda uma vez por ano.': 'Ele pode mudar de um mês para o outro, conforme o que o fundo recebe.',
                    'Quem garante o dinheiro da cota é o FGC.': 'O FGC cobre produtos de banco, como o CDB. Cota de fundo não entra.',
                    'O preço da cota só muda se um prédio for vendido.': 'A cota é negociada na bolsa. O preço pode mudar todo dia.',
                    'Nada, pois todo FII paga sempre o mesmo valor.': 'Se uma sala fica vazia, entra menos aluguel. O pagamento pode diminuir.',
                },
                'O fundo divide o que recebe de aluguel. Se um imóvel fica vazio, entra menos. E o preço da cota sobe e desce na bolsa.'),
    ]


def explorador():
    """Cada questão diz o assunto e a missão do Básico da Vila que o treina."""
    return [
        questao('Troco com cédulas', 1,
                'Dedé comprou um lanche de 13 reais e pagou com uma cédula de 20. Qual grupo vale o mesmo que o troco?',
                'Uma cédula de 5 e uma de 2 reais.',
                {
                    'Três cédulas de 2 reais.': 'Três cédulas de 2 valem 6. Falta 1 real.',
                    'Uma cédula de 5 e duas de 2 reais.': 'Uma de 5 e duas de 2 valem 9. Passou 2 reais.',
                    'Uma cédula de 10 reais.': 'Uma cédula de 10 passa do troco.',
                    'Uma cédula de 2 e uma moeda de 1 real.': 'Uma de 2 e uma moeda de 1 valem 3. Ainda falta.',
                },
                'De 13 até 20 faltam 7 reais. Uma cédula de 5 e uma de 2 valem 7.'),
        questao('Senha e código são segredo', 25,
                'Uma mensagem pede seu código de acesso para liberar um prêmio. O que fazer primeiro?',
                'Deixar o código em segredo e pedir ajuda a um adulto de confiança.',
                {
                    'Responder com o código, mas sem o nome.': 'O código já abre a sua conta. Não é preciso saber o nome.',
                    'Mandar só metade do código.': 'Nenhuma parte do código pode ser enviada.',
                    'Abrir o link para ver se aparece um logotipo.': 'O desenho da empresa pode ser copiado. O link pode ser um golpe.',
                    'Enviar o código e depois apagar a mensagem.': 'Apagar a mensagem não apaga o código que já foi enviado.',
                },
                'O código abre a sua conta. Quem pede código em troca de prêmio quer enganar.'),
        questao('Quanto sobra', 4,
                'Dedé tinha 23 reais. Pagou 8 reais por papel e 6 reais por tinta. Quanto sobrou?',
                'R$ 9,00',
                {
                    'R$ 15,00': 'Você tirou só o papel: 23 menos 8. Falta tirar a tinta.',
                    'R$ 17,00': 'Você tirou só a tinta: 23 menos 6. Falta tirar o papel.',
                    'R$ 14,00': 'Esse é o total que Dedé gastou: 8 mais 6.',
                    'R$ 23,00': 'Esse é o dinheiro que ele tinha antes de comprar.',
                },
                'O papel e a tinta somam 14 reais. 23 menos 14 dá 9.'),
        questao('Preços que sobem', 18,
                'A cesta de compras das famílias ficou mais cara neste mês. Que número acompanha essa mudança nos preços?',
                'O IPCA.',
                {
                    'O PIB.': 'O PIB é o valor de tudo o que o país produz em um ano.',
                    'A Selic.': 'A Selic é a principal taxa de juros do Brasil.',
                    'O Ibovespa.': 'O Ibovespa é o placar de um grupo de ações.',
                    'O CDI.': 'O CDI é a taxa de juros dos empréstimos entre bancos.',
                },
                'O IPCA mede os preços do que as famílias compram. Quando eles sobem, é a inflação.'),
        questao('Desconto de 10%', 8,
                'Um jogo custa 30 reais e está com 10% de desconto. Quanto se paga?',
                'R$ 27,00',
                {
                    'R$ 30,00': 'Esse é o preço sem o desconto.',
                    'R$ 3,00': 'Esse é o desconto. A pergunta é quanto se paga.',
                    'R$ 33,00': 'Você juntou o desconto. Ele sai do preço.',
                    'R$ 20,00': 'Você tirou 10 reais. 10% é uma de dez partes iguais do preço.',
                },
                'Reparta 30 em dez partes iguais. Cada parte vale 3 reais. 30 menos 3 dá 27.'),
        questao('O que a Selic faz', 13,
                'O Copom, do Banco Central, aumentou a meta da Selic. O que costuma acontecer com quem vai pegar dinheiro emprestado?',
                'Pegar emprestado costuma ficar mais caro.',
                {
                    'O empréstimo deixa de ter juros.': 'É o contrário. Quando a Selic sobe, os juros costumam subir também.',
                    'O dinheiro na carteira dobra.': 'A Selic muda os juros. Ela não põe dinheiro na carteira.',
                    'Todos os preços caem no mesmo dia.': 'A Selic mexe primeiro nos juros. Os preços não caem todos de uma vez.',
                    'O banco deixa de cobrar a dívida.': 'A dívida continua. Quem pegou emprestado precisa devolver.',
                },
                'A Selic é a principal taxa de juros do Brasil. Quando ela sobe, os empréstimos costumam ficar mais caros.'),
        questao('Semanas até a meta', 6,
                'Dedé quer juntar 28 reais e já tem 12. Vai guardar 4 reais por semana. Quantas semanas faltam?',
                '4 semanas',
                {
                    '3 semanas': 'Em 3 semanas entram 12 reais. Dedé chega a 24. Ainda falta.',
                    '5 semanas': 'Em 5 semanas entram 20 reais. Dedé chega a 32. Passou.',
                    '7 semanas': 'Em 7 semanas entram 28 reais. Mas Dedé já tinha 12.',
                    '12 semanas': 'O 12 é o dinheiro que ele já tem. A pergunta é quantas semanas.',
                },
                'De 12 até 28 faltam 16 reais. Conte de 4 em 4: 4, 8, 12, 16. São 4 semanas.'),
        questao('Juro simples', 9,
                'Um empréstimo de 100 reais tem juro simples de 10% ao mês. Ele será pago todo de uma vez, depois de 2 meses. Quanto será devolvido?',
                'R$ 120,00',
                {
                    'R$ 20,00': 'Esse é só o juro dos 2 meses. Falta devolver os 100 reais.',
                    'R$ 102,00': 'Você juntou o 2 dos meses. O juro é de 10 reais por mês.',
                    'R$ 110,00': 'Esse é o total depois de 1 mês. São 2 meses.',
                    'R$ 121,00': 'No juro simples, os dois meses têm o mesmo juro: 10 e 10.',
                },
                '10% de 100 é 10. São 10 reais em cada mês. 100 mais 10 mais 10 dá 120.'),
        questao('Aniversário da poupança', 29,
                'A família guardou dinheiro na poupança no dia 5. No dia 20 do mesmo mês, tirou tudo. O que ela levou?',
                'Só o que guardou.',
                {
                    'O que guardou e o rendimento de um mês.': 'O mês ainda não tinha terminado. O rendimento entraria no dia 5 do outro mês.',
                    'O que guardou e o rendimento de um ano.': 'Passaram só 15 dias. Um ano tem 12 meses.',
                    'A metade do que guardou.': 'Na poupança, dá para tirar todo o dinheiro guardado.',
                    'Só o rendimento.': 'O rendimento ainda não tinha entrado. O dinheiro guardado é da família.',
                },
                'Na poupança, o rendimento entra no dia do aniversário. No dia 20, um mês ainda não tinha passado.'),
        questao('Tesouro Direto', 20,
                'Quem compra um título público no Tesouro Direto empresta dinheiro para quem?',
                'Para o governo.',
                {
                    'Para um banco.': 'Quem empresta para um banco compra um CDB.',
                    'Para uma fábrica.': 'Quem empresta para uma empresa compra uma debênture.',
                    'Para a bolsa de valores.': 'Na bolsa se compram e vendem ações. Ela não é quem recebe esse empréstimo.',
                    'Para uma cooperativa.': 'O depósito na cooperativa se chama RDC.',
                },
                'Título público é um empréstimo que você faz ao governo. O Tesouro Nacional recebe o dinheiro e depois devolve.'),
        questao('Taxa prefixada', 17,
                'Qual destes combinados de renda fixa é prefixado?',
                'Rende 10% ao ano, já decidido no começo.',
                {
                    'Rende 100% do CDI.': 'O CDI pode mudar. Esse combinado segue o CDI.',
                    'Rende o mesmo que a Selic.': 'A Selic pode mudar. Esse combinado segue a Selic.',
                    'Rende o IPCA e mais 5% ao ano.': 'Os 5% estão decididos, mas o IPCA pode mudar. Esse é o híbrido.',
                    'Rende 50% do CDI.': 'A metade do CDI também muda quando o CDI muda.',
                },
                'Na prefixada, o número já está decidido no começo. Os outros combinados seguem um número que pode mudar.'),
        questao('Parte do CDI', 28,
                'A Debinha e o Dedé aplicaram o mesmo valor. A Debinha ganhou 40 reais com 100% do CDI. O Dedé tem 50% do CDI. Quanto o Dedé ganhou?',
                'R$ 20,00',
                {
                    'R$ 10,00': 'Você repartiu 40 em quatro partes. 50% é uma de duas partes iguais.',
                    'R$ 40,00': 'Esse é o ganho de Debinha, com 100% do CDI.',
                    'R$ 50,00': 'O 50 é a porcentagem. A pergunta é quantos reais.',
                    'R$ 90,00': 'Você juntou 40 e 50. O 50 é a porcentagem.',
                },
                '50% é a metade. A metade de 40 é 20.'),
        questao('O que o FGC protege', 22,
                'Uma família tem poupança, CDB, debênture e ação. O que o FGC protege, até um limite?',
                'A poupança e o CDB.',
                {
                    'A debênture e a ação.': 'As duas são de empresas. O FGC protege dinheiro guardado em bancos.',
                    'O CDB e a debênture.': 'O CDB tem proteção. A debênture é um empréstimo a uma empresa e fica de fora.',
                    'A poupança e a ação.': 'A poupança tem proteção. A ação é um pedacinho de uma empresa e fica de fora.',
                    'Os quatro.': 'A debênture e a ação não têm a proteção do FGC.',
                },
                'Se o banco quebrar, o FGC devolve o dinheiro da poupança e do CDB, até um limite.'),
        questao('Dividendo', 23,
                'A sorveteria teve lucro e dividiu uma parte entre os donos. Debinha tem uma ação e recebeu 1 ficha. Que nome tem essa ficha?',
                'Dividendo.',
                {
                    'Troco.': 'Troco é o que volta quando se paga a mais.',
                    'Desconto.': 'Desconto é o que sai do preço de uma compra.',
                    'Parcela.': 'Parcela é uma parte de um pagamento.',
                    'Empréstimo.': 'Empréstimo se devolve. Essa ficha é de Debinha.',
                },
                'Quem tem uma ação é dono de um pedacinho da empresa. A parte do lucro que ele recebe se chama dividendo.'),
        questao('O que o Ibovespa mostra', 24,
                'O Ibovespa subiu hoje. O que essa notícia conta?',
                'Um grupo de ações da B3 subiu, no conjunto.',
                {
                    'Todas as ações da B3 subiram.': 'O placar olha o grupo. Alguma ação pode ter caído.',
                    'A cesta de compras ficou mais cara.': 'Quem mede os preços das compras é o IPCA.',
                    'Todas as empresas tiveram lucro.': 'O Ibovespa mostra o preço das ações. Ele não conta o lucro de cada empresa.',
                    'Quem tem ação não perde mais dinheiro.': 'O preço das ações pode cair amanhã.',
                },
                'O Ibovespa é como o placar de um grupo de ações. O grupo pode subir mesmo com alguma ação em queda.'),
    ]


LEVELS = {
    'explorador': 'Anos Iniciais',
    'construtor': 'Anos Iniciais',
    'inventor': 'Nível1',
    'arquiteto': 'Nível2',
    'visionario': 'Nível3',
    'realizador': 'Percurso adulto',
}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8', newline='\n')


def voice(title, questions):
    paragraphs = [title, 'Escute a situação e cada alternativa antes de escolher.']
    for i, question in enumerate(questions, 1):
        paragraphs.extend([f'Questão {i}. {question["prompt"]}', *[
            f'Alternativa {chr(65+j)}. {option}' for j, option in enumerate(question['options'])
        ]])
    return '\n\n'.join(paragraphs) + '\n'


def generate():
    out = BASE/'avaliacoes'
    out.mkdir(parents=True, exist_ok=True)
    banks = [explorador(), construtor(), inventor(), arquiteto(), visionario(), realizador()]
    # O sorteio das letras e a troca de cenário não tornam uma questão inédita.
    used = set()
    prompts = set()
    for questions in banks:
        for question in questions:
            options = frozenset(question['options'])
            assert options not in used, f"Alternativas repetidas: {question['prompt']}"
            assert question['prompt'] not in prompts, question['prompt']
            prompts.add(question['prompt'])
            used.add(options)
    allsets = []
    for (band, level), questions in zip(LEVELS.items(), banks, strict=True):
        junior = band in ('explorador', 'construtor')
        assert len(questions) == (15 if junior else 20)
        title = 'Simulado de educação financeira'
        student_intro = ('Você pode deixar uma questão em branco e voltar a ela antes de entregar. '
                         'Consulte a correção depois da tentativa.')
        if band == 'realizador':
            student_intro = 'Este é o simulado final do percurso adulto. ' + student_intro
        else:
            student_intro += ' Para a OLITEF, confirme com a escola a etapa escolar e as condições de participação.'
        dataset = dict(key=f'olitef-{band}-simulado-autoral', publicName=title, internalLevel=level,
                       ageBand=band, state='autoria-local-nao-publicada', version=3,
                       durationMinutes=90 if junior else 100, questions=questions)
        student = [f'# {title} • {PROFILE_NAMES[band]}', '', student_intro, '']
        answer = ['# Respostas comentadas', '', f'Faixa {PROFILE_NAMES[band]}. Use depois da tentativa.', '']
        groups = [('MA01', 'FFFFMMDD'), ('MA02', 'FFFMD'), ('MA03', 'FF')] if junior else [
            ('MA01', 'FFFFFMMMDD'), ('MA02', 'FFFMMMDD'), ('MA03', 'FF')]
        labels = [(macro, rating) for macro, ratings in groups for rating in ratings]
        difficulty = {'F': ('fácil', 3), 'M': ('médio', 4), 'D': ('difícil', 5)}
        positions = list(range(5)) * (len(questions) // 5)
        rng = random.Random(dataset['key'])
        rng.shuffle(positions)
        while any(a == b == c for a, b, c in zip(positions, positions[1:], positions[2:])):
            rng.shuffle(positions)
        for i, (q, (macro, rating), position) in enumerate(zip(questions, labels, positions, strict=True), 1):
            grade, points = difficulty[rating]
            edition = f"v{dataset['version']}"
            q.update(key=f'{dataset["key"]}-{edition}-q{i:02d}', family=f'avaliacao-reservada-{band}-{edition}-{i}',
                     reservedForAssessment=True, macro=macro, targetDifficulty=grade, points=points)
            assert len(q['options']) == len(set(q['options'])) == 5
            alternatives = [option for option in q['options'] if option != q['correctAnswer']]
            rng.shuffle(alternatives)
            alternatives.insert(position, q['correctAnswer'])
            q['options'] = alternatives
            student += [f'## Questão {i}', '', q['prompt'], ''] + [
                f'- {chr(65+j)}. {option}' for j, option in enumerate(q['options'])
            ] + ['']
            letter = chr(65+q['options'].index(q['correctAnswer']))
            answer += [f'## Questão {i} • {letter}', '', q['correctAnswer'], '', q['explanation'], '']
        dataset['maximumPoints'] = sum(q['points'] for q in questions)
        write_json(out/f'{band}.json', dataset)
        for suffix, lines in [('simulado', student), ('correcao', answer)]:
            (out/f'{band}-{suffix}.md').write_text('\n'.join(lines), encoding='utf-8', newline='\n')
        (out/f'{band}-simulado.elevenlabs.txt').write_text(voice(title, questions), encoding='utf-8', newline='\n')
        allsets.append(dataset)
    adult = allsets[-1]
    write_json(out/'encaminhamento-realizador.json', dict(
        publicName='Revisão final de educação financeira', profile='realizador',
        routing='Percurso adulto único, com simulado próprio ao final e revisão complementar por tema.',
        requiresSchoolYearSelection=False, finalAssessment=adult['key'],
        complementarySets={x['internalLevel']: x['key'] for x in allsets[:-1]},
        officialEligibility='A preparação comum não altera a elegibilidade da prova oficial, definida no regulamento.'))
    write_json(out/'catalogo-reservado.json', allsets)
    return allsets


def young_challenge():
    """O desafio da Faísca é jogo: uma pergunta por vez, três cartas desenhadas e a voz do Zappy."""
    def p(icon, value=None):
        return dict(icon=icon) if value is None else dict(icon=icon, value=value)

    # (tema, pergunta, desenho da pergunta, três cartas, lugar da certa, dica, explicação)
    # Carta: (o que o Zappy lê, desenho, recado se for engano).
    cases = [
        ('orcamento', 'O Dedé tem seis moedinhas. Ele compra um suco e um pão. Quantas sobram?',
         [p('leo'), p('carteira', 6), p('suco', 3), p('pao', 1)],
         [('Quatro', [p('moeda', 4)], 'Quatro é o que ele gastou. A pergunta é quanto sobra.'),
          ('Três', [p('moeda', 3)], 'Três sobram depois do suco. Falta pagar o pão.'),
          ('Duas', [p('moeda', 2)], '')], 2,
         'Pague o suco primeiro. Depois pague o pão. Conte o que ficou.',
         'Isso! O suco leva três e o pão leva uma. De seis, sobram duas.'),
        ('precos', 'O Dedé quer um suco. Qual compra gasta menos moedinhas?',
         [p('leo'), p('suco')],
         [('Suco de duas e entrega de três', [p('suco', 2), p('moto', 3)],
           'Duas do suco e três da entrega: são cinco. Tem outra que gasta menos.'),
          ('Suco de quatro, sem entrega', [p('suco', 4)], ''),
          ('Suco de três e entrega de três', [p('suco', 3), p('moto', 3)],
           'Três do suco e três da entrega: são seis. É a que gasta mais.')], 1,
         'A entrega também custa. Junte o suco com a entrega.',
         'Isso! Quatro é menos que cinco e menos que seis.'),
        ('metas', 'A bola custa seis moedinhas. O cofrinho já tem duas. Quantas faltam?',
         [p('bola', 6), p('cofrinho', 2)],
         [('Quatro', [p('moeda', 4)], ''),
          ('Duas', [p('moeda', 2)], 'Duas já estão no cofrinho. Conte só as que faltam.'),
          ('Seis', [p('moeda', 6)], 'Seis é o preço da bola. O cofrinho já tem duas.')], 0,
         'Comece no dois e conte até o seis. Quantas moedinhas você contou?',
         'Isso! Duas e mais quatro são seis.'),
        ('pagamentos', 'O suco custa duas moedinhas. A conta do cartão está vazia. O que a Debinha faz para pagar?',
         [p('lia'), p('suco', 2), p('cartao'), p('conta', 0)],
         [('Passa o cartão assim mesmo', [p('cartao')],
           'O cartão usa o dinheiro da conta. Ela está vazia.'),
          ('Põe duas moedinhas na conta', [p('moeda', 2), p('conta')], ''),
          ('Põe uma moedinha na conta', [p('moeda', 1), p('conta')],
           'O suco custa duas. Com uma só, ainda falta.')], 1,
         'O cartão só paga com o dinheiro que está na conta.',
         'Isso! Com duas moedinhas na conta, o cartão paga o suco.'),
        ('titulos-publicos', 'A Debinha comprou um título público. Ela emprestou uma moedinha ao governo. Quem combinou devolver?',
         [p('lia'), p('moeda'), p('governo')],
         [('O governo', [p('governo')], ''),
          ('A Debinha', [p('lia')], 'A Debinha emprestou. Ela vai receber de volta.'),
          ('A loja', [p('loja')], 'A loja não entrou neste empréstimo.')], 0,
         'Quem pega emprestado é quem devolve.',
         'Isso! O governo pegou a moedinha emprestada. Ele combinou devolver.'),
        ('acoes', 'Um pedacinho da padaria se chama ação. O que o preço da ação pode fazer?',
         [p('loja'), p('acao', 2)],
         [('Só subir', [p('acao', 2), p('acao', 3), p('acao', 4)],
           'Se a padaria vender pouco, o preço pode descer.'),
          ('Ficar sempre igual', [p('acao', 2), p('acao', 2), p('acao', 2)],
           'O preço muda. Ele não fica parado.'),
          ('Subir e descer', [p('acao', 2), p('acao', 4), p('acao', 1)], '')], 2,
         'Pense na padaria. Num dia ela vende muito. No outro, vende pouco.',
         'Isso! O preço da ação pode subir e pode descer.'),
    ]
    questions = []
    for i, (topic, prompt, scene, cards, right, hint, explanation) in enumerate(cases, 1):
        assert [bool(engano) for _, _, engano in cards] == [k != right for k in range(3)]
        questions.append(dict(
            key=f'faisca-desafio-v2-q{i}', family=f'encerramento-faisca-{topic}', prompt=prompt,
            responseType='choice', options=[label for label, _, _ in cards],
            correctAnswer=cards[right][0], explanation=explanation,
            visualCards=[('Dica', hint)],
            access='A criança faz sozinha: o Zappy lê a pergunta e cada carta. Sem nota e sem limite de tempo.',
            jogo=dict(
                hints=[hint],
                config=dict(mechanic='planejamento', steps=[dict(
                    mode='escolha', ask=prompt, scene=scene,
                    options=[dict(pieces=pieces, label=label, effect=label, speech=f'{label}.')
                             for label, pieces, _ in cards])]),
                solution=dict(mechanic='planejamento', explanation=explanation, rules=[dict(
                    accepted=[[right]], hint=hint,
                    enganos=[engano or explanation for _, _, engano in cards])]))))
    out = BASE/'avaliacoes'
    title = 'Desafio das pequenas escolhas'
    write_json(out/'faisca-desafio.json', dict(
        publicName=title, ageBand='faisca', version=2, state='autoria-local-nao-publicada',
        kind='desafio-de-compreensao-sem-nota', notFormalExam=True, questions=questions))
    (out/'faisca-desafio.elevenlabs.txt').write_text(voice(title, questions), encoding='utf-8', newline='\n')


if __name__ == '__main__':
    generate()
    young_challenge()
