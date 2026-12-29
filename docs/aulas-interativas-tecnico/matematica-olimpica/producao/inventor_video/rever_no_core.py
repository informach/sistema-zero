"""Copia o `rever` de cada aula da fonte dos vídeos do Inventor para o jogo do core (o "No vídeo:" do Faça você).

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/rever_no_core.py          (escreve)
    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/rever_no_core.py --check  (confere)

O "No vídeo:" precisa citar frases ditas nos clipes 1 e 2 da aula (o `checar.py` confere). Ele mora em dois
lugares: na fonte (`rever=(…, …)` de cada aula em `mN.py`) e no core, de onde o `faca-voce-inventor.ts` o leva
aos manifestos. Este script deixa o core igual à fonte:
- `nr1-aulas.ts`, `n1-aulas.ts`, `n2-aulas.ts` e `n3-aulas.ts` têm o `rever` em cada momento, na ordem das
  aulas e dos momentos: o script troca o texto de cada um;
- `nr2-aulas.ts` tem o mapa `REVER_DO_INVENTOR_NR2`, pela aula do Inventor: o script reescreve o mapa.
O Arquiteto e o Realizador, que partem destes momentos, continuam com o texto de antes
(`rever-antes-do-inventor.ts`), que este script não toca. Depois de escrever, formata os arquivos com o Biome.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ROOT = AQUI.parents[4]
CORE = ROOT / 'packages/core/src/activity-games/explorador'
sys.path.insert(0, str(AQUI.parent))
from inventor_video import INVENTOR_VIDEO  # noqa: E402

# Os arquivos com o `rever` em cada momento e as aulas do Inventor de cada um, na ordem do arquivo.
LITERAIS = {
    'nr1-aulas.ts': [1, 2, 3, 4, 9, 11, 12, 17, 20],
    'n1-aulas.ts': [5, 6, 7, 8, 21],
    'n2-aulas.ts': [10, 13, 16],
    'n3-aulas.ts': [18, 27, 28],
}
MAPA = ('nr2-aulas.ts', [14, 15, 19, 22, 23, 24, 25, 26, 29, 30, 31, 32])
CADEIA = r"(?:'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\")"


def literal(texto):
    """O texto como literal de TypeScript, com aspas simples (ou duplas, se tiver apóstrofo)."""
    if "'" in texto and '"' not in texto:
        return '"' + texto.replace('\\', '\\\\') + '"'
    return "'" + texto.replace('\\', '\\\\').replace("'", "\\'") + "'"


def fonte(aula):
    rever = INVENTOR_VIDEO.get(aula, {}).get('rever')
    if not rever or len(rever) != 2:
        raise SystemExit(f'aula {aula}: a fonte não tem rever=(momento 1, momento 2)')
    return rever


def com_literais(texto, aulas):
    achados = list(re.finditer(r'(rever:\s*)(' + CADEIA + ')', texto))
    if len(achados) != 2 * len(aulas):
        raise SystemExit(f'esperava {2 * len(aulas)} rever, achei {len(achados)}')
    novos = [r for a in aulas for r in fonte(a)]
    partes, fim = [], 0
    for m, novo in zip(achados, novos):
        partes += [texto[fim:m.start(2)], literal(novo)]
        fim = m.end(2)
    return ''.join(partes) + texto[fim:]


def com_mapa(texto, aulas):
    m = re.search(r'(export const REVER_DO_INVENTOR_NR2: Readonly<Record<number, readonly \[string, string\]>> =\s*\{)(.*?)(\n\}\n)', texto, re.S)
    if not m:
        raise SystemExit('nr2-aulas.ts: não achei o mapa REVER_DO_INVENTOR_NR2')
    corpo = ''.join(f'\n  {a}: [{literal(fonte(a)[0])}, {literal(fonte(a)[1])}],' for a in aulas)
    return texto[:m.start(2)] + corpo + texto[m.end(2):]


def main():
    conferir = '--check' in sys.argv
    mudados = []
    alvos = [(nome, lambda t, a=aulas: com_literais(t, a)) for nome, aulas in LITERAIS.items()]
    alvos.append((MAPA[0], lambda t: com_mapa(t, MAPA[1])))
    for nome, trocar in alvos:
        caminho = CORE / nome
        atual = caminho.read_text(encoding='utf-8')
        novo = trocar(atual)
        if novo != atual:
            mudados.append(caminho)
            if not conferir:
                caminho.write_text(novo, encoding='utf-8', newline='\n')
    if conferir:
        # Compara o texto, não a formatação: o Biome pode quebrar a linha de outro jeito.
        codigo = ("import { AULAS_INVENTOR } from './packages/core/src/activity-games/aulas-inventor';"
                  "console.log(JSON.stringify(Object.fromEntries(Object.entries(AULAS_INVENTOR).map(([a, m]) => [a, m.map((x) => x.rever)]))))")
        saida = subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True)
        core = {int(a): r for a, r in json.loads(saida.stdout).items()}
        diferentes = [a for a in sorted(INVENTOR_VIDEO) if list(INVENTOR_VIDEO[a]['rever']) != core.get(a)]
        if diferentes:
            print('O "No vídeo:" do core é diferente da fonte nas aulas', diferentes, '(rode sem --check).')
            sys.exit(1)
        print('O "No vídeo:" das 32 aulas do core é o da fonte.')
        return
    if mudados:
        subprocess.run(['bunx', 'biome', 'format', '--write', *[str(p.relative_to(ROOT)) for p in mudados]], cwd=ROOT, check=True, shell=os.name == 'nt')
    print('Atualizados:', ', '.join(p.name for p in mudados) or 'nenhum')


if __name__ == '__main__':
    main()
