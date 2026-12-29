"""Formatação do pacote e atualização da prova matemática sobre os bytes finais."""
import json, subprocess, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[4]
COMMON=ROOT/'docs/aulas-interativas-tecnico/matematica-olimpica'

def main():
    catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf8'))
    folders=['docs/aulas-interativas-tecnico/matematica-olimpica']+[c['pasta'] for c in catalog]
    subprocess.run(['bunx','biome','check','--write','--diagnostic-level=error','--max-diagnostics=20',*folders],cwd=ROOT,check=True)
    subprocess.run([sys.executable,str(COMMON/'producao/conferir-editorial.py')],cwd=ROOT,check=True)
    subprocess.run(['bunx','biome','format','--write',str(COMMON/'pesquisa/verificacao-editorial.json')],cwd=ROOT,check=True)

if __name__=='__main__':main()
