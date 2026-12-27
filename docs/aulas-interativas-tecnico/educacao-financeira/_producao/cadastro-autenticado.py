"""Retoma o cadastro pelos BFFs oficiais na sessão real aberta pela equipe; somente staging."""
import json,sys,uuid,os,base64,time
from pathlib import Path
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright
from contagem_publicacao import conferir_ativas, conferir_contagem

ROOT=Path(__file__).resolve().parents[4]
CACHE=ROOT/'.cache/olitef'
BASE='https://admin-staging-f8fe.up.railway.app'
def read(path):return json.loads(path.read_text(encoding='utf-8'))
def save(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def uid():return str(uuid.uuid4())

def run(context,action):
    request=context.request
    def call(path,method='GET',body=None):
        assert path.startswith('/api/')
        for attempt in range(6):
            response=request.fetch(BASE+path,method=method,data=body,timeout=90000)
            if response.status!=429:break
            time.sleep(min(60,max(5,int(response.headers.get('retry-after','30')))))
        value=response.json()
        if not response.ok:raise RuntimeError(method+' '+path+' '+str(response.status)+': '+str(value.get('error',{}))[:500])
        return value
    expected=read(CACHE/'operador.json')['actor']
    token=next(c['value'] for c in context.cookies(BASE) if c['name']=='__Host-sz_admin_access')
    segment=token.split('.')[1]
    claims=json.loads(base64.urlsafe_b64decode(segment+'='*(-len(segment)%4)))
    # Esta comparação limita a identidade da sessão. Cada BFF verifica assinatura e autoridade.
    assert claims['sub']==expected['id'] and claims['role'] in ['admin','superadmin'],'Sessão diferente do operador real verificado'
    catalog=read(ROOT/'docs/aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json')
    if action in ['libraries','refresh-libraries']:
        selected=set((CACHE/'changed-manifests.txt').read_text(encoding='utf-8-sig').splitlines()) if action=='refresh-libraries' else None
        if selected is not None:assert selected and selected<={f for l in catalog['libraries'] for f in l['files']}
        for library in catalog['libraries']:
            for file in library['files']:
                receipt=CACHE/'imports'/(Path(file).name+'.json')
                if selected is None and receipt.exists():continue
                if selected is not None and file not in selected:continue
                manifest=read(ROOT/file)
                preview=call('/api/activity-library/manifests/preview','POST',dict(manifest=manifest,targetLibraryId=None))
                assert preview['library']['status']!='conflict' and all(i['status']!='conflict' for i in preview['items']),'Conflito exige exame editorial'
                result=call('/api/activity-library/manifests/apply','POST',dict(manifest=manifest,targetLibraryId=None,operationId=uid(),expectedFingerprint=preview['fingerprint'],resolutions=[]))
                save(receipt,dict(file=file,fingerprint=preview['fingerprint'],**result))
                print('Lote cadastrado na sessão: '+Path(file).name,flush=True)
    elif action in ['previews','refresh-previews']:
        items=[item for p in sorted((CACHE/'imports').glob('*.json')) for item in read(p)['items']]
        changed={i['draftId'] for i in items if i['status']=='updated'} if action=='refresh-previews' else set()
        page=context.new_page();page.goto(BASE+'/admin/hoje')
        for start in range(0,len(items),30):
            receipt=CACHE/'previews'/(str(start)+'.json')
            old=read(receipt) if receipt.exists() else []
            candidates=[i for i in items[start:start+30] if not old or i['draftId'] in changed]
            if not candidates:continue
            results=page.evaluate('''async items => {
                const call=async(path,body)=>{
                    for(let attempt=0;attempt<6;attempt++){
                        const r=await fetch('/api/activity-library'+path,{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
                        const value=await r.json();
                        if(r.status===429){await new Promise(resolve=>setTimeout(resolve,Math.min(60,Math.max(5,Number(r.headers.get('retry-after'))||30))*1000));continue;}
                        if(!r.ok)throw Error(path+' '+r.status+' '+JSON.stringify(value.error));return value;
                    }
                    throw Error('Limite de requisições persistente: '+path);
                };
                const results=[];
                for(let i=0;i<items.length;i+=5)results.push(...await Promise.all(items.slice(i,i+5).map(async item=>{
                    const draft=await call('/drafts/'+item.draftId);
                    const preview=await call('/drafts/'+draft.id+'/previews',{requestId:crypto.randomUUID(),draftId:draft.id,expectedVersion:draft.version});
                    return {key:item.key,draftId:draft.id,version:draft.version,preview};
                })));
                return results;
            }''',candidates)
            merged={r['draftId']:r for r in old+results}
            results=[merged[i['draftId']] for i in items[start:start+30]]
            save(receipt,results)
            print('Prévias reais: '+str(min(start+30,len(items)))+'/'+str(len(items)),flush=True)
        page.close()
    elif action=='tracks':
        courses={c['slug']:read(CACHE/'courses'/(c['slug']+'.json'))[0]['id'] for c in catalog['courses']}
        libraries={l['slug']:read(CACHE/'imports'/(Path(l['files'][0]).name+'.json'))['libraryId'] for l in catalog['libraries']}
        matrix=call('/api/members/faixas/trilhas')
        for t in catalog['tracks']:
            receipt=CACHE/'tracks'/(t['key']+'.json')
            if receipt.exists():continue
            track=dict(name=t['title'],objective='Aprender os fundamentos em vídeo, praticar com dificuldade progressiva e revisar as decisões.',audience=t['audience'],ageBand=t['ageBand'],areaSlug='educacao-financeira' if t['ageBand'] else None,goals=['Compreender antes de responder.','Relacionar dados, regras e decisões.','Rever os pontos que ainda precisam de apoio.'],items=[dict(kind=x['kind'],id=(courses if x['kind']=='course' else libraries)[x['slug']],challenge=False) for x in t['items']])
            existing=next((x for x in matrix['tracks'] if x['audience']==track['audience'] and x['ageBand']==track['ageBand'] and (x['areaSlug']==track['areaSlug'] if track['ageBand'] else x['name']==track['name'])),None)
            if existing:
                result=call('/api/members/faixas/trilhas/'+existing['id'])
                assert result['status']=='draft' and [dict(kind=i['kind'],id=i['id'],challenge=i['challenge']) for i in result['items']]==track['items'],'Trilha existente divergente'
            else:result=call('/api/members/faixas/trilhas','POST',track)
            save(receipt,[result]);print('Trilha cadastrada: '+t['key'],flush=True)
    elif action=='materials':
        for c in catalog['courses']:
            if c['slug']=='educacao-financeira-faisca':continue
            media=read(CACHE/'media'/(c['slug']+'.json'))
            course_id=read(CACHE/'courses'/(c['slug']+'.json'))[0]['id']
            course=call('/api/members/courses/'+course_id)
            assert course['slug']==c['slug'] and course['status']=='draft'
            call('/api/members/courses/'+course_id,'PATCH',{k:course[k] for k in ['slug','title','subtitle','description','audience','learner','version']}|dict(status='draft',coverImageUrl=media['cover']['url']))
            lesson=next(l for m in course['modules'] for l in m['lessons'] if l['slug']==c['slug']+'-aula-1')
            path='/api/members/lessons/'+lesson['id']+'/draft'
            draft=call(path);doc=draft['document']
            material=next(b for b in doc['blocks'] if b['content']['kind']=='materials' and b['content']['title']=='Apostila do curso')
            attachment_id=next((a['id'] for a in doc['attachments'] if a['label']=='Apostila ilustrada do curso'),uid())
            attachment=dict(id=attachment_id,label='Apostila ilustrada do curso',url=media['book']['url'],fileType='application/pdf',sizeBytes=media['book']['bytes'],zappyStudentNotebook=True)
            call(path,'PATCH',dict(expectedRevision=draft['revision'],operationId=uid(),change=dict(type='attachments',attachments=[a for a in doc['attachments'] if a['id']!=attachment_id]+[attachment])))
            draft=call(path)
            call(path,'PATCH',dict(expectedRevision=draft['revision'],operationId=uid(),change=dict(type='block',block=dict(id=material['id'],content=material['content']|dict(items=[dict(id='apostila-ilustrada',kind='file',attachmentId=attachment_id,label='Consultar a apostila ilustrada')])))))
            save(CACHE/'materials'/(c['slug']+'.json'),dict(courseId=course_id,lessonId=lesson['id'],attachmentId=attachment_id,bookSha256=media['book']['sha256'],coverSha256=media['cover']['sha256']))
            print('Material conferido na sessão: '+c['profile'],flush=True)
    elif action=='catalogue-audit':
        libraries=[];tracks=[]
        for l in catalog['libraries']:
            receipt=read(CACHE/'imports'/(Path(l['files'][0]).name+'.json'))
            identity=receipt['libraryId']
            current=call('/api/activity-library/libraries/'+identity)
            conferir_contagem(l,current)
            if current['state']=='published' and l['slug'] in ('educacao-financeira-realizador-avancado','educacao-financeira-realizador-intermediario','educacao-financeira-realizador-basico','educacao-financeira-visionario-avancado','educacao-financeira-visionario-intermediario','educacao-financeira-visionario-basico','educacao-financeira-arquiteto-avancado','educacao-financeira-arquiteto-intermediario','educacao-financeira-arquiteto-basico','educacao-financeira-inventor-avancado','educacao-financeira-inventor-intermediario','educacao-financeira-inventor-basico','educacao-financeira-construtor-basico','educacao-financeira-construtor-intermediario','educacao-financeira-construtor-avancado','educacao-financeira-explorador-basico','educacao-financeira-explorador-intermediario','educacao-financeira-explorador-avancado','educacao-financeira-faisca-basico','educacao-financeira-faisca-intermediario','educacao-financeira-faisca-avancado'):
                conferir_ativas(call,current,receipt,read(ROOT/l['files'][0]))
            libraries.append({k:current[k] for k in ['id','slug','title','state','activityCount','publishedActivityCount','version']})
        for path in sorted((CACHE/'tracks').glob('*.json')):
            expected=read(path)[0];current=call('/api/members/faixas/trilhas/'+expected['id'])
            assert current['status'] in ['draft','published'] and [(i['kind'],i['id']) for i in current['items']]==[(i['kind'],i['id']) for i in expected['items']]
            tracks.append(dict(id=current['id'],name=current['name'],status=current['status'],items=len(current['items']),version=current['version']))
        save(CACHE/'catalogue-audit.json',dict(checkedAt=datetime.now(timezone.utc).isoformat(),libraries=libraries,tracks=tracks))
        print(f"Leitura real: {len(libraries)} bibliotecas ({sum(l['state']=='published' for l in libraries)} publicadas), {sum(l['publishedActivityCount'] for l in libraries)} atividades publicadas e {sum(t['status']=='published' for t in tracks)}/{len(tracks)} trilhas publicadas.",flush=True)
    elif action=='audit':
        courses=[]
        for c in catalog['courses']:
            course=call('/api/members/courses/'+read(CACHE/'courses'/(c['slug']+'.json'))[0]['id'])
            lessons=[]
            for lesson in [l for m in course['modules'] for l in m['lessons']]:
                draft=call('/api/members/lessons/'+lesson['id']+'/draft');doc=draft['document']
                lessons.append(dict(id=lesson['id'],slug=lesson['slug'],published=lesson['isPublished'],revision=draft['revision'],sections=len(doc['sections']),plannedVideos=len(doc['plannedVideos']),readyVideos=sum(bool(v.get('videoId')) for v in doc['plannedVideos']),blockKinds=[b['content']['kind'] for b in doc['blocks']],attachments=[dict(id=a['id'],fileType=a['fileType'],sizeBytes=a['sizeBytes'],private=a['url'].startswith('r2priv:'),zappyStudentNotebook=a['zappyStudentNotebook']) for a in doc['attachments']]))
            courses.append(dict(id=course['id'],title=course['title'],slug=course['slug'],status=course['status'],audience=course['audience'],learner=course['learner'],cover=bool(course['coverImageUrl']),lessons=lessons))
        save(CACHE/'audit.json',dict(checkedAt=datetime.now(timezone.utc).isoformat(),serviceSha=None,transport='BFF autenticado pela sessão real da equipe',courses=courses))
        print('Auditoria por BFF: nove cursos.',flush=True)
    else:raise ValueError('Use libraries, previews, refresh-libraries, refresh-previews, tracks, materials, audit ou catalogue-audit')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.connect_over_cdp(os.environ.get('SZ_ADMIN_CDP','http://localhost:9229'))
        run(browser.contexts[0],sys.argv[1])
