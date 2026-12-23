"""Confere os roteiros de produção e a fala copiável da fonte única dos cursos."""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'aulas-interativas'
LEGADO = re.compile(r'Concluir fase|Próxima (?:fase|seção|etapa)|Mapa da Aventura|Caderno do Aluno|Enviar para o professor', re.I)
CLIP = re.compile(r'^\*\*Clipe:\*\* `([^`]+)`\s*$', re.M)
FALA = re.compile(r'\*\*Fala para ElevenLabs:\*\*\s*\n```text\r?\n([\s\S]*?)\r?\n```')
# Cursos para pais: desde 19/11/2026 a voz também é gerada no ElevenLabs (avatar da Helena), então
# valem a mesma fala com tags e o mesmo .elevenlabs.txt dos cursos das crianças. A pasta só é
# distinguida para a contagem de manifestos e para recusar travessão na fala.
PASTA_PAIS = 'pais'
AULAS_DAS_CRIANCAS = 72
# Faixa Faísca da Cena Viva (C7, 07/12/2026): os manifestos saem do gerador como rascunhos
# importáveis no admin, com o vídeo planejado e sem roteiro de produção, porque a narração fica
# com a equipe. Fora de CURSOS_POR_PREFIXO pelo mesmo motivo. Quando a equipe escrever o roteiro
# de uma aula, ele passa a ser conferido aqui como os demais.
PASTA_FAIXA_FAISCA = 'criacao-de-jogos'
RASCUNHOS_DA_FAIXA_FAISCA = 7
TAGS = set(json.loads((Path(__file__).resolve().parent / 'qa/direcoes-voz.json').read_text(encoding='utf-8')))
NA_TELA = re.compile(r'^\*\*Na tela:\*\*\s*(.+)$', re.M)
# Como o EdiAula separa as frases do Na tela e acha a fala que cada uma espera (ESPEC-ROTEIRO, seção 9).
FRASE = re.compile(r'(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ"“*])')
FIM_DE_FRASE = re.compile(r'\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ"“*])')
CITACAO = re.compile(r'^(No|Do)\s+["“]([^"”]+)["”]')
ATE = re.compile(r'\baté o\s+["“]([^"”]+)["”]')
COLCHETE = re.compile(r'\[[^\]\n]*\]')


def dobrar(texto):
    sem_acento = ''.join(c for c in unicodedata.normalize('NFD', texto) if not unicodedata.combining(c))
    palavras = re.sub(r'[\W_]+', ' ', sem_acento.lower()).split()
    return ' ' + ' '.join(palavras) + ' '


def frases_do_na_tela(na_tela):
    """As frases do Na tela, como o EdiAula as separa: o ponto (ou ? e !) seguido de maiúscula fecha
    a frase, nunca dentro das aspas, onde fica a pontuação da fala citada. Aspas abertas até o fim:
    toda pontuação separa, como antes."""
    frases, inicio, aberta, i = [], 0, False, 0
    while i < len(na_tela):
        c = na_tela[i]
        if c == '“':
            aberta = True
        elif c == '”':
            aberta = False
        elif c == '"':
            aberta = not aberta
        elif not aberta and c in '.!?':
            fim = FIM_DE_FRASE.match(na_tela, i + 1)
            if fim:
                frases.append(na_tela[inicio:i + 1])
                inicio = i = fim.end()
                continue
        i += 1
    if aberta:
        return [f.strip() for f in FRASE.split(na_tela) if f.strip()]
    frases.append(na_tela[inicio:])
    return [f.strip() for f in frases if f.strip()]


def citacoes_fora_da_fala(na_tela, fala):
    """As citações do Na tela que a fala da parte não diz: o robô não acharia o tempo delas."""
    dita = dobrar(COLCHETE.sub(' ', fala))
    faltam = []
    for frase in frases_do_na_tela(na_tela.strip()):
        m = CITACAO.match(COLCHETE.sub(' ', frase).strip())
        if not m:
            continue
        citadas = [m.group(2)]
        if m.group(1) == 'Do':
            citadas += ATE.findall(COLCHETE.sub(' ', frase))
        faltam += [c for c in citadas if dobrar(c).strip() and dobrar(c) not in dita]
    return faltam


def extrair_falas(body):
    return '\n\n'.join(m.group(1).strip() for m in FALA.finditer(body))


def audit(path):
    manifest = json.loads(path.read_text(encoding='utf-8'))
    script_path = path.with_name(path.name.replace('.manifesto.json', '.roteiro.md'))
    if not script_path.exists():
        return [f'{script_path.name}: roteiro ausente'], None
    script = script_path.read_text(encoding='utf-8').replace('\r\n', '\n')
    pais = path.parent.parent.name == PASTA_PAIS
    fala_re = FALA
    videos = {b['key'] for b in manifest['blocks'] if b.get('plannedVideo')}
    expected = [k for s in manifest['sections'] for k in s['blockKeys'] if k in videos]
    markers = list(CLIP.finditer(script))
    found = [m.group(1) for m in markers]
    errors = []
    if found != expected or len(found) != len(set(found)):
        errors.append(f'{script_path.name}: clipes ausentes, repetidos ou fora da ordem: {found} != {expected}')
    falas = []
    for i, marker in enumerate(markers):
        body = script[marker.end():markers[i + 1].start() if i + 1 < len(markers) else len(script)]
        matches = list(fala_re.finditer(body))
        if len(matches) != 1:
            errors.append(f'{script_path.name}/{marker.group(1)}: precisa de um bloco integral de fala')
            continue
        texto = matches[0].group(1).strip()
        if not texto:
            errors.append(f'{script_path.name}/{marker.group(1)}: fala vazia')
        if re.search(r'<\/?(?:break|speak|prosody)\b', texto, re.I):
            errors.append(f'{script_path.name}: SSML indevido no v4')
        if pais and ('—' in texto or '–' in texto):
            errors.append(f'{script_path.name}/{marker.group(1)}: travessão na fala')
        for tag in re.findall(r'\[[^\]\n]+\]', texto):
            if tag not in TAGS:
                errors.append(f'{script_path.name}: tag fora do contrato de produção: {tag}')
        sem_tags = re.sub(r'\[[^\]\n]+\]', '', texto)
        if '[' in sem_tags or ']' in sem_tags:
            errors.append(f'{script_path.name}: colchetes de tag incompletos')
        if re.search(r'^(?:#{1,6}\s|\*\*|Professora:|Professor:|Na tela:|Debinha:|Dedé:|Helena:)', texto, re.M):
            errors.append(f'{script_path.name}: informação de produção na fala')
        if LEGADO.search(sem_tags):
            errors.append(f'{script_path.name}: rótulo antigo na fala: {LEGADO.search(sem_tags).group(0)}')
        for paragraph in re.split(r'\n\s*\n', texto):
            if paragraph.strip() and not paragraph.lstrip().startswith('['):
                errors.append(f'{script_path.name}: segmento sem direção vocal')
        for na_tela in NA_TELA.findall(body):
            if na_tela.count('[') != na_tela.count(']'):
                errors.append(f'{script_path.name}/{marker.group(1)}: colchetes incompletos no Na tela')
            for citada in citacoes_fora_da_fala(na_tela, texto):
                errors.append(f'{script_path.name}/{marker.group(1)}: o Na tela cita "{citada}", que não está na fala da parte')
        falas.append(texto)
    full = '\n\n[long pause]\n\n'.join(falas) + '\n'
    txt = path.with_name(path.name.replace('.manifesto.json', '.elevenlabs.txt'))
    if not txt.exists() or txt.read_text(encoding='utf-8') != full:
        errors.append(f'{txt.name}: fala copiável ausente ou desatualizada')
    for section in manifest['sections']:
        if not any(k in videos for k in section['blockKeys']):
            # Quiz, certificado ou recado sem vídeo não viram um novo clipe por causa do modelo.
            continue
        required = section.get('completion', {}).get('blockIds', [])
        if section.get('externalTool') and required and all(k in videos for k in required):
            scoped = [falas[found.index(k)] for k in section['blockKeys'] if k in found]
            if not any('Pause aqui' in t or 'pausa' in t.lower() for t in scoped):
                errors.append(f'{script_path.name}/{section["key"]}: falta encaminhamento para a ferramenta externa')
    return errors, (script_path.name, len(expected), len(found), [])


if __name__ == '__main__':
    prefix = sys.argv[1] if len(sys.argv) > 1 else ''
    paths = sorted(p for p in [*ROOT.glob('*/*/*.manifesto.json'), *ROOT.glob(f'faisca/{PASTA_FAIXA_FAISCA}/*/*.manifesto.json')] if not prefix or p.name.startswith(prefix))
    faixa = [p for p in paths if p.parent.parent.name == PASTA_FAIXA_FAISCA]
    criancas = [p for p in paths if p.parent.parent.name not in (PASTA_PAIS, PASTA_FAIXA_FAISCA)]
    if not paths or (not prefix and len(criancas) != AULAS_DAS_CRIANCAS):
        raise SystemExit(f'ERRO: quantidade de manifestos inesperada: {len(criancas)} das crianças ({len(paths)} no total)')
    if not prefix and len(faixa) != RASCUNHOS_DA_FAIXA_FAISCA:
        raise SystemExit(f'ERRO: quantidade de manifestos inesperada na faixa Faísca: {len(faixa)}')
    rascunhos = [p for p in faixa if not p.with_name(p.name.replace('.manifesto.json', '.roteiro.md')).exists()]
    paths = [p for p in paths if p not in rascunhos]
    if rascunhos:
        print(len(rascunhos), 'rascunhos da faixa Faísca sem roteiro (narração com a equipe)')
    all_errors = []
    total = 0
    for path in paths:
        errors, summary = audit(path)
        if summary:
            print(*summary[:3])
            total += summary[2]
        all_errors.extend(errors)
    for error in all_errors:
        print('ERRO:', error)
    print('TOTAL:', total, 'clipes;', len(paths), 'aulas;', len(all_errors), 'erros')
    raise SystemExit(bool(all_errors))
