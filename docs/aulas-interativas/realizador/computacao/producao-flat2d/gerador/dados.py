# Conteúdo dos 30 clipes da Computação do Realizador (fonte única do gerador).
# Os clipes moram em três arquivos, cinco aulas em cada; este junta tudo na ordem e guarda o resumo
# do Faça você de cada aula, que abre o storyboard.
# Cada linha de rows: (âncora, plano, alvo, mecanismo, imagem, eventos de atuação, fica parado,
# função, pausa, nota). Ver o README.md desta pasta.

from aulas_01_05 import CLIPES as A1
from aulas_06_10 import CLIPES as A2
from aulas_11_15 import CLIPES as A3

FACA = {
    1: 'Guardar o aviso dos horários de um jeito que abra na recepção sem sinal e escolher como conferir isso; depois, recuperar a agenda com os dois dias numa versão editável, sem perder as anteriores.',
    2: 'Transformar o pedido de organizar melhor a fila numa regra conferível para três pedidos e duas vagas; depois, ordenar as quatro etapas do atendimento para não confirmar vaga que não existe.',
    3: 'Escolher a conta do saldo e o turno que ainda recebe alguém, com a mesma regra para salas de tamanhos diferentes; depois, corrigir a condição e o momento de atualizar o saldo para que só o primeiro de dois pedidos entre.',
    4: 'Contar as reservas que ocupam lugar numa tabela com cancelamento e envio repetido; depois, localizar a reserva pelo código e mudar só o turno dela.',
    5: 'Escolher a rotina com menos operações para oito linhas e estimar a contagem; depois, escolher a ferramenta que recupera o trabalho depois da queda e o teste que mostra isso.',
    6: 'Montar o caminho do pedido do aparelho da associação até a agenda remota; depois, manter o atendimento durante a queda do serviço, sem confirmar vaga incerta.',
    7: 'Montar a ficha de presença só com o necessário e com acesso restrito; depois, proteger a conta diante de uma mensagem que pede o código e buscar ajuda por um caminho independente.',
    8: 'Encontrar o pico e o saldo final da sala na ordem dos fatos; depois, estimar a maior fila do dia de evento e a hipótese de chegada que a explica.',
    9: 'Escolher onde conferir o certificado de um anúncio e o que já dá para afirmar; depois, corrigir o número de vagas de um aviso feito com inteligência artificial e registrar como ele foi preparado.',
    10: 'Gerar o programa que emite três senhas, e não uma etiqueta; depois, liberar o passo que faltava e interpretar o alcance de um teste interrompido no limite.',
    11: 'Levar o carrinho até a bancada em três movimentos, sem atravessar o bloqueio; depois, programar a resposta ao sensor nas casas livres e diante da caixa.',
    12: 'Escolher como registrar os dez pedidos dentro do prazo, com revisão humana, e dizer o tempo total; depois, configurar a agenda com edição restrita, revisão em outro horário e controle por teclado.',
    13: 'Apoiar a pessoa atingida numa reunião virtual e encaminhar o caso sem ampliar a exposição; depois, organizar os avisos fora do horário com plantão, resumo e pendência registrada.',
    14: 'Escolher um material autorizado para o aviso e o crédito que corresponde a ele; depois, publicar a correção do horário para o grupo original, com texto, fonte e data.',
    15: 'Dividir as oito vagas entre manhã e tarde sem deixar ninguém esperando; depois, montar a agenda de dez vagas que aguenta os dois cenários e guardar as duas simulações.',
}

CLIPES = [*A1, *A2, *A3]

# Tom de cada fala do Zappy, do André e da Débora no lote de voz, quando não é o que a frase sugere
# (zappy_no_video.tom: pergunta é [curious], "Ih," e "Ah, não" são [thoughtful], o resto é [pleased, lively voice]).
# Vai para o evento da fala no cenas.json ("tom"): o atalho tentador, dito com convicção, e a ideia do Zappy.
TOM = {
    'Salva por cima mesmo, ninguém vai querer a versão velha.': '[confident, clear, unhurried voice]',
    'Confirmo logo, depois eu vejo se tem.': '[confident, clear, unhurried voice]',
    'Ordenei por bairro, agora é só mudar a linha 3.': '[confident, clear, unhurried voice]',
    'Fico com o rápido, tempo é dinheiro.': '[confident, clear, unhurried voice]',
    'Vou mandar no grupo da igreja também, melhor prevenir.': '[confident, clear, unhurried voice]',
    'Põe um programa para vigiar o outro e avisar se travou!': '[excited]',
    'Desliga esse sensor, ele vive parando o portão à toa.': '[confident, clear, unhurried voice]',
    'A planilha classificou sozinha, pode mandar para o contador assim.': '[confident, clear, unhurried voice]',
    'Pego a foto da busca e escrevo imagem da internet embaixo.': '[confident, clear, unhurried voice]',
    'Seis e seis é o mais justo, ninguém pode reclamar.': '[confident, clear, unhurried voice]',
}
