"""Registro da revisão da atividade da Computação do Visionário (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/visionario/computacao/producao-flat2d/gerador/atividade_20261222.py

Grava nos manifestos o texto revisado de cada momento (pedido, pistas, quadro, o nome da previsão e
os retornos que mudaram) e o plano do "Ver exemplo" (`config.exemplo`), que mostra o gesto de montar
sem passar por uma escolha aceita. As soluções, os grupos e as opções não mudam. Rodar de novo não
muda nada. Depois dele, rode o gerar.py com --escrever (os roteiros e o arquivo do Zappy leem o
pedido e as pistas daqui). O porquê de cada mudança está no REVIEW.md, seção "Revisão da atividade".
"""

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
CURSO = Path(__file__).resolve().parents[2]

# (aula, momento): campos novos. prompt e hints são da interação; quadro, previsao (o nome) e
# exemplo, do config; ajuste, tente e explanation, da solução.
ATIVIDADE = {
    (1, 0): dict(
        prompt='Adapte a função de alerta do viveiro para a horta, com uma regra só para os três canteiros.',
        quadro='A • 22%, B • 30%, C • 41%. Na horta, 30% ainda é terra boa: o alerta é para o que fica abaixo disso. O viveiro usava 25%.',
        hints=['Teste o canteiro que está exatamente em 30%. Pela regra da horta, ele deve receber alerta?',
               'Se o limite mudar de novo no mês que vem, em quantos lugares você vai ter que mexer?'],
        previsao='Com a regra da horta, quantos canteiros recebem alerta?',
        ajuste='Esse limite é o do viveiro. Qual é o número da horta?',
        tente='Compare o canteiro B com a regra e conte quantos lugares mudariam se o limite mudasse.',
        explanation='Só A recebe alerta: B está em 30%, e 30% ainda é terra boa. Com uma função comum, a próxima mudança de limite se faz num lugar só.',
        exemplo=[2, 0, 0],
    ),
    (1, 1): dict(
        prompt='Monte a rotina do alerta para que uma leitura impossível nunca vire alerta.',
        quadro='O sensor pode mandar 22 ou −4. Umidade só existe de 0 a 100%.',
        hints=['Qual passo produz o número que todos os outros usam?',
               'Siga o −4 pela sua rotina. Em que passo ele é barrado: antes ou depois de virar alerta?'],
        ajuste='Qual passo traz o número que os outros passos usam?',
        tente='Siga o −4 pela rotina. Ele chega à função de alerta antes de ser conferido?',
        exemplo=[3, 2, 0, 1],
    ),
    (2, 0): dict(
        prompt='Escolha a busca mais barata para achar o sensor 16 e diga quantas consultas ela faz.',
        quadro='Sensores 1 a 16 em ordem. Cada consulta custa uma unidade. Na busca binária, quando há dois centrais, use o menor.',
        hints=['Na busca binária, depois de cada consulta, que trecho ainda pode ter o 16?',
               'Na sua contagem, a consulta que encontra o 16 entrou?'],
        previsao='Se a lista ordenada dobrar para 32, a busca binária pelo último faz quantas consultas?',
        exemplo=[0, 0],
    ),
    (2, 1): dict(
        hints=['Se A e B forem testadas em redes diferentes, a diferença de tempo vem da versão ou da rede?',
               'Abrir a tela prova que alguém consegue salvar sem mouse?'],
        ajuste='Quem não usa mouse consegue salvar na versão escolhida?',
        tente='Releia o teste: o que muda entre A e B além da versão? E a tarefa testada é a do critério?',
        exemplo=[0, 1, 0],
    ),
    (3, 0): dict(
        quadro='O gerador recebe o número de canteiros. A saída pode ser uma etiqueta com esse número ou um programa com comandos AVANÇAR e LER.',
        hints=['Depois do teste, o robô saiu da base? Se não saiu, o que a sua saída produziu?',
               'Conte as leituras registradas. Elas batem com os canteiros pedidos?'],
        exemplo=[0, 2],
    ),
    (3, 1): dict(
        hints=['Execute e leia a lista de leituras. Falta algum canteiro?',
               'Onde o robô está quando faz a primeira leitura?'],
        ajuste='Conte as leituras: todos os canteiros foram visitados?',
        exemplo=[0, 0, 1],
    ),
    (4, 0): dict(
        prompt='Monte o modelo do tanque: 3 L de rega por dia, durante três dias, e pelo menos 6 L no fim.',
        hints=['Quanto o tanque ganha ou perde por dia com a sua escolha?',
               'Depois do teste, leia o saldo de cada dia. As plantas receberam o combinado e o fim ficou em 6 L ou mais?'],
        exemplo=[0, 2],
    ),
    (4, 1): dict(
        hints=['Um passo a mais mudaria este teste?',
               'Analisar este contador é o mesmo que decidir, para qualquer programa e qualquer entrada, se ele para?'],
        tente='Distinga a análise deste contador de uma decisão para qualquer programa.',
        exemplo=[0, 0],
    ),
    (5, 0): dict(
        quadro='Grade 3 por 3. Saída embaixo à esquerda. Sensor em cima à direita. O centro está interditado. Norte sobe e leste vai à direita.',
        hints=['Conte, na grade, quantas casas separam a saída do sensor para cima e para a direita.',
               'Depois do teste, veja onde o robô parou. Ele bateu no centro ou saiu da grade?'],
        exemplo=[0, 1, 1, 0],
    ),
    (5, 1): dict(
        hints=['Leia a primeira linha do registro: com a casa livre, o robô saiu do lugar?',
               'Veja a posição final. O robô chegou a encostar na caixa?'],
        exemplo=[0, 1],
    ),
    (6, 0): dict(
        quadro='O tablet está no wi-fi da escola. O painel, em HTTPS, fica num servidor fora da escola. A escola contrata um provedor de internet.',
        hints=['O pedido é uma pergunta. Quem pergunta, e onde está quem responde?',
               'Antes de sair da escola, o pedido passa por um aparelho da própria rede. Qual?'],
        ajuste='Quem quer ver o painel? O caminho começa em quem pergunta.',
        tente='Depois do tablet, o pedido ainda está dentro da escola. Que aparelho ele encontra antes de sair?',
        exemplo=[0, 2, 3, 1],
    ),
    (6, 1): dict(
        hints=['Some o que sai em cada minuto e compare com a capacidade.',
               'Se você ampliar o link e também separar os lotes, quantos créditos gastou?'],
        tente='Some o minuto mais carregado e compare com a capacidade escolhida. Conte também os créditos.',
        exemplo=[1, 1],
    ),
    (7, 0): dict(
        quadro='A escola quer o total de visitas por semana, para comparar as últimas 4 semanas. A mesma pessoa pode visitar mais de uma vez.',
        hints=['É preciso saber quem visitou para contar visitas?',
               'Depois de 4 semanas, para que esse dado ainda serviria?'],
        exemplo=[0, 1],
    ),
    (7, 1): dict(
        hints=['Compare a permissão pedida com o que uma previsão do tempo precisa.',
               'Seu relato vai circular. O que o suporte precisa saber para agir, e o que não pode ir junto?'],
        exemplo=[1, 0, 1],
    ),
    (8, 0): dict(
        quadro='Manhã • 20%, vazio, 40%. Tarde • 50%, 70%. O vazio é a hora em que o sensor não respondeu.',
        hints=['Confira o turno de cada linha antes de somar.',
               'Depois do teste, veja o denominador. Quantas medições aconteceram de verdade de manhã?'],
        tente='O sensor mediu alguma coisa na hora vazia? Então ela entra na conta?',
        exemplo=[0, 1, 2],
    ),
    (8, 1): dict(
        hints=['Em que ordem os dias aconteceram, e não em que ordem os dados chegaram?',
               'O gráfico precisa mostrar partes de um total ou uma mudança ao longo dos dias?'],
        tente='Qual dia vem por último no calendário? Compare o primeiro com o último.',
        exemplo=[0, 1, 1],
    ),
    (9, 0): dict(
        hints=['A regra olha a medida. O modelo olha a maioria dos exemplos da sombra. O que cada um responde?',
               'Se as duas saídas discordam, regar na hora tira a dúvida ou só escolhe uma delas?'],
        ajuste='Compare 40% com o limite da regra. Ele está abaixo?',
        exemplo=[0, 1, 0],
    ),
    (9, 1): dict(
        hints=['Calcule a proporção de acertos em cada grupo.',
               'Uma prova com as mesmas questões que você já estudou mede o quanto você aprendeu?'],
        tente='Divida os acertos pelo total na sombra. E as fotos do novo teste, o modelo já viu?',
        exemplo=[1, 0, 0],
    ),
    (10, 0): dict(
        hints=['Separe a altura que aparece da quantidade de litros.',
               'Uma barra que começa em 97 mostra o volume inteiro ou só um pedaço dele? E qual fonte diz quem mediu?'],
        tente='Quanto o volume mudou em litros de um dia para o outro? Confira na fonte identificada.',
        exemplo=[0, 1, 1],
    ),
    (10, 1): dict(
        hints=['Qual valor a planilha revisada registra?',
               'Quem recebeu a versão com 50% consegue perceber que algo mudou, e por quê?'],
        exemplo=[0, 0, 1],
    ),
    (11, 0): dict(
        hints=['Conte quantos avisos o estudante recebe depois das 17 h.',
               'Quem precisa estar acordado para cuidar de uma urgência às 22 h?'],
        ajuste='Os avisos comuns depois do turno precisam chegar na hora?',
        tente='Quem está de plantão para responder à urgência?',
        exemplo=[0, 1],
    ),
    (11, 1): dict(
        hints=['Compare quanto tempo leva cada forma de registrar.',
               'O total inclui o tempo de alguém conferir e corrigir o que a ferramenta preencheu?'],
        exemplo=[0, 1, 0],
    ),
    (12, 0): dict(
        hints=['Quem precisa mudar o mural, e quem só precisa ver o resultado?',
               'Pense em quem só pode trabalhar à noite. Como essa pessoa revisa sem reunião e desfaz um erro?'],
        tente='Teste com quem trabalha em outro horário e com uma edição errada.',
        exemplo=[0, 1, 0],
    ),
    (12, 1): dict(
        hints=['Como a pessoa atingida se sentiria com cada forma de apoio?',
               'Cada escolha faz a agressão circular mais ou menos? Quem na escola pode agir?'],
        tente='Busque quem pode agir sem fazer a agressão circular de novo.',
        exemplo=[1, 0, 1],
    ),
    (13, 0): dict(
        exemplo=[0, 2],
    ),
    (13, 1): dict(
        hints=['Imagine o boletim com o som desligado.',
               'Quem não vê o gráfico consegue saber quanto a rega caiu só pela descrição? E para quem a turma autorizou a divulgação?'],
        tente='Leia a descrição sem olhar o gráfico e confira o público autorizado.',
        exemplo=[1, 0, 1],
    ),
    (14, 0): dict(
        hints=['Quanto tempo sobra para o teste em cada versão do painel?',
               'Depois do teste, leia a margem. Sobrou a hora para imprevistos?'],
        exemplo=[0, 1, 0],
    ),
    (14, 1): dict(
        hints=['Dois dias de medição permitem prometer o quê?',
               'O que a equipe de cultivo precisa ver medido para aceitar o piloto? E quando o acordo volta a ser discutido?'],
        tente='Releia o acordo do ponto de vista do conselho e do cultivo. Os dois sabem o que vai ser medido e quando rever?',
        exemplo=[1, 0, 1],
    ),
    (15, 0): dict(
        prompt='Regue os canteiros secos com a mesma dose, de pelo menos 2 L cada, e termine o dia com 4 L ou mais.',
        quadro='Dia quente • A 18%, B 28%, C 31%. Tanque com 8 L. Na horta, seco é abaixo de 30%; de 30% em diante, sem rega.',
        hints=['Quais canteiros estão abaixo do limite da horta?',
               'Quanto você pode gastar sem baixar de 4 L? Quanto isso dá por canteiro seco?'],
        tente='Faça a conta: 8 L menos as doses dos canteiros secos. Sobram 4 L?',
        explanation='A e B receberam 2 L cada, e sobraram 4 L. C, com 31%, ficou sem rega. Agora o painel precisa funcionar também num dia úmido.',
        exemplo=[2, 0],
    ),
    (15, 1): dict(
        hints=['Qual dos dois dias gasta mais água? Teste o seu plano primeiro nele.',
               'Quem abrir o painel vai saber que os números vêm de uma simulação, e o que ela não prevê?'],
        tente='Faça a conta do dia quente com a sua dose e confira se a legenda diz de onde vêm os números.',
        exemplo=[0, 0, 0],
    ),
}

# Passada da régua da Faísca (22/12/2026, docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md), por
# cima da revisão acima: o pedido é uma ação só, curta (ele aparece no balão do Zappy, em letra
# grande), sem o dado que decide uma escolha. A especificação da missão (os números da aula 4, da
# 14 e da 15) continua na tela, agora no quadro, que é o lugar do contexto; o que só estava no
# pedido e decidia uma escolha ("sem ler na base" fica, é a especificação; "pare quando o sensor
# detectar a caixa" sai, era a regra pedida) deixa de estar. O `tente` é o retorno de quem acertou
# a primeira escolha e errou uma das outras: começa reconhecendo o avanço e diz onde olhar. Vale
# por último.
REGUA_FAISCA = {
    (1, 0): dict(
        prompt='Adapte a função de alerta do viveiro para a horta.',
        quadro='A • 22%, B • 30%, C • 41%. Na horta, 30% ainda é terra boa: o alerta é para o que fica abaixo disso. O viveiro usava 25%, e o limite ainda pode mudar.',
        tente='O limite da horta está certo. Agora teste o B, que está em 30%, e pense: se o limite mudar, em quantos lugares você mexe?',
    ),
    (1, 1): dict(
        prompt='Monte a rotina do alerta, passo a passo.',
        quadro='O sensor pode mandar 22 ou −4. Umidade só existe de 0 a 100%, e uma leitura impossível nunca pode virar alerta.',
        tente='A rotina começa no passo certo. Agora siga o −4: ele chega à função de alerta antes de ser conferido?',
    ),
    (2, 0): dict(
        prompt='Ache o sensor 16 gastando o mínimo de consultas.',
        tente='Essa é a busca mais barata aqui. Agora conte as consultas: a que encontra o 16 entrou na conta?',
    ),
    (2, 1): dict(
        prompt='Escolha a versão do app e como testá-la.',
        tente='A versão escolhida atende o critério. Agora o teste: o que muda entre A e B além da versão? E a tarefa testada é a do critério?',
    ),
    (3, 0): dict(
        tente='A saída certa é um programa. Agora conte os comandos LER: eles batem com os dois canteiros pedidos?',
    ),
    (3, 1): dict(
        tente='O número de ciclos está certo. Agora confira onde o robô está na primeira leitura e se a última ficou.',
    ),
    (4, 0): dict(
        prompt='Monte o modelo do tanque para os três dias.',
        quadro='Começo • 12 L. As plantas precisam de 3 L de rega por dia. Reposição diária de até 1 L. No fim do terceiro dia, pelo menos 6 L. Sem chuva e sem perdas.',
        tente='A reposição está certa. Agora a rega: quanto as plantas precisam por dia, segundo o quadro?',
    ),
    (4, 1): dict(
        tente='Este teste acabou por tempo, certo. Agora: decidir isso para qualquer programa e qualquer entrada é a mesma coisa?',
    ),
    (5, 0): dict(
        quadro='Saída embaixo à esquerda, sensor em cima à direita e o centro interditado, como na grade. Norte sobe e leste vai à direita.',
        tente='O primeiro movimento serve. Agora veja onde o robô parou: ele bateu no centro ou saiu da grade?',
    ),
    (5, 1): dict(
        prompt='Programe o robô para chegar perto da caixa sem bater nela.',
        tente='Com a casa livre, o robô anda. Agora: o que ele faz quando o sensor lê bloqueada?',
    ),
    (6, 0): dict(
        tente='O pedido começa no tablet. Depois dele, ainda dentro da escola, que aparelho ele encontra antes de sair?',
    ),
    (6, 1): dict(
        tente='Essa capacidade pode funcionar. Agora some o minuto mais carregado e compare com ela. Conte também os créditos.',
    ),
    (7, 0): dict(
        prompt='Monte a coleta do painel de visitas.',
        tente='O contador basta para a finalidade. Agora o prazo: depois de 4 semanas, para que o dado ainda serviria?',
    ),
    (7, 1): dict(
        prompt='Decida o que fazer com a nova versão do app.',
        tente='A permissão ficou bloqueada. Agora a ajuda: por onde o relato vai, e o que vai nele?',
    ),
    (8, 0): dict(
        prompt='Calcule a média de umidade da manhã.',
        tente='O turno está certo. Agora a hora vazia: o sensor mediu alguma coisa nela? Então ela entra na conta?',
    ),
    (8, 1): dict(
        prompt='Monte o gráfico da tarde e diga quanto a umidade mudou.',
        tente='A ordem pela data está certa. Agora: que dia vem por último no calendário? Compare o primeiro com o último.',
    ),
    (9, 0): dict(
        prompt='Compare a resposta da regra com a do modelo.',
        tente='A saída da regra está certa. Agora conte os exemplos da sombra e pense no que fazer quando as duas discordam.',
    ),
    (9, 1): dict(
        prompt='Compare o acerto nos dois grupos e proponha um teste novo.',
        tente='O grupo está certo. Agora divida os acertos pelo total na sombra. E as fotos do novo teste, o modelo já viu?',
    ),
    (10, 0): dict(
        prompt='Monte o gráfico dos dois dias para o boletim.',
        tente='O eixo está certo. Agora: quanto o volume mudou em litros? Confira na fonte que diz quem mediu.',
    ),
    (10, 1): dict(
        prompt='Corrija o boletim.',
        tente='O valor certo é o da planilha. Agora: quem recebeu a versão antiga percebe que algo mudou, e por quê?',
    ),
    (11, 0): dict(
        prompt='Organize os avisos que chegam fora do turno.',
        tente='Os avisos comuns estão resolvidos. Agora a urgência: quem está de plantão para responder?',
    ),
    (11, 1): dict(
        prompt='Redesenhe o turno de registro com a ferramenta nova.',
        tente='O registro automático está certo. Agora: o total inclui o tempo de alguém conferir e corrigir o que ela preencheu?',
    ),
    (12, 0): dict(
        prompt='Configure o mural da dupla.',
        tente='A edição está com quem deve. Agora pense em quem trabalha em outro horário e em uma edição errada.',
    ),
    (12, 1): dict(
        prompt='Ajude quem foi atacado no fórum.',
        quadro='Um colega foi exposto numa montagem no fórum da turma. O fórum tem moderação escolar e canal reservado. Nenhuma mensagem real é enviada.',
        tente='O apoio começou bem. Agora: quem pode agir sem fazer a montagem circular de novo?',
    ),
    (13, 0): dict(
        tente='Essa trilha pode ser usada. Agora a ficha: ela é a da trilha que você escolheu?',
    ),
    (13, 1): dict(
        prompt='Publique o boletim da rega no mural.',
        tente='O áudio ficou acessível. Agora leia a descrição sem olhar o gráfico e confira o público autorizado.',
    ),
    (14, 0): dict(
        prompt='Planeje a entrega do painel dentro do prazo.',
        quadro='Prazo • 6 h, com 1 h de reserva. Painel simples 3 h ou animado 5 h. Teste e revisão levam 2 h, e quem revisa é outra pessoa da dupla.',
        tente='O painel cabe no prazo. Agora: o teste entrou no plano? E quem confere o trabalho?',
    ),
    (14, 1): dict(
        prompt='Monte a proposta para o conselho e o cultivo.',
        tente='A evidência está certa. Agora releia o acordo pelos dois lados: os dois sabem o que vai ser medido e quando rever?',
    ),
    (15, 0): dict(
        prompt='Programe a rega do dia quente.',
        quadro='A • 18%, B • 28%, C • 31%. Seco é abaixo de 30%. Tanque com 8 L. Cada canteiro seco recebe a mesma dose, de pelo menos 2 L, e o dia termina com 4 L ou mais.',
        tente='O limite está certo. Agora a conta: 8 L menos as doses dos canteiros secos. Sobram 4 L?',
    ),
    (15, 1): dict(
        prompt='Crie o painel de rega para os dois dias.',
        quadro='Abaixo de 30% • quente 18, 28, 31 e úmido 26, 38, 52. Dose mínima de 2 L. Reserva final mínima de 2 L. Dados fictícios: quem lê precisa saber disso.',
        tente='Esse início pode funcionar. Agora faça a conta do dia quente com a sua dose e confira se a legenda diz de onde vêm os números.',
    ),
}

mudou = 0
for n in range(1, 16):
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    texto = arq.read_text(encoding='utf-8')
    m = json.loads(texto)
    for j, mo in enumerate(m['blocks'][-1]['content']['activity']['momentos']):
        novo = {**ATIVIDADE.get((n, j), {}), **REGUA_FAISCA.get((n, j), {})}
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        for campo, valor in novo.items():
            if campo in ('prompt', 'quadro', 'ajuste', 'tente', 'previsao', 'hints'):
                for t in valor if campo == 'hints' else [valor]:
                    assert len(t) <= 200, (n, j, campo, len(t))
            if campo == 'previsao':
                cfg['previsao']['nome'] = valor
            elif campo in ('prompt', 'hints'):
                i[campo] = valor
            elif campo in ('quadro', 'exemplo'):
                cfg[campo] = valor
            else:
                sol[campo] = valor
    # O config sai com as chaves na ordem do esquema, com o exemplo logo depois dos grupos.
    for mo in m['blocks'][-1]['content']['activity']['momentos']:
        cfg = mo['interaction']['config']
        ordem = ['mechanic', 'cena', 'historia', 'titulo', 'quadro', 'grupos', 'exemplo', 'previsao']
        mo['interaction']['config'] = {k: cfg[k] for k in [*ordem, *cfg] if k in cfg}
    novo_texto = json.dumps(m, ensure_ascii=False, indent=2) + '\n'
    if json.loads(novo_texto) != json.loads(texto):
        mudou += 1
    arq.write_text(novo_texto, encoding='utf-8', newline='\n')
print(f'{mudou} manifesto(s) com texto novo. Rode o biome format nos manifestos e depois o gerar.py --escrever.')
