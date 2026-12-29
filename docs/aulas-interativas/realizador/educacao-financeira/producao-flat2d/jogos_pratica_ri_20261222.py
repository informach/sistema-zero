"""Registro da revisão de 22/12/2026: o "Outro cenário" (bônus) e a prática do intermediário de finanças do Realizador.

1. BÔNUS (realizador-intermediario-cenarios.json): o bônus troca a pergunta, as alternativas e a lâmpada do
   relatório (3ª estrela) e mantém o caso da rodada; nos jogos sem teste numérico, `sources` traz a evidência
   do "Investigar o caso" do cenário 2. Os relatórios ganharam casos próprios de adulto
   (jogos_casos_intermediario*.ts), então os 48 bônus foram reescritos sobre o caso novo: o de antes falava
   do caso antigo (Bia e o livro, a bicicleta de Rafa) e alguns davam a conta pronta na lâmpada (o 5:
   "Somando R$ 13 a R$ 40, A chega a R$ 53."). A lâmpada (h) dá a pista, nunca a conta pronta nem a
   alternativa. Os testes do cenário 2 (o valor que a pessoa registra) estão em
   realizador-intermediario-casos.js (ALVOS_RI[n][1] e OUTROS_TESTES_RI).
2. PRÁTICA (realizador-intermediario-pratica.json, o banco de questões "Praticar"): não repete outra faixa
   (é só do Realizador) e não dá a resposta no enunciado, mas as questões de conta usavam os reais dos
   laboratórios do Arquiteto. Elas passam à escala do laboratório do mesmo jogo
   (ESCALA_INTERMEDIARIO em packages/core/src/activity-games/realizador-laboratorios.ts), com a resposta e
   a explicação refeitas; as de texto ficam.

Idempotente. Uso, na raiz:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_pratica_ri_20261222.py [--check]
"""
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
PASTA = RAIZ / 'packages/member-shell/src/components/activity-library/games/construtor-financeira'
BONUS = PASTA / 'realizador-intermediario-cenarios.json'
PRATICA = PASTA / 'realizador-intermediario-pratica.json'


def e(ask, opts, certa, h, sources=None):
    item = {'ask': ask, 'opts': opts, 'explain': opts[certa], 'h': h}
    if sources:
        item['sources'] = sources
    return item


NOVOS = {
    # Grupo A
    # Na troca direta, Joel não precisa de um comprador para a bicicleta.
    1: e('Se Sueli aceitar a bicicleta ergométrica como pagamento, de que Joel deixa de depender?',
         ['De outra pessoa que compre a bicicleta.', 'De saber o preço da furadeira.', 'De ter onde guardar a furadeira.'], 0,
         'Na troca direta, quem precisa querer o quê? E na troca com dinheiro?'),
    2: e('Um suposto atendente liga e promete devolver os R$ 1.200 se Patrícia fizer um Pix de teste. O que fazer?',
         ['Fazer o Pix de teste para agilizar.', 'Desligar e abrir a contestação no aplicativo ou no canal oficial.', 'Passar o código que chegou por SMS.'], 1,
         'Uma devolução de verdade não pede pagamento antes. Quem pode desfazer um Pix repetido?',
         ['Contato', 'Ligação recebida', 'Aplicativo do banco',
          'Quem ligou pediu um Pix de teste e um código. A instituição não cobra nada para devolver um valor.',
          'No aplicativo, a contestação do Pix repetido é aberta pelo lançamento, sem pagar nada.',
          'Pix de teste', 'Código por SMS',
          'Um Pix de teste sai da conta como qualquer outro e pode não voltar.',
          'O código por SMS libera o acesso à conta. Ele não deve ser passado a ninguém.']),
    3: e('Tiago foi transferido para uma unidade sem ônibus à noite, e o colega mudou de turno. Como fica a avaliação?',
         ['Continua preferência, porque a moto é usada.', 'Passa a ser necessidade, porque não sobrou alternativa viável.', 'Depende só do tamanho do desconto.'], 1,
         'Conte quantos jeitos viáveis de chegar ainda existem.',
         ['Depois da transferência', 'Com a carona', 'Sem a carona',
          'Se o colega ainda fizesse o turno de Tiago, a carona cobriria o trajeto.',
          'Sem carona e sem ônibus à noite, não sobra jeito viável de chegar à unidade nova.',
          'Anúncio', 'Sem prazo',
          'O prazo da loja continua não sendo motivo para comprar.',
          'Sem pressa, dá para comparar modelos, seguro e manutenção.']),
    # 950 de hoje − 120 = 830.
    4: e('E se os R$ 120 fossem uma parcela que Ronaldo paga amanhã, em vez de receber?',
         ['A conta cairá para R$ 830.', 'A conta subirá para R$ 1.070.', 'A conta cairá para R$ 710.'], 0,
         'Antes de somar, decida o sinal: a quantia entra ou sai da conta?'),
    # A: 1.890 + 110 = 2.000; B: 2.040 − 60 = 1.980. B sai R$ 20 mais barata.
    5: e('A entrega de A volta a R$ 110, e B dá R$ 60 de desconto no Pix. Qual loja sai mais barata?',
         ['A, por R$ 40.', 'B, por R$ 20.', 'As duas empatam.'], 1,
         'Refaça o total de B com o desconto e compare com o total de A.'),
    # 2.800 − 2.700 = 100.
    6: e('Se a caução cair para R$ 2.800, quanto basta depositar no quarto mês?',
         ['R$ 100.', 'R$ 700.', 'R$ 300.'], 0,
         'A meta mudou. Quanto falta depois dos três meses?'),
    # 20% de 180 = 36 (80 seria 20% das 400).
    7: e('Com 180 caixas separadas, a venda cai para 20% delas. Quantas caixas saem?',
         ['36.', '45.', '80.'], 0,
         'A fatia mudou, mas a base continua sendo as separadas.'),
    # 1.650 − 180 = 1.470, R$ 30 abaixo de 1.500.
    8: e('Marina consegue R$ 180 de abatimento sobre o aluguel reajustado. Como fica frente ao início?',
         ['R$ 1.470, R$ 30 abaixo do início.', 'R$ 1.320, R$ 180 abaixo do início.', 'R$ 1.530, R$ 30 acima do início.'], 0,
         'O abatimento sai do aluguel reajustado. Compare o resultado com os R$ 1.500.'),
    # Compostos: 2.400 × 1,02 = 2.448 no fim do mês 1; 2% de 2.448 = 48,96.
    9: e('Se os juros de cada mês fossem somados à dívida, quanto renderia o segundo mês?',
         ['R$ 48.', 'R$ 48,96.', 'R$ 96.'], 1,
         'Quando os juros entram na dívida, qual é a base do segundo mês?'),
    # (4.080 − 1.080) × 2% = 3.000 × 0,02 = 60.
    10: e('Se Luana sacar R$ 1.080 depois do primeiro mês, quanto o segundo mês rende?',
          ['R$ 81,60.', 'R$ 60.', 'R$ 80.'], 1,
          'Descubra a base que sobra depois do saque. O rendimento do mês sai dela.'),
    # 520 − 100 = 420.
    11: e('Perto do fim do contrato, os juros de uma parcela caem para R$ 100. Quanto essa parcela amortiza?',
          ['R$ 420.', 'R$ 520.', 'R$ 100.'], 0,
          'A parcela é a mesma. Mudou só a parte de juros dentro dela.'),
    # 800 × 1,03 = 824; 800 × 1,05 = 840; 824 ÷ 840 ≈ 0,98.
    12: e('Se a reserva rendesse só 3% no ano, com o supermercado subindo 5%, o que aconteceria?',
          ['Pagaria um pouco menos de um mês de compras.', 'Pagaria um mês e mais 3%.', 'Pagaria exatamente um mês.'], 0,
          'Compare o crescimento do saldo com o dos preços no mesmo período.'),
    # Grupo B
    13: e('No mês seguinte, o IPCA subiu mesmo com a meta mantida. O que isso mostra?',
          ['Que a reunião errou a conta da inflação.',
           'Que juros e preços são séries diferentes e podem andar separados no mês.',
           'Que o IPCA passou a ser decidido pelo Copom.'], 1,
          'Quem decide a meta e quem mede os preços? Compare as duas fontes.'),
    # 15% de 500 milhões = 75 milhões, abaixo dos 90 do primeiro ano.
    14: e('Se a renda total do segundo ano tivesse ficado em R$ 500 milhões, o que aconteceria com o valor do grupo?',
          ['Cairia para R$ 75 milhões.', 'Subiria para R$ 96 milhões.', 'Ficaria em R$ 90 milhões.'], 0,
          'Mantenha a fatia nova e troque só o total. Compare com o valor do primeiro ano.'),
    # 500 − 250 de depósito = 250 de juros; 250 ÷ 2.500 = 10%.
    15: e('Se o depósito fosse de R$ 250 e o resto da alta viesse de juros, qual seria a taxa da aplicação?',
          ['10%.', '20%.', '5%.'], 0,
          'Separe a parte que é depósito. Só o que sobra entra na taxa da aplicação.'),
    # Pedido no dia 120 + 5 dias = dia 125, antes do dia 126, se o prazo se confirmar.
    16: e('A imobiliária aceita receber a caução no dia 126. O que ainda precisa ser confirmado?',
          ['Se o pedido sai mesmo no dia 120 e o crédito leva no máximo 5 dias.',
           'Se a taxa do CDB é a maior do mercado.',
           'Se a imobiliária fica perto do banco.'], 0,
          'Conte do pedido até o dinheiro cair. Que datas sustentam esse prazo?'),
    17: e('O gerente diz que o CDI deve ficar em 10% no próximo ano. Isso torna conhecido o rendimento da aplicação de 100% do CDI?',
          ['Sim, a previsão vira regra.',
           'Não. A previsão pode mudar; só a fração do CDI está combinada.',
           'Sim, desde que o banco seja grande.'], 1,
          'Compare o que o gerente estima com o que está escrito no contrato.'),
    # 120% × 11% = 13,2%.
    18: e('Se o CDI subir para 11%, quanto rende o contrato no mesmo modelo?',
          ['13,2%.', '31%.', '11,2%.'], 0,
          'Transforme 120% em fator e aplique sobre a taxa nova.'),
    # Sacando depois do crédito, os R$ 1.200 inteiros completam o ciclo.
    19: e('Heloísa podia esperar o crédito de amanhã para sacar os R$ 400. O que mudaria?',
          ['Os R$ 1.200 inteiros completariam o ciclo.',
           'O banco devolveria os R$ 400 em dobro.',
           'Nada, porque o saque apaga o rendimento.'], 0,
          'Mude só o dia da retirada e confira quanto estava na conta no aniversário.'),
    20: e('Se Rita escolhesse um título com a primeira parcela caindo em março, o que mudaria?',
          ['A renda passaria a durar 240 meses.',
           'As mensalidades do curso teriam a parcela desde o começo.',
           'O título viraria prefixado.'], 1,
          'Compare o mês em que a renda começa com o mês da primeira mensalidade.'),
    21: e('Ivone quer receber juros com data marcada da rede, sem ser sócia. Que papel ela deveria comprar?',
          ['Mais ações da companhia.', 'Uma debênture simples da rede.', 'Uma fatia do lucro futuro.'], 1,
          'Compare quem tem dia certo para receber e quem divide o resultado do negócio.',
          ['Papel comprado', 'Ação', 'Debênture simples',
           'Ivone participa do capital. Os dividendos dependem do lucro e da decisão da empresa.',
           'Quem compra é credor: juros e valor investido nas datas da escritura, se a rede pagar.',
           'Data de pagamento', 'Prazo da dívida',
           'Ações não têm data para devolver o dinheiro investido.',
           'A debênture tem vencimento definido na escritura.']),
    # 240 + 30 = 270 no mesmo banco; teto de 250 por pessoa e conglomerado: do novo CDB, só 10 cabem.
    22: e('Fernanda já tem R$ 240 mil em CDBs de um banco associado. Ela quer aplicar mais R$ 30 mil noutro CDB do mesmo banco. O que observar?',
          ['Todo o novo valor fica coberto, por ser outro CDB.',
           'Só R$ 10 mil do novo CDB cabem no teto daquele banco.',
           'Nenhum dos CDBs fica coberto.'], 1,
          'O teto vale por pessoa e por grupo do banco. Some o que já está lá.'),
    # 1.100 + 200 − 1.200 = 100.
    23: e('Que dividendo faria o lote fechar com ganho bruto de R$ 100?',
          ['R$ 100.', 'R$ 250.', 'R$ 200.'], 2,
          'Parta da perda na venda e acrescente o ganho que se quer.'),
    24: e('Noutro ano, as taxas tiraram 0,3 ponto, mas a cota ficou 1,5 ponto abaixo do índice. O que investigar?',
          ['Nada, as taxas explicam tudo.',
           'A composição da carteira e outros custos naquele ano.',
           'Quantas pessoas usam o aplicativo.'], 1,
          'Compare o que as taxas explicam com a distância total. Sobra alguma diferença?'),
    # Grupo C
    # (3.240 − 30) ÷ 3.180 = 3.210 ÷ 3.180 ≈ 1,0094 → ganho real perto de 0,94%.
    25: e('Se a tarifa caísse para R$ 30, qual seria o ganho real aproximado da reserva de Márcia?',
          ['0,94%.', '1% exato.', '8% exatos.'], 0,
          'Com a tarifa menor, quanto sobra da reserva? Compare esse valor com o preço novo das compras.'),
    # 4.840 ÷ 1,10 = 4.400. O erro 4.840 × 0,9 = 4.356 tira 10% em vez de desfazer o fator.
    26: e('Se Otávio recebesse os R$ 4.840 em um mês só, quanto isso valeria hoje?',
          ['R$ 4.400.', 'R$ 4.356.', 'R$ 4.000.'], 0,
          'Agora só um mês separa o pagamento de hoje. Desfaça um único passo.'),
    # A com três mensalidades: 49 + 3 × 39 = 166. 270 − 166 = 104.
    27: e('Se o plano A cobrasse só três mensalidades, qual seria a diferença para o plano B?',
          ['B ficaria R$ 104 mais barato.', 'A ficaria R$ 104 mais barato.', 'A ficaria R$ 13 mais caro.'], 1,
          'O chip continua sendo pago uma vez. Some só as mensalidades cobradas e compare com B.'),
    # 2.710 − 2.500 = 210; 210 ÷ 2.500 = 8,4%.
    28: e('Se o saldo final fosse R$ 2.710 e o campo pedisse a taxa de ganho do período, o que preencher?',
          ['8,4%.', 'R$ 210.', '108,4%.'], 0,
          'A taxa compara o ganho com o que foi aplicado no começo. Qual valor fica embaixo na divisão?'),
    # Previdência aberta vendida por seguradora (PGBL, VGBL) fica com a Susep; a fechada, com a Previc.
    29: e('Se a apostila trocasse o fundo de pensão por um plano de previdência aberta vendido por uma seguradora, que órgão caberia?',
          ['Susep.', 'Previc.', 'CVM.'], 0,
          'Confira quem oferece o plano: um fundo de pensão da empresa ou uma seguradora aberta ao público?',
          ['Tipo de previdência', 'Fundo de pensão', 'Plano aberto',
           'Entidade fechada, só para empregados de um grupo. Campo da Previc.',
           'Plano vendido ao público por seguradora ou entidade aberta. Campo da Susep.',
           'Banco', 'Bolsa', 'Conta e crédito ficam com o Banco Central.',
           'Ações e fundos ficam com a CVM.']),
    # FGTS: TR + 3% ao ano. A parte fixa é conhecida; a TR do período precisa ser consultada.
    30: e('O FGTS de Nelson é corrigido pela TR mais 3% ao ano. Que dado procurar para saber a correção de um ano?',
          ['A TR acumulada no ano.', 'O IPCA de um mês.', 'O CDI de um dia.'], 0,
          'A regra cita uma referência e uma parte fixa. Qual das duas muda e precisa ser consultada?'),
    # Sacando no dia 16, os R$ 2.000 estariam na conta no aniversário do dia 15 e completariam o ciclo.
    31: e('Se Sérgio tivesse esperado até o dia 16 para sacar, o que mudaria no ciclo?',
          ['Os R$ 2.000 também completariam o ciclo do dia 15.', 'O banco cobraria uma multa pelo atraso.',
           'O rendimento do mês anterior seria cancelado.'], 0,
          'Compare a data do saque com a do aniversário. Que parte do dinheiro estaria na conta no dia 15?'),
    # Só o Prefixado trava, na compra, o valor nominal no vencimento.
    32: e('Se a inflação do prazo vier abaixo do esperado, qual título mantém o valor nominal combinado na compra?',
          ['Z, porque tem taxa real.', 'X, o Prefixado.', 'Y, o Tesouro Selic.'], 1,
          'Releia o que ficou travado no dia da compra em cada ficha.'),
    # 54 + 12 = 66 meses: Educa+ acabou (0) e o RendA+ tem 240 − 66 = 174.
    # Erro 168: (6 − 12) + (186 − 12), deixando a série curta negativa. Erro 180: 240 − 60.
    33: e('Depois de mais 12 pagamentos de cada série, quantas parcelas restarão ao todo?',
          ['174.', '180.', '168.'], 0,
          'Avance um ano nas duas séries. Uma série que acabou fica com zero, não com saldo negativo.'),
    # Pausa até 4h10 + 20 min = 4h30, antes das 4h40.
    34: e('O crédito passou a levar 20 minutos e a pausa termina às 4h10. Quando o dinheiro chega?',
          ['Às 4h30, antes do prazo.', 'Às 4h50, depois do prazo.', 'Às 4h10, quando a pausa acaba.'], 0,
          'Comece do fim da pausa e acrescente a espera do crédito. Depois compare com 4h40.',
          ['Tempo de crédito', '40 minutos', '20 minutos',
           'Com o pedido aceito às 4h10, o crédito chega às 4h50.',
           'Com o pedido aceito às 4h10, o crédito chega 20 minutos depois do aceite.',
           'Manutenção', 'Liquidação', 'Durante a pausa de treino, nenhum pedido é aceito.',
           'Com o serviço de volta, ainda pode haver espera entre o pedido e o crédito.']),
    # LCI e LCA elegíveis do mesmo emissor somam no limite do FGC por pessoa e conglomerado (R$ 250 mil).
    35: e('Márcia aplica R$ 120 mil na LCI e R$ 120 mil na LCA do mesmo banco. Neste caso, as duas são elegíveis ao FGC. Como olhar a garantia?',
          ['Somar as duas no limite por pessoa e por instituição.', 'Dar a cada letra um limite próprio.',
           'Ignorar o FGC, porque a LCI é um imóvel.'], 0,
          'O limite da garantia olha para a pessoa e para o grupo que emitiu. Quantos emissores há aqui?'),
    # FGCoop: limite de R$ 250 mil por pessoa em cada cooperativa. 280 mil > 250 mil.
    36: e('Otávio tem R$ 280 mil em RDC elegível na mesma cooperativa. Neste caso, quanto o FGCoop cobre?',
          ['R$ 280 mil.', 'R$ 250 mil.', 'Nada, porque cooperativa não tem proteção.'], 1,
          'O fundo das cooperativas também tem um limite por pessoa. Compare o depósito com esse teto.'),
    # Grupo D
    # Mantém as ações (fora da garantia): 25 + 10 = 35 mil elegíveis no mesmo banco, limite livre.
    37: e('Se Cristiano mantiver as ações e aplicar mais R$ 10 mil num CDB elegível do mesmo banco, quanto entra na conta da garantia?',
          ['R$ 35 mil.', 'R$ 70 mil.', 'R$ 10 mil.'], 0,
          'Separe primeiro o que é elegível. Depois junte os depósitos do mesmo banco.',
          ['Aporte novo em CDB', 'Sem o aporte', 'Com o aporte',
           'Só o CDB de R$ 25 mil entra na conta. As ações seguem de fora.',
           'O CDB novo de R$ 10 mil é do mesmo banco e também é elegível. O primeiro CDB continua na conta.',
           'Emissor', 'Canal de venda',
           'Confira quem emitiu cada papel. A mesma corretora mostra títulos de bancos diferentes.',
           'A corretora só distribui. A garantia depende de quem emitiu o produto.']),
    38: e('Que informação Fábio deve procurar para saber se o Fiagro também concentra risco?',
          ['O peso dos maiores devedores na carteira.', 'A cor do logotipo do fundo.', 'Quantas cotas ele pretende comprar.'], 0,
          'No Fiagro, quem paga? Procure quanto cada pagador representa no total.',
          ['Devedores do Fiagro', 'Um comprador', 'Muitos produtores',
           'Se a maior parte dos créditos for de um só comprador de grãos, um atraso dele pesa muito.',
           'Se os créditos se espalham por muitos produtores, cada atraso pesa pouco no total.',
           'Regulamento', 'Relatório mensal',
           'O regulamento diz o que o fundo pode comprar.',
           'O relatório mostra o que ele comprou e o peso de cada devedor.']),
    39: e('Se Beatriz quiser diminuir a exposição repetida à montadora, que mudança ajuda?',
          ['Vender o BDR e manter o ETF.', 'Comprar mais BDRs da montadora.', 'Trocar o código do ETF na tela.'], 0,
          'Por quantos caminhos ela chega à montadora hoje? Qual mudança tira um deles?'),
    # 2.250 + 90 − 2.400 = −60.
    40: e('Se os rendimentos fossem de R$ 90, qual seria o resultado?',
          ['Perda de R$ 60.', 'Ganho de R$ 60.', 'Perda de R$ 150.'], 0,
          'Os rendimentos cobrem a queda inteira das cotas ou só uma parte?'),
    # 11% passa de 8,5%: vale 0,5% ao mês, além da TR.
    41: e('Se a meta fosse 11% ao ano, que adicional valeria para um depósito novo?',
          ['7,7% ao ano, antes da TR.', '0,5% ao mês, além da TR.', '11% ao mês, sem TR.'], 1,
          'Acima de 8,5% ao ano a regra é outra. Em que faixa cai a meta nova?'),
    # Mesmo conglomerado: 210 + 75 = 285 mil, teto de 250 mil.
    42: e('Se o CDB e a LCI fossem do mesmo conglomerado, com a janela global livre, quanto ficaria coberto?',
          ['R$ 285 mil.', 'R$ 250 mil.', 'R$ 210 mil.'], 1,
          'Junte os créditos por conglomerado antes de aplicar o teto.'),
    # 3.600 ÷ 9 = 400, conta exata.
    43: e('Se o prazo virar nove meses, qual o menor aporte mensal igual, em centavos?',
          ['R$ 400.', 'R$ 400,01.', 'R$ 544,45.'], 0,
          'Divida o que falta pelo prazo novo. Quando a conta fecha nos centavos, ainda é preciso arredondar?'),
    # 5.000 × 1,5% = 75 por mês; 4 × 75 = 300.
    44: e('Que regra faria o total ser exatamente R$ 5.300, com a mesma taxa e o mesmo prazo?',
          ['Reaplicar os juros todo mês.', 'Manter os R$ 5.000 como base fixa.', 'Capitalizar os juros a cada mês.'], 1,
          'R$ 300 em quatro meses dá quanto por mês? Que base produz sempre esse valor?'),
    # 1,09 ÷ 1,09 = 1.
    45: e('Se os preços também subissem 9%, qual seria o ganho real?',
          ['0%.', '9%.', '4,5%.'], 0,
          'Ponha os dois fatores lado a lado. O que acontece com a razão quando eles são iguais?'),
    # Mês 10 + 3 = mês 13, dois meses depois do vencimento no mês 11.
    46: e('Se a liberação atrasar três meses, como fica a parcela?',
          ['O dinheiro chega dois meses depois da parcela.', 'Chega um mês antes.', 'Chega no mesmo dia.'], 0,
          'Some o atraso ao mês da liberação e compare com o vencimento.'),
    # 1.200 × 0,85 = 1.020 g; 3 sacos = 3.060 g < 3.400 g; 4 sacos = 4.080 g.
    47: e('Com perda de 15% em cada saco, quantos sacos seriam necessários?',
          ['Três sacos.', 'Quatro sacos.', 'Cinco sacos.'], 1,
          'Calcule o peso útil de um saco com essa perda e some saco a saco até passar de 3.400 g.'),
    # 1.800 × 1,40 = 2.520; 2.520 − 2.400 = 120.
    48: e('Se a alta depois da queda fosse de 40%, como ficaria a posição frente à compra?',
          ['Sobram R$ 120.', 'Faltam R$ 120.', 'Volta exatamente ao valor da compra.'], 0,
          'Calcule a alta sobre o valor depois da queda e compare com os R$ 2.400.'),
}


def conta(q, a, why):
    return {'q': q, 'a': a, 'why': why}


# A prática de conta na escala do laboratório do jogo: (jogo, questão) → enunciado, resposta, explicação.
PRATICA_NOVA = {
    # k = 3: 1.520 − 760 + 5 → 4.560 − 2.280 + 15 = 2.295.
    (4, 0): conta('Entraram R$ 4.560 e saíram R$ 2.280. Depois entraram mais R$ 15. Quanto ficou?', 2295,
                  '4560 − 2280 + 15 = 2295. O segundo movimento é uma entrada.'),
    # 4.620 − 2.310 + 30 = 2.340.
    (4, 1): conta('Entraram R$ 4.620 e saíram R$ 2.310. Depois entraram mais R$ 30. Quanto ficou?', 2340,
                  '4620 − 2310 + 30 = 2340. O segundo movimento é uma entrada.'),
    # k = 20: A 700 + 180 = 880; B 920; diferença 40.
    (5, 0): conta('O mesmo item custa 700 reais mais 180 de entrega em A. Em B custa 920 com entrega incluída. Quantos reais A custa a menos?', 40,
                  'A custa 880; B custa 920. A diferença é 40.'),
    # A 800 + 200 = 1.000; B 1.040; diferença 40.
    (5, 1): conta('O mesmo item custa 800 reais mais 200 de entrega em A. Em B custa 1.040 com entrega incluída. Quantos reais A custa a menos?', 40,
                  'A custa 1.000; B custa 1.040. A diferença é 40.'),
    # k = 50: faltam 4.000; 3 × 1.000 = 3.000 não basta, 4 × 1.000 = 4.000 atinge.
    (6, 0): conta('A meta é de 5.000. Já existem 1.000. Em cada rodada serão guardados mais 1.000, sem juros. Quantas novas rodadas completas são necessárias?', 4,
                  'Faltam 4.000; 3 rodadas não bastam e 4 atingem a meta.'),
    # Faltam 4.500; 3 × 1.250 = 3.750 não basta, 4 × 1.250 = 5.000 atinge.
    (6, 1): conta('A meta é de 5.500. Já existem 1.000. Em cada rodada serão guardados mais 1.250, sem juros. Quantas novas rodadas completas são necessárias?', 4,
                  'Faltam 4.500; 3 rodadas não bastam e 4 atingem a meta.'),
    # k = 25: 2.500 × 1,1 × 0,9 = 2.475.
    (8, 0): conta('Um item de R$ 2.500,00 aumenta 10% e depois recebe 10% de desconto sobre o novo preço. Quanto custa ao final?', 2475.0,
                  'Use os fatores 1.1 e 0.9. As bases das duas mudanças são diferentes.'),
    # 5.000 × 0,99 = 4.950.
    (8, 1): conta('Um item de R$ 5.000,00 aumenta 10% e depois recebe 10% de desconto sobre o novo preço. Quanto custa ao final?', 4950.0,
                  'Use os fatores 1.1 e 0.9. As bases das duas mudanças são diferentes.'),
    # k = 15: 1.500 + 2 × 150 = 1.800.
    (9, 0): conta('Capital de R$ 1.500,00, taxa de 10% por período, 2 períodos e regime simples. Qual é o montante, sem outros movimentos?', 1800.0,
                  'A base é constante no simples e é atualizada a cada período no composto. Some o capital ao rendimento.'),
    # 3.000 + 2 × 300 = 3.600.
    (9, 1): conta('Capital de R$ 3.000,00, taxa de 10% por período, 2 períodos e regime simples. Qual é o montante, sem outros movimentos?', 3600.0,
                  'A base é constante no simples e é atualizada a cada período no composto. Some o capital ao rendimento.'),
    # 1.500 × 1,21 = 1.815.
    (10, 0): conta('Capital de R$ 1.500,00, taxa de 10% por período, 2 períodos e regime composto. Qual é o montante, sem outros movimentos?', 1815.0,
                   'A base é constante no simples e é atualizada a cada período no composto. Some o capital ao rendimento.'),
    # 3.000 × 1,21 = 3.630.
    (10, 1): conta('Capital de R$ 3.000,00, taxa de 10% por período, 2 períodos e regime composto. Qual é o montante, sem outros movimentos?', 3630.0,
                   'A base é constante no simples e é atualizada a cada período no composto. Some o capital ao rendimento.'),
    # k = 20: 4 × 1.000 = 4.000; 4.000 − 3.600 = 400.
    (11, 0): conta('Um item custa 3.600 reais à vista ou 4 parcelas de 1.000. Qual é o custo adicional nominal do parcelamento?', 400.0,
                   'Total parcelado 4.000; subtraia 3.600. A conta não determina a taxa efetiva mensal.'),
    # 4 × 1.200 = 4.800; 4.800 − 4.000 = 800.
    (11, 1): conta('Um item custa 4.000 reais à vista ou 4 parcelas de 1.200. Qual é o custo adicional nominal do parcelamento?', 800.0,
                   'Total parcelado 4.800; subtraia 4.000. A conta não determina a taxa efetiva mensal.'),
    # k = 20: 920 + 120 − 1.000 = 40.
    (23, 0): conta('Uma participação custou 1.000, distribuiu 120 e foi vendida por 920. Qual o resultado bruto, sem custos?', 40,
                   'Some venda e distribuição; subtraia o valor pago. Conte cada fluxo uma vez.'),
    # 1.120 + 160 − 1.200 = 80.
    (23, 1): conta('Uma participação custou 1.200, distribuiu 160 e foi vendida por 1.120. Qual o resultado bruto, sem custos?', 80,
                   'Some venda e distribuição; subtraia o valor pago. Conte cada fluxo uma vez.'),
    # k = 25: 3.025 ÷ 1,21 = 2.500.
    (26, 0): conta('Com taxa hipotética de 10% por período, qual valor de hoje equivale a R$ 3.025,00 daqui a 2 períodos, sem custos?', 2500,
                   'Traga os dois períodos para a mesma data: valor futuro dividido por 1,10².'),
    # 6.050 ÷ 1,21 = 5.000.
    (26, 1): conta('Com taxa hipotética de 10% por período, qual valor de hoje equivale a R$ 6.050,00 daqui a 2 períodos, sem custos?', 5000,
                   'Traga os dois períodos para a mesma data: valor futuro dividido por 1,10².'),
}


def gravar(arquivo, doc):
    arquivo.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
    if not biome.exists():
        biome = RAIZ / 'node_modules/.bin/biome'
    if biome.exists():
        subprocess.run([str(biome), 'format', '--write', arquivo.relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True,
                       capture_output=True, shell=sys.platform == 'win32')


bonus = json.loads(BONUS.read_text(encoding='utf-8'))
assert len(bonus) == 48 and sorted(NOVOS) == list(range(1, 49)), 'um bônus por jogo'
bonus_novo = [NOVOS[i + 1] for i in range(48)]
for i, item in enumerate(bonus_novo):
    assert item['explain'] in item['opts'] and len(item['opts']) == 3, i + 1
    assert len(set(item['opts'])) == 3, i + 1
    assert 'sources' not in item or len(item['sources']) == 9, i + 1

pratica = json.loads(PRATICA.read_text(encoding='utf-8'))
pratica_nova = json.loads(json.dumps(pratica))
for (jogo, k), campos in PRATICA_NOVA.items():
    alvo = pratica_nova[jogo - 1][k]
    assert alvo['unit'] in ('reais', 'rodadas') and not alvo['opts'], (jogo, k)
    alvo.update(campos)

mudou = [nome for nome, novo, atual in (('cenários', bonus_novo, bonus), ('prática', pratica_nova, pratica))
         if novo != atual]
if '--check' in sys.argv:
    if mudou:
        print('Fora do registro: ' + ', '.join(mudou))
        raise SystemExit(1)
    print('Bônus e prática do intermediário do Realizador em dia.')
    raise SystemExit(0)
if bonus_novo != bonus:
    gravar(BONUS, bonus_novo)
if pratica_nova != pratica:
    gravar(PRATICA, pratica_nova)
print(f'{len(NOVOS)} bônus e {len(PRATICA_NOVA)} questões de prática; gravado: {", ".join(mudou) or "nada (já aplicado)"}.')
