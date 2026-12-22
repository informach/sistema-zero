"""Regras do Zappy nos vídeos, comuns a todos os cursos (contrato: STORYBOARD-EDISVG.md, seção Zappy).

O Zappy fala com a própria voz. Num evento dele com a pose `falando`, a âncora é a fala INTEIRA dele. A Helena
grava o clipe completo, com essa frase, e o Estúdio troca a frase pela tomada do Zappy.

- `conferir_zappy(clipe do cenas.json, fala sem as tags de voz)`: usado por cada `conferir.py` de curso.
- `lote_de_voz(clipes)`: o `zappy-videos.elevenlabs.txt` do curso, uma fala por bloco, na ordem dos clipes.
- `linha_da_voz(eventos)`: a linha "Voz do Zappy" do storyboard.
"""
import re

POSES = {'saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando'}
MAX_PALAVRAS = 14
CITADO = re.compile(r'\bZappy (?:\w+ )?(?:perguntou|disse|falou|achou|estranhou|pensou|respondeu|ficou pensando|ficou curioso)\b')


def falas_do_zappy(itens, ancora=lambda e: e['ancora'], pose=lambda e: e.get('pose') if e.get('alvo') == 'zappy' else None):
    """As falas dele, na ordem."""
    return [ancora(e) for e in itens if pose(e) == 'falando']


def linha_da_voz(eventos):
    return ['', *[f'**Voz do Zappy:** “{f}” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.'
                  for f in falas_do_zappy(eventos)]] if falas_do_zappy(eventos) else []


def lote_de_voz(clipes):
    blocos = [('[curious] ' if '?' in f else '[pleased, lively voice] ') + f for c in clipes for f in falas_do_zappy(c['eventos'])]
    return '\n\n[long pause]\n\n'.join(blocos) + '\n'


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
        if texto.count(f) != 1 or f[-1] not in '.?!' or not re.search(r'(^|[.?!…] )' + re.escape(f), texto):
            erros.append(f'a fala do Zappy precisa ser uma frase inteira e única no clipe ("{f}")')
        if len(f.split()) > MAX_PALAVRAS:
            erros.append(f'fala do Zappy com mais de {MAX_PALAVRAS} palavras ("{f}")')
    for e in eventos:
        if 'pose' in e and e['pose'] not in POSES:
            erros.append(f"pose do Zappy fora da arte oficial ({e['pose']})")
        if e.get('pausaS'):
            erros.append('a pausa de participação é da professora, não do Zappy')
    return erros
