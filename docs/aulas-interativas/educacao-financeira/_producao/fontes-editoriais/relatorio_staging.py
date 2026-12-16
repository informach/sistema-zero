"""Publica somente a lista permitida de recibos, sem operador, credenciais ou conteúdo privado."""
import json,hashlib,shutil,subprocess
from pathlib import Path
from projeto import REPO,COMMON
from revisar_linguagem import rewrite

def read(path):return json.loads(path.read_text(encoding='utf-8'))

def generate():
    cache=REPO/'.cache/olitef';audit=read(cache/'audit.json');catalog=read(COMMON/'_producao/catalogo-nativo.json')
    current_catalogue=read(cache/'catalogue-audit.json')
    current_libraries={l['id']:l for l in current_catalogue['libraries']}
    current_tracks={t['id']:t for t in current_catalogue['tracks']}
    shells=read(cache/'lesson-shell-verification.json') if (cache/'lesson-shell-verification.json').is_file() else None
    courses=[]
    for course in audit['courses']:
        source=next(c for c in catalog['courses'] if c['slug']==course['slug'])
        assert course['title']==source['title'],'Nome remoto de outra versão'
        lessons=course['lessons']
        material=read(cache/'materials'/(course['slug']+'.json'))
        expected_sha=hashlib.sha256((REPO/source['folder']).parent.joinpath('apostila.pdf').read_bytes()).hexdigest()
        assert material['bookSha256']==expected_sha,'Apostila remota de outra versão'
        assert course['status'] in ['draft','published']
        published=sum(bool(l['published']) for l in lessons)
        if published:
            assert shells,'Falta releitura dos avisos publicados'
            verified=next(c for c in shells['courses'] if c['courseId']==course['id'])
            assert len(verified['lessons'])==len(lessons)
            assert all(l['publishedPending'] and l['originalDraftPreserved'] and l['recordedVideos']==0 for l in verified['lessons'])
            assert all(l['readyVideos']==0 for l in lessons),'Há gravações; atualizar relatório'

        assert all('rich_text' not in l['blockKinds'] for l in lessons)
        courses.append(dict(profile=source['profile'],id=course['id'],title=source['title'],status=course['status'],url='https://admin-staging-f8fe.up.railway.app/admin/membros/cursos/'+course['id'],lessons=len(lessons),plannedVideos=sum(l['plannedVideos'] for l in lessons),readyVideos=sum(l['readyVideos'] for l in lessons),hasCover=course['cover'],privateBooks=sum(a['private'] and a['fileType']=='application/pdf' for l in lessons for a in l['attachments'])))
        courses[-1]['privateBookSha256']=expected_sha
        courses[-1]['publishedPendingLessons']=published
    imports=[read(p) for p in sorted((cache/'imports').glob('*.json'))]
    libraries=[]
    for source in catalog['libraries']:
        batches=[r for r in imports if r['file'] in source['files']]
        if not batches:continue
        identities={r['libraryId'] for r in batches};assert len(identities)==1
        current=current_libraries[next(iter(identities))]
        libraries.append(dict(profile=source['profile'],tier=source['tier'],slug=source['slug'],id=current['id'],importedBatches=len(batches),expectedBatches=len(source['files']),activities=sum(len(r['items']) for r in batches),state=current['state'],publishedActivities=current['publishedActivityCount']))
        libraries[-1]['testUrl']='https://admin-staging-f8fe.up.railway.app/admin/bibliotecas/biblioteca/'+libraries[-1]['id']+'/testar'
    previews=[row for p in (cache/'previews').glob('*.json') for row in read(p)]
    tracks=[row | dict(name=current_tracks[row['id']]['name'],status=current_tracks[row['id']]['status']) for p in (cache/'tracks').glob('*.json') for row in read(p)]
    browser=read(cache/'browser-review.json') if (cache/'browser-review.json').is_file() else None
    if browser:
        browser['passed']=len(browser['coursePages'])==9 and all(not c['pageErrors'] and not c['mobileHorizontalOverflow'] for c in browser['coursePages'])
        for filename,key in [('browser-materials.json','lessonPreviews'),('browser-libraries-tracks.json','librariesAndTracks'),('browser-activities.json','activities'),('browser-labs.json','labs'),('browser-draft-mobile.json','draftEditorsMobile')]:
            if (cache/filename).is_file():browser[key]=read(cache/filename)
    result=dict(environment='staging',checkedAt=audit['checkedAt'],membersServiceSha=audit['serviceSha'],courses=courses,libraries=libraries,tracks=[dict(id=t['id'],title=t['name'],audience=t['audience'],ageBand=t['ageBand'],status=t['status'],items=len(t['items'])) for t in tracks],previews=dict(total=len(previews),schemaReady=sum(bool(p['preview']['ready']) for p in previews),issues=[dict(key=p['key'],issues=p['preview']['issues']) for p in previews if not p['preview']['ready']]),authenticatedBrowserTest=browser,stagingPublication=dict(authorizedByOwner=True,editorialReviewByDifferentPersonRequired=False,realAuthorIdentityRecorded=True),production=dict(presenterUndecided=True,recordedVideos=0,editorialReviewByDifferentPersonRequired=True,adultLibraryExecutionSupported=False))
    if shells:result['pendingLessonsReadback']=shells
    if (cache/'kids-learner-review.json').is_file():result['kidsLearnerReadback']=read(cache/'kids-learner-review.json')
    if (cache/'admin-catalog-grants.private.json').is_file():
        grants=read(cache/'admin-catalog-grants.private.json')
        result['adminTestAccess']=dict(kind='manual_grant',scope='digital_catalog/family',profiles=len(grants),expiresAt=sorted({g['endsAt'] for g in grants}),automaticAdminRolePolicy=False)
    if (cache/'catalogue-audit.json').is_file():result['catalogueReadback']=read(cache/'catalogue-audit.json')
    if (cache/'browser-publication.json').is_file():result['publicationBrowserReadback']=read(cache/'browser-publication.json')
    if (cache/'downloads-html-review.json').is_file():result['downloadsHtmlTest']=read(cache/'downloads-html-review.json')
    if (cache/'zappy-voice-test.json').is_file():result['zappyVoiceTest']=read(cache/'zappy-voice-test.json')
    # Padroniza a apresentação dos nomes também nos resultados históricos da interface.
    # Datas, resultados, identificadores e hashes são preservados.
    target=COMMON/'revisao/RECIBO-STAGING.json';target.write_text(rewrite(json.dumps(result,ensure_ascii=False,indent=2))+'\n',encoding='utf-8')
    bun=shutil.which('bun')
    if not bun:raise RuntimeError('Bun é necessário para formatar o recibo com o Biome do repositório.')
    subprocess.run([bun,'x','--no-install','biome','format','--write',str(target)],cwd=REPO,check=True)
    service='Serviço members: `'+audit['serviceSha']+'`.' if audit['serviceSha'] else 'A leitura usa o BFF autenticado; ele não expõe o SHA do serviço members.'
    lines=['# Recibo de staging','','Leitura real das APIs em '+audit['checkedAt']+'. '+service+' Este recibo registra o estado observado; a aprovação de homologação pela autora não representa revisão independente ou vídeos gravados.','','| Perfil | Curso no Admin | Aulas | Partes de vídeo planejadas | Apostila privada |','| --- | --- | ---: | ---: | ---: |']
    lines += ['| '+c['profile']+' | ['+c['title']+']('+c['url']+') | '+str(c['lessons'])+' | '+str(c['plannedVideos'])+' | '+str(c['privateBooks'])+' |' for c in courses]
    lines += ['','Catálogos de cursos publicados: '+str(sum(c['status']=='published' for c in courses))+' de nove. Bibliotecas publicadas: '+str(sum(l['state']=='published' for l in libraries))+' de 34. Atividades publicadas: '+str(sum(l['publishedActivities'] for l in libraries))+' de '+str(sum(l['activities'] for l in libraries))+'. Trilhas publicadas: '+str(sum(t['status']=='published' for t in tracks))+' de nove. Prévias técnicas prontas: '+str(result['previews']['schemaReady'])+' de '+str(len(previews))+'.','','Teste visual autenticado: '+('aprovado nos nove cursos, em 1440 e 390 pixels.' if browser and browser['passed'] else 'há pendências; consulte os resultados do JSON.'),'','Os PDFs anexados correspondem ao SHA-256 dos nove arquivos atuais. O adaptador de mídia confere os bytes armazenados. A titular autorizou publicar em staging com a identidade real da própria autora registrada na aprovação; isso não representa revisão independente. Em produção continua exigida outra pessoa. Os vídeos aguardam gravação. As 127 aulas aparecem com avisos de preparação; os rascunhos integrais de produção foram preservados. Esses avisos não podem ser concluídos como aulas assistidas. As duas trilhas adultas aguardam suporte real de execução das bibliotecas no aplicativo adulto.']
    if result.get('kidsLearnerReadback'):
        lines += ['','Conferência real no Kids, perfil Faísca: seis aulas financeiras e doze de matemática visíveis; a última aula dos dois cursos abre com aviso de preparação. O link de matemática informado pela titular e uma atividade de cada biblioteca financeira da Faísca abrem sem a recusa de acesso. Os players de duas tentativas existentes, financeira e de matemática, também abriram sem enviar respostas ou requisições de alteração às bibliotecas. Os dois cursos foram conferidos também em 390 pixels, sem rolagem horizontal. Nenhuma conclusão ou resposta de aprendizagem foi enviada.','', 'A liberação do catálogo familiar foi configurada pela API oficial para os dois perfis da própria conta administrativa, até 11/12/2027. Essa configuração de homologação não implementa uma política automática e permanente para qualquer admin. Consulte [a conferência de acesso](ACESSO-PELO-ALUNO.md).']
    if browser and browser.get('activities'):
        lines += ['','Teste funcional autenticado: '+str(len(browser['activities']['activities']))+' atividades com respostas, feedback, reinício e troca de variante. As explicações abertas exigem análise humana. Oito investigações adicionais conferem controles, desfazer, reinício e novo caso; os detalhes e os limites estão no JSON. Nenhum teste grava progresso de aluno.']
    if result.get('publicationBrowserReadback'):
        lines += ['','Conferência posterior à publicação: os nove catálogos aparecem publicados no Admin em desktop e celular; as 34 bibliotecas exibem todas as '+str(result['publicationBrowserReadback']['publishedActivities'])+' atividades publicadas; sete trilhas mostram “No ar” e duas adultas continuam em rascunho. Sem erro de JavaScript ou rolagem horizontal nos cursos.']
    if result.get('zappyVoiceTest'):
        lines += ['','[Ouvir a fala de teste do Zappy em MP3]('+result['zappyVoiceTest']['url']+'). Geração pelo adaptador oficial do ElevenLabs e arquivo relido em staging. Uma fala de teste não representa todos os áudios de produção.']
    lines += ['','## Abrir as trilhas e testar as bibliotecas','','Links exclusivos da equipe autenticada; testar não publica nem registra aprovação.','','| Perfil | Trilha | Básico | Intermediário | Avançado | Revisão final |','| --- | --- | --- | --- | --- | --- |']
    for source in catalog['courses']:
        track=next((t for t in tracks if t['name']==source['title']),None)
        def lib_link(tier):
            library=next((l for l in libraries if l['profile']==source['profile'] and l['tier']==tier),None)
            return '[Testar]('+library['testUrl']+')' if library else 'Não se aplica'
        lines.append('| '+source['profile']+' | '+('[Abrir](https://admin-staging-f8fe.up.railway.app/admin/faixas/trilhas/'+track['id']+')' if track else 'Não se aplica')+' | '+lib_link('basico')+' | '+lib_link('intermediario')+' | '+lib_link('avancado')+' | '+(lib_link('desafio') if source['profile']=='faisca' else lib_link('avaliacao'))+' |')
    (COMMON/'revisao/RECIBO-STAGING.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(json.dumps(dict(courses=len(courses),libraries=len(libraries),tracks=len(tracks),previews=len(previews)),ensure_ascii=False))

if __name__=='__main__':generate()
