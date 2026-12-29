"""Confere a produção flat 2D da Matemática do Explorador contra os roteiros (só biblioteca padrão).

    python docs/aulas-interativas/explorador/matematica-olimpica/producao-flat2d/conferir.py

1. Os roteiros têm os clipes de `chaves` (3 nas aulas 1 a 13, na 17 e na 32, 2 nas outras), todos no cenas.json, e só eles.
2. Toda âncora do cenas.json (planos e eventos) e do storyboard existe literalmente na fala do clipe.
3. A fala de cada roteiro é igual ao .elevenlabs.txt (partes separadas por [long pause]), com uma tag de voz
   no começo de cada parte, e igual à fala montada da fonte (`explorador_video/`).
4. Cada [short pause] da fala tem uma pausa de participação marcada (pausaS), e o último momento de cada
   clipe é uma pausa: o vídeo termina com a vez de quem assiste.
5. Cada citação do Na tela existe na fala da parte.
6. Cada "rever" do Faça você (o botão Rever do jogo, catálogo do core) cita frases ditas na aula e não traz
   o número da resposta do momento.
7. Elenco Helena, Dedé e Debinha e, quando tem função, o Zappy; Dedé ou Debinha em todo clipe; poses,
   expressões, planos, mecanismos e transições do vocabulário; as vozes pelo contrato comum, no cenas.json
   (`zappy_no_video.py`) e na fonte (`vozes_no_video.py`: a Helena responde ao Zappy pelo nome, o Zappy em um
   clipe por aula no máximo e fora do palco do jogo, o Dedé ou a Debinha falando em um clipe por aula no máximo,
   e a abertura do curso com a Helena, o Zappy e “Vamos começar?”).
8. A fala não tem travessão, não chama quem assiste de "criança", não manda "aperte" nem "pause o vídeo" e
   não usa multiplicação ou divisão como conta pronta ("vezes", "dividido por") antes da aula 22, que ensina o vezes.
9. Os manifestos aposentam os vídeos 3 a 6 antigos das aulas 1 a 13 (retireBlockKeys) sem tê-los nos blocos.
10. Os storyboards, o cenas.json e as falas do Zappy, do Dedé e da Debinha em `../vozes/` estão em dia com
    storyboards.py.
11. A pausa de brincar tem quem brinque junto, e a pergunta tem resposta (`pausas_no_video.py`).
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
sys.path.insert(0, str(PASTA))
import storyboards  # noqa: E402
from explorador_video import EXPLORADOR_VIDEO, aposentados, chaves, montar  # noqa: E402
from vozes_no_video import conferir_aula, conferir_clipe  # noqa: E402
from pausas_no_video import conferir_pausas  # noqa: E402
from zappy_no_video import POSES as POSES_DO_ZAPPY, conferir_criancas, conferir_zappy  # noqa: E402

erros = []
CAMPOS_DE_RESPOSTA = ('numero', 'termo', 'resposta', 'total', 'camada', 'area', 'sobra', 'saltos', 'cada', 'estrela', 'lua',
                      'gramas', 'falta', 'caixas', 'contorno', 'passos', 'figura')


def erro(msg):
    erros.append(msg)


def sem_tags(texto):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', texto)).strip()


def normal(texto):
    return unicodedata.normalize('NFC', sem_tags(texto)).lower()


def ler_roteiros():
    """{clipe: {'aula': n, 'fala': texto com tags, 'natela': texto}} e a fala por aula, na ordem."""
    clipes, por_aula = {}, {}
    for roteiro in sorted((CURSO / 'aulas').glob('*.roteiro.md')):
        n = int(roteiro.name[:2])
        texto = roteiro.read_text(encoding='utf-8')
        partes = re.findall(r'\*\*Clipe:\*\* `([^`]+)`\s+\*\*Na tela:\*\* (.*?)\n\s*\*\*Fala para ElevenLabs:\*\*\s*```text\n(.*?)\n```', texto, re.S)
        esperado = [f'video-{n}-{k}' for k in chaves(n)]
        if [p[0] for p in partes] != esperado:
            erro(f'{roteiro.name}: esperava os clipes {esperado}, achei {[p[0] for p in partes]}')
        por_aula[n] = (roteiro, [])
        for clipe, natela, fala in partes:
            clipes[clipe] = dict(aula=n, fala=fala.strip(), natela=natela.strip())
            por_aula[n][1].append(fala.strip())
    return clipes, por_aula


def numeros_da_resposta(interacao):
    solucao = interacao['solution']
    if solucao['mechanic'] == 'aula_exp_ano':
        # Aulas 19 a 32: `resposta` é o lugar da carta certa; o número está escrito na carta.
        # Um quadro sem a segunda pergunta (o de linhas e colunas) não tem cartas.
        if not interacao['config'].get('cartas'):
            return set()
        certa = interacao['config']['cartas'][solucao['resposta']]
        return {certa} if certa.isdigit() else set()
    valores = set()
    for campo in CAMPOS_DE_RESPOSTA:
        v = solucao.get(campo)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            valores.add(str(int(v)))
    return valores


def main():
    clipes, por_aula = ler_roteiros()
    cenas = json.loads((PASTA / 'cenas.json').read_text(encoding='utf-8'))
    por_clipe = {c['clipe']: c for c in cenas['clipes']}

    # 1. clipes
    esperados = sum(len(chaves(n)) for n in EXPLORADOR_VIDEO)
    if len(clipes) != esperados or len(por_aula) != len(EXPLORADOR_VIDEO):
        erro(f'esperava {len(EXPLORADOR_VIDEO)} aulas e {esperados} clipes nos roteiros, achei {len(por_aula)} e {len(clipes)}')
    for chave in clipes:
        if chave not in por_clipe:
            erro(f'{chave}: está no roteiro e falta no cenas.json')
    for chave in por_clipe:
        if chave not in clipes:
            erro(f'{chave}: está no cenas.json e não existe nos roteiros')

    # 7b. as vozes na fonte (o Explorador não tem checar.py)
    quem_id = {'h': 'helena', 'd': 'dede-crianca', 'b': 'debinha-crianca', 'z': 'zappy'}
    for n, v in sorted(EXPLORADOR_VIDEO.items()):
        montados = []
        for i, c in enumerate(v['clipes']):
            fala_fonte, linhas = montar(c)
            montados.append((c, linhas))
            erros.extend(conferir_clipe(f'aula {n}, clipe {i + 1} ({c["titulo"]})', c, fala_fonte, linhas, quem_id, abertura=n == 1 and i == 0))
        erros.extend(conferir_aula(n, montados))

    # 3. fala do roteiro = .elevenlabs.txt = fonte
    for n, (roteiro, falas) in por_aula.items():
        voz = roteiro.with_name(roteiro.name.replace('.roteiro.md', '.elevenlabs.txt')).read_text(encoding='utf-8')
        if voz != '\n\n[long pause]\n\n'.join(falas) + '\n':
            erro(f'{roteiro.name}: a fala do roteiro não é igual ao .elevenlabs.txt')
        for linha in voz.splitlines():
            if linha.strip() and not linha.lstrip().startswith('['):
                erro(f'{roteiro.name}: linha do .elevenlabs.txt sem tag de voz no começo: {linha[:60]}')
        for fala, c in zip(falas, EXPLORADOR_VIDEO[n]['clipes']):
            fonte, _ = montar(c)
            if re.sub(r'\s+', ' ', fonte).strip() != fala:
                erro(f'{roteiro.name}: a fala de "{c["titulo"]}" não é a da fonte (rode gerar_conteudo.py --faixa explorador)')

    pausas_no_md = 0
    for chave, rot in clipes.items():
        fala = rot['fala']
        c = por_clipe.get(chave)
        # 8. linguagem
        if any(ch in fala for ch in ('\u2014', '\u2013', '\u2015')):
            erro(f'{chave}: travessão na fala')
        for padrao, motivo in ((r'\bcrianças?\b', 'chama quem assiste de criança'), (r'\baperte\b', '"aperte" (use clique ou toque)'),
                               (r'\bpause o vídeo\b', '"pause o vídeo" (a pausa é da edição)'), (r'\bvezes\s+(?:\d|um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|cem)\b', 'multiplicação como conta pronta'),
                               (r'\bdividido por\b', 'divisão como conta pronta')):
            if rot['aula'] >= 22 and 'conta pronta' in motivo:
                continue
            if re.search(padrao, sem_tags(fala), re.I):
                erro(f'{chave}: {motivo}')
        if not re.search(r'\b(Dedé|Debinha)\b', fala):
            erro(f'{chave}: nenhuma fala cita o Dedé ou a Debinha')
        # 5. Na tela
        citacoes = re.findall(r'No "([^"]+)"', rot['natela'])
        if len(citacoes) < 4:
            erro(f'{chave}: o Na tela tem menos de 4 momentos')
        for citacao in citacoes:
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
        if curtas != len(com_pausa) or curtas < 2:
            erro(f'{chave}: {curtas} [short pause] na fala e {len(com_pausa)} pausas de participação no cenas.json (mínimo 2)')
        for ancora in com_pausa:
            depois = fala[fala.index(ancora) + len(ancora):]
            if '[short pause]' not in depois:
                erro(f'{chave}: a pausa marcada em "{ancora}" não tem [short pause] depois dela')
        ultima = c['eventos'][-1]['ancora'] if c['eventos'] else None
        if ultima not in com_pausa:
            erro(f'{chave}: o último momento não é uma pausa de participação')
        if not c.get('terminaEm'):
            erro(f'{chave}: sem terminaEm')
        # 7. elenco, vozes e vocabulário
        for problema in conferir_zappy(c, sem_tags(fala)) + conferir_criancas(c, sem_tags(fala)) + conferir_pausas(c, sem_tags(fala)):
            erro(f'{chave}: {problema}')
        for e in c['elenco']:
            if e not in storyboards.ELENCO:
                erro(f'{chave}: elenco fora do curso ({e})')
        if not {'dede-crianca', 'debinha-crianca'} & set(c['elenco']):
            erro(f'{chave}: sem Dedé nem Debinha no elenco')
        for p in c['planos']:
            if p['plano'] not in storyboards.PLANOS or p.get('transicao') not in storyboards.TRANSICOES:
                erro(f'{chave}: plano ou transição fora do vocabulário ({p})')
        for e in c['eventos']:
            if 'pose' in e and e['pose'] not in (POSES_DO_ZAPPY if e['alvo'] == 'zappy' else storyboards.POSES):
                erro(f'{chave}: pose fora do vocabulário ({e["pose"]})')
            if 'expressao' in e and e['expressao'] not in storyboards.EXPRESSOES:
                erro(f'{chave}: expressão fora do vocabulário ({e["expressao"]})')
            if 'mecanismo' in e and e['mecanismo'] not in storyboards.MECANISMOS:
                erro(f'{chave}: mecanismo fora do vocabulário ({e["mecanismo"]})')
            if e.get('alvo') in ('dede-crianca', 'debinha-crianca', 'zappy') and e['alvo'] not in c['elenco']:
                erro(f'{chave}: {e["alvo"]} atua sem estar no elenco')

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

    # 6. rever do Faça você e 9. aposentadorias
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
            for numero in numeros_da_resposta(m['interaction']):
                if re.search(rf'(?<!\d){numero}(?!\d)', rever):
                    erro(f'{roteiro.name}: o rever de "{m["title"]}" traz o número da resposta ({numero})')
        blocos = {b['key'] for b in manifesto['blocks']}
        for chave in aposentados(n):
            if chave not in manifesto.get('retireBlockKeys', []):
                erro(f'{roteiro.name}: {chave} não está no retireBlockKeys')
            if chave in blocos:
                erro(f'{roteiro.name}: {chave} aposentado e ainda nos blocos')

    # 10. em dia com a fonte
    for nome, texto in storyboards.montar_arquivos().items():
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
    print(json.dumps(dict(clipes=len(clipes), comZappy=sum('zappy' in c['elenco'] for c in cenas['clipes']),
                          comDedeOuDebinha=sum(any(e.get('pose') == 'falando' and e['alvo'] != 'zappy' for e in c['eventos']) for c in cenas['clipes']),
                          ancoras=sum(len(c['planos']) + len(c['eventos']) for c in cenas['clipes']),
                          pausasDeParticipacao=total_pausas, linhasDeStoryboardComPausa=pausas_no_md,
                          segundosEstimados=sum(c['duracaoEstimadaS'] for c in cenas['clipes'])), ensure_ascii=False))


if __name__ == '__main__':
    main()
