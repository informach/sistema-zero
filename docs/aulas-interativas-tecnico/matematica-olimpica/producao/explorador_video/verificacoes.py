"""As verificações da apostila do Explorador (7 e 8 anos): uma pergunta por aula, na mesma ideia do vídeo, com números
e palavras da faixa. Trocam só o texto e a resposta do banco comum, que serve também às faixas mais velhas."""


def _n(prompt, valor, solucao):
    return dict(prompt=prompt, answer=str(valor), value=float(valor), solution=solucao)


VERIFICACAO = {
    2: dict(prompt='A fila repete estrela, círculo, quadrado. Qual figura fica no lugar número 9? Conte como você descobriu.',
            answer='quadrado', solution='O quadrado fecha cada bloco de três: fica no 3, no 6 e no 9.'),
    4: _n('Dois potes iguais de tampinhas e mais 4 tampinhas soltas dão 12 tampinhas. Quantas tampinhas tem em cada pote?', 4,
          'Tire as 4 soltas: sobram 8. Reparta igual nos dois potes: 4 em cada um.'),
    6: _n('Do portão até a árvore são 4 quadradinhos para a direita e 2 para cima. Quantos passos tem o caminho?', 6,
          'Quatro passos para a direita e mais dois para cima: 6 passos.'),
    7: _n('Há 4 símbolos e 4 molduras. Só um par não pode. Quantos pares dá para fazer?', 15,
          'A tabela inteira tem 4 linhas de 4: 16 pares. Tire o que não pode: 15.'),
    8: _n('Numa pesquisa, 4 pessoas escolheram cachorro, 6 escolheram gato e 3 escolheram peixe. Quantas pessoas responderam?', 13,
          'Junte as três barras: 4, mais 6, mais 3 dá 13.'),
    9: _n('A balança está reta: duas caixinhas iguais e mais 2 bolinhas de um lado, e 12 bolinhas do outro. Quantas bolinhas tem em cada caixinha?', 5,
          'Tire 2 bolinhas de cada lado: sobram 10. Reparta igual nas duas caixinhas: 5 em cada uma.'),
    10: _n('Para chegar à praça são 3 quarteirões para a direita e 1 para cima, em qualquer ordem. Quantos caminhos diferentes existem?', 4,
           'Pense em quando você sobe: antes do primeiro quarteirão, depois do primeiro, depois do segundo ou no fim. São 4 caminhos.'),
    11: _n('Um tapete tem 3 linhas de 5 quadradinhos. Cortaram um pedaço de 4 quadradinhos. Quantos sobraram?', 11,
           'Linha por linha: 5, 10, 15. Tire os 4 que foram cortados: 11.'),
    12: dict(prompt='Um trem cresce assim: 3, 6 e 9 bloquinhos. Quantos bloquinhos vai ter a figura 5? Conte como você descobriu.',
             answer='15 bloquinhos', solution='Chegam sempre 3: depois do 9 vem o 12, e depois o 15.'),
    13: _n('Numa gaveta há meias de 3 cores, todas misturadas. Quantas meias é preciso tirar, sem olhar, para ter certeza de pegar duas da mesma cor?', 4,
           'No caso mais azarado, as 3 primeiras saem de cores diferentes. A quarta repete uma delas.'),
    14: _n('Num código, estrela mais estrela mais 6 dá 16. Quanto vale a estrela?', 5,
           'Tire o 6: sobram 10. Duas estrelas iguais que dão 10: 5 e 5.'),
    18: _n('Com 12 quadradinhos, monte todos os retângulos que conseguir. Qual é o menor contorno?', 14,
           'Uma linha de 12 tem contorno 26; duas de 6, 16; três de 4, 14. O menor é 14.'),
}
VERIFICACAO[2]['rubric'] = ['Mostra o bloco de três.', 'Usa o lugar em que o bloco fecha para chegar ao número 9.']
VERIFICACAO[12]['rubric'] = ['Mostra o que chega de uma figura para a outra.', 'Não confunde o lugar da figura com a quantidade de bloquinhos.']

# O engano comum de cada aula, nas palavras do vídeo (o banco comum traz termos das faixas mais velhas).
ERRO = {
    7: 'Somar as peças em vez de contar as combinações, ou esquecer que um par não pode.',
    12: 'Confundir o lugar da figura com a quantidade de peças, ou contar um salto a mais.',
    14: 'Dar valores diferentes ao mesmo desenho no mesmo código.',
    15: 'Esquecer a sobra, ou contar a sobra como um grupo cheio, sem voltar à pergunta.',
    16: 'Comparar só os números, sem olhar se um está em quilos e o outro em gramas.',
    17: 'Contar a casa de hoje como um dia, ou esquecer que uma hora tem sessenta minutos.',
    18: 'Ficar com a primeira escolha que funcionou, sem testar as outras.',
}
