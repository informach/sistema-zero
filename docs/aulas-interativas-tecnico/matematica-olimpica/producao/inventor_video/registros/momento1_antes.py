"""Uso único (já aplicado em 22/12/2026): monta o corpo de CASO_ANTES_DO_INVENTOR (antes-do-inventor.ts) com o
momento 1 de antes das 19 aulas, tirado de nr1-aulas.ts e nr2-aulas.ts ANTES do caso próprio. Imprime o
corpo; a saída foi colada no arquivo novo. Rodar hoje não reproduz o resultado: os arquivos já mudaram.
"""
import re, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[6]
D = RAIZ / 'packages/core/src/activity-games/explorador'
nr1 = (D / 'nr1-aulas.ts').read_text(encoding='utf-8').split('\n')
nr2 = (D / 'nr2-aulas.ts').read_text(encoding='utf-8').split('\n')
TEMAS = {'TEMA_A': "'#7036a7'", 'TEMA_C': "'#0b7a54'", 'TEMA_E': "'#a51957'"}
def bloco_nr1(aula):
    i = nr1.index(f'  {aula}: [')
    assert nr1[i + 1] == '    {'
    j = nr1.index('    },', i)
    linhas = nr1[i + 1:j + 1]
    out = []
    for l in linhas:
        for k, v in TEMAS.items():
            l = re.sub(rf'\b{k}\b', v, l)
        l = re.sub(r"^(      rever: ).*,$", rf"\1rever({aula}),", l)
        out.append(l[2:])  # 4 -> 2 espaços
    return out
def m1_nr2(aula):
    i = next(k for k, l in enumerate(nr2) if l == f'  {aula}: par(')
    grupo = nr2[i + 1].strip().rstrip(',')
    base = nr2[i + 2].strip().rstrip(',')
    tema = nr2[i + 3].strip().rstrip(',')
    assert nr2[i + 4] == '    ['
    j = nr2.index('    ],', i + 4)
    corpo = nr2[i + 5:j]
    return grupo, base, tema, corpo
TEMA2 = {'TEMA_D': "'#b5470a'", 'TEMA_E': "'#a51957'", 'TEMA_F': "'#0b6e8a'", 'TEMA_G': "'#8a5a00'", 'TEMA_H': "'#3f3fb5'"}
saida = []
for aula in [1, 2, 3, 4, 9, 12, 17]:
    b = bloco_nr1(aula)
    b[0] = f'  {aula}: {{'
    b[-1] = '  },'
    saida += b
for aula in [14, 15, 19, 22, 23, 24, 25, 26, 29, 30, 31, 32]:
    grupo, base, tema, corpo = m1_nr2(aula)
    corpo = [re.sub(r'\bNB\b', 'NB', l) for l in corpo]
    saida.append(f'  {aula}: comPassoDoInventor(doConstrutor({grupo}, {base}), {TEMA2[tema]}, [')
    saida += corpo
    saida.append('  ]),')
print('\n'.join(saida))
