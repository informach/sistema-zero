"""Registro do terceiro momento do Faça você nas aulas 1, 3, 5, 7, 8, 9, 10, 11 e 12 (24/12/2026).

Idempotente, na raiz do repositório:

    python docs/aulas-interativas/explorador/computacao/producao-flat2d/gerador/atividade_20261224.py

Completa as habilidades EF02CO03 (cada máquina, os seus comandos), EF03CO08 (diferentes formatos
digitais) e EF03CO07 (diferentes navegadores e buscas), que estavam só em parte, e diz na aula 12 o
que pode acontecer com o que se compartilha (EF03CO09). As aulas 1, 5, 7, 8, 9 e 12 completam o que a
explicação oficial da BNCC Computação pede em EF02CO01, EF03CO01, EF02CO04 e 05, EF03CO06, EF03CO05 e
EF02CO06:

- põe (ou regrava) o terceiro momento nos manifestos dessas aulas;
- fora a aula 3, põe também o terceiro vídeo planejado, com a seção dele, e o lugar do clipe no
  roteiro (a fala vem do dados.py);
- na aula 3, o momento não tem clipe novo (a fala do vídeo 1 já ensina a ideia): a seção do roteiro
  sai daqui;
- atualiza o objetivo dessas aulas no manifesto, no roteiro e no modulos.md.

Rode o atividade_20261222.py antes e o gerar.py --escrever depois.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).parent))
from dados import CLIPES  # noqa: E402

CURSO = Path(__file__).resolve().parents[2]

OBJETIVO = {
    3: ('Contar repetições de um par e prever o desenho produzido.',
        'Contar repetições de um par, prever o desenho produzido e dar a cada máquina o comando que ela conhece.'),
    10: ('Combinar figura e texto, salvar com um nome e recuperar a versão editada.',
         'Combinar figura e texto, salvar com um nome, recuperar a versão editada e contar a mesma mensagem em texto, som e animação.'),
    11: ('Escolher termos de busca e comparar resultados e sugestões com um livro de quem estuda o assunto.',
         'Escolher termos de busca, pesquisar em dois navegadores e comparar sites e sugestões com um livro de quem estuda o assunto.'),
    1: ('Escolher quais pistas precisam aparecer em um mapa.',
        'Escolher quais pistas precisam aparecer em um mapa e juntar objetos pelo que têm de igual.'),
    5: ('Conferir uma frase e sua negação em uma cena concreta.',
        'Conferir uma frase, a mesma frase com não e a frase que começa com não é verdade que.'),
    7: ('Distinguir uma peça que se pode tocar de um programa que dá uma função ao aparelho.',
        'Distinguir o aparelho (hardware) do programa (software) e escolher o aparelho pelo uso.'),
    8: ('Relacionar a entrada de uma ação à saída produzida pelo aparelho.',
        'Relacionar a entrada de uma ação à saída produzida pelo aparelho e dizer quais peças do computador são de entrada e quais são de saída.'),
    9: ('Escolher uma forma de registrar uma observação e interpretar um número com sua legenda.',
        'Escolher uma forma de registrar uma observação e interpretar um número com sua legenda e reconhecer que a imagem é feita de pixels e a data tem uma ordem.'),
    12: ('Pedir permissão, respeitar a recusa e buscar um adulto diante de um pedido de dado pessoal.',
        'Pedir permissão, respeitar a recusa e buscar um adulto diante de um pedido de dado pessoal e sair da conta ao terminar de usar um aparelho.'),
}

MOMENTO = {
    1: dict(
        prompt='Olhe os três veículos. O que eles têm de igual?',
        depois='Agora a regra é: voa. Quem entra no grupo?',
        hints=['Olhe embaixo dos três veículos.', 'Leia o cartão da regra: ela mudou.'],
        cena='grupos', planos=[[1, 0]],
        ajuste='Carro, ônibus e caminhão andam na rua. Olhe embaixo deles.',
        tente='O barco anda na água. Quem anda pelo ar?',
        explanation='Primeiro, o grupo era de quem tem roda. A regra mudou para quem voa, e o avião entrou.',
    ),
    5: dict(
        prompt='A torre amarela é mais alta que a azul. Verdadeiro ou falso?',
        depois='Não é verdade que a torre amarela é mais alta que a azul. E agora?',
        hints=['Conte os blocos de cada torre.', 'Confira o resto da frase e depois troque a resposta.'],
        cena='torres', planos=[[1, 0]],
        ajuste='Conte de novo: a amarela tem 3 blocos, e a azul tem 5.',
        tente='A amarela não é mais alta. A frase diz isso mesmo. Então ela é verdadeira ou falsa?',
        explanation='A torre azul é a mais alta. A frase era falsa e, com não é verdade que, ficou verdadeira.',
    ),
    7: dict(
        prompt='A turma vai tirar fotos na horta. Qual aparelho vai junto?',
        depois='Agora estamos no mercado. Qual máquina lê o preço do pacote?',
        hints=['Qual deles dá para carregar com uma mão?', 'Procure a máquina que olha as listrinhas do pacote.'],
        cena='aparelhos', planos=[[0, 1]],
        ajuste='Esse computador é grande e fica na mesa. Qual aparelho dá para carregar?',
        tente='A televisão mostra programas. Qual máquina lê as listrinhas?',
        explanation='O tablet é leve e tem câmera. No mercado, o leitor do caixa mostra o preço.',
    ),
    8: dict(
        prompt='Mande o movimento da mão para o computador. Qual é a peça de entrada?',
        depois='O desenho ficou pronto. Qual peça de saída põe o desenho numa folha?',
        hints=['Qual peça você segura e arrasta na mesa?', 'Qual peça solta uma folha com tinta?'],
        cena='computador', planos=[[1, 1]],
        ajuste='A caixa de som traz a resposta: é saída. Qual peça vai com a sua mão?',
        tente='O teclado manda letras: é entrada. Qual peça solta a folha pronta?',
        explanation='O mouse é entrada: ele manda o movimento. A impressora é saída: ela traz o desenho.',
    ),
    9: dict(
        prompt='Falta um pixel no coração. Qual é a cor dele?',
        depois='A feira é no dia 5 do mês 8. Como a data fica guardada?',
        hints=['Olhe a cor dos quadradinhos vizinhos.', 'Primeiro vem o dia, e depois vem o mês.'],
        cena='formas', planos=[[1, 0]],
        ajuste='Com um pixel azul, o coração fica com uma mancha. Que cor têm os vizinhos?',
        tente='Nessa ordem, a feira é no dia 8 do mês 5. O dia vem primeiro.',
        explanation='O desenho guarda uma cor em cada pixel. A data guarda dia, mês e ano, nessa ordem.',
    ),
    12: dict(
        prompt='Você terminou de usar o tablet da turma. O que fazer antes de devolver?',
        depois='O jogo pede um nome. Qual apelido não conta quem você é?',
        hints=['A conta continua aberta quando a janela fecha?', 'Qual nome não diz a sua família nem a sua escola?'],
        cena='sair', planos=[[1, 1]],
        ajuste='A janela fechou, mas a conta ainda está aberta. O que falta?',
        tente='Esse nome conta quem você é e onde estuda. Procure um apelido.',
        explanation='A conta ficou fechada, e o apelido não conta quem você é. Seus desenhos continuam guardados.',
    ),
    3: dict(
        titulo='Cada máquina, um comando',
        historia='A prensa só sabe carimbar, e o robô anda com setas. Cada máquina entende os seus próprios comandos. '
                 'Na feira do clube também tem uma calculadora, que faz contas para o caixa. Agora você dá os comandos.',
        rever='Cada máquina entende os seus próprios comandos. Use o comando que ela conhece.',
        prompt='A calculadora quer juntar 2 e 3. Que comando ela entende?',
        depois='Agora é o robô. Que comando leva o robô até a bandeira?',
        hints=['Olhe a máquina: ela tem rodas ou tem números?', 'O que cada máquina sabe fazer?'],
        cena='maquinas', planos=[[1, 0]],
        ajuste='A calculadora não tem rodas. O que ela sabe fazer com números?',
        tente='O robô não faz contas. O que ele sabe fazer?',
        explanation='A calculadora soma, e o robô avança. Cada máquina tem os seus comandos.',
    ),
    10: dict(
        prompt='Ponha o convite no mural em três formatos: para ler, para ouvir e para ver mexer.',
        hints=['Leia o nome de cada lugar. O que cada pessoa vai fazer ali?',
               'Qual programa guarda a voz? Qual faz o desenho se mexer?'],
        cena='formatos', planos=[[2, 1, 3]],
        ajuste='Esse programa não faz palavras. Qual faz um convite para ler?',
        tente='Olhe o lugar marcado: é para ouvir ou para ver mexer? Troque o programa.',
        explanation='O mesmo convite virou texto, som e animação. Quem lê, quem ouve e quem olha recebe a mensagem.',
    ),
    11: dict(
        prompt='Faça a pesquisa nos dois navegadores. O que os dois sites dizem igual?',
        depois='Os sites discordam da cenoura. Em qual você confia?',
        hints=['Procure o que aparece nas duas páginas.', 'Veja embaixo de cada site quem escreveu.'],
        cena='sites', planos=[[1, 0]],
        ajuste='Só um site diz isso. O que está escrito nos dois?',
        tente='Olhe quem escreveu cada site. Quem conhece coelhos de verdade?',
        explanation='Os dois sites falam do feno. Sobre a cenoura, vale a veterinária, que cuida de coelhos.',
    ),
}
# O que pode acontecer quando a gente compartilha (aula 12).
RETORNO_12 = [
    'Você respeitou a escolha da colega, e a foto dela não se espalha. O desenho foi para o mural.',
    'Você parou e pediu ajuda. Com a senha guardada, ninguém entra na sua conta.',
]


def gravar(arq, m):
    novo = json.dumps(m, ensure_ascii=False, indent=2) + '\n'
    if json.loads(arq.read_text(encoding='utf-8')) != m:
        arq.write_text(novo, encoding='utf-8', newline='\n')
        print('gravado', arq.name)


for n, d in MOMENTO.items():
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    m = json.loads(arq.read_text(encoding='utf-8'))
    antes, objetivo = OBJETIVO[n]
    clipe = next((c for c in CLIPES if c['aula'] == n and c['p'] == 3), None)
    titulo = clipe['titulo'] if clipe else d['titulo']
    atividade = m['blocks'][-1]['content']['activity']
    velho = next((x for x in atividade['momentos'] if x['key'] == 'mais-um-caso'), None)
    # Com clipe, a história e a retomada saem do dados.py pelo gerar.py; aqui só nascem.
    historia = velho['interaction']['config']['historia'] if clipe and velho else d.get('historia', titulo)
    rever = velho['rever'] if clipe and velho else d.get('rever', titulo)
    config = {'mechanic': 'aula_exp_computacao', 'cena': d['cena'], 'historia': historia, 'titulo': titulo}
    if d.get('depois'):
        config['depois'] = d['depois']
    momento = {
        'key': 'mais-um-caso', 'title': 'Mais um caso', 'rever': rever,
        'interaction': {
            'version': 1, 'kind': 'faisca_game', 'prompt': d['prompt'], 'hints': d['hints'], 'config': config,
            'solution': {'mechanic': 'aula_exp_computacao', 'cena': d['cena'], 'planos': d['planos'],
                         'ajuste': d['ajuste'], 'tente': d['tente'], 'explanation': d['explanation']},
        },
    }
    atividade['momentos'] = [x for x in atividade['momentos'] if x['key'] != 'mais-um-caso'] + [momento]
    if clipe and not any(b['key'] == 'video-3' for b in m['blocks']):
        m['blocks'].insert(2, {'key': 'video-3', 'plannedVideo':
                               f'Título: {titulo}\n\n{objetivo}\n\nVídeo ainda não gravado. Fala integral: computacao-explorador-a{n:02d}-p03'})
        secao = json.loads(json.dumps(m['sections'][1]))
        secao.update(key='parte-3', title=titulo, blockKeys=['video-3'])
        secao['completion']['blockIds'] = ['video-3']
        m['sections'].insert(2, secao)
    m = json.loads(json.dumps(m, ensure_ascii=False).replace(antes, objetivo))
    gravar(arq, m)

    arq = CURSO / 'roteiros' / f'aula-{n}.md'
    texto = arq.read_text(encoding='utf-8').replace(antes, objetivo)
    faca = f"**Faça você.** {d['prompt']}\n\n**Pistas.** {' '.join(d['hints'])}"
    if clipe:
        if f'computacao-explorador-a{n:02d}-p03' not in texto:
            texto = texto.replace('## Para observar', f'## {titulo}\n\ncomputacao-explorador-a{n:02d}-p03\n\n-\n\n'
                                  f'**Na tela.** -\n\n{faca}\n\n## Para observar', 1)
    else:
        secao = (f"## {titulo}\n\nTerceiro momento do Faça você, sem vídeo novo: retoma a ideia de A faixa da feira.\n\n"
                 f"{faca}\n\n")
        texto = re.sub(rf'## {re.escape(titulo)}\n.*?(?=## Para observar)', '', texto, flags=re.S)
        texto = texto.replace('## Para observar', secao + '## Para observar', 1)
    arq.write_text(texto, encoding='utf-8', newline='\n')
    arq = CURSO / 'nativo' / 'modulos.md'
    arq.write_text(arq.read_text(encoding='utf-8').replace(antes, objetivo), encoding='utf-8', newline='\n')

arq = CURSO / 'nativo' / 'aula-12.manifesto.json'
m = json.loads(arq.read_text(encoding='utf-8'))
for mo, fala in zip(m['blocks'][-1]['content']['activity']['momentos'], RETORNO_12):
    mo['interaction']['solution']['explanation'] = fala
gravar(arq, m)
print('pronto')
