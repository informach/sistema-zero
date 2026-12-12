"""Cobertura de distinções que não podem ficar escondidas em tópicos amplos."""
from pathlib import Path
import json,random
from atividades import clean,choice
from projeto import BASE
# Conceito de vídeo, título, fato, erro1, erro2, caso aplicado, conclusão, caso de contraste, conclusão.
UNITS=[
('pagamentos','Instituições e supervisão','CVM acompanha o mercado de valores mobiliários; Banco Central e outros supervisores têm campos próprios.','CVM é um índice de inflação.','Todo serviço financeiro tem exatamente o mesmo supervisor.',
'Um quadro mostra Banco Central, CVM, Susep e Previc em campos diferentes. Podemos trocar todos os nomes sem mudar a informação?','Não. É preciso relacionar cada instituição ao seu campo de atuação.',
'Uma instituição é supervisora, e outra oferece um produto financeiro. Exercem necessariamente a mesma função?','Não. Supervisão e oferta de serviços são funções diferentes.'),
('indexadores','A referência de uma regra','TR significa Taxa Referencial; CDI e IPCA têm outras funções.','TR é o nome de uma empresa de energia.','Todo percentual mede inflação.',
'Um cartão usa CDI como referência de juros; outro usa IPCA ligado à inflação. Os dois respondem à mesma pergunta?','Não. É preciso identificar a função da referência antes de comparar.',
'Um anúncio informa110%do CDI, sem dizer o CDI futuro. Podemos afirmar que o capital ganhará110%?','Não. O percentual se aplica à referência, e não diretamente como esse ganho sobre o capital.'),
('poupanca','Acesso e crédito do rendimento','Poder retirar não significa receber integralmente um ciclo ainda não encerrado.','Liquidez garante todo rendimento de um ciclo incompleto.','O hábito de poupar obriga usar uma caderneta.',
'Uma pessoa pode sacar hoje, mas o crédito do rendimento tem data própria. Conseguir sacar prova que todo rendimento do ciclo já foi recebido?','Não. Acesso ao recurso e momento do rendimento são aspectos diferentes.',
'Um saldo aumentou depois de um depósito. Só isso demonstra que o produto rendeu essa diferença?','Não. É preciso separar aporte novo e rendimento.'),
('titulos-publicos','Selic, Prefixado e IPCA+','Selic acompanha uma referência de juros; Prefixado tem taxa definida; IPCA+ combina inflação e taxa.','Todo título público paga dividendos de uma empresa.','O nome IPCA+ significa participação societária.',
'Um cartão tem taxa definida; outro acompanha uma referência que pode mudar. Os valores futuros são conhecidos do mesmo modo?','Não. Uma regra prefixada e uma pós-fixada dependem de informações diferentes.',
'Um título IPCA+ é vendido antes do vencimento. O nome garante um preço de venda sempre crescente?','Não. A venda antecipada pode ter oscilação de preço.'),
('titulos-publicos','Educa+ e RendA+','Educa+ organiza pagamentos por cinco anos; RendA+, por vinte anos, a partir de uma data.','Os dois pagam juros para sempre sem devolver capital.','Educa+ garante matrícula em qualquer faculdade.',
'O quadro de consulta mostra pagamentos por5anos no Educa+e20no RendA+. São fluxos com a mesma duração?','Não. Os períodos são diferentes; consulte o quadro para relacionar nome e fluxo.',
'Um pagamento mensal devolve parte do investimento e inclui rendimentos. Podemos chamar tudo de juro perpétuo?','Não. O fluxo inclui devolução do capital e tem duração prevista.'),
('titulos-publicos','Tesouro Reserva e condições próprias','Tesouro Reserva e Tesouro Selic não devem receber automaticamente as mesmas condições de acesso.','Produtos com nomes parecidos têm todas as regras idênticas.','Reserva é um índice da bolsa.',
'Um material informa que o Tesouro Reserva tem condições próprias e janelas de manutenção. Podemos dizer que nunca existe uma interrupção?','Não. Uma disponibilidade ampla ainda precisa respeitar as condições informadas.',
'Uma oferta cita cem por cento da Selic e acesso amplo. Essas duas informações bastam para concluir que não há condição alguma a ler?','Não. Ainda é preciso conferir regras, disponibilidade e demais condições.'),
('cdb','LCI e LCA','LCI se liga ao setor imobiliário; LCA, ao agronegócio, como títulos de instituições financeiras.','Comprar LCI é comprar diretamente uma casa.','LCA significa tornar-se dono de uma fazenda.',
'Um cartão representa LCI e outro representa propriedade de uma casa. Eles significam a mesma relação?','Não. Um título financeiro não é a propriedade direta do imóvel.',
'Um produto tem o nome de um setor econômico. Isso dispensa conhecer emissor, prazo e regra?','Não. O setor ligado ao título não substitui as condições do produto.'),
('cdb','RDC, RDB e mecanismos de proteção','RDC é depósito cooperativo; RDB é depósito bancário; cooperativas têm mecanismo próprio, o FGCoop.','RDC e RDB são a mesma sigla.','FGCoop é o nome de uma ação de banco.',
'Um cartão de cooperativa diz RDC. Outro de depósito bancário diz RDB. Podemos tratar a troca de letras como informação irrelevante?','Não. Os nomes representam produtos e contextos diferentes.',
'Um material usa FGC e FGCoop como nomes intercambiáveis. Qual revisão precisa fazer?','Distinguir os mecanismos e consultar as regras de cada um.'),
('garantias','Cobertura por produto e instituição','O canal de venda não transforma toda aplicação em produto coberto pelo FGC.','Tudo que aparece no aplicativo de banco tem FGC.','Um logotipo elimina qualquer limite de cobertura.',
'Uma ação e um CDB aparecem no mesmo aplicativo. Isso demonstra que os dois recebem a mesma garantia ordinária?','Não. A cobertura depende do produto, da instituição e das regras.',
'Dois produtos cobertos pertencem ao mesmo conglomerado. Podemos tratar cada nome como se criasse automaticamente um limite separado?','Não. A cobertura ordinária soma créditos elegíveis por instituição ou conglomerado, observadas as demais regras.'),
('bolsa','FII e Fiagro','FII se liga a ativos imobiliários; Fiagro, às cadeias do agronegócio.','FII é uma taxa de inflação.','Fiagro é uma poupança com renda fixa garantida.',
'Um fundo se liga a ativos imobiliários e outro às cadeias do agronegócio. Precisamos olhar a carteira para compreender sua proposta?','Sim. O nome ajuda a classificar, mas a carteira e as condições precisam ser conhecidas.',
'Um fundo recebeu rendimento no mês anterior. Isso prova que distribuirá sempre o mesmo valor?','Não. Uma distribuição passada não cria uma promessa de valor fixo futuro.'),
('bolsa','ETF, BDR e ativo representado','ETF busca acompanhar um índice; BDR representa ativo do exterior negociado por certificado no Brasil.','Todo ETF investe somente em uma ação.','Todo BDR é uma conta corrente.',
'Um ETF acompanha índice de renda fixa, e outro acompanha ações. A palavra ETF torna as duas carteiras iguais?','Não. É preciso saber qual índice e quais ativos estão sendo acompanhados.',
'Um certificado representa um ativo do exterior. Podemos deduzir todos os riscos apenas pela sigla BDR?','Não. As características dependem do ativo representado e das condições.'),
('acoes','Preço, distribuição e resultado','O retorno de uma participação pode envolver variação de preço e distribuições, além de custos pertinentes.','O preço de venda sozinho sempre mostra todo retorno.','Dividendo é juro fixo garantido mensalmente.',
'Um cartão foi vendido por menos que o preço de compra, mas houve distribuição. A venda sozinha informa o resultado bruto total?','Não. É necessário incluir a distribuição recebida.',
'Uma empresa distribuiu resultado uma vez. Isso permite prometer um pagamento igual todo mês?','Não. A distribuição observada não é promessa de pagamento fixo futuro.')]

def write_views(lib,path):
    student=[f'# {lib["name"]}','','Atividades autorais. As soluções comentadas estão em arquivo de mediação separado.','']
    answers=[f'# Mediação • {lib["name"]}','','Material de correção para depois da tentativa.','']
    for a in lib['activities']:
        student += [f'## {a["title"]}',''];answers += [f'## {a["title"]}','']
        for i,q in enumerate(a['questions'],1):
            student += [f'### Situação {i}',q['prompt'],'']
            if q['responseType']=='choice':student += [f'- {chr(65+j)}. {o}' for j,o in enumerate(q['options'])]+['']
            elif q['responseType']=='numeric':student += ['Resposta: __________ '+q['unit'],'']
            else:student += ['Resposta por fala, desenho, demonstração ou escrita.','']
            if q.get('reflection'):answers += ['**Apoio de mediação:** '+q['reflection'],'']
            answers += [f'**Situação {i}:** {q["correctAnswer"]}',q['explanation'],'']
            if q.get('rubric'):answers += ['**Observar:** '+' '.join(q['rubric']),'']
    (path.parent/f'{path.stem}-atividades.md').write_text('\n'.join(student),encoding='utf-8')
    (path.parent/f'{path.stem}-mediacao.md').write_text('\n'.join(answers),encoding='utf-8')

def generate():
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'));compiled=[]
    for c in courses:
        band=c['profile'];route={a['topic']:a for l in c['lessons'] for a in l['parts']}
        for tier in ['basico','intermediario','avancado']:
            path=BASE/'treinamento'/band/f'{tier}.json';lib=json.loads(path.read_text(encoding='utf-8'))
            lib['activities']=[a for a in lib['activities'] if not a.get('microtopicExtension')]
            if band!='faisca':
                for i,(topic,title,fact,bad1,bad2,case,conclusion,contrast,conclusion2) in enumerate(UNITS,1):
                    a=dict(key=lib['key']+f'-distincao-{i:02d}',title=title,concept=topic,microtopicExtension=True,macro=route[topic]['macro'],objective='Distinguir funções e condições: '+title,prerequisiteVideoPart=route[topic]['key'],supports='Quadro de consulta, leitura apoiada e respostas orais disponíveis no estudo. Nos perfis iniciais, mostrar um cartão por vez e ligar nome, função e imagem.',questions=[])
                    q=choice('Qual relação está correta?',fact,bad1,bad2,fact,'micro-'+str(i)) if tier=='basico' else choice(case if tier=='intermediario' else contrast,conclusion if tier=='intermediario' else conclusion2,bad1,bad2,fact,'micro-aplicar-'+str(i))
                    a['questions'].append(q)
                    prompt=('Mostre, com dois cartões ou exemplos, a diferença entre a afirmação correta e uma das outras opções.' if tier=='basico' else 'Explique qual dado ou função sustenta a resposta da situação anterior.' if tier=='intermediario' else 'Mude uma condição pertinente da situação e explique o que continuaria válido e o que precisaria ser analisado de novo.')
                    a['questions'].append(dict(responseType='justification',prompt=prompt,correctAnswer=fact,explanation=(case+' '+conclusion if tier!='avancado' else contrast+' '+conclusion2),family='micro-explicar-'+str(i),rubric=['Conservar a diferença de função ou condição ensinada.','Usar os dados do caso, com quadro disponível no estudo.','Aceitar demonstração ou fala sem exigir memorização de siglas.']))
                    for j,q in enumerate(a['questions'],1):
                        q.update(key=a['key']+f'-q{j}',reservedForAssessment=False,source='Autoria Sistema Zero; distinção explicada na parte de vídeo indicada; não é questão oficial.')
                        for k in ['prompt','correctAnswer','explanation']:q[k]=clean(q[k])
                        if q['responseType']=='choice':
                            q['options']=[clean(o) for o in q['options']];random.Random(q['key']).shuffle(q['options'])
                            q['feedbackByChoice']={o:('Isso. ' if o==q['correctAnswer'] else 'Reveja esta relação. ')+q['explanation'] for o in q['options']}
                        q['promptAudioText']=q['prompt']
                    lib['activities'].append(a)
            path.write_text(json.dumps(lib,ensure_ascii=False,indent=2),encoding='utf-8');write_views(lib,path);compiled.append(lib)
    (BASE/'treinamento/catalogo.json').write_text(json.dumps(compiled,ensure_ascii=False,indent=2),encoding='utf-8')
    counts={b:{t:sum(len(a['questions']) for l in compiled if l['ageBand']==b and l['difficultyWithinBand']==t for a in l['activities']) for t in ['basico','intermediario','avancado']} for b in [c['profile'] for c in courses]}
    total=sum(sum(v.values()) for v in counts.values())
    (BASE/'treinamento/contagens.json').write_text(json.dumps(dict(questions=total,libraries=len(compiled),counts=counts),ensure_ascii=False,indent=2),encoding='utf-8');print(total,'passos em21bibliotecas, incluindo distinções de produtos.')

if __name__=='__main__':generate()
