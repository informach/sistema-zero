# Conteúdo dos 30 clipes da Computação do Arquiteto (fonte única do gerador).
# Os clipes moram em três arquivos, cinco aulas em cada; este junta tudo na ordem e guarda o resumo
# do Faça você de cada aula, que abre o storyboard.
# Cada linha de rows: (âncora, plano, alvo, mecanismo, imagem, eventos de atuação, fica parado,
# função, pausa, nota). Ver o README.md desta pasta.

from aulas_01_05 import CLIPES as A1
from aulas_06_10 import CLIPES as A2
from aulas_11_15 import CLIPES as A3

FACA = {
    1: 'Montar a lista dos postos que precisam de reposição, com a regra e o dado certos; depois, registrar uma entrega no posto B sem mexer nos outros.',
    2: 'Ordenar os crachás da recepção por seleção; depois, achar o código 12 pela busca binária, com o desempate combinado.',
    3: 'Programar a parada e a chamada menor da árvore de luz; depois, somar as fileiras do palco por recursão, na volta das chamadas.',
    4: 'Programar o totem de orientação para três visitantes; depois, ligar a Entrada ao Palco em dois trechos pelo mapa da feira.',
    5: 'Programar a catraca para que um ingresso válido libere uma passagem só; depois, corrigir a transição que falta quando o prazo acaba.',
    6: 'Dividir as caixas entre dois balcões e reunir os subtotais; depois, ordenar leituras e gravações sem perder uma retirada.',
    7: 'Montar o caminho do pedido do mapa até o serviço; depois, mostrar a mudança de hoje com a ligação direta fora do ar.',
    8: 'Decidir o que fazer com um convite que chegou com anexo; depois, interromper o uso e relatar os sinais de um computador que age sozinho.',
    9: 'Proteger uma lista guardada no aparelho e decidir quem a abre; depois, mandar um relatório por um caminho protegido e só a quem pode recebê-lo.',
    10: 'Traçar uma rota no mapa da feira pedindo só o dado necessário; depois, ler a cláusula de um serviço de lembretes antes de ativar.',
    11: 'Revisar o resumo de uma ferramenta de inteligência artificial sem ir além de quem respondeu; depois, avaliar a promessa de um vídeo patrocinado.',
    12: 'Corrigir um boato sobre a feira com uma fonte verificável, no grupo certo; depois, escolher e creditar uma imagem para a página pública.',
    13: 'Priorizar o bairro pela proporção de pessoas sem transporte; depois, montar uma inscrição que atenda quem tem pouco ou nenhum acesso à internet.',
    14: 'Programar o painel de avisos dentro do limite de energia e decidir quem escolhe os avisos; depois, escolher uma escala que reduza a fila sem cortar pausas, com revisão.',
    15: 'Entregar a bateria ao palco com um portão que recuse a chegada sem bateria; depois, criar uma fase possível e protegida.',
}

CLIPES = [*A1, *A2, *A3]

# Tom de cada fala do Zappy, do Dedé e da Debinha no lote de voz, quando não é o que a frase sugere
# (zappy_no_video.tom: pergunta é [curious], "Ih," e "Ah, não" são [thoughtful], o resto é [pleased, lively voice]).
# Vai para o evento da fala no cenas.json ("tom"): objeção, aposta, plano ou desânimo.
TOM = {
    'Deixa comigo, eu ponho as maçãs na mochila.': '[confident, clear, unhurried voice]',
    'Menor que 50, e duvido que você acerte.': '[confident, clear, unhurried voice]',
    'Deixa que eu conto quatro, sou mais rápido.': '[confident, clear, unhurried voice]',
    'Com o print, eu nunca perco o ônibus.': '[confident, clear, unhurried voice]',
    'Vou instalar agora, antes que acabe.': '[interested, animated voice]',
    'Relaxa, ninguém abre pasta de geografia.': '[confident, clear, unhurried voice]',
    'Vou mandar no grupo da família, só por garantia.': '[confident, clear, unhurried voice]',
    'Meu primo chega em casa moído, e o aplicativo comemora.': '[thoughtful]',
    'Calma, Dedé: muda uma coisa só e testa de novo.': '[confident, clear, unhurried voice]',
}
