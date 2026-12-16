"""Desafios novos no motor nativo de peças; não modifica o motor nem o acervo antigo."""
from pathlib import Path
from copy import deepcopy
import json, random
from gerar_conteudo import ROOT,BASE,COMMON,BANDS,DIFF,LABEL,NS,dump,entry,folder,chunks
from bancos import N,J

COLORS=['#0b6b74','#1b5cf3','#a34a00','#7036a7','#0b7a3e','#a3271f']

def partition(w,h,d,count,seed):
    rng=random.Random(seed);target=[(x,y,z) for z in range(d) for y in range(h) for x in range(w)]
    seeds=rng.sample(target,count);parts=[{c} for c in seeds];free=set(target)-set(seeds)
    while free:
        options=[]
        for i,p in enumerate(parts):
            frontier={n for x,y,z in p for n in [(x+1,y,z),(x-1,y,z),(x,y+1,z),(x,y-1,z),(x,y,z+1),(x,y,z-1)] if n in free}
            if frontier:options.append((i,sorted(frontier)))
        i,frontier=rng.choice(options);c=rng.choice(frontier);parts[i].add(c);free.remove(c)
    pieces=[];ref={};initial={}
    for i,part in enumerate(parts):
        ox=min(c[0] for c in part);oy=min(c[1] for c in part);oz=min(c[2] for c in part);key='p'+str(i+1)
        pieces.append(dict(id=key,nome='Peça '+str(i+1),cor=COLORS[i%len(COLORS)],celulas=[[x-ox,y-oy,z-oz] for x,y,z in sorted(part)]))
        ref[key]=dict(x=ox,y=oy,z=oz,o=0);initial[key]=dict(x=i*(w+2),y=-h-3,z=0,o=0)
    return dict(pecas=pieces,alvo=[list(t) for t in target],ref=ref,initial=initial)

def generate():
    index=[]
    for bi,band in enumerate(BANDS):
        for lv in range(3):
            ageindex=min(bi,5)
            if band=='realizador':ageindex=3+lv//2
            w=2 if ageindex<2 else 3;h=2 if ageindex<4 else 3
            depth=1 if ageindex==0 else 2 if ageindex<5 else 3
            count=min(2+lv+ageindex//2,7)
            if band=='faisca':depth=1;w=2+lv//2;count=2+lv//2
            pack=partition(w,h,depth,count,701+bi*30+lv)
            key='mo.'+band+'.oficina-pecas.'+DIFF[lv]
            sizes=[len(piece['celulas']) for piece in pack['pecas']]
            prompt=('As peças têm '+', '.join(map(str,sizes))+' quadradinhos. Quantos há ao todo?') if band=='faisca' else ('Antes de montar, as peças têm, respectivamente, '+', '.join(map(str,sizes))+' unidades. Quantas unidades há ao todo? Conte todas as camadas.')
            q=N('cubos' if depth>1 else 'area',prompt,w*h*depth,f'Some as células de cada peça. O alvo completo tem {w}×{h}×{depth}={w*h*depth} unidades.')
            a=entry(q,band,lv,key);c=a['content'];c['title']='Oficina de peças · '+LABEL[lv];c['description']='Prever, construir uma montagem própria, conferir em vistas diferentes e transferir para um caso novo.'
            c['startingInstructions']='Primeiro faça uma previsão. Depois monte as peças dentro do alvo, sem sobreposição nem espaços vazios. Você pode usar botões, teclado ou arrasto. Nos sólidos, compare as vistas de cima, frente e lado. Toda montagem geometricamente correta é aceita.'
            c['homeGuidance']=['Leia e ajude a operar sem escolher o encaixe.','Pergunte o que a tentativa mostrou e deixe a pessoa decidir a próxima mudança.']
            c['professionalGuidance']=['Observar a previsão antes da montagem.','A conferência de volume pelo motor não prova aprendizagem de medida. A pergunta e a explicação precisam mobilizar a relação.','Aceitar métodos e montagens alternativas corretas.']
            c['learning']['sourceKind']='pieces';c['learning']['skillKeys']=['composicao-de-figuras','espaco' if depth>1 else 'medidas']
            variant=c['variants'][0];variant['estimatedMinutes']=15+lv*5;steps=variant['steps'];steps[0]['title']='Antes de montar: sua previsão'
            challenge=dict(id='mo-'+band+'-'+str(lv),nome=f'Montagem {w}×{h}×{depth}',conhecidoComo='Oficina de peças do Sistema Zero',faixa=['a','a','b','b','c','d','d'][bi],objetivo='Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',tipo='malha-espaco' if depth>1 else 'malha-plano',pecas=pack['pecas'],alvo=pack['alvo'])
            interaction=dict(version=1,kind='pieces',prompt=challenge['objetivo'],hints=['Procure os cantos e as bordas do alvo.','Compare a peça escolhida em outra orientação.','Nos sólidos, confira também uma vista diferente antes de concluir.'],config=dict(challenge=challenge,initialArrangement=dict(tipo='malha',poses=pack['initial'])),solution=dict(engineVersion='pieces-v1',explanation='A referência é uma solução possível. Qualquer montagem que preencha o alvo, com todas as peças dentro e sem sobreposição, é geometricamente válida.',referenceArrangement=dict(tipo='malha',poses=pack['ref'])))
            mount=deepcopy(steps[0]);mount.update(key='montar',title='Construa e confira');mount['workspace']['interaction']=interaction;mount['criterionKeys']=['montagem'];mount['learning']['problemFamilyKey']='mo:pecas:'+band+':'+DIFF[lv];mount['learning']['sourceItemId']=key+':montar';steps.append(mount)
            if depth>1:
                transfer=J('cubos','Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.','Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',['Constrói ou descreve dois exemplos válidos.','Confere a mesma projeção frontal.','Aponta uma informação que distingue os exemplos.'])
            else:
                transfer=J('area','Duas montagens com a mesma quantidade de quadradinhos precisam ter o mesmo contorno? Mostre dois exemplos.','Não. Seis quadradinhos em fila formam perímetro 14; um retângulo 2×3 tem perímetro 10. Para os menores, comparar as bordas por apontamento ou peças é suficiente.',['Mantém a quantidade de quadrados.','Mostra contornos diferentes.','Confere sem confundir superfície e borda.'])
            from gerar_conteudo import interaction as makeinteraction
            trans=deepcopy(steps[0]);trans.update(key='novo-caso',title='Use a ideia em outro caso');trans['workspace']['interaction']=makeinteraction(transfer);trans['criterionKeys']=['transferir'];trans['learning']['sourceItemId']=key+':transferir';steps.append(trans)
            c['criteria']+= [dict(key=k,statement=s,verification='interactive_check',scope='creator_action',requiresAuthorialChange=False,ruleRef='interactive-response-v1') for k,s in [('montagem','Preencher o alvo com todas as peças e sem sobreposição.'),('transferir','Aplicar a relação em um caso diferente e justificar por fala, desenho ou escrita.')]]
            c['objectives'][0]['criterionKeys']=['resposta','montagem','transferir']
            dump(folder(band)/'experiencias/nativas'/('oficina-'+DIFF[lv]+'.json'),dict(schemaVersion=1,kind='activity',**a))
            # A mesma identidade entra na biblioteca correspondente; o arquivo avulso é uma alternativa.
            keylib='matematica-'+band+'-'+['basico','intermediario','avancado'][lv]
            # A oficina antiga continua avulsa. A composição da Faísca v2 vem do catálogo de jogos.
            if keylib not in ('matematica-faisca-basico', 'matematica-faisca-intermediario', 'matematica-faisca-avancado'):
                out=folder(band)/'bibliotecas/importacao';files=sorted(out.glob(keylib+'-*.json'));last=files[-1];data=json.loads(last.read_text(encoding='utf-8'))
                found=any(any(e['sourceNamespace']==NS and e['key']==key for e in json.loads(f.read_text(encoding='utf-8'))['activities']) for f in files)
                if not found:
                    if len(data['activities'])<35:data['activities'].append(a);dump(last,data)
                    else:
                        data['activities']=[a];dump(out/(keylib+'-'+f'{len(files)+1:02d}'+'.json'),data)
                comp=json.loads((folder(band)/'bibliotecas/composicao.json').read_text(encoding='utf-8'))
                if not any(x['namespace']==NS and x['key']==key for x in comp[lv]['atividades']):comp[lv]['atividades'].append(dict(namespace=NS,key=key))
                comp[lv]['experienciasNovas']=1;dump(folder(band)/'bibliotecas/composicao.json',comp)
            index.append(dict(id=key,faixa=band,dificuldade=DIFF[lv],motor='pieces-v1',dimensoes=[w,h,depth],pecas=count,atividade=str((folder(band)/'experiencias/nativas'/('oficina-'+DIFF[lv]+'.json')).relative_to(ROOT)).replace('\\','/'),geometria=challenge,referencia=pack['ref'],transferencia=transfer,implementacao='manifesto nativo; rascunho local, não publicado'))
    dump(COMMON/'experiencias-nativas.json',index)
    print('Experiências nativas novas:',len(index))

if __name__=='__main__':generate()
