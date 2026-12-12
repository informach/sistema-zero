"""Aplica decisões editoriais e confere pontuação nos arquivos e documentos finais.

A conferência automática encontra pontuação e frases já revisadas. O tom de conversa
e a adequação à faixa continuam sendo decisões editoriais, não uma nota automática.
"""
import argparse
import json
import re
import zipfile
from pathlib import Path
from projeto import REPO, BASE, COMMON, TARGETS

REWRITES = {
    'Não existe uma resposta universal de que qualquer dívida seja boa ou ruim.':
        'Para entender uma dívida, vamos olhar o motivo, o custo e o prazo.',
    'A comparação precisa usar alternativas possíveis: preço, entrada, datas, número de parcelas e custo completo.':
        'Para comparar as propostas, vamos conferir o preço, a entrada, as datas, o número de parcelas e o custo completo.',
    'Uma questão pode simplificar esses dados; vamos respeitar suas hipóteses.':
        'Na prova, vamos fazer a conta com as condições que o enunciado informa.',
    'Ter rendimento nominal positivo, sozinho, não demonstra ganho real.':
        'O saldo pode crescer e ainda comprar menos. Por isso, precisamos comparar o rendimento com a inflação.',
    'Não é preciso demonstrar renda ou expor o orçamento pessoal para participar destas aulas.':
        'Aqui, você pode estudar com as situações inventadas do curso, sem contar quanto ganha ou como organiza o seu dinheiro.',
}
TEXT_EXTENSIONS = {'.md', '.html', '.json', '.txt', '.py', '.ts', '.mjs', '.ps1'}
DASHES = (chr(0x2014), chr(0x2013))

def rewrite(text):
    for old, new in REWRITES.items():
        text = text.replace(old, new)
    # A expressão lê a pontuação do documento oficial, sem reproduzi-la na prosa.
    text = text.replace('[' + DASHES[1] + '-]', r'[\u2013-]')
    text = text.replace(' ' + DASHES[0] + ' ', ': ')
    text = text.replace(DASHES[0], 'Não se aplica')
    text = text.replace(DASHES[1], ' a ')
    return text

def text_of(path):
    if path.suffix == '.pdf':
        import pymupdf as fitz
        with fitz.open(path) as document:
            return '\n'.join(page.get_text() for page in document)
    if path.suffix == '.docx':
        from xml.etree import ElementTree as ET
        with zipfile.ZipFile(path) as document:
            return '\n'.join(''.join(ET.fromstring(document.read(name)).itertext())
                for name in document.namelist() if name.startswith('word/') and name.endswith('.xml'))
    if path.suffix == '.json':
        value = json.loads(path.read_text(encoding='utf-8-sig'))
        def strings(item):
            if isinstance(item, str): yield item
            elif isinstance(item, list):
                for child in item: yield from strings(child)
            elif isinstance(item, dict):
                for child in item.values(): yield from strings(child)
        return '\n'.join(strings(value))
    return path.read_text(encoding='utf-8-sig')

def run(apply=False, build=False):
    roots = [BASE] if build else [COMMON, *TARGETS.values()]
    files = sorted({p for root in roots for p in root.rglob('*') if p.is_file()
                    and '__pycache__' not in p.parts
                    and p.suffix in TEXT_EXTENSIONS | {'.pdf', '.docx'}})
    changed = []
    issues = []
    for path in files:
        if path.name == Path(__file__).name: continue
        if apply:
            if path.suffix not in TEXT_EXTENSIONS: continue
            original = path.read_text(encoding='utf-8-sig')
            revised = rewrite(original)
            if revised != original:
                path.write_text(revised, encoding='utf-8')
                changed.append(path.relative_to(REPO).as_posix())
        else:
            # Python contém apenas a expressão de leitura da fonte oficial.
            # Os textos que o aluno ou a equipe leem são conferidos nos derivados.
            if path.suffix in {'.py', '.ts', '.mjs', '.ps1'}: continue
            text = text_of(path)
            if any(dash in text for dash in DASHES):
                issues.append(dict(file=path.relative_to(REPO).as_posix(),reason='pontuação não permitida'))
    result = dict(mode='apply' if apply else 'check',scope='build' if build else 'repository',
                  files=len(files),changed=changed,issues=issues,
                  limitation='Ausência de travessões não comprova linguagem humanizada. A revisão considera fala, contexto, exemplos e perfil pedagógico.')
    if not apply:
        destination = BASE/'autoria/qa-linguagem.json' if build else COMMON/'_producao/qa-linguagem.json'
        destination.parent.mkdir(parents=True,exist_ok=True)
        destination.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result,ensure_ascii=True))
    if issues: raise SystemExit(1)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply',action='store_true')
    parser.add_argument('--build',action='store_true')
    args = parser.parse_args()
    run(args.apply,args.build)
