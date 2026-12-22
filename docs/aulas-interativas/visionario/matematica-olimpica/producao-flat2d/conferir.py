"""Confere a produção flat 2D da Matemática do Visionário contra os roteiros e o jogo do core: o verificador único do
curso, para rodar no fim de qualquer mudança (fonte, roteiros, storyboards, manifestos e o jogo).

    python docs/aulas-interativas/visionario/matematica-olimpica/producao-flat2d/conferir.py

1. Os roteiros têm 107 clipes (3 nas aulas 1 a 23, 2 nas aulas 24 a 42), todos no cenas.json, e só eles.
2. Toda âncora do cenas.json (planos e eventos) e do storyboard existe literalmente na fala do clipe.
3. A fala de cada roteiro é igual ao .elevenlabs.txt (partes separadas por [long pause]), com uma tag de voz
   no começo de cada parte, e igual à fala montada da fonte (`visionario_video/`).
4. Cada [short pause] da fala tem uma pausa de participação marcada (pausaS), e o último momento de cada
   clipe é uma pausa: o vídeo termina com a vez de quem assiste.
5. Cada citação do Na tela existe na fala da parte.
6. A fonte passa no `visionario_video/checar.py` com o jogo dos manifestos E com o jogo do core
   (`AULAS_VISIONARIO`): convites, pausas, vocabulário, acervo, fala sem algarismos nem travessão, nenhuma resposta
   do Faça você dita, dois métodos comparados, o plano do jogo no cartão do plano, o quadro de fronteira antes do
   jogo, a prova em linhas no clipe 3 e o Rever (o mesmo da fonte e do core) citando frases dos vídeos que vêm
   antes do jogo, sem a resposta. O jogo dos manifestos é o do core (`faca-voce-visionario.ts --check`).
7. Elenco Helena, Dedé e Debinha na versão Visionário e, quando tem função, o Zappy; Dedé ou Debinha em todo
   clipe; as vozes pelo contrato comum (`zappy_no_video.py`: o Zappy fala com a voz dele, uma frase inteira, nunca
   na pausa; o Dedé ou a Debinha dizem uma frase curta, nunca no clipe do Zappy, na abertura nem na pausa); as
   falas em `../vozes/` (`zappy-videos`, `dede-videos` e `debinha-videos.elevenlabs.txt`).
8. Os manifestos aposentam os vídeos 3 a 6 antigos das aulas 1 a 23 (retireBlockKeys) sem tê-los nos blocos,
   e cada aula tem as seções na ordem certa.
9. Os storyboards, o cenas.json, o README e as falas do Zappy, do Dedé e da Debinha estão em dia com storyboards.py.
10. O ALINHAMENTO.md tem uma linha por aula, cada uma com ao menos uma habilidade (ou, sem habilidade que
    corresponda, a competência específica) da BNCC, e todo código citado existe
    na BNCC (`docs/referencias/bncc-habilidades.json`).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent
CURSO = PASTA.parent
sys.path.insert(0, str(PASTA))
import storyboards  # noqa: E402
from visionario_video import VISIONARIO_VIDEO, aposentados, chaves, montar  # noqa: E402
from visionario_video import checar  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy  # noqa: E402

ROOT = storyboards.ROOT
CLIPES = sum(len(chaves(n)) for n in range(1, 43))
erros = []


def erro(msg):
    erros.append(msg)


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


def main():
    clipes, por_aula = ler_roteiros()
    cenas = json.loads((PASTA / 'cenas.json').read_text(encoding='utf-8'))
    por_clipe = {c['clipe']: c for c in cenas['clipes']}

    # 1. clipes
    if len(clipes) != CLIPES:
        erro(f'esperava {CLIPES} clipes nos roteiros, achei {len(clipes)}')
    for chave in clipes:
        if chave not in por_clipe:
            erro(f'{chave}: está no roteiro e falta no cenas.json')
    for chave in por_clipe:
        if chave not in clipes:
            erro(f'{chave}: está no cenas.json e não existe nos roteiros')

    # 3. fala do roteiro = .elevenlabs.txt = fonte
    for n, (roteiro, falas) in por_aula.items():
        voz = roteiro.with_name(roteiro.name.replace('.roteiro.md', '.elevenlabs.txt')).read_text(encoding='utf-8')
        if voz != '\n\n[long pause]\n\n'.join(falas) + '\n':
            erro(f'{roteiro.name}: a fala do roteiro não é igual ao .elevenlabs.txt')
        for linha in voz.splitlines():
            if linha.strip() and not linha.lstrip().startswith('['):
                erro(f'{roteiro.name}: linha do .elevenlabs.txt sem tag de voz no começo: {linha[:60]}')
        for fala, c in zip(falas, VISIONARIO_VIDEO[n]['clipes']):
            fonte, _ = montar(c)
            if re.sub(r'\s+', ' ', fonte).strip() != fala:
                erro(f'{roteiro.name}: a fala de "{c["titulo"]}" não é a da fonte (rode gerar_conteudo.py --faixa visionario)')

    pausas_no_md = 0
    for chave, rot in clipes.items():
        fala = rot['fala']
        c = por_clipe.get(chave)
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
        # 7. elenco
        for e in c['elenco']:
            if e not in storyboards.ELENCO:
                erro(f'{chave}: elenco fora do curso ({e})')
        if not {'dede-visionario', 'debinha-visionario'} & set(c['elenco']):
            erro(f'{chave}: sem Dedé nem Debinha no elenco')
        for problema in conferir_zappy(c, storyboards.sem_tags(fala)) + conferir_criancas(c, storyboards.sem_tags(fala)):
            erro(f'{chave}: {problema}')
        for e in c['eventos']:
            if e.get('alvo') in ('dede-visionario', 'debinha-visionario', 'zappy') and e['alvo'] not in c['elenco']:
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

    # 6. a fonte contra o jogo dos manifestos e 8. aposentadorias e ordem das seções
    jogo = {}
    for n, (roteiro, _) in por_aula.items():
        manifesto = json.loads(roteiro.with_name(roteiro.name.replace('.roteiro.md', '.manifesto.json')).read_text(encoding='utf-8'))
        momentos = next(b['content']['activity'] for b in manifesto['blocks'] if b['key'] == 'faca-voce')['momentos']
        jogo[n] = [dict(prompt=m['interaction']['prompt'], config=m['interaction']['config'], solution=m['interaction']['solution'], rever=m['rever']) for m in momentos]
        blocos = {b['key'] for b in manifesto['blocks']}
        for chave in aposentados(n):
            if chave not in manifesto.get('retireBlockKeys', []):
                erro(f'{roteiro.name}: {chave} não está no retireBlockKeys')
            if chave in blocos:
                erro(f'{roteiro.name}: {chave} aposentado e ainda nos blocos')
        secoes = [s['key'] for s in manifesto['sections']]
        esperado = ['ideia', 'ideia-1', 'faca-voce', 'conferir'] if n <= 23 else ['ideia', 'aplicar', 'faca-voce']
        if secoes != esperado:
            erro(f'{roteiro.name}: seções {secoes}, esperava {esperado}')
    problemas, _ = checar.conferir(sorted(jogo), jogo)
    erros.extend(problemas)
    # 6b. o mesmo contra o jogo do core, e os manifestos iguais ao core
    problemas, _ = checar.conferir(sorted(jogo), checar.catalogo())
    erros.extend(f'(core) {p}' for p in problemas)
    facavoce = subprocess.run(['bun', str(storyboards.PRODUCAO / 'faca-voce-visionario.ts'), '--check'], cwd=ROOT,
                              capture_output=True, text=True, encoding='utf-8')
    if facavoce.returncode:
        erro(f'o jogo dos manifestos não é o do core: {facavoce.stderr.strip() or facavoce.stdout.strip()}')

    # 10. alinhamento
    alinhamento = PASTA / 'ALINHAMENTO.md'
    if not alinhamento.exists():
        erro('ALINHAMENTO.md ausente')
    else:
        bncc = {h['code'] for h in json.loads((ROOT / 'docs/referencias/bncc-habilidades.json').read_text(encoding='utf-8'))['habilidades']}
        texto = alinhamento.read_text(encoding='utf-8')
        linhas = {int(m.group(1)): m.group(0) for m in re.finditer(r'^\| (\d+) [^|]*\|.*$', texto, re.M)}
        for n in range(1, 43):
            if n not in linhas:
                erro(f'ALINHAMENTO.md: falta a aula {n}')
            elif not re.search(r'\b(?:EM13MAT\d{3}|EF\d{2}MA\d{2})\b|competência específica \d', linhas[n]):
                erro(f'ALINHAMENTO.md: a aula {n} não declara habilidade nem competência da BNCC')
        for codigo in sorted(set(re.findall(r'\b(?:EM13MAT|EF\d{2}MA)\d{2,3}\b', texto))):
            if codigo not in bncc:
                erro(f'ALINHAMENTO.md: {codigo} não existe na BNCC (docs/referencias/bncc-habilidades.json)')

    # 9. em dia com a fonte (e as falas do Zappy, do Dedé e da Debinha nos lotes de voz)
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
