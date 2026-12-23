"""Registro da revisão do Faça você da Computação do Construtor pela régua da Faísca (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/construtor/computacao/producao-flat2d/gerador/atividade_20261222.py

Grava nos manifestos o texto revisado de cada momento (pedido, pistas, quadro e os retornos que
mudaram) e o plano do "Ver exemplo" (`config.exemplo`), que mostra o gesto sem passar por uma
escolha aceita. Os títulos, as soluções, os grupos e as opções não mudam. Rodar de novo não muda
nada. Depois dele, rode o gerar.py com --escrever (os roteiros e o arquivo do Zappy leem o pedido e
as pistas daqui). A régua está em docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md e o porquê das
mudanças, no REVIEW.md, seção "Revisão do Faça você pela régua da Faísca".

- O pedido é uma ação, na fala de quem tem 9 ou 10 anos, sem o dado que decide uma escolha.
- A primeira pista aponta onde olhar; a segunda aproxima, sem dar a opção.
- `ajuste` é o retorno de quem errou a primeira escolha: diz o que observar.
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
        prompt='Marque a nascente em B3. Depois, o abrigo em C1.',
        hints=['Ache a linha pela letra, à esquerda da grade.',
               'Com a linha achada, ande por ela até a coluna do número, que fica no alto.'],
        ajuste='Confira a nascente: a letra mostra a linha, e o número, a coluna.',
        tente='A nascente está no lugar certo. Agora o abrigo: em que linha fica a letra C?',
        exemplo=[0, 8],
    ),
    (1, 1): dict(
        prompt='O abrigo vai passar uns dias em conserto. Atualize a ficha dele.',
        hints=['Qual das duas fichas é a do abrigo?',
               'O conserto dura um tempo. Que situação diz isso?'],
        ajuste='Essa ficha é da nascente. Procure a ficha do lugar que vai para o conserto.',
        tente='A ficha certa está aberta. Agora a situação: o conserto é para sempre ou por um tempo?',
        exemplo=[0, 2],
    ),
    (2, 0): dict(
        prompt='A trilha é de dia, e o rádio precisa estar à mão. Arrume a mochila.',
        quadro='Mochila da trilha • cabem três itens, e a água vai antes do mapa.',
        hints=['De dia, que item sobra? Que botão tira um item da lista?',
               'Um item novo entra no fim. Onde fica o que precisa estar à mão?'],
        ajuste='Olhe o primeiro item da lista. É o que precisa estar à mão?',
        tente='O rádio está à mão. Agora confira o resto: o item que sobra de dia saiu? A água vai antes do mapa?',
        exemplo=[0, 2, 1],
    ),
    (2, 1): dict(
        prompt='Construa uma ponte e leve a equipe da base ao mirante, com uma parada no caminho.',
        hints=['Olhe o mapa: que ponto ainda não tem nenhuma ponte?',
               'A parada fica na outra ponta da ponte nova.'],
        tente='A ponte chega ao mirante. Agora a parada: a ponte nova sai dela?',
        exemplo=[1, 0],
    ),
    (3, 0): dict(
        quadro='A máquina repete uma fileira de mudas. Você escolhe quantas fileiras e quantas mudas em cada uma.',
        hints=['Qual número diz quantas fileiras a máquina faz?',
               'E qual diz o que acontece dentro de cada fileira?'],
        ajuste='Depois do teste, conte as fileiras plantadas. São as que o pedido pede?',
        tente='As fileiras estão certas. Agora conte as mudas dentro de uma delas.',
        exemplo=[2, 0],
    ),
    (3, 1): dict(
        prompt='Escolha uma regra que encha as duas fileiras sem tocar na cerca. Depois, preveja o total.',
        quadro='As duas fileiras terminam numa cerca, cada uma num lugar.',
        hints=['Uma quantidade fixa serve para as duas fileiras?',
               'Conte as casas livres antes da cerca, em cada fileira.'],
        ajuste='Olhe onde cada fileira termina. A cerca está no mesmo lugar nas duas?',
        tente='A regra está certa. Agora a previsão: conte as mudas de cada fileira e junte.',
        exemplo=[0, 0],
    ),
    (4, 0): dict(
        prompt='Decida o que a porta faz em cada caso. Ela só abre com sol E solo seco.',
        ajuste='Leia a primeira linha: os dois sinais que a regra pede estão lá?',
        tente='A primeira linha está certa. Agora a linha marcada: falta algum sinal?',
        exemplo=[0, 1, 1],
    ),
    (4, 1): dict(
        hints=['Leia a regra em duas partes: o vento e o escuro. Cada uma sozinha basta?',
               'Escuro quer dizer sem luz. E quando as duas partes valem juntas?'],
        ajuste='Olhe a primeira linha: há vento? O que a regra diz quando há vento?',
        tente='A primeira linha está certa. Na linha marcada, confira: há vento? Há luz?',
        exemplo=[0, 1, 0, 0],
    ),
    (5, 0): dict(
        hints=['Olhe o primeiro vaso: seco ou úmido? O que o robô deve fazer com ele?',
               'Quantos vasos o robô precisa visitar até parar?'],
        tente='Os vasos secos recebem água. Agora siga o robô: ele poupou o úmido e chegou ao último vaso?',
        exemplo=[1, 0, 0],
    ),
    (5, 1): dict(
        prompt='Teste o programa que a ferramenta sugeriu e conserte só a parte que falhou.',
        hints=['Teste sem mudar nada. Qual vaso ficou sem cuidado?',
               'Esse vaso é seco ou úmido? Ou o robô nem chegou até ele?'],
        ajuste='Depois do teste, olhe os vasos secos. Eles receberam água?',
        tente='A rega dos vasos secos está certa. Agora siga o robô até o fim da fila: algum vaso ficou sem visita?',
        exemplo=[1, 0, 0],
    ),
    (6, 0): dict(
        prompt='Copie o desenho do modelo no editor e transmita.',
        hints=['Compare o editor com o modelo, uma linha de cada vez.',
               'Pintado vale 1 e vazio vale 0. Que casas do editor ainda estão diferentes?'],
        ajuste='Olhe a primeira casa do modelo: ela está pintada ou vazia?',
        tente='O começo do código está certo. Compare a casa marcada com a mesma casa do modelo.',
        exemplo=[1, 0, 1, 0, 0, 0],
    ),
    (6, 1): dict(
        quadro='Mensagem recebida • 01 10 00 11',
        ajuste='Leia os dois dígitos do primeiro par e procure o mesmo par na legenda.',
        tente='A primeira cor está certa. Procure o par da casa marcada na legenda, sem inverter os dígitos.',
        exemplo=[0, 0, 1, 0],
    ),
    (7, 0): dict(
        prompt='Monte o caminho do canto da ave: captar, processar, guardar e ouvir.',
        quadro='O canto da ave vai virar um arquivo para ouvir depois.',
        tente='O começo do caminho está certo. Compare a etapa marcada com a peça escolhida: ela faz esse trabalho?',
        exemplo=[0, 3, 4, 2],
    ),
    (7, 1): dict(
        prompt='Faça o som do gravador sair para a turma toda ouvir.',
        hints=['O arquivo guarda dados. Quem cuida dos aparelhos ligados ao computador?',
               'Todos querem ouvir juntos. Que saída faz isso?'],
        tente='O pedido chegou a quem organiza os aparelhos. Agora a saída: ela leva o som à turma toda?',
        exemplo=[0, 0],
    ),
    (8, 0): dict(
        ajuste='Depois do teste, olhe o tablet: ele tem o mapa de hoje?',
        tente='O mapa de hoje está no tablet. Agora, sem sinal, de onde ele abre?',
        exemplo=[0, 1],
    ),
    (8, 1): dict(
        prompt='Corrija o título do cartaz e entregue uma imagem, sem perder o projeto.',
        quadro='O cartaz está salvo de dois jeitos: imagem única e projeto em camadas.',
        ajuste='Nessa imagem, o título está grudado no desenho. Qual arquivo deixa mexer só nele?',
        tente='Você abriu o arquivo certo. Agora, ao terminar: o projeto continua para a próxima correção?',
        exemplo=[0, 0],
    ),
    (9, 0): dict(
        exemplo=[1, 2, 1],
    ),
    (9, 1): dict(
        exemplo=[1, 0],
    ),
    (10, 0): dict(
        hints=['Leia a data e quem escreveu cada aviso.',
               'Uma segunda equipe precisa ter conferido a ponte por conta própria.'],
        tente='A inspeção está certa. Agora a confirmação: é uma cópia do aviso ou outra equipe olhou a ponte?',
        exemplo=[0, 0],
    ),
    (10, 1): dict(
        hints=['Compare cada registro com o palpite da ferramenta.',
               'Conte o que foi observado e diga quem revisou.'],
        tente='Você achou a exceção. Agora a conclusão: ela vale para as três aves? E a origem diz quem ajudou?',
        exemplo=[0, 0, 1],
    ),
    (11, 0): dict(
        tente='A coleta está certa. Agora: quem pode abrir a ficha? E o mural precisa de tudo ou só do resultado?',
        exemplo=[1, 0, 0],
    ),
    (11, 1): dict(
        tente='Esse som pode ser usado. Agora o crédito: o nome é de quem fez esse som?',
        exemplo=[2, 2],
    ),
    (12, 0): dict(
        ajuste='Pense em antes do computador: como a equipe contava as aves?',
        tente='O antes está certo. Agora: o que a planilha faz hoje? E o que a pessoa ainda precisa conferir?',
        exemplo=[1, 0, 0],
    ),
    (12, 1): dict(
        prompt='Escreva sua nota sobre a câmera da trilha, com uma vantagem e um cuidado.',
        tente='O título está bom. Agora a vantagem e o cuidado: a câmera acaba com a revisão? E se alguém aparecer na foto?',
        exemplo=[0, 1, 1],
    ),
    (13, 0): dict(
        ajuste='Essa ferramenta precisa de sinal, e no vale não há.',
        tente='A ferramenta funciona sem sinal. Agora o motivo: onde ela guarda a anotação?',
        exemplo=[2, 2],
    ),
    (13, 1): dict(
        prompt='As duas equipes vão mexer no mesmo mapa, cada uma de um lugar. Prepare o mapa.',
        tente='A ferramenta deixa editar junto. Agora o acesso: quem pode mudar o mapa?',
        exemplo=[0, 0],
    ),
    (14, 0): dict(
        hints=['Faça as mesmas duas perguntas a cada ficha: é ave real? É a primeira vez?',
               'Ensaio e repetição ficam fora por motivos diferentes.'],
        ajuste='Faça as duas perguntas do filtro com o registro 1.',
        tente='O primeiro registro está certo. Na ficha marcada, pergunte: é ave real? Já apareceu antes?',
        exemplo=[0, 1, 1, 0],
    ),
    (14, 1): dict(
        quadro='Antes de publicar, confira o número, a imagem e o crédito.',
        tente='A manchete usa o total revisado. Agora a imagem e o crédito: há permissão? Quem fez aparece?',
        exemplo=[0, 1, 0],
    ),
}

mudou = 0
for n in range(1, 15):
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
        ordem = ['mechanic', 'cena', 'historia', 'titulo', 'quadro', 'grupos', 'exemplo']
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
