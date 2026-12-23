"""Retifica prosa, elimina repetição dentro do par e alinha o treino ao ensino por faixa."""
import json
from projeto import TARGETS
from texto import clean
from falas_explorador import SCRIPTS

def reflection(first,previous,band,tier):
    prompt=('Na situação anterior, mostre o que ajudou você a escolher. Você pode falar e usar os cartões.' if band=='explorador' else 'Use os dados da situação anterior para explicar a resposta. Mostre uma condição que merece atenção.' if band=='construtor' else 'Justifique a resposta anterior com os dados, a regra e uma condição relevante.')
    if tier=='avancado':prompt+=' Mude uma condição e explique o que precisaria ser conferido de novo.'
    return dict(key=previous['key'],responseType='justification',prompt=prompt,correctAnswer=str(first['correctAnswer'])+' '+first['explanation'],explanation=first['explanation'],family='explicar-aplicacao-'+first.get('family','caso'),rubric=['Relacionar a decisão aos dados apresentados.','Explicar a regra ou função que sustenta a escolha.','Aceitar fala ou demonstração com apoio para registrar.'],source=previous['source'],reservedForAssessment=False,promptAudioText=prompt,zappyVoiceKeys={})

def choice_case(previous,prompt,options,answer,explanation,family):
    return dict(key=previous['key'],responseType='choice',prompt=prompt,options=options,correctAnswer=answer,explanation=explanation,family=family,source=previous['source'],reservedForAssessment=False,promptAudioText=prompt,zappyVoiceKeys={},feedbackByChoice={o:('Isso. ' if o==answer else 'Compare os movimentos. ')+explanation for o in options})

def early_interest(activity,tier):
    topic=activity['concept'];first,second=activity['questions'][:2]
    if topic=='juros-simples':
        values='10→11→12' if tier=='intermediario' else '3→5→7';amount=1 if tier=='intermediario' else 2
        answer=f'Entraram {amount} '+('ficha' if amount==1 else 'fichas')+' em cada rodada.'
        prompt=f'No combinado de brincadeira, a regra acrescenta sempre {amount} '+('ficha' if amount==1 else 'fichas')+f' por rodada, sem novos depósitos. A tabela mostra {values}. O que ficou igual?'
        first=choice_case(first,prompt,[answer,'O total de fichas ficou parado.','O segundo acréscimo dobrou em relação ao primeiro.'],answer,'Compare os dois movimentos: a quantidade acrescentada se repete; o total aumenta.','juros-simples-inicial')
    elif tier=='intermediario':
        prompt='Em A entram sempre 2 fichas por rodada: 2→4→6. Em B o grupo dobra: 2→4→8. O que explica a diferença na segunda mudança?'
        answer='A acrescenta 2; em B o acréscimo passa de 2 para 4.'
        first=choice_case(first,prompt,[answer,'Os dois acrescentam sempre 2.','A diferença prova um depósito extra que não foi informado.'],answer,'A regra de A mantém o acréscimo. B usa o grupo novo: depois de 4, acrescenta outras 4 para dobrar.','juros-compostos-inicial')
    else:
        prompt='O grupo segue a regra de dobrar: 3→6→12, sem novos depósitos. Uma pessoa diz que entrou a mesma quantidade nas duas mudanças. Como conferir?'
        answer='Entraram 3 na primeira e 6 na segunda; o acréscimo mudou.'
        first=choice_case(first,prompt,[answer,'O total mudou, mas entraram sempre 3.','A mudança só pode ser explicada por alguém colocar fichas de fora.'],answer,'A regra usa o novo grupo: dobrar 6 acrescenta 6. Não foi informado aporte de fora.','juros-compostos-inicial')
    second=reflection(first,second,'explorador',tier)
    if tier=='avancado':
        if topic=='juros-simples':
            second.update(prompt='Agora comece com 4 fichas e acrescente sempre 3 por rodada. Mostre duas rodadas e conte o que permaneceu igual.',correctAnswer='4→7→10. Entram 3 em cada rodada; o total cresce, mas o acréscimo permanece igual.',explanation='A regra fixa o tamanho do acréscimo; comparar os dois movimentos permite conferir.',family='transferencia-simples-inicial')
        else:
            second.update(prompt='Em outro modelo, comece com 1 ficha e dobre o grupo a cada rodada. Mostre duas rodadas. Compare com colocar apenas 1 ficha em cada rodada.',correctAnswer='Dobrando: 1→2→4. Colocando 1 por rodada: 1→2→3. O segundo movimento é diferente.',explanation='Dobrar o grupo de 2 acrescenta outras 2. Acrescentar sempre 1 mantém o tamanho do acréscimo.',family='transferencia-compostos-inicial')
        second['promptAudioText']=second['prompt']
    activity['questions'][:2]=[first,second]

def revise(value,key=''):
    if isinstance(value,dict):return {k:revise(v,k) for k,v in value.items()}
    if isinstance(value,list):return [revise(v,key) for v in value]
    if isinstance(value,str) and key not in ['key','prerequisiteVideoPart','source','family']:
        value=clean(value)
        if value.startswith('Qual afirmação explica corretamente esta ideia: '):
            subject=value.removeprefix('Qual afirmação explica corretamente esta ideia: ').rstrip('?')
            value='Pense nesta pergunta: '+subject+'? Escolha a explicação.'
        if value=='Agora a personagem só precisa depois de todas essas rodadas. Ainda é possível escolher apenas pelo prazo?':
            value='A caixa A abre hoje; B abre após 3 rodadas. A personagem precisa após 4 rodadas. Saber apenas esses prazos basta para decidir?'
        if value=='A personagem quer guardar 2 fichas. Qual imagem deve escolher?':
            value='A personagem quer guardar 2 fichas para usar depois. Qual escolha faz isso?'
        return value
    return value

if __name__=='__main__':
    course_path=TARGETS['explorador']/'roteiros/curso.json';course=json.loads(course_path.read_text(encoding='utf-8'))
    for lesson in course['lessons']:
        for part in lesson['parts']:
            if part['topic'] in SCRIPTS:
                part['script']=SCRIPTS[part['topic']]
                if part.get('optionalActivity'):
                    part['optionalActivity'].update(instructions='Use duas faixas com peças: A, 2→4→6, acrescentando sempre duas; B, 2→4→8, dobrando o grupo. Mostre um movimento por vez e compare o que entrou.',feedback='No primeiro movimento entram duas nos dois caminhos. No segundo, A recebe duas e B recebe quatro, pois a regra usa o novo grupo.',format='peças contáveis em duas faixas; um movimento por vez')
    course_path.write_text(json.dumps(course,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    count=0;duplicates=0
    for folder in TARGETS.values():
        for path in (folder.parent/'bibliotecas/educacao-financeira').glob('*.json'):
            if path.stem not in ['basico','intermediario','avancado']:continue
            data=json.loads(path.read_text(encoding='utf-8'));updated=revise(data)
            for activity in updated['activities']:
                first,second=activity['questions'][:2]
                repeated=first['prompt']==second['prompt']
                if repeated:duplicates+=1
                if repeated or second.get('family','').startswith('explicar-aplicacao-'):
                    activity['questions'][1]=reflection(first,second,updated['ageBand'],path.stem)
                if updated['ageBand']=='explorador' and path.stem!='basico' and activity['concept'] in ['juros-simples','juros-compostos']:
                    early_interest(activity,path.stem)
            if updated!=data:
                path.write_text(json.dumps(updated,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');count+=1
    print('Bancos retificados:',count,'; repetições dentro do par substituídas:',duplicates)
