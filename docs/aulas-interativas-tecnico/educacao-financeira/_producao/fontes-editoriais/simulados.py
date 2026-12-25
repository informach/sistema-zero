from pathlib import Path
import json,random
from atividades import choice, clean, money
from perfis import PROFILE_NAMES
from projeto import BASE

def cq(prompt,good,bad,explanation):
    assert len(bad)==4 and good not in bad and len(set(bad))==4
    return dict(prompt=clean(prompt),options=[clean(good)]+[clean(x) for x in bad],correctAnswer=clean(good),explanation=clean(explanation),responseType='choice')
def nq(prompt,value,wrong,explanation,unit='reais'):
    fmt=lambda x:money(x) if unit=='reais' else f'{x:g}'.replace('.', ',') + ('%' if unit == '%' else ' ' + unit)
    return cq(prompt,fmt(value),[fmt(x) for x in wrong],explanation)

CONCEITOS = {
    key: cq(prompt, good, bad, explanation)
    for key, prompt, good, *bad, explanation in (
        line.split('|') for line in Path(__file__).with_name('simulados-conceitos.txt').read_text(encoding='utf-8').splitlines()
    )
}


def conceitos(keys):
    return [dict(CONCEITOS[key], options=list(CONCEITOS[key]['options'])) for key in keys.split()]


def construtor():
    return [
        *conceitos('planejamento recibo'),
        nq('O caixa da turma começou com 56 reais. Entraram mais 13 e saíram 18. Qual é o novo saldo?',
           51, [25, 31, 38, 69], 'Some a entrada ao saldo inicial e tire o gasto. De 69 reais, restam 51.'),
        nq('Quatro cadernos avulsos custam 9 reais cada. O kit com quatro custa 30 reais mais 2 de entrega. Quanto se economiza com o kit?',
           4, [2, 6, 9, 32], 'Os avulsos custam 36 reais. Com a entrega, o kit custa 32 reais. A diferença é de 4 reais.'),
        nq('Um jogo de 36 reais teve desconto de 7 reais. Debinha pagou com uma nota de 50. Qual foi o troco?',
           21, [7, 14, 29, 43], 'O preço baixou para 29 reais. Tirando 29 de 50, o troco é de 21 reais.'),
        *conceitos('senha'),
        nq('A turma quer juntar 63 reais. Já tem 27 e guarda 9 no fim de cada semana, exceto na segunda semana, quando não guarda nada. Em quantas semanas alcança a meta?',
           5, [2, 3, 4, 7], 'Faltam 36 reais. Os quatro depósitos de 9 acontecem nas semanas 1, 3, 4 e 5.', 'semanas'),
        nq('Dos 56 reais do caixa, 18 estão reservados para tinta. A madeira custa 31 reais. Quanto pode custar a entrega, no máximo, para a turma manter a reserva e comprar a madeira?',
           7, [18, 25, 31, 38], 'Restam 38 reais para a madeira e a entrega. Depois dos 31 da madeira, sobram 7 reais.'),
        *conceitos('titulo prazo comparar promessa protecao socio indice'),
    ]


def explorador():
    nome = 'Dedé'
    a, b, c = (23, 8, 6)
    meta, tem, por_vez = (28, 12, 4)
    preco, por_cento = (30, 10)
    emprestado, taxa, meses = (100, 10, 2)
    saldo = a-b-c
    rodadas = (meta-tem)//por_vez
    desconto = preco*por_cento//100
    juro = emprestado*taxa//100
    return [
        *conceitos('ex-troco seguranca'),
        nq(f'{nome} tinha {a} reais. Pagou {b} reais por papel e {c} reais por tinta. Quanto sobrou?',
           saldo, [a-b, a-c, b+c, a], f'Os dois pagamentos somam {b+c}. O saldo é de {saldo} reais.'),
        *conceitos('ex-ipca'),
        nq(f'Um jogo custa {preco} reais e está com {por_cento}% de desconto. Quanto se paga?',
           preco-desconto, [preco, desconto, preco+desconto, preco-por_cento],
           f'Divida {preco} em dez partes iguais. Cada parte vale {desconto} reais, e uma parte sai do preço.'),
        *conceitos('ex-selic'),
        nq(f'{nome} quer juntar {meta} reais e já tem {tem}. Vai guardar {por_vez} reais por semana. Quantas semanas faltam?',
           rodadas, [rodadas-1, rodadas+1, meta//por_vez, tem], f'Faltam {meta-tem} reais. Conte de {por_vez} em {por_vez} até chegar lá.', 'semanas'),
        nq(f'Um empréstimo de {emprestado} reais tem juro simples de {taxa}% ao mês. Ele será pago todo de uma vez, depois de {meses} meses. Quanto será devolvido?',
           emprestado+meses*juro, [juro*meses, emprestado+meses, emprestado+juro, emprestado+meses*juro+1],
           f'O juro simples é sempre igual: {juro} reais por mês. Em {meses} meses, são {meses*juro} reais a mais.'),
        *conceitos('ex-aniversario ex-tesouro ex-prefixada'),
        nq('A Debinha e o Dedé aplicaram o mesmo valor. A Debinha ganhou 40 reais com 100% do CDI. O Dedé tem 50% do CDI. Quanto o Dedé ganhou?',
           20, [10, 40, 50, 90], 'Cinquenta por cento é a metade. A metade de 40 é 20.'),
        *conceitos('ex-fgc ex-dividendo ex-ibovespa'),
    ]


def escolar(indice):
    context, capital, gasto, taxa, preco, prazo = [
        ('Na feira da escola.', 250, 90, 10, 60, 3),
        ('Na organização de um torneio.', 400, 130, 15, 80, 4),
        ('Na preparação de um festival.', 600, 180, 20, 125, 5),
        ('No planejamento de um curso profissional.', 800, 230, 25, 160, 6),
    ][indice]
    juros = capital*taxa//100
    composto = round(capital*(1+taxa/100)**2, 2)
    subida = preco*taxa//100
    final = preco+subida
    calc = [
        nq(f'{context} A equipe recebeu {capital} reais. Dos {gasto} reais previstos para materiais, metade foi paga agora. Quanto ainda está em caixa antes dos próximos pagamentos?',
           capital-gasto/2, [capital-gasto, gasto/2, capital, capital+gasto/2],
           f'O caixa só registra o que já saiu: {money(capital)} menos {money(gasto/2)}.'),
        nq(f'{context} Um fornecedor pede {preco} reais à vista. Outro cobra {prazo} parcelas de {preco//prazo+2} reais, sem taxa além das parcelas. Quanto custa a oferta parcelada no total?',
           prazo*(preco//prazo+2), [preco, preco//prazo+2, preco+2, preco+prazo],
           f'Multiplique cada parcela de {money(preco//prazo+2)} por {prazo}.'),
        nq(f'{context} Uma cesta que custava {preco} reais passou a custar {final} reais. Qual foi o aumento percentual dessa cesta?',
           taxa, [taxa/2, taxa*2, taxa-1, taxa+5],
           f'A diferença é {subida} reais. Compare a diferença com o preço inicial, de {preco} reais.', '%'),
        nq(f'{context} Uma simulação aplica juros simples de {taxa}% por período a {capital} reais durante {prazo} períodos. Qual é só o total de juros?',
           juros*prazo, [juros, 0, capital+juros*prazo, juros*(prazo-1)],
           f'Cada período rende {money(juros)} sobre o capital inicial. Multiplique por {prazo}.'),
        nq(f'{context} Num modelo sem taxas ou aportes, {capital} reais rendem {taxa}% de juros compostos por rodada. Qual é o saldo após duas rodadas?',
           composto, [capital+2*juros, capital+juros, capital, round(composto+juros, 2)],
           f'Na primeira rodada, o saldo chega a {money(capital+juros)}. Na segunda, aplique {taxa}% sobre esse novo saldo.'),
        nq(f'{context} O preço de {preco} reais sobe {subida} reais e depois recebe {taxa}% de desconto sobre o preço novo. Qual é o valor final, arredondado em centavos?',
           round(final*(1-taxa/100), 2), [preco, final, round(preco*(1-taxa/100), 2), final+subida],
           f'O desconto incide sobre {money(final)}, que é o preço depois do aumento.'),
        nq(f'{context} A equipe já separou {gasto} reais para uma meta de {capital} reais. Vai guardar mais {preco} reais por mês durante {prazo} meses. Qual será a diferença entre o total guardado e a meta? Responda com o valor positivo.',
           abs(gasto+preco*prazo-capital), [0, preco, gasto, capital],
           f'O total guardado será {money(gasto+preco*prazo)}. Compare com a meta de {money(capital)}.'),
        nq(f'{context} Um pagamento de {capital} reais pode ser feito hoje com redução de {taxa}%. Qual é o valor a pagar?',
           capital-juros, [capital, juros, capital+juros, capital-juros*2],
           f'A redução é de {money(juros)}. Subtraia do preço original.'),
    ]
    if indice == 0:
        calc[5] = nq(f'{context} O kit custa {preco} reais e a entrega custa mais {subida}. O orçamento é de {preco+subida+10} reais. Quanto sobra?',
                     10, [subida, subida+10, preco, preco+subida],
                     f'Some kit e entrega: {money(preco+subida)}. Depois tire esse valor do orçamento.')
    if indice >= 2:
        calc[7] = nq(f'{context} Uma aplicação rende {taxa}% em um período, sem custos. Quanto é preciso aplicar hoje para chegar a {capital+juros} reais no fim desse período?',
                     capital, [capital+juros, capital-juros, juros, capital+2*juros],
                     f'Divida {money(capital+juros)} pelo fator correspondente a 100% + {taxa}%.')
    produto = [
        'pos liquidez banco debenture fgc poupanca atraso carencia',
        'taxa resgate divida limite mercado aniversario educa calendario',
        'referencia saida emissao garantia prefixado fluxo liquido concentracao',
        'custo reserva grupo canal preco intervalo retencao perda',
    ][indice]
    if indice == 3:
        calc[:5] = [
            nq('Uma turma recebeu R$ 800 de inscrições e pagou R$ 115 de sinal. Ainda precisa quitar outros R$ 115 reservados no caixa. Quanto está livre para novas despesas?',
               570, [685, 230, 115, 800], 'Além dos 115 reais já pagos, outros 115 estão comprometidos. Restam 570 reais livres.'),
            nq('Um curso custa R$ 160 à vista ou seis mensalidades de R$ 28. Sem outras taxas, qual é o acréscimo percentual total sobre o preço à vista?',
               5, [8, 6, 10, 28], 'O total é de 168 reais. Os 8 reais a mais representam 5% de 160 reais.', '%'),
            nq('Uma mensalidade subiu de R$ 160 para R$ 200. Qual desconto sobre o novo preço faria a mensalidade voltar ao valor anterior?',
               20, [25, 40, 16, 10], 'A redução de 40 reais é calculada sobre 200 reais. A base do desconto é o preço novo.', '%'),
            nq('Em um contrato de R$ 800, os juros simples são de 2% ao mês por seis meses. Quanto se paga ao final, somando principal e juros, sem outras cobranças?',
               896, [96, 816, 880, 960], 'Cada mês acrescenta 16 reais. Em seis meses, o total é de 800 mais 96 reais.'),
            nq('Uma reserva de R$ 800 rendeu 5% no primeiro ano e 10% no segundo, sem saques, aportes ou custos. Qual foi o ganho total em reais?',
               124, [40, 80, 120, 924], 'Depois do primeiro ano há 840 reais. O segundo acrescenta 84 reais. O ganho somado é de 124 reais.'),
        ]
        calc[5] = nq('Uma pessoa recebe R$ 3.200 líquidos no mês. Aluguel e contas somam R$ 1.460, comida e transporte somam R$ 920 e a reserva planejada é de R$ 400. Quanto fica livre depois das três separações?',
                     420, [820, 1740, 1340, 400], 'Some 1.460 + 920 + 400 = 2.780. Subtraia do rendimento de 3.200 reais.')
        calc[6] = nq('Uma dívida vence hoje. À vista custa R$ 990. O parcelamento tem entrada de R$ 360 e duas parcelas de R$ 350. Quanto a mais custa parcelar, considerando só esses pagamentos?',
                     70, [10, 60, 360, 700], 'O parcelamento soma 360 + 350 + 350 = 1.060 reais. A diferença é de 70 reais.')
    contas = ['credito real', 'fatura poder', 'minimo inflacao', 'renda-variavel nota'][indice]
    renda_variavel = ['etf fii', 'cesta vacancia', 'carteira dividendo', 'peso provento'][indice]
    return [*conceitos(contas), *calc, *conceitos(produto), *conceitos(renda_variavel)]


LEVELS = {
    'explorador': 'Anos Iniciais',
    'construtor': 'Anos Iniciais',
    'inventor': 'Nível1',
    'arquiteto': 'Nível2',
    'visionario': 'Nível3',
    'realizador': 'Percurso adulto',
}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')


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
    banks = [explorador(), construtor(), *(escolar(i) for i in range(4))]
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
            (out/f'{band}-{suffix}.md').write_text('\n'.join(lines), encoding='utf-8')
        (out/f'{band}-simulado.elevenlabs.txt').write_text(voice(title, questions), encoding='utf-8')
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
    cases = [
        ('orcamento', 'Dedé tem 7 fichas. Ele coloca 2 na caixa da feira. Quantas ficam na mesa?',
         '5 fichas.', '2 fichas.', '7 fichas.', 'Separe as 2 que foram para a caixa. Conte as que ficaram na mesa.',
         [('Na mesa no começo', '7 fichas'), ('Foram para a caixa', '2 fichas')]),
        ('precos', 'A mesma borracha custa 4 fichas na banca azul e 6 na verde. Qual banca pede menos fichas?',
         'Azul.', 'Verde.', 'As duas pedem igual.', 'Compare 4 fichas com 6. A banca azul pede menos.',
         [('Banca azul', '4 fichas'), ('Banca verde', '6 fichas')]),
        ('metas', 'Debinha quer encher um cartão com 5 adesivos. Já colou 2. Quantos ainda faltam?',
         '3 adesivos.', '2 adesivos.', '5 adesivos.', 'Mostre 5 espaços no papel e cubra 2. Conte os espaços livres.',
         [('Espaços no cartão', '5'), ('Adesivos já colados', '2')]),
        ('risco', 'Precisamos da ficha hoje. Uma caixa abre hoje. A outra só abre amanhã. Qual caixa ajuda agora?',
         'A que abre hoje.', 'A que abre amanhã.', 'As duas abrem agora.', 'Escolha a caixa pelo momento em que a ficha é necessária.',
         [('Caixa A', 'Abre hoje'), ('Caixa B', 'Abre amanhã')]),
        ('necessidades', 'O lanche acabou e a turma está com fome. A turma só pode pegar uma coisa. O que ajuda a resolver isso agora?',
         'Um lanche.', 'Um brinquedo.', 'Uma fita para enfeitar.', 'Pense no que resolve a fome agora.',
         [('O que aconteceu', 'A turma está com fome'), ('A escolha', 'Uma coisa')]),
        ('pagamentos', 'Na brincadeira de loja, uma pessoa recebe as fichas do pagamento. Quem fica com menos fichas depois da compra?',
         'Quem pagou.', 'Quem recebeu.', 'Ninguém mudou.', 'Passe uma ficha da mão de quem pagou para a mão de quem recebeu.',
         [('Cliente', 'Entrega fichas'), ('Loja', 'Recebe fichas')]),
    ]
    questions = []
    for i, (topic, prompt, good, bad1, bad2, explanation, cards) in enumerate(cases, 1):
        q = choice(prompt, good, bad1, bad2, explanation, f'encerramento-faisca-{topic}')
        q.update(key=f'faisca-desafio-v2-q{i}', visualCards=cards,
                 access='Um adulto pode ler e mover fichas conforme a escolha da criança, sem nota ou limite de tempo.')
        random.Random(q['key']).shuffle(q['options'])
        questions.append(q)
    out = BASE/'avaliacoes'
    title = 'Desafio das pequenas escolhas'
    write_json(out/'faisca-desafio.json', dict(
        publicName=title, ageBand='faisca', version=2, state='autoria-local-nao-publicada',
        kind='desafio-de-compreensao-sem-nota', notFormalExam=True, questions=questions))
    (out/'faisca-desafio.elevenlabs.txt').write_text(voice(title, questions), encoding='utf-8')


if __name__ == '__main__':
    generate()
    young_challenge()
