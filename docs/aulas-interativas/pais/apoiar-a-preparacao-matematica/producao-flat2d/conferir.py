"""Confere a produção flat 2D de Como acompanhar a preparação matemática (pais e responsáveis) contra a fonte, os
roteiros, os manifestos e as práticas: o verificador único do curso, para rodar no fim de qualquer mudança.

    python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/conferir.py

1. Os roteiros têm 24 clipes (3 por aula, `ideia`, `caso` e `aplicar`), todos no cenas.json, e só eles.
2. Toda âncora do cenas.json (planos e eventos) existe uma vez só, literalmente, na fala do clipe.
3. A fala de cada roteiro é igual ao .elevenlabs.txt (partes separadas por [long pause]), com uma tag de voz no
   começo de cada parte, e igual à fala montada da fonte (`pais_video/`).
4. Cada [short pause] tem uma pausa de participação marcada (pausaS), e o último momento de cada clipe é uma pausa:
   o vídeo termina com a vez de quem assiste. A pausa vem depois de uma pergunta ou de um pedido.
5. Cada citação do Na tela existe na fala da parte.
6. A fala: sem algarismo, sem travessão, sem "pause o vídeo", sem a palavra "pais", sem a Helena contar o que a
   Debinha, o Dedé ou o Zappy disseram; o terceiro clipe de cada aula fala do que fazer "nesta semana" e passa ao
   Faça você.
7. As vozes pelo contrato comum (`vozes_no_video.py` e `zappy_no_video.py`): a abertura do curso com a Helena, o
   Zappy e "Vamos começar?"; o Zappy em no máximo um clipe por aula e só onde a fonte o põe; a Debinha (até dez
   palavras) ou o Dedé (até catorze) falando em exatamente um clipe por aula, nunca no clipe do Zappy, na abertura
   ou na pausa; as falas em `../vozes/`.
8. As duas práticas de cada aula (`praticas-adultos/pais.txt`): a resposta não aparece na fala nem no apoio; as três
   alternativas são diferentes; a certa não é sempre a mais longa (no máximo 5 das 16) nem a mais curta (no máximo 5);
   nenhuma prática repete um enunciado do simulado final.
9. Os manifestos: seções `ideia`, `caso`, `aplicar` e `faca-voce`, nessa ordem; os três vídeos com as chaves de
   sempre; a aula 8 aposenta o certificado antigo (ele fica na seção própria, depois do simulado).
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
from pais_video import PAIS_VIDEO, B, D, H, J, chaves, montar  # noqa: E402
from vozes_no_video import conferir_aula, conferir_clipe, falas  # noqa: E402

CURSO = storyboards.CURSO
ROOT = storyboards.ROOT
SLUG = storyboards.SLUG
QUEM_ID = {'h': H, 'j': J, 'b': B, 'd': D, 'z': 'zappy'}
PRATICAS = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/pais.txt'
SIMULADO = ROOT / 'docs/aulas-interativas-tecnico/avaliacoes-adultas/matematica-responsaveis.txt'
erros = []


def erro(msg):
    erros.append(msg)


def sem_tags(fala):
    return storyboards.sem_tags(fala)


def normal(texto):
    t = unicodedata.normalize('NFKD', texto.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9 ]+', ' ', t).split()


def ler_roteiros():
    clipes, por_aula = {}, {}
    for roteiro in sorted(CURSO.glob(f'{SLUG}-*.roteiro.md')):
        n = int(roteiro.name[len(SLUG) + 1:len(SLUG) + 3])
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


def conferir_praticas(falas_por_aula):
    linhas = [l for l in PRATICAS.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
    if len(linhas) != 16:
        erro(f'pais.txt: esperava 16 práticas, achei {len(linhas)}')
        return
    simulado = {l.split('|')[1].strip() for l in SIMULADO.read_text(encoding='utf-8').splitlines() if l.strip()}
    mais_longa = mais_curta = 0
    for i, linha in enumerate(linhas):
        n = i // 2 + 1
        pergunta, apoio, resposta, a, b, _ = (c.strip() for c in linha.split('|'))
        if len({resposta, a, b}) != 3:
            erro(f'prática {i + 1}: alternativas repetidas')
        palavras = ' '.join(normal(resposta))
        if palavras in ' '.join(normal(sem_tags(' '.join(falas_por_aula[n])))):
            erro(f'prática {i + 1} (aula {n}): a resposta aparece na fala do vídeo')
        if palavras in ' '.join(normal(apoio)):
            erro(f'prática {i + 1}: a resposta aparece no apoio')
        tamanhos = [len(resposta), len(a), len(b)]
        mais_longa += len(resposta) == max(tamanhos) and tamanhos.count(max(tamanhos)) == 1
        mais_curta += len(resposta) == min(tamanhos) and tamanhos.count(min(tamanhos)) == 1
        if pergunta in simulado:
            erro(f'prática {i + 1}: o enunciado é do simulado final')
    if mais_longa > 5 or mais_curta > 5:
        erro(f'práticas: a resposta é a mais longa em {mais_longa} e a mais curta em {mais_curta} (máximo 5 cada)')


def main():
    clipes, por_aula = ler_roteiros()
    cenas = json.loads((PASTA / 'cenas.json').read_text(encoding='utf-8'))
    por_clipe = {c['clipe']: c for c in cenas['clipes']}

    # 1. clipes
    if len(clipes) != 24:
        erro(f'esperava 24 clipes nos roteiros, achei {len(clipes)}')
    for chave in clipes:
        if chave not in por_clipe:
            erro(f'{chave}: está no roteiro e falta no cenas.json')
    for chave in por_clipe:
        if chave not in clipes:
            erro(f'{chave}: está no cenas.json e não existe no roteiro')

    falas_por_aula = {}
    for n in sorted(PAIS_VIDEO):
        roteiro, falas_roteiro = por_aula.get(n, (None, []))
        if roteiro is None:
            erro(f'aula {n}: sem roteiro')
            continue
        # 3. fala = .elevenlabs.txt = fonte
        audio = roteiro.with_name(roteiro.name.replace('.roteiro.md', '.elevenlabs.txt')).read_text(encoding='utf-8')
        if [p.strip() for p in audio.split('[long pause]')] != falas_roteiro:
            erro(f'{roteiro.name}: a fala do roteiro difere do .elevenlabs.txt')
        montados = []
        for i, (key, fonte) in enumerate(zip(chaves(n), PAIS_VIDEO[n]['clipes'], strict=True)):
            chave = f'video-{n}-{key}'
            fala, linhas = montar(fonte)
            montados.append((fonte, linhas))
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
            # 5. Na tela
            for citado in re.findall(r'No "([^"]+)"', c['natela']):
                if citado not in c['fala']:
                    erro(f'{chave}: o Na tela cita "{citado}", que não está na fala')
            # 6. a fala
            if re.search(r'\d', texto):
                erro(f'{chave}: algarismo na fala')
            if re.search('[\u2013\u2014]', c['fala']):
                erro(f'{chave}: travessão na fala')
            if re.search(r'pause o v[ií]deo', texto, re.I):
                erro(f'{chave}: "pause o vídeo" na fala')
            if re.search(r'\bpais\b', texto, re.I):
                erro(f'{chave}: a palavra "pais" na fala (falar com você, sobre o seu filho)')
            if key == 'aplicar' and ('Nesta semana' not in texto or 'Faça você' not in texto):
                erro(f'{chave}: o terceiro clipe fala do que fazer nesta semana e passa ao Faça você')
            # 7. vozes, clipe a clipe
            erros.extend(conferir_clipe(chave, fonte, fala, linhas, QUEM_ID, abertura=n == 1 and i == 0))
        # 7. vozes, por aula: o contrato pede no máximo uma; o curso tem exatamente uma criança falando por aula.
        erros.extend(conferir_aula(n, montados))
        if sum(any(q in ('b', 'd') for q, _ in falas(l)) for _, l in montados) != 1:
            erro(f'aula {n}: a Debinha ou o Dedé falam em exatamente um clipe')

    conferir_praticas(falas_por_aula)

    # 9. manifestos
    for n, v in sorted(PAIS_VIDEO.items()):
        m = json.loads((CURSO / f'{SLUG}-{n:02d}-{v["id"]}.manifesto.json').read_text(encoding='utf-8'))
        if [s['key'] for s in m['sections']] != ['ideia', 'caso', 'aplicar', 'faca-voce']:
            erro(f'aula {n}: seções fora da ordem ({[s["key"] for s in m["sections"]]})')
        videos = [b['key'] for b in m['blocks'] if 'plannedVideo' in b]
        if videos != [f'video-{n}-{k}' for k in chaves(n)]:
            erro(f'aula {n}: vídeos {videos}')
        if (n == 8) != ('certificado' in m.get('retireBlockKeys', [])):
            erro(f'aula {n}: a aposentadoria do certificado só vale na aula 8')

    # 10. storyboards em dia
    for nome, texto in storyboards.montar_arquivos().items():
        alvo = PASTA / nome
        atual = alvo.read_text(encoding='utf-8') if alvo.exists() else None
        if atual is None or (json.loads(atual) != json.loads(texto) if nome.endswith('.json') else atual != texto):
            erro(f'{nome}: fora do storyboards.py (rode-o)')

    # 11. ALINHAMENTO
    alinhamento = (PASTA / 'ALINHAMENTO.md').read_text(encoding='utf-8')
    for n, v in PAIS_VIDEO.items():
        if not re.search(rf'^\| {n} ', alinhamento, re.M):
            erro(f'ALINHAMENTO.md: falta a linha da aula {n}')
    bncc = {h['code'] for h in json.loads((ROOT / 'docs/referencias/bncc-habilidades.json').read_text(encoding='utf-8'))['habilidades']}
    for codigo in set(re.findall(r'\bE[FM]\d{2}[A-Z]{2}\d{2}\b', alinhamento)):
        if codigo not in bncc:
            erro(f'ALINHAMENTO.md: {codigo} não existe na BNCC')

    if erros:
        print('\n'.join(erros))
        print(f'{len(erros)} problema(s).')
        sys.exit(1)
    zappy = sum('zappy' in c['elenco'] for c in cenas['clipes'])
    print(f'{len(clipes)} clipes, 8 aulas, 16 práticas: tudo confere. Zappy em {zappy} clipes; Debinha ou Dedé em 8.')


if __name__ == '__main__':
    main()
