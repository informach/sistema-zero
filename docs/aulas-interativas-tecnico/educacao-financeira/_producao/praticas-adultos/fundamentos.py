"""Gera fundamentos.txt, a prática das aulas 1 a 14 das formações para pais e para educadores.

As aulas 1 a 14 das duas formações reaproveitam os vídeos do Realizador (`sharedVideoReuse`). Cada vídeo do
Realizador termina montando um caso do Faça você dele e perguntando a previsão ("Antes de fazer a conta, um
palpite: [...]"): o clipe 1 monta o momento Como no vídeo, e o clipe 2, o momento Agora outro caso. Por isso a
prática das formações resolve exatamente esses dois casos, com os mesmos dados e a mesma pergunta: Explore o caso
é o caso do clipe 1, e Aplique em outro caso, o do clipe 2. Os dados, a pergunta, as opções, a resposta e o apoio
vêm de `realizador/educacao-financeira/roteiros/faca-voce.json`; aqui ficam só a terceira opção das previsões
de duas opções e a devolutiva, conferidas a mão contra a fonte.

Uso, na raiz do repositório:
    python docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/fundamentos.py [--check]
O regerar_pais_educadores.py do Realizador chama este script antes do gerar.ts.
"""
import json
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[4]
FONTE = RAIZ / 'docs/aulas-interativas/realizador/educacao-financeira/roteiros/faca-voce.json'
SAIDA = AQUI / 'fundamentos.txt'

# cena: (terceira opção, quando a previsão do Realizador tem só duas; devolutiva)
COMPLEMENTO = {
    1: (None, 'Sem a reserva, sobram R$ 720 para gastar. Depois do espaço, o teto da impressão é R$ 300: a fosca deixa R$ 140 no caixa e a brilhante, R$ 105, as duas acima da reserva.'),
    2: ('Só se o limite entrar na conta', 'O saldo próprio é R$ 540 + R$ 185 − R$ 90 = R$ 635, que cobre duas faturas de R$ 310 (R$ 620). O limite é crédito e fica fora dessa conta.'),
    3: (None, 'Dez viagens avulsas custam R$ 80, menos que o passe de R$ 96. O prazo da campanha não muda essa conta: o passe só compensa com mais de doze viagens.'),
    4: ('Só no fim do mês', 'Data a data, o caixa vai a R$ 440 no dia 2, R$ 40 no dia 6, R$ 320 no dia 15 e R$ 100 no dia 18. O menor saldo, R$ 40, ainda é positivo.'),
    5: (None, 'Para 2 kg, A pede oito pacotes de R$ 9 (R$ 72) e mais R$ 6 de entrega: R$ 78. B pede quatro pacotes de R$ 19: R$ 76, com retirada gratuita.'),
    6: ('Só se o preço cair', 'Faltam R$ 720 (R$ 930 − R$ 210). Seis depósitos de R$ 110 somam R$ 660, e o saldo chega a R$ 870, abaixo do preço.'),
    7: ('Exatamente um terço', 'A manutenção leva um quarto, R$ 240, e restam R$ 720. A formação recebe 40% disso, R$ 288: 30% do total, abaixo de um terço (R$ 320).'),
    8: (None, 'O aumento leva o preço a R$ 250. O desconto de 20% usa essa nova base: são R$ 50 a menos, e o preço volta a R$ 200.'),
    9: ('Depende do mês de início', '24% ao ano são 2% ao mês. Sobre R$ 750, isso dá R$ 15 por mês e R$ 75 em cinco meses.'),
    10: (None, 'No primeiro mês, as duas chegam a R$ 816. No segundo, B calcula 2% sobre R$ 816 e passa A em R$ 0,32.'),
    11: ('Só se a tarifa for retirada', 'Entrada, tarifa e parcelas somam R$ 990 (R$ 180 + R$ 30 + 6 × R$ 130). São R$ 90 a mais, 10% do preço à vista.'),
    12: ('Só se a comunicação também subir', 'O transporte sobe R$ 36 (8% de R$ 450) e a comunicação cai R$ 6 (4% de R$ 150). A cesta passa a R$ 630, alta de 5%, porque o transporte pesa mais.'),
    13: ('Subiu 10%', 'De 8% para 10% são dois pontos percentuais. Em relação aos 8% do começo, a alta é de 2 ÷ 8, ou 25%.'),
    14: (None, 'O fator nominal é 462 ÷ 400 = 1,155. Sem o efeito dos preços, 1,155 ÷ 1,10 = 1,05: o volume cresce 5%, como a população. Por habitante, fica igual.'),
    15: ('Exatamente R$ 50', 'O resultado da aplicação é o rendimento de R$ 32 menos os custos de R$ 8: R$ 24. O aporte e o saque são dinheiro do titular, e não ganho.'),
    16: (None, 'A libera R$ 765 no dia 8, antes do vencimento e acima de R$ 760. B chega depois do dia 9, e C depende de uma venda com preço variável.'),
    17: (None, 'Com IPCA de 5% e taxa real de 4%, C rende 1,05 × 1,04 = 1,092, ou 9,2%, abaixo dos 10% de A.'),
    18: (None, 'Com CDI de 10%, X rende 11% de R$ 800, R$ 88, e deixa R$ 84 depois dos custos. Y rende R$ 80.'),
    19: ('Só se a TR for positiva', 'Até 12 de maio, só o depósito de 4 de abril fez aniversário: R$ 2,50. O de 18 de abril só rende no dia 18.'),
    20: (None, 'O Educa+ soma R$ 800 × 60 = R$ 48 mil; o RendA+, R$ 190 × 240 = R$ 45.600. A soma ainda não diz o valor no tempo.'),
    21: ('Só a plataforma responde', 'O CDB é dívida do banco: R$ 500 de R$ 1.000, metade da carteira. A plataforma distribui, mas quem deve é cada emissor.'),
    22: ('Sim, somando os dois grupos', 'No grupo A, R$ 290 mil passam do limite de R$ 250 mil por grupo: R$ 40 mil ficam de fora. O grupo B, com R$ 180 mil, fica coberto.'),
    23: ('Empate', 'A venda e os dividendos somam R$ 658. Tirando a compra e os custos (R$ 648), sobram R$ 10. A máxima de R$ 720 nunca virou dinheiro.'),
    24: (None, 'A contribui com 60% × 10% = 6 pontos, e B com 40% × (−15%) = −6 pontos. A carteira fica estável.'),
    25: ('Exatamente 4%', 'O ganho líquido é R$ 90 (R$ 855 − R$ 750 − R$ 15), ou 12%. O ganho real é 1,12 ÷ 1,08, cerca de 3,7%.'),
    26: (None, 'A 5% ao mês, R$ 420 daqui a um mês valem R$ 400 hoje, e R$ 441 daqui a dois meses também. Juntas, R$ 800, mais que R$ 790.'),
    27: (None, 'B custa pelo menos R$ 327: R$ 270 + R$ 12 + três mensalidades de R$ 15. A custa R$ 320. O desconto do link não conta: ele pede um código, e código não se manda.'),
    28: (None, 'No composto, R$ 400 a 10% viram R$ 440 e depois R$ 484. 21% é a taxa acumulada dos dois períodos, e 10,5% sai da divisão simples.'),
}


def linhas():
    fonte = json.loads(FONTE.read_text(encoding='utf-8'))
    saida = ['# Gerado por fundamentos.py a partir do Faça você do Realizador: não edite à mão.',
             '# Pergunta | apoio | resposta | duas alternativas | devolutiva']
    for aula in fonte:
        assert len(aula['casos']) == 2, aula['objetivo']
        for caso in aula['casos']:
            config = caso['config']
            opcoes = list(config['previsao']['opcoes'])
            certa = opcoes[caso['previsao']]
            terceira, devolutiva = COMPLEMENTO[caso['cena']]
            if len(opcoes) == 2:
                assert terceira, f'cena {caso["cena"]}: falta a terceira opção'
                opcoes.append(terceira)
            else:
                assert terceira is None, f'cena {caso["cena"]}: a previsão já tem três opções'
            outras = [o for o in opcoes if o != certa]
            campos = [f'{config["consulta"]} {config["previsao"]["pergunta"]}', config['apoio'], certa, *outras, devolutiva]
            assert len(campos) == 6 and all('|' not in c and c.strip() for c in campos), caso['cena']
            saida.append('|'.join(campos))
    assert len(saida) == 30
    return '\n'.join(saida) + '\n'


texto = linhas()
if '--check' in sys.argv:
    if SAIDA.read_text(encoding='utf-8') != texto:
        raise SystemExit('fundamentos.txt fora do Faça você do Realizador: rode praticas-adultos/fundamentos.py')
else:
    SAIDA.write_bytes(texto.encode('utf-8'))
