"""Publica somente a lista permitida de recibos, sem operador, credenciais ou conteúdo privado."""
import json,hashlib
from pathlib import Path
from projeto import REPO,COMMON

def read(path):return json.loads(path.read_text(encoding='utf-8'))

def generate():
    cache=REPO/'.cache/olitef';audit=read(cache/'audit.json');catalog=read(COMMON/'_producao/catalogo-nativo.json')
    courses=[]
    for course in audit['courses']:
        source=next(c for c in catalog['courses'] if c['slug']==course['slug'])
        lessons=course['lessons']
        material=read(cache/'materials'/(course['slug']+'.json'))
        expected_sha=hashlib.sha256((REPO/source['folder']).parent.joinpath('apostila.pdf').read_bytes()).hexdigest()
        assert material['bookSha256']==expected_sha,'Apostila remota de outra versão'
        assert course['status']=='draft' and all(not l['published'] for l in lessons)
        assert all('rich_text' not in l['blockKinds'] for l in lessons)
        courses.append(dict(profile=source['profile'],id=course['id'],title=source['title'],status=course['status'],url='https://admin-staging-f8fe.up.railway.app/admin/membros/cursos/'+course['id'],lessons=len(lessons),plannedVideos=sum(l['plannedVideos'] for l in lessons),readyVideos=sum(l['readyVideos'] for l in lessons),hasCover=course['cover'],privateBooks=sum(a['private'] and a['fileType']=='application/pdf' for l in lessons for a in l['attachments'])))
        courses[-1]['privateBookSha256']=expected_sha
    imports=[read(p) for p in sorted((cache/'imports').glob('*.json'))]
    libraries=[]
    for source in catalog['libraries']:
        batches=[r for r in imports if r['file'] in source['files']]
        if not batches:continue
        identities={r['libraryId'] for r in batches};assert len(identities)==1
        libraries.append(dict(profile=source['profile'],tier=source['tier'],slug=source['slug'],id=next(iter(identities)),importedBatches=len(batches),expectedBatches=len(source['files']),activities=sum(len(r['items']) for r in batches),state='drafts-await-editorial-review'))
        libraries[-1]['testUrl']='https://admin-staging-f8fe.up.railway.app/admin/bibliotecas/biblioteca/'+libraries[-1]['id']+'/testar'
    previews=[row for p in (cache/'previews').glob('*.json') for row in read(p)]
    tracks=[row for p in (cache/'tracks').glob('*.json') for row in read(p)]
    browser=read(cache/'browser-review.json') if (cache/'browser-review.json').is_file() else None
    if browser:
        browser['passed']=len(browser['coursePages'])==9 and all(not c['pageErrors'] and not c['mobileHorizontalOverflow'] for c in browser['coursePages'])
        for filename,key in [('browser-materials.json','lessonPreviews'),('browser-libraries-tracks.json','librariesAndTracks'),('browser-activities.json','activities'),('browser-labs.json','labs'),('browser-draft-mobile.json','draftEditorsMobile')]:
            if (cache/filename).is_file():browser[key]=read(cache/filename)
    result=dict(environment='staging',checkedAt=audit['checkedAt'],membersServiceSha=audit['serviceSha'],courses=courses,libraries=libraries,tracks=[dict(id=t['id'],title=t['name'],audience=t['audience'],ageBand=t['ageBand'],status=t['status'],items=len(t['items'])) for t in tracks],previews=dict(total=len(previews),schemaReady=sum(bool(p['preview']['ready']) for p in previews),issues=[dict(key=p['key'],issues=p['preview']['issues']) for p in previews if not p['preview']['ready']]),authenticatedBrowserTest=browser,production=dict(presenterUndecided=True,recordedVideos=0,editorialReviewByDifferentPersonRequired=True,adultLibraryExecutionSupported=False))
    if (cache/'catalogue-audit.json').is_file():result['catalogueReadback']=read(cache/'catalogue-audit.json')
    if (cache/'downloads-html-review.json').is_file():result['downloadsHtmlTest']=read(cache/'downloads-html-review.json')
    if (cache/'zappy-voice-test.json').is_file():result['zappyVoiceTest']=read(cache/'zappy-voice-test.json')
    target=COMMON/'revisao/RECIBO-STAGING.json';target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    service='Serviço members: `'+audit['serviceSha']+'`.' if audit['serviceSha'] else 'A leitura usa o BFF autenticado; ele não expõe o SHA do serviço members.'
    lines=['# Recibo de staging','','Leitura real das APIs em '+audit['checkedAt']+'. '+service+' Este recibo registra o estado observado; não representa aprovação editorial ou vídeos gravados.','','| Perfil | Curso no Admin | Aulas | Partes de vídeo planejadas | Apostila privada |','| --- | --- | ---: | ---: | ---: |']
    lines += ['| '+c['profile']+' | ['+c['title']+']('+c['url']+') | '+str(c['lessons'])+' | '+str(c['plannedVideos'])+' | '+str(c['privateBooks'])+' |' for c in courses]
    lines += ['','Bibliotecas cadastradas: '+str(len(libraries))+' de 34. Atividades importadas: '+str(sum(l['activities'] for l in libraries))+'. Trilhas cadastradas: '+str(len(tracks))+' de nove. Prévias técnicas prontas: '+str(result['previews']['schemaReady'])+' de '+str(len(previews))+'.','','Teste visual autenticado: '+('aprovado nos nove cursos, em 1440 e 390 pixels.' if browser and browser['passed'] else 'há pendências; consulte os resultados do JSON.'),'','Os PDFs anexados correspondem ao SHA-256 dos nove arquivos atuais. O adaptador de mídia confere os bytes armazenados. As trilhas e os cursos ficam em rascunho para revisão. Publicação de biblioteca exige outra pessoa real. As contas adultas não passam a executar bibliotecas infantis por causa deste cadastro.']
    if browser and browser.get('activities'):
        lines += ['','Teste funcional autenticado: '+str(len(browser['activities']['activities']))+' atividades com respostas, feedback, reinício e troca de variante. As explicações abertas exigem análise humana. Oito investigações adicionais conferem controles, desfazer, reinício e novo caso; os detalhes e os limites estão no JSON. Nenhum teste grava progresso de aluno.']
    if result.get('zappyVoiceTest'):
        lines += ['','[Ouvir a fala de teste do Zappy em MP3]('+result['zappyVoiceTest']['url']+'). Geração pelo adaptador oficial do ElevenLabs e arquivo relido em staging. Uma fala de teste não representa todos os áudios de produção.']
    lines += ['','## Abrir as trilhas e testar as bibliotecas','','Links exclusivos da equipe autenticada; testar não publica nem registra aprovação.','','| Perfil | Trilha | Básico | Intermediário | Avançado | Revisão final |','| --- | --- | --- | --- | --- | --- |']
    for source in catalog['courses']:
        track=next((t for t in tracks if t['name']==source['title']),None)
        def lib_link(tier):
            library=next((l for l in libraries if l['profile']==source['profile'] and l['tier']==tier),None)
            return '[Testar]('+library['testUrl']+')' if library else '—'
        lines.append('| '+source['profile']+' | '+('[Abrir](https://admin-staging-f8fe.up.railway.app/admin/faixas/trilhas/'+track['id']+')' if track else '—')+' | '+lib_link('basico')+' | '+lib_link('intermediario')+' | '+lib_link('avancado')+' | '+(lib_link('desafio') if source['profile']=='faisca' else lib_link('avaliacao'))+' |')
    (COMMON/'revisao/RECIBO-STAGING.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(json.dumps(dict(courses=len(courses),libraries=len(libraries),tracks=len(tracks),previews=len(previews)),ensure_ascii=False))

if __name__=='__main__':generate()
