"""Regras do Zappy nos vídeos, comuns a todos os cursos (contrato: STORYBOARD-EDISVG.md, seção Zappy).

Cada `conferir.py` de curso chama `conferir_zappy(clipe do cenas.json, fala sem as tags de voz)`.
"""
import re

POSES = {'saudacao', 'pensando', 'celebrando', 'dormindo', 'alivio', 'falando'}
# Verbos com que a Helena cita o Zappy. Mais de uma citação no clipe tira o foco da ideia.
CITACAO = re.compile(r'\bZappy\b')


def conferir_zappy(clipe, fala):
    """Devolve a lista de problemas do Zappy num clipe. Vazia quando ele não entra ou segue o contrato."""
    eventos = [e for e in clipe['eventos'] if e.get('alvo') == 'zappy']
    no_elenco = 'zappy' in clipe['elenco']
    citado = len(CITACAO.findall(fala))
    erros = []
    if citado and not no_elenco:
        erros.append('a fala cita o Zappy e ele não está no elenco')
    if no_elenco and not any(e.get('pose') for e in eventos):
        erros.append('o Zappy está no elenco sem nenhuma pose: ou tem função na cena, ou não entra')
    if eventos and not no_elenco:
        erros.append('há evento do Zappy e ele não está no elenco')
    if citado > 1:
        erros.append(f'o Zappy é citado {citado} vezes: no máximo uma intervenção por clipe')
    for e in eventos:
        if 'pose' in e and e['pose'] not in POSES:
            erros.append(f"pose do Zappy fora da arte oficial ({e['pose']})")
        if e.get('pausaS'):
            erros.append('a pausa de participação é da professora, não do Zappy')
    return erros
