"""As linhas do Construtor nas duas tabelas de cobertura, pelas 45 aulas do ano (plano de 27/12/2026).

- `matriz-de-cobertura.csv`: cada aula e quantos jogos a treinam em cada nível. Nas outras faixas o número
  conta atividades; aqui conta jogos do mapa, porque é o jogo que a criança escolhe.
- `programa-para-curso.csv`: cada item do programa das provas P e E e as aulas que o ensinam.

Rodar depois de mudar uma aula ou um jogo do Construtor.
Uso: python .../producao/cobertura_do_construtor.py [--conferir]"""
from pathlib import Path
import csv
import io
import json
import sys

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'
CURSO = ROOT / 'docs/aulas-interativas/construtor/matematica-olimpica/curso-editorial.json'
NIVEIS = ('basicas', 'intermediarias', 'avancadas')
ULTIMO_JOGO = 39

# Os jogos de cada nível (básico, intermediário, avançado) que treinam a aula, pelo número no mapa.
JOGOS = {
    1: ([17, 24], [20], [23]), 2: ([17], [20], [23]), 3: ([19], [18], [23]), 4: ([19], [20], [23]),
    5: ([9], [4], [18, 19]), 6: ([18, 20], [15], [4]), 7: ([18, 21], [5], [4]), 8: ([26], [26], [26]),
    9: ([27], [27], [27]), 10: ([15], [], [5]), 11: ([14], [16], [17]), 12: ([3], [16], [16]),
    13: ([5], [1, 2], [1, 2]), 14: ([5], [3], [3]), 15: ([16], [19], [21]), 16: ([4], [25], [24]),
    17: ([28], [28], [28]), 18: ([29], [29], [29]), 19: ([30], [30], [30]), 20: ([31], [31], [31]),
    21: ([32], [32], [32]), 22: ([33], [33], [33]), 23: ([13], [25], []), 24: ([34], [34], [3, 34]),
    25: ([14], [34], [34]), 26: ([35], [23, 35], [35]), 27: ([10], [10], [11, 13]), 28: ([10], [7, 10], [13]),
    29: ([10], [6, 7], [12, 14]), 30: ([36], [36], [36]), 31: ([25], [14], [9]), 32: ([14, 37], [37], [8, 37]),
    33: ([7], [12], [8]), 34: ([38], [38], [10, 38]), 35: ([6], [15], [10]), 36: ([22], [23, 24], [22]),
    37: ([8], [13, 15], [7]), 38: ([8], [13], [22]), 39: ([24], [13], [22]), 40: ([12], [19], [25]),
    41: ([2], [21], [15]), 42: ([23], [22], [15]), 43: ([11], [17, 18], [20]), 44: ([39], [39], [39]),
    45: ([11], [17], [20]),
}
# Conhecidas e aceitas: a aula tem jogo nos outros dois níveis.
SEM_JOGO = {(10, 'intermediarias'), (23, 'avancadas')}

# O programa cumulativo das provas (o mesmo de `documentar.py`) e as aulas do Construtor que ensinam cada item.
PROGRAMA = {
    'P': [
        ('Contagem, ordenação e valor posicional', [1, 2]),
        ('Adição, subtração e interpretação de transformações', [3, 4, 9]),
        ('Grupos iguais, multiplicação, divisão exata, dobro, triplo e partes', [6, 7, 24]),
        ('Ordenação de números, letras e figuras; padrões e sequências', [11, 12]),
        ('Triângulos, quadrados, retângulos e propriedades reconhecíveis', [31]),
        ('Translação, reflexão e posição das figuras', [32]),
        ('Horas, minutos, relógios, semanas e meses', [41, 42]),
        ('Unidades de comprimento e massa', [36]),
        ('Localização no plano e no espaço', [27, 28]),
        ('Valores associados a símbolos e figuras', [14]),
        ('Contagem de caminhos', [29]),
        ('Cubos, blocos e pirâmides; composição plana e espacial', [34, 35]),
        ('Interpretação de texto, lógica e estratégia', [9, 40]),
    ],
    'E': [
        ('Cálculo com naturais e trocas até quatro ordens', [2, 3, 4]),
        ('Multiplicador com duas ordens e produtos parciais', [6]),
        ('Divisão euclidiana, quociente e resto', [7, 8]),
        ('Codificação e correspondência entre símbolos e valores', [14]),
        ('Igualdades e operações que preservam equivalência', [13]),
        ('Triângulos, quadriláteros e hexágonos', [31]),
        ('Translação, reflexão, giro e propriedades conservadas', [32, 33]),
        ('União e interseção de conjuntos', [15]),
        ('Listagem organizada, adição e multiplicação de casos', [5, 29]),
        ('Perímetros, áreas e decomposições em malhas', [37, 38]),
        ('Implicação, negação e raciocínio verbal', [40]),
        ('Máximos e mínimos elementares', [10, 39]),
        ('Equilíbrio e pré-álgebra', [13, 14]),
    ],
}


def matriz(aulas):
    linhas = []
    for n, a in aulas.items():
        jogos = dict(zip(NIVEIS, JOGOS[n]))
        for nivel, numeros in jogos.items():
            if not all(1 <= j <= ULTIMO_JOGO for j in numeros):
                raise SystemExit(f'Aula {n}: jogo que o mapa não tem em {nivel}.')
            if bool(numeros) == ((n, nivel) in SEM_JOGO):
                raise SystemExit(f'Aula {n}: confira os jogos de {nivel} e SEM_JOGO.')
        linhas.append([
            'construtor', n, a['id'], a['titulo'], roteiro(a), *(len(j) for j in jogos.values()), a['experiencia'],
        ])
    return linhas


def programa(aulas):
    linhas = []
    for alvo in ('P', 'E'):
        for origem in 'PE'[: 'PE'.index(alvo) + 1]:
            for conteudo, numeros in PROGRAMA[origem]:
                linhas.append([
                    'construtor', alvo, origem, conteudo, ' | '.join(roteiro(aulas[n]) for n in numeros),
                    'ensino-no-proprio-curso', '../bibliotecas/matematica-olimpica/composicao.json',
                    'simulados/percursos.json',
                ])
    return linhas


def roteiro(a):
    return f"aulas/{a['numero']:02d}-{a['id']}.roteiro.md"


def trocar(nome, novas, conferir):
    arquivo = COMMON / nome
    antes = arquivo.read_text(encoding='utf-8-sig')
    linhas = list(csv.reader(io.StringIO(antes), delimiter=';'))
    lugar = next(i for i, r in enumerate(linhas) if r[0] == 'construtor')
    resto = [r for r in linhas if r[0] != 'construtor']
    saida = io.StringIO(newline='')
    csv.writer(saida, delimiter=';', lineterminator='\n').writerows(resto[:lugar] + novas + resto[lugar:])
    if conferir:
        if saida.getvalue() != antes:
            raise SystemExit(f'{nome} está diferente das aulas do Construtor: rode sem --conferir.')
    else:
        arquivo.write_text(saida.getvalue(), encoding='utf-8-sig', newline='\n')
    print(f'{nome}: {len(novas)} linhas do Construtor, {len(resto) - 1 + len(novas)} no total')


if __name__ == '__main__':
    aulas = {int(a['numero']): a for a in json.loads(CURSO.read_text(encoding='utf-8'))['aulas']}
    if list(aulas) != list(JOGOS):
        raise SystemExit('As aulas do curso mudaram: atualize JOGOS e PROGRAMA.')
    conferir = '--conferir' in sys.argv
    trocar('matriz-de-cobertura.csv', matriz(aulas), conferir)
    trocar('programa-para-curso.csv', programa(aulas), conferir)
