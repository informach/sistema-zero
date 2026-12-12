"""Tarefas de organizar e contar são ações no computador, usando o motor nativo de peças."""
from copy import deepcopy
from ilustracoes import question_figure

def adaptar(a,q):
    if q['band']!='faisca' or q['kind']!='numeric':return
    iscount=q['topic']=='f-contar'
    isadd=q['topic']=='f-operar' and q['difficulty']=='basic'
    if not (iscount or isadd):return
    c=a['content'];variant=c['variants'][0];original=deepcopy(variant['steps'][0]);n=int(q['value'])
    from gerar_conteudo import interaction as make_interaction
    original['workspace']['interaction']=make_interaction(q)
    c['criteria']=[criterion for criterion in c['criteria'] if criterion['key']!='contagem']
    scatter=iscount and q['difficulty']=='intermediate'
    target=([[0,0,0],[3,1,0],[1,3,0],[4,3,0],[2,0,0],[0,2,0]][:n] if scatter else [[i,0,0] for i in range(n)])
    initial={};reference={};pieces=[]
    initial_count=n-2 if isadd else 0
    spots=[[0,3,0],[3,4,0],[5,2,0],[1,5,0],[4,5,0],[6,4,0],[2,3,0],[6,6,0]]
    for i in range(n):
        key='p'+str(i+1);x,y,z=target[i];reference[key]=dict(x=x,y=y,z=z,o=0)
        xx,yy,zz=([i,-3,0] if scatter else [i,0,0] if i<initial_count else spots[i])
        initial[key]=dict(x=xx,y=yy,z=zz,o=0)
        pieces.append(dict(id=key,nome='Peça '+str(i+1),cor='#a34a00' if isadd and i>=initial_count else '#0b6b74',celulas=[[0,0,0]]))
    prompt=('Espalhe as peças pelos lugares marcados. Depois confira a quantidade.' if scatter else 'Junte as peças que chegaram. Coloque todas em uma fila.' if isadd else 'Coloque todas as peças em uma única fila. Cada espaço recebe uma peça.')
    hints=['Escolha uma peça. Leve para um espaço marcado.','Confira se ficou um espaço vazio ou uma peça sobre outra.']
    challenge=dict(id=q['id'].replace('.','-'),nome='Peças para organizar e contar',conhecidoComo='Oficina de contagem do Sistema Zero',faixa='a',objetivo=prompt,tipo='malha-plano',pecas=pieces,alvo=target)
    interaction=dict(version=1,kind='pieces',prompt=prompt,hints=hints,config=dict(challenge=challenge,initialArrangement=dict(tipo='malha',poses=initial)),solution=dict(engineVersion='pieces-v1',explanation='As peças ocupam os lugares sem buracos nem sobreposição. Uma fila fica toda alinhada.' if not scatter else 'As peças mudaram de lugar. Nenhuma foi colocada nem retirada.',referenceArrangement=dict(tipo='malha',poses=reference)))
    first=deepcopy(original);first['title']='Organize as peças';first['workspace']['interaction']=interaction
    second=deepcopy(original);second['key']='contar-depois';second['title']='Conte depois de organizar';second['criterionKeys']=['contagem']
    second['learning']['sourceItemId']=q['id']+':contar'
    second['workspace']['interaction']['prompt']='Quantas peças há agora? Conte uma vez cada peça.'
    second['workspace']['interaction']['figure']=question_figure(q,solution=True)
    variant['steps']=[first,second]
    c['criteria'][0]['statement']='Organizar todas as peças nos lugares, sem sobreposição; na fila, manter um único alinhamento.'
    c['criteria'].append(dict(key='contagem',statement='Relacionar a contagem à quantidade de peças depois da organização.',verification='interactive_check',scope='creator_action',requiresAuthorialChange=False,ruleRef='interactive-response-v1'))
    c['objectives'][0]['criterionKeys']=['resposta','contagem']
    c['learning']['sourceKind']='pieces'
    c['professionalGuidance'].append('Observar a organização e a contagem como evidências distintas. A disposição das peças deve representar exatamente a relação que a atividade ensina.')
