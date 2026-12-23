"""Uso único (22/12/2026): juntou as revisões de cada módulo (`REVIEW-m1.parcial.md` a `REVIEW-m11.parcial.md`,
escritas na pasta `producao-flat2d/` por quem fez cada módulo) no `REVIEW.md` do Realizador, entre os marcadores
`<!-- módulos … -->` e `<!-- fim dos módulos -->`, agrupadas por assunto (aula a aula, casos próprios, dicas e retornos,
mudanças de código, adequação ao público adulto, quem generaliza, o Zappy e as vozes, pendências), e as linhas da tabela dos
`ALINHAMENTO-mN.parcial.md` no `ALINHAMENTO.md`, entre os marcadores `<!-- aulas -->` e `<!-- fim das aulas -->`
(as notas de cada parcial vão para a seção "Notas dos módulos"). Os parciais foram apagados depois. Rodar de novo não
acha os parciais e não faz nada.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/juntar_review.py
"""
import re
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parents[5] / 'aulas-interativas' / 'realizador' / 'matematica-olimpica' / 'producao-flat2d'
FAIXAS = {1: '1 a 6', 2: '7 a 12', 3: '13 a 18', 4: '19 a 24', 5: '25 a 30', 6: '31 a 36', 7: '37 a 42', 8: '43 a 47',
          9: '48 a 54', 10: '55 a 61', 11: '62 a 68'}
GRUPOS = [
    ('aulas', 'Aula a aula', r'aula a aula'),
    ('casos', 'Caso próprio do jogo, por módulo', r'caso'),
    ('dicas', 'Dicas, retornos, previsões e situações corrigidos, por módulo', r'dicas|retornos'),
    ('codigo', 'Mudanças de código nas mecânicas', r'mudan'),
    ('faixa', 'Para quem a aula serve e como o vídeo leva a ideia a um adulto', r'para quem|serve|adulto|infantil|acima ou abaixo'),
    ('quem', 'Quem tem o método que generaliza, quem erra, o Zappy e as vozes', r'generaliza|zappy|vozes|quem fala|personagens'),
    ('pendente', 'O que cada módulo deixou para conferir', r'pendente|deixou'),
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
    # O alinhamento: as linhas da tabela de cada parcial e as notas.
    alinhamento = PASTA / 'ALINHAMENTO.md'
    linhas, notas = [], []
    for n in FAIXAS:
        texto_a = (PASTA / f'ALINHAMENTO-m{n}.parcial.md').read_text(encoding='utf-8')
        linhas += [l for l in texto_a.splitlines() if re.match(r'^\| \d+ ', l)]
        corpo = [l for l in texto_a.splitlines()[1:] if not l.startswith('|') and 'molde de' not in l and 'Linhas da tabela' not in l and '`docs/referencias' not in l]
        nota = ' '.join(l.strip() for l in corpo if l.strip())
        if nota:
            notas.append(f'- **Módulo {n} · aulas {FAIXAS[n]}.** {nota}')
    texto_a = alinhamento.read_text(encoding='utf-8')
    texto_a = re.sub(r'(<!-- aulas -->\n).*?(<!-- fim das aulas -->)', lambda m: m.group(1) + '\n'.join(linhas) + '\n' + m.group(2), texto_a, flags=re.S)
    texto_a = re.sub(r'(<!-- notas -->\n).*?(<!-- fim das notas -->)', lambda m: m.group(1) + '\n'.join(notas) + '\n' + m.group(2), texto_a, flags=re.S)
    alinhamento.write_text(texto_a, encoding='utf-8', newline='\n')
    for p in [*parciais.values(), *(PASTA / f'ALINHAMENTO-m{n}.parcial.md' for n in FAIXAS)]:
        p.unlink()
    print('REVIEW.md e ALINHAMENTO.md com os 11 módulos; parciais apagados.')


if __name__ == '__main__':
    main()
