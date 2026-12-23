"""Uso único (22/12/2026, já aplicado): juntou as revisões de cada módulo (`REVIEW-m1.parcial.md` a `REVIEW-m6.parcial.md`,
escritas na pasta `producao-flat2d/` por quem fez cada módulo) no `REVIEW.md` do Arquiteto, entre os marcadores
`<!-- módulos … -->` e `<!-- fim dos módulos -->`, agrupadas por assunto (aula a aula, casos próprios, dicas e retornos,
mudanças de código, adequação à faixa, quem generaliza). Os parciais foram apagados depois. Rodar de novo não acha os
parciais e não faz nada.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/juntar_review.py
"""
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parents[5] / 'aulas-interativas' / 'arquiteto' / 'matematica-olimpica' / 'producao-flat2d'
FAIXAS = {1: '1 a 4', 2: '5 a 9', 3: '10 a 16', 4: '17 a 22', 5: '23 a 30', 6: '31 a 38'}
GRUPOS = [
    ('aulas', 'Aula a aula', r'aula a aula'),
    ('casos', 'Caso próprio do jogo, por módulo', r'caso'),
    ('dicas', 'Dicas, retornos e previsões corrigidos, por módulo', r'dicas'),
    ('codigo', 'Mudanças de código nas mecânicas', r'mudan'),
    ('faixa', 'O que o jogo pede acima ou abaixo do 8º e 9º anos, e como o vídeo prepara', r'acima ou abaixo'),
    ('quem', 'Quem tem a estratégia que generaliza e quem erra', r'generaliza'),
]
TROCAS = [
    (r'\s*\(o coordenador copia para o\s+core com o `rever_no_core.py`\)', ' (copiados para o core pelo `rever_no_core.py`)'),
    (r'\(o `rever_no_core.py` copia para o core; o teste confere quando a cópia existe\)', '(o `rever_no_core.py` copia para o core, e o teste do módulo confere a cópia)'),
    (r'\(pedidas pelo coordenador; nada muda para as outras faixas\)', '(nada muda para as outras faixas)'),
    (r'\(pedido do coordenador, para não deixar a pendência\)', '(para a aula ter caso próprio)'),
    (r'pedido do coordenador', 'pedido da revisão'),
]


def partes(texto):
    """{grupo: corpo} e a introdução (o texto antes do primeiro ##, sem a linha de parcial)."""
    blocos = re.split(r'^## ', texto, flags=re.M)
    intro = [l for l in blocos[0].splitlines()[1:] if l.strip()]
    intro = '\n'.join(l for l in intro if 'coordenador junta' not in l and 'Parcial da revisão' not in l)
    saida = {}
    for bloco in blocos[1:]:
        titulo, _, corpo = bloco.partition('\n')
        titulo = re.sub(r'^\d+\.\s*', '', titulo).lower()
        chave = next((k for k, _, padrao in GRUPOS if re.search(padrao, titulo)), None)
        if chave is None:
            raise SystemExit(f'seção sem grupo: {titulo!r}')
        saida[chave] = (saida.get(chave, '') + '\n' + corpo.strip()).strip()
    return intro.strip(), saida


def main():
    parciais = {n: PASTA / f'REVIEW-m{n}.parcial.md' for n in FAIXAS}
    if not all(p.exists() for p in parciais.values()):
        print('Os parciais não existem (já foram juntados).')
        return
    lidos = {n: partes(p.read_text(encoding='utf-8')) for n, p in parciais.items()}
    md = []
    for chave, titulo, _ in GRUPOS:
        corpos = [(n, lidos[n][1].get(chave)) for n in FAIXAS]
        if not any(c for _, c in corpos):
            continue
        md.append(f'## {titulo}\n')
        for n, corpo in corpos:
            if not corpo and not (chave == 'aulas' and lidos[n][0]):
                continue
            md.append(f'### Módulo {n} · aulas {FAIXAS[n]}\n')
            if chave == 'aulas' and lidos[n][0]:
                md.append(lidos[n][0] + '\n')
            if corpo:
                md.append(re.sub(r'^### ', '#### ', corpo, flags=re.M) + '\n')
    meio = '\n'.join(md)
    for de, para in TROCAS:
        meio = re.sub(de, para, meio)
    review = PASTA / 'REVIEW.md'
    texto = review.read_text(encoding='utf-8')
    m = re.search(r'(<!-- módulos[^\n]*-->\n)(.*?)(<!-- fim dos módulos -->)', texto, re.S)
    if not m:
        sys.exit('REVIEW.md sem os marcadores')
    review.write_text(texto[:m.end(1)] + '\n' + meio + '\n' + texto[m.start(3):], encoding='utf-8', newline='\n')
    for p in parciais.values():
        p.unlink()
    print('REVIEW.md com os 6 módulos; parciais apagados.')


if __name__ == '__main__':
    main()
