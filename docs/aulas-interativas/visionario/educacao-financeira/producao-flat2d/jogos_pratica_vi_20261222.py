"""Registro da revisão de 22/12/2026: o "Outro cenário" (bônus) do intermediário de finanças do Visionário.

O bônus troca só a pergunta, as alternativas e a lâmpada do relatório (3ª estrela) e mantém o caso da rodada.
Os relatórios ganharam casos próprios (jogos_casos_intermediario*.ts), então cada bônus foi reescrito sobre o
caso novo. A lâmpada (h) dá a pista, nunca a conta pronta nem a alternativa. O jogo 26 já era próprio e fica.
Grava packages/member-shell/.../construtor-financeira/visionario-pratica.json (só o Visionário lê).
Idempotente. Uso, na raiz:
    python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_pratica_vi_20261222.py [--check]
"""
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
ARQ = RAIZ / 'packages/member-shell/src/components/activity-library/games/construtor-financeira/visionario-pratica.json'


def e(ask, opts, certa, h, sources=None):
    item = {'ask': ask, 'opts': opts, 'explain': opts[certa], 'h': h}
    if sources:
        item['sources'] = sources
    return item


NOVOS = {
    1: e('E se Bia aceitar o patinete diretamente pelo fone?',
         ['A troca direta passa a ser possível.', 'O dinheiro continua obrigatório.', 'O fone fica sem valor.'], 0,
         'Uma troca direta depende de os dois aceitarem o que vão receber.'),
    2: e('Se o segundo débito de R$ 350 aparecer só num print enviado por mensagem, qual é o próximo passo?',
         ['Pagar de novo para liberar o saldo.', 'Mandar o código de acesso para quem enviou.', 'Consultar o extrato pelo canal oficial.'], 2,
         'Separe o print recebido, o lançamento na conta e a análise da seguradora.'),
    3: e('Que mudança tornaria o patinete mais necessário?',
         ['O anúncio ganhou mais curtidas.', 'O fretado parou e não há outra rota viável até o estágio.', 'A loja trocou a foto.'], 1,
         'Compare a finalidade com as alternativas que Duda tem.',
         ['Transporte', 'Fretado gratuito', 'Fretado cancelado',
          'O fretado da empresa atende ao horário do estágio sem custo. Há outro jeito de chegar.',
          'Não sobrou rota viável até o estágio. Agora o deslocamento depende do patinete.',
          'Anúncio', 'Sem contagem', 'O anúncio cria pressa, mas não muda o trajeto.',
          'Sem a contagem, há mais tempo para comparar. As opções de transporte continuam as mesmas.']),
    # 460 de hoje − 35 = 425.
    4: e('E se os R$ 35 fossem uma devolução que Bia precisa pagar amanhã?',
         ['O saldo cairá para R$ 425.', 'O saldo subirá para R$ 495.', 'O saldo cairá para R$ 400.'], 0,
         'Registre a data e veja se a quantia entra ou sai.'),
    # B = 299; A precisa de 300: 260 + 40.
    5: e('Que entrega de A faria B ficar R$ 1 mais barata?',
         ['R$ 39.', 'R$ 38.', 'R$ 40.'], 2,
         'Para B ficar R$ 1 mais barata, quanto A precisa custar no total? Depois descubra a entrega.'),
    # 560 − 470 = 90.
    6: e('Se o último depósito puder ser menor, quanto basta no quarto mês?',
         ['R$ 130.', 'R$ 90.', 'R$ 100.'], 1,
         'Se o último depósito pode ser menor, ele só precisa completar o que falta. Quanto faltava antes dele?'),
    # 25% de 240 = 60.
    7: e('Se os 25% valessem sobre as 240 camisetas, quantas seriam vendidas?',
         ['60.', '20.', '80.'], 0,
         'A porcentagem só ganha sentido quando você sabe de qual conjunto ela parte.'),
    # 480 − 400 = 80.
    8: e('Partindo de R$ 480, que desconto em reais devolve o preço de R$ 400?',
         ['R$ 96.', 'R$ 70.', 'R$ 80.'], 2,
         'Os percentuais eram iguais, mas a segunda base era maior.'),
    # 4% de 520 = 20,80.
    9: e('Que mudança faria o segundo mês render R$ 20,80 sem novo depósito?',
         ['Reduzir o prazo a um mês.', 'Calcular 4% sobre o saldo de R$ 520.', 'Manter a base em R$ 500.'], 1,
         'Quando os juros entram na base, o regime passa a ser composto.'),
    # Sem os 50 de juros, o segundo mês rende 5% de 1.000 = 50.
    10: e('E se os R$ 50 de juros do primeiro mês fossem retirados na hora?',
          ['O segundo mês renderia R$ 50.', 'O segundo mês renderia R$ 52,50.', 'O segundo mês não renderia nada.'], 0,
          'O que sai da conta deixa de fazer parte da próxima base.'),
    # 180 − 30 = 150.
    11: e('Se R$ 30 da primeira parcela forem juros, sem outros encargos, qual é a amortização?',
          ['R$ 180.', 'R$ 210.', 'R$ 150.'], 2,
          'A amortização é a parte do pagamento que reduz a dívida.'),
    12: e('Se a cesta subisse 12%, o que aconteceria com o mesmo saldo?',
          ['Compraria 9% mais.', 'Perderia poder de compra.', 'Manteria o poder de compra.'], 1,
          'Compare o saldo e a cesta na mesma data.'),
    13: e('O IPCA do mês veio maior. Isso contradiz, por si só, a decisão do Copom?',
          ['Não. Juros e preços podem seguir direções diferentes no mês.', 'Sim. Os dois precisam coincidir mês a mês.', 'Sim. O Copom mede a cesta do IPCA.'], 0,
          'Uma decisão sobre juros não é a medição das compras do mês.'),
    14: e('Dá para concluir que o valor em reais que o grupo mais pobre recebe caiu?',
          ['Sim, basta olhar a participação.', 'Sim, basta usar o crescimento do PIB.', 'Falta saber a renda total nos dois anos.'], 2,
          'Compare a parte e o total. PIB e renda dos moradores são medidas diferentes.'),
    # 100 ÷ 400 = 25%.
    15: e('Se os R$ 100 viessem só de juros, qual seria a taxa do período?',
          ['0%.', '25%.', '100%.'], 1,
          'A alta do saldo pode vir de um depósito ou do próprio rendimento. Qual é o caso agora?'),
    16: e('A inscrição passou para o dia 70. Que dado ainda pode impedir o pagamento?',
          ['O prazo entre o pedido e o dinheiro cair na conta.', 'A cor do cartão.', 'O nome da faculdade.'], 0,
          'Pedir o resgate e receber o dinheiro são momentos diferentes.'),
    17: e('Que cláusula tornaria a taxa nominal conhecida até o vencimento?',
          ['O resultado do CDI no ano passado.', 'O nome da corretora.', 'Uma taxa prefixada de 11% ao ano.'], 2,
          'Compare a fórmula do contrato com o dado de um ano que já passou.'),
    # 105% de 8% = 8,4%.
    18: e('Se o CDI cair para 8%, qual será o ganho no mesmo modelo?',
          ['13%.', '8,4%.', '8,05%.'], 1,
          'O percentual do contrato vale sobre o CDI, não sobre o capital.'),
    19: e('E se os R$ 300 fossem sacados só depois do crédito?',
          ['Teriam participado do ciclo completo.', 'Apagariam os juros já creditados.', 'O banco impediria o saque.'], 0,
          'O momento da retirada muda a parte que completa o ciclo.'),
    20: e('Que informação falta para saber se a renda atende ao começo da faculdade?',
          ['O número de letras do título.', 'O preço de uma ação.', 'A data do primeiro pagamento.'], 2,
          'Além da duração, compare quando a renda começa com quando a necessidade começa.'),
    21: e('Que documento mudaria a relação de Theo para participação na empresa?',
          ['Um novo calendário de juros da debênture.', 'O comprovante de compra de ações da empresa.', 'O extrato de juros da dívida.'], 1,
          'Uma obrigação de pagamento é diferente de uma parte do capital.'),
    22: e('Se o fundo comprar só CDBs, a cota ganha FGC direto para Nina?',
          ['Não. Nina continua com uma cota do fundo.', 'Sim, a carteira passa a garantia adiante.', 'Sim, em qualquer valor.'], 0,
          'Identifique o que Nina tem nas mãos e quem o emitiu.'),
    # 80 − 74 = 6.
    23: e('Que dividendo teria compensado exatamente a perda na venda?',
          ['R$ 10.', 'R$ 14.', 'R$ 6.'], 2,
          'Some o dividendo à venda e desconte a compra.'),
    24: e('Que informação ajuda a investigar a diferença?',
          ['O número de investidores da bolsa.', 'As taxas e a composição do fundo no ano.', 'A cor do gráfico.'], 1,
          'Use a mesma janela de comparação e examine os custos.'),
    # 555 ÷ 545 − 1 ≈ 1,83%.
    25: e('Se a taxa caísse para R$ 5, qual seria o ganho real aproximado?',
          ['1,83%.', '2% exatos.', '12% exatos.'], 0,
          'Compare o saldo depois da taxa com o preço novo da cesta.'),
    # A com uma mensalidade: 90 + 20 + 35 = 145; B: 240.
    27: e('Se a mensalidade de A fosse cobrada uma vez só, qual seria a diferença?',
          ['B ficaria R$ 95 mais barato.', 'A ficaria R$ 95 mais barato.', 'A ficaria R$ 10 mais caro.'], 1,
          'Refaça o total de A com uma mensalidade só e compare com o total de B.'),
    # 96 ÷ 1.200 = 8%.
    28: e('Se a pergunta pedisse a taxa de ganho do período, qual seria a resposta?',
          ['8%.', '96%.', '108%.'], 0,
          'Primeiro separe o ganho. Depois compare com a quantia inicial.'),
    29: e('Quem deve substituir a CVM na linha dos bancos digitais?',
          ['Copom.', 'FGC.', 'Banco Central.'], 2,
          'Releia no caderno o campo de cada órgão. Qual deles cuida dos bancos?'),
    30: e('Que dado procurar para calcular 100% do CDI de um período?',
          ['A TR do primeiro dia.', 'A taxa DI acumulada no período.', 'A inflação de um item.'], 1,
          'Identifique a referência exata e as datas da regra.'),
    31: e('O que conferir para analisar o rendimento do saldo que ficou?',
          ['O saldo que ficou e o lançamento no dia do aniversário.', 'Só o limite do Pix.', 'Quantos saques ela fez em outros bancos.'], 0,
          'Separe a autorização do saque do lançamento do rendimento.'),
    32: e('O que muda em Z se a inflação vier maior, com a parte fixa igual?',
          ['A parte fixa desaparece.', 'Z vira Tesouro Selic.', 'O fator nominal acumulado aumenta.'], 2,
          'A parte ligada ao IPCA reage à inflação do período.'),
    # Depois de 60 pagamentos: o Educa+ acaba e o RendA+ fica com 180.
    33: e('Depois de mais 24 pagamentos em cada série, quantos restarão ao todo?',
          ['240.', '180.', '204.'], 1,
          'Depois de mais 24 pagamentos, quantos ficam em cada série? Uma delas pode acabar.'),
    34: e('Uma tela nova informa que a pausa termina às 23h10. O que ainda falta confirmar?',
          ['Se o dinheiro cai na conta até as 23h30.', 'Se o nome do título mudou.', 'Se a taxa dobrou.'], 0,
          'O fim da manutenção não mostra a hora do crédito. Horários de treino.'),
    35: e('Se Pedro quer depender menos desse banco, trocar só uma letra pela outra resolve?',
          ['Sim. A sigla elimina o risco comum.', 'Sim. Ele vira dono de uma fazenda.', 'Não. O emissor continua o mesmo.'], 2,
          'Compare quem deve pagar, além dos nomes e dos setores.'),
    36: e('Qual é a primeira conferência para o recibo da cooperativa?',
          ['O número de letras da sigla.', 'Se a instituição e o produto são elegíveis no FGCoop.', 'A cotação da ação da cooperativa.'], 1,
          'Confira o vínculo da instituição antes de aplicar qualquer limite.'),
    # 15 + 45 = 60 mil elegíveis.
    37: e('Se as ações forem trocadas por outro CDB elegível do mesmo banco, quanto entra na conta da garantia?',
          ['R$ 60 mil.', 'R$ 45 mil.', 'R$ 15 mil.'], 0,
          'Primeiro separe os produtos elegíveis. Depois junte os créditos.',
          ['Posição de R$ 15 mil', 'Ações', 'CDB elegível',
           'A conta considera só os R$ 45 mil do CDB elegível.',
           'Os dois depósitos elegíveis somam R$ 60 mil, dentro dos limites do caso.',
           'Emissor', 'Canal de venda',
           'Confira quem emitiu cada papel. O mesmo aplicativo pode mostrar títulos de instituições diferentes.',
           'Um mesmo aplicativo pode mostrar investimentos com proteções diferentes.']),
    38: e('Que mudança diminui de verdade a dependência de um único inquilino?',
          ['Trocar o nome do fundo.', 'Comprar mais uma sala alugada à mesma empresa.', 'Distribuir os contratos entre inquilinos independentes.'], 2,
          'Conte quantas fontes de pagamento existem, além dos imóveis.'),
    39: e('Como conferir se o BDR e o ETF de ações têm uma empresa em comum?',
          ['Ver se têm o mesmo preço em reais.', 'Comparar o ativo representado com a carteira do ETF.', 'Comparar só os códigos.'], 1,
          'Instrumentos diferentes podem levar à mesma empresa.'),
    # 110 + 6 − 120 = −4.
    40: e('Se o rendimento fosse de R$ 6, qual seria o resultado?',
          ['Perda de R$ 4.', 'Ganho de R$ 4.', 'Perda de R$ 10.'], 0,
          'O rendimento cobre só parte da queda quando é menor que ela.'),
    41: e('Se a meta fosse 10% ao ano, que adicional valeria no modelo?',
          ['7% ao mês, além da TR.', '10% ao mês, sem TR.', '0,5% ao mês, além da TR.'], 2,
          'Para depósitos novos, a regra muda acima de 8,5% ao ano. Confira a data do depósito.'),
    42: e('Se fossem de grupos independentes, nas mesmas condições, quanto ficaria coberto?',
          ['R$ 160 mil.', 'R$ 290 mil.', 'R$ 250 mil.'], 1,
          'Agrupe por pessoa e por conglomerado. O limite global é conferido à parte.'),
    # 1.800 ÷ 7 = 257,142…: R$ 257,15 para não faltar.
    43: e('Se o prazo cair para sete meses, qual o menor aporte mensal igual, em centavos?',
          ['R$ 257,15.', 'R$ 257,14.', 'R$ 250.'], 0,
          'Divida o que falta por sete. Se a conta não fechar nos centavos, confira se os sete depósitos completam a meta.'),
    44: e('O que faria o total ser R$ 2.120, com a mesma taxa e o mesmo prazo?',
          ['Capitalizar a cada mês.', 'Reaplicar os juros todo mês.', 'Usar os R$ 2.000 como base fixa.'], 2,
          'Quanto cada mês teria de render para o total ser R$ 2.120? Que regra faz isso?'),
    45: e('Se os dois subissem 8%, qual seria o ganho real?',
          ['1%.', '0%.', '8%.'], 1,
          'Se o saldo e os preços sobem igual, quantas cestas o saldo compra no fim?'),
    46: e('Se a liberação atrasar dois meses, quando o dinheiro chega?',
          ['Um mês depois da mensalidade.', 'Ainda um mês antes.', 'No mesmo dia.'], 0,
          'Compare o mês em que o dinheiro cai com o mês do uso.'),
    # 900 × 0,9 = 810 g; 3 sacos = 2.430 g < 2.600 g: quatro.
    47: e('Com perda de 10% em cada saco, quantos seriam necessários?',
          ['Três sacos.', 'Dois sacos.', 'Quatro sacos.'], 2,
          'Com a perda, quantos gramas úteis cada saco entrega? Some saco a saco até passar de 2.600 g.'),
    # 10 ÷ 40 = 25%.
    48: e('Que alta recuperaria os R$ 10 sobre a nova base?',
          ['30%.', '25%.', '20%.'], 1,
          'A recuperação parte de qual preço? Compare os R$ 10 com esse preço.'),
}

atual = json.loads(ARQ.read_text(encoding='utf-8'))
assert len(atual) == 48
novo = [NOVOS.get(i + 1, item) for i, item in enumerate(atual)]
for i, item in enumerate(novo):
    assert item['explain'] in item['opts'], i + 1
if '--check' in sys.argv:
    if novo != atual:
        print('visionario-pratica.json fora do registro.')
        raise SystemExit(1)
    print('Bônus do intermediário do Visionário em dia.')
    raise SystemExit(0)
if novo != atual:
    ARQ.write_text(json.dumps(novo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
    if not biome.exists():
        biome = RAIZ / 'node_modules/.bin/biome'
    if biome.exists():
        subprocess.run([str(biome), 'format', '--write', ARQ.relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True,
                       capture_output=True, shell=sys.platform == 'win32')
    print(f'{len(NOVOS)} bônus gravados.')
else:
    print('Já aplicado.')
