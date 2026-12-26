"""Grava nos arquivos o nome de cada jogo de Matemática e os textos que a família lê.

Os nomes ficam nas listas <faixa>.json desta pasta (chave do jogo -> nome). Este script leva o nome para
os manifestos de importação, para o banco de questões, para os catálogos do Kids e para os dois mapas do
Construtor que mostram o título. Também escreve a descrição, o assunto e o pré-requisito em português com
acento, leva a resolução do banco para a explicação do jogo e põe no jogo o desenho de desenhos.py. O banco
fica com o mesmo desenho do jogo. Pode rodar de novo quantas vezes precisar.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/nomes/aplicar.py [--conferir]
"""
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True
from desenhos import DESENHOS  # noqa: E402

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[4]
AULAS = RAIZ / 'docs/aulas-interativas'
KIDS = RAIZ / 'packages/community-kids'
CATALOGOS = KIDS / 'src/components/kids/construtor/matematica'
CONFERIR = '--conferir' in sys.argv
FAIXAS = ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
NIVEIS = ['basico', 'intermediario', 'avancado']
CATALOGO = {'construtor-basico': 'casos', 'construtor-intermediario': 'intermediario',
            'construtor-avancado': 'avancado', 'inventor-basico': 'inventor'}
ASSUNTO = {
    'algoritmos': 'Passos e máquinas de calcular', 'analitica3d': 'Geometria com coordenadas no espaço',
    'angulos': 'Ângulos', 'area': 'Área', 'calendario': 'Calendário', 'caminhos': 'Caminhos',
    'ciclo': 'Sequências e padrões', 'circulo': 'Círculo e circunferência', 'combinatoria': 'Combinatória',
    'condicional': 'Probabilidade condicional', 'conjuntos': 'Conjuntos', 'contagem': 'Contagem',
    'coordenadas': 'Coordenadas', 'cubos': 'Cubos, blocos e vistas', 'dados': 'Tabelas e gráficos',
    'decimal': 'Algarismos e ordens do número', 'divisao-euclidiana': 'Divisão com resto',
    'divisibilidade': 'Divisibilidade', 'equacao': 'Equações', 'espacial': 'Figuras espaciais',
    'extremos': 'Maior e menor possível', 'fila': 'Filas e posições', 'fluxograma': 'Fluxogramas',
    'fracoes': 'Frações', 'funcao': 'Funções', 'funcional': 'Funções e equações funcionais',
    'gavetas': 'Garantir no pior caso', 'igualdade': 'Igualdades e balanças', 'inducao': 'Indução',
    'invariante': 'O que nunca muda', 'logica': 'Lógica', 'mdc': 'Divisores e múltiplos em comum',
    'medidas-unidades': 'Medidas e unidades', 'multiplicar-decompor': 'Multiplicar em partes',
    'operacoes': 'Operações', 'paridade': 'Pares e ímpares', 'perimetro': 'Perímetro',
    'pitagoras': 'Teorema de Pitágoras', 'planilha': 'Planilhas', 'poligonos': 'Polígonos',
    'polinomio': 'Polinômios', 'porcentagem': 'Porcentagem', 'potencias': 'Potências e raízes',
    'probabilidade': 'Probabilidade', 'programa': 'Programas', 'projecoes': 'Projeções de mapa',
    'proporcao': 'Proporção', 'quadrados-magicos': 'Quadrados mágicos', 'radicais': 'Radicais',
    'recorrencia': 'Recorrências', 'regua': 'Medir com a régua', 'relogio': 'Relógio e horas',
    'repeticao-combinatoria': 'Combinações com repetição', 'semelhanca': 'Semelhança',
    'sistemas': 'Sistemas de equações', 'transformacoes': 'Transformações de figuras',
    'trigonometria': 'Trigonometria', 'trocas-posicionais': 'Contas com trocas', 'vistas': 'Vistas',
    'f-caminho': 'Caminhos', 'f-chance': 'Chance', 'f-contar': 'Contar', 'f-forma': 'Formas',
    'f-medida': 'Medidas', 'f-montagem': 'Montar figuras', 'f-operar': 'Juntar e tirar',
    'f-padrao': 'Padrões', 'f-pistas': 'Pistas', 'f-tempo': 'Tempo',
}
ANTERIOR = 'Ter feito o desafio anterior deste assunto.'
mudou, faltas = [], []


def simples(texto):
    letras = unicodedata.normalize('NFD', texto.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', letras).strip('-')


def ler(p):
    return p.read_bytes().decode('utf8')


def gravar(p, antes, depois):
    if antes == depois:
        return
    mudou.append(p.relative_to(RAIZ).as_posix())
    if not CONFERIR:
        p.write_bytes(depois.encode('utf8'))


def biome(p, dado):
    texto = json.dumps(dado, ensure_ascii=False, indent=2) + '\n'
    if texto == ler(p):
        return texto
    saida = subprocess.run(
        ['node', str(RAIZ / 'node_modules/@biomejs/biome/bin/biome'), 'format',
         '--stdin-file-path=' + p.relative_to(RAIZ).as_posix()],
        input=texto.encode('utf8'), capture_output=True, cwd=RAIZ, check=True)
    return saida.stdout.decode('utf8')


def identidade(valor):
    d = hashlib.sha256(('activity-manifest-v1:' + valor).encode()).hexdigest()
    k = format((int(d[16], 16) & 3) | 8, 'x')
    return f'{d[:8]}-{d[8:12]}-5{d[13:16]}-{k}{d[17:20]}-{d[20:32]}'


def textos(atividade):
    """A descrição, o assunto e o pré-requisito que aparecem para a família."""
    c = atividade['content']
    partes = atividade['key'].split('.')
    assunto = ASSUNTO.get(partes[2]) if len(partes) > 2 and partes[0] == 'mo' else None
    if assunto:
        if re.match(r'Resolver, conferir e explicar um(a relação| problema) de ', c['description']):
            c['description'] = f'{assunto}: resolver, conferir e explicar como pensou.'
        for p in c['record'].get('pedagogicalClassifications') or []:
            if simples(p.get('topic') or '') == partes[2]:
                p['topic'] = assunto
    for v in c['variants']:
        v['prerequisites'] = [ANTERIOR if x.startswith('Missão anterior: ') else x for x in v['prerequisites']]


def explicacao(atividade, banco):
    """A explicação do jogo é a resolução do banco: ela não pode ficar de uma pergunta antiga."""
    q = banco.get(atividade['key'])
    if not q:
        return
    for v in atividade['content']['variants']:
        for passo in v['steps']:
            i = passo['workspace'].get('interaction') or {}
            if i.get('kind') in ('numeric', 'choice', 'justification') and i.get('solution', {}).get('explanation'):
                i['solution']['explanation'] = q['solution']


def desenho(atividade):
    """Põe o desenho certo em cada etapa e devolve o da pergunta principal, que o banco também guarda."""
    principal = None
    for v in atividade['content']['variants']:
        for passo in v['steps']:
            i = passo['workspace'].get('interaction') or {}
            novo = DESENHOS.get(atividade['key'], {}).get(passo['key'])
            if novo:
                i['figure'] = novo
                desenhados.add((atividade['key'], passo['key']))
            if passo['key'] == 'resolver':
                principal = i.get('figure')
    return principal


nomes, por_id, figuras, desenhados, pendentes = {}, {}, {}, set(), []
for faixa in FAIXAS:
    nomes[faixa] = json.loads(ler(AQUI / f'{faixa}.json'))
usados = {f: set() for f in FAIXAS}

# O acervo Missão Saber não entra: não é publicado e tem conversor e revisão próprios, conferidos por hash.
pastas = sorted(AULAS.glob('*/bibliotecas/matematica-olimpica/importacao'))
for pasta in pastas:
    faixa = pasta.relative_to(AULAS).parts[0]
    banco = {q['id']: q for q in json.loads(ler(pasta.parent / 'banco-autoral.json'))}
    for p in sorted(pasta.glob('*.json')):
        d = json.loads(ler(p))
        if not isinstance(d, dict) or 'activities' not in d or 'library' not in d:
            continue
        biblioteca = identidade(f"library:{d['sourceNamespace']}:{d['key']}")
        for a in d['activities']:
            if 'content' not in a:
                continue
            nome = nomes.get(faixa, {}).get(a['key'])
            if nome:
                a['content']['title'] = nome
                usados[faixa].add(a['key'])
                por_id[identidade(f"activity:{biblioteca}:{a['sourceNamespace']}:{a['key']}")] = nome
            elif faixa in nomes and re.search(r'· Desafio \d|novo encontro', a['content']['title']):
                faltas.append(a['key'])
            textos(a)
            explicacao(a, banco)
            if faixa in nomes:
                figuras[a['key']] = desenho(a)
        pendentes.append((p, d))

for faixa in FAIXAS:
    faltas += sorted(set(nomes[faixa]) - usados[faixa])
    p = AULAS / faixa / 'bibliotecas/matematica-olimpica/banco-autoral.json'
    banco = json.loads(ler(p))
    for q in banco:
        q['referenceLabel'] = nomes[faixa].get(q['id'], q['referenceLabel'])
        if q['id'] in figuras:
            q.pop('figure', None)
            if figuras[q['id']]:
                q['figure'] = figuras[q['id']]
    pendentes.append((p, banco))
    for nivel in NIVEIS:
        nome = CATALOGO.get(f'{faixa}-{nivel}', f'{faixa}-{nivel}')
        p = CATALOGOS / f'{nome}.json'
        casos, trocas = json.loads(ler(p)), {}
        for c in casos:
            novo = por_id.get(c['id'], c['atividade'])
            trocas[c['atividade']] = novo
            c['atividade'] = novo
        gravar(p, ler(p), json.dumps(casos, ensure_ascii=False, indent=2) + '\n')
        if faixa == 'construtor' and nivel != 'basico':
            mapa = KIDS / 'public/mat-construtor' / nivel / 'mapa.js'
            texto = ler(mapa)
            aspas = lambda s: "'" + s.replace("'", "\\'") + "'"
            for antes, depois in trocas.items():
                if antes != depois:
                    texto = texto.replace(aspas(antes), aspas(depois))
            gravar(mapa, ler(mapa), texto)

with ThreadPoolExecutor(4) as grupo:  # a formatação é a parte demorada
    for (p, _), texto in zip(pendentes, grupo.map(lambda x: biome(*x), pendentes)):
        gravar(p, ler(p), texto)

faltas += [f'desenho sem jogo: {k} {e}' for k, etapas in DESENHOS.items() for e in etapas if (k, e) not in desenhados]
print(len(mudou), 'arquivos', 'a mudar' if CONFERIR else 'mudados', '| nomes sem jogo ou jogos sem nome:', faltas[:20], len(faltas))
sys.exit(1 if faltas or (CONFERIR and mudou) else 0)
