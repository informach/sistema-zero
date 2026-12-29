"""As duas pausas dos vídeos do Explorador, conferidas do mesmo jeito nos três cursos (Matemática, Computação e
Educação financeira). Contrato: STORYBOARD-EDISVG.md, "Pausa de participação".

- Convite para fazer junto ("comigo", "junto com a Debinha") só com `junto: true` no evento da pausa: quem convida
  brinca de verdade.
- `junto` só existe num momento de pausa.
- Pergunta para quem assiste tem pausa, e a pausa de pergunta tem resposta na fala. Ficam de fora a pergunta que abre
  o curso, a que passa a vez para a atividade (a última do clipe) e a conversa entre os personagens.
- Nenhuma parte termina com a fórmula "Guarde essa ideia, porque daqui a pouco é você quem vai…".
"""
import re

CONVITE = re.compile(r'\b(comigo|com a gente|junto com|com a Debinha|com o Dedé|valendo)\b[^.?!]*$', re.I)
FORMULA = re.compile(r'guarde essa ideia, porque', re.I)


def conferir_pausas(clipe, fala):
    """`fala` sem as tags de voz. Devolve a lista de problemas do clipe."""
    erros = []
    pausas = {}
    for e in clipe['eventos']:
        if e.get('pausaS'):
            pausas.setdefault(e['ancora'], []).append(e)
    juntos = {e['ancora'] for e in clipe['eventos'] if e.get('junto')}
    for ancora in juntos - set(pausas):
        erros.append(f'"{ancora}": `junto` fora de uma pausa')
    for ancora in pausas:
        if ancora not in fala:
            continue
        fim = fala.index(ancora) + len(ancora)
        # A frase inteira da pausa: do ponto anterior até o fim da âncora.
        frase = re.split(r'(?<=[.?!])\s+', fala[:fim])[-1]
        if CONVITE.search(frase.rstrip('.?!')) and ancora not in juntos:
            erros.append(f'"{frase}": convida a fazer junto, e ninguém faz (falta `junto`)')
        resto = fala[fim:].strip()
        if not resto:
            erros.append(f'"{ancora}": a parte acaba na pausa, sem retorno')
        elif ancora.rstrip().endswith('?') and re.match(r'(Agora é a sua vez|Agora clique|Quando terminar)', resto):
            erros.append(f'"{ancora}": pergunta sem resposta antes de passar a vez')
    if FORMULA.search(fala):
        erros.append('fórmula repetida "Guarde essa ideia, porque…"')
    return erros
