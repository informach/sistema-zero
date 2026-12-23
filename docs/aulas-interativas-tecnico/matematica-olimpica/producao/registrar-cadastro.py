"""Recibos públicos por curso/faixa, sem copiar sessão ou identidade do operador."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'
CACHE = ROOT / '.cache/matematica-staging'

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')

def main():
    catalog = read(COMMON / 'producao/catalogo-staging.json')
    audit = read(CACHE / 'operations/audit.json')
    remote_libraries = {l['id']: l for l in audit['libraries']}
    remote_tracks = {t['id']: t for t in audit['matrix']['tracks']}
    previews = {p.stem: read(p) for p in (CACHE / 'previews').glob('*.json')}
    now = datetime.now(timezone.utc).isoformat()
    libraries = []
    for library in catalog['libraries']:
        entries = []
        files = []
        library_id = None
        for file in library['files']:
            key = hashlib.sha256(file.encode()).hexdigest()[:20]
            imported = read(CACHE / f'imports/{key}.json')
            library_id = imported['libraryId']
            files.append({'path': file, 'sourceInputHash': imported['inputHash']})
            for item in imported['items']:
                preview = previews[item['draftId']]['preview']
                assert preview['ready'] and not preview['issues'], item['key']
                revision = read(CACHE / f"publication/activities/{item['draftId']}.json")
                assert revision['contentSha256'] == preview['contentSha256']
                entries.append({'key': item['key'], 'activityId': item['activityId'], 'draftId': item['draftId'], 'previewId': preview['id'], 'draftVersion': preview['draftVersion'], 'revisionId': revision['id'], 'reviewId': revision['reviewId']})
        assert len(entries) == library['items']
        remote = remote_libraries[library_id]
        assert remote['state'] == 'published' and remote['publishedActivityCount'] == remote['activityCount'] == len(entries)
        libraries.append({'id': library_id, 'slug': library['slug'], 'title': library['title'], 'profile': library['profile'], 'kind': library['kind'], 'state': remote['state'], 'version': remote['version'], 'testUrl': f'https://admin-staging-f8fe.up.railway.app/admin/bibliotecas/biblioteca/{library_id}/testar', 'files': files, 'items': entries})
    assert len(previews) == sum(len(l['items']) for l in libraries) == sum(l['items'] for l in catalog['libraries'])
    courses = []
    for course in catalog['courses']:
        registered = read(CACHE / f"courses/{course['slug']}.json")
        remote = next(c for c in audit['courses'] if c['id'] == registered['id'])
        assert remote['status'] == 'published' and remote['cover']
        expected = [read(ROOT / path) for module in course['modules'] for path in module['lessons']]
        assert [lesson['slug'] for lesson in remote['lessons']] == [lesson['lessonSlug'] for lesson in expected], course['slug']
        assert [lesson['plannedVideos'] for lesson in remote['lessons']] == [
            sum('plannedVideo' in block for block in lesson['blocks']) for lesson in expected
        ], course['slug']
        track = read(CACHE / f"tracks/{course['slug']}.json")
        assert remote_tracks[track['id']]['status'] == track['status'] == 'published' and len(track['items']) == len(next(t for t in catalog['tracks'] if t['key'] == course['slug'])['items'])
        record = {'environment': 'staging', 'checkedAt': now, 'state': 'published-for-staging-homologation', 'courseStatus': remote['status'], 'courseId': remote['id'], 'courseSlug': course['slug'], 'courseUrl': 'https://admin-staging-f8fe.up.railway.app/admin/membros/cursos/' + remote['id'], 'audience': remote['audience'], 'learner': remote['learner'], 'profile': course['profile'], 'trackId': track['id'], 'trackStatus': track['status'], 'trackUrl': 'https://admin-staging-f8fe.up.railway.app/admin/faixas/trilhas/' + track['id'], 'modules': remote['modules'], 'lessons': remote['lessons'], 'materials': read(CACHE / f"materials/{course['slug']}.json"), 'pending': ['Escolher o avatar docente.', 'Produzir os vídeos finais e associar às partes planejadas.', 'Produzir e revisar a voz definitiva do Zappy.', 'Revisão independente e ensaio com alunos antes de avaliar promoção para produção.']}
        save(ROOT / course['folder'] / 'publicacao-staging.json', record)
        index = ROOT / course['folder'] / 'README.md'
        text = index.read_text(encoding='utf-8')
        text = re.sub(r'\n<!-- matematica-staging:start -->.*?<!-- matematica-staging:end -->\n', '', text, flags=re.S)
        head, rest = text.split('\n', 1)
        links = f"\n<!-- matematica-staging:start -->\n**Staging:** [Abrir trilha]({record['trackUrl']}) · [Curso e aulas]({record['courseUrl']}) · [Recibo da publicação](publicacao-staging.json). Catálogo, trilha e bibliotecas publicados para homologação; vídeos finais em produção.\n<!-- matematica-staging:end -->\n"
        index.write_text(head + '\n' + links + rest, encoding='utf-8', newline='\n')
        owned_libraries = [l for l in libraries if l['profile'] == course['profile']]
        if owned_libraries:
            save((ROOT / course['folder']).parent / 'bibliotecas/matematica-olimpica/cadastro-staging.json', {'environment': 'staging', 'checkedAt': now, 'libraries': owned_libraries})
        courses.append({k: record[k] for k in ('profile', 'courseStatus', 'courseId', 'courseSlug', 'courseUrl', 'trackId', 'trackStatus', 'trackUrl')})
    summary = {'environment': 'staging', 'checkedAt': now, 'matrixUrl': 'https://admin-staging-f8fe.up.railway.app/admin/faixas/matriz', 'courses': courses, 'counts': {'courses': 9, 'lessons': sum(len(c['lessons']) for c in audit['courses']), 'plannedVideoParts': sum(l['plannedVideos'] for c in audit['courses'] for l in c['lessons']), 'finalVideoParts': sum(l['readyVideos'] for c in audit['courses'] for l in c['lessons']), 'courseAttachments': sum(len(l['attachments']) for c in audit['courses'] for l in c['lessons']), 'libraries': len(libraries), 'practiceLibraries': sum(l['kind'] == 'bibliotecas' for l in libraries), 'assessmentLibraries': sum(l['kind'] == 'simulados' for l in libraries), 'practiceActivities': sum(len(l['items']) for l in libraries if l['kind'] == 'bibliotecas'), 'assessments': sum(len(l['items']) for l in libraries if l['kind'] == 'simulados'), 'readyEditorialPreviews': len(previews), 'studentTracks': 7, 'mediationTracks': 2}, 'manualBackend': read(CACHE / 'manual-backend.json'), 'manualFrontends': read(CACHE / 'manual-frontends.json'), 'adminTestDeployment': read(CACHE / 'manual-admin-test.json'), 'scope': 'Publicação para homologação em staging; vídeos em produção.'}
    summary['scope'] = 'Catálogos, bibliotecas, atividades e trilhas publicados em staging por autorização da titular. Aulas e vídeos permanecem em produção. Sem matrícula ou progresso de alunos nesta operação.'
    summary['counts'].update(publishedCourses=len(courses), publishedLibraries=len(libraries), publishedActivities=sum(len(l['items']) for l in libraries), publishedTracks=len(courses), publishedLessons=sum(l['published'] for c in audit['courses'] for l in c['lessons']), distinctAssessments=16, adaptedAssessmentEditions=19)
    assert summary['counts']['courseAttachments'] == 32
    save(COMMON / 'pesquisa/cadastro-staging.json', summary)
    print(json.dumps(summary['counts']))

if __name__ == '__main__':
    main()
