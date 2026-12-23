"""Confere travessões nas fontes e no texto dos apoios entregues, preservando sinais matemáticos."""
from pathlib import Path
import json
import subprocess
from zipfile import ZipFile
import fitz

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'


def main():
    catalog = json.loads((COMMON / 'catalogo-cursos.json').read_text(encoding='utf-8'))
    folders = [str(COMMON)] + [str(ROOT / c['pasta']) for c in catalog]
    files = subprocess.check_output(['rg', '--files', *folders], cwd=ROOT, text=True, encoding='utf-8').splitlines()
    errors = []
    checked = dict(sources=0, pdfs=0, pdfPages=0, words=0)
    for filename in files:
        path = Path(filename)
        if path.suffix in ('.md', '.json', '.html', '.txt', '.svg', '.ts', '.py', '.mjs'):
            text = path.read_text(encoding='utf-8')
            checked['sources'] += 1
        elif path.suffix == '.pdf':
            with fitz.open(path) as document:
                text = '\n'.join(page.get_text() for page in document)
                checked['pdfPages'] += len(document)
            checked['pdfs'] += 1
        elif path.suffix == '.docx':
            with ZipFile(path) as document:
                text = '\n'.join(document.read(name).decode('utf-8') for name in document.namelist() if name.startswith('word/') and name.endswith('.xml'))
            checked['words'] += 1
        else:
            continue
        if any(mark in text for mark in (chr(0x2014), chr(0x2015))):
            errors.append(path.relative_to(ROOT).as_posix())
    report = dict(checked=checked, emDashFiles=errors, limits='A busca confere caracteres no texto. Naturalidade, clareza e adequação à faixa exigem leitura editorial. Sinais de menos e intervalos numéricos foram preservados.')
    (COMMON / 'pesquisa/verificacao-linguagem.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(json.dumps(report, ensure_ascii=False))
    assert not errors, 'Rever os arquivos indicados antes de entregar.'


if __name__ == '__main__':
    main()
