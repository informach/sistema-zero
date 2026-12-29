"""Monta a leitura a partir das falas e dos blocos do curso, sem duplicar a autoria."""
import json
import re
from pathlib import Path

curso = Path(__file__).resolve().parents[3] / 'aulas-interativas/pais/pensar-tambem-se-treina'
# Nos vídeos, o Zappy, a Debinha e o Dedé dizem a própria frase (producao-flat2d/cenas.json). Na leitura,
# essa frase vai entre aspas, para não parecer dita pela Helena.
cenas = json.loads((curso / 'producao-flat2d/cenas.json').read_text(encoding='utf-8'))
falas_do_elenco = {c['clipe']: [e['ancora'] for e in c['eventos'] if e.get('pose') == 'falando'] for c in cenas['clipes']}
saida = [
    '# Pensar também se treina',
    'Oito aulas para ler no seu ritmo. Você pode fazer uma pausa antes de cada solução e abrir as respostas dos desafios quando quiser. [Abrir a apostila](apostila.pdf).',
]
for arquivo in sorted(curso.glob('*.manifesto.json')):
    aula = json.loads(arquivo.read_text(encoding='utf-8'))
    numero = aula['lessonSlug'].rsplit('-', 1)[1]
    voz = curso / (aula['lessonSlug'] + '.elevenlabs.txt')
    falas = voz.read_text(encoding='utf-8').strip().split('[long pause]')
    blocos = {b['key']: b for b in aula['blocks']}
    titulo = f"Aula {numero} · {aula['title']}"
    saida.append(f'<a id="aula-{numero}"></a>\n\n## {titulo}')
    saida.insert(int(numero) + 1, f'[{titulo}](#aula-{numero})')
    for parte, fala in zip(aula['sections'], falas, strict=True):
        fala = re.sub(r'\[[^\]]+\] *', '', fala).strip()
        for frase in falas_do_elenco.get(parte['blockKeys'][0], []):
            fala = fala.replace(frase, f'“{frase}”')
        fala = re.sub(r' Clique em (Próxima parte|Concluir aula para continuar)\.$', '', fala)
        fala = fala.replace('Pause aqui se quiser escrever.', 'Faça uma pausa se quiser escrever.')
        fala = fala.replace('pause o vídeo', 'pare um instante').replace('pausa o vídeo', 'pare um instante')
        fala = fala.replace('logo abaixo do vídeo', 'a seguir').replace('abaixo do vídeo', 'a seguir')
        fala = fala.replace('na tela. Você pode guardar', 'na plataforma. Você pode guardar')
        saida.extend(['### ' + parte['title'], re.sub(r' +\n', '\n', fala)])
        for chave in parte['blockKeys']:
            conteudo = blocos[chave].get('content', {})
            if conteudo.get('kind') == 'rich_text':
                saida.append(conteudo['markdown'].replace('## ', '### '))
            if conteudo.get('kind') == 'quiz':
                saida.append('### Desafio rápido opcional')
                for q in conteudo['questions']:
                    saida.append('**' + q['prompt'] + '**')
                    saida.append('\n'.join(f"- {c['id'].upper()}. {c['label']}" for c in q['choices']))
                    certa = q['correctChoiceIds'][0].upper()
                    saida.append('<details><summary>Conferir a resposta</summary>\n\n'
                                 f"**{certa}.** {q['explanation']}\n\n</details>")
saida.append('[Consultar as fontes e os limites dos estudos](fontes.md)')
(curso / 'leitura.md').write_text('\n\n'.join(saida) + '\n', encoding='utf-8', newline='\n')
