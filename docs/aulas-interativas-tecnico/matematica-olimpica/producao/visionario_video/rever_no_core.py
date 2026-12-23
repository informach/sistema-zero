"""Copia o `rever` de cada aula da fonte dos vídeos do Visionário para o jogo do core (o "No vídeo:" do Faça você).

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/rever_no_core.py          (escreve)
    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/rever_no_core.py --check  (confere)

O "No vídeo:" precisa citar frases ditas nos clipes 1 e 2 da aula (o `checar.py` confere). Ele mora em dois
lugares: na fonte (`rever=(…, …)` de cada aula em `mN.py`) e no core, no mapa `REVER_DO_VISIONARIO` de
`packages/core/src/activity-games/explorador/rever-do-visionario.ts`, que o `aulas-visionario.ts` põe por cima dos
protótipos e o `faca-voce-visionario.ts` leva aos manifestos. Este script reescreve o mapa com o texto da fonte
e formata o arquivo com o Biome. O Realizador parte dos protótipos (`AULAS_VISIONARIO_BASE`) e continua com o
texto deles.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ROOT = AQUI.parents[4]
ALVO = ROOT / 'packages/core/src/activity-games/explorador/rever-do-visionario.ts'
sys.path.insert(0, str(AQUI.parent))
from visionario_video import VISIONARIO_VIDEO  # noqa: E402


def literal(texto):
    """O texto como literal de TypeScript, com aspas simples (ou duplas, se tiver apóstrofo)."""
    if "'" in texto and '"' not in texto:
        return '"' + texto.replace('\\', '\\\\') + '"'
    return "'" + texto.replace('\\', '\\\\').replace("'", "\\'") + "'"


def fonte():
    saida = {}
    for aula in sorted(VISIONARIO_VIDEO):
        rever = VISIONARIO_VIDEO[aula].get('rever')
        if not rever or len(rever) != 2:
            raise SystemExit(f'aula {aula}: a fonte não tem rever=(momento 1, momento 2)')
        saida[aula] = rever
    return saida


def main():
    conferir = '--check' in sys.argv
    revers = fonte()
    if conferir:
        codigo = ("import { AULAS_VISIONARIO } from './packages/core/src/activity-games/aulas-visionario';"
                  "console.log(JSON.stringify(Object.fromEntries(Object.entries(AULAS_VISIONARIO).map(([a, m]) => [a, m.map((x) => x.rever)]))))")
        saida = subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True)
        core = {int(a): r for a, r in json.loads(saida.stdout).items()}
        diferentes = [a for a in range(1, 43) if a not in revers or list(revers[a]) != core.get(a)]
        if diferentes:
            print('O "No vídeo:" do core é diferente da fonte (ou a fonte não tem a aula) nas aulas', diferentes, '(rode sem --check).')
            sys.exit(1)
        print('O "No vídeo:" das 42 aulas do core é o da fonte.')
        return
    atual = ALVO.read_text(encoding='utf-8')
    m = re.search(r'(export const REVER_DO_VISIONARIO: Readonly<Record<number, readonly \[string, string\]>> =\s*\{)(.*?)(\}\n)', atual, re.S)
    if not m:
        raise SystemExit('rever-do-visionario.ts: não achei o mapa REVER_DO_VISIONARIO')
    corpo = ''.join(f'\n  {a}: [{literal(r[0])}, {literal(r[1])}],' for a, r in revers.items()) + '\n'
    novo = atual[:m.start(2)] + corpo + atual[m.end(2):]
    if novo != atual:
        ALVO.write_text(novo, encoding='utf-8', newline='\n')
        subprocess.run(['bunx', 'biome', 'format', '--write', str(ALVO.relative_to(ROOT))], cwd=ROOT, check=True, shell=os.name == 'nt')
    print(f'{len(revers)} aulas no REVER_DO_VISIONARIO.')


if __name__ == '__main__':
    main()
