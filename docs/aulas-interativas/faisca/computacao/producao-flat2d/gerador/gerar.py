import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from dados import AULAS, PISTAS, REVER  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parents[6] / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import linha_da_voz, lotes  # noqa: E402

CURSO = Path(__file__).resolve().parents[2]
ROT = CURSO / 'roteiros'
NAT = CURSO / 'nativo'
VOZ = CURSO / 'vozes'
PROD = CURSO / 'producao-flat2d'
PROD.mkdir(exist_ok=True)

NOMES = {'helena': 'Helena', 'debinha-crianca': 'Debinha criança', 'dede-crianca': 'Dedé criança', 'zappy': 'Zappy'}
PLANO = {'conjunto': 'conjunto', 'médio da professora': 'medio-da-professora', 'próximo': 'proximo',
         'detalhe': 'detalhe', 'comparação': 'comparacao', 'superior': 'superior'}


def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def historia(c):
    """A história da página é texto corrido: a fala do Zappy, do Dedé e da Debinha vai entre aspas para se ver quem falou."""
    texto = limpa(c['fala'])
    for f in [l['a'] for l in c['linhas'] if any(pose[0] == 'falando' for pose in l['poses'].values())]:
        texto = texto.replace(f, f'“{f}”')
    # A apresentação do curso (aula 1) não faz parte da situação da atividade.
    return texto.split('Vamos começar? ', 1)[-1]


def duracao(c):
    palavras = len(limpa(c['fala']).split())
    pausas = sum(l.get('pausa', 0) for l in c['linhas'])
    return round(palavras / 2.4 + pausas + 1)


def w(path, text):
    path.write_text(text, encoding='utf-8', newline='\n')


# 1. Roteiros
for a in AULAS:
    out = [f"# {a['titulo']}", '', a['objetivo'], '', a['bncc'], '']
    for c in a['clipes']:
        out += [f"## {c['titulo']}", '', c['id'], '', c['fala'], '',
                f"**Na tela.** {c['natela']} Plano a plano em [aula-{a['n']}.storyboard.md](../producao-flat2d/aula-{a['n']}.storyboard.md).", '',
                f"**Faça você.** {c['faca']}", '', f"**Pistas.** {c['pistas']}", '']
    out += ['## Para observar', '', a['observar'], '']
    w(ROT / f"aula-{a['n']}.md", '\n'.join(out))

# 2. Manifestos: só os textos que acompanham o vídeo
for a in AULAS:
    p = NAT / f"aula-{a['n']}.manifesto.json"
    s = p.read_text(encoding='utf-8')
    m = json.loads(s)
    for j, c in enumerate(a['clipes']):
        mo = m['blocks'][-1]['content']['activity']['momentos'][j]
        cfg = mo['interaction']['config']

        pares = [
            (json.dumps(cfg['historia'], ensure_ascii=False), json.dumps(historia(c), ensure_ascii=False)),
        ]
        if cfg['titulo'] != c['titulo']:
            pares.append(('"titulo": ' + json.dumps(cfg['titulo'], ensure_ascii=False), '"titulo": ' + json.dumps(c['titulo'], ensure_ascii=False)))
            pares.append(('"title": ' + json.dumps(cfg['titulo'], ensure_ascii=False), '"title": ' + json.dumps(c['titulo'], ensure_ascii=False)))
            pares.append(('Título: ' + cfg['titulo'] + '\\n', 'Título: ' + c['titulo'] + '\\n'))
        nov = REVER.get((a['n'], j))
        if nov and mo.get('rever') != nov:
            pares.append(('"rever": ' + json.dumps(mo['rever'], ensure_ascii=False), '"rever": ' + json.dumps(nov, ensure_ascii=False)))
        for old, new in pares:
            if old == new:
                continue
            n = s.count(old)
            assert n == 1, (p.name, old, n)
            s = s.replace(old, new)
    for old, new in PISTAS.items():
        s = s.replace(json.dumps(old, ensure_ascii=False), json.dumps(new, ensure_ascii=False))
    json.loads(s)
    w(p, s)

# 3. Vozes
w(VOZ / 'aulas-faisca.elevenlabs.txt', '\n\n[long pause]\n\n'.join(c['fala'] for a in AULAS for c in a['clipes']) + '\n')
zap = []
for a in AULAS:
    m = json.loads((NAT / f"aula-{a['n']}.manifesto.json").read_text(encoding='utf-8'))
    for mo in m['blocks'][-1]['content']['activity']['momentos']:
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        zap += [cfg['historia'], i['prompt'], *i['hints'], mo['rever']]
        if cfg.get('depois'):
            zap.append(cfg['depois'])
        zap += [sol['ajuste'], sol['tente'], sol['explanation']]
w(VOZ / 'zappy-atividades.elevenlabs.txt', '\n\n'.join(zap) + '\n')


# 4. Storyboards e cenas.json
def cel(t):
    return t.replace('|', '\\|')


clipes_json = []
for a in AULAS:
    out = [f"# Aula {a['n']} · {a['titulo']}", '',
           f"Objetivo observável: {a['objetivo']} · BNCC: {a['bncc']} · Faça você: {a['faca_resumo']}", '',
           f"Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-{a['n']}.md). Voz da professora: [aulas-faisca.elevenlabs.txt](../vozes/aulas-faisca.elevenlabs.txt). Acervo e poses: [README](README.md).", '']
    for c in a['clipes']:
        d = duracao(c)
        out += [f"## Clipe {c['id']} · {c['titulo']}", '',
                f"Duração estimada: {d} s (pela fala) · Elenco: {', '.join(NOMES[e] for e in c['elenco'])} · Cenário: `{c['cenario']}`", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos, eventos = [], []
        for k, l in enumerate(c['linhas'], 1):
            img = l['img'] + (f" **Pausa de {l['pausa']} s.**" if l.get('pausa') else '')
            out.append(f"| {k} | “{cel(l['a'])}” | {l['p']} | {cel(img)} | {cel(l['atu'])} | {cel(l['par'])} | {l['fun']} |")
            pl = {'ancora': l['a'], 'plano': PLANO[l['p']]}
            if l.get('alvo'):
                pl['alvo'] = l['alvo']
            planos.append(pl)
            eventos.append({'ancora': l['a'], 'alvo': l['malvo'], 'mecanismo': slug(l['mec']), 'detalhe': l['img']})
            for quem, (pose, expr) in l['poses'].items():
                ev = {'ancora': l['a'], 'alvo': quem, 'pose': pose, 'expressao': expr}
                if l.get('pausa') and pose == 'escuta':
                    ev['pausaS'] = l['pausa']
                eventos.append(ev)
            if l.get('pausa') and not any(p == 'escuta' for p, _ in l['poses'].values()):
                eventos.append({'ancora': l['a'], 'alvo': 'cena', 'mecanismo': 'pausa', 'pausaS': l['pausa'], 'detalhe': 'gesto parado à espera da criança; boca em repouso'})
        out += linha_da_voz(eventos)
        out += ['', f"**Termina em:** {c['termina']}.", '',
                f"**Acervo usado:** {', '.join('`' + e + '`' for e in c['elenco'])}; cenário `{c['cenario']}`; objetos {', '.join('`' + o + '`' for o in c['objetos'])}.", '']
        clipes_json.append({'clipe': c['id'], 'aula': a['n'], 'titulo': c['titulo'], 'duracaoEstimadaS': d,
                            'elenco': c['elenco'], 'cenario': c['cenario'], 'objetos': c['objetos'],
                            'planos': planos, 'eventos': eventos, 'terminaEm': c['termina']})
    w(PROD / f"aula-{a['n']}.storyboard.md", '\n'.join(out))

w(PROD / 'cenas.json', json.dumps({'curso': 'computacao-faisca', 'versao': 1, 'clipes': clipes_json}, ensure_ascii=False, indent=2) + '\n')
for arquivo, texto in lotes(clipes_json).items():
    w(VOZ / arquivo, texto)
print('ok', len(clipes_json), 'clipes')
