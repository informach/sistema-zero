"""Catálogo de cadastro em staging. Não escreve em serviços remotos."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas/matematica-olimpica'

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def relative(path):
    return path.relative_to(ROOT).as_posix()

def prepare():
    courses = []
    libraries = {}
    exams = {}
    for course in read(COMMON / 'catalogo-cursos.json'):
        folder = ROOT / course['pasta']
        documents = {p.name.replace('.manifesto.json', ''): p for p in folder.rglob('*.manifesto.json')}
        modules = []
        current = None
        for line in (folder / 'modulos.md').read_text(encoding='utf-8').splitlines():
            if line.startswith('## Módulo '):
                current = {'title': line.split(' · ', 1)[1], 'summary': '', 'lessons': []}
                modules.append(current)
            elif line.startswith('**Resumo:** '):
                current['summary'] = line.removeprefix('**Resumo:** ')
            elif current and re.match(r'^- \[.*\]\(.*\.roteiro\.md\)$', line):
                key = Path(line.split('](', 1)[1][:-1]).name.replace('.roteiro.md', '')
                current['lessons'].append(relative(documents[key]))
        expected = len(documents)
        if sum(len(m['lessons']) for m in modules) != expected or expected != course['aulas']:
            raise ValueError(f"Cobertura de módulos diverge: {course['slug']}")
        mediation = course['band'] in ('pais', 'professores')
        courses.append({
            'profile': course['band'], 'slug': course['slug'], 'title': course['curso'],
            'folder': course['pasta'], 'audience': 'adult' if course['band'] == 'professores' else 'kids',
            'learner': 'parents' if course['band'] == 'pais' else 'child',
            'ageBand': None if mediation else course['band'], 'modules': modules,
            'subtitle': course['apoio'][:300],
            'description': course['provas'] + ' ' + course['evidencia'] + ' Curso em produção: vídeos planejados; cadastro para revisão em staging.',
        })
        for kind in ('bibliotecas', 'simulados'):
            for file in sorted((folder / kind / 'importacao').glob('*.json')):
                manifest = read(file)
                slug = manifest['library']['slug']
                group = libraries.setdefault(slug, {'slug': slug, 'title': manifest['library']['title'], 'profile': course['band'], 'kind': kind, 'files': [], 'items': 0})
                group['files'].append(relative(file))
                group['items'] += len(manifest['activities'])
                for activity in manifest['activities']:
                    if kind == 'simulados':
                        exams[activity['key']] = slug
    tracks = []
    for course in courses:
        profile = course['profile']
        items = [{'kind': 'course', 'slug': course['slug']}]
        if course['ageBand']:
            for level in ('basico', 'intermediario', 'avancado'):
                slug = f'matematica-{profile}-{level}'
                assert slug in libraries
                items.append({'kind': 'library', 'slug': slug})
            for exam in read(ROOT / course['folder'] / 'simulados/percursos.json'):
                slug = exams[exam['atividadeNativa']]
                if not any(item['slug'] == slug for item in items):
                    items.append({'kind': 'library', 'slug': slug})
        tracks.append({
            'key': course['slug'], 'name': f"Matemática · {next(c['nome'] for c in read(COMMON / 'catalogo-cursos.json') if c['band'] == profile)}",
            'ageBand': course['ageBand'], 'audience': 'adult' if profile in ('pais', 'professores') else 'kids',
            'areaSlug': 'matematica' if course['ageBand'] else None, 'items': items,
        })
    result = {'schemaVersion': 1, 'environment': 'staging', 'areaSlug': 'matematica', 'courses': courses, 'libraries': list(libraries.values()), 'tracks': tracks}
    output = COMMON / 'producao/catalogo-staging.json'
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(json.dumps({'courses': len(courses), 'lessons': sum(len(m['lessons']) for c in courses for m in c['modules']), 'libraries': len(libraries), 'importFiles': sum(len(l['files']) for l in libraries.values()), 'items': sum(l['items'] for l in libraries.values()), 'tracks': len(tracks)}))

if __name__ == '__main__':
    prepare()
