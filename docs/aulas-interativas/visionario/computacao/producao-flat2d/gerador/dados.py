# Conteúdo dos 30 clipes da Computação do Visionário (fonte única do gerador).
# Os clipes moram em três arquivos, cinco aulas em cada; este junta tudo na ordem e guarda o resumo
# do Faça você de cada aula, que abre o storyboard.
# Cada linha de rows: (âncora, plano, alvo, mecanismo, imagem, eventos de atuação, fica parado,
# função, pausa, nota). Ver o README.md desta pasta.

from aulas_01_05 import CLIPES as A1
from aulas_06_10 import CLIPES as A2
from aulas_11_15 import CLIPES as A3

FACA = {
    1: 'Adaptar a função de alerta do viveiro aos três canteiros da horta, com o limite e a comparação certos; depois, montar a rotina que barra uma leitura impossível antes do alerta.',
    2: 'Escolher a busca mais barata para achar o sensor 16 e contar as consultas; depois, escolher a versão do painel e um teste justo pelo critério combinado.',
    3: 'Gerar um programa, e não uma etiqueta, que leve o robô a ler dois canteiros; depois, corrigir o gerador para registrar 1, 2 e 3 sem ler na base.',
    4: 'Montar o modelo do tanque com a reposição e a rega que garantem a reserva; depois, classificar um teste interrompido e o alcance de um verificador de parada.',
    5: 'Levar o robô até o sensor sem passar pelo centro, por uma das duas rotas; depois, programar a resposta ao sensor para parar diante da caixa.',
    6: 'Levar a consulta do tablet até o servidor, na ordem dos aparelhos; depois, entregar os dois lotes sem rejeição gastando no máximo um crédito.',
    7: 'Contar as visitas do painel sem identificar ninguém e com prazo de descarte; depois, responder a uma extensão que pede contatos sem expor a turma.',
    8: 'Calcular a média da manhã só com as leituras que existem; depois, mostrar a umidade da tarde como série no tempo e a mudança do primeiro ao último dia.',
    9: 'Reconstruir a saída da regra e a do modelo e decidir como verificar o conflito; depois, achar o grupo em que o classificador mais erra e propor um teste com fotos inéditas.',
    10: 'Refazer o gráfico do volume com a origem em zero e a fonte identificada; depois, publicar a correção do boletim para quem recebeu a primeira versão.',
    11: 'Organizar os alertas para que os estudantes não sejam acordados e a urgência vá para a equipe adulta; depois, redesenhar o turno com registro automático e revisão humana.',
    12: 'Configurar o mural com edição restrita, revisão assíncrona e versões; depois, acolher uma pessoa atacada no fórum e sinalizar o abuso sem ampliar a exposição.',
    13: 'Escolher uma trilha autorizada e a ficha de créditos que corresponde a ela; depois, publicar o boletim com transcrição, descrição com dados e o público combinado.',
    14: 'Planejar a entrega do painel em 6 horas, com teste, margem e revisão de outra pessoa; depois, defender um piloto com indicadores dos dois lados e data de revisão.',
    15: 'Regar os canteiros secos do dia quente com a dose que preserva a reserva; depois, criar um painel viável nos dois dias, com fonte e ressalva da simulação.',
}

CLIPES = [*A1, *A2, *A3]

# Tom de cada fala do Zappy, do Dedé e da Debinha no lote de voz, quando não é o que a frase sugere
# (zappy_no_video.tom: pergunta é [curious], "Ih," e "Ah, não" são [thoughtful], o resto é [pleased, lively voice]).
# Vai para o evento da fala no cenas.json ("tom"): objeção, aposta, plano ou desânimo.
TOM = {
    'Duzentos toques e eu ainda nem cheguei em 2009!': '[thoughtful]',
    'Mas o meu também está certo, são 3 séries.': '[confident, clear, unhurried voice]',
    'Dá para saber antes, sem esperar a semana passar.': '[confident, clear, unhurried voice]',
    'Pode rodar, esse vai direto na chegada.': '[confident, clear, unhurried voice]',
    'Pedi tudo, vai que um dia precisa.': '[confident, clear, unhurried voice]',
    'Minha turma não foi tão mal assim!': '[thoughtful]',
    'Vou testar de novo com os comentários do treino.': '[confident, clear, unhurried voice]',
    'Vou apagar e postar o número certo, ninguém precisa saber.': '[confident, clear, unhurried voice]',
    'Na descrição eu ponho gráfico colorido.': '[confident, clear, unhurried voice]',
    'Sem capa animada, ninguém vai se inscrever.': '[confident, clear, unhurried voice]',
    'Um número grande no painel resolve: a bateria dá conta.': '[confident, clear, unhurried voice]',
}
