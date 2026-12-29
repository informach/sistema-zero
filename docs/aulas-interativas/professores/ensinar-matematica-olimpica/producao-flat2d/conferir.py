"""Confere a produção flat 2D de Como ensinar matemática para olimpíadas (professores e educadores) contra a fonte, os
roteiros, os manifestos e as práticas: o verificador único do curso, para rodar no fim de qualquer mudança.

    python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/conferir.py

1. Os roteiros têm 30 clipes (3 por aula, `ideia`, `caso` e `aplicar`), todos no cenas.json, e só eles.
2. Toda âncora do cenas.json (planos e eventos) existe uma vez só, literalmente, na fala do clipe.
3. A fala de cada roteiro é igual ao .elevenlabs.txt (partes separadas por [long pause]), com uma tag de voz no
   começo de cada parte, e igual à fala montada da fonte (`professores_video/`).
4. Cada [short pause] tem uma pausa de participação marcada (pausaS, sempre do Júlio), e o último momento de cada
   clipe é uma pausa: o vídeo termina com a vez de quem assiste. A pausa vem depois de uma pergunta ou de um pedido.
5. Cada citação do Na tela existe na fala da parte.
6. A fala: sem algarismo, sem travessão, sem "pause o vídeo", sem "Concluir aula", sem a Helena (o Júlio conduz este
   curso); o terceiro clipe de cada aula fala do que fazer "nesta semana" e passa ao Faça você.
7. As vozes pelo contrato comum (`zappy_no_video.py`), com o Júlio no lugar da Helena: o `vozes_no_video.py` das
   faixas prende a pausa e a resposta ao Zappy à Helena (`h`), e por isso as mesmas regras são conferidas aqui com o
   Júlio (`j`). A abertura do curso com o Júlio, o Zappy falando, "Boa pergunta, Zappy!" e "Vamos começar?"; o Zappy
   só na abertura (adultos: raramente no vídeo); o Dedé ou a Debinha falando em exatamente um clipe por aula, nunca no
   clipe do Zappy, na abertura ou na pausa, com até dez palavras na versão criança e catorze nas outras; o Dedé e a
   Debinha de cada aula na versão da faixa da turma; ninguém além do Zappy, do Dedé e da Debinha com a pose `falando`;
   as falas nos lotes de `../vozes/`.
8. As duas práticas de cada aula (`praticas-adultos/professores.txt`): a resposta não aparece na fala nem no apoio; as
   três alternativas são diferentes; a certa não é a mais longa em mais de 6 das 20 nem a mais curta em mais de 6;
   nenhuma prática repete um enunciado do simulado final.
9. Os manifestos: seções `ideia`, `caso`, `aplicar` e `faca-voce`, nessa ordem, e os três vídeos com as chaves de
   sempre.
10. Os storyboards, o cenas.json, o README e os lotes de voz estão em dia com o `storyboards.py`.
11. O ALINHAMENTO.md tem uma linha por aula e todo código da BNCC citado existe
    (`docs/referencias/bncc-habilidades.json`).
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

PASTA = Path(__file__).resolve().parent
sys.path.insert(0, str(PASTA))
import storyboards  # noqa: E402
from professores_video import PROFESSORES_VIDEO, TURMAS, chaves, montar  # noqa: E402
from zappy_no_video import POSES as POSES_DO_ZAPPY, conferir_criancas, conferir_zappy  # noqa: E402

CURSO = storyboards.CURSO
ROOT = storyboards.ROOT
PRATICAS = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/professores.txt'
SIMULADO = ROOT / 'docs/aulas-interativas-tecnico/avaliacoes-adultas/matematica-educadores.txt'
N_PRATICAS = 20
erros = []


def erro(msg):
    erros.append(msg)


def sem_tags(fala):
    return storyboards.sem_tags(fala)


def normal(texto):
    t = unicodedata.normalize('NFKD', texto.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9 ]+', ' ', t).split()


def falas(linhas):
    """[(letra, frase)] de quem fala com a própria voz no clipe, na ordem."""
    return [(quem, l['ancora']) for l in linhas for quem, pose, _ in storyboards.atores(l['atuacao']) if pose == 'falando']


def ler_roteiros():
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


def conferir_vozes(chave, fonte, fala, linhas, abertura):
    """As regras de `vozes_no_video.conferir_clipe`, com o Júlio no lugar da Helena."""
    texto = sem_tags(fala)
    _, eventos = storyboards.eventos_do_clipe(fonte, linhas)
    cena = dict(elenco=fonte['elenco'], eventos=eventos)
    for p in conferir_zappy(cena, texto) + conferir_criancas(cena, texto):
        erro(f'{chave}: {p}')
    for l in linhas:
        for quem, pose, _ in storyboards.atores(l['atuacao']):
            if quem == 'z' and (pose not in POSES_DO_ZAPPY or l['pausaS']):
                erro(f'{chave}: o Zappy fora da arte oficial ou na pausa ({pose})')
            if pose == 'falando' and quem not in ('z', 'd', 'b'):
                erro(f'{chave}: só o Zappy, o Dedé e a Debinha têm a pose falando ({quem})')
    for quem, frase in falas(linhas):
        if re.search(r'\d', frase):
            erro(f'{chave}: algarismo na fala de quem fala com a própria voz ("{frase}")')
    segs = fonte['segmentos']
    for k, sg in enumerate(segs):
        if sg['linha'] is not None and 'z:falando' in sg['linha']['atuacao']:
            seguinte = segs[k + 1]['texto'] if k + 1 < len(segs) else ''
            if 'Zappy' not in seguinte:
                erro(f'{chave}: depois da fala do Zappy, o Júlio responde pelo nome (“Boa pergunta, Zappy!”)')
    # A pausa é do Júlio: a âncora da pausa tem o Júlio em escuta, e ninguém fala nela.
    for l in linhas:
        if l['pausaS'] and not any(q == 'j' and p == 'escuta' for q, p, _ in storyboards.atores(l['atuacao'])) and l['atuacao']:
            erro(f'{chave}: na pausa, o Júlio fica em escuta ("{l["ancora"]}")')
    if abertura:
        if 'Vamos começar?' not in fala or not any(q == 'z' for q, _ in falas(linhas)) or not texto.startswith('Oi, eu sou o Júlio.'):
            erro(f'{chave}: o primeiro clipe do curso abre com o Júlio, o Zappy falando e “Vamos começar?”')
    elif 'zappy' in fonte['elenco']:
        erro(f'{chave}: para adultos, o Zappy só entra na abertura do curso')


def conferir_praticas(falas_por_aula):
    linhas = [l for l in PRATICAS.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
    if len(linhas) != N_PRATICAS:
        erro(f'professores.txt: esperava {N_PRATICAS} práticas, achei {len(linhas)}')
        return
    simulado = {l.split('|')[1].strip() for l in SIMULADO.read_text(encoding='utf-8').splitlines() if l.strip()}
    mais_longa = mais_curta = 0
    for i, linha in enumerate(linhas):
        n = i // 2 + 1
        pergunta, apoio, resposta, a, b, _ = (c.strip() for c in linha.split('|'))
        if len({resposta, a, b}) != 3:
            erro(f'prática {i + 1}: alternativas repetidas')
        if resposta.endswith('.'):
            erro(f'prática {i + 1}: a resposta termina com ponto (o roteiro já põe o ponto)')
        palavras = ' '.join(normal(resposta))
        if palavras in ' '.join(normal(sem_tags(' '.join(falas_por_aula.get(n, []))))):
            erro(f'prática {i + 1} (aula {n}): a resposta aparece na fala do vídeo')
        if palavras in ' '.join(normal(apoio)):
            erro(f'prática {i + 1}: a resposta aparece no apoio')
        tamanhos = [len(resposta), len(a), len(b)]
        mais_longa += len(resposta) == max(tamanhos) and tamanhos.count(max(tamanhos)) == 1
        mais_curta += len(resposta) == min(tamanhos) and tamanhos.count(min(tamanhos)) == 1
        if pergunta in simulado:
            erro(f'prática {i + 1}: o enunciado é do simulado final')
    if mais_longa > 6 or mais_curta > 6:
        erro(f'práticas: a resposta é a mais longa em {mais_longa} e a mais curta em {mais_curta} (máximo 6 cada)')
    return mais_longa, mais_curta


def main():
    clipes, por_aula = ler_roteiros()
    cenas = json.loads((PASTA / 'cenas.json').read_text(encoding='utf-8'))
    por_clipe = {c['clipe']: c for c in cenas['clipes']}
    total = 3 * len(PROFESSORES_VIDEO)

    # 1. clipes
    if len(clipes) != total:
        erro(f'esperava {total} clipes nos roteiros, achei {len(clipes)}')
    for chave in clipes:
        if chave not in por_clipe:
            erro(f'{chave}: está no roteiro e falta no cenas.json')
    for chave in por_clipe:
        if chave not in clipes:
            erro(f'{chave}: está no cenas.json e não existe no roteiro')

    falas_por_aula = {}
    for n in sorted(PROFESSORES_VIDEO):
        v = PROFESSORES_VIDEO[n]
        roteiro, falas_roteiro = por_aula.get(n, (None, []))
        if roteiro is None:
            erro(f'aula {n}: sem roteiro')
            continue
        # 3. fala = .elevenlabs.txt = fonte
        audio = roteiro.with_name(roteiro.name.replace('.roteiro.md', '.elevenlabs.txt')).read_text(encoding='utf-8')
        if [p.strip() for p in audio.split('[long pause]')] != falas_roteiro:
            erro(f'{roteiro.name}: a fala do roteiro difere do .elevenlabs.txt')
        da_turma = set(TURMAS[v['turma']][4])
        com_voz = 0
        for i, (key, fonte) in enumerate(zip(chaves(n), v['clipes'], strict=True)):
            chave = f'video-{n}-{key}'
            fala, linhas = montar(fonte)
            c = clipes.get(chave)
            if c is None:
                continue
            if c['fala'] != fala:
                erro(f'{chave}: a fala do roteiro difere da fonte (rode o gerador)')
            if not c['fala'].startswith('['):
                erro(f'{chave}: a parte começa sem tag de voz')
            texto = sem_tags(c['fala'])
            falas_por_aula.setdefault(n, []).append(c['fala'])
            # 2. âncoras
            cena = por_clipe.get(chave, dict(planos=[], eventos=[]))
            for item in cena['planos'] + cena['eventos']:
                if texto.count(item['ancora']) != 1:
                    erro(f'{chave}: a âncora "{item["ancora"]}" não aparece uma vez só na fala')
            # 4. pausas
            pausas = c['fala'].count('[short pause]')
            marcadas = sum(1 for l in linhas if l['pausaS'])
            if pausas != marcadas:
                erro(f'{chave}: {pausas} [short pause] na fala e {marcadas} pausas marcadas')
            if not linhas or not linhas[-1]['pausaS']:
                erro(f'{chave}: o último momento do clipe não é a vez de quem assiste')
            for l in linhas:
                if l['pausaS'] and not re.search(r'[?:]\s*$|[?]', l['ancora']):
                    erro(f'{chave}: a pausa vem sem pergunta ou pedido ("{l["ancora"]}")')
            if any(e.get('pausaS') and e.get('alvo') != 'julio' for e in cena['eventos']):
                erro(f'{chave}: a pausa de participação é do Júlio')
            # 5. Na tela
            for citado in re.findall(r'No "([^"]+)"', c['natela']):
                if citado not in c['fala']:
                    erro(f'{chave}: o Na tela cita "{citado}", que não está na fala')
            # 6. a fala
            if re.search(r'\d', texto):
                erro(f'{chave}: algarismo na fala')
            if re.search('[\u2013\u2014]', c['fala']):
                erro(f'{chave}: travessão na fala')
            if re.search(r'pause o v[ií]deo|concluir aula', texto, re.I):
                erro(f'{chave}: "pause o vídeo" ou "Concluir aula" na fala')
            if 'Helena' in texto:
                erro(f'{chave}: a Helena na fala (o Júlio conduz este curso)')
            if key == 'aplicar' and ('Nesta semana' not in texto or 'Faça você' not in texto):
                erro(f'{chave}: o terceiro clipe fala do que fazer nesta semana e passa ao Faça você')
            # 7. vozes
            conferir_vozes(chave, fonte, fala, linhas, abertura=n == 1 and i == 0)
            criancas = {e for e in fonte['elenco'] if e.startswith(('dede', 'debinha'))}
            if not criancas <= da_turma:
                erro(f'{chave}: o Dedé e a Debinha da aula {n} são da turma {v["turma"]} ({sorted(da_turma)}), não {sorted(criancas - da_turma)}')
            if fonte['turma'] not in (None, v['turma']):
                erro(f'{chave}: a turma do clipe ({fonte["turma"]}) não é a da aula ({v["turma"]})')
            com_voz += any(q in ('b', 'd') for q, _ in falas(linhas))
        if com_voz != 1:
            erro(f'aula {n}: o Dedé ou a Debinha falam em exatamente um clipe (achei {com_voz})')

    longa_curta = conferir_praticas(falas_por_aula)

    # 7. os lotes de voz têm exatamente as falas do curso
    for arquivo, texto in storyboards.lotes(cenas['clipes']).items():
        alvo = CURSO / 'vozes' / arquivo
        if not alvo.exists() or alvo.read_text(encoding='utf-8') != texto:
            erro(f'vozes/{arquivo}: fora do storyboards.py (rode-o)')

    # 9. manifestos
    for n, v in sorted(PROFESSORES_VIDEO.items()):
        m = json.loads((CURSO / 'aulas' / f'{n:02d}-{v["id"]}.manifesto.json').read_text(encoding='utf-8'))
        if [s['key'] for s in m['sections']] != ['ideia', 'caso', 'aplicar', 'faca-voce']:
            erro(f'aula {n}: seções fora da ordem ({[s["key"] for s in m["sections"]]})')
        videos = [b['key'] for b in m['blocks'] if 'plannedVideo' in b]
        if videos != [f'video-{n}-{k}' for k in chaves(n)]:
            erro(f'aula {n}: vídeos {videos}')

    # 10. storyboards em dia
    for nome, texto in storyboards.montar_arquivos().items():
        alvo = PASTA / nome
        atual = alvo.read_text(encoding='utf-8') if alvo.exists() else None
        if atual is None or (json.loads(atual) != json.loads(texto) if nome.endswith('.json') else atual != texto):
            erro(f'{nome}: fora do storyboards.py (rode-o)')

    # 11. ALINHAMENTO
    alinhamento = (PASTA / 'ALINHAMENTO.md').read_text(encoding='utf-8')
    for n in PROFESSORES_VIDEO:
        if not re.search(rf'^\| {n} ', alinhamento, re.M):
            erro(f'ALINHAMENTO.md: falta a linha da aula {n}')
    bncc = {h['code'] for h in json.loads((ROOT / 'docs/referencias/bncc-habilidades.json').read_text(encoding='utf-8'))['habilidades']}
    for codigo in set(re.findall(r'\b(?:E[FM]\d{2}[A-Z]{2,3}\d{2,3}|EI\d{2}[A-Z]{2}\d{2})\b', alinhamento)):
        if codigo not in bncc:
            erro(f'ALINHAMENTO.md: {codigo} não existe na BNCC')

    if erros:
        print('\n'.join(erros))
        print(f'{len(erros)} problema(s).')
        sys.exit(1)
    zappy = sum('zappy' in c['elenco'] for c in cenas['clipes'])
    pausas = sum(1 for c in cenas['clipes'] for e in c['eventos'] if e.get('pausaS'))
    print(f'{len(clipes)} clipes, {len(PROFESSORES_VIDEO)} aulas, {N_PRATICAS} práticas: tudo confere. Zappy em {zappy} clipe; '
          f'Dedé ou Debinha em {len(PROFESSORES_VIDEO)}; {pausas} pausas; a resposta é a mais longa em {longa_curta[0]} e a mais curta em {longa_curta[1]} práticas.')


if __name__ == '__main__':
    main()
