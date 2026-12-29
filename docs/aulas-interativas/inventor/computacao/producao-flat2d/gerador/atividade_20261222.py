"""Registro da revisão do Faça você da Computação do Inventor pela régua da Faísca (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/inventor/computacao/producao-flat2d/gerador/atividade_20261222.py

Vem depois da revisão das pistas e dos quadros da manhã (commit 63d811d2f4, REVIEW.md, "Revisão da
atividade"): grava nos manifestos os pedidos encurtados, os retornos que ainda davam a escolha e o
plano do "Ver exemplo" (`config.exemplo`), que mostra o gesto sem passar por uma escolha aceita. Os
títulos, as soluções, os grupos, as opções e as previsões não mudam. Rodar de novo não muda nada.
Depois dele, rode o gerar.py com --escrever. A régua está em
docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md e o porquê das mudanças, no REVIEW.md, seção
"Revisão do Faça você pela régua da Faísca".

- O pedido é uma ação, na fala de quem tem 11 ou 12 anos, sem o dado que decide uma escolha.
- `ajuste` é o retorno de quem errou a primeira escolha: diz o que observar, sem dar a opção.
- `tente` é o retorno de quem acertou a primeira escolha e errou uma das outras: começa
  reconhecendo o avanço e diz onde olhar, sem dar a escolha.
"""

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
CURSO = Path(__file__).resolve().parents[2]

# (aula, momento): campos novos. prompt e hints são da interação; quadro e exemplo, do config;
# ajuste, tente e explanation, da solução.
ATIVIDADE = {
    (1, 0): dict(
        ajuste='Pense no uso de Lua 7 na missão: ele entra numa conta ou dá um nome?',
        tente='Lua 7 está certo. Agora os outros campos: qual entra numa conta e qual só tem duas respostas?',
        exemplo=[0, 1, 0],
    ),
    (1, 1): dict(
        tente='A entrada está certa. Agora a saída: ela responde à pergunta de partida?',
        exemplo=[0, 1],
    ),
    (2, 0): dict(
        tente='O primeiro passo está bom. Siga o veículo na grade: em que passo ele pisou na cratera ou saiu do caminho?',
        exemplo=[0, 1, 0, 1],
    ),
    (2, 1): dict(
        ajuste='Depois do teste, olhe onde a garra parou. Ela passou por todas as casas?',
        tente='As voltas estão certas. Agora a ação: a garra fechou em alguma casa vazia?',
        exemplo=[0, 0],
    ),
    (3, 0): dict(
        ajuste='Leia a regra escolhida com a leitura 4: ela entra na contagem?',
        tente='A comparação está certa. Agora o contador: ele conta as leituras ou soma os valores?',
        exemplo=[0, 1],
    ),
    (3, 1): dict(
        prompt='Execute a regra sugerida e conserte só o que está errado.',
        tente='A comparação está certa. Agora o contador: ele sobe de um em um?',
        exemplo=[0, 1],
    ),
    (4, 0): dict(
        tente='A entrada está certa. Agora o cálculo: com quatro painéis, sai o dobro?',
        exemplo=[0, 0],
    ),
    (4, 1): dict(
        tente='O gasto está certo. Agora o saldo: depois de gastar, sobra mais ou menos que 12?',
        exemplo=[0, 1],
    ),
    (5, 0): dict(
        exemplo=[0, 0],
    ),
    (5, 1): dict(
        ajuste='Depois do teste, veja quais fichas mudaram. São só as de até 2 unidades?',
        tente='A comparação está certa. Agora olhe a primeira ficha: a carga que ela tinha continua contada?',
        exemplo=[2, 0],
    ),
    (6, 0): dict(
        tente='O início está certo. Agora o módulo marcado: ele recebeu o que precisava do anterior?',
        exemplo=[0, 1, 2],
    ),
    (6, 1): dict(
        ajuste='Confira no quadro o lote da Base Norte. O parâmetro da chamada bate com ele?',
        tente='A primeira chamada está certa. Agora a segunda: ela atende a outra base, com o lote inteiro?',
        exemplo=[2, 2],
    ),
    (7, 0): dict(
        tente='A ligação nova alcança D. Agora a parada: ela fica numa ponta dessa ligação?',
        exemplo=[1, 0],
    ),
    (7, 1): dict(
        ajuste='Outra estação tem mais vizinhos diretos. Conte as linhas contínuas de cada uma.',
        tente='A estação está certa. Agora conte só as linhas contínuas que saem dela.',
        exemplo=[0, 0],
    ),
    (8, 0): dict(
        ajuste='Qual parte do pacote diz a ordem: o número ou as letras?',
        tente='O começo está certo. Leia os números na fila: onde a ordem quebra?',
        exemplo=[0, 1, 2],
    ),
    (8, 1): dict(
        tente='A cópia foi tratada. Agora: que número falta? E a confirmação vem antes ou depois de conferir?',
        exemplo=[0, 0, 0],
    ),
    (9, 0): dict(
        prompt='Recupere a versão aprovada no dia 8 para editar, sem perder o original.',
        tente='A versão certa está aberta. Agora, ao salvar: o original aprovado continua guardado?',
        exemplo=[0, 0],
    ),
    (9, 1): dict(
        prompt='Compacte a faixa em grupos de cor e reconstrua o desenho.',
        tente='O primeiro grupo está certo. Agora conte o branco e o último azul, sem juntar os dois azuis.',
        exemplo=[0, 0, 0],
    ),
    (10, 0): dict(
        ajuste='O código é só seu, e repassar espalha o golpe. Que ação faz a conversa parar aqui?',
        tente='Você parou a conversa. Agora a conferência: o link e a mensagem vêm de quem pediu. Que caminho não depende deles?',
        exemplo=[0, 0],
    ),
    (10, 1): dict(
        ajuste='O gravador precisa do microfone o tempo todo ou só enquanto grava?',
        tente='O microfone está certo. Agora os acessos extras e o fim: algo fica aberto sem precisar?',
        exemplo=[1, 0, 0],
    ),
    (11, 0): dict(
        tente='O começo acolhe a ideia da Debinha. Agora a continuação: ela propõe um jeito de comparar?',
        exemplo=[0, 1],
    ),
    (11, 1): dict(
        tente='Você reconheceu a situação. Agora: o apoio espalha as mensagens? E quem pode ajudar de verdade?',
        exemplo=[0, 1, 0],
    ),
    (12, 0): dict(
        tente='O começo está certo. Agora: o que vem depois da extração? E o defeito pede trocar tudo?',
        exemplo=[0, 1, 0],
    ),
    (12, 1): dict(
        tente='Os dados estão protegidos. Agora o destino: quem sabe lidar com as peças com segurança?',
        exemplo=[0, 0],
    ),
    (13, 0): dict(
        ajuste='Depois do teste, olhe o período de sombra: ele rendeu energia?',
        tente='A condição está certa. Agora o valor: quanto rende cada período com luz?',
        exemplo=[0, 0],
    ),
    (13, 1): dict(
        ajuste='Quantos períodos de luz tem a série B? E quanto rende cada um?',
        tente='A produção de B está certa. Agora compare com A e veja de onde vieram os números.',
        exemplo=[0, 1, 0],
    ),
    (14, 0): dict(
        prompt='Programe a corrida como diz a descrição do jogo.',
        ajuste='Releia a descrição do jogo: quanto vale cada estrela?',
        tente='A estrela está certa. Agora olhe o placar na rocha e o momento em que a corrida para.',
        exemplo=[1, 1, 0],
    ),
    (14, 1): dict(
        prompt='Execute a fase montada e mude só a peça que impede a corrida mais longa.',
        tente='A estrela continua certa. Agora: a rocha muda o placar? E em quantos pontos a fase termina?',
        exemplo=[1, 1, 0],
    ),
    (15, 0): dict(
        exemplo=[1, 1, 1],
    ),
    (15, 1): dict(
        ajuste='Quem aparece na foto ainda não autorizou. A capa pode ser essa?',
        tente='A capa está liberada. Agora: quem contribuiu aparece nos créditos? E quem vai ver o mural?',
        exemplo=[0, 1, 0],
    ),
}

mudou = 0
for n in range(1, 16):
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    texto = arq.read_text(encoding='utf-8')
    m = json.loads(texto)
    for j, mo in enumerate(m['blocks'][-1]['content']['activity']['momentos']):
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        for campo, valor in ATIVIDADE.get((n, j), {}).items():
            alvo = i if campo in ('prompt', 'hints') else cfg if campo in ('quadro', 'exemplo') else sol
            if campo in ('prompt', 'quadro', 'ajuste', 'tente', 'hints'):
                for t in valor if campo == 'hints' else [valor]:
                    assert len(t) <= 200, (n, j, campo, len(t))
            alvo[campo] = valor
        # O config sai com as chaves na ordem do esquema, com o exemplo logo depois dos grupos.
        ordem = ['mechanic', 'cena', 'historia', 'titulo', 'quadro', 'previsao', 'grupos', 'exemplo']
        i['config'] = {k: cfg[k] for k in [*ordem, *cfg] if k in cfg}
    novo_texto = json.dumps(m, ensure_ascii=False, indent=2) + '\n'
    if json.loads(novo_texto) != json.loads(texto):
        mudou += 1
    arq.write_text(novo_texto, encoding='utf-8', newline='\n')
    # O roteiro da aula repete o pedido e as pistas de cada momento (o gerar.py não os reescreve).
    rot = CURSO / 'roteiros' / f'aula-{n}.md'
    linhas = rot.read_text(encoding='utf-8').split('\n')
    momentos = iter(m['blocks'][-1]['content']['activity']['momentos'])
    for k, linha in enumerate(linhas):
        if linha.startswith('**Faça você.** '):
            atual = next(momentos)['interaction']
            linhas[k] = '**Faça você.** ' + atual['prompt']
        elif linha.startswith('**Pistas.** '):
            linhas[k] = '**Pistas.** ' + ' '.join(atual['hints'])
    assert next(momentos, None) is None, rot.name
    rot.write_text('\n'.join(linhas), encoding='utf-8', newline='\n')
print(f'{mudou} manifesto(s) com texto novo. Rode o biome format nos manifestos e depois o gerar.py --escrever.')
