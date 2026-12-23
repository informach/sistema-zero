"""Casos autorais para aplicar regras já ensinadas, sem recomendar um produto."""
import copy,json,random
from projeto import TARGETS

def build(topic,band,tier,part):
    key=f'olitef-{band}-{tier}-regra-{topic}'
    if topic=='poupanca':
        title='Poupança: cenário, referência e período'
        objective='Identificar a regra aplicável ao cenário e distinguir taxa anual de remuneração mensal.'
        if tier=='basico':
            prompt='Considere depósitos sujeitos à regra nova. No cenário fictício A, a meta Selic é de 10% ao ano; no B, é de 8%. Qual parcela adicional corresponde às regras ensinadas, antes de combinar com a TR?'
            good='A: 0,5% ao mês. B: 70% da meta anual, mensalizada.'
            wrong=['A: 70% da meta anual. B: sempre 0,5% ao mês.','Os dois: 70% do saldo a cada mês.']
            explanation='O limite é a meta de 8,5% ao ano: acima dele, a parcela adicional é 0,5% ao mês; até ele, a referência adicional é 70% da meta anual, mensalizada. A TR compõe a remuneração.'
            data=None
        elif tier=='intermediario':
            prompt='Num cenário fictício com meta Selic de 8% ao ano, qual é a referência adicional anual correspondente a 70% dessa meta, ANTES da mensalização e da TR? Responda em porcentagem ao ano, sem calcular a taxa mensal.'
            good=5.6;wrong=[];data=dict(referencePercent=8,sharePercent=70)
            explanation='70% de 8% = 0,70 × 8% = 5,6% ao ano. Isso ainda não é a taxa mensal creditada: respeite o período e a composição com a TR.'
        else:
            prompt='Uma proposta destaca 0,5% ao mês; outra destaca 5,6% ao ano antes da mensalização e da TR. Alguém escolhe a segunda porque 5,6 é maior que 0,5. Qual revisão é necessária?'
            good='Colocar taxas e condições no mesmo período antes de comparar.'
            wrong=['Comparar só os números, pois o símbolo % elimina a diferença de período.','Somar as duas taxas e atribuir o resultado a qualquer poupança.']
            explanation='Os períodos diferem. O número 5,6 ao ano não é comparável diretamente a 0,5 ao mês. A regra de cada cenário e a TR também precisam ser consideradas.'
            data=None
    else:
        title='FGC: somar créditos e considerar os limites'
        objective='Aplicar o teto ordinário ao conglomerado e distinguir esse teto da janela global de cobertura.'
        if tier=='basico':
            prompt='Uma pessoa tem CDB e RDB elegíveis no mesmo conglomerado. Neste exercício, as demais condições de cobertura estão atendidas. O limite ordinário de R$ 250.000 vale separadamente para cada nome de produto?'
            good='Não. Os créditos elegíveis do mesmo conglomerado são somados para esse limite.'
            wrong=['Sim. Cada CDB ou RDB cria automaticamente outro limite de R$ 250.000.','Sim. Qualquer investimento no aplicativo passa a ter esse limite.']
            explanation='O limite ordinário é por CPF ou CNPJ, por instituição ou conglomerado, somando créditos elegíveis. Há ainda teto global; cobertura não significa resgate imediato nem proteção de qualquer ativo.'
            data=None
        elif tier=='intermediario':
            prompt='Uma pessoa fictícia tem R$ 180.000 em CDB e R$ 90.000 em RDB elegíveis no mesmo conglomerado. Neste modelo, as demais condições estão atendidas e o teto global não foi usado. Qual parcela da soma está dentro do limite ordinário de R$ 250.000?'
            good=250000;wrong=[];data=dict(first=180000,second=90000,limit=250000)
            explanation='Os créditos somam R$ 270.000. O teto ordinário informado limita a parcela coberta deste modelo a R$ 250.000; R$ 20.000 excedem esse teto. Não se trata de promessa de prazo de pagamento.'
        else:
            prompt='Num exercício sobre a mesma janela de quatro anos ainda em curso, uma pessoa já recebeu R$ 900.000 de indenizações computáveis no teto global de R$ 1.000.000. Um novo crédito elegível seria limitado a R$ 250.000 pela regra ordinária. As demais condições estão atendidas. Qual teto ainda mais restrito precisa ser considerado?'
            good='Restam R$ 100.000 na janela global informada; o teto ordinário não cria uma janela nova.'
            wrong=['Os R$ 250.000 sempre são somados sem considerar indenizações anteriores.','Cada novo produto reinicia automaticamente os quatro anos e o milhão.']
            explanation='R$ 1.000.000 − R$ 900.000 = R$ 100.000. No modelo, esse saldo da janela é menor que o teto ordinário. Não transfira o resultado para uma situação real sem conferir todos os requisitos.'
            data=None
    q=dict(key=key+'-q1',responseType='numeric' if data else 'choice',prompt=prompt,correctAnswer=good,explanation=explanation,family='poupanca-adicional-modelo' if topic=='poupanca' else 'fgc-teto-modelo',source='Autoria Sistema Zero; aplicação da regra ensinada no vídeo, com cenários fictícios.',reservedForAssessment=False,promptAudioText=prompt)
    if data:q.update(calculationData=data,unit='porcentagem ao ano' if topic=='poupanca' else 'reais')
    else:
        q['options']=[good]+wrong;random.Random(key).shuffle(q['options']);q['feedbackByChoice']={o:explanation for o in q['options']}
    second=dict(key=key+'-q2',responseType='justification',prompt='Explique qual regra e qual período ou agrupamento sustentam sua resposta. Diga uma condição que precisaria ser conferida em outro caso.',correctAnswer=explanation,explanation=explanation,family=key+'-explicacao',rubric=['Usar a regra e os dados do caso.','Distinguir referência, período ou agrupamento; não repetir só o número.'],promptAudioText='Explique qual regra e qual período ou agrupamento sustentam sua resposta. Diga uma condição que precisaria ser conferida em outro caso.',source=q['source'],reservedForAssessment=False,dependsOnQuestionKey=q['key'])
    return dict(key=key,title=title,concept=topic if topic=='poupanca' else 'garantias',macro='MA02/MT02',objective=objective,prerequisiteVideoPart=part,supports='Regra à vista durante o estudo, unidades explícitas, leitura e resposta oral ou ditada.',reviewExtension=True,questions=[q,second])

def generate():
    for band in ['inventor','arquiteto','visionario','realizador']:
        folder=TARGETS[band];course=json.loads((folder/'roteiros/curso.json').read_text(encoding='utf-8'));parts={p['topic']:p['key'] for l in course['lessons'] for p in l['parts']}
        for tier in ['basico','intermediario','avancado']:
            path=folder.parent/'bibliotecas/educacao-financeira'/(tier+'.json');lib=json.loads(path.read_text(encoding='utf-8'))
            lib['activities']=[a for a in lib['activities'] if not a.get('reviewExtension')]
            for topic in ['poupanca','fgc']:lib['activities'].append(build(topic,band,tier,parts['poupanca' if topic=='poupanca' else 'garantias']))
            path.write_text(json.dumps(lib,ensure_ascii=False,indent=2),encoding='utf-8')
    print('24 atividades e 48 passos de aplicação de regras, com base teórica indicada.')

if __name__=='__main__':generate()
