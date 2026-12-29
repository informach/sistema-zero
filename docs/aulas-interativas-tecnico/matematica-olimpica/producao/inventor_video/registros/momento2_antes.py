"""Uso único (já aplicado em 22/12/2026): copia para `antes-do-inventor.ts` (MOMENTO2_ANTES_DO_INVENTOR) o
momento 2 de antes das aulas 9, 12 e 17 (literais de `nr1-aulas.ts`) e das aulas do `nr2-aulas.ts` (o passo
do Inventor sobre o momento 2 do Construtor), antes de o momento 2 ganhar caso próprio.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/registros/momento2_antes.py
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[6]
D = RAIZ / 'packages/core/src/activity-games/explorador'
nr1 = (D / 'nr1-aulas.ts').read_text(encoding='utf-8').split('\n')
nr2 = (D / 'nr2-aulas.ts').read_text(encoding='utf-8').split('\n')
TEMAS = {'TEMA_A': "'#7036a7'", 'TEMA_C': "'#0b7a54'", 'TEMA_E': "'#a51957'",
         'TEMA_D': "'#b5470a'", 'TEMA_F': "'#0b6e8a'", 'TEMA_G': "'#8a5a00'", 'TEMA_H': "'#3f3fb5'"}


def m2_nr1(aula):
    i = nr1.index(f'  {aula}: [')
    j = nr1.index('    },', i)
    assert nr1[j + 1] == '    {'
    k = nr1.index('    },', j + 1)
    out = []
    for l in nr1[j + 1:k + 1]:
        for a, b in TEMAS.items():
            l = re.sub(rf'\b{a}\b', b, l)
        out.append(l[2:])
    out[0] = f'  {aula}: {{'
    out[-1] = '  },'
    txt = '\n'.join(out)
    return re.sub(r"\n    rever:(?:\n      )? ?'[^']*',", f'\n    rever: rever({aula}, 2),', txt, count=1)


def m2_nr2(aula):
    i = next(k for k, l in enumerate(nr2) if l == f'  {aula}: par(')
    grupo, base, tema = (nr2[i + n].strip().rstrip(',') for n in (1, 2, 3))
    j = nr2.index('    ],', i + 4)
    assert nr2[j + 1] == '    ['
    k = nr2.index('    ],', j + 1)
    corpo = '\n'.join(nr2[j + 2:k])
    return f'  {aula}: comPassoDoInventor(doConstrutor({grupo}, {base}, 2), {TEMAS[tema]}, [\n{corpo}\n  ]),'


blocos = [m2_nr1(a) for a in (9, 12, 17)] + [m2_nr2(a) for a in (14, 15, 19, 22, 23, 24, 25, 29, 30, 31, 32)]
p = D / 'antes-do-inventor.ts'
t = p.read_text(encoding='utf-8')
marca = 'export const MOMENTO2_ANTES_DO_INVENTOR: Readonly<Record<number, AulaFaiscaMomento>> = {\n'
assert t.count(marca) == 1
t = t.replace(marca, marca + '\n'.join(blocos) + '\n')
p.write_text(t, encoding='utf-8', newline='\n')
print('ok')
