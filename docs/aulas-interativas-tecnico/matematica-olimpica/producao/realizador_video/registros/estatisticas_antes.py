"""Consulta (não escreve nada): os números do curso de Matemática do Realizador ANTES da revisão de 22/12/2026, lidos
do `curso-editorial.json` do commit indicado (padrão: 10192feed3, o da staging local quando a revisão começou), e o "No
vídeo:" do jogo de antes (`AULAS_REALIZADOR_BASE`, igual ao `AULAS_REALIZADOR` de antes). São as evidências da seção "O curso inteiro" do REVIEW.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/estatisticas_antes.py [commit]
"""
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
COMMIT = sys.argv[1] if len(sys.argv) > 1 else '10192feed3'
CAMINHO = 'docs/aulas-interativas/realizador/matematica-olimpica/curso-editorial.json'
curso = json.loads(subprocess.run(['git', 'show', f'{COMMIT}:{CAMINHO}'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8'))
partes = [(a['numero'], p) for a in curso['aulas'] for p in a['partes']]
falas = [p['fala'] for _, p in partes]
palavras = sum(len(re.sub(r'\[[^\]]*\]', ' ', f).split()) for f in falas)
print(f'aulas: {len(curso["aulas"])}; clipes: {len(partes)}; palavras: {palavras}; minutos de fala corrida (2,4 palavras/s): {round(palavras / 2.4 / 60)}')
print('apresentador:', curso.get('apresentador'))
print('falas que citam André ou Débora:', sum(bool(re.search(r'Andr[ée]|D[ée]bora', f)) for f in falas))
for padrao in ['Pause o vídeo para preparar sua ideia', 'Pause para tentar', 'Pause para preparar sua ideia', 'Na biblioteca, você vai reencontrar',
               'Quando terminar, clique em Concluir aula']:
    print(f'"{padrao}":', sum(padrao in f for f in falas))
tags = Counter(len(re.findall(r'\[[a-z ,]+\]', f)) for f in falas)
print('tags de voz por fala:', dict(tags))
aberturas = Counter(re.sub(r'^\[[^\]]*\]\s*', '', f).split('. ')[0] for f in falas)
print('aberturas repetidas (5 ou mais vezes):')
for frase, n in aberturas.most_common():
    if n >= 5:
        print(f'  {n}x: {frase}')
titulos = Counter(p['titulo'] for _, p in partes)
print('títulos de parte repetidos:', {t: n for t, n in titulos.items() if n > 2})
objetivos = Counter(re.sub(r'(aplicar ).*?(, conferindo)', r'\1…\2', a['objetivo']) for a in curso['aulas'])
print('moldes de objetivo:', dict(objetivos.most_common(3)))
erros = Counter(a['erro'] for a in curso['aulas'])
print('erro mais repetido:', erros.most_common(1))
natela = Counter(p['naTela'][:60] for _, p in partes if isinstance(p['naTela'], str))
print('Na tela genérico (um texto só, sem citação da fala):', sum(natela.values()), '; os mais comuns:', natela.most_common(2))
algebra = [(n, m.group(0)) for n, p in partes for m in re.finditer(r'[^.?!]*\b(x|n) (mais|menos|vezes|ao quadrado|é igual)[^.?!]*', p['fala'])]
print('falas com álgebra pronta (x, n):', len(algebra))
infantis = [(n, m.group(0)) for n, p in partes for m in re.finditer(r'[^.?!]*(passarinho|dobro de 8|6 mais um número escondido|figurinhas)[^.?!]*', p['fala'])]
print('casos de anos iniciais (amostra):', infantis[:6])
codigo = ("import { AULAS_REALIZADOR_BASE } from './packages/core/src/activity-games/aulas-realizador';"
          "console.log(JSON.stringify(Object.fromEntries(Object.entries(AULAS_REALIZADOR_BASE).map(([a, m]) => [a, m.map((x) => x.rever)]))))")
rever = json.loads(subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
com_numero = {a: r for a, r in rever.items() if any(re.search(r'\d', x) for x in r)}
print(f'Rever do protótipo com algarismos: {len(com_numero)} aulas; amostra:', list(com_numero.items())[:5])
inventor = sum(any('No vídeo' in x for x in r) for r in rever.values())
print('Rever do protótipo que diz "No vídeo":', inventor)

# Os vídeos de antes diziam, em algarismos, resultados do momento 1 do jogo de antes (os `certo` de 10 para cima).
codigo = ("import { AULAS_REALIZADOR_BASE } from './packages/core/src/activity-games/aulas-realizador';"
          "console.log(JSON.stringify(Object.fromEntries(Object.entries(AULAS_REALIZADOR_BASE).map(([a, m]) => [a, m[0].solution]))))")
solucoes = json.loads(subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True).stdout)


def certos(v, chave=''):
    if chave in ('previsao', 'revisao', 'fronteira', 'situacao', 'erros', 'explanation', 'mechanic'):
        return []
    if isinstance(v, dict):
        return [x for k, w in v.items() for x in certos(w, k)]
    if isinstance(v, list):
        return [x for w in v for x in certos(w, 'certo' if chave == 'certo' else '')]
    return [v] if chave in ('certo', 'numero') and isinstance(v, (int, float)) and not isinstance(v, bool) else []


ditas = {}
for a in curso['aulas']:
    texto = ' '.join(p['fala'] for p in a['partes'])
    r = sorted({int(x) for x in certos(solucoes[str(a['numero'])]) if x >= 10})
    achados = [x for x in r if re.search(rf'(?<![\d.,]){x}(?!\d)', texto)]
    if achados:
        ditas[a['numero']] = achados
print(f'aulas cujo vídeo dizia um resultado do momento 1 (de 10 para cima): {len(ditas)}:', ditas)
