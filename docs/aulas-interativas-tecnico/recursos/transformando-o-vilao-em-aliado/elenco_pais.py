"""Diálogos da família. Uma voz por turno, vários turnos por cena."""
from zappy_no_video import conferir_zappy, TONS, tom
import re

NOMES={'julio':'Júlio','dede-inventor':'Dedé','debinha-crianca':'Debinha','zappy':'Zappy'}

def falas(eventos):
    return [e for e in eventos if e.get('pose')=='falando']

def lotes(clipes):
    grupos={}
    for c in clipes:
        for e in falas(c['eventos']):
            nome=e['alvo'].split('-')[0]+'-videos.elevenlabs.txt'
            grupos.setdefault(nome,[]).append(tom(e['ancora'],e)+e['ancora'])
    return {p:'\n\n[long pause]\n\n'.join(lines)+'\n' for p,lines in grupos.items()}

def linha_da_voz(eventos):
    return [f"**{NOMES[e['alvo']]}** “{e['ancora']}”" for e in falas(eventos)]

def conferir_criancas(clipe,fala):
    erros=[]
    fim=0
    for e in falas(clipe['eventos']):
        a=e['ancora']
        pos=fala.find(a)
        q=e['alvo']
        limite={'julio':26,'debinha-crianca':12,'dede-inventor':15,'zappy':14}[q]
        if pos<fim or fala.count(a)!=1 or a[-1] not in '.!?' or (pos and fala[:pos].rstrip()[-1] not in '.!?'):
            erros.append('Conferir limites de fala de '+q+': '+a)
        if len(a.split())>limite or q not in clipe['elenco'] or e.get('tom') not in TONS or 'pausaS' in e:
            erros.append('Conferir voz, fôlego ou pausa de '+q+': '+a)
        fim=pos+len(a)
    return erros
