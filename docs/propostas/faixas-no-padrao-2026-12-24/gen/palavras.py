"""A mesma palavra de botão com desenhos diferentes. Lê as medidas de gen/confere.mjs --f e diz, para cada palavra, quais ícones aparecem e onde.
   python gen/palavras.py [Palavra ...]"""
import collections, json, os, re, sys
R = os.path.dirname(os.path.abspath(__file__)) + '/../'
le = lambda p: json.load(open(p, encoding='utf8'))
def chave(x):
    out = []
    for m in re.finditer(r'<(path|circle|rect|line|polyline|polygon)\b([^>]*)>', x):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', m[2])); out.append(a.get('d') or m[1] + (a.get('cx') or a.get('x') or '') + (a.get('r') or ''))
    return '|'.join(out)[:70]
NOME = {}
for k, v in le(R + '../faisca-uniformizacao-2026-12-24/gen/icones.json').items(): NOME.setdefault(chave(v), k)
T = {}
for f in ['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']:
    for a, r in le(f'{R}out/conf-{f}.json').items():
        for b in r.get('botoes', []):
            if b['t'] and not b['menu'] and not a.startswith('Padrao'): T.setdefault(b['t'], collections.defaultdict(lambda: collections.defaultdict(set)))[NOME.get(b['i'], '?' + b['i'][:18]) if b['i'] else 'sem'][a].add(f[:3])
for w in sys.argv[1:] or sorted(T, key=lambda w: -sum(len(q) for v in T[w].values() for q in v.values())):
    if w not in T or len(T[w]) < 2: continue
    print('#', w)
    for i, v in sorted(T[w].items(), key=lambda x: -sum(len(q) for q in x[1].values())): print('   ', i, sum(len(q) for q in v.values()), ' '.join(f"{a}[{','.join(sorted(s))}]" for a, s in list(v.items())[:7])[:230])
