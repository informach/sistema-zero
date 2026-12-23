"""Registro da revisão da atividade da Computação do Realizador (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/realizador/computacao/producao-flat2d/gerador/atividade_20261222.py

Grava nos manifestos o texto revisado de cada momento (pedido, pistas, quadro, o nome da previsão e
os retornos que mudaram), as opções que mudaram de nome ou de número e o plano do "Ver exemplo"
(`config.exemplo`), que mostra o gesto de montar sem passar por uma escolha aceita. As soluções e a
forma dos grupos não mudam. Três cenas trocaram os números para não repetir o caso do Visionário
(a parada, o turno e o sensor), e o simulador do member-shell (`oficina-simulador.ts`) acompanha.
Rodar de novo não muda nada. Depois dele, rode o gerar.py com --escrever (os roteiros e o arquivo do
Zappy leem o pedido e as pistas daqui). O porquê de cada mudança está no REVIEW.md, seções "Revisão
da atividade" e "Revisão do Faça você pela régua da Faísca" (a segunda passada, `REGUA_FAISCA`).
"""

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
CURSO = Path(__file__).resolve().parents[2]

# (aula, momento): campos novos. prompt e hints são da interação; quadro, previsao (o nome), opcoes
# ({grupo: [opções]}) e exemplo, do config; ajuste, tente e explanation, da solução.
ATIVIDADE = {
    (1, 0): dict(
        prompt='Guarde o aviso dos horários de um jeito que funcione na recepção, onde o sinal oscila, e escolha como conferir isso.',
        hints=['Se a rede cair agora, qual das duas opções ainda mostra os horários?',
               'Ver o arquivo listado na pasta é o mesmo que ver o aviso aberto?'],
        exemplo=[0, 1],
    ),
    (1, 1): dict(
        prompt='Recupere a agenda com sexta e sábado numa versão que a equipe ainda consiga editar, sem perder nenhuma versão anterior.',
        hints=['Qual das três fontes tem os dois dias e ainda deixa editar?',
               'Se a correção der errado, ainda vai existir uma versão para comparar?'],
        exemplo=[2, 0],
    ),
    (2, 0): dict(
        prompt='Transforme o pedido de organizar melhor a fila numa regra que a recepção consiga conferir, com três pedidos e duas vagas.',
        hints=['Que fato de cada pedido qualquer pessoa da recepção consegue conferir depois?',
               'Quando as vagas acabam, o que acontece com o terceiro pedido?'],
        exemplo=[0, 1],
    ),
    (2, 1): dict(
        quadro='Um pedido por vez. Resta uma vaga no turno escolhido. Registrar a reserva diminui o saldo.',
        hints=['Que informação você precisa ter antes de consultar quantas vagas restam?',
               'Quando o comprovante chega à pessoa, o sistema já mostra a vaga como ocupada?'],
        ajuste='Sem o turno, que saldo você consulta?',
        tente='Releia a sua ordem: em que passo alguém poderia receber uma promessa que o sistema ainda não registrou?',
        exemplo=[0, 1, 2, 3],
    ),
    (3, 0): dict(
        hints=['Se a conta der mais vagas livres do que lugares na sala, o que está errado?',
               'A mesma regra serve para salas de tamanhos diferentes? Teste nas duas.'],
        tente='Qual turno ficou com saldo zero? Ele ainda pode receber alguém?',
        exemplo=[0, 0],
    ),
    (3, 1): dict(
        prompt='Corrija a regra para que, com uma vaga e dois pedidos, só o primeiro seja aceito.',
        quadro='Começo • 1 vaga. Os pedidos A e B chegam um logo depois do outro. Um pedido em espera não diminui o saldo.',
        hints=['Com zero vagas, a sua comparação ainda deixa alguém entrar?',
               'Quando B consulta o saldo, a vaga de A já foi descontada?'],
        exemplo=[0, 1],
    ),
    (4, 0): dict(
        prompt='Diga quantas reservas ocupam lugar de verdade nesta tabela.',
        quadro='Linhas de envio • 31 ativo, 32 cancelado, 31 ativo, 33 ativo. O código é o número do pedido.',
        hints=['Uma reserva cancelada ocupa lugar?',
               'Duas linhas com o mesmo código são duas pessoas ou o mesmo pedido enviado duas vezes?'],
        exemplo=[1, 0, 2],
    ),
    (4, 1): dict(
        hints=['Depois de ordenar a tabela, a terceira linha ainda é a reserva 33?',
               'Qual campo precisa mudar para a pessoa trocar de turno, e qual precisa continuar igual?'],
        exemplo=[0, 0],
    ),
    (5, 0): dict(
        hints=['Quantas vezes cada rotina percorre a lista inteira?',
               'Com quatro linhas, quanto custa cada rotina? O que muda com oito?'],
        exemplo=[0, 0],
    ),
    (5, 1): dict(
        hints=['Quando a rede cai, o que acontece com o que já foi digitado em cada ferramenta?',
               'Medir só a abertura mostra o retrabalho depois da queda?'],
        exemplo=[0, 1],
    ),
    (6, 0): dict(
        hints=['O pedido é uma pergunta. Quem pergunta, e onde está quem responde?',
               'Antes de sair da associação, o pedido passa por um aparelho da própria rede. Qual?'],
        ajuste='Quem quer ver a agenda? O caminho começa em quem pergunta.',
        tente='Depois do aparelho, o pedido ainda está dentro da associação. Que equipamento ele encontra antes de sair?',
        exemplo=[1, 0, 3, 2],
    ),
    (6, 1): dict(
        quadro='O serviço central caiu. Uma lista local protegida aceita pendências. O último saldo foi baixado às 9 h, e agora são 11 h.',
        hints=['O outro balcão usa qual serviço para reservar?',
               'Anotar o pedido já garante a vaga? E o saldo das 9 h ainda vale às 11 h?'],
        exemplo=[0, 1],
    ),
    (7, 0): dict(
        hints=['Para conferir a entrada, o que a recepção precisa saber de cada pessoa?',
               'Quem precisa ver a lista para conferir a entrada?'],
        exemplo=[1, 0],
    ),
    (7, 1): dict(
        hints=['Quem precisa conhecer esse código para você entrar na sua conta?',
               'Como você chegaria ao suporte se essa mensagem nunca tivesse chegado?'],
        exemplo=[0, 1],
    ),
    (8, 0): dict(
        hints=['Em que momento do intervalo a sala fica mais cheia: depois das entradas ou depois das saídas?',
               'Anote a ocupação a cada mudança, na ordem em que as mudanças acontecem.'],
        exemplo=[1, 2, 1],
    ),
    (8, 1): dict(
        hints=['Na primeira meia hora do evento, chegam mais pessoas do que a equipe atende?',
               'Quem sobra na primeira meia hora entra na conta da segunda?'],
        exemplo=[0, 2, 0],
    ),
    (9, 0): dict(
        quadro='O anúncio não cita registro. A consulta simulada ao cadastro do órgão não trouxe confirmação.',
        hints=['Uma opinião favorável confirma o reconhecimento oficial?',
               'A busca não achou o registro. Isso prova o quê, exatamente?'],
        exemplo=[0, 1],
    ),
    (9, 1): dict(
        hints=['Qual dos dois textos você consegue conferir com um registro?',
               'Oito lugares são oito vagas livres? E quem ler o aviso vai saber como ele foi feito?'],
        tente='Refaça a conta com o registro de hoje. Quem ler o aviso vai saber como ele foi preparado?',
        exemplo=[1, 2, 0],
    ),
    (10, 0): dict(
        quadro='O contador começa em 41. Cada comando EMITIR registra o valor atual e avança uma unidade. O gerador pode produzir uma etiqueta com um número ou um programa com comandos.',
        hints=['Uma etiqueta com um número consegue emitir uma senha?',
               'Quantas senhas o pedido lista? Cada uma precisa de quê?'],
        exemplo=[0, 0],
    ),
    (10, 1): dict(
        quadro='A tarefa executa um pedido por passo. Restam seis pedidos. A primeira tentativa parou ao atingir o limite de cinco passos.',
        opcoes={0: ['5 passos', '6 passos']},
        hints=['Quantos pedidos faltavam quando o teste parou?',
               'O que esta execução mostra sobre outros programas, com outras entradas?'],
        ajuste='O teste precisa permitir o sexto passo.',
        explanation='Com seis passos, o lote terminou. Interromper cedo não prova repetição infinita.',
        exemplo=[0, 1, 0],
    ),
    (11, 0): dict(
        hints=['Qual casa vizinha da saída está livre?',
               'Depois do primeiro movimento, onde o carrinho está? Confira antes de escolher o próximo.'],
        exemplo=[1, 0, 0],
    ),
    (11, 1): dict(
        quadro='Pista reta • livre, livre, livre, obstáculo. O veículo começa na posição zero. O aviso é apenas uma simulação.',
        prompt='Avance nas três casas livres e evite a colisão na quarta.',
        hints=['O que o carrinho deve fazer quando a próxima casa está livre?',
               'E quando o sensor encontra a caixa? Há mais de um jeito seguro?'],
        ajuste='A pista começa livre. Use as três casas disponíveis.',
        explanation='O carrinho parou na posição três, antes da caixa. O alerta é opcional e o sensor protegeu o percurso.',
        exemplo=[0, 0],
    ),
    (12, 0): dict(
        prompt='Escolha como registrar os dez pedidos dentro do prazo, sem perder a chance de corrigir um erro, e diga quanto tempo leva.',
        quadro='Registro manual • 40 min. Importação • 10 min. Revisão dos casos duvidosos • 12 min. O lote pode trazer duplicações. Prazo • 30 min.',
        opcoes={2: ['10 min', '22 min', '52 min']},
        hints=['Quanto tempo leva cada etapa da sua rotina? Some todas.',
               'Se o lote trouxer uma duplicação, quem percebe e corrige?'],
        ajuste='O registro manual sozinho já passa do prazo.',
        tente='Some as etapas da rotina que você escolheu. Alguém confere as duplicações?',
        explanation='A nova rotina leva 22 minutos. A decisão sobre duplicações continua com a equipe.',
        exemplo=[0, 1, 0],
    ),
    (12, 1): dict(
        quadro='A agenda é da equipe de quatro pessoas. A revisão precisa ficar registrada. Uma das pessoas navega por teclado.',
        hints=['Quem precisa de permissão para editar?',
               'Como alguém que não pôde ir à reunião vê o que mudou e deixa a sua opinião?'],
        exemplo=[1, 0, 0],
    ),
    (13, 0): dict(
        quadro='A reunião tem moderação e canal reservado. Nada será publicado. O grupo tem trinta participantes.',
        opcoes={0: ['Mensagem em particular', 'Pedir que ela se explique no grupo'],
                1: ['Encaminhar o print a todos', 'Acionar a moderação da reunião'],
                2: ['Só o trecho e o horário', 'Lista de participantes']},
        hints=['Quem precisa ver a mensagem para o caso ser resolvido?',
               'Que dados a moderação precisa para analisar o caso, e quais não precisa?'],
        exemplo=[1, 0, 1],
    ),
    (13, 1): dict(
        quadro='Às 20 h chegam dois avisos comuns e uma urgência. O próximo turno começa às 7 h. Há uma pessoa de plantão.',
        opcoes={0: ['Enviar na hora', 'Resumo às 7 h']},
        hints=['Qual dos três avisos não pode esperar até a manhã?',
               'Depois da pausa, quem assume sabe o que ficou pendente?'],
        tente='Quem precisa ser acordado por uma urgência? E o próximo turno, onde encontra o que falta?',
        exemplo=[0, 1, 1],
    ),
    (14, 0): dict(
        hints=['Qual material ainda não tem autorização de uso?',
               'A ficha de crédito descreve o mesmo material que você escolheu?'],
        exemplo=[0, 2],
    ),
    (14, 1): dict(
        prompt='Publique a correção do horário para quem recebeu a primeira versão, de um jeito que todas as inscritas consigam entender.',
        quadro='A ata de hoje confirma 10 h. A versão de 9 h foi enviada em áudio ao grupo de inscritos, e uma das inscritas não ouve áudios. A autorização cobre só esse grupo.',
        hints=['Qual documento diz o horário certo hoje?',
               'Quem não ouve áudio recebe a correção completa? E quem recebeu a primeira versão?'],
        exemplo=[0, 1, 0],
    ),
    (15, 0): dict(
        hints=['O total de vagas não indica se elas estão no horário necessário.',
               'Compare, turno a turno, a procura com as vagas.'],
        tente='Em algum turno sobrou vaga enquanto alguém esperava no outro?',
        exemplo=[0, 1],
    ),
    (15, 1): dict(
        hints=['Teste primeiro a maior procura de manhã e depois a maior procura da tarde.',
               'Qual divisão deixa no máximo uma pessoa esperando em A? E em B?'],
        exemplo=[0, 1, 0],
    ),
}

# Segunda passada, pela régua da Faísca (docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md): o
# pedido diz só a tarefa, curto e sem o dado que entrega a escolha (a especificação fica no quadro); o
# quadro perde a frase que já era a conclusão; o retorno do primeiro erro diz o que olhar no painel, e
# o da primeira parte certa (`tente`, que só aparece com a primeira escolha aceita) começa pelo avanço
# e aponta onde olhar, sem dizer a escolha. Vence a primeira passada onde as duas mexem no mesmo campo.
REGUA_FAISCA = {
    (1, 0): dict(
        prompt='Guarde o aviso dos horários para a recepção, onde o sinal oscila, e diga como vai conferir.',
        quadro='O site da oficina só abre com conexão. O PDF traz o aviso inteiro.',
        ajuste='Sem rede, o link não mostrou os horários. O que leva o conteúdo para dentro do aparelho?',
        tente='O começo está certo: o aviso está no aparelho. Ver o nome dele na lista prova que ele abre?',
    ),
    (1, 1): dict(
        prompt='Recupere o sábado que sumiu da agenda, numa versão que a equipe ainda consiga editar.',
        ajuste='Confira no painel: essa fonte tem o sábado? Ela deixa editar?',
        tente='O começo está certo: a fonte tem os dois dias e deixa editar. Se a correção der errado, com que versão você compara?',
    ),
    (2, 0): dict(
        prompt='Transforme “organizar melhor a fila” numa regra que a recepção consiga conferir.',
        quadro='Pedidos A, B e C, nessa ordem. Há duas vagas, uma por pessoa.',
        ajuste='Com a sua regra, quem chegou primeiro ficou em espera. Que fato do pedido a recepção consegue conferir depois?',
        tente='O começo está certo: A e B têm vaga. E o pedido C, onde ele ficou registrado?',
    ),
    (2, 1): dict(
        prompt='Monte, passo a passo, o atendimento de um pedido até o comprovante.',
        ajuste='Releia o primeiro passo: ele já tem tudo de que precisa para acontecer?',
        tente='O começo está certo. Em que passo alguém receberia uma promessa que o sistema ainda não registrou?',
    ),
    (3, 0): dict(
        ajuste='Veja no painel: a conta deu mais vagas livres do que lugares na sala. Isso pode estar certo?',
        tente='A conta está certa. Qual turno ficou com saldo zero? Ele ainda pode receber alguém?',
    ),
    (3, 1): dict(
        ajuste='Siga o saldo no painel: com zero vagas, a sua condição ainda aceitou alguém?',
        tente='A condição está certa. Quando B consultou o saldo, a vaga de A já aparecia como ocupada?',
    ),
    (4, 0): dict(
        ajuste='Veja o que passou pelo filtro: o pedido 32 continua na conta. Ele ocupa lugar?',
        tente='O filtro está certo. Olhe o código 31 e confira o total: quantas pessoas a lista tem?',
    ),
    (4, 1): dict(
        ajuste='A linha alterada era a 32. O que identifica uma reserva: a posição na tabela ou o código?',
        tente='A reserva certa foi encontrada. Depois da mudança, a pessoa continua inscrita e está na tarde?',
    ),
    (5, 0): dict(
        quadro='Cada comparação ou visita custa uma operação. As duas rotinas dão o resultado certo.',
        ajuste='Veja no painel: quantas operações a grade fez com oito linhas?',
        tente='A rotina está certa. Quantas vezes ela percorre as oito linhas?',
    ),
    (5, 1): dict(
        prompt='Escolha a ferramenta para uma rede instável e o teste que comprova a escolha.',
        ajuste='Depois da queda, os campos de X voltaram vazios. Abrir um segundo mais rápido compensa refazer tudo?',
        tente='A ferramenta está certa. O teste que você escolheu chega a mostrar o que acontece na queda?',
    ),
    (6, 0): dict(
        quadro='A recepção usa a rede da associação. A agenda fica num servidor fora dela.',
        tente='O começo está certo. Siga o pedido no painel: onde ele parou, e o que falta para sair da associação e chegar ao servidor?',
    ),
    (6, 1): dict(
        prompt='Atenda um pedido que chegou durante a queda do serviço.',
        ajuste='O outro terminal conseguiu reservar? Veja de que serviço ele depende.',
        tente='O pedido ficou guardado, bom começo. Desde as 9 h, alguém pode ter ocupado a vaga?',
    ),
    (7, 0): dict(
        prompt='Monte a ficha de presença e diga quem pode consultá-la.',
        quadro='A senha é o número do pedido. A recepção confere o turno na entrada.',
        ajuste='Para que a recepção usaria o documento e a saúde na entrada?',
        tente='A ficha está certa. Com o acesso que você escolheu, quem mais consegue ver a lista?',
    ),
    (7, 1): dict(
        prompt='Responda a um pedido de código que chegou sem você pedir.',
        ajuste='Com o código na mão, o que essa pessoa consegue fazer na sua conta?',
        tente='O código ficou com você, bom começo. O link da mensagem veio de quem?',
    ),
    (8, 0): dict(
        ajuste='O painel mostrou só o fim de cada intervalo. Em que momento a sala ficou mais cheia?',
        tente='O momento da medição está certo. Refaça a conta no painel, na ordem: quem ficou, quem chegou e quem saiu.',
    ),
    (8, 1): dict(
        prompt='Simule o dia do evento e estime a maior fila.',
        ajuste='Você simulou a rotina. Qual das duas distribuições é a do dia do evento?',
        tente='Você simulou o evento. Olhe a fila no fim da primeira meia hora: o que ela diz sobre quando as pessoas chegam?',
    ),
    (9, 0): dict(
        ajuste='Os comentários são de quem? Eles conseguem confirmar um registro oficial?',
        tente='A fonte está certa. Releia a conclusão: o que a busca mostrou de fato, e o que ela não mostrou?',
    ),
    (9, 1): dict(
        prompt='Corrija o número de vagas do aviso e diga como ele foi preparado.',
        ajuste='O resumo diz dez vagas numa sala de oito lugares. Qual dos dois textos dá para conferir?',
        tente='A fonte está certa. Refaça a conta no painel e veja se quem lê o aviso sabe como ele foi feito.',
    ),
    (10, 0): dict(
        ajuste='A etiqueta saiu, e nenhuma senha foi emitida. O que consegue executar uma emissão?',
        tente='O programa está certo. Quantas senhas saíram, e quantas o pedido lista?',
    ),
    (10, 1): dict(
        ajuste='O lote parou com um pedido na fila. Quantos passos ele precisa ao todo?',
        tente='O lote terminou, bom avanço. Releia as conclusões: o que a primeira parada prova, e sobre quais programas?',
    ),
    (11, 0): dict(
        ajuste='O primeiro movimento bateu no bloqueio. Olhe as casas vizinhas da saída.',
        tente='O primeiro movimento está certo. Siga o carrinho no painel: de onde ele parte para o segundo?',
    ),
    (11, 1): dict(
        prompt='Programe o sensor para o carrinho percorrer a pista sem bater.',
        ajuste='O carrinho nem saiu da base, com a pista livre à frente. Releia a regra da casa livre.',
        tente='Ele avança bem nas casas livres. Veja o que a sua regra faz quando o sensor encontra a caixa.',
    ),
    (12, 0): dict(
        prompt='Monte a rotina dos dez pedidos dentro do prazo e diga quanto tempo ela leva.',
        ajuste='Compare no painel o tempo do registro com o prazo de 30 minutos.',
        tente='O registro está certo. Alguém confere as duplicações? Some as etapas da rotina que você montou.',
    ),
    (12, 1): dict(
        prompt='Combine como a equipe revisa a agenda.',
        ajuste='Com essa permissão, quem mais consegue mudar a agenda?',
        tente='A permissão está certa. Quem não foi à reunião consegue revisar? E quem usa só o teclado?',
    ),
    (13, 0): dict(
        ajuste='Releia o apoio: ele deixa a colega mais exposta ou menos?',
        tente='O apoio está certo. Quem pode agir sobre o caso, e o que essa pessoa precisa receber?',
    ),
    (13, 1): dict(
        prompt='Decida o que fazer com os avisos que chegam às 20 h.',
        ajuste='Dois avisos comuns tocaram fora do expediente. Eles precisam chegar agora?',
        tente='Os avisos comuns estão certos. Quem precisa ser acordado por uma urgência? E o próximo turno, onde encontra o que falta?',
    ),
    (14, 0): dict(
        prompt='Escolha uma imagem para o aviso e dê o crédito dela.',
        ajuste='Quem aparece na foto autorizou o uso? Dar crédito resolve isso?',
        tente='O material pode ser usado. O crédito que você escolheu fala desse mesmo material?',
    ),
    (14, 1): dict(
        prompt='Publique a correção do horário do evento.',
        ajuste='O horário publicado é o da ata de hoje?',
        tente='O horário está certo. Agora confira quem a correção alcança e em que formato.',
    ),
    (15, 0): dict(
        prompt='Divida as oito vagas do dia entre manhã e tarde e estime a espera.',
        quadro='Pedidos • 5 de manhã e 3 à tarde. Há 8 vagas no dia, e a tarde fica com as que sobram. Cada pessoa só pode ir no turno que pediu.',
        hints=['Quantas pessoas pediram cada turno?',
               'Compare, turno a turno, a procura com as vagas.'],
        tente='A divisão está certa. Confira no painel quantas pessoas ficaram em espera.',
    ),
    (15, 1): dict(
        prompt='Divida 10 vagas para que, nos dois cenários, no máximo uma pessoa espere.',
        quadro='Cenário A • 6 pedidos de manhã e 3 à tarde. Cenário B • 4 de manhã e 5 à tarde. Cada pessoa só vai no turno que pediu.',
        ajuste='Veja nos dois cenários quantas pessoas ficaram esperando com essa divisão.',
        tente='A divisão funciona nos dois cenários. Quem espera aparece na agenda? E os dois testes ficaram guardados?',
    ),
}
for chave, campos in REGUA_FAISCA.items():
    ATIVIDADE.setdefault(chave, {}).update(campos)

mudou = 0
for n in range(1, 16):
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    texto = arq.read_text(encoding='utf-8')
    m = json.loads(texto)
    for j, mo in enumerate(m['blocks'][-1]['content']['activity']['momentos']):
        novo = ATIVIDADE.get((n, j), {})
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        for campo, valor in novo.items():
            if campo in ('prompt', 'quadro', 'ajuste', 'tente', 'previsao', 'hints'):
                for t in valor if campo == 'hints' else [valor]:
                    assert len(t) <= 200, (n, j, campo, len(t))
            if campo == 'previsao':
                cfg['previsao']['nome'] = valor
            elif campo == 'opcoes':
                for g, opcoes in valor.items():
                    assert len(opcoes) == len(cfg['grupos'][g]['opcoes']), (n, j, g)
                    cfg['grupos'][g]['opcoes'] = opcoes
            elif campo in ('prompt', 'hints'):
                i[campo] = valor
            elif campo in ('quadro', 'exemplo'):
                cfg[campo] = valor
            else:
                sol[campo] = valor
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
