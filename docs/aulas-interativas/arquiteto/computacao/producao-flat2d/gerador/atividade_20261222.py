"""Registro da revisão da atividade da Computação do Arquiteto (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/arquiteto/computacao/producao-flat2d/gerador/atividade_20261222.py

Grava nos manifestos o texto revisado de cada momento (pedido, pistas, quadro e os retornos que
mudaram) e o plano do "Ver exemplo" (`config.exemplo`), que mostra o gesto de montar sem passar
por uma escolha aceita. As soluções, os grupos, as opções e a previsão não mudam. Rodar de novo
não muda nada. Depois dele, rode o gerar.py com --escrever (os roteiros e o arquivo do Zappy leem
o pedido e as pistas daqui). O porquê de cada mudança está no REVIEW.md, seção "Revisão da atividade".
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
        prompt='Monte a lista dos postos que precisam de reposição antes de a feira abrir.',
        quadro='Postos A, B, C e D têm 4, 1, 3 e 2 kits. Cada posto precisa de pelo menos três para abrir.',
        hints=['Leia a regra escolhida com o posto C, que tem exatamente três. Ele precisa de reposição?',
               'Quem vai levar os kits precisa saber aonde ir. O que a lista deve guardar?'],
        explanation='B e D precisam de kits. C tem exatamente três e já pode abrir, por isso ficou fora.',
        exemplo=[2, 1],
    ),
    (1, 1): dict(
        prompt='Chegaram dois kits para o posto B. Atualize a lista sem mexer nos outros postos.',
        hints=['Em que posição da lista o posto B está?',
               'Depois do teste, compare o saldo de B antes e depois. O kit que já estava lá continua contado?'],
        exemplo=[0, 2],
    ),
    (2, 0): dict(
        quadro='Ordenação por seleção • a cada rodada, o menor código da bandeja vai para o fim da fila.',
        hints=['Antes de escolher, olhe a bandeja inteira. Qual é o menor código que ainda está lá?',
               'Depois do teste, leia a fila da esquerda para a direita. Cada código é maior que o anterior?'],
        exemplo=[0, 2, 1, 3, 4],
    ),
    (2, 1): dict(
        hints=['Trabalhe com a posição central do trecho, mesmo se já enxergou o alvo.',
               'Depois de cada consulta, quais códigos ainda podem ser o 12? Qual é o meio desse trecho pela regra do quadro?'],
        explanation='A busca consultou 18, depois 6 e enfim 12. Com a lista em ordem, era seguro descartar um trecho inteiro.',
        exemplo=[0, 1, 2],
    ),
    (3, 0): dict(
        prompt='A árvore de luz precisa de três níveis de ramos. Programe a parada e o nível que cada ponta recebe.',
        hints=['Teste e conte os níveis desenhados. São três?',
               'Escreva o nível que cada chamada recebe, a partir do 3. Em qual delas não sobra nada para desenhar?'],
        exemplo=[0, 2],
    ),
    (3, 1): dict(
        quadro='Fileiras de 4, 3, 2 e 1 cadeiras. soma(0) devolve 0: sem fileira, não há cadeira.',
        hints=['Que número a próxima chamada deve receber para não pular nenhuma fileira?',
               'Execute e confira quanto soma(4) devolveu. Ele conta as cadeiras de todas as fileiras?'],
        exemplo=[1, 0],
    ),
    (4, 0): dict(
        prompt='Programe o totem para três visitantes: quem veio passear, quem vai a uma oficina com som e quem vai a uma oficina sem som.',
        quadro='Pátio • exposições abertas. Estúdio • sala com isolamento acústico. Bancada • mesas de montagem, sem isolamento.',
        hints=['Siga a árvore com cada visitante. Que pergunta ele responde primeiro? Ele chega a ver a segunda?',
               'Uma oficina com som precisa de que tipo de lugar? Leia o que cada lugar oferece.'],
        tente='Siga o ramo de quem tem oficina. O lugar escolhido combina com som ou sem som?',
        exemplo=[1, 0, 0],
    ),
    (4, 1): dict(
        hints=['Quais lugares têm ligação direta com a Entrada?',
               'Depois do teste, confira onde o segundo trecho terminou.'],
        exemplo=[1, 2],
    ),
    (5, 0): dict(
        prompt='Programe a catraca para que cada ingresso válido deixe passar uma pessoa só.',
        hints=['Execute e conte as passagens. Quantas pessoas entraram com um ingresso só?',
               'Depois da primeira passagem, em que estado a catraca ficou? É o estado certo para quem chega sem ingresso?'],
        exemplo=[0, 1],
    ),
    (5, 1): dict(
        quadro='Relato da feira • alguém validou o ingresso e desistiu; depois do prazo, outra pessoa passou sem ingresso.',
        hints=['Execute a versão como está, sem mudar nada. Em que evento a catraca deveria ter mudado de estado?',
               'Das duas regras, qual foi usada no fim do prazo?'],
        exemplo=[0, 1],
    ),
    (6, 0): dict(
        prompt='Conte as quatro caixas em dois minutos e registre o total de kits.',
        hints=['Cada balcão leva um minuto por caixa. Quantos minutos o balcão mais carregado vai levar?',
               'Depois do teste, o registro bate com o total das quatro caixas?'],
        exemplo=[2, 0],
    ),
    (6, 1): dict(
        hints=['Execute e acompanhe o saldo depois de cada gravação. Alguma retirada sumiu?',
               'Quando o segundo balcão leu, a retirada do primeiro já estava gravada?'],
        exemplo=[2, 0, 3, 1],
    ),
    (7, 0): dict(
        quadro='Celular • quem pede o mapa. Rede da feira • o wi-fi do pavilhão. Provedor • a empresa de internet. Serviço • onde o mapa fica.',
        hints=['Quem começa o pedido? E onde ele precisa chegar?',
               'Depois do teste, olhe onde a ligação caiu. A rede do pavilhão alcança o serviço sozinha?'],
        exemplo=[0, 1, 2, 3],
    ),
    (7, 1): dict(
        hints=['Qual cópia tem a sala que mudou hoje?',
               'Ter uma cópia não basta. Por onde o pedido chega até ela?'],
        exemplo=[0, 0],
    ),
    (8, 0): dict(
        prompt='Decida o que fazer com o anexo e como conferir se o convite é mesmo da equipe.',
        hints=['Abrir o arquivo diz quem mandou de verdade?',
               'Se a mensagem for falsa, quem responde ao remetente está falando com quem?'],
        exemplo=[2, 1],
    ),
    (8, 1): dict(
        prompt='Decida a primeira ação e o que contar ao suporte sobre o computador da feira.',
        hints=['Enquanto as janelas abrem sozinhas, o que pode acontecer com o que você digitar?',
               'Das frases do relato, qual o suporte consegue conferir olhando a tela?'],
        exemplo=[0, 1],
    ),
    (9, 0): dict(
        prompt='Proteja a lista guardada no aparelho da feira e decida quem pode abri-la.',
        hints=['O que muda no conteúdo do arquivo quando ele troca de nome?',
               'Depois que o aparelho é desbloqueado, quem precisa mesmo abrir a lista?'],
        exemplo=[0, 1],
    ),
    (9, 1): dict(
        prompt='Escolha por onde o relatório vai e quem o recebe.',
        hints=['No caminho até a escola, quem poderia ler um relatório enviado sem proteção?',
               'O cadeado protege o caminho. Quem vai estar do outro lado?'],
        exemplo=[0, 0],
    ),
    (10, 0): dict(
        quadro='O mapa calcula a rota a partir de um ponto de partida. Ele pede localização contínua e acesso aos contatos.',
        hints=['É preciso acompanhar todos os seus movimentos para escolher onde a rota começa?',
               'Os contatos mudam alguma coisa no caminho do portão até o palco?'],
        exemplo=[0, 1],
    ),
    (10, 1): dict(
        prompt='Leia a cláusula, decida o que perguntar e o que fazer com os lembretes por enquanto.',
        hints=['Compare o lembrete do dia da feira com o uso descrito para depois.',
               'Que pergunta, respondida, mudaria a sua decisão de ativar?'],
        exemplo=[0, 0, 1],
    ),
    (11, 0): dict(
        hints=['A cada dez votos, quantos foram favoráveis? Quanto isso dá em cem?',
               'Quem teve acesso à pergunta?'],
        exemplo=[2, 1, 0],
    ),
    (11, 1): dict(
        hints=['Observe quem financia e o que o vídeo pede ao final.',
               'Que tipo de dado mostraria se a fila ficou mesmo menor?'],
        exemplo=[1, 0, 0],
    ),
    (12, 0): dict(
        prompt='O boato chegou ao grupo dos inscritos. Corrija o aviso com uma fonte que dê para conferir.',
        hints=['Qual das duas imagens tem autoria e data?',
               'Depois do teste, pense: quem recebeu o boato vai ver a correção? Ela foi mais longe do que precisava?'],
        exemplo=[0, 1, 0],
    ),
    (12, 1): dict(
        prompt='Escolha uma imagem para a página pública da feira e credite a autoria correta.',
        quadro='Foto • uso interno. Desenho • coletivo da turma. Ícone • Lia, licença CC BY 4.0. O desenho e o ícone têm uso público autorizado.',
        exemplo=[0, 2],
    ),
    (13, 0): dict(
        hints=['Cada bairro tem o seu próprio total.',
               'Quantos de cada dez inscritos do Vale precisam de transporte?'],
        exemplo=[1, 0, 0],
    ),
    (13, 1): dict(
        prompt='Monte uma inscrição que atenda os três perfis.',
        hints=['Compare o consumo de cada versão com o plano de 2 MB.',
               'E quem está sem internet nenhuma: como faz a inscrição?'],
        exemplo=[0, 0],
    ),
    (14, 0): dict(
        prompt='Programe o painel para caber no limite de energia e decida quem escolhe os avisos.',
        exemplo=[0, 1],
    ),
    (14, 1): dict(
        prompt='Escolha a escala, como ela será revista e o que acompanhar nos turnos.',
        hints=['Compare os dois planos com a situação inicial, nas duas medidas.',
               'O que a equipe pode fazer se a escala falhar no turno real?'],
        exemplo=[0, 1, 0],
    ),
    (15, 0): dict(
        hints=['Calcule quanto de energia sobra em cada rota antes de testar.',
               'Teste também uma chegada sem a bateria. O portão deixa entrar?'],
        exemplo=[0, 1, 0],
    ),
    (15, 1): dict(
        hints=['Antes de testar, siga uma rota no mapa. A energia dá para todos os trechos?',
               'A energia resolve o deslocamento. O que resolve a entrega sem bateria?'],
        exemplo=[0, 0, 0],
    ),
}

# Passada da régua da Faísca (22/12/2026, docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md), por
# cima da revisão acima: o pedido é uma ação só, curta (ele aparece no balão do Zappy, em letra
# grande), sem o dado que decide uma escolha; o que é dado ou regra do mundo vai para o quadro, e a
# regra obrigatória que só estava numa pista (o minuto por caixa da aula 6, o portão da aula 15)
# entra no quadro. O `tente` é o retorno de quem acertou a primeira escolha e errou uma das outras:
# começa reconhecendo o avanço e diz onde olhar, sem dar a escolha. Vale por último.
REGUA_FAISCA = {
    (1, 0): dict(
        prompt='Monte a lista dos postos que precisam de reposição.',
        tente='A regra está certa. Agora pense em quem vai levar os kits: o que a lista precisa guardar?',
    ),
    (1, 1): dict(
        prompt='Chegaram dois kits para o posto B. Atualize o saldo dele.',
        tente='A posição está certa. Agora a operação: o kit que já estava em B continua contado?',
    ),
    (2, 0): dict(
        tente='O primeiro código está certo. Leia a fila da esquerda para a direita: onde um código é maior que o seguinte?',
    ),
    (2, 1): dict(
        tente='O primeiro meio está certo. Agora: que trecho ainda pode ter o 12? O meio dele é a próxima consulta.',
    ),
    (3, 0): dict(
        prompt='Programe a função que desenha a árvore de luz.',
        quadro='A árvore tem três níveis de ramos. A função começa no nível 3, e cada ramo chama a função duas vezes.',
        tente='A parada está certa. Agora siga os níveis a partir do 3: a árvore desenhou os três?',
    ),
    (3, 1): dict(
        tente='A chamada está certa. Agora olhe a volta: soma(4) contou as cadeiras das fileiras de baixo?',
    ),
    (4, 0): dict(
        prompt='Programe o totem para levar cada visitante ao lugar certo.',
        tente='Quem veio passear está no lugar certo. Siga o ramo de quem tem oficina: o lugar escolhido combina com som ou sem som?',
    ),
    (4, 1): dict(
        tente='O primeiro trecho está certo. Agora confira onde o segundo trecho termina.',
    ),
    (5, 0): dict(
        tente='O ingresso já abre a catraca. Mas o segundo visitante passou sem ingresso: o que acontece depois da passagem?',
    ),
    (5, 1): dict(
        tente='A entrada com ingresso continua certa. Agora o fim do prazo: em que estado a catraca fica?',
    ),
    (6, 0): dict(
        prompt='Conte as quatro caixas em dois minutos e registre o total.',
        quadro='Fila de caixas com 2, 5, 4 e 1 kits. O balcão A conta as primeiras da fila, e o B, as outras, ao mesmo tempo. Cada caixa leva um minuto.',
        hints=['Quantos minutos o balcão mais carregado vai levar?',
               'Depois do teste, o registro bate com o total das quatro caixas?'],
        tente='A divisão cabe nos dois minutos. Agora o registro: ele junta o que os dois balcões contaram?',
    ),
    (6, 1): dict(
        tente='Começar por uma leitura está certo. Agora acompanhe o saldo: quando o segundo balcão lê, a primeira retirada já foi gravada?',
    ),
    (7, 0): dict(
        tente='O pedido começa no lugar certo. Agora olhe onde a ligação caiu: a rede do pavilhão alcança o serviço sozinha?',
    ),
    (7, 1): dict(
        tente='A réplica tem a mudança de hoje. Agora: por qual conexão o pedido chega até ela?',
    ),
    (8, 0): dict(
        prompt='Decida o que fazer com essa mensagem.',
        tente='O anexo ficou seguro. Falta a confirmação: se a mensagem for falsa, quem responde ao remetente fala com quem?',
    ),
    (8, 1): dict(
        prompt='Decida o que fazer com o computador da feira.',
        tente='Parar de usar foi a escolha certa. Agora o relato: conte ao suporte o que você viu, não o que acha.',
    ),
    (9, 0): dict(
        prompt='Proteja a lista guardada no aparelho da feira.',
        tente='O disco está protegido. Mas, depois do desbloqueio, quem consegue abrir a lista?',
    ),
    (9, 1): dict(
        prompt='Envie o relatório com segurança.',
        tente='O caminho está protegido. Agora o destino: quem vai estar do outro lado?',
    ),
    (10, 0): dict(
        tente='A origem está certa. Agora os contatos: eles mudam alguma coisa na rota?',
    ),
    (10, 1): dict(
        prompt='Leia a cláusula e decida o que fazer com os lembretes.',
        tente='Você achou o uso a mais. Agora releia a pergunta e a decisão: elas tratam do que ainda falta saber?',
    ),
    (11, 0): dict(
        prompt='Confira se o resumo da IA está certo.',
        tente='A conta está certa. Agora: quem respondeu à pergunta? E o que fazer antes de falar pela cidade?',
    ),
    (11, 1): dict(
        prompt='Analise o vídeo antes de acreditar na promessa.',
        tente='A finalidade está certa. Agora: que dado mostraria se a fila ficou mesmo menor? Esse dado já existe?',
    ),
    (12, 0): dict(
        prompt='O boato chegou ao grupo dos inscritos. Corrija o aviso.',
        tente='A fonte está certa. Agora a mensagem e o público: quem recebeu o boato vai ver a correção?',
    ),
    (12, 1): dict(
        prompt='Escolha a imagem da página pública da feira e o crédito dela.',
        tente='Essa imagem pode ir para a página pública. Agora o crédito: ele é o da imagem que você escolheu?',
    ),
    (13, 0): dict(
        prompt='Decida qual bairro recebe o transporte primeiro.',
        quadro='Sem transporte • Centro, 20 de 100 pessoas. Vale, 12 de 30. A prioridade é do bairro em que a parcela sem transporte é maior.',
        tente='A parcela do Centro está certa. Agora o Vale: quantos de cada cem precisam de transporte?',
    ),
    (13, 1): dict(
        tente='A versão digital cabe no plano. Agora: como se inscreve quem está sem internet nenhuma?',
    ),
    (14, 0): dict(
        prompt='Programe o painel de avisos do bairro.',
        tente='O horário cabe no limite de energia. Agora: quem pode propor avisos e questionar as escolhas?',
    ),
    (14, 1): dict(
        prompt='Decida a nova escala da fila e como acompanhá-la.',
        tente='A escala escolhida preserva as pausas. Agora: o que a equipe faz se ela falhar, e o que vale acompanhar?',
    ),
    (15, 0): dict(
        prompt='Entregue a bateria ao Palco.',
        quadro='Energia inicial • 5. Estação → Oficina custa 3. Estação → Solar custa 1 e recupera 2. Solar → Oficina custa 2. Oficina → Palco custa 2. O Palco só recebe entregas com bateria.',
        tente='A rota chega ao Palco. Agora a bateria: ela vai com você? E o portão recusa quem chega sem ela?',
    ),
    (15, 1): dict(
        tente='A energia inicial pode funcionar. Agora some energia e recarga: dá para a rota? E o portão barra quem chega sem bateria?',
    ),
}

mudou = 0
for n in range(1, 16):
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    texto = arq.read_text(encoding='utf-8')
    m = json.loads(texto)
    for j, mo in enumerate(m['blocks'][-1]['content']['activity']['momentos']):
        novo = {**ATIVIDADE.get((n, j), {}), **REGUA_FAISCA.get((n, j), {})}
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        for campo, valor in novo.items():
            alvo = i if campo in ('prompt', 'hints') else cfg if campo in ('quadro', 'exemplo') else sol
            if campo in ('prompt', 'quadro', 'ajuste', 'tente') or campo == 'hints':
                for t in valor if campo == 'hints' else [valor]:
                    assert len(t) <= 200, (n, j, campo, len(t))
            alvo[campo] = valor
    # O config sai com as chaves na ordem do esquema, com o exemplo logo depois dos grupos.
    for mo in m['blocks'][-1]['content']['activity']['momentos']:
        cfg = mo['interaction']['config']
        ordem = ['mechanic', 'cena', 'historia', 'titulo', 'quadro', 'grupos', 'exemplo', 'previsao']
        mo['interaction']['config'] = {k: cfg[k] for k in [*ordem, *cfg] if k in cfg}
    novo_texto = json.dumps(m, ensure_ascii=False, indent=2) + '\n'
    if json.loads(novo_texto) != json.loads(texto):
        mudou += 1
    arq.write_text(novo_texto, encoding='utf-8', newline='\n')
print(f'{mudou} manifesto(s) com texto novo. Rode o biome format nos manifestos e depois o gerar.py --escrever.')
