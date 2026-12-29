"""Distribui apenas esta entrega pelos públicos, sem tocar nos demais cursos."""
from pathlib import Path
import json,re,shutil,os,html
from urllib.parse import urlsplit,urlunsplit,unquote,quote
from projeto import BASE
from projeto import REPO
ROOT=REPO/'docs/aulas-interativas'
COMMON=REPO/'docs/aulas-interativas-tecnico/educacao-financeira'
TARGETS={b:ROOT/b/'educacao-financeira' for b in ['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']}
TARGETS.update({'realizador-responsaveis':ROOT/'pais/educacao-financeira','realizador-educadores':ROOT/'professores/educacao-financeira'})

def generate():
    mapping={}
    def add(src,dst):
        src=Path(src);dst=Path(dst)
        assert dst.resolve().is_relative_to((REPO/'docs').resolve())
        if src.is_file():mapping[src.resolve()]=dst.resolve()
    for name in ['COMECE-AQUI.html','README.md']:
        add(BASE/name,COMMON/('index.html' if name.endswith('.html') else name))
    for f in BASE.glob('0[0-9]-*'):
        if f.suffix in ['.md','.html']:add(f,COMMON/'orientacoes'/f.name)
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))+json.loads((BASE/'autoria/cursos-realizador-papeis.json').read_text(encoding='utf-8'))
    for c in courses:
        band=c['profile'];dst=TARGETS[band];source=BASE/'cursos'/band
        add(source/'curso.json',dst/'roteiros/curso.json')
        add(source/'producao.md',dst/'roteiros/README-producao.md')
        add(source/'atividades-de-formacao.json',dst.parent/'bibliotecas/educacao-financeira/atividades-de-formacao.json')
        for f in source.iterdir():
            if f.name.endswith(('.roteiro.md','.roteiro.html','.elevenlabs.txt','.edicao.json')):add(f,dst/'roteiros'/f.name)
        train=BASE/'treinamento'/band
        for f in train.iterdir():
            if f.is_file():add(f,dst/'index.html' if f.name=='percurso.html' else dst.parent/'bibliotecas/educacao-financeira'/f.name)
        name=next(x['name'] for x in json.loads((BASE/'autoria/manifesto-visual.json').read_text(encoding='utf-8')) if x['profile']==band)
        add(BASE/'apostilas'/f'{band}.html',dst/'apostila.html')
        add(BASE/'apostilas'/f'{band}-conteudo.json',dst/'materiais/apostila-conteudo.json')
        add(BASE/'apostilas'/f'{band}-apoio-adulto.md',dst/'mediacao/apoio-adulto.md')
        add(BASE/'pdf'/f'Apostila-Educacao-Financeira-{name}.pdf',dst/'apostila.pdf')
        add(BASE/'documentos'/f'Apostila-Educacao-Financeira-{name}.docx',dst/'apostila.docx')
        add(BASE/'autoria/visual-final'/band/'capa-arte.png',dst/'nativo/capa-do-curso.png')
        for stem,rename in [(band+'-simulado','simulado'),(band+'-correcao','correcao'),(band, 'simulado')]:
            for ext in ['.json','.html','.md']:add(BASE/'avaliacoes'/(stem+ext),dst/'avaliacao'/(rename+ext))
    for f in (BASE/'avaliacoes').glob('faisca-desafio.*'):add(f,TARGETS['faisca']/'avaliacao'/('desafio-final'+f.suffix))
    add(BASE/'avaliacoes/encaminhamento-realizador.json',TARGETS['realizador']/'avaliacao/configuracao.json')
    for folder in ['experiencias','ilustracoes','planejamento-bibliotecas','audio-zappy']:
        for f in (BASE/folder).glob('*'):
            if f.is_file():add(f,COMMON/folder/f.name)
    for name in ['inventario.json','mapa-questoes.json','cobertura-autoral.json']:
        add(BASE/'pesquisa'/name,COMMON/'pesquisa'/name)
    for f in (BASE/'documentos').glob('Equipe-*.docx'):add(f,COMMON/'orientacoes'/f.name)
    for f in (BASE/'autoria').glob('*.py'):add(f,COMMON/'_producao/fontes-editoriais'/f.name)
    for f in (BASE/'autoria').glob('*.ps1'):add(f,COMMON/'_producao/fontes-editoriais'/f.name)
    for name in ['design-repositorio.json','cursos-compilados.json','cursos-realizador-papeis.json','verificacao-final.json','contratos-didaticos.json','qa-documentos.json','qa-html-direto.json','qa-coerencia-visual.json']:
        add(BASE/'autoria'/name,COMMON/'_producao'/name)
    for f in (BASE/'autoria/fontes').glob('*.txt'):add(f,COMMON/'_producao/fontes'/f.name)
    for f in (BASE/'autoria/fontes').glob('*.ttf'):add(f,COMMON/'_producao/fontes'/f.name)
    add(BASE/'autoria/visual-final/relatorio.json',COMMON/'_producao/revisao-visual.json')
    add(BASE/'autoria/qa-portal/relatorio.json',COMMON/'_producao/qa-portal.json')
    def resolve_ref(value,src,dst):
        value=html.unescape(value);parts=urlsplit(value)
        if parts.scheme and parts.scheme!='file' or not parts.path:return value
        file_path=unquote(parts.path)
        if os.name=='nt' and re.match(r'^/[A-Za-z]:/',file_path):file_path=file_path[1:]
        target=(Path(file_path).resolve() if parts.scheme=='file' else (src.parent/file_path).resolve())
        if target in mapping:
            relative=Path(os.path.relpath(mapping[target],dst.parent)).as_posix()
            return urlunsplit(('', '',quote(relative,safe='/.:#?=-&'),parts.query,parts.fragment))
        return value
    for src,dst in mapping.items():
        dst.parent.mkdir(parents=True,exist_ok=True)
        if src.suffix=='.html':
            text=src.read_text(encoding='utf-8')
            text=re.sub(r'\b(href|src)="([^"]+)"',lambda m:m[1]+'="'+html.escape(resolve_ref(m[2],src,dst),quote=True)+'"',text)
            dst.write_text(text,encoding='utf-8')
        elif src.suffix=='.md':
            text=src.read_text(encoding='utf-8');text=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:'['+m[1]+']('+resolve_ref(m[2],src,dst)+')',text)
            dst.write_text(text,encoding='utf-8')
        elif src.suffix=='.json':
            data=json.loads(src.read_text(encoding='utf-8'))
            def walk(v):
                if isinstance(v,dict):return {k:walk(x) for k,x in v.items()}
                if isinstance(v,list):return [walk(x) for x in v]
                if isinstance(v,str) and (v.startswith('../') or v.startswith('./')):return resolve_ref(v,src,dst)
                return v
            dst.write_text(json.dumps(walk(data),ensure_ascii=False,indent=2),encoding='utf-8')
        else:shutil.copy2(src,dst)
    # README próprio de cada público: a transcrição é fonte de produção, nunca aula do aluno.
    for c in courses:
        band=c['profile'];dst=TARGETS[band];n=len(c['lessons']);common=bool(c.get('foundationModule'))
        rel=Path(os.path.relpath(COMMON,dst)).as_posix()
        readme=f'# {c["name"]}\n\nCurso em vídeo com apostila ilustrada opcional. Os roteiros são arquivos da equipe; não são aulas obrigatórias em texto.\n\n- [Abrir o percurso](index.html).\n- [Apostila PDF](apostila.pdf).\n- [Apostila Word editável](apostila.docx).\n- [Orientações de produção](roteiros/README-producao.md).\n- [Pesquisa e projeto comum]({rel}/index.html).\n\n'
        readme+=(f'{n} aulas próprias, mais as 14 aulas financeiras comuns ao público adulto.\n\n' if common else f'{n} aulas e '+str(sum(len(l['parts']) for l in c['lessons']))+' partes, com fala integral para gravação.\n\n')
        if band=='realizador':readme+='Público: aluno de 18 a 24 anos. Preparação única até o Ensino Médio, sem seleção de série; bibliotecas básica, intermediária e avançada.\n\n'
        readme+='Apresentação dos vídeos: '+('Helena, em flat 2D; storyboards em [producao-flat2d](producao-flat2d/README.md); gravação pendente.' if c.get('presenterAvatar')=='Helena' else 'Helena ou Júlio, a definir; gravação pendente.')+' Nas atividades nativas, Zappy usa o controle Ouvir da plataforma. Os protótipos locais usam a voz do navegador. Os lotes editoriais de ElevenLabs não indicam MP3 já produzidos e escutados. Consulte o [estado da revisão e da integração]('+rel+'/revisao/REVISAO-COMPLETA.md).\n'
        (dst/'README.md').write_text(readme,encoding='utf-8')
    (ROOT/'professores/README.md').write_text('# Cursos para professores e educadores\n\n- [Educação financeira](educacao-financeira/README.md).\n',encoding='utf-8')
    # REPRODUCAO.md é o contrato operacional mantido no repositório; não sobrescrever.
    readme=(COMMON/'README.md').read_text(encoding='utf-8').replace('COMECE-AQUI.html','index.html')
    readme=readme.split('\n\n## Pastas dos cursos')[0]+'\n\n## Pastas dos cursos\n\n'
    for c in courses:
        relative=Path(os.path.relpath(TARGETS[c['profile']]/'README.md',COMMON)).as_posix()
        readme+='- ['+c['name']+']('+relative+').\n'
    (COMMON/'README.md').write_text(readme,encoding='utf-8')
    record=dict(root=str(ROOT),central=str(COMMON),courses={k:str(v) for k,v in TARGETS.items()},files=len(mapping),mapping={str(k):str(v) for k,v in mapping.items()})
    (BASE/'autoria/distribuicao-repositorio.json').write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Distribuídos',len(mapping),'arquivos; públicos:',', '.join(TARGETS))

if __name__=='__main__':generate()
