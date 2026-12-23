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
# A camada da família da formação de responsáveis (orientação por idade, situação para discutir, pista, proposta
# sem tela e os dois vídeos próprios de cada aula). Fonte: pais/computacao/producao-flat2d/gerador/.
FAMILIA = AULAS / 'pais/computacao/producao-flat2d/familia.json'
# A camada da sala de aula da formação de educadores (orientação por faixa da turma, situação para discutir, pista,
# proposta sem tela e os dois vídeos próprios de cada aula). Fonte: professores/computacao/producao-flat2d/gerador/.
EDUCADORES = AULAS / 'professores/computacao/producao-flat2d/educadores.json'
# Clipes da Computação do Realizador que as duas formações reaproveitam, sem mudança, na primeira parte.
REALIZADOR_CENAS = AULAS / 'realizador/computacao/producao-flat2d/cenas.json'


def rows(name):
    return [line.split('|') for line in (HERE / (name + '.txt')).read_text(encoding='utf-8').splitlines()]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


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
    html = (HERE / 'experiencia.html').read_text(encoding='utf-8').replace('__DATA__', dump(data))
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
    labs = rows('oficinas')
    layer = read(EDUCADORES if teacher else FAMILIA)
    lessons = [layer[str(i)] for i in range(1, 22)]
    hints, cases = [x['pista'] for x in lessons], [x['caso'] for x in lessons]
    intros = [x['sala' if teacher else 'familia'] for x in lessons]
    reused = {c['clipe']: c['titulo'] for c in read(REALIZADOR_CENAS)['clipes']}
    assert len(hints) == 21 and len(cases) == 21 and len(labs) == 6 and len(intros) == 21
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
            guidance = intros[i-1]
            goal = src['sections'][0]['objective']
            band = 'Oficina do Bairro'
        else:
            lab = labs[i-16]
            assert len(lab) == 19
            band, stage, code, topic, concept, scene, prompt = lab[:7]
            source = (AULAS / band.lower().replace('í','i').replace('á','a') / 'computacao/roteiros/BNCC.md').read_text(encoding='utf-8')
            text = re.search('## '+code+r'[^\n]*\n\n([^\n]+)', source)[1]
            refs = [dict(code=code, text=text)]
            if i == 16:
                refs.append(dict(code='EF01CO02',text=re.search(r'## EF01CO02[^\n]*\n\n([^\n]+)', source)[1]))
                stage += ' e 1º ano'
            band += ' · ' + stage
            guidance = intros[i-1]
            first = experience(topic, prompt, scene.replace(' / ','\n'),
                               [[lab[j], lab[j+2], lab[j+4]] for j in (7,8)], lab[13:18], i, lab[18])
            goal = text
        references[lesson] = refs
        codes = ', '.join(ref['code'] for ref in refs)
        second = experience(name, scenario, '', [[row[j],row[j+1],''] for j in (2,4,6)],
                            row[8:13], 100*teacher+i+50, hints[i-1])
        # O "Em família" (responsáveis) e o "Na sala de aula" (educadores) têm um parágrafo por idade nas aulas 1
        # a 15, e cada aula tem dois vídeos próprios, gravados a partir de familia.json ou de educadores.json; as
        # aulas 1 a 15 reaproveitam ainda, na primeira parte, os dois vídeos da Computação do Realizador.
        paragraphs = list(guidance)
        guidance = ' '.join(paragraphs)
        own = lessons[i-1]['clipes']
        if i <= 15:
            for p in (1, 2):
                clip = f'computacao-realizador-a{i:02}-p{p:02}'
                videos.append(dict(lessonSlug=lesson, sectionKey='parte-1', videoKey=f'realizador-{p}', partKey=clip,
                                   title=reused[clip], topic=band, reusedFrom='computacao-realizador'))
        ages = ('turma-5-a-10', 'turma-11-a-17') if teacher else ('familia-5-a-10', 'familia-11-a-17')
        for p, clip in enumerate(own, 1):
            videos.append(dict(lessonSlug=lesson, sectionKey='parte-2' if i <= 15 or p == 2 else 'parte-1',
                               videoKey=ages[p-1] if i <= 15 else f'video-{p}',
                               partKey=clip['clipe'], title=clip['titulo'], topic=band))
            scripts.append(f"[{clip['clipe']}]\n{clip['fala']}")
        blocks, sections = [], []
        for j, (heading, aim) in enumerate([(topic, goal), (label + ' · ' + name, action)], 1):
            # Até a gravação, a parte pode ser concluída inteiramente pela prática.
            text_key = f'leitura-{j}'
            practice = 'faca-voce' if j == 1 else 'mediacao'
            copy = concept if j == 1 else '\n\n'.join(paragraphs)
            blocks.extend([
                dict(key=text_key, content=dict(kind='rich_text', markdown=copy)),
                dict(key=practice, content=first if j == 1 else second),
            ])
            block_keys = [text_key, practice]
            if j == 2:
                reflection = ('Que hipótese a turma testou? O que mudou na segunda tentativa? '
                              'Registre a evidência, o apoio usado e o próximo teste.' if teacher else
                              'O que a criança ou o adolescente tentou sozinho? Qual pista ajudou? '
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
                        *paragraphs, '**Situação para discutir**', scenario, '**Sem tela**', action])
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
- Os casos e as alternativas do [simulado](../../../aulas-interativas-tecnico/avaliacoes-adultas/computacao-{role}.txt) são autorais. A nota avalia a formação do adulto. Consulte os [critérios de acompanhamento](../../../aulas-interativas-tecnico/computacao/formacoes.md) para observar a prática.

""".rstrip() + "\n", encoding='utf-8', newline='\n')
    videos_md = ("""Cada aula tem duas partes. Nas aulas 1 a 15, a primeira parte reaproveita, sem mudança, os dois vídeos e o Faça você da [Computação do Realizador](../../realizador/computacao/producao-flat2d/README.md): a pessoa entende a ideia na própria vida. A segunda parte é desta formação: um vídeo com a Debinha, para quem acompanha crianças de 5 a 10 anos, e um com o Dedé, para quem convive com adolescentes de 11 a 17, a orientação por idade, uma situação para discutir e uma proposta sem tela. Nas aulas 16 a 21, os dois vídeos são desta formação, um para a ideia da faixa e outro para o apoio. A produção em flat 2D (storyboards, `cenas.json`, review e conferência) está em [producao-flat2d](producao-flat2d/README.md); as vozes, em [vozes](vozes/).

A [orientação pedagógica](../../../aulas-interativas-tecnico/computacao/formacoes.md) explica o uso da BNCC. As gravações ainda estão pendentes, e as duas partes de cada aula se concluem pela prática, sem exigir vídeos provisórios. A prévia oferece voz opcional do navegador. A versão local mantém progresso neste navegador e não emite certificado.""" if not teacher else
                 """Cada aula tem duas partes. Nas aulas 1 a 15, a primeira parte reaproveita, sem mudança, os dois vídeos e o Faça você da [Computação do Realizador](../../realizador/computacao/producao-flat2d/README.md), com a Helena: quem ensina entende a ideia na própria vida antes de levá-la para a turma. A segunda parte é desta formação, com o Júlio, professor de computação: um vídeo com uma turma de 5 a 10 anos e um com uma turma de 11 a 17, o texto Na sala de aula (o gesto, o erro comum da turma, a pergunta, a evidência e a habilidade da BNCC Computação da turma), uma situação para discutir e uma proposta sem tela. Nas aulas 16 a 21, os dois vídeos são desta formação, um para a ideia da faixa da turma e outro para a mediação. A produção em flat 2D (storyboards, `cenas.json`, review e conferência) está em [producao-flat2d](producao-flat2d/README.md); as vozes, em [vozes](vozes/).

A [orientação pedagógica](../../../aulas-interativas-tecnico/computacao/formacoes.md) explica o uso da BNCC. As gravações ainda estão pendentes, e as duas partes de cada aula se concluem pela prática, sem exigir vídeos provisórios. A prévia oferece voz opcional do navegador. A versão local mantém progresso neste navegador e não emite certificado.""")
    (out/'README.md').write_text(f"""# {title}

Formação para {audience.lower()}. [Abrir curso local](index.html) · [Leitura](leitura.md) · [Plano de aulas](nativo/modulos.md) · [Roteiros de voz](roteiros/falas.txt) · [Referências por aula](nativo/referencias-bncc.json) · [Fontes](fontes.md).

Aulas 1 a 15 utilizam as 30 experiências da Oficina do Bairro. Cada aula leva o conceito a um caso de mediação próprio deste público. As aulas 16 a 21 propõem oficinas de progressão escolar. A prática sem tela é opcional. O simulado contém dez casos inéditos. A nota pertence à formação do adulto.

{videos_md}
""", encoding='utf-8', newline='\n')
    render(out, dict(title=title, audience=audience, teacher=teacher, slug=slug, modules=modules,
                         lessons=edition, quiz=read(native/FINAL)['blocks'][1]['content']))
    return dict(profile='realizador-'+role, slug=slug,title=title,folder=native.relative_to(ROOT).as_posix(),
                audience='adult' if teacher else 'kids', learner=learner,
                distribution='escola' if teacher else 'familia', ageBand=None,lessons=[(native/f).relative_to(ROOT).as_posix() for f in files],
                videoParts=videos,videoState='planned-not-recorded')


if __name__ == '__main__':
    courses = [build('pais','responsaveis','Pensamento computacional em família','Quem acompanha crianças e adolescentes',False),
           build('professores','educadores','Ensinar pensamento computacional','Professores e educadores',True)]
    save(ROOT/'docs/aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json',
     dict(schemaVersion=1,namespace='informach.computacao',state='portable-source-registration-separate',
          courses=courses,libraries=[],tracks=[]))
