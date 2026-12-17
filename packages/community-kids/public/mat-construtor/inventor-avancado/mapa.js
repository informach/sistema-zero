function openQ() {
  return D.kind === 'justification' || D.i === 25
}
const data = [
    {
      i: 0,
      j: 0,
      kind: 'choice',
      q: 'Há 4 opções de entrada e 5 oficinas. Escolhendo uma entrada e uma oficina, quantas combinações existem?',
      o: ['20', '19', '9'],
      hint: 'Fixe a primeira entrada. Quantas oficinas cabem nessa linha?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 1,
      kind: 'choice',
      q: 'Com os algarismos 2, 4, 6, 8, quantos números de dois algarismos distintos podem ser formados?',
      o: ['12', '6', '16'],
      hint: 'Depois da primeira escolha, risque a diagonal para não repetir o algarismo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 2,
      kind: 'choice',
      q: 'Em um grupo de 6 pessoas, quantos pares diferentes podem conversar uma vez?',
      o: ['30', '12', '15'],
      hint: 'Se Ana falou com Beto, Beto também falou com Ana. Conte o encontro uma vez.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 3,
      kind: 'choice',
      q: 'Há 50 cartões numerados. 13 têm estrela. Quantos não têm estrela?',
      o: ['37', '63', '13'],
      hint: 'Junte os dois grupos. A soma precisa reconstruir a coleção.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 4,
      kind: 'choice',
      q: 'Em 36 estudantes, 20 gostam de desenho, 18 de música e 8 de ambos. Quantos gostam de pelo menos uma atividade?',
      o: ['30', '46', '38'],
      hint: 'Quem está nos dois grupos entrou duas vezes na soma. Ajuste a região central.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 5,
      kind: 'choice',
      q: 'Uma senha tem uma letra entre 4 opções e um algarismo entre 5 opções, mas uma combinação específica é proibida. Quantas senhas são válidas?',
      o: ['20', '9', '19'],
      hint: 'Calcule todas as senhas e remova só a proibida.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 6,
      kind: 'numeric',
      q: 'Um percurso exige escolher uma de 3 pontes, depois uma de 4 trilhas e, por fim, uma de 2 saídas. Quantos percursos existem?',
      o: [],
      hint: 'Fixe a ponte e a trilha. Quantas saídas há para cada par?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 7,
      kind: 'numeric',
      q: 'Uma pessoa pode escolher incluir ou não cada um de 5 adesivos diferentes. Quantas seleções existem, incluindo não escolher nenhum?',
      o: [],
      hint: 'Mesmo sem escolher nenhum adesivo existe uma seleção. Cada novo adesivo permite duas decisões.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma verificação de resposta para esta ideia: organize uma contagem por casos.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Recalcular e testar um limite ou caso simples' },
        { id: 'verify', label: 'Comparar com a resposta e corrigir a etapa divergente' },
        { id: 'understand', label: 'Retomar a pergunta e a unidade esperada' },
        { id: 'represent', label: 'Refazer a representação ou relação usada' },
      ],
    },
    {
      i: 0,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente casos disjuntos e cobertura completa.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique quando escolhas devem ser multiplicadas em uma contagem.',
      o: [],
      e: 'Se há 3 camisetas e 2 calças e qualquer uma pode combinar com qualquer outra, cada camiseta abre 2 escolhas. São 3 grupos de 2, isto é, 3·2=6 combinações. Multiplicamos porque as escolhas acontecem em etapas independentes e formam pares ordenados.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      kind: 'justification',
      rubric: [
        'Lista completa e sem repetições',
        'Ordem de listagem explicada',
        'Justificativa de que nada ficou de fora',
        'Previsão do novo total conferida',
      ],
      q: 'Combine uma entrada, uma oficina e um turno. Liste todas as combinações em uma ordem que ajude a conferir se faltou alguma.',
      o: [],
      e: 'Com 2 entradas, 2 oficinas e 2 turnos, fixei a primeira entrada e listei as duas oficinas de manhã e à tarde. Repeti com a segunda entrada.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 7,
      j: 1,
      kind: 'justification',
      rubric: [
        'Lista completa e sem repetições',
        'Ordem de listagem explicada',
        'Justificativa de que nada ficou de fora',
        'Previsão do novo total conferida',
      ],
      q: 'Explique por que a sua ordem garante que nada se repete.',
      o: [],
      e: 'Cada código registra uma escolha em cada posição. Ao mudar a entrada, abro um grupo que não repete os anteriores.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 7,
      j: 2,
      kind: 'justification',
      rubric: [
        'Lista completa e sem repetições',
        'Ordem de listagem explicada',
        'Justificativa de que nada ficou de fora',
        'Previsão do novo total conferida',
      ],
      q: 'Aumente uma das escolhas e preveja o novo total antes de contar.',
      o: [],
      e: 'Com 3 entradas em vez de 2, prevejo mais 4 casos. O total passa de 8 para 12.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 0,
      kind: 'choice',
      q: 'Há 5 opções de entrada e 6 oficinas. Escolhendo uma entrada e uma oficina, quantas combinações existem?',
      o: ['11', '29', '30'],
      hint: 'Fixe a primeira entrada. Quantas oficinas cabem nessa linha?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 1,
      kind: 'choice',
      q: 'Com os algarismos 1, 3, 5, 7, 9, quantos números de dois algarismos distintos podem ser formados?',
      o: ['20', '10', '25'],
      hint: 'Depois da primeira escolha, risque a diagonal para não repetir o algarismo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 2,
      kind: 'choice',
      q: 'Em um grupo de 8 pessoas, quantos pares diferentes podem conversar uma vez?',
      o: ['28', '56', '24'],
      hint: 'Se Ana falou com Beto, Beto também falou com Ana. Conte o encontro uma vez.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 3,
      kind: 'choice',
      q: 'Há 80 cartões numerados. 21 têm estrela. Quantos não têm estrela?',
      o: ['21', '59', '101'],
      hint: 'Junte os dois grupos. A soma precisa reconstruir a coleção.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 4,
      kind: 'choice',
      q: 'Em 50 estudantes, 31 gostam de desenho, 24 de música e 12 de ambos. Quantos gostam de pelo menos uma atividade?',
      o: ['43', '55', '67'],
      hint: 'Quem está nos dois grupos entrou duas vezes na soma. Ajuste a região central.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 5,
      kind: 'choice',
      q: 'Uma senha tem uma letra entre 5 opções e um algarismo entre 6 opções, mas uma combinação específica é proibida. Quantas senhas são válidas?',
      o: ['30', '11', '29'],
      hint: 'Calcule todas as senhas e remova só a proibida.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 6,
      kind: 'numeric',
      q: 'Um percurso exige escolher uma de 4 pontes, depois uma de 5 trilhas e, por fim, uma de 3 saídas. Quantos percursos existem?',
      o: [],
      hint: 'Fixe a ponte e a trilha. Quantas saídas há para cada par?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 7,
      kind: 'numeric',
      q: 'Uma pessoa pode escolher incluir ou não cada um de 6 adesivos diferentes. Quantas seleções existem, incluindo não escolher nenhum?',
      o: [],
      hint: 'Mesmo sem escolher nenhum adesivo existe uma seleção. Cada novo adesivo permite duas decisões.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize uma contagem por casos.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 1,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente casos disjuntos e cobertura completa.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique como conferir que uma divisão em casos cobre todas as possibilidades.',
      o: [],
      e: 'Ao contar números por paridade, separo todos os casos em pares e ímpares. Nenhum número inteiro pertence aos dois grupos e todo inteiro pertence a um deles. Como os casos são disjuntos e cobrem o universo, somar as duas contagens dá o total sem duplicação.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 69,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 6 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 30. Sem ordem: 15. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 70,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 7 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 42. Sem ordem: 21. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 71,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 8 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 56. Sem ordem: 28. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 72,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 4 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 12. Sem ordem: 6. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 89,
      j: 0,
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 4 e 5, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 90,
      j: 0,
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 5 e 6, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 91,
      j: 0,
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 6 e 7, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 92,
      j: 0,
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 2 e 3, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 28,
      j: 0,
      kind: 'lab',
      rubric: [
        'A montagem representa os dados.',
        'A resposta combina com o que a montagem mostra.',
        'A explicação liga a ação ao resultado.',
      ],
      q: 'Vá de A até B usando somente movimentos para cima e para a direita. Guarde os caminhos que encontrar, sem repetir a mesma sequência. Quantos caminhos diferentes existem?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Quantidade de caminhos diferentes',
      transfer: false,
    },
    {
      i: 28,
      j: 0,
      kind: 'lab',
      rubric: [
        'A montagem representa os dados.',
        'A resposta combina com o que a montagem mostra.',
        'A explicação liga a ação ao resultado.',
      ],
      q: 'Vá de A até B usando somente movimentos para cima e para a direita. Guarde os caminhos que encontrar, sem repetir a mesma sequência. Quantos caminhos diferentes existem?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Quantidade de caminhos diferentes',
      transfer: true,
    },
    {
      i: 73,
      j: 0,
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (3,2), só para a direita ou para cima. Quantos caminhos passam por (2,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Até o ponto, a única subida pode ocupar 3 posições. Depois dele, faltam uma subida e um passo à direita, em duas ordens. Passam 3 × 2 = 6 caminhos. Ao listar os 10 caminhos sem repetição, sobram 4 que evitam o ponto.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 74,
      j: 0,
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (4,2), só para a direita ou para cima. Quantos caminhos passam por (3,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Até o ponto, a única subida pode ocupar 4 posições. Depois dele, faltam uma subida e um passo à direita, em duas ordens. Passam 4 × 2 = 8 caminhos. Ao listar os 15 caminhos sem repetição, sobram 7 que evitam o ponto.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 75,
      j: 0,
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (2,2), só para a direita ou para cima. Quantos caminhos passam por (1,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Até o ponto, a única subida pode ocupar 2 posições. Depois dele, faltam uma subida e um passo à direita, em duas ordens. Passam 2 × 2 = 4 caminhos. Ao listar os 6 caminhos sem repetição, sobram 2 que evitam o ponto.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 0,
      kind: 'choice',
      q: 'Cartões de 1 a 8 formam quatro pares cuja soma é 9. Qual é o menor número de cartões distintos suficiente para garantir um par de soma 9?',
      o: ['4', '5', '8'],
      hint: 'Forme os pares que somam 9. Tente escolher um de cada par antes de repetir.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 1,
      kind: 'choice',
      q: 'Escolhemos números inteiros distintos. Qual é o menor número de escolhas suficiente para garantir dois com o mesmo resto na divisão por 3?',
      o: ['3', '4', '6'],
      hint: 'As caixas podem representar os restos 0, 1 e 2.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 2,
      kind: 'choice',
      q: 'Dos cartões 1 a 10, qual conjunto de cinco ainda evita pares de soma 11?',
      o: ['1, 2, 3, 4, 5', '2, 3, 4, 5, 9', '1, 2, 3, 4, 10'],
      hint: 'Verifique se alguma alternativa usa os dois elementos da mesma linha.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 3,
      kind: 'choice',
      q: 'Entre 9 números inteiros escolhidos, qual é a maior quantidade mínima que podemos garantir que tenha a mesma paridade?',
      o: ['4', '9', '5'],
      hint: 'Distribua entre duas caixas, uma para pares e outra para ímpares.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 4,
      kind: 'choice',
      q: 'Uma estante tem 5 prateleiras. Qual é o menor número de livros suficiente para garantir que alguma prateleira tenha pelo menos 3?',
      o: ['10', '11', '15'],
      hint: 'Quantos livros cabem antes de aparecer um terceiro em uma prateleira?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 5,
      kind: 'choice',
      q: 'De 1 a 12, agrupamos pares de soma 13. Qual é o maior número de cartões que podemos escolher sem completar nenhum par?',
      o: ['7', '5', '6'],
      hint: 'Cada par permite escolher um cartão sem completar a soma.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 0,
      kind: 'choice',
      q: '13 cartões são distribuídos em 12 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia?',
      o: ['3', '1', '2'],
      hint: 'Coloque uma camada por vez. Onde caberá a sobra?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 1,
      kind: 'choice',
      q: 'Qual é o menor número de meias que precisam ser retiradas no escuro de uma gaveta com 3 cores para garantir duas da mesma cor?',
      o: ['6', '3', '4'],
      hint: 'Tente tirar uma meia de cada cor. O que acontece na próxima retirada?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 2,
      kind: 'choice',
      q: 'Ao dividir números inteiros por 4, quantas classes de resto existem? São essas classes que garantem uma repetição ao escolher 5 números inteiros.',
      o: ['5', '4', '3'],
      hint: 'A primeira classe começa em zero e a última vem antes do divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 3,
      kind: 'choice',
      q: 'Há 6 categorias. Qual é o maior número de objetos que pode ser escolhido sem repetir categoria?',
      o: ['5', '12', '6'],
      hint: 'Experimente colocar só um objeto em cada categoria.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 4,
      kind: 'choice',
      q: '29 sementes serão colocadas em 7 vasos. Se a distribuição for tão equilibrada quanto possível, qual é o maior número em um vaso?',
      o: ['7', '4', '5'],
      hint: 'Depois das camadas completas, distribua as sementes restantes uma por vaso.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 5,
      kind: 'choice',
      q: 'Há 4 símbolos possíveis. Qual é o menor número de fichas que garante pelo menos três com o mesmo símbolo?',
      o: ['9', '12', '8'],
      hint: 'Deixe duas fichas de cada símbolo. O que a próxima ficha obriga?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 6,
      kind: 'numeric',
      q: 'Em 9 grupos, qual é o menor número de participantes que garante que algum grupo tenha pelo menos 4 pessoas?',
      o: [],
      hint: 'Deixe cada grupo com uma pessoa a menos que o alvo. Acrescente mais uma ao total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 7,
      kind: 'numeric',
      q: '52 arquivos foram organizados em 10 pastas. Qual é o menor valor possível para a quantidade de arquivos na pasta mais cheia?',
      o: [],
      hint: 'Veja quantas pastas ficam com um arquivo a mais que as outras.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma prova de garantia pelo pior caso.',
      o: [],
      hint: 'Passos independentes podem trocar de lugar; respeite o que cada passo precisa para começar.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Distribuir o máximo sem atingir a cota' },
        { id: 'solve', label: 'Adicionar um objeto que força a cota' },
        { id: 'verify', label: 'Mostrar um exemplo que prova a minimalidade' },
        { id: 'understand', label: 'Identificar objetos e categorias' },
      ],
    },
    {
      i: 4,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente o pior caso antes de forçar a cota.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que uma repetição fica inevitável quando há mais objetos do que categorias.',
      o: [],
      e: 'Com três cores de etiqueta, é possível distribuir três objetos usando uma cor para cada um. O quarto objeto precisa receber uma das três cores já usadas. Assim, quatro objetos em três categorias garantem uma repetição.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 8,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distribuição sem repetição encontrada',
        'Melhor caso justificado',
        'Explicação de por que a peça seguinte obriga',
        'Regra escrita para qualquer número de caixas',
      ],
      q: 'Distribua uma peça de cada vez. Com quantas peças alguma caixa precisa receber duas, mesmo tentando evitar uma repetição?',
      o: [],
      e: 'Com 3 caixas, coloquei uma peça em cada. A quarta peça precisou dividir uma caixa.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 8,
      j: 1,
      kind: 'justification',
      rubric: [
        'Distribuição sem repetição encontrada',
        'Melhor caso justificado',
        'Explicação de por que a peça seguinte obriga',
        'Regra escrita para qualquer número de caixas',
      ],
      q: 'Explique qual é a melhor distribuição possível e por quê.',
      o: [],
      e: 'Com uma por caixa usei todos os lugares sem repetir. Com menos peças ainda posso evitar a repetição.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 8,
      j: 2,
      kind: 'justification',
      rubric: [
        'Distribuição sem repetição encontrada',
        'Melhor caso justificado',
        'Explicação de por que a peça seguinte obriga',
        'Regra escrita para qualquer número de caixas',
      ],
      q: 'Refaça com um número diferente de caixas e compare.',
      o: [],
      e: 'Com 5 caixas, 5 peças podem ficar separadas. A sexta obriga a repetir. Para n caixas são n + 1 peças.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 32,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Distribua as fichas para reduzir ao máximo a caixa mais cheia. Mesmo nessa distribuição, qual quantidade mínima precisa estar em alguma caixa?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Menor ocupação possível da caixa mais cheia',
      transfer: false,
    },
    {
      i: 32,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Distribua as fichas para reduzir ao máximo a caixa mais cheia. Mesmo nessa distribuição, qual quantidade mínima precisa estar em alguma caixa?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Menor ocupação possível da caixa mais cheia',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      kind: 'choice',
      q: '25 cartões são distribuídos em 8 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia?',
      o: ['3', '5', '4'],
      hint: 'Coloque uma camada por vez. Onde caberá a sobra?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 1,
      kind: 'choice',
      q: 'Qual é o menor número de meias que precisam ser retiradas no escuro de uma gaveta com 4 cores para garantir duas da mesma cor?',
      o: ['8', '5', '4'],
      hint: 'Tente tirar uma meia de cada cor. O que acontece na próxima retirada?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 2,
      kind: 'choice',
      q: 'Ao dividir números inteiros por 6, quantas classes de resto existem? São essas classes que garantem uma repetição ao escolher 7 números inteiros.',
      o: ['5', '6', '7'],
      hint: 'A primeira classe começa em zero e a última vem antes do divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 3,
      kind: 'choice',
      q: 'Há 8 categorias. Qual é o maior número de objetos que pode ser escolhido sem repetir categoria?',
      o: ['16', '8', '7'],
      hint: 'Experimente colocar só um objeto em cada categoria.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 4,
      kind: 'choice',
      q: '43 sementes serão colocadas em 8 vasos. Se a distribuição for tão equilibrada quanto possível, qual é o maior número em um vaso?',
      o: ['8', '5', '6'],
      hint: 'Depois das camadas completas, distribua as sementes restantes uma por vaso.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 5,
      kind: 'choice',
      q: 'Há 5 símbolos possíveis. Qual é o menor número de fichas que garante pelo menos três com o mesmo símbolo?',
      o: ['11', '10', '15'],
      hint: 'Deixe duas fichas de cada símbolo. O que a próxima ficha obriga?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 6,
      kind: 'numeric',
      q: 'Em 12 grupos, qual é o menor número de participantes que garante que algum grupo tenha pelo menos 5 pessoas?',
      o: [],
      hint: 'Deixe cada grupo com uma pessoa a menos que o alvo. Acrescente mais uma ao total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 7,
      kind: 'numeric',
      q: '77 arquivos foram organizados em 12 pastas. Qual é o menor valor possível para a quantidade de arquivos na pasta mais cheia?',
      o: [],
      hint: 'Veja quantas pastas ficam com um arquivo a mais que as outras.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma verificação de resposta para esta ideia: organize uma prova de garantia pelo pior caso.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Recalcular e testar um limite ou caso simples' },
        { id: 'verify', label: 'Comparar com a resposta e corrigir a etapa divergente' },
        { id: 'understand', label: 'Retomar a pergunta e a unidade esperada' },
        { id: 'represent', label: 'Refazer a representação ou relação usada' },
      ],
    },
    {
      i: 5,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente o pior caso antes de forçar a cota.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique o pior caso usado para garantir três objetos da mesma categoria.',
      o: [],
      e: 'Para evitar três objetos da mesma cor entre quatro cores, o pior caso coloca dois em cada cor, totalizando 8. O nono objeto entra em alguma dessas cores e eleva sua quantidade para 3. Logo, 9 garante a cota.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 33,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Experimente distribuir as fichas. Qual é o menor total de fichas que garante uma caixa com pelo menos duas, em qualquer distribuição?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantas fichas garantem a repetição?',
      transfer: false,
    },
    {
      i: 33,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Experimente distribuir as fichas. Qual é o menor total de fichas que garante uma caixa com pelo menos duas, em qualquer distribuição?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantas fichas garantem a repetição?',
      transfer: true,
    },
    {
      i: 6,
      j: 0,
      kind: 'choice',
      q: '37 cartões são distribuídos em 9 caixas. Qual é o menor valor possível para a quantidade de cartões na caixa mais cheia?',
      o: ['6', '4', '5'],
      hint: 'Coloque uma camada por vez. Onde caberá a sobra?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 1,
      kind: 'choice',
      q: 'Qual é o menor número de meias que precisam ser retiradas no escuro de uma gaveta com 5 cores para garantir duas da mesma cor?',
      o: ['6', '5', '10'],
      hint: 'Tente tirar uma meia de cada cor. O que acontece na próxima retirada?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 2,
      kind: 'choice',
      q: 'Ao dividir números inteiros por 8, quantas classes de resto existem? São essas classes que garantem uma repetição ao escolher 9 números inteiros.',
      o: ['7', '8', '9'],
      hint: 'A primeira classe começa em zero e a última vem antes do divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 3,
      kind: 'choice',
      q: 'Há 10 categorias. Qual é o maior número de objetos que pode ser escolhido sem repetir categoria?',
      o: ['9', '20', '10'],
      hint: 'Experimente colocar só um objeto em cada categoria.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 4,
      kind: 'choice',
      q: '61 sementes serão colocadas em 10 vasos. Se a distribuição for tão equilibrada quanto possível, qual é o maior número em um vaso?',
      o: ['6', '10', '7'],
      hint: 'Depois das camadas completas, distribua as sementes restantes uma por vaso.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 5,
      kind: 'choice',
      q: 'Há 6 símbolos possíveis. Qual é o menor número de fichas que garante pelo menos três com o mesmo símbolo?',
      o: ['18', '13', '12'],
      hint: 'Deixe duas fichas de cada símbolo. O que a próxima ficha obriga?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 6,
      kind: 'numeric',
      q: 'Em 15 grupos, qual é o menor número de participantes que garante que algum grupo tenha pelo menos 6 pessoas?',
      o: [],
      hint: 'Deixe cada grupo com uma pessoa a menos que o alvo. Acrescente mais uma ao total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 7,
      kind: 'numeric',
      q: '103 arquivos foram organizados em 15 pastas. Qual é o menor valor possível para a quantidade de arquivos na pasta mais cheia?',
      o: [],
      hint: 'Veja quantas pastas ficam com um arquivo a mais que as outras.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize uma prova de garantia pelo pior caso.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 6,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente o pior caso antes de forçar a cota.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique como um exemplo extremo mostra que uma garantia é mínima.',
      o: [],
      e: 'No caso de quatro cores e cota três, oito objetos ainda podem ser distribuídos como 2,2,2,2 sem atingir a cota. Com nove, a repetição tripla é inevitável. Esse exemplo mostra que 9 é suficiente e que nenhum número menor oferece a mesma garantia.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 54,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 5 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '17. Sem 5, cada caixa comporta no máximo 4, total 16. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 55,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 6 numa das 5 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '26. Sem 6, cada caixa comporta no máximo 5, total 25. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 56,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 3 numa das 6 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '13. Sem 3, cada caixa comporta no máximo 2, total 12. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 57,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 4 numa das 2 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '7. Sem 4, cada caixa comporta no máximo 3, total 6. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 0,
      kind: 'choice',
      q: 'Qual exemplo refuta a frase todo número ímpar é primo?',
      o: ['9', '5', '3'],
      hint: 'Busque um ímpar com divisor além de um e dele mesmo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 1,
      kind: 'choice',
      q: 'Testar uma regra em três números e acertar prova que ela vale para todos os inteiros?',
      o: [
        'Sim; três testes bastam',
        'Sim; se os números forem grandes',
        'Não; outros casos ainda precisam de argumento',
      ],
      hint: 'O que garante os casos que não foram testados?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 2,
      kind: 'choice',
      q: 'Todo múltiplo de 4 é par. Qual justificativa serve para qualquer múltiplo de 4?',
      o: [
        '4k = 2 × (2k), para inteiro k',
        'Os primeiros dez exemplos são pares',
        '4 e 8 são pares',
      ],
      hint: 'Prefira um argumento que não dependa de uma lista limitada.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 3,
      kind: 'choice',
      q: 'Exatamente uma entre duas portas está aberta. A porta A está fechada. O que segue?',
      o: ['A pode estar aberta', 'B também está fechada', 'B está aberta'],
      hint: 'Use a palavra exatamente.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 4,
      kind: 'choice',
      q: 'Se chove, a quadra fecha. Hoje a quadra está aberta. O que podemos concluir respeitando essa regra?',
      o: ['Não chove', 'Quadra aberta garante dia quente', 'Chove'],
      hint: 'Teste a hipótese de estar chovendo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 14,
      j: 5,
      kind: 'choice',
      q: 'Uma pessoa diz: retângulos com a mesma área têm sempre o mesmo perímetro. Qual par refuta isso?',
      o: ['2 por 3 e 3 por 2', '1 por 12 e 3 por 4', '2 por 5 e 5 por 2'],
      hint: 'O exemplo precisa manter a área e mudar o perímetro.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 9,
      j: 0,
      kind: 'justification',
      rubric: [
        'Afirmação clara e testável',
        'Casos favoráveis registrados',
        'Contraexemplo válido encontrado ou busca documentada',
        'Afirmação corrigida e ainda interessante',
      ],
      q: 'Enuncie uma afirmação que pareça verdadeira e procure um caso que a derrube. Depois conserte a afirmação. Escreva a afirmação e três casos em que ela funciona.',
      o: [],
      e: 'Minha hipótese é que todo ímpar maior que 1 é primo. Ela funciona para 3, 5 e 7.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 9,
      j: 1,
      kind: 'justification',
      rubric: [
        'Afirmação clara e testável',
        'Casos favoráveis registrados',
        'Contraexemplo válido encontrado ou busca documentada',
        'Afirmação corrigida e ainda interessante',
      ],
      q: 'Retome a sua afirmação. Teste um caso em que ela possa falhar e explique o que aconteceu.',
      o: [],
      e: '9 é ímpar, mas 3 × 3 = 9. Basta esse caso para derrubar a hipótese.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 9,
      j: 2,
      kind: 'justification',
      rubric: [
        'Afirmação clara e testável',
        'Casos favoráveis registrados',
        'Contraexemplo válido encontrado ou busca documentada',
        'Afirmação corrigida e ainda interessante',
      ],
      q: 'Reescreva a afirmação para que o contraexemplo deixe de derrubá-la.',
      o: [],
      e: 'Entre 2 e 8, todos os ímpares são primos. Verifiquei a lista inteira de ímpares nesse intervalo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 78,
      j: 0,
      kind: 'justification',
      rubric: [
        'Troca todo por existe um contraexemplo.',
        'Nega a propriedade corretamente.',
        'Distingue um contraexemplo da exclusão de todos.',
      ],
      q: 'Neste conjunto há cartões triangulares. Negue corretamente: todo cartão triangular é listrado. Depois explique por que nenhum cartão triangular é listrado é uma afirmação mais forte que a negação.',
      o: [],
      e: 'Negação: existe ao menos um cartão triangular que não é listrado. Isso permite outros triângulos listrados; nenhum excluiria todos.',
      hint: 'Confira cada pista sem trocar possível por necessário.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 35,
      j: 0,
      kind: 'lab',
      rubric: [
        'Respeitar todas as pistas ou hipóteses',
        'Distinguir um caso de uma afirmação universal',
        'Justificar a conclusão',
      ],
      q: 'Pela única pista Gato antes de Raposa, como classificar a afirmação “Panda está no meio”?',
      o: ['Necessário', 'Possível, mas não necessário', 'Impossível'],
      hint: null,
      lab: { kind: 'order', order: ['Raposa', 'Panda', 'Gato'], eliminated: [] },
      label: 'Sua conclusão',
      transfer: false,
    },
    {
      i: 35,
      j: 0,
      kind: 'lab',
      rubric: [
        'Respeitar todas as pistas ou hipóteses',
        'Distinguir um caso de uma afirmação universal',
        'Justificar a conclusão',
      ],
      q: 'Pela única pista Gato antes de Raposa, como classificar a afirmação “Panda está no meio”?',
      o: ['Necessário', 'Possível, mas não necessário', 'Impossível'],
      hint: null,
      lab: { kind: 'order', order: ['Panda', 'Gato', 'Raposa'], eliminated: [] },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      i: 15,
      j: 0,
      kind: 'choice',
      q: 'Qual é a negação lógica de “Todos os times pontuaram”?',
      o: ['Nenhum time pontuou', 'Alguns times pontuaram', 'Pelo menos um time não pontuou'],
      hint: 'Quantas exceções bastam para que a palavra “todos” deixe de valer?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 1,
      kind: 'choice',
      q: 'Sabemos: “Se um cartão tem estrela, então vale dois pontos”. O cartão tem estrela. O que podemos concluir?',
      o: [
        'O cartão vale dois pontos',
        'Todo cartão de dois pontos tem estrela',
        'O cartão vale um ponto',
      ],
      hint: 'A condição da regra aconteceu? Veja o que ela garante.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 2,
      kind: 'choice',
      q: 'Sabemos: “Se um número é múltiplo de 6, então é múltiplo de 3”. Um número é múltiplo de 3. O que é correto afirmar?',
      o: [
        'Ele pode ou não ser múltiplo de 6',
        'Ele certamente não é múltiplo de 6',
        'Ele certamente é múltiplo de 6',
      ],
      hint: 'Procure um número que satisfaça a conclusão, mas não a condição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 3,
      kind: 'choice',
      q: 'Bia escolheu uma caixa entre vermelha, azul e verde. Não escolheu a vermelha. Uma pista elimina também a azul. Qual caixa sobrou?',
      o: ['vermelha', 'azul', 'verde'],
      hint: 'Risque uma caixa a cada pista.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 4,
      kind: 'choice',
      q: 'Uma ficha diz “o número é par” e outra diz “o número não é par”. Quantas podem ser verdadeiras ao mesmo tempo?',
      o: ['2', '1', '0'],
      hint: 'Uma frase e sua negação podem valer juntas?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 5,
      kind: 'choice',
      q: 'Qual número é um contraexemplo para “Todo número ímpar é primo”?',
      o: ['11', '3', '15'],
      hint: 'Procure um ímpar que tenha um divisor entre 1 e ele mesmo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 6,
      kind: 'numeric',
      q: '4 pessoas ocupam posições em fila. Lia deve ficar antes de Rui, e Rui antes de Sol. Dentro do bloco consecutivo formado por essas três pessoas, qual é a posição de Rui?',
      o: [],
      hint: 'Olhe só para o bloco de três, sem contar o resto da fila.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 7,
      kind: 'numeric',
      q: 'Em 11 afirmações, exatamente 5 são falsas. Quantas são verdadeiras?',
      o: [],
      hint: 'O total é formado por verdadeiras e falsas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma verificação de resposta para esta ideia: organize a resolução de um problema de pistas.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Recalcular e testar um limite ou caso simples' },
        { id: 'verify', label: 'Comparar com a resposta e corrigir a etapa divergente' },
        { id: 'understand', label: 'Retomar a pergunta e a unidade esperada' },
        { id: 'represent', label: 'Refazer a representação ou relação usada' },
      ],
    },
    {
      i: 15,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente premissas, casos compatíveis e conclusão.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique por que a volta de uma implicação pode ser falsa.',
      o: [],
      e: "Da frase 'se é múltiplo de 4, então é par' não segue que todo par seja múltiplo de 4. O número 6 é par e não é múltiplo de 4. Esse contraexemplo mostra que inverter a implicação pode produzir uma afirmação falsa.",
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 0,
      kind: 'choice',
      q: 'Qual é a negação lógica de “Todos os vasos têm etiqueta”?',
      o: [
        'Nenhum vaso tem etiqueta',
        'Pelo menos um vaso não tem etiqueta',
        'Alguns vasos têm etiqueta',
      ],
      hint: 'Quantas exceções bastam para que a palavra “todos” deixe de valer?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 1,
      kind: 'choice',
      q: 'Sabemos: “Se a luz verde acende, então a passagem está liberada”. A luz verde acendeu. O que podemos concluir?',
      o: [
        'A passagem está bloqueada',
        'Toda passagem liberada acende essa luz',
        'A passagem está liberada',
      ],
      hint: 'A condição da regra aconteceu? Veja o que ela garante.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 2,
      kind: 'choice',
      q: 'Sabemos: “Se um número termina em zero, então é múltiplo de 5”. Um número é múltiplo de 5. O que é correto afirmar?',
      o: [
        'Ele pode ou não terminar em zero',
        'Ele certamente termina em zero',
        'Ele certamente não termina em zero',
      ],
      hint: 'Procure um número que satisfaça a conclusão, mas não a condição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 3,
      kind: 'choice',
      q: 'Caio escolheu uma caixa entre vermelha, azul e verde. Não escolheu a vermelha. Uma pista elimina também a verde. Qual caixa sobrou?',
      o: ['verde', 'vermelha', 'azul'],
      hint: 'Risque uma caixa a cada pista.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 4,
      kind: 'choice',
      q: 'Uma seta afirma “a porta está aberta” e outra “a porta não está aberta”. Quantas podem ser verdadeiras ao mesmo tempo?',
      o: ['2', '0', '1'],
      hint: 'Uma frase e sua negação podem valer juntas?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 5,
      kind: 'choice',
      q: 'Qual número é um contraexemplo para “Todo número ímpar é primo”?',
      o: ['13', '21', '5'],
      hint: 'Procure um ímpar que tenha um divisor entre 1 e ele mesmo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 6,
      kind: 'numeric',
      q: '5 pessoas ocupam posições em fila. Lia deve ficar antes de Rui, e Rui antes de Sol. Dentro do bloco consecutivo formado por essas três pessoas, qual é a posição de Rui?',
      o: [],
      hint: 'Olhe só para o bloco de três, sem contar o resto da fila.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 7,
      kind: 'numeric',
      q: 'Em 15 afirmações, exatamente 7 são falsas. Quantas são verdadeiras?',
      o: [],
      hint: 'O total é formado por verdadeiras e falsas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 16,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize a resolução de um problema de pistas.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 16,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente premissas, casos compatíveis e conclusão.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique como um único contraexemplo refuta uma afirmação universal.',
      o: [],
      e: "A afirmação 'todo número primo é ímpar' é universal. O número 2 é primo e é par, logo não satisfaz a conclusão. Um único caso que atende à condição e contraria a conclusão basta para refutar a afirmação universal.",
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 0,
      kind: 'choice',
      q: 'Uma pilha começa com 12 fichas. Em cada jogada retiramos 2. Pode terminar com exatamente 1 ficha?',
      o: ['Não', 'Sim, em 5 jogadas', 'Sim, em 6 jogadas'],
      hint: 'Qual propriedade permanece após cada retirada?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 1,
      kind: 'choice',
      q: 'Qual é o resto de 38 dividido por 5?',
      o: ['7', '2', '3'],
      hint: 'Use o maior múltiplo de cinco que não supera 38.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 2,
      kind: 'choice',
      q: 'Dois números deixam resto 1 na divisão por 3. Qual é o resto da soma deles por 3?',
      o: ['0', '1', '2'],
      hint: 'Separe os múltiplos de três das sobras.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 2 e soma 3 a cada passo. Qual dos números pode aparecer?',
      o: ['20', '22', '21'],
      hint: 'Compare o resto de cada opção na divisão por três.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 4,
      kind: 'choice',
      q: 'A soma dos inteiros de 1 a 6 é par ou ímpar?',
      o: ['Não é possível saber', 'Ímpar', 'Par'],
      hint: 'Conte quantas parcelas ímpares há.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 5,
      kind: 'choice',
      q: 'Um retângulo de 3 por 5 quadradinhos pode ser totalmente coberto por peças que cobrem exatamente 2 quadradinhos cada, sem sobrepor?',
      o: ['Sim, com 7 peças', 'Não, pois a área é ímpar', 'Sim, com 8 peças'],
      hint: 'Compare a área total com a área de cada peça.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 0,
      kind: 'choice',
      q: 'A soma de 3 números ímpares tem qual paridade?',
      o: ['depende dos valores', 'ímpar', 'par'],
      hint: 'Agrupe os ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 1,
      kind: 'choice',
      q: 'Um produto tem um fator par e 2 fatores ímpares. Qual é a paridade do produto?',
      o: ['ímpar', 'depende da ordem', 'par'],
      hint: 'Separe o fator 2 do número par. Ele desaparece ao multiplicar?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 2,
      kind: 'choice',
      q: 'Qual é o resto de 83 na divisão por 6?',
      o: ['5', '4', '6'],
      hint: 'Forme grupos completos até que a sobra fique menor que o divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 2 e soma 4 a cada passo. Qual resto por 2 aparece em todos os termos?',
      o: ['0', '2', '1'],
      hint: 'Observe se o salto troca a paridade do primeiro termo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 4,
      kind: 'choice',
      q: 'É possível somar 4 números ímpares e obter um número ímpar?',
      o: ['Sim, sempre', 'Não', 'Somente se forem consecutivos'],
      hint: 'Some dois ímpares por vez. Que tipo de parcela surge?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 5,
      kind: 'choice',
      q: 'Qual é o último algarismo de 7 elevado a 5?',
      o: ['9', '5', '7'],
      hint: 'Anote só o último algarismo após cada multiplicação. Onde recomeça o ciclo?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 6,
      kind: 'numeric',
      q: 'Qual é o menor número inteiro não negativo que deve ser somado a 74 para obter um múltiplo de 9?',
      o: [],
      hint: 'Quanto falta para a próxima divisão exata?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 7,
      kind: 'numeric',
      q: 'Quantos números ímpares existem de 1 até 31, inclusive?',
      o: [],
      hint: 'Em cada dupla formada por um ímpar e o par seguinte há um único ímpar. Sobrou alguém no fim?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma análise de possibilidade usando paridade.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Aplicar as regras de soma ou produto' },
        { id: 'solve', label: 'Determinar a paridade obrigatória do resultado' },
        { id: 'verify', label: 'Comparar com a condição pedida' },
        { id: 'understand', label: 'Classificar cada parcela como par ou ímpar' },
      ],
    },
    {
      i: 19,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente classes de resto e suas operações.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que a soma de dois números ímpares é par.',
      o: [],
      e: 'Escrevo dois ímpares como 2a+1 e 2b+1. A soma é 2a+1+2b+1 = 2(a+b+1), que é múltiplo de 2. Portanto, a soma de quaisquer dois números ímpares é par.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 53,
      j: 0,
      kind: 'justification',
      rubric: [
        'Apresenta uma obstrução geral.',
        'Relaciona cada dominó a duas casas ou às cores.',
        'Conclui impossibilidade sem depender de tentativas.',
      ],
      q: 'Um tabuleiro 5×5 alterna duas cores e tem os quatro cantos da mesma cor. Pode ser coberto por dominós 1×2 sem cortar nem sobrepor? Apresente uma razão geral.',
      o: [],
      e: 'Não. Há 25 casas, número ímpar, e cada dominó cobre duas. Também há 13 casas de uma cor e 12 da outra, enquanto cada dominó cobre uma de cada.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 0,
      kind: 'choice',
      q: 'A soma de 5 números ímpares tem qual paridade?',
      o: ['ímpar', 'depende dos valores', 'par'],
      hint: 'Agrupe os ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 1,
      kind: 'choice',
      q: 'Um produto tem um fator par e 4 fatores ímpares. Qual é a paridade do produto?',
      o: ['depende da ordem', 'par', 'ímpar'],
      hint: 'Separe o fator 2 do número par. Ele desaparece ao multiplicar?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 2,
      kind: 'choice',
      q: 'Qual é o resto de 157 na divisão por 8?',
      o: ['5', '4', '8'],
      hint: 'Forme grupos completos até que a sobra fique menor que o divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 3 e soma 6 a cada passo. Qual resto por 2 aparece em todos os termos?',
      o: ['2', '1', '0'],
      hint: 'Observe se o salto troca a paridade do primeiro termo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 4,
      kind: 'choice',
      q: 'É possível somar 6 números ímpares e obter um número ímpar?',
      o: ['Não', 'Sim, sempre', 'Somente se forem consecutivos'],
      hint: 'Some dois ímpares por vez. Que tipo de parcela surge?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 5,
      kind: 'choice',
      q: 'Qual é o último algarismo de 3 elevado a 8?',
      o: ['1', '8', '3'],
      hint: 'Anote só o último algarismo após cada multiplicação. Onde recomeça o ciclo?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 6,
      kind: 'numeric',
      q: 'Qual é o menor número inteiro não negativo que deve ser somado a 118 para obter um múltiplo de 11?',
      o: [],
      hint: 'Quanto falta para a próxima divisão exata?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 7,
      kind: 'numeric',
      q: 'Quantos números ímpares existem de 1 até 57, inclusive?',
      o: [],
      hint: 'Em cada dupla formada por um ímpar e o par seguinte há um único ímpar. Sobrou alguém no fim?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma verificação de resposta para esta ideia: organize uma análise de possibilidade usando paridade.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Recalcular e testar um limite ou caso simples' },
        { id: 'verify', label: 'Comparar com a resposta e corrigir a etapa divergente' },
        { id: 'understand', label: 'Retomar a pergunta e a unidade esperada' },
        { id: 'represent', label: 'Refazer a representação ou relação usada' },
      ],
    },
    {
      i: 20,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente classes de resto e suas operações.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique uma impossibilidade usando apenas restos.',
      o: [],
      e: 'A soma de quatro ímpares é par, pois posso agrupá-los em dois pares de ímpares. Um número com resto 1 na divisão por 2 é ímpar. Logo, é impossível que essa soma tenha resto 1, independentemente dos valores escolhidos.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 0,
      kind: 'choice',
      q: 'A soma de 7 números ímpares tem qual paridade?',
      o: ['par', 'depende dos valores', 'ímpar'],
      hint: 'Agrupe os ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 1,
      kind: 'choice',
      q: 'Um produto tem um fator par e 6 fatores ímpares. Qual é a paridade do produto?',
      o: ['ímpar', 'depende da ordem', 'par'],
      hint: 'Separe o fator 2 do número par. Ele desaparece ao multiplicar?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 2,
      kind: 'choice',
      q: 'Qual é o resto de 263 na divisão por 10?',
      o: ['10', '2', '3'],
      hint: 'Forme grupos completos até que a sobra fique menor que o divisor.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 5 e soma 8 a cada passo. Qual resto por 2 aparece em todos os termos?',
      o: ['1', '0', '2'],
      hint: 'Observe se o salto troca a paridade do primeiro termo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 4,
      kind: 'choice',
      q: 'É possível somar 8 números ímpares e obter um número ímpar?',
      o: ['Sim, sempre', 'Não', 'Somente se forem consecutivos'],
      hint: 'Some dois ímpares por vez. Que tipo de parcela surge?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 5,
      kind: 'choice',
      q: 'Qual é o último algarismo de 9 elevado a 7?',
      o: ['7', '9', '1'],
      hint: 'Anote só o último algarismo após cada multiplicação. Onde recomeça o ciclo?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 6,
      kind: 'numeric',
      q: 'Qual é o menor número inteiro não negativo que deve ser somado a 203 para obter um múltiplo de 12?',
      o: [],
      hint: 'Quanto falta para a próxima divisão exata?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 7,
      kind: 'numeric',
      q: 'Quantos números ímpares existem de 1 até 101, inclusive?',
      o: [],
      hint: 'Em cada dupla formada por um ímpar e o par seguinte há um único ímpar. Sobrou alguém no fim?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize uma análise de possibilidade usando paridade.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 21,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente classes de resto e suas operações.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique como um ciclo de últimos algarismos evita calcular uma potência inteira.',
      o: [],
      e: 'As potências de 3 terminam em 3, 9, 7, 1 e então repetem esse ciclo de quatro posições. Para 3^10, uso o resto 2 de 10 por 4 e escolho a segunda posição, 9. Assim, o ciclo determina o último algarismo sem calcular a potência inteira.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 48,
      j: 0,
      kind: 'justification',
      rubric: [
        'Representa os três consecutivos.',
        'Demonstra a soma.',
        'Justifica a existência de um fator múltiplo de três.',
      ],
      q: 'Prove que a soma de três inteiros consecutivos é divisível por três. Depois diga se o produto deles também é divisível por três e por quê.',
      o: [],
      e: 'A soma é n+(n+1)+(n+2)=3(n+1). Entre três consecutivos há um múltiplo de três, então o produto também é divisível por três.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 77,
      j: 0,
      kind: 'justification',
      rubric: [
        'Demonstra conservação da soma.',
        'Exclui o objetivo incompatível.',
        'Apresenta e verifica um objetivo alcançável.',
      ],
      q: 'Numa operação, dois inteiros a e b são trocados por a+1 e b−1. Partindo de (3,9), é possível chegar a (5,8)? Justifique. Depois descreva um objetivo alcançável.',
      o: [],
      e: 'Não: a soma inicial é 12, o objetivo soma 13 e toda operação conserva a soma. (5,7) é alcançável em duas operações.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 29,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'A sequência cresce sempre pelo mesmo salto. Se a primeira posição é 1, qual regra dá o valor na posição n? Use n, números, +, −, ×, / e parênteses.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'linear',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Regra para a posição n',
      transfer: false,
    },
    {
      i: 29,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'A sequência cresce sempre pelo mesmo salto. Se a primeira posição é 1, qual regra dá o valor na posição n? Use n, números, +, −, ×, / e parênteses.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'linear',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Regra para a posição n',
      transfer: true,
    },
    {
      i: 30,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'As regras A e B coincidem nas três primeiras posições. Onde elas começam a divergir? Calcule B na posição 6.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Valor de B na posição 6',
      transfer: false,
    },
    {
      i: 30,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'As regras A e B coincidem nas três primeiras posições. Onde elas começam a divergir? Calcule B na posição 7.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Valor de B na posição 7',
      transfer: true,
    },
    {
      i: 31,
      j: 0,
      kind: 'lab',
      rubric: [
        'Relacionar a resposta à montagem atual.',
        'Comparar pelo menos duas configurações.',
        'Explicar as condições necessárias para a regra valer.',
      ],
      q: 'No relógio modular, avance pelo passo escolhido. Quantos passos positivos são necessários para voltar pela primeira vez à posição inicial? Investigue a relação com MDC e múltiplos.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Saltos até o primeiro retorno',
      transfer: false,
    },
    {
      i: 31,
      j: 0,
      kind: 'lab',
      rubric: [
        'Relacionar a resposta à montagem atual.',
        'Comparar pelo menos duas configurações.',
        'Explicar as condições necessárias para a regra valer.',
      ],
      q: 'No relógio modular, avance pelo passo escolhido. Quantos passos positivos são necessários para voltar pela primeira vez à posição inicial? Investigue a relação com MDC e múltiplos.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Saltos até o primeiro retorno',
      transfer: true,
    },
    {
      i: 98,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 35 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 35, 36, 37, 38, 39, 40 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 35 e 38. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 99,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 36 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 36, 37, 38, 39, 40, 41 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 36 e 39. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 100,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 37 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 37, 38, 39, 40, 41, 42 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 37 e 40. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 101,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 38 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 38, 39, 40, 41, 42, 43 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 38 e 41. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 0,
      kind: 'choice',
      q: 'Uma oficina separou 5/6 de 48 peças para a primeira montagem. Quantas peças foram separadas?',
      o: ['8', '48', '40'],
      hint: 'Divida o total em seis grupos iguais antes de separar cinco.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 1,
      kind: 'choice',
      q: 'Qual quantidade está mais perto de uma unidade inteira?',
      o: ['14/15', '9/12', '7/10'],
      hint: 'Compare a fração que falta até chegar a 1.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 2,
      kind: 'choice',
      q: 'Complete a equivalência: 5/8 = ?/24.',
      o: ['14', '15', '8'],
      hint: 'Quantas partes de 24 correspondem a uma parte de 8?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 3,
      kind: 'choice',
      q: 'Uma faixa recebeu 5/16 de tinta azul e 7/16 de tinta amarela. Que fração foi pintada?',
      o: ['12/32', '2/16', '12/16'],
      hint: 'Cada trecho ainda mede um dezesseis avos. Some os trechos.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 4,
      kind: 'choice',
      q: 'Em uma coleção há 12 cartões verdes e 18 cartões ao todo. Qual fração representa os verdes?',
      o: ['2/3', '3/2', '6/2'],
      hint: 'Procure um divisor comum ao número de verdes e ao total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 5,
      kind: 'choice',
      q: 'De uma trilha, 7/15 já foi percorrida. Que fração ainda falta?',
      o: ['7/15', '8/15', '8/30'],
      hint: 'Pinte a parte percorrida. O que restou em branco?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 6,
      kind: 'numeric',
      q: 'Uma receita usa 4 copos de água para 20 porções. Quantos copos são necessários para 35 porções?',
      o: [],
      hint: 'Quantas porções é possível preparar com um copo?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 7,
      kind: 'numeric',
      q: '42 metros de corda serão divididos em partes de 7/2 metro. Quantas partes completas serão formadas?',
      o: [],
      hint: 'Converta a corda inteira em meios metros. Cada corte usa sete deles.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize um método para calcular uma fração de uma quantidade.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 2,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente uma relação entre numerador, denominador e inteiro.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique por que dividir por uma fração equivale a multiplicar pelo inverso.',
      o: [],
      e: 'Se (3/4) ÷ (2/5) = x, então x · 2/5 = 3/4. Multiplicar os dois lados por 5/2 isola x: x = 3/4 · 5/2 = 15/8. Por isso, dividir por 2/5 produz o mesmo resultado que multiplicar por seu inverso 5/2.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 25,
      j: 0,
      kind: 'lab',
      rubric: [
        'O inteiro de referência aparece em cada medida.',
        'Partes equivalentes ocupam a mesma proporção do inteiro.',
        'A explicação diferencia fração do inteiro e quantidade medida.',
      ],
      q: 'Construa duas metades de inteiros com comprimentos diferentes. Explique por que ser metade não garante ter a mesma quantidade em metros. Cite as medidas da sua montagem.',
      o: [],
      e: 'Metade de 1 m mede 0,5 m. Metade de 2 m mede 1 m. A proporção é igual, mas o inteiro de referência mudou.',
      hint: 'Aceita 1/2, 0,5 ou 0.5. Não é preciso digitar a unidade.',
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 2, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Por que as medidas são diferentes?',
      transfer: false,
    },
    {
      i: 25,
      j: 0,
      kind: 'lab',
      rubric: [
        'O inteiro de referência aparece em cada medida.',
        'Partes equivalentes ocupam a mesma proporção do inteiro.',
        'A explicação diferencia fração do inteiro e quantidade medida.',
      ],
      q: 'Construa duas metades de inteiros com comprimentos diferentes. Explique por que ser metade não garante ter a mesma quantidade em metros. Cite as medidas da sua montagem.',
      o: [],
      e: 'Metade de 1 m mede 0,5 m. Metade de 3 m mede 1,5 m. A proporção é igual, mas o inteiro de referência mudou.',
      hint: 'Aceita 1/2, 0,5 ou 0.5. Não é preciso digitar a unidade.',
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 3, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Por que as medidas são diferentes?',
      transfer: true,
    },
    {
      i: 26,
      j: 0,
      kind: 'lab',
      rubric: [
        'A base da razão ou porcentagem está identificada.',
        'A unidade e o fator usados combinam com a situação.',
        'A conclusão considera cada mudança na ordem indicada.',
      ],
      q: 'A e B formam uma mistura. Compare multiplicar ambas as quantidades pelo mesmo fator com somar a mesma quantidade a ambas. Qual ação preserva a razão? Qual é a porcentagem de A na mistura original? Compare A:B com A:(A+B).',
      o: [],
      hint: 'Use decimal ou fração. Se houver muitas casas, arredonde para 4 casas decimais.',
      lab: {
        base: 200,
        percent: 25,
        otherPercent: 60,
        otherBase: 240,
        change: 20,
        secondChange: -20,
        partA: 2,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 3,
        work: 24,
      },
      label: 'Porcentagem de A no total (em %)',
      transfer: false,
    },
    {
      i: 26,
      j: 0,
      kind: 'lab',
      rubric: [
        'A base da razão ou porcentagem está identificada.',
        'A unidade e o fator usados combinam com a situação.',
        'A conclusão considera cada mudança na ordem indicada.',
      ],
      q: 'A e B formam uma mistura. Compare multiplicar ambas as quantidades pelo mesmo fator com somar a mesma quantidade a ambas. Qual ação preserva a razão? Qual é a porcentagem de A na mistura original? Compare A:B com A:(A+B).',
      o: [],
      hint: 'Use decimal ou fração. Se houver muitas casas, arredonde para 4 casas decimais.',
      lab: {
        base: 300,
        percent: 25,
        otherPercent: 40,
        otherBase: 360,
        change: 30,
        secondChange: -20,
        partA: 3,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 4,
        work: 24,
      },
      label: 'Porcentagem de A no total (em %)',
      transfer: true,
    },
    {
      i: 36,
      j: 0,
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 48 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 16. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 37,
      j: 0,
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 60 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 20. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 38,
      j: 0,
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 72 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 24. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 39,
      j: 0,
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 24 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 8. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 40,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa bases sucessivas.',
        'Calcula o fator 0,96.',
        'Interpreta a redução de 4% sobre a base inicial.',
      ],
      q: 'Uma quantidade aumenta 20% e depois diminui 20%. Ela volta ao início? Prove com fatores e explique a diferença entre as bases.',
      o: [],
      e: 'Não. O fator é 1,2×0,8=0,96: fica 4% abaixo do início. O desconto usa a base já aumentada.',
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      kind: 'justification',
      rubric: [
        'Comparação feita com o mesmo valor inicial',
        'Base de cada porcentagem identificada',
        'Explicação de por que a soma direta falha',
        'Conclusão sobre a troca de ordem',
      ],
      q: 'Dois descontos, de 20% e depois 10%, valem o mesmo que um desconto de 30%? Teste com o mesmo valor inicial.',
      o: [],
      e: 'Partindo de 100, os descontos seguidos dão 80 e depois 72. Com 30% de uma vez sobram 70.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 11,
      j: 1,
      kind: 'justification',
      rubric: [
        'Comparação feita com o mesmo valor inicial',
        'Base de cada porcentagem identificada',
        'Explicação de por que a soma direta falha',
        'Conclusão sobre a troca de ordem',
      ],
      q: 'Explique sobre qual valor cada porcentagem foi aplicada.',
      o: [],
      e: 'Os 10% do segundo desconto são calculados sobre 80, então retiro 8.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 11,
      j: 2,
      kind: 'justification',
      rubric: [
        'Comparação feita com o mesmo valor inicial',
        'Base de cada porcentagem identificada',
        'Explicação de por que a soma direta falha',
        'Conclusão sobre a troca de ordem',
      ],
      q: 'Troque a ordem dos dois descontos e diga se o final muda.',
      o: [],
      e: 'Trocar a ordem dá 100 × 0,9 × 0,8 = 72. O produto dos fatores não depende da ordem.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 49,
      j: 0,
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 24 e 36 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '12 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 50,
      j: 0,
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 30 e 45 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '15 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 51,
      j: 0,
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 36 e 54 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '18 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 52,
      j: 0,
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 12 e 18 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '6 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 88,
      j: 0,
      kind: 'justification',
      rubric: [
        'Prova um sentido.',
        'Prova a recíproca.',
        'Conclui igualdade do maior divisor comum.',
      ],
      q: 'Por que o algoritmo de Euclides preserva o MDC ao trocar o par (a,b) por (b,r), com a=qb+r e b positivo?',
      o: [],
      e: 'Um divisor comum de a e b divide a−qb=r. Reciprocamente, um divisor comum de b e r divide qb+r=a. Os conjuntos de divisores comuns são iguais.',
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 85,
      j: 0,
      kind: 'justification',
      rubric: ['Obtém quociente e resto.', 'Interpreta o resto.', 'Justifica o veículo adicional.'],
      q: 'Há 1234 passageiros e cada veículo tem sete lugares. Por que usar o quociente inteiro da divisão não basta para decidir a quantidade de veículos?',
      o: [],
      e: '1234=7×176+2. Cento e setenta e seis veículos deixam duas pessoas sem lugar; são necessários 177 para transportar todos.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 107,
      j: 0,
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 5 deixou resto 5. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 108,
      j: 0,
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 6 deixou resto 6. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 109,
      j: 0,
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 110,
      j: 0,
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 4 deixou resto 4. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 58,
      j: 0,
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=16 e conclui que x=4. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 4 e −4. Se x representa comprimento positivo, só 4 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 59,
      j: 0,
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=25 e conclui que x=5. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 5 e −5. Se x representa comprimento positivo, só 5 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 60,
      j: 0,
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=36 e conclui que x=6. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 6 e −6. Se x representa comprimento positivo, só 6 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 61,
      j: 0,
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=4 e conclui que x=2. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 2 e −2. Se x representa comprimento positivo, só 2 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 62,
      j: 0,
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (16+25) é sempre 9. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '9² = 81, mas 16 + 25 = 41. Ao elevar (4 + 5) ao quadrado, aparece também o termo 2 × 4 × 5. Por isso, somar as raízes não funciona aqui.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 63,
      j: 0,
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (25+36) é sempre 11. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '11² = 121, mas 25 + 36 = 61. Ao elevar (5 + 6) ao quadrado, aparece também o termo 2 × 5 × 6. Por isso, somar as raízes não funciona aqui.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 64,
      j: 0,
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (36+9) é sempre 9. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '9² = 81, mas 36 + 9 = 45. Ao elevar (6 + 3) ao quadrado, aparece também o termo 2 × 6 × 3. Por isso, somar as raízes não funciona aqui.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 65,
      j: 0,
      kind: 'justification',
      rubric: [
        'Compara quadrados ou dá contraexemplo correto.',
        'Explica a parcela 2ab.',
        'Não distribui raiz sobre soma.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (4+16) é sempre 6. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '6² = 36, mas 4 + 16 = 20. Ao elevar (2 + 4) ao quadrado, aparece também o termo 2 × 2 × 4. Por isso, somar as raízes não funciona aqui.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 93,
      j: 0,
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 4 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 4; na maior, 12. Se a menor é x, 3x−4=x+4, então x=4.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 94,
      j: 0,
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 5 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 5; na maior, 15. Se a menor é x, 3x−5=x+5, então x=5.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 95,
      j: 0,
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 6 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 6; na maior, 18. Se a menor é x, 3x−6=x+6, então x=6.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 96,
      j: 0,
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 2 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 2; na maior, 6. Se a menor é x, 3x−2=x+2, então x=2.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 83,
      j: 0,
      kind: 'justification',
      rubric: [
        'Relaciona as unidades das duas ordens.',
        'Mostra equivalência de cem unidades.',
        'Distingue valor e forma de registrar.',
      ],
      q: 'Ao trocar uma centena por dez dezenas durante uma subtração, o número muda de valor? Justifique.',
      o: [],
      e: 'Não. Uma centena e dez dezenas representam cem unidades; a decomposição muda, mas o total é conservado.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 84,
      j: 0,
      kind: 'justification',
      rubric: [
        'Decompõe catorze em dez e quatro.',
        'Evita repetição ou omissão.',
        'Relaciona a representação à conta.',
      ],
      q: 'Explique por que 26×14 pode ser calculado como 26×10+26×4. Use grupos ou um desenho.',
      o: [],
      e: 'Os catorze grupos se separam em dez e quatro, sem faltar nem repetir grupo. A distributividade conserva o total: 260+104=364.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 87,
      j: 0,
      kind: 'justification',
      rubric: [
        'Obtém soma 15.',
        'Controla a multiplicidade do centro.',
        'Conclui pela equação ou argumento equivalente.',
      ],
      q: 'No quadrado mágico 3×3 com 1 a 9, prove que o centro vale 5.',
      o: [],
      e: 'As quatro linhas que passam pelo centro somam 4×15=60. Contam os demais números uma vez e o centro quatro vezes. Logo 60=45+3c, de onde c=5.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 97,
      j: 0,
      kind: 'justification',
      rubric: [
        'Interpreta as duas posições.',
        'Retira a dupla contagem.',
        'Confere com uma representação.',
      ],
      q: 'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.',
      o: [],
      e: 'Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 111,
      j: 0,
      kind: 'justification',
      rubric: [
        'Mantém a mesma fita.',
        'Relaciona as duas contagens.',
        'Distingue grandeza e unidade.',
      ],
      q: 'Uma fita medida em blocos pequenos tem medida 12. A mesma fita mede 6 blocos grandes. O que se pode concluir sobre as unidades, se não há espaços nem sobreposição?',
      o: [],
      e: 'Um bloco grande equivale a dois pequenos. O comprimento é o mesmo; a quantidade de unidades varia inversamente com o tamanho de cada unidade.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 112,
      j: 0,
      kind: 'justification',
      rubric: [
        'Lista ou representa as datas.',
        'Distingue intervalos de pontos.',
        'Responde à duração solicitada.',
      ],
      q: 'De 28 de abril a 3 de maio passaram cinco dias, mas alguém contou seis datas. Como as duas contagens podem ser explicadas?',
      o: [],
      e: 'Há cinco intervalos de um dia. Contando ambas as datas extremas, aparecem seis datas. A duração não conta a partida como um dia já transcorrido.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 0,
      kind: 'choice',
      q: 'De uma placa 4 por 4 formada por quadrados unitários, retiramos um quadrado de canto. Qual é a área restante?',
      o: ['16', '12', '15'],
      hint: 'A posição da peça não muda a área que ela ocupa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 1,
      kind: 'choice',
      q: 'De uma placa de 4 por 4 quadrados unitários, retiramos só um quadrado de canto. Qual é o novo perímetro?',
      o: ['14', '16', '18'],
      hint: 'Compare os lados que somem com os que aparecem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 2,
      kind: 'choice',
      q: 'De uma placa 4 por 4, retiramos um quadrado da borda superior que não é canto. Qual é o perímetro restante?',
      o: ['18', '14', '16'],
      hint: 'O recorte passa a ter três lados expostos.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 3,
      kind: 'choice',
      q: 'Retângulos 2 por 6 e 3 por 4 têm a mesma área. Qual tem menor perímetro?',
      o: ['2 por 6', '3 por 4', 'Perímetros iguais'],
      hint: 'Mesma área não obriga o contorno a ser igual.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 4,
      kind: 'choice',
      q: 'Um quadrado de lado 3 cm passa a ter lado 6 cm. Por qual fator sua área é multiplicada?',
      o: ['4', '3', '2'],
      hint: 'As linhas e as colunas dobram.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 5,
      kind: 'choice',
      q: 'Uma moldura quadrada 5 por 5 tem um vazio central 3 por 3. Quantos quadrados unitários formam a moldura?',
      o: ['20', '25', '16'],
      hint: 'Subtraia a região vazia da região externa.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      kind: 'justification',
      rubric: [
        'Exemplos válidos',
        'Contagem verificável',
        'Explicação dos lados compartilhados',
        'Tentativa de generalização',
      ],
      q: 'Construa duas figuras de mesma área e contornos diferentes. Tente também manter o contorno e mudar a área. Registre as medidas.',
      o: [],
      e: 'Uma fila de 4 e um quadrado de lado 2 têm área 4. Os contornos medem 10 e 8.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 10,
      j: 1,
      kind: 'justification',
      rubric: [
        'Exemplos válidos',
        'Contagem verificável',
        'Explicação dos lados compartilhados',
        'Tentativa de generalização',
      ],
      q: 'Explique por que lados compartilhados mudam o resultado.',
      o: [],
      e: 'Cada lado compartilhado remove dois lados do contorno. O quadrado tem um encontro a mais que a fila.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 10,
      j: 2,
      kind: 'justification',
      rubric: [
        'Exemplos válidos',
        'Contagem verificável',
        'Explicação dos lados compartilhados',
        'Tentativa de generalização',
      ],
      q: 'Procure um exemplo que contrarie sua primeira ideia.',
      o: [],
      e: 'Uma fila de 3 e um quadrado de lado 2 têm perímetro 8, com áreas 3 e 4.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 113,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue exemplo de prova do mínimo.',
        'Esgota os pares ou prova limite.',
        'Mantém o domínio de lados inteiros.',
      ],
      q: 'Encontrar uma montagem de perímetro 14 com doze quadradinhos prova que 14 é o menor perímetro de um retângulo de lados inteiros? O que falta conferir?',
      o: [],
      e: 'É preciso examinar todos os pares de fatores de doze ou provar um limite. Os pares 1×12, 2×6, 3×4 esgotam os retângulos, com perímetros 26,16,14.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 42,
      j: 0,
      kind: 'justification',
      rubric: [
        'Mantém a área de 2a unidades.',
        'Compara dois retângulos válidos.',
        'Relaciona o perímetro às bordas externas.',
      ],
      q: 'Usando 8 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×4 tem perímetro 12; a fila 1×8 tem perímetro 18. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 43,
      j: 0,
      kind: 'justification',
      rubric: [
        'Mantém a área de 2a unidades.',
        'Compara dois retângulos válidos.',
        'Relaciona o perímetro às bordas externas.',
      ],
      q: 'Usando 10 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×5 tem perímetro 14; a fila 1×10 tem perímetro 22. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 44,
      j: 0,
      kind: 'justification',
      rubric: [
        'Mantém a área de 2a unidades.',
        'Compara dois retângulos válidos.',
        'Relaciona o perímetro às bordas externas.',
      ],
      q: 'Usando 12 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×6 tem perímetro 16; a fila 1×12 tem perímetro 26. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 45,
      j: 0,
      kind: 'justification',
      rubric: [
        'Mantém a área de 2a unidades.',
        'Compara dois retângulos válidos.',
        'Relaciona o perímetro às bordas externas.',
      ],
      q: 'Usando 4 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×2 tem perímetro 8; a fila 1×4 tem perímetro 10. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 41,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue comprimento e área.',
        'Apresenta uma demonstração ou decomposição.',
        'Explica o fator quadrático.',
      ],
      q: 'Uma figura é ampliada com todos os comprimentos dobrados. Um colega diz que a área também dobra. Mostre se isso é correto e explique.',
      o: [],
      e: 'Não: a área quadruplica. Um retângulo de lados x,y passa a 2x,2y e sua área vira 4xy; a decomposição em unidades quadradas mostra o mesmo fator.',
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 46,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa altura perpendicular.',
        'Apresenta composição ou decomposição válida.',
        'Conclui a razão de metade.',
      ],
      q: 'Um triângulo e um retângulo têm a mesma base e a mesma altura perpendicular. Compare suas áreas e explique usando uma composição.',
      o: [],
      e: 'O triângulo tem metade da área do retângulo. Duas cópias congruentes do triângulo formam um paralelogramo com essa base e altura; a área total é base×altura.',
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 0,
      kind: 'choice',
      q: 'Qual figura mantém as duas metades coincidentes ao dobrar por um eixo vertical central?',
      o: ['Uma espiral', 'Uma letra H de traços iguais', 'Uma letra F'],
      hint: 'Dobre mentalmente a letra e veja se os traços se sobrepõem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 1,
      kind: 'choice',
      q: 'Um ponto está 3 casas à esquerda de um eixo vertical. Onde fica sua imagem refletida?',
      o: ['Sobre o eixo', '6 casas à direita do eixo', '3 casas à direita do eixo'],
      hint: 'Conte a mesma distância do outro lado do eixo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 2,
      kind: 'choice',
      q: 'Uma seta aponta para cima e gira 180° no sentido horário. Para onde passa a apontar?',
      o: ['direita', 'esquerda', 'baixo'],
      hint: 'Cada quarto de volta vale 90°.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 3,
      kind: 'choice',
      q: 'Um desenho é deslocado 6 casas para a direita e 3 para cima, sem girar. Que propriedade muda?',
      o: ['A posição', 'A orientação', 'O tamanho'],
      hint: 'Compare posição, forma e direção antes e depois de mover.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 4,
      kind: 'choice',
      q: 'Uma figura é refletida primeiro em um eixo vertical e depois em um eixo horizontal que cruza o primeiro. A qual transformação essa composição equivale?',
      o: [
        'Uma rotação de 180° em torno do cruzamento',
        'Uma translação',
        'A posição inicial para qualquer figura',
      ],
      hint: 'Observe o que acontece com os sinais das duas coordenadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 5,
      kind: 'choice',
      q: 'Qual figura volta a coincidir consigo mesma após um giro de 120°?',
      o: ['pentágono irregular', 'quadrado', 'triângulo equilátero'],
      hint: 'Sobreponha o contorno após girar um terço de volta.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 6,
      kind: 'numeric',
      q: 'Na malha, o ponto (5, 4) é refletido no eixo vertical x = 0. Qual é a nova coordenada x?',
      o: [],
      hint: 'O sinal da coordenada perpendicular ao eixo muda. A distância permanece.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 7,
      kind: 'numeric',
      q: 'Uma peça gira 11 quartos de volta. Quantos graus equivalentes restam depois de retirar voltas completas?',
      o: [],
      hint: 'Retire blocos de quatro giros e converta o que sobrou em graus.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 8,
      kind: 'ordering',
      q: 'Organize uma verificação de resposta para esta ideia: organize a construção da imagem de um ponto por reflexão.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Recalcular e testar um limite ou caso simples' },
        { id: 'verify', label: 'Comparar com a resposta e corrigir a etapa divergente' },
        { id: 'understand', label: 'Retomar a pergunta e a unidade esperada' },
        { id: 'represent', label: 'Refazer a representação ou relação usada' },
      ],
    },
    {
      i: 24,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente distâncias, direção e transformação.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Justifique por que uma translação preserva tamanho e orientação.',
      o: [],
      e: 'Transladar um triângulo duas unidades à direita soma o mesmo vetor a todos os vértices. As diferenças entre as coordenadas dos vértices permanecem iguais, então lados, ângulos e a ordem dos pontos não mudam. Logo, tamanho e orientação são preservados.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 27,
      j: 0,
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Reflita o ponto uma ou duas vezes no mesmo eixo. Gire à esquerda e depois faça o deslocamento indicado. Qual é o x final?',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Coordenada x final',
      transfer: false,
    },
    {
      i: 27,
      j: 0,
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Reflita o ponto uma ou duas vezes no mesmo eixo. Gire à esquerda e depois faça o deslocamento indicado. Qual é o x final?',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Coordenada x final',
      transfer: true,
    },
    {
      i: 13,
      j: 0,
      kind: 'justification',
      rubric: [
        'As três figuras construídas',
        'Método de verificação descrito',
        'Explicação do que cria um eixo',
        'Conclusão sobre a figura de quatro eixos',
      ],
      q: 'Desenhe três figuras, uma de cada vez. Procure uma sem eixo de simetria, outra com um eixo e outra com dois. Registre seus exemplos.',
      o: [],
      e: 'Um T tem um eixo. Um retângulo não quadrado tem dois. Um L de braços desiguais não tem nenhum.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 13,
      j: 1,
      kind: 'justification',
      rubric: [
        'As três figuras construídas',
        'Método de verificação descrito',
        'Explicação do que cria um eixo',
        'Conclusão sobre a figura de quatro eixos',
      ],
      q: 'Como você testou os eixos de simetria sem precisar recortar a figura?',
      o: [],
      e: 'Refleti cada célula. Um eixo funciona quando a imagem cobre a figura inteira sem sobras.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 13,
      j: 2,
      kind: 'justification',
      rubric: [
        'As três figuras construídas',
        'Método de verificação descrito',
        'Explicação do que cria um eixo',
        'Conclusão sobre a figura de quatro eixos',
      ],
      q: 'Tente uma figura com quatro eixos e diga o que ela precisa ter.',
      o: [],
      e: 'No quadrado há dois eixos pelos meios dos lados opostos e dois pelas diagonais.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 66,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa suplementares.',
        'Usa a soma interna do triângulo.',
        'Relaciona as duas igualdades.',
      ],
      q: 'Em um triângulo, o ângulo externo num vértice é igual à soma dos dois internos não adjacentes. Prove essa relação.',
      o: [],
      e: 'O externo e o interno adjacente somam 180°. Os três internos também somam 180°. Subtrair o adjacente nas duas expressões deixa a soma dos outros dois.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 68,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula o ponto médio.',
        'Compara as três distâncias.',
        'Explica a relação geométrica ou algébrica.',
      ],
      q: 'Os pontos A=(0,0), B=(4,0), C=(4,3) formam um triângulo. Encontre o ponto médio de AC e explique por que ele equidista dos três vértices.',
      o: [],
      e: 'M=(2; 1,5), onde 1,5 é a coordenada vertical. MA=MC=2,5; MB também é raiz de 2²+1,5²=2,5. É o ponto médio da hipotenusa de um triângulo retângulo.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 86,
      j: 0,
      kind: 'justification',
      rubric: [
        'Distingue soma e igualdade.',
        'Indica a condição adicional.',
        'Apresenta ou descreve um contraexemplo admissível.',
      ],
      q: 'Um hexágono tem soma dos ângulos internos igual a 720°. Isso garante que cada ângulo mede 120°? Explique.',
      o: [],
      e: 'Não. A soma não garante igualdade dos ângulos. É preciso saber que todos são iguais; hexágonos convexos irregulares podem ter ângulos diferentes com a mesma soma.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 47,
      j: 0,
      kind: 'justification',
      rubric: [
        'Constrói duas montagens sem cubos suspensos.',
        'Confere as duas projeções.',
        'Distingue informação de vista e contagem total.',
      ],
      q: 'Uma vista de frente mostra alturas 2 e 2; uma vista de lado também mostra 2 e 2. O alvo é uma base 2×2, sem cubos suspensos. As vistas obrigam a existência de oito cubos? Dê duas montagens e justifique.',
      o: [],
      e: 'Não. Quatro colunas de altura 2 usam oito cubos. Duas colunas de altura 2 em cantos diagonais e as outras vazias usam quatro e produzem as mesmas alturas máximas em cada vista.',
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 67,
      j: 0,
      kind: 'justification',
      rubric: [
        'Usa as duas relações corretas.',
        'Identifica fator linear e quadrático.',
        'Distingue as grandezas e unidades.',
      ],
      q: 'O raio de um círculo dobra. Compare o comprimento da circunferência e a área e explique por que os fatores são diferentes.',
      o: [],
      e: 'Comprimento dobra: 2π·2r=2(2πr). Área quadruplica: π(2r)²=4πr².',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 102,
      j: 0,
      kind: 'justification',
      rubric: [
        'Aplica os dois fatores.',
        'Distingue área da base e altura.',
        'Explica a razão de volumes.',
      ],
      q: 'Um recipiente cilíndrico tem raio dobrado e altura reduzida à metade. Compare os volumes e explique.',
      o: [],
      e: 'Vnovo=π(2r)²(h/2)=2πr²h: o volume dobra.',
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 0,
      kind: 'choice',
      q: 'Uma sacola tem 3 fichas azuis e 5 amarelas, todas com a mesma chance. Qual é a probabilidade de retirar azul?',
      o: ['3/5', '5/8', '3/8'],
      hint: 'Conte os casos favoráveis e depois todas as fichas da sacola.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 1,
      kind: 'choice',
      q: 'A chance de chover em um modelo é 30%. Qual é a chance complementar de não chover?',
      o: ['30%', '70%', '60%'],
      hint: 'Os dois resultados juntos precisam somar 100%.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 2,
      kind: 'choice',
      q: 'Qual situação oferece maior chance de obter uma ficha verde?',
      o: ['5 verdes em 15 fichas', '4 verdes em 10 fichas', '3 verdes em 9 fichas'],
      hint: 'Compare as barras usando a mesma largura total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 3,
      kind: 'choice',
      q: 'Uma moeda equilibrada é lançada 2 vezes. Qual é a probabilidade de sair cara em todos os lançamentos?',
      o: ['1/2', '2/4', '1/4'],
      hint: 'Liste as sequências possíveis. Em quantas delas aparecem somente caras?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 4,
      kind: 'choice',
      q: 'Uma caixa tem 4 fichas, apenas uma marcada. Após retirar uma ficha sem marca e não devolver, qual é a chance de tirar a marcada?',
      o: ['1/4', '2/3', '1/3'],
      hint: 'Atualize o total de fichas depois de retirar uma sem marca.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 5,
      kind: 'choice',
      q: 'Em 40 testes, um evento ocorreu 18 vezes. Qual é sua frequência relativa?',
      o: ['55%', '18%', '45%'],
      hint: 'Divida o número de ocorrências pelo de testes e transforme em porcentagem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 6,
      kind: 'numeric',
      q: 'Um dado comum é lançado 24 vezes. Usando o modelo equiprovável, quantas ocorrências de um número específico são esperadas em média?',
      o: [],
      hint: 'Distribua as jogadas entre as seis faces como previsão de longo prazo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 7,
      kind: 'numeric',
      q: 'Uma roleta tem 4 setores e uma moeda tem 2 lados. Quantos resultados ordenados existem ao usar os dois?',
      o: [],
      hint: 'Para cada setor, teste as duas faces da moeda.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 8,
      kind: 'ordering',
      q: 'Organize o cálculo de uma probabilidade equiprovável.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Verificar se os casos têm a mesma chance' },
        { id: 'solve', label: 'Contar casos favoráveis e totais' },
        { id: 'verify', label: 'Formar a razão e verificar se está entre zero e um' },
        { id: 'understand', label: 'Definir o experimento e os resultados possíveis' },
      ],
    },
    {
      i: 22,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente casos possíveis, favoráveis e equiprobabilidade.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que contar casos favoráveis exige casos igualmente prováveis.',
      o: [],
      e: 'Num dado equilibrado, cada face tem a mesma chance, então obter número maior que 4 tem 2 casos favoráveis entre 6 e probabilidade 2/6. Num sorteio em que alguns resultados aparecem em mais fichas, contar apenas nomes diferentes seria incorreto. A razão favoráveis/total exige resultados equiprováveis.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 34,
      j: 0,
      kind: 'lab',
      rubric: [
        'Definir resultados equiprováveis',
        'Aplicar a condição e a reposição',
        'Separar frequência observada de probabilidade teórica',
      ],
      q: 'Em duas retiradas, qual é a chance de sair exatamente uma ficha vermelha (R)? Compare os caminhos com uma vermelha e uma azul (A).',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Probabilidade (de 0 a 1)',
      transfer: false,
    },
    {
      i: 34,
      j: 0,
      kind: 'lab',
      rubric: [
        'Definir resultados equiprováveis',
        'Aplicar a condição e a reposição',
        'Separar frequência observada de probabilidade teórica',
      ],
      q: 'Em duas retiradas, qual é a chance de sair exatamente uma ficha vermelha (R)? Compare os caminhos com uma vermelha e uma azul (A).',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Probabilidade (de 0 a 1)',
      transfer: true,
    },
    {
      i: 23,
      j: 0,
      kind: 'choice',
      q: 'Uma sacola tem 7 fichas azuis e 9 amarelas, todas com a mesma chance. Qual é a probabilidade de retirar azul?',
      o: ['7/9', '9/16', '7/16'],
      hint: 'Conte os casos favoráveis e depois todas as fichas da sacola.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 1,
      kind: 'choice',
      q: 'A chance de chover em um modelo é 65%. Qual é a chance complementar de não chover?',
      o: ['65%', '30%', '35%'],
      hint: 'Os dois resultados juntos precisam somar 100%.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 2,
      kind: 'choice',
      q: 'Qual situação oferece maior chance de obter uma ficha verde?',
      o: ['4 verdes em 10 fichas', '9 verdes em 20 fichas', '8 verdes em 20 fichas'],
      hint: 'Compare as barras usando a mesma largura total.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 3,
      kind: 'choice',
      q: 'Uma moeda equilibrada é lançada 4 vezes. Qual é a probabilidade de sair cara em todos os lançamentos?',
      o: ['1/16', '1/4', '4/16'],
      hint: 'Liste as sequências possíveis. Em quantas delas aparecem somente caras?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 4,
      kind: 'choice',
      q: 'Uma caixa tem 6 fichas, apenas uma marcada. Após retirar uma ficha sem marca e não devolver, qual é a chance de tirar a marcada?',
      o: ['1/6', '1/5', '2/5'],
      hint: 'Atualize o total de fichas depois de retirar uma sem marca.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 5,
      kind: 'choice',
      q: 'Em 120 testes, um evento ocorreu 57 vezes. Qual é sua frequência relativa?',
      o: ['47,5%', '57%', '52,5%'],
      hint: 'Divida o número de ocorrências pelo de testes e transforme em porcentagem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 6,
      kind: 'numeric',
      q: 'Um dado comum é lançado 90 vezes. Usando o modelo equiprovável, quantas ocorrências de um número específico são esperadas em média?',
      o: [],
      hint: 'Distribua as jogadas entre as seis faces como previsão de longo prazo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 7,
      kind: 'numeric',
      q: 'Uma roleta tem 8 setores e uma moeda tem 2 lados. Quantos resultados ordenados existem ao usar os dois?',
      o: [],
      hint: 'Para cada setor, teste as duas faces da moeda.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 8,
      kind: 'ordering',
      q: 'Organize a comparação de dois caminhos de solução para esta ideia: organize o cálculo de uma probabilidade equiprovável.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Escolher uma conclusão e justificar o critério' },
        { id: 'understand', label: 'Descrever duas estratégias possíveis' },
        { id: 'represent', label: 'Executar ambas com os mesmos dados' },
        { id: 'solve', label: 'Comparar hipóteses, etapas e resultados' },
      ],
    },
    {
      i: 23,
      j: 9,
      kind: 'justification',
      rubric: [
        'Declara e usa corretamente casos possíveis, favoráveis e equiprobabilidade.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique a diferença entre probabilidade de um modelo e frequência observada.',
      o: [],
      e: 'Uma moeda equilibrada tem probabilidade teórica 1/2 de cara, mas em 20 lançamentos podem aparecer 13 caras, frequência 13/20. O modelo descreve a chance antes do experimento; a frequência resume o que foi observado. Elas podem diferir numa amostra finita.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      kind: 'justification',
      rubric: [
        'Previsão registrada antes do resultado',
        'Comparação honesta com o observado',
        'Explicação da diferença entre poucas e muitas repetições',
        'Conclusão sobre o que o modelo não promete',
      ],
      q: 'Quantas caras você espera em dez lançamentos de uma moeda equilibrada? Registre sua previsão antes de lançar.',
      o: [],
      e: 'Com uma moeda equilibrada, prevejo cerca de 5 caras em 10 lançamentos. Outros resultados também são possíveis.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 12,
      j: 1,
      kind: 'justification',
      rubric: [
        'Previsão registrada antes do resultado',
        'Comparação honesta com o observado',
        'Explicação da diferença entre poucas e muitas repetições',
        'Conclusão sobre o que o modelo não promete',
      ],
      q: 'Compare a previsão com uma quantidade pequena de repetições.',
      o: [],
      e: 'Se observei 6 caras em 10, a frequência foi de 60%, dez pontos percentuais acima dos 50% do modelo. Use os seus dados.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 12,
      j: 2,
      kind: 'justification',
      rubric: [
        'Previsão registrada antes do resultado',
        'Comparação honesta com o observado',
        'Explicação da diferença entre poucas e muitas repetições',
        'Conclusão sobre o que o modelo não promete',
      ],
      q: 'Explique o que você esperaria com dez vezes mais repetições.',
      o: [],
      e: 'Em 100 lançamentos espero uma frequência perto de 50%. A diferença pode aumentar em uma série particular.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 76,
      j: 0,
      kind: 'justification',
      rubric: [
        'Define pares ordenados.',
        'Conta os dois eventos.',
        'Distingue resultados elementares e somas.',
      ],
      q: 'Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7.',
      o: [],
      e: 'Há 36 pares ordenados equiprováveis. Soma 2 só tem (1,1): 1/36. Soma 7 tem seis pares: 6/36=1/6. As somas não são equiprováveis.',
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 79,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 4, 6 e 11. Acrescenta-se 104. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média passou de 7 para 31,25 e aumentou 24,25. A mediana passou de 6 para 8,5 e aumentou 2,5. O valor extremo entra na soma da média. Já a mediana usa os dois valores do meio, 6 e 11.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 80,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 5, 7 e 12. Acrescenta-se 105. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média passou de 8 para 32,25 e aumentou 24,25. A mediana passou de 7 para 9,5 e aumentou 2,5. O valor extremo entra na soma da média. Já a mediana usa os dois valores do meio, 7 e 12.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 81,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 6, 8 e 13. Acrescenta-se 106. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média passou de 9 para 33,25 e aumentou 24,25. A mediana passou de 8 para 10,5 e aumentou 2,5. O valor extremo entra na soma da média. Já a mediana usa os dois valores do meio, 8 e 13.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 82,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 2, 4 e 9. Acrescenta-se 102. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média passou de 5 para 29,25 e aumentou 24,25. A mediana passou de 4 para 6,5 e aumentou 2,5. O valor extremo entra na soma da média. Já a mediana usa os dois valores do meio, 4 e 9.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 103,
      j: 0,
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 21, 11 usam A, 11 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'Desconto as 3 pessoas em comum antes de separar os grupos. Ficam 8 só em A, 3 em ambos e 8 só em B. São 19 pessoas na união. Das 21, sobram 2 fora dos dois grupos.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 104,
      j: 0,
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 23, 12 usam A, 12 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'Desconto as 3 pessoas em comum antes de separar os grupos. Ficam 9 só em A, 3 em ambos e 9 só em B. São 21 pessoas na união. Das 23, sobram 2 fora dos dois grupos.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 105,
      j: 0,
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 21, 13 usam A, 9 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'Desconto as 3 pessoas em comum antes de separar os grupos. Ficam 10 só em A, 3 em ambos e 6 só em B. São 19 pessoas na união. Das 21, sobram 2 fora dos dois grupos.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 106,
      j: 0,
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 18, 9 usam A, 10 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'Desconto as 3 pessoas em comum antes de separar os grupos. Ficam 6 só em A, 3 em ambos e 7 só em B. São 16 pessoas na união. Das 18, sobram 2 fora dos dois grupos.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 114,
      j: 0,
      kind: 'numeric',
      q: 'Antes de montar, as peças têm, respectivamente, 1, 2, 1, 6, 2 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 114,
      j: 1,
      kind: 'pieces',
      q: 'Cubra o bloco 3 × 2 × 2 com as cinco peças. Encaixe a peça inteira ou pinte os cubos em cada camada.',
      o: [],
      hint: 'Procure os cantos e as bordas do alvo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 114,
      j: 2,
      kind: 'justification',
      rubric: [
        'Constrói ou descreve dois exemplos válidos.',
        'Confere a mesma projeção frontal.',
        'Aponta uma informação que distingue os exemplos.',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
  ],
  games = [
    [
      'Feira de oficinas',
      [0, 1, 2, 3],
      [4, 5, 6, 7, 8],
      [9, 10, 11, 12],
      'Se cada uma de 3 entradas combina com 4 oficinas, quantas escolhas há?',
    ],
    [
      'Códigos e duplas',
      [13, 14, 15, 16, 17, 18],
      [19, 20, 21, 22, 23, 24],
      [25, 26, 27, 28, 29, 30],
      'Com A, B, C, quantas duplas distintas há sem considerar a ordem?',
    ],
    [
      'Rotas na malha',
      [31, 32],
      [33],
      [34, 35],
      'Com dois passos para a direita e um para cima, quantos percursos há?',
    ],
    [
      'Pares inevitáveis',
      [36, 37, 38, 39, 40, 41],
      [42, 43, 44, 45, 46, 47, 48],
      [49, 50, 51, 52, 53, 54],
      'Entre 1 e 6, quantos cartões garantem um par de soma 7?',
    ],
    [
      'O pior caso',
      [55, 56, 57, 58, 59, 60, 61, 62, 63],
      [64, 65, 66, 67, 68, 69, 70, 71, 72, 73],
      [74, 75, 76, 77, 78, 79, 80, 81, 82],
      'Em 5 caixas, quantas fichas garantem pelo menos 3 juntas?',
    ],
    [
      'Uma exceção basta',
      [83, 84, 85, 86],
      [87, 88, 89, 90],
      [91, 92, 93, 94],
      'Quantos casos válidos que contrariam uma regra universal bastam para refutá-la?',
    ],
    [
      'Pistas e inversões',
      [95, 96, 97, 98, 99, 100, 101],
      [102, 103, 104, 105, 106, 107],
      [108, 109, 110, 111, 112, 113, 114],
      'Todo losango tem quatro lados. Toda figura de quatro lados é um losango?',
    ],
    [
      'Pares e saltos',
      [115, 116, 117, 118, 119, 120],
      [121, 122, 123, 124, 125],
      [126, 127, 128, 129, 130, 131],
      'Se você soma 6 a um ímpar, o resultado fica…',
    ],
    [
      'O que não muda',
      [132, 133, 134, 135, 136, 137, 138],
      [139, 140, 141, 142, 143, 144, 145, 146],
      [147, 148, 149, 150, 151, 152, 153],
      'Ao trocar (a, b) por (a + 2, b − 2), o que sempre se conserva?',
    ],
    [
      'Regras em disputa',
      [154, 155, 156],
      [157, 158, 159, 160],
      [161, 162, 163],
      'A sequência 2, 4, 6 tem necessariamente 8 como próximo termo?',
    ],
    [
      'Inteiros diferentes',
      [164, 165, 166, 167],
      [168, 169, 170, 171],
      [172, 173, 174, 175],
      'Metade de 10 e um quarto de 20 valem a mesma quantidade?',
    ],
    [
      'Mudança de base',
      [176, 177, 178],
      [179, 180, 181, 182],
      [183, 184, 185],
      'Depois de subir 50% e cair 50%, um preço de R$ 100 fica em…',
    ],
    [
      'Cortes sem sobra',
      [186, 187, 188],
      [189, 190, 191, 192],
      [193, 194, 195],
      'Qual é o maior corte inteiro que divide 18 e 24 sem sobra?',
    ],
    [
      'Raízes e equilíbrio',
      [196, 197, 198, 199],
      [200, 201, 202, 203],
      [204, 205, 206, 207],
      'Em números reais, quantas soluções tem x² = 49?',
    ],
    [
      'Trocas de unidade',
      [208, 209],
      [210, 211],
      [212, 213],
      'De segunda a quinta, incluindo as duas datas, quantos intervalos diários há?',
    ],
    [
      'Área e contorno',
      [214, 215, 216],
      [217, 218, 219, 220],
      [221, 222, 223],
      'Tirar só o canto de uma malha 5 por 5 muda o perímetro?',
    ],
    [
      'Ampliar e recortar',
      [224, 225],
      [226, 227],
      [228, 229],
      'Triplicar os dois lados de um retângulo multiplica a área por…',
    ],
    [
      'Giros em sequência',
      [230, 231, 232, 233],
      [234, 235, 236, 237],
      [238, 239, 240, 241],
      'Duas reflexões em eixos perpendiculares equivalem a um giro de…',
    ],
    [
      'Eixos e ângulos',
      [242, 243],
      [244, 245],
      [246, 247],
      'Quantos eixos de simetria tem um retângulo que não é quadrado?',
    ],
    [
      'Sombras e volumes',
      [248],
      [249],
      [250],
      'Se só o raio de um cilindro dobra, o volume é multiplicado por…',
    ],
    [
      'Sorteio duplo',
      [251, 252, 253, 254],
      [255, 256, 257, 258],
      [259, 260, 261, 262],
      'Depois de retirar uma vermelha sem repor, numa urna com duas cores, a chance de nova vermelha…',
    ],
    [
      'Amostras e previsões',
      [263, 264, 265, 266, 267],
      [268, 269, 270, 271],
      [272, 273, 274, 275, 276],
      'Uma moeda justa garante cinco caras em dez lançamentos?',
    ],
    [
      'O efeito dos extremos',
      [277],
      [278, 279],
      [280],
      'Se só a maior de cinco medidas diferentes aumenta, qual centro fica igual?',
    ],
    [
      'Quem ficou de fora?',
      [281],
      [282, 283],
      [284],
      'Com 9 em A, 8 em B e 3 em ambos, quantos estão na união?',
    ],
    [
      'Oficina de cinco peças',
      [285],
      [286],
      [287],
      'Duas montagens com a mesma frente têm sempre o mesmo volume?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-store"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5" />\n  <path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244" />\n  <path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-key-round"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />\n  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-package"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-checks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-clock"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6l4 2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-pie"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flask-conical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2" />\n  <path d="M6.453 15h11.094" />\n  <path d="M8.5 2h7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scissors"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="6" cy="6" r="3" />\n  <path d="M8.12 8.12 12 12" />\n  <path d="M20 4 8.12 15.88" />\n  <circle cx="6" cy="18" r="3" />\n  <path d="M14.8 14.8 20 20" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flip-horizontal-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 12H8" />\n  <path d="M16 12h-2" />\n  <path d="M22 12h-2" />\n  <path d="M4 12H2" />\n  <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />\n  <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dice-5"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M16 8h.01" />\n  <path d="M8 8h.01" />\n  <path d="M8 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M12 12h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-line"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="m19 9-5 5-4-4-3 3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-combine"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1" />\n  <path d="M19 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1" />\n  <path d="m7 15 3 3" />\n  <path d="m7 21 3-3H5a2 2 0 0 1-2-2v-2" />\n  <rect x="14" y="14" width="7" height="7" rx="1" />\n  <rect x="3" y="3" width="7" height="7" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    { id: 'p1', nome: 'Peça 1', cor: '#0b6b74', celulas: [[0, 0, 0]] },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 0],
        [1, 1, 1],
      ],
    },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
  ]
function menu() {
  send({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next
  const action = next < 0 ? 'Jogar de novo' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Inventor · Avançado</strong><h1>Mapa de atividades</h1></div>
 <button id="goMap" onclick="resumeGame(${focus})"><img src="${pics[next < 0 ? 2 : 1]}" alt=""><span>${next < 0 ? 'Rever · ' + (focus + 1) : action + ' · ' + (focus + 1)}<br><b>${games[focus][0]}</b></span>➜</button>
 <div class="score" aria-label="${total} de 75 estrelas"><span>★</span> ${total} / 75</div>
 <button class="mapAudio" onclick="readMap()" aria-label="Ouvir" ${narracao ? '' : 'hidden'}>${get('audio').innerHTML}</button></div>
 <div class="isles">${islands
   .map(
     (
       name,
       k,
     ) => `<section data-theme="${k}" aria-label="${name}"><h2>${name}</h2><div class="route">
 <svg class="road" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 56 Q20 20 30 40 T50 56 T70 40 Q80 22 90 56" fill="none" stroke="var(--edge)" stroke-width="5" stroke-dasharray="5 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
 ${games
   .slice(k * 5, k * 5 + 5)
   .map(([title, ...sets], idx) => {
     const j = k * 5 + idx
     return `<button class="stop" aria-label="${j + 1}. ${title}, ${totalDone(j)} de 3 estrelas" ${j === next ? 'aria-current="step"' : ''} onclick="resumeGame(${j})">
 <span class="disc">${mapIcons[j]}<b>${j + 1}</b><span class="mapStars">${sets
   .slice(0, 3)
   .map(
     (ids) =>
       '<i class="' +
       (ids.every(complete) ? 'earned' : ids.some(complete) ? 'partial' : '') +
       '">★</i>',
   )
   .join('')}</span></span><span>${title}</span></button>`
   })
   .join('')}</div></section>`,
   )
   .join('')}</div><div class="mapFoot"></div>`
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const bridges = [
  [
    'Se cada uma de 3 entradas combina com 4 oficinas, quantas escolhas há?',
    '12',
    '7',
    'Há quatro pares para cada entrada. Veja se cada linha tem quatro opções.',
  ],
  [
    'Com A, B, C, quantas duplas distintas há sem considerar a ordem?',
    '3',
    '6',
    'AB e BA formam a mesma dupla. Compare com o caso em que a ordem importa.',
  ],
  [
    'Com dois passos para a direita e um para cima, quantos percursos há?',
    '3',
    '2',
    'O passo para cima pode ser o primeiro, o segundo ou o último.',
  ],
  [
    'Entre 1 e 6, quantos cartões garantem um par de soma 7?',
    '4',
    '3',
    'Há três pares. Três escolhas ainda podem cair em pares distintos.',
  ],
  [
    'Em 5 caixas, quantas fichas garantem pelo menos 3 juntas?',
    '11',
    '10',
    'Duas por caixa ainda evitam a terceira. Pense na próxima ficha.',
  ],
  [
    'Quantos casos válidos que contrariam uma regra universal bastam para refutá-la?',
    '1',
    '3',
    'Um contraexemplo já derruba a regra. Verifique se ele atende à hipótese.',
  ],
  [
    'Todo losango tem quatro lados. Toda figura de quatro lados é um losango?',
    'Não',
    'Sim',
    'Um retângulo com lados de medidas diferentes serve de contraexemplo.',
  ],
  [
    'Se você soma 6 a um ímpar, o resultado fica…',
    'ímpar',
    'par',
    'Seis acrescenta três pares completos. A unidade que sobrava continua sobrando.',
  ],
  [
    'Ao trocar (a, b) por (a + 2, b − 2), o que sempre se conserva?',
    'A soma',
    'O produto',
    'As duas mudanças se compensam na soma. Teste o produto com um par pequeno.',
  ],
  [
    'A sequência 2, 4, 6 tem necessariamente 8 como próximo termo?',
    'Não',
    'Sim',
    'Uma regra pode repetir o bloco 2, 4, 6. Que outra regra também serve?',
  ],
  [
    'Metade de 10 e um quarto de 20 valem a mesma quantidade?',
    'Sim',
    'Não',
    'As duas quantidades são 5. Identifique o inteiro de cada fração.',
  ],
  [
    'Depois de subir 50% e cair 50%, um preço de R$ 100 fica em…',
    'R$ 75',
    'R$ 100',
    'O segundo cálculo usa R$ 150. Compare as duas bases.',
  ],
  [
    'Qual é o maior corte inteiro que divide 18 e 24 sem sobra?',
    '6',
    '3',
    'Ambos dividem as tiras, mas 6 permite os maiores pedaços.',
  ],
  [
    'Em números reais, quantas soluções tem x² = 49?',
    '2',
    '1',
    'Sete e menos sete dão 49 ao quadrado. O domínio é importante.',
  ],
  [
    'De segunda a quinta, incluindo as duas datas, quantos intervalos diários há?',
    '3',
    '4',
    'Quatro datas consecutivas delimitam três intervalos.',
  ],
  [
    'Tirar só o canto de uma malha 5 por 5 muda o perímetro?',
    'Não',
    'Sim',
    'Dois lados saem do contorno e outros dois aparecem.',
  ],
  [
    'Triplicar os dois lados de um retângulo multiplica a área por…',
    '9',
    '3',
    'A base e a altura recebem o fator 3. O produto recebe os dois fatores.',
  ],
  [
    'Duas reflexões em eixos perpendiculares equivalem a um giro de…',
    '180°',
    '90°',
    'As duas coordenadas trocam de sinal se os eixos se cruzam na origem.',
  ],
  [
    'Quantos eixos de simetria tem um retângulo que não é quadrado?',
    '2',
    '4',
    'As diagonais trocariam lados de comprimentos diferentes.',
  ],
  [
    'Se só o raio de um cilindro dobra, o volume é multiplicado por…',
    '4',
    '2',
    'A base circular quadruplica. A altura permanece igual.',
  ],
  [
    'Depois de retirar uma vermelha sem repor, numa urna com duas cores, a chance de nova vermelha…',
    'diminui',
    'aumenta',
    'A urna perdeu uma ficha favorável e manteve todas as outras cores.',
  ],
  [
    'Uma moeda justa garante cinco caras em dez lançamentos?',
    'Não',
    'Sim',
    'Cinco é uma previsão média. Uma amostra pode se afastar dela.',
  ],
  [
    'Se só a maior de cinco medidas diferentes aumenta, qual centro fica igual?',
    'Mediana',
    'Média',
    'A posição central não mudou. A soma dos cinco valores mudou.',
  ],
  [
    'Com 9 em A, 8 em B e 3 em ambos, quantos estão na união?',
    '14',
    '17',
    'Os três da interseção entraram nas duas contagens.',
  ],
  [
    'Duas montagens com a mesma frente têm sempre o mesmo volume?',
    'Não',
    'Sim',
    'Uma fileira pode esconder outra. Compare também a vista superior.',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Contagem e garantia',
    'Lógica e padrões',
    'Números e medidas',
    'Espaço e formas',
    'Dados e modelos',
  ],
  library = get('library')
let port,
  narracao = false
const activeLabs = new Set()
function send(message) {
  port.postMessage(message)
}
let book = { last: {}, done: {}, notes: {}, draft: {} },
  mapY = 0,
  game = -1,
  id,
  D,
  S,
  ans,
  ready,
  tip,
  detail,
  options,
  win = false,
  review = false

const complete = (k) => !!book.done[k],
  rounds = (g) => games[g].slice(1, 4),
  totalDone = (g) => rounds(g).filter((r) => r.every(complete)).length,
  all = (g) => rounds(g).flat(),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
function save() {
  if (game >= 0 && id != null) book.draft[id] = { S, ans }
  send({ type: 'save', book })
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Inventor. Avançado. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
function speak(one) {
  say(
    get('normal').innerText +
      ' ' +
      get('feedback').textContent +
      (one ? '' : '. ' + get('instruction').innerText + ' ' + options.join(', '))
        .replaceAll('×', ' vezes ')
        .replaceAll('÷', ' dividido por '),
  )
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  get('speech').scrollTop = f.hidden ? 0 : get('speech').scrollHeight
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(D.q, 1)
}
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g] || !book.notes[g]?.solved
}
function storeReplay() {
  if (replay) book.retests[game] = { done: [...redone], visited: [...fresh] }
}
function revisit(k) {
  enter(k, replay && !fresh.has(k))
}

function passed(k) {
  return replay ? redone.has(k) : complete(k)
}
function jump(j) {
  const cases = rounds(game)[j]
  if (cases.includes(id)) return
  const k = cases.find((x) => !passed(x)) ?? cases[0]
  revisit(k)
  get('progress').querySelectorAll('button')[j].focus({ preventScroll: true })
}
function resumeGame(g) {
  if (!get('trail').hidden) mapY = get('trail').scrollTop
  game = g
  const session = book.retests[g]
  replay = !!session
  redone = new Set(session?.done)
  fresh = new Set(session?.visited)
  const saved = book.last[g]?.id,
    first = all(g).includes(saved) && !passed(saved) ? saved : all(g).find((k) => !passed(k))
  if (first == null) {
    enter(all(g).at(-1))
    win = true
    draw()
    diary(true)
  } else revisit(first)
}
function replayGame() {
  replay = true
  redone.clear()
  fresh.clear()
  enter(all(game)[0], true)
}
function lastStep() {
  return all(game).every(passed)
}
function proceed() {
  if (lastStep()) return diary(true)
  const list = all(game)
  revisit(
    list
      .slice(list.indexOf(id) + 1)
      .concat(list)
      .find((k) => !passed(k)),
  )
}
function enter(k, reset = false) {
  send({ type: 'stopNarration' })
  library.close()
  id = k
  D = data[k]
  if (replay) {
    fresh.add(id)
    storeReplay()
  }
  const draft = reset ? null : book.draft[k]
  S =
    draft?.S ||
    structuredClone(
      !reset && D.i >= 7 && D.i <= 13 && D.j && book.draft[k - 1]
        ? book.draft[k - 1].S
        : D.lab || {},
    )
  if (!draft) delete S.reviewed
  ans = draft?.ans ?? ''
  win = review = false
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
}
function again() {
  if (!win && String(ans).trim() && ans !== 'Expliquei em voz alta') {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans })
    enter(id, true)
    msg('Recomeçamos. Você pode recuperar a tentativa anterior no diário.')
  } else enter(id, true)
}
function openBox(html) {
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function adult() {
  openBox(
    '<h2>Para acompanhar</h2><p>Peça uma previsão antes do teste. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
  )
}
function restoreBackup() {
  const n = book.notes[game]
  if (n?.backup?.id === id) {
    book.draft[id] = structuredClone(n.backup)
    delete n.backup
    enter(id)
  }
}
function restoreTest(j) {
  const r = book.notes[game].tests[j]
  if (r.id !== id) return
  book.draft[r.id] = structuredClone(r)
  enter(r.id)
}
function diary(end = false) {
  book.notes[game] ??= {}
  const n = book.notes[game]
  openBox(
    '<h2>' +
      (end ? 'Desafio final' : 'Diário de testes') +
      '</h2><p>' +
      games[game][0] +
      '</p>' +
      (end ? bridge() + '<details><summary>Consultar o diário de testes</summary>' : '') +
      '<div id=records>' +
      snapshots() +
      '</div>' +
      ['Minha hipótese', 'O que testei e o que mudou', 'Ponte · ' + games[game][4]]
        .map(
          (t, j) =>
            '<label>' +
            t +
            '<textarea maxlength="750" oninput="book.notes[game][' +
            j +
            ']=this.value;save()">' +
            esc(n[j]) +
            '</textarea></label>',
        )
        .join('') +
      '<small>Registro opcional neste navegador. Você também pode explicar em voz alta.</small>' +
      (end ? '</details>' : '') +
      '<div class="flex"><button onclick="library.close();' +
      (end ? 'menu()' : '') +
      '">' +
      (end ? 'Mapa' : 'Voltar ao teste') +
      '</button>' +
      (end ? '<button onclick="solveAgain()">Jogar de novo</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
  if (end && n.solved) judge(order(game))
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = tool()
  if (D.i === 114 && D.j === 1) art += pieceButtons()
  if (D.i === 114 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
    art += flex(btn(S.rot ? 'Vista inicial' : 'Girar 180°', 'edit({rot:!S.rot})', S.rot))
  const r = rounds(game),
    idx = r.findIndex((a) => a.includes(id)),
    list = r[idx]
  get('progress').innerHTML =
    '<div class="stars" role="group" aria-label="Rodada ' +
    (idx + 1) +
    ' de 3">' +
    r
      .map(
        (a, j) =>
          '<button type="button" onclick="jump(' +
          j +
          ')" aria-label="Rodada ' +
          (j + 1) +
          (a.every(passed) ? ', concluída' : '') +
          '" aria-current="' +
          (idx === j ? 'step' : 'false') +
          '" class="orb ' +
          (idx === j ? 'current ' : '') +
          (a.every(passed) ? 'won' : '') +
          '"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z"/></svg></button>',
      )
      .join('<i></i>') +
    '</div>'
  get('board').innerHTML = art
  get('board').inert = win
  get('board').classList.toggle('studyPairs', D.i >= 69 && D.i <= 72)
  get('board').classList.toggle('sumPairs', D.i === 3 && [0, 2, 5].includes(D.j))
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    (D.transfer ? 'Novo caso' : D.lab ? 'Laboratório' : 'Etapa') +
    ' ' +
    (list.indexOf(id) + 1) +
    ' de ' +
    list.length +
    '</span>'
  get('instruction').textContent = win
    ? detail
    : review
      ? 'Revise sua explicação.'
      : D.label ||
        {
          ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
          pieces: 'Use todas as peças. Confira as duas camadas.',
          justification: 'Explique sua conclusão com um exemplo.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ()
      ? '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
        esc(ans) +
        '</textarea>' +
        (review ? sample() : '')
      : options.length
        ? options
            .map(
              (x, j) =>
                '<button class="' +
                (ans === x ? 'on' : '') +
                '" onclick="choose(' +
                j +
                ')">' +
                x +
                '</button>',
            )
            .join('')
        : ['pieces', 'ordering'].includes(D.kind)
          ? ''
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id})"),
    )
  enhance()
  enrich()
  addReadouts()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei'
      : openQ()
        ? 'Comparar'
        : 'Conferir'
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
}
function edit(o) {
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  Object.assign(S, o)
  if (review) {
    review = false
    S.reviewed = []
  }
  if (D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
  }
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  S.helped = true
  save()
  msg(clue())
}
function number(x) {
  const s = String(x).trim().replaceAll('−', '-').replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (openQ()) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Escreva sua ideia ou escolha “Expliquei em voz alta”.')
    }
    if (!review) {
      review = true
      draw()
      msg('Compare sua ideia com o exemplo. Você pode ajustá-la.')
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.kind === 'ordering') {
    if (S.seq?.length !== D.order.length) return msg('Inclua todas as etapas.')
    ans = 'Ordem conferida'
  } else if (D.lab) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }

    if (!options.length && !Number.isFinite(number(ans)))
      return msg('Use um número ou uma fração com denominador diferente de zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'ordering'
      ? JSON.stringify(S.seq)
      : D.lab && !openQ()
        ? normalizedAnswer()
        : String(ans).trim()
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
    type: 'submit',
    id,
    answer,
    pieces: placement,
    labState: D.lab ? native() : undefined,
    helped: !!S.helped,
  })
}
function result({ error, passed: accepted, lab: attempt, feedback }) {
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
    return msg(D.lab ? labMistake() : D.kind === 'ordering' ? clue() : wrongIdea())
  }
  if (attempt) activeLabs.add(id)
  if (!openQ() && feedback) S.labFeedback = feedback
  const earned =
    !passed(id) &&
    rounds(game)
      .find((a) => a.includes(id))
      .every((k) => k === id || passed(k))
  book.done[id] = true
  if (replay) {
    redone.add(id)
    storeReplay()
    if (lastStep()) {
      delete book.retests[game]
      replay = false
    }
  }
  win = true
  save()
  draw()
  document.querySelector('.side').scrollIntoView({ block: 'nearest' })
  msg(
    lastStep()
      ? 'Três estrelas! Teste sua ideia no desafio final.'
      : earned
        ? 'Estrela conquistada! Continue para a próxima rodada.'
        : openQ()
          ? 'Revisão registrada.'
          : 'Conferido! Compare seu raciocínio com a explicação.',
    2,
  )
}
const sum = (a) => a.reduce((s, v) => s + v, 0),
  flex = (h) => '<div class="flex">' + h + '</div>',
  big = (h) => '<div class="formula">' + h + '</div>',
  btn = (h, f, on = false, at = '') =>
    '<button ' + at + ' onclick="' + f + '" class="' + (on ? 'on' : '') + '">' + h + '</button>',
  panel = (t, h, b = '') => '<div class="viz"><div class="cap">' + t + '</div>' + h + '</div>' + b,
  svg = (h) => '<svg class="model" viewBox="0 0 400 190" aria-hidden="true">' + h + '</svg>',
  line = (x, y, X, Y, c = 'var(--berry)', w = 3) =>
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    X +
    ' ' +
    Y +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round"/>',
  txt = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>',
  step = (k, l, v, min, max, d = 1) =>
    flex(
      btn(
        '−',
        'edit({' + k + ':' + (v - d) + '})',
        false,
        (v <= min ? 'disabled ' : '') + 'aria-label="Diminuir ' + l + '"',
      ) +
        '<b>' +
        l +
        ' ' +
        v +
        '</b>' +
        btn(
          '+',
          'edit({' + k + ':' + (v + d) + '})',
          false,
          (v >= max ? 'disabled ' : '') + 'aria-label="Aumentar ' + l + '"',
        ),
    ),
  dots = (n, c = 0, lab = '') =>
    range(n)
      .map((j) => '<span class="bead c' + c + '">' + lab + '</span>')
      .join(''),
  strip = (n, k = 'pa', weights = range(n).map(() => 1)) =>
    '<div class="strip2">' +
    weights
      .map((w, j) =>
        btn(
          '',
          "mark('" + k + "'," + j + ')',
          S[k]?.includes(j),
          'aria-label="Parte ' +
            (j + 1) +
            ' de ' +
            n +
            '" aria-pressed="' +
            !!S[k]?.includes(j) +
            '" style="flex:' +
            w +
            '"',
        ),
      )
      .join('') +
    '</div>',
  grid = (w, h, f) =>
    '<div class="lattice" style="--n:' +
    w +
    '">' +
    range(w * h)
      .map(f)
      .join('') +
    '</div>'
