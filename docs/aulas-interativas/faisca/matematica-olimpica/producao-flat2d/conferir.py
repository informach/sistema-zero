"""Confere a produção flat 2D da Matemática da Faísca contra os roteiros (só biblioteca padrão).

    python docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/conferir.py

1. Todo clipe dos roteiros está no cenas.json, e o cenas.json não tem clipe que os roteiros não têm.
2. Toda âncora do cenas.json (planos e eventos) e do storyboard existe literalmente na fala do clipe.
3. A fala de cada roteiro é igual ao .elevenlabs.txt (partes separadas por [long pause]).
4. Cada [short pause] da fala tem uma pausa de participação marcada (pausaS) no clipe, com uma espera final
   antes da entrega do desafio à criança.
5. Cada citação do Na tela existe na fala da parte.
6. Cada "rever" do Faça você (o botão Rever do jogo, catálogo do core) cita frases ditas na aula.
7. Elenco Helena, Dedé, Debinha e, quando tem função, o Zappy (regras em zappy_no_video.py); poses, planos e
   mecanismos do vocabulário. Cada aula declara a BNCC e a base olímpica.
8. A fala não tem travessão, não chama quem assiste de "criança" e não manda "aperte".
9. Os storyboards e o cenas.json estão em dia com storyboards.py.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
sys.path.insert(0, str(PASTA))
sys.path.insert(0, str(PASTA.parents[4] / 'docs/propostas/aulas-animadas-2026-12-21'))
import storyboards  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy  # noqa: E402

erros = []


def erro(msg):
    erros.append(msg)


def sem_tags(texto):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', texto)).strip()


def normal(texto):
    t = unicodedata.normalize('NFC', sem_tags(texto)).lower()
    return t


def ler_roteiros():
    """{clipe: {'aula': n, 'fala': texto com tags, 'natela': texto}} e a fala por aula, na ordem."""
    clipes, por_aula = {}, {}
    for roteiro in sorted((CURSO / 'aulas').glob('*.roteiro.md')):
        n = int(roteiro.name[:2])
        texto = roteiro.read_text(encoding='utf-8')
        partes = re.findall(r'\*\*Clipe:\*\* `([^`]+)`\s+\*\*Na tela:\*\* (.*?)\n\s*\*\*Fala para ElevenLabs:\*\*\s*```text\n(.*?)\n```', texto, re.S)
        if len(partes) != 2:
            erro(f'{roteiro.name}: esperava 2 clipes, achei {len(partes)}')
        por_aula[n] = (roteiro, [])
        for clipe, natela, fala in partes:
            clipes[clipe] = dict(aula=n, fala=fala.strip(), natela=natela.strip())
            por_aula[n][1].append(fala.strip())
    return clipes, por_aula


def main():
    clipes, por_aula = ler_roteiros()
    cenas = json.loads((PASTA / 'cenas.json').read_text(encoding='utf-8'))
    por_clipe = {c['clipe']: c for c in cenas['clipes']}

    # 1. clipes
    for chave in clipes:
        if chave not in por_clipe:
            erro(f'{chave}: está no roteiro e falta no cenas.json')
    for chave in por_clipe:
        if chave not in clipes:
            erro(f'{chave}: está no cenas.json e não existe nos roteiros')
    if set(storyboards.ALINHAMENTO) != set(por_aula) or not all(b and o for b, o in storyboards.ALINHAMENTO.values()):
        erro('ALINHAMENTO: toda aula declara a BNCC e a base olímpica')
    if len(clipes) != 24:
        erro(f'esperava 24 clipes nos roteiros, achei {len(clipes)}')

    # 3. fala do roteiro = .elevenlabs.txt
    for n, (roteiro, falas) in por_aula.items():
        voz = roteiro.with_name(roteiro.name.replace('.roteiro.md', '.elevenlabs.txt')).read_text(encoding='utf-8')
        esperado = '\n\n[long pause]\n\n'.join(falas) + '\n'
        if voz != esperado:
            erro(f'{roteiro.name}: a fala do roteiro não é igual ao .elevenlabs.txt')
        for linha in voz.splitlines():
            if linha.strip() and not linha.lstrip().startswith('['):
                erro(f'{roteiro.name}: linha do .elevenlabs.txt sem tag de voz no começo: {linha[:60]}')

    pausas_no_md = 0
    for chave, rot in clipes.items():
        fala = rot['fala']
        c = por_clipe.get(chave)
        # 8. linguagem
        if any(ch in fala for ch in ('\u2014', '\u2013')):
            erro(f'{chave}: travessão na fala')
        if re.search(r'\bcrianças?\b', sem_tags(fala), re.I):
            erro(f'{chave}: a fala chama quem assiste de criança')
        if re.search(r'\baperte\b', fala, re.I):
            erro(f'{chave}: "aperte" na fala (use clique ou toque)')
        # 5. Na tela
        for citacao in re.findall(r'No "([^"]+)"', rot['natela']):
            if citacao not in fala:
                erro(f'{chave}: o Na tela cita "{citacao}", que não está na fala')
        if not c:
            continue
        # 2. âncoras literais
        for item in c['planos'] + c['eventos']:
            if item['ancora'] not in fala:
                erro(f'{chave}: âncora "{item["ancora"]}" não está na fala')
        # 4. pausas
        curtas = fala.count('[short pause]')
        com_pausa = []
        for e in c['eventos']:
            if e.get('pausaS') and e['ancora'] not in com_pausa:
                com_pausa.append(e['ancora'])
        if curtas != len(com_pausa):
            erro(f'{chave}: {curtas} [short pause] na fala e {len(com_pausa)} pausas de participação no cenas.json')
        for ancora in com_pausa:
            # a pausa fica depois da âncora e antes da próxima frase falada
            depois = fala[fala.index(ancora) + len(ancora):]
            if '[short pause]' not in depois:
                erro(f'{chave}: a pausa marcada em "{ancora}" não tem [short pause] depois dela')
        if re.search(r'\b(?:toque|clique|aperte|pressione)\s+(?:em|na|no)\s+(?:o botão |botão )?[“"]?próxima parte', fala, re.I):
            erro(f'{chave}: deixe a navegação para a plataforma')
        momentos = list(dict.fromkeys(e['ancora'] for e in c['eventos']))
        if rot['aula'] >= 4 and chave.endswith('-exemplo'):
            convite = 'Agora é a sua vez!'
            if (fala.count(convite) != 1 or convite not in fala.rsplit('[short pause]', 1)[-1]
                    or not momentos or momentos.pop() != convite
                    or not c['planos'] or c['planos'][-1]['ancora'] != convite
                    or c['planos'][-1]['plano'] != 'medio'):
                erro(f'{chave}: após a espera, encerrar com a professora em plano médio e “{convite}”')
        if not momentos or momentos[-1] not in com_pausa:
            erro(f'{chave}: falta a pausa de participação antes do encerramento')
        if not c.get('terminaEm'):
            erro(f'{chave}: sem terminaEm')
        # 7. vocabulário
        for problema in conferir_zappy(c, sem_tags(fala)) + conferir_criancas(c, sem_tags(fala)):
            erro(f'{chave}: {problema}')
        for e in c['elenco']:
            if e not in storyboards.ELENCO:
                erro(f'{chave}: elenco fora do curso ({e})')
        for p in c['planos']:
            if p['plano'] not in storyboards.PLANOS or p.get('transicao') not in storyboards.TRANSICOES:
                erro(f'{chave}: plano ou transição fora do vocabulário ({p})')
        for e in c['eventos']:
            if 'pose' in e and e['alvo'] != 'zappy' and e['pose'] not in storyboards.POSES:
                erro(f'{chave}: pose fora do vocabulário ({e["pose"]})')
            if 'expressao' in e and e['expressao'] not in storyboards.EXPRESSOES:
                erro(f'{chave}: expressão fora do vocabulário ({e["expressao"]})')
            if 'mecanismo' in e and e['mecanismo'] not in storyboards.MECANISMOS:
                erro(f'{chave}: mecanismo fora do vocabulário ({e["mecanismo"]})')

    # 2b. âncoras do storyboard
    for md in sorted(PASTA.glob('aula-*.storyboard.md')):
        atual = None
        for linha in md.read_text(encoding='utf-8').splitlines():
            m = re.match(r'## Clipe (\S+)', linha)
            if m:
                atual = m.group(1)
                continue
            m = re.match(r'\| \d+ \| “(.*?)” \|', linha)
            if m and atual:
                pausas_no_md += 'pausa de' in linha
                if m.group(1) not in clipes.get(atual, {}).get('fala', ''):
                    erro(f'{md.name}/{atual}: âncora "{m.group(1)}" não está na fala')

    # 6. rever do Faça você
    for n, (roteiro, falas) in por_aula.items():
        dita = normal(' '.join(falas))
        manifesto = json.loads(roteiro.with_name(roteiro.name.replace('.roteiro.md', '.manifesto.json')).read_text(encoding='utf-8'))
        jogo = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')
        for m in jogo['momentos']:
            rever = m['rever']
            if not rever.startswith('No vídeo: '):
                erro(f'{roteiro.name}: rever sem "No vídeo:" ({rever})')
                continue
            for frase in re.split(r'(?<=\.)\s+', rever[len('No vídeo: '):]):
                frase = normal(frase).rstrip('.')
                if frase and frase not in dita:
                    erro(f'{roteiro.name}: o rever cita "{frase}", que a aula não diz')

    # 9. em dia com a fonte
    for nome, texto in storyboards.montar().items():
        alvo = PASTA / nome
        if not alvo.exists():
            erro(f'{nome}: ausente (rode storyboards.py)')
            continue
        atual = alvo.read_text(encoding='utf-8')
        if (json.loads(atual) != json.loads(texto)) if nome.endswith('.json') else (atual != texto):
            erro(f'{nome}: fora da fonte (rode storyboards.py)')

    total_pausas = sum(1 for c in cenas['clipes'] for e in c['eventos'] if e.get('pausaS') and e.get('alvo') == 'helena')
    if erros:
        print('\n'.join(erros))
        print(f'{len(erros)} problema(s).')
        sys.exit(1)
    print(json.dumps(dict(clipes=len(clipes), ancoras=sum(len(c['planos']) + len(c['eventos']) for c in cenas['clipes']),
                          pausasDeParticipacao=total_pausas, linhasDeStoryboardComPausa=pausas_no_md,
                          segundosEstimados=sum(c['duracaoEstimadaS'] for c in cenas['clipes'])), ensure_ascii=False))


if __name__ == '__main__':
    main()
