"""Monta os manifestos de formação e as duas edições locais a partir da oficina nativa."""
from previa import render
import json
import random
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
AULAS = ROOT / 'docs/aulas-interativas'
BASE = AULAS / 'realizador/computacao/nativo'
FINAL = 'simulado-final-formacao.manifesto.json'
# A leitura de cada parte da Oficina do Bairro, escrita para ler (sem a voz do vídeo do Realizador).
LEITURAS = AULAS / 'realizador/computacao/producao-flat2d/leituras.json'


def rows(name):
    return [line.split('|') for line in (HERE / (name + '.txt')).read_text().splitlines()]


def read(path):
    return json.loads(path.read_text())


def dump(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')


def experience(title, prompt, scene, items, check, seed, hint):
    assert len(check) == 5 and len(set(check[1:4])) == 3
    rng = random.Random(seed)
    rng.shuffle(items)
    data = dict(prompt=prompt, scene=scene, items=items)
    html = (HERE / 'experiencia.html').read_text().replace('__DATA__', dump(data))
    options = check[1:4]
    rng.shuffle(options)
    answers = [dict(id=key, label=text) for key, text in zip('abc', options)]
    checkpoint = dict(prompt=check[0], choices=answers,
                      correctChoiceId='abc'[options.index(check[1])], explanation=check[4])
    return dict(kind='interactive', title=title,
                instructions='Experimente duas escolhas diferentes. Compare os efeitos e responda à pergunta abaixo.',
                hints=[hint],
                required=True, activity=dict(type='html', html=html), checkpoint=checkpoint)


def section(key, title, objective, blockkeys, required, intent='explanation'):
    return dict(key=key, title=title, objective=objective, intent=intent, blockKeys=blockkeys,
                workspaceKey=None, externalTool=None, pendingMedia=[],
                completion=dict(version=1, blockIds=required))


def build(folder, role, title, audience, teacher):
    slug = 'computacao-realizador-' + role
    out = AULAS / folder / 'computacao'
    native = out / 'nativo'
    learner = 'child' if teacher else 'parents'
    files, videos, scripts, reading, edition, references = [], [], [], [], [], {}
    modules = ['Regras e registros', 'Redes, dados e automação', 'Projetos e convivência',
               'Prática docente' if teacher else 'Acompanhamento em família']
    hints = rows('pistas')
    assert len(hints) == 21 and all(len(pair) == 2 for pair in hints)
    cases, labs, intros = rows(folder), rows('oficinas'), rows('mediacao')
    assert len(cases) == 21 and len(labs) == 6 and len(intros) == 15
    summary = ['# ' + title, audience + ' · duas partes por aula, prática e simulado final.']
    for i, row in enumerate(cases, 1):
        assert len(row) == 14
        name, scenario, action = row[0], row[1], row[-1]
        lesson = f'{slug}-aula-{i}'
        if i in (1, 6, 11, 16):
            summary.append('## ' + modules[(i-1)//5])
        label = 'Na sala de aula' if teacher else 'Em família'
        if i <= 15:
            src = read(BASE / f'aula-{i}.manifesto.json')
            first = src['blocks'][-1]['content']
            refs = read(BASE / 'referencias-bncc.json')[src['lessonSlug']]
            topic = src['title']
            concept = ' '.join(read(LEITURAS)[src['lessonSlug']])
            guidance = intros[i-1][teacher]
            goal = src['sections'][0]['objective']
            band = 'Oficina do Bairro'
        else:
            lab = labs[i-16]
            assert len(lab) == 21
            band, stage, code, topic, concept, scene, prompt = lab[:7]
            source = (AULAS / band.lower().replace('í','i').replace('á','a') / 'computacao/roteiros/BNCC.md').read_text()
            text = re.search('## '+code+r'[^\n]*\n\n([^\n]+)', source)[1]
            refs = [dict(code=code, text=text)]
            if i == 16:
                refs.append(dict(code='EF01CO02',text=re.search(r'## EF01CO02[^\n]*\n\n([^\n]+)', source)[1]))
                stage += ' e 1º ano'
            band += ' · ' + stage
            guidance = lab[18+teacher]
            if i == 16:
                guidance += ' No primeiro ano, proponha uma sequência do cotidiano. Uma pessoa dita como guardar os materiais e outra segue os passos na ordem indicada.'
            first = experience(topic, prompt, scene.replace(' / ','\n'),
                               [[lab[j], lab[j+2], lab[j+4]] for j in (7,8)], lab[13:18], i, lab[20])
            goal = text
        references[lesson] = refs
        codes = ', '.join(ref['code'] for ref in refs)
        second = experience(name, scenario, '', [[row[j],row[j+1],''] for j in (2,4,6)],
                            row[8:13], 100*teacher+i+50, hints[i-1][teacher])
        blocks, sections = [], []
        for j, (heading, speech, aim) in enumerate([
                (topic, concept, goal),
                (label + ' · ' + name, guidance + ' ' + action, action)], 1):
            key = f'video-{j}'
            part = f'{slug}-a{i:02}-p{j:02}'
            videos.append(dict(lessonSlug=lesson, videoKey=key, partKey=part, title=heading, topic=band))
            scripts.append(f'[{part}]\n{speech}')
            # Até a gravação, a parte pode ser concluída inteiramente pela prática.
            text_key = f'leitura-{j}'
            practice = 'faca-voce' if j == 1 else 'mediacao'
            copy = concept if j == 1 else guidance
            blocks.extend([
                dict(key=text_key, content=dict(kind='rich_text', markdown=copy)),
                dict(key=practice, content=first if j == 1 else second),
            ])
            block_keys = [text_key, practice]
            if j == 2:
                reflection = ('Que hipótese a turma testou? O que mudou na segunda tentativa? '
                              'Registre a evidência, o apoio usado e o próximo teste.' if teacher else
                              'O que a pessoa tentou sozinha? Qual pista ajudou? '
                              'Combinem quando repetir a experiência com uma pequena mudança.')
                blocks.append(dict(key='plano', content=dict(kind='rich_text',
                    markdown=f'**Para experimentar sem tela**\n\n{action}\n\n**Para retomar**\n\n{reflection}')))
                block_keys.append('plano')
            sections.append(section(f'parte-{j}', heading, aim, block_keys, [practice], 'application'))
        doc = dict(version=5, courseSlug=slug, lessonSlug=lesson, title=name, blocks=blocks, sections=sections)
        files.append(f'aula-{i}.manifesto.json')
        save(native / files[-1], doc)
        heading = f'### {i}. {name}'
        summary.extend([heading, f'{band} · {codes}\n\n{action}'])
        reading.extend([heading, f'{band} · {codes}', '**'+topic+'**', concept, '**'+label+'**',
                        guidance, '**Situação para discutir**', scenario, '**Sem tela**', action])
        edition.append(dict(name=name,topic=topic,band=band,codes=codes,concept=concept,
                            guidance=guidance,action=action,first=first,second=second))
    files.append(FINAL)
    save(native/'curso.json',dict(schemaVersion=1,courseSlug=slug,learner=learner,lessonFiles=files))
    save(native/'referencias-bncc.json',references)
    summary.append('### Simulado final\n\nDez casos de aplicação. Aprovação com sete acertos.')
    (native/'modulos.md').write_text('\n\n'.join(summary)+'\n', encoding='utf-8', newline='\n')
    (out/'roteiros').mkdir(exist_ok=True)
    (out/'roteiros'/'falas.txt').write_text('\n\n'.join(scripts)+'\n', encoding='utf-8', newline='\n')
    (out/'leitura.md').write_text('# '+title+'\n\n'+'\n\n'.join(reading)+'\n', encoding='utf-8', newline='\n')
    (out/'fontes.md').write_text(f"""# Fontes de {title}

O [Complemento à BNCC de Computação](https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf), anexo ao Parecer CNE/CEB nº 2/2022, orienta a seleção das habilidades. Consulte também a [transcrição no repositório](../../../familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt).

- As aulas 1 a 15 partem da [Oficina do Bairro](../../realizador/computacao/roteiros/BNCC.md). A formação usa as habilidades do Ensino Médio como referência de aprofundamento para adultos e EJA.
- As aulas 16 a 21 retomam a progressão da Educação Infantil ao Ensino Médio. O [mapa de cada aula](nativo/referencias-bncc.json) associa o código da habilidade ao texto de referência.
- Os casos e as alternativas do [simulado](../../../aulas-interativas-tecnico/avaliacoes-adultas/computacao-{role}.txt) são autorais. A nota avalia a formação do adulto. Consulte os [critérios de acompanhamento](../../computacao/formacoes.md) para observar a prática.

""".rstrip() + "\n", encoding='utf-8', newline='\n')
    (out/'README.md').write_text(f"""# {title}

Formação para {audience.lower()}. [Abrir curso local](index.html) · [Leitura](leitura.md) · [Plano de aulas](nativo/modulos.md) · [Roteiros de voz](roteiros/falas.txt) · [Referências por aula](nativo/referencias-bncc.json) · [Fontes](fontes.md).

Aulas 1 a 15 utilizam as 30 experiências da Oficina do Bairro. Cada aula leva o conceito a um caso de mediação próprio deste público. As aulas 16 a 21 propõem oficinas de progressão escolar. A prática sem tela é opcional. O simulado contém dez casos inéditos. A nota pertence à formação do adulto.

A [orientação pedagógica](../../computacao/formacoes.md) explica o uso da BNCC. As gravações ainda estão pendentes. As duas partes de cada aula usam texto e prática verificável, sem exigir vídeos provisórios. A prévia oferece voz opcional do navegador. A versão local mantém progresso neste navegador e não emite certificado.
""", encoding='utf-8', newline='\n')
    render(out, dict(title=title, audience=audience, teacher=teacher, slug=slug, modules=modules,
                         lessons=edition, quiz=read(native/FINAL)['blocks'][1]['content']))
    return dict(profile='realizador-'+role, slug=slug,title=title,folder=native.relative_to(ROOT).as_posix(),
                audience='adult' if teacher else 'kids', learner=learner,
                distribution='escola' if teacher else 'familia', ageBand=None,lessons=[(native/f).relative_to(ROOT).as_posix() for f in files],
                videoParts=videos,videoState='planned-not-recorded')


if __name__ == '__main__':
    courses = [build('pais','responsaveis','Pensamento computacional em família','Pais e responsáveis',False),
           build('educadores','educadores','Ensinar pensamento computacional','Professores e educadores',True)]
    save(AULAS/'computacao/_producao/catalogo-nativo.json',
     dict(schemaVersion=1,namespace='informach.computacao',state='portable-source-registration-separate',
          courses=courses,libraries=[],tracks=[]))
