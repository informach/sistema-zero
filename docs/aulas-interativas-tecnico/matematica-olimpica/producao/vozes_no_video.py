"""As vozes do Zappy, do Dedé e da Debinha na fonte dos vídeos de Matemática, do Explorador ao Visionário, e do
Zappy, do André e da Débora (as versões adultas do Dedé e da Debinha) no Realizador.

Contrato: `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md` (seções Elenco, Zappy e A abertura do
curso), com as regras que dá para conferir por programa em `zappy_no_video.py`. Na fonte de cada faixa
(`<faixa>_video/`), `Z(...)` é a fala do Zappy e `V('d' ou 'b', ...)`, a do Dedé ou da Debinha (no Realizador,
`d` é o André e `b`, a Débora); a Helena grava o
clipe inteiro com essas frases, e a montagem troca cada uma pela tomada de quem fala.

Aqui, por clipe: as regras comuns (`conferir_zappy`, `conferir_criancas`); o Zappy na arte oficial, fora da pausa e
do palco do jogo; ninguém além do Dedé, da Debinha e do Zappy com a pose `falando`; depois da fala do Zappy, a
Helena responde pelo nome ("Boa pergunta, Zappy!"); a fala de cada um sem algarismos; o primeiro clipe do curso
abre com a Helena, o Zappy falando e "Vamos começar?". Por aula: o Zappy em um clipe no máximo, e o Dedé ou a
Debinha falando em um clipe no máximo. O `checar.py` de cada faixa usa estas funções (o Explorador, pelo
`conferir.py` da pasta `producao-flat2d/`).

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/vozes_no_video.py explorador   (confere e lista as falas)
"""
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ROOT = AQUI.parents[3]
sys.path.insert(0, str(AQUI))
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import POSES as POSES_DO_ZAPPY, conferir_criancas, conferir_zappy  # noqa: E402

# O que as frases do Zappy, do Dedé e da Debinha (com a resposta da Helena) somam ao teto de um clipe.
VOZ_S = 10
# A abertura do curso (25 a 30 s) vem antes da história, no primeiro clipe da aula 1.
ABERTURA_S = 35


def sem_tags(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def atores(linha):
    for parte in linha['atuacao'].split():
        quem, _, resto = parte.partition(':')
        yield quem, resto.partition('/')[0], parte


def eventos(linhas, quem_id):
    """Os eventos com pose de um clipe, como o `storyboards.py` os escreve no `cenas.json`."""
    out = []
    for l in linhas:
        for quem, pose, _ in atores(l):
            if quem in quem_id:
                e = dict(ancora=l['ancora'], alvo=quem_id[quem], pose=pose)
                if pose == 'falando' and l.get('tom'):
                    e['tom'] = l['tom']
                if quem == 'h' and l['pausaS']:
                    e['pausaS'] = l['pausaS']
                out.append(e)
    return out


def falas(linhas):
    """[(quem, frase)] de quem fala com a própria voz no clipe, na ordem ('z', 'd' ou 'b')."""
    return [(quem, l['ancora']) for l in linhas for quem, pose, _ in atores(l) if pose == 'falando']


def tem_voz(linhas):
    return bool(falas(linhas))


def conferir_clipe(nome, clipe, fala, linhas, quem_id, abertura=False):
    """Os problemas das vozes num clipe da fonte (`clipe`: o `C(...)`; `fala` e `linhas`: o que `montar` devolve)."""
    texto = sem_tags(fala)
    cena = dict(elenco=clipe['elenco'], eventos=eventos(linhas, quem_id))
    erros = [f'{nome}: {p}' for p in conferir_zappy(cena, texto) + conferir_criancas(cena, texto)]
    for l in linhas:
        for quem, pose, parte in atores(l):
            if quem == 'z' and (pose not in POSES_DO_ZAPPY or l['pausaS']):
                erros.append(f'{nome}: o Zappy fora da arte oficial ou na pausa ({parte})')
            if quem == 'z' and l['alvo'] == 'palco-do-jogo':
                erros.append(f'{nome}: o Zappy no palco do jogo, perto do resultado')
            if pose == 'falando' and quem not in ('z', 'd', 'b'):
                erros.append(f'{nome}: só o Zappy, o Dedé e a Debinha têm a pose falando ({parte})')
    for quem, frase in falas(linhas):
        if re.search(r'\d', frase):
            erros.append(f'{nome}: algarismo na fala de quem fala com a própria voz ("{frase}")')
    # A Helena não cita nem repete a fala do Zappy: ela responde pelo nome ("Boa pergunta, Zappy!").
    segs = clipe['segmentos']
    for k, sg in enumerate(segs):
        if sg['linha'] is not None and 'z:falando' in sg['linha']['atuacao']:
            seguinte = segs[k + 1]['texto'] if k + 1 < len(segs) else ''
            if 'Zappy' not in seguinte:
                erros.append(f'{nome}: depois da fala do Zappy, a Helena responde pelo nome (“Boa pergunta, Zappy!”)')
    if abertura and ('Vamos começar?' not in fala or not any(q == 'z' for q, _ in falas(linhas))):
        erros.append(f'{nome}: o primeiro clipe do curso abre com a Helena, o Zappy falando e “Vamos começar?” (STORYBOARD-EDISVG.md, A abertura do curso)')
    return erros


def conferir_aula(n, clipes_montados):
    """`clipes_montados`: [(clipe, linhas)] de uma aula. O Zappy e a fala do Dedé ou da Debinha, um clipe cada, no máximo."""
    erros = []
    com_zappy = sum('zappy' in c['elenco'] for c, _ in clipes_montados)
    com_crianca = sum(any(q in ('d', 'b') for q, _ in falas(linhas)) for _, linhas in clipes_montados)
    if com_zappy > 1:
        erros.append(f'aula {n}: o Zappy entra em {com_zappy} clipes; no máximo um por aula')
    if com_crianca > 1:
        erros.append(f'aula {n}: o Dedé ou a Debinha falam em {com_crianca} clipes; no máximo um por aula')
    return erros


NOME = {'z': 'Zappy', 'd': 'Dedé', 'b': 'Debinha'}
# No Realizador, os mesmos papéis são do André e da Débora.
NOME_DA_FAIXA = {'realizador': {'z': 'Zappy', 'd': 'André', 'b': 'Débora'}}


def falas_do_curso(fontes, chaves, montar, nomes=NOME):
    """[(clipe, quem, frase, função)] de todo o curso, na ordem (`fontes`: {aula: [clipe da fonte, ...]})."""
    out = []
    for n in sorted(fontes):
        for key, c in zip(chaves(n), fontes[n]):
            for l in montar(c)[1]:
                out += [(f'video-{n}-{key}', nomes[quem], l['ancora'], l['funcao']) for quem, pose, _ in atores(l) if pose == 'falando']
    return out


def secao_das_vozes(fontes, chaves, montar, faixa=None):
    """A seção do README do acervo com a fala de cada um, na ordem dos clipes."""
    if faixa == 'realizador':
        return ['## Onde o Zappy, o André e a Débora falam\n',
                'Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/andre-videos.elevenlabs.txt` e `../vozes/debora-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do André ou da Débora ela não repete nem conta.\n',
                '| Clipe | Quem | A fala | Função |', '| --- | --- | --- | --- |',
                *[f'| `{clipe}` | {quem} | “{frase}” | {funcao} |' for clipe, quem, frase, funcao in falas_do_curso(fontes, chaves, montar, NOME_DA_FAIXA['realizador'])], '']
    return ['## Onde o Zappy, o Dedé e a Debinha falam\n',
            'Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.\n',
            '| Clipe | Quem | A fala | Função |', '| --- | --- | --- | --- |',
            *[f'| `{clipe}` | {quem} | “{frase}” | {funcao} |' for clipe, quem, frase, funcao in falas_do_curso(fontes, chaves, montar)], '']


def main():
    import importlib
    faixa = sys.argv[1] if len(sys.argv) > 1 else sys.exit('uso: vozes_no_video.py <explorador|construtor|inventor|arquiteto|visionario|realizador>')
    nomes = NOME_DA_FAIXA.get(faixa, NOME)
    mod = importlib.import_module(f'{faixa}_video')
    video = getattr(mod, f'{faixa.upper()}_VIDEO')
    quem_id = {'h': mod.H, 'd': mod.D, 'b': mod.B, 'z': 'zappy'}
    erros, lista = [], []
    for n in sorted(video):
        montados = []
        for i, c in enumerate(video[n]['clipes']):
            fala, linhas = mod.montar(c)
            montados.append((c, linhas))
            erros += conferir_clipe(f'aula {n}, clipe {i + 1} ({c["titulo"]})', c, fala, linhas, quem_id, abertura=n == 1 and i == 0)
            lista += [(n, i + 1, nomes[q], f) for q, f in falas(linhas)]
        erros += conferir_aula(n, montados)
    for n, i, quem, f in lista:
        print(f'{n}.{i} {quem}: {f}')
    zappy = sorted({n for n, _, q, _ in lista if q == 'Zappy'})
    criancas = sorted({n for n, _, q, _ in lista if q != 'Zappy'})
    print(f'Zappy em {len(zappy)} de {len(video)} aulas; {nomes["d"]} ou {nomes["b"]} falando em {len(criancas)} aulas.')
    if erros:
        print('\n'.join(erros))
        print(f'{len(erros)} problema(s).')
        sys.exit(1)


if __name__ == '__main__':
    main()
