"""Regras das vozes do Zappy, do Dedé e da Debinha nos vídeos, comuns a todos os cursos (contrato: STORYBOARD-EDISVG.md).

O Zappy fala com a própria voz. Num evento dele com a pose `falando`, a âncora é a fala INTEIRA dele. A Helena
grava o clipe completo, com essa frase, e o Estúdio troca a frase pela tomada do Zappy.

- `conferir_zappy(clipe do cenas.json, fala sem as tags de voz)`: usado por cada `conferir.py` de curso.
- `conferir_criancas(clipe, fala)`: o mesmo para as falas curtas do Dedé e da Debinha.
- `lotes(clipes)`: os arquivos de voz do curso, um por personagem que fala, com uma fala por bloco.
- `linha_da_voz(eventos)`: a linha "Voz do Zappy" (ou do Dedé, ou da Debinha) do storyboard.
"""
import re

POSES = {'saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando'}
MAX_PALAVRAS = 14
VERSOES = ('crianca', 'inventor', 'arquiteto', 'visionario')
# Cada curso é de uma faixa, então cada personagem tem um lote só por curso, qualquer que seja a versão do acervo.
# No Realizador, o Dedé e a Debinha adultos são o André e a Débora (acervo `andre`, `debora`).
LOTES = {'zappy': 'zappy-videos.elevenlabs.txt',
         **{f'debinha-{v}': 'debinha-videos.elevenlabs.txt' for v in VERSOES},
         **{f'dede-{v}': 'dede-videos.elevenlabs.txt' for v in VERSOES},
         'andre': 'andre-videos.elevenlabs.txt', 'debora': 'debora-videos.elevenlabs.txt'}
DE_QUEM = {'zappy': 'do Zappy', **{f'debinha-{v}': 'da Debinha' for v in VERSOES}, **{f'dede-{v}': 'do Dedé' for v in VERSOES},
           'andre': 'do André', 'debora': 'da Débora'}
MAX_PALAVRAS_CRIANCA = 10
MAX_PALAVRAS_ADOLESCENTE = 14


def maximo_do_personagem(quem):
    """Até 10 palavras na versão criança; até 14 do Inventor em diante e no André e na Débora (STORYBOARD-EDISVG.md, Elenco)."""
    return MAX_PALAVRAS_CRIANCA if quem.endswith('-crianca') else MAX_PALAVRAS_ADOLESCENTE
CRIANCA_CITADA = re.compile(r'\b(?:Debinha|Dedé|André|Débora|[Ee]la|[Ee]le) (?:\w+ )?(?:perguntou|disse|falou|respondeu)\b')
CITADO = re.compile(r'\bZappy (?:\w+ )?(?:perguntou|disse|falou|achou|estranhou|pensou|respondeu|ficou pensando|ficou curioso)\b')


def falas_do_zappy(itens, ancora=lambda e: e['ancora'], pose=lambda e: e.get('pose') if e.get('alvo') == 'zappy' else None):
    """As falas dele, na ordem."""
    return [ancora(e) for e in itens if pose(e) == 'falando']


def falas_do_elenco(eventos):
    """[(personagem, fala)] de quem fala no clipe além da Helena, na ordem."""
    return [(e['alvo'], e['ancora']) for e in eventos if e.get('pose') == 'falando' and e.get('alvo') in LOTES]


def linha_da_voz(eventos):
    ditas = falas_do_elenco(eventos)
    return ['', *[f'**Voz {DE_QUEM[quem]}:** “{f}” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz {"dela" if quem.startswith(("debinha", "debora")) else "dele"} entra no lugar.'
                  for quem, f in ditas]] if ditas else []


TONS = {'[curious]', '[thoughtful]', '[excited]', '[pleased, lively voice]', '[confident, clear, unhurried voice]',
        '[interested, animated voice]', '[warmly]'}


def tom(f, evento=None):
    """O tom da fala no lote de voz. O evento pode pedir um tom da lista da casa (`"tom"` no cenas.json), para
    objeção, desânimo ou plano, que a regra simples leria como alegria."""
    if evento and evento.get('tom'):
        return evento['tom'] + ' '
    return '[curious] ' if '?' in f else '[thoughtful] ' if f.startswith(('Ih,', 'Ah, não')) else '[pleased, lively voice] '


def lote_de_voz(clipes, quem='zappy'):
    return '\n\n[long pause]\n\n'.join(tom(e['ancora'], e) + e['ancora'] for c in clipes for e in c['eventos']
                                       if e.get('pose') == 'falando' and e.get('alvo') == quem) + '\n'


def lotes(clipes):
    """{arquivo: texto} de cada personagem que fala no curso."""
    return {a: lote_de_voz(clipes, q) for q, a in LOTES.items() if any(q == x for c in clipes for x, _ in falas_do_elenco(c['eventos']))}


def conferir_frase(f, texto, quem, maximo):
    erros = []
    if texto.count(f) != 1 or f[-1] not in '.?!' or not re.search(r'(^|[.?!…] )' + re.escape(f), texto):
        erros.append(f'a fala {DE_QUEM[quem]} precisa ser uma frase inteira e única no clipe ("{f}")')
    if len(f.split()) > maximo:
        erros.append(f'fala {DE_QUEM[quem]} com mais de {maximo} palavras ("{f}")')
    return erros


def conferir_criancas(clipe, fala):
    """Dedé e Debinha dizem no máximo uma frase curta por clipe, e nunca no clipe em que o Zappy fala."""
    todas = falas_do_elenco(clipe['eventos'])
    ditas = [(q, f) for q, f in todas if q != 'zappy']
    texto = re.sub(r'\s+', ' ', fala)
    erros = []
    if CRIANCA_CITADA.search(fala):
        erros.append('a Helena conta o que o Dedé ou a Debinha disse: a fala é deles ou não entra')
    if ditas and len(todas) > 1:
        erros.append('mais de uma voz além da Helena no mesmo clipe')
    if ditas and 'Vamos começar?' in fala:
        erros.append('a abertura do curso é da Helena e do Zappy')
    pausas = {e['ancora'] for e in clipe['eventos'] if e.get('pausaS')}
    for e in clipe['eventos']:
        if e.get('alvo') in LOTES and e.get('alvo') != 'zappy' and e.get('tom') and e['tom'] not in TONS:
            erros.append(f"tom fora da lista da casa ({e['tom']})")
    for quem, f in ditas:
        if quem not in clipe['elenco']:
            erros.append(f'{quem} fala e não está no elenco')
        if f in pausas:
            erros.append(f'a pausa de participação é da professora ("{f}")')
        erros += conferir_frase(f, texto, quem, maximo_do_personagem(quem))
    return erros


def conferir_zappy(clipe, fala):
    """Devolve a lista de problemas do Zappy num clipe. Vazia quando ele não entra ou segue o contrato."""
    eventos = [e for e in clipe['eventos'] if e.get('alvo') == 'zappy']
    no_elenco = 'zappy' in clipe['elenco']
    ditas = falas_do_zappy(clipe['eventos'])
    texto = re.sub(r'\s+', ' ', fala)
    erros = []
    if 'Zappy' in fala and not no_elenco:
        erros.append('a fala chama o Zappy e ele não está no elenco')
    if CITADO.search(fala):
        erros.append('a Helena conta o que o Zappy disse: ele fala com a própria voz')
    if no_elenco and not any(e.get('pose') for e in eventos):
        erros.append('o Zappy está no elenco sem nenhuma pose: ou tem função na cena, ou não entra')
    if eventos and not no_elenco:
        erros.append('há evento do Zappy e ele não está no elenco')
    if len(ditas) > 1:
        erros.append(f'o Zappy fala {len(ditas)} vezes: no máximo uma por clipe')
    for f in ditas:
        erros += conferir_frase(f, texto, 'zappy', MAX_PALAVRAS)
    for e in eventos:
        if e.get('tom') and e['tom'] not in TONS:
            erros.append(f"tom do Zappy fora da lista da casa ({e['tom']})")
        if 'pose' in e and e['pose'] not in POSES:
            erros.append(f"pose do Zappy fora da arte oficial ({e['pose']})")
        if e.get('pausaS'):
            erros.append('a pausa de participação é da professora, não do Zappy')
    return erros
