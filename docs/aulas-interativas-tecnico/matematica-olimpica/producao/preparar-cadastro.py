"""Catálogo de cadastro em staging. Não escreve em serviços remotos."""
from pathlib import Path
import json
import re
import copy
from linguagem import COURSE_DESCRICOES, COURSE_INTROS

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def relative(path):
    return path.relative_to(ROOT).as_posix()

def prepare():
    courses = []
    libraries = {}
    exams = {}
    # Bibliotecas com composição v2 própria da faixa (não são copiadas de outra faixa).
    proprias = set()
    for course in read(COMMON / 'catalogo-cursos.json'):
        folder = ROOT / course['pasta']
        final = folder / 'avaliacao/simulado-final-formacao.manifesto.json'
        documents = {p.name.replace('.manifesto.json', ''): p for p in folder.rglob('*.manifesto.json') if p != final}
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
        if mediation:
            if read(final)['courseSlug'] != course['slug']:
                raise ValueError(f"Simulado de outra formação: {final}")
            modules[-1]['lessons'].append(relative(final))
        courses.append({
            'profile': course['band'], 'slug': course['slug'], 'title': course['curso'],
            'folder': course['pasta'], 'audience': 'adult' if course['band'] == 'professores' else 'kids',
            'learner': 'parents' if course['band'] == 'pais' else 'child',
            'ageBand': None if mediation else course['band'], 'modules': modules,
            'subtitle': COURSE_INTROS[course['band']],
            'description': COURSE_DESCRICOES.get(course['band']) or course['provas'] + ' ' + COURSE_INTROS[course['band']] + ' Os vídeos estão em produção. Em staging, você já pode conferir a organização e os materiais preparados.',
        })
        for kind in ('bibliotecas', 'simulados', 'desafios'):
            pasta = folder.parent / 'bibliotecas/matematica-olimpica' if kind == 'bibliotecas' else folder / kind
            for file in sorted((pasta / 'importacao').glob('*.json')):
                manifest = read(file)
                slug = manifest['library']['slug']
                # Numa biblioteca v2 (`versaoDoConteudo >= 2`), os arquivos da versão anterior
                # continuam no repositório como histórico, não como parte da composição vigente.
                composition = pasta / 'composicao.json'
                current = next((i for i in read(composition) if i['id'] == slug), None) if composition.exists() else None
                if current and current.get('versaoDoConteudo', 1) >= 2:
                    if file.name not in current['arquivos']:
                        continue
                    if manifest['contentVersion'] != current['versaoDoConteudo']:
                        raise ValueError(f'Versão da biblioteca diverge: {slug}')
                    proprias.add(slug)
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
            items.extend(
                {'kind': 'library', 'slug': library['slug']}
                for library in libraries.values()
                if library['profile'] == profile and library['kind'] == 'desafios'
            )
            for exam in read(ROOT / course['folder'] / 'simulados/percursos.json'):
                slug = exams[exam['atividadeNativa']]
                if libraries[slug]['profile'] != profile and f'{slug}-{profile}' in proprias:
                    # A faixa já tem a sua edição v2 da prova (ex.: o Canguru P do Explorador,
                    # com questões próprias): usa a composição dela em vez de copiar a original.
                    slug = f'{slug}-{profile}'
                elif libraries[slug]['profile'] != profile:
                    # A etapa de biblioteca filtra a faixa do aluno. A mesma prova precisa de
                    # uma edição própria para cada público, com a origem das questões mantida.
                    original = libraries[slug]
                    manifest = copy.deepcopy(read(ROOT / original['files'][0]))
                    slug = f'{slug}-{profile}'
                    manifest['key'] += f'-{profile}'
                    manifest['library']['slug'] = slug
                    manifest['library']['title'] += f' · {profile.capitalize()}'
                    for activity in manifest['activities']:
                        activity['key'] += f'.{profile}'
                        content = activity['content']
                        content['record']['ageBand'] = profile
                        for classification in content['record'].get('pedagogicalClassifications', []):
                            classification['ageBand'] = profile
                            classification['supports'] = [next(c['apoio'] for c in read(COMMON / 'catalogo-cursos.json') if c['band'] == profile)]
                            classification['rationale'] = 'Edição da mesma prova para esta faixa. Escolha pela escolaridade; dificuldade ainda sem calibração com estudantes.'
                        content['learning']['sourceKey'] = activity['key']
                        if profile == 'realizador':
                            content['record']['suggestedAges'] = None
                            content['description'] += ' Para estudantes adultos e EJA: escolha a prova conforme sua escolaridade e as regras de participação. O treino de base pode usar questões de anos anteriores.'
                    destination = ROOT / course['folder'] / 'simulados/importacao' / f'adaptado-{exam["id"]}.json'
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    destination.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
                    libraries[slug] = {'slug': slug, 'title': manifest['library']['title'], 'profile': profile, 'kind': 'simulados', 'files': [relative(destination)], 'items': len(manifest['activities'])}
                if not any(item['slug'] == slug for item in items):
                    items.append({'kind': 'library', 'slug': slug})
        tracks.append({
            # A faixa é um campo da trilha (`ageBand`) e não entra no nome.
            'key': course['slug'], 'name': 'Matemática' if course['ageBand'] else f"Matemática · {next(c['nome'] for c in read(COMMON / 'catalogo-cursos.json') if c['band'] == profile)}",
            'ageBand': course['ageBand'], 'audience': 'adult' if profile in ('pais', 'professores') else 'kids',
            'areaSlug': 'matematica' if course['ageBand'] else None, 'items': items,
        })
    result = {'schemaVersion': 1, 'environment': 'staging', 'areaSlug': 'matematica', 'courses': courses, 'libraries': list(libraries.values()), 'tracks': tracks}
    output = COMMON / 'producao/catalogo-staging.json'
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(json.dumps({'courses': len(courses), 'lessons': sum(len(m['lessons']) for c in courses for m in c['modules']), 'libraries': len(libraries), 'importFiles': sum(len(l['files']) for l in libraries.values()), 'items': sum(l['items'] for l in libraries.values()), 'tracks': len(tracks)}))

if __name__ == '__main__':
    prepare()
