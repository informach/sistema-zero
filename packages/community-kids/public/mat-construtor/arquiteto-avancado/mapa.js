function openQ() {
  return D.open || D.kind === 'justification'
}
const data = [
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'numeric',
      q: 'De quantas maneiras 5 livros diferentes podem ser colocados em fila em uma prateleira?',
      o: [],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'choice',
      q: 'De quantas maneiras podem ser definidos o 1º, o 2º e o 3º lugares em uma corrida com 6 participantes?',
      o: ['20', '216', '120'],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Quantos anagramas tem a palavra LIVRO?',
      o: [],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 0,
      j: 3,
      t: '0',
      kind: 'choice',
      q: 'Quantos anagramas da palavra BOLA começam com vogal?',
      o: ['24', '12', '6'],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 103,
      j: 0,
      t: 'fila',
      kind: 'justification',
      rubric: [
        'Interpreta as duas posições.',
        'Retira a dupla contagem.',
        'Confere com uma representação.',
      ],
      q: 'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.',
      o: [],
      e: 'Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Pessoas na fila',
          v: '11',
          d: 'Marque a pessoa na fila. Conte quem está antes e quem está depois dela.',
          e: [
            ['12', '5 + 7 = 12 conta a mesma pessoa duas vezes.'],
            [
              '13',
              'A pessoa entrou nas duas contagens. Ela precisa sair uma vez, e não entrar de novo.',
            ],
          ],
        },
      ],
    },
    {
      i: 0,
      j: 4,
      t: '0',
      kind: 'numeric',
      q: 'De quantas maneiras 4 pessoas podem sentar em fila se Ana e Beto querem ficar lado a lado?',
      o: [],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'Organize todas as filas sem repetição em que A e B estão lado a lado. Conte o bloco e não esqueça que A–B e B–A são ordens diferentes.',
      o: [],
      lab: { kind: 'seating', count: 4 },
      label: 'Quantidade',
    },
    {
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'Organize todas as filas sem repetição em que A e B estão lado a lado. Conte o bloco e não esqueça que A–B e B–A são ordens diferentes.',
      o: [],
      lab: { kind: 'seating', count: 5 },
      label: 'Quantidade',
      transfer: true,
    },
    {
      i: 0,
      j: 7,
      t: '0',
      kind: 'choice',
      q: 'De quantas maneiras 3 casais podem sentar em 6 cadeiras em fila de modo que cada casal fique junto?',
      o: ['6', '48', '720'],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 1,
      j: 3,
      t: '1',
      kind: 'numeric',
      q: 'Em quantas ordens diferentes 6 pessoas podem sentar em torno de uma mesa redonda, considerando iguais as ordens que só giram a mesa?',
      o: [],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'Quantas ordens circulares existem? Fixe A como referência para não contar rotações novamente. Reflexões ainda são ordens diferentes.',
      o: [],
      lab: { kind: 'seating', count: 4 },
      label: 'Quantidade',
    },
    {
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'Quantas ordens circulares existem? Fixe A como referência para não contar rotações novamente. Reflexões ainda são ordens diferentes.',
      o: [],
      lab: { kind: 'seating', count: 5 },
      label: 'Quantidade',
      transfer: true,
    },
    {
      i: 0,
      j: 6,
      t: '0',
      kind: 'numeric',
      q: 'Quantos anagramas tem a palavra ARARA?',
      o: [],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 0,
      j: 8,
      t: '0',
      kind: 'ordering',
      q: 'Organize um método para contar possibilidades sem esquecer nem repetir.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      order: [
        { label: 'Dividir em etapas sucessivas ou em casos que não se misturam' },
        { label: 'Multiplicar as etapas e somar os casos' },
        { label: 'Conferir com um caso pequeno listado à mão' },
        { label: 'Entender o que é uma possibilidade e se a ordem importa' },
      ],
    },
    {
      i: 96,
      j: 0,
      t: 'decimal',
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
      limit: 4000,
      pede: [
        {
          l: 'Quantos números',
          v: '4',
          d: 'Comece pelo primeiro algarismo: ele não pode ser 0.',
          e: [['6', '6 conta também os que começam com 0. Esses têm só dois algarismos.']],
        },
      ],
    },
    {
      i: 97,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Exclui zero na centena.',
        'Organiza as duas primeiras escolhas.',
        'Justifica 2×2=4 e a ausência de repetição.',
      ],
      q: 'Com 0, 3 e 4, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      limit: 4000,
      pede: [
        {
          l: 'Quantos números',
          v: '4',
          d: 'Comece pelo primeiro algarismo: ele não pode ser 0.',
          e: [['6', '6 conta também os que começam com 0. Esses têm só dois algarismos.']],
        },
      ],
    },
    {
      i: 98,
      j: 0,
      t: 'decimal',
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
      limit: 4000,
      pede: [
        {
          l: 'Quantos números',
          v: '4',
          d: 'Comece pelo primeiro algarismo: ele não pode ser 0.',
          e: [['6', '6 conta também os que começam com 0. Esses têm só dois algarismos.']],
        },
      ],
    },
    {
      i: 95,
      j: 0,
      t: 'decimal',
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
      limit: 4000,
      pede: [
        {
          l: 'Quantos números',
          v: '4',
          d: 'Comece pelo primeiro algarismo: ele não pode ser 0.',
          e: [['6', '6 conta também os que começam com 0. Esses têm só dois algarismos.']],
        },
      ],
    },
    {
      i: 0,
      j: 5,
      t: '0',
      kind: 'choice',
      q: 'Quantos números de 3 algarismos distintos podem ser formados com 0, 1, 2, 3 e 4?',
      o: ['100', '48', '60'],
      hint: 'Retome a ideia da missão. Quando a ordem importa, cada posição é uma etapa.',
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'choice',
      q: 'Quantos números de 4 algarismos têm todos os algarismos ímpares?',
      o: ['500', '3.125', '625'],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 1,
      j: 4,
      t: '1',
      kind: 'choice',
      q: 'Quantos números de dois algarismos têm o algarismo das dezenas maior que o das unidades?',
      o: ['36', '45', '50'],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Escolha as restrições e conte os números válidos. Números não começam por zero neste roteiro; uma condição adicional pode reduzir o conjunto até ficar vazio.',
      o: [],
      lab: {
        kind: 'digits',
        count: 4,
        width: 2,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantidade',
    },
    {
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Escolha as restrições e conte os números válidos. Números não começam por zero neste roteiro; uma condição adicional pode reduzir o conjunto até ficar vazio.',
      o: [],
      lab: {
        kind: 'digits',
        count: 5,
        width: 3,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantidade',
      transfer: true,
    },
    {
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Uma senha admite zero à esquerda. Conte as senhas que respeitam as condições selecionadas. Compare exigir um algarismo com excluir todas as senhas que não o contêm.',
      o: [],
      lab: {
        kind: 'digits',
        count: 4,
        width: 2,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantidade',
    },
    {
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Uma senha admite zero à esquerda. Conte as senhas que respeitam as condições selecionadas. Compare exigir um algarismo com excluir todas as senhas que não o contêm.',
      o: [],
      lab: {
        kind: 'digits',
        count: 5,
        width: 3,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantidade',
      transfer: true,
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'justification',
      rubric: [
        'Total sem restrição com o princípio multiplicativo (0–2)',
        'Casos da regra separados sem sobreposição e somados (0–3)',
        'Conferência à mão em um caso pequeno (0–2)',
        'Registro que outra pessoa consegue seguir (0–1)',
      ],
      q: "Conte quantas combinações de roupa você consegue montar com o que tem no armário, primeiro sem regras e depois com uma regra sua, como 'nunca duas estampas juntas'. Compare os dois números e explique a diferença.\n\nListe as peças por tipo e calcule o total de combinações sem restrição, mostrando a multiplicação.",
      o: [],
      e: 'Com três camisetas e duas calças, há 3 × 2 = 6 combinações.',
      limit: 4000,
    },
    {
      i: 6,
      j: 1,
      t: '6',
      kind: 'justification',
      rubric: [
        'Total sem restrição com o princípio multiplicativo (0–2)',
        'Casos da regra separados sem sobreposição e somados (0–3)',
        'Conferência à mão em um caso pequeno (0–2)',
        'Registro que outra pessoa consegue seguir (0–1)',
      ],
      q: "Conte quantas combinações de roupa você consegue montar com o que tem no armário, primeiro sem regras e depois com uma regra sua, como 'nunca duas estampas juntas'. Compare os dois números e explique a diferença.\n\nEscolha uma regra, conte as combinações que ela proíbe e as que sobram, por casos.",
      o: [],
      e: 'Se duas camisetas e uma calça têm estampa, proibir duas estampas exclui 2 × 1 pares. Restam 4.',
      limit: 4000,
    },
    {
      i: 6,
      j: 2,
      t: '6',
      kind: 'justification',
      rubric: [
        'Total sem restrição com o princípio multiplicativo (0–2)',
        'Casos da regra separados sem sobreposição e somados (0–3)',
        'Conferência à mão em um caso pequeno (0–2)',
        'Registro que outra pessoa consegue seguir (0–1)',
      ],
      q: "Conte quantas combinações de roupa você consegue montar com o que tem no armário, primeiro sem regras e depois com uma regra sua, como 'nunca duas estampas juntas'. Compare os dois números e explique a diferença.\n\nConfira um caso pequeno listando à mão e explique por que a contagem por casos deu certo.",
      o: [],
      e: 'Com A e B estampadas, C lisa e só a calça 1 estampada, sobram A2, B2, C1 e C2. A lista confirma o cálculo.',
      limit: 4000,
    },
    {
      i: 113,
      j: 0,
      t: 'contagem',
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
      limit: 4000,
      pede: [
        {
          l: 'Com ordem',
          v: '12',
          d: 'Escolha a primeira letra e veja quantas sobram para a segunda.',
          e: [
            ['16', '16 conta também os códigos com letra repetida.'],
            ['6', 'Aqui AB e BA são códigos diferentes.'],
          ],
        },
        {
          l: 'Sem ordem',
          v: '6',
          d: 'Na contagem com ordem, cada par aparece duas vezes.',
          e: [['12', 'Sem ordem, AB e BA são o mesmo par.']],
        },
      ],
    },
    {
      i: 114,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Distingue com e sem ordem.',
        'Conta sem repetição.',
        'Justifica a divisão por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 5 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 20. Sem ordem: 10. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      limit: 4000,
      pede: [
        {
          l: 'Com ordem',
          v: '20',
          d: 'Escolha a primeira letra e veja quantas sobram para a segunda.',
          e: [
            ['25', '25 conta também os códigos com letra repetida.'],
            ['10', 'Aqui AB e BA são códigos diferentes.'],
          ],
        },
        {
          l: 'Sem ordem',
          v: '10',
          d: 'Na contagem com ordem, cada par aparece duas vezes.',
          e: [['20', 'Sem ordem, AB e BA são o mesmo par.']],
        },
      ],
    },
    {
      i: 115,
      j: 0,
      t: 'contagem',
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
      limit: 4000,
      pede: [
        {
          l: 'Com ordem',
          v: '30',
          d: 'Escolha a primeira letra e veja quantas sobram para a segunda.',
          e: [
            ['36', '36 conta também os códigos com letra repetida.'],
            ['15', 'Aqui AB e BA são códigos diferentes.'],
          ],
        },
        {
          l: 'Sem ordem',
          v: '15',
          d: 'Na contagem com ordem, cada par aparece duas vezes.',
          e: [['30', 'Sem ordem, AB e BA são o mesmo par.']],
        },
      ],
    },
    {
      i: 112,
      j: 0,
      t: 'contagem',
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
      limit: 4000,
      pede: [
        {
          l: 'Com ordem',
          v: '56',
          d: 'Escolha a primeira letra e veja quantas sobram para a segunda.',
          e: [
            ['64', '64 conta também os códigos com letra repetida.'],
            ['28', 'Aqui AB e BA são códigos diferentes.'],
          ],
        },
        {
          l: 'Sem ordem',
          v: '28',
          d: 'Na contagem com ordem, cada par aparece duas vezes.',
          e: [['56', 'Sem ordem, AB e BA são o mesmo par.']],
        },
      ],
    },
    {
      i: 0,
      j: 9,
      t: '0',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a distinção entre escolhas com ordem e sem ordem.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que o número de maneiras de escolher 2 pessoas entre 5 é 10 e não 20, usando a ideia de ordem.',
      o: [],
      e: 'Escolhendo em ordem há 5 × 4 = 20 possibilidades, mas a dupla Ana e Beto é a mesma que Beto e Ana. Cada dupla aparece 2 vezes na contagem ordenada, então o número de duplas é 20 ÷ 2 = 10.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 80,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 6 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(6,3)=20. Proibidos: as duas fixas e uma entre 4, total 4. Permitidos=16.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '16',
          d: 'Conte todos os grupos e tire os que juntam as duas pessoas.',
          e: [
            ['20', '20 são todos os grupos. Falta tirar os que juntam as duas pessoas.'],
            ['4', '4 são os grupos proibidos. A pergunta é sobre os permitidos.'],
          ],
        },
      ],
    },
    {
      i: 81,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 7 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(7,3)=35. Proibidos: as duas fixas e uma entre 5, total 5. Permitidos=30.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '30',
          d: 'Conte todos os grupos e tire os que juntam as duas pessoas.',
          e: [
            ['35', '35 são todos os grupos. Falta tirar os que juntam as duas pessoas.'],
            ['5', '5 são os grupos proibidos. A pergunta é sobre os permitidos.'],
          ],
        },
      ],
    },
    {
      i: 82,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 8 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(8,3)=56. Proibidos: as duas fixas e uma entre 6, total 6. Permitidos=50.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '50',
          d: 'Conte todos os grupos e tire os que juntam as duas pessoas.',
          e: [
            ['56', '56 são todos os grupos. Falta tirar os que juntam as duas pessoas.'],
            ['6', '6 são os grupos proibidos. A pergunta é sobre os permitidos.'],
          ],
        },
      ],
    },
    {
      i: 79,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Conta grupos sem ordem.',
        'Identifica exatamente os proibidos.',
        'Justifica ausência de dupla contagem.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 10 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(10,3)=120. Proibidos: as duas fixas e uma entre 8, total 8. Permitidos=112.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '112',
          d: 'Conte todos os grupos e tire os que juntam as duas pessoas.',
          e: [
            ['120', '120 são todos os grupos. Falta tirar os que juntam as duas pessoas.'],
            ['8', '8 são os grupos proibidos. A pergunta é sobre os permitidos.'],
          ],
        },
      ],
    },
    {
      i: 1,
      j: 5,
      t: '1',
      kind: 'numeric',
      q: 'Uma urna tem bolas numeradas de 1 a 20. De quantas maneiras é possível retirar duas bolas cuja soma dos números seja par?',
      o: [],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'choice',
      q: 'Em uma malha quadriculada, para ir de um ponto A a um ponto B andando só para a direita ou para cima, são necessários 3 passos para a direita e 2 para cima. Quantos caminhos diferentes existem?',
      o: ['6', '5', '10'],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 117,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (2,2), só para a direita ou para cima. Quantos caminhos passam por (1,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 4: C(2,1) até o ponto e duas ordens depois. Totais C(4,2)=6. Evitam 2.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
      pede: [
        {
          l: 'Passam pelo ponto',
          v: '4',
          d: 'Conte os caminhos até o ponto e os que saem dele. Depois multiplique.',
          e: [['6', '6 são todos os caminhos, com e sem o ponto.']],
        },
        {
          l: 'Evitam o ponto',
          v: '2',
          d: 'Do total de caminhos, tire os que passam pelo ponto.',
          e: [['6', '6 são todos os caminhos, com e sem o ponto.']],
        },
      ],
    },
    {
      i: 118,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (3,2), só para a direita ou para cima. Quantos caminhos passam por (2,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 6: C(3,1) até o ponto e duas ordens depois. Totais C(5,2)=10. Evitam 4.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
      pede: [
        {
          l: 'Passam pelo ponto',
          v: '6',
          d: 'Conte os caminhos até o ponto e os que saem dele. Depois multiplique.',
          e: [['10', '10 são todos os caminhos, com e sem o ponto.']],
        },
        {
          l: 'Evitam o ponto',
          v: '4',
          d: 'Do total de caminhos, tire os que passam pelo ponto.',
          e: [['10', '10 são todos os caminhos, com e sem o ponto.']],
        },
      ],
    },
    {
      i: 116,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Divide o caminho no ponto obrigatório.',
        'Combina as duas partes sem repetição.',
        'Usa o complementar para evitar o ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (4,2), só para a direita ou para cima. Quantos caminhos passam por (3,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 8: C(4,1) até o ponto e duas ordens depois. Totais C(6,2)=15. Evitam 7.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      limit: 4000,
      pede: [
        {
          l: 'Passam pelo ponto',
          v: '8',
          d: 'Conte os caminhos até o ponto e os que saem dele. Depois multiplique.',
          e: [['15', '15 são todos os caminhos, com e sem o ponto.']],
        },
        {
          l: 'Evitam o ponto',
          v: '7',
          d: 'Do total de caminhos, tire os que passam pelo ponto.',
          e: [['15', '15 são todos os caminhos, com e sem o ponto.']],
        },
      ],
    },
    {
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Não pode haver dois passos C seguidos. Conte as rotas distintas; passos iguais são indistinguíveis. Use exatamente 2 passos para a direita (D) e 2 para cima (C).',
      o: [],
      lab: { kind: 'arrangement', size: 2, take: 4, ordered: true, repeat: true, selected: [] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'Não pode haver dois passos C seguidos. Conte as rotas distintas; passos iguais são indistinguíveis. Use exatamente 3 passos para a direita (D) e 1 para cima (C).',
      o: [],
      lab: { kind: 'arrangement', size: 2, take: 4, ordered: true, repeat: true, selected: [] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Nos números de 1 até o limite, conte os múltiplos de A OU de B. Mostre quais foram contados duas vezes.',
      o: [],
      lab: { kind: 'sets', size: 12, multiplesA: 2, multiplesB: 3 },
      label: 'Quantidade de casos ou fichas',
    },
    {
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'Nos números de 1 até o limite, conte os múltiplos de A OU de B. Mostre quais foram contados duas vezes.',
      o: [],
      lab: { kind: 'sets', size: 16, multiplesA: 3, multiplesB: 4 },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'Quantos números de 1 a 1.000 não são divisíveis nem por 2 nem por 5?',
      o: [],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 1,
      j: 8,
      t: '1',
      kind: 'ordering',
      q: 'Quantos números de 1 a 28 são múltiplos de 2 ou de 7? Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Ver que, nesse 18, o 14 e o 28 entraram duas vezes' },
        { label: 'Contar os múltiplos de 2 e os de 7: são 14 e 4' },
        { label: 'Tirar a repetição: 18 − 2 = 16' },
        { label: 'Somar as duas contagens: 14 + 4 = 18' },
      ],
    },
    {
      i: 1,
      j: 9,
      t: '1',
      kind: 'justification',
      rubric: [
        'Contei os múltiplos de 3 e os de 5: 10 e 6.',
        'Mostrei que 15 e 30 foram contados duas vezes.',
        'Terminei respondendo à pergunta.',
      ],
      q: 'Mostre por que contar os múltiplos de 3 ou de 5 exige descontar os múltiplos de 15, usando os números de 1 a 30.',
      o: [],
      e: 'De 1 a 30 há 10 múltiplos de 3 e 6 múltiplos de 5, mas 15 e 30 aparecem nas duas listas. Somando 10 + 6 = 16 contamos esses dois números duas vezes; o correto é 16 − 2 = 14.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 124,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 19, 9 usam A, 11 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 17. Nenhum: 2. Só A=6; só B=8; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Não usam nenhum',
          v: '2',
          d: 'Separe só A, só B e os dois. Veja quantos faltam para o total.',
          e: [
            ['17', '17 usam A, B ou os dois. A pergunta é quem ficou de fora.'],
            ['3', '3 é quem usa os dois.'],
          ],
        },
      ],
    },
    {
      i: 125,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 21, 10 usam A, 12 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 19. Nenhum: 2. Só A=7; só B=9; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Não usam nenhum',
          v: '2',
          d: 'Separe só A, só B e os dois. Veja quantos faltam para o total.',
          e: [
            ['19', '19 usam A, B ou os dois. A pergunta é quem ficou de fora.'],
            ['3', '3 é quem usa os dois.'],
          ],
        },
      ],
    },
    {
      i: 126,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 19, 11 usam A, 9 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 17. Nenhum: 2. Só A=8; só B=6; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Não usam nenhum',
          v: '2',
          d: 'Separe só A, só B e os dois. Veja quantos faltam para o total.',
          e: [
            ['17', '17 usam A, B ou os dois. A pergunta é quem ficou de fora.'],
            ['3', '3 é quem usa os dois.'],
          ],
        },
      ],
    },
    {
      i: 123,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Conta a interseção uma vez.',
        'Determina o complemento.',
        'Confere regiões disjuntas e total.',
      ],
      q: 'Em um grupo de 22, 13 usam A, 10 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 20. Nenhum: 2. Só A=10; só B=7; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Não usam nenhum',
          v: '2',
          d: 'Separe só A, só B e os dois. Veja quantos faltam para o total.',
          e: [
            ['20', '20 usam A, B ou os dois. A pergunta é quem ficou de fora.'],
            ['3', '3 é quem usa os dois.'],
          ],
        },
      ],
    },
    {
      i: 1,
      j: 7,
      t: '1',
      kind: 'choice',
      q: 'De quantas maneiras podemos distribuir 3 bolas idênticas em 2 caixas diferentes?',
      o: ['8', '4', '6'],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Qual é a menor quantidade que podemos garantir em alguma caixa? Compare a média com o próximo inteiro.',
      o: [],
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
    },
    {
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Qual é a menor quantidade que podemos garantir em alguma caixa? Compare a média com o próximo inteiro.',
      o: [],
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de casos ou fichas',
      transfer: true,
    },
    {
      i: 5,
      j: 7,
      t: '5',
      kind: 'choice',
      q: 'Cinco amigos têm, juntos, 47 figurinhas. Podemos garantir que:',
      o: [
        'Algum deles tem pelo menos 10 figurinhas',
        'Todos têm pelo menos 9 figurinhas',
        'Algum deles tem exatamente 10 figurinhas',
      ],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 57,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 3 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '9. Sem 3, cada caixa comporta no máximo 2, total 8. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Menor quantidade',
          v: '9',
          d: 'Encha cada caixa até faltar uma peça. Depois ponha mais uma.',
          e: [
            ['8', 'Com 8 peças, ainda dá para pôr só 2 em cada caixa.'],
            ['12', '12 garante, mas uma quantidade menor também garante.'],
          ],
        },
      ],
    },
    {
      i: 55,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 5 numa das 2 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '9. Sem 5, cada caixa comporta no máximo 4, total 8. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Menor quantidade',
          v: '9',
          d: 'Encha cada caixa até faltar uma peça. Depois ponha mais uma.',
          e: [
            ['8', 'Com 8 peças, ainda dá para pôr só 4 em cada caixa.'],
            ['10', '10 garante, mas uma quantidade menor também garante.'],
          ],
        },
      ],
    },
    {
      i: 56,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 6 numa das 3 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '16. Sem 6, cada caixa comporta no máximo 5, total 15. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Menor quantidade',
          v: '16',
          d: 'Encha cada caixa até faltar uma peça. Depois ponha mais uma.',
          e: [
            ['15', 'Com 15 peças, ainda dá para pôr só 5 em cada caixa.'],
            ['18', '18 garante, mas uma quantidade menor também garante.'],
          ],
        },
      ],
    },
    {
      i: 54,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Calcula o limite do pior caso.',
        'Prova a garantia.',
        'Constrói distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 4 numa das 6 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '19. Sem 4, cada caixa comporta no máximo 3, total 18. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Menor quantidade',
          v: '19',
          d: 'Encha cada caixa até faltar uma peça. Depois ponha mais uma.',
          e: [
            ['18', 'Com 18 peças, ainda dá para pôr só 3 em cada caixa.'],
            ['24', '24 garante, mas uma quantidade menor também garante.'],
          ],
        },
      ],
    },
    {
      i: 83,
      j: 0,
      t: 'probabilidade',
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
      limit: 4000,
      pede: [
        {
          l: 'Chance da soma 2',
          v: '1/36',
          d: 'Conte os pares de faces que somam 2, entre os 36 pares.',
          e: [['1/11', 'São 11 somas, mas elas não têm a mesma chance. Conte os pares de faces.']],
        },
        {
          l: 'Chance da soma 7',
          v: '6/36',
          d: 'Conte os pares de faces que somam 7, entre os 36 pares.',
          e: [
            ['1/11', 'São 11 somas, mas elas não têm a mesma chance. Conte os pares de faces.'],
            ['3/36', '(1, 6) e (6, 1) são dois pares diferentes.'],
          ],
        },
      ],
    },
    {
      i: 87,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 2, 4 e 9. Acrescenta-se 102. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=5.0; final=29.25. Mediana inicial=4; final=6.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
      pede: [
        {
          l: 'Média no fim',
          v: '29.25',
          d: 'Some as 4 medidas e divida por 4.',
          e: [
            ['5', '5 é a média de antes. Agora são 4 medidas.'],
            ['39.0', 'Agora são 4 medidas. Divida por 4.'],
          ],
        },
        {
          l: 'Mediana no fim',
          v: '6.5',
          d: 'Ponha as 4 medidas em ordem e use as duas do meio.',
          e: [['4', '4 é a mediana de antes. Com 4 medidas, há duas no meio.']],
        },
      ],
    },
    {
      i: 88,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 3, 5 e 10. Acrescenta-se 103. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=6.0; final=30.25. Mediana inicial=5; final=7.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
      pede: [
        {
          l: 'Média no fim',
          v: '30.25',
          d: 'Some as 4 medidas e divida por 4.',
          e: [
            ['6', '6 é a média de antes. Agora são 4 medidas.'],
            ['40.3333', 'Agora são 4 medidas. Divida por 4.'],
          ],
        },
        {
          l: 'Mediana no fim',
          v: '7.5',
          d: 'Ponha as 4 medidas em ordem e use as duas do meio.',
          e: [['5', '5 é a mediana de antes. Com 4 medidas, há duas no meio.']],
        },
      ],
    },
    {
      i: 89,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 4, 6 e 11. Acrescenta-se 104. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=7.0; final=31.25. Mediana inicial=6; final=8.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
      pede: [
        {
          l: 'Média no fim',
          v: '31.25',
          d: 'Some as 4 medidas e divida por 4.',
          e: [
            ['7', '7 é a média de antes. Agora são 4 medidas.'],
            ['41.6667', 'Agora são 4 medidas. Divida por 4.'],
          ],
        },
        {
          l: 'Mediana no fim',
          v: '8.5',
          d: 'Ponha as 4 medidas em ordem e use as duas do meio.',
          e: [['6', '6 é a mediana de antes. Com 4 medidas, há duas no meio.']],
        },
      ],
    },
    {
      i: 86,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calcula os centros antes e depois.',
        'Compara mudanças absolutas.',
        'Relaciona o efeito ao valor extremo.',
      ],
      q: 'As medidas são 6, 8 e 13. Acrescenta-se 106. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'Média inicial=9.0; final=33.25. Mediana inicial=8; final=10.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      limit: 4000,
      pede: [
        {
          l: 'Média no fim',
          v: '33.25',
          d: 'Some as 4 medidas e divida por 4.',
          e: [
            ['9', '9 é a média de antes. Agora são 4 medidas.'],
            ['44.3333', 'Agora são 4 medidas. Divida por 4.'],
          ],
        },
        {
          l: 'Mediana no fim',
          v: '10.5',
          d: 'Ponha as 4 medidas em ordem e use as duas do meio.',
          e: [['8', '8 é a mediana de antes. Com 4 medidas, há duas no meio.']],
        },
      ],
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Em uma turma, cada um dos 20 estudantes participa de exatamente 3 clubes, e cada clube tem exatamente 5 estudantes. Quantos clubes existem?',
      o: [],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'choice',
      q: 'Em um poliedro, cada face é um triângulo e há 20 faces. Quantas arestas ele tem?',
      o: ['20', '60', '30'],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Em um encontro, cada pessoa apertou a mão de exatamente 4 outras. Se houve 30 apertos de mão, quantas pessoas estavam no encontro?',
      o: [],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 3,
      t: '4',
      kind: 'choice',
      q: 'Em um grupo, o número de pessoas que apertaram a mão de um número ímpar de pessoas é sempre:',
      o: ['Igual ao número de apertos', 'Ímpar', 'Par'],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 4,
      t: '4',
      kind: 'numeric',
      q: 'Em uma tabela 6 × 8 preenchida com 0 e 1, cada linha tem exatamente quatro 1s. Quantos 1s há na tabela?',
      o: [],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 5,
      t: '4',
      kind: 'choice',
      q: 'Um cubo tem 8 vértices e de cada vértice saem 3 arestas. O número de arestas do cubo é:',
      o: ['12', '8', '24'],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 6,
      t: '4',
      kind: 'numeric',
      q: 'Em um campeonato de futebol com 12 times, cada time jogou 11 partidas. Quantas partidas foram disputadas?',
      o: [],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 7,
      t: '4',
      kind: 'choice',
      q: 'Em uma escola, cada professor dá aula para 4 turmas e cada turma tem 6 professores. Se há 18 turmas, o número de professores é:',
      o: ['12', '72', '27'],
      hint: 'Retome a ideia da missão. Se você conta as mesmas coisas por linhas e por colunas, os totais são iguais.',
    },
    {
      i: 4,
      j: 8,
      t: '4',
      kind: 'ordering',
      q: 'Em um torneio com 8 times, cada time joga 3 partidas. Quantas partidas são? Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Conferir o 12: com 2 times em cada uma, 12 × 2 = 24' },
        { label: 'Ver que, nesse 24, cada partida aparece duas vezes' },
        { label: 'Contar as participações: 8 × 3 = 24' },
        { label: 'Dividir por 2: 24 ÷ 2 = 12 partidas' },
      ],
    },
    {
      i: 4,
      j: 9,
      t: '4',
      kind: 'justification',
      rubric: [
        'Mostrei que cada aperto conta para duas pessoas.',
        'Concluí que 3 × pessoas tem de ser par.',
        'Dei um exemplo de grupo em que isso não dá certo.',
      ],
      q: 'Um colega diz que, em um grupo de pessoas, o número de apertos de mão pode ser qualquer inteiro se cada pessoa apertar a mão de 3 outras. Explique o que está errado e qual condição precisa valer.',
      o: [],
      e: 'Contando os apertos por pessoa, a soma é 3 vezes o número de pessoas. Mas essa soma também é o dobro do número de apertos, porque cada aperto conta para duas pessoas. Então 3n é par, o que exige n par: com 5 pessoas, por exemplo, é impossível cada uma apertar a mão de exatamente 3.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 93,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'justification',
      rubric: [
        'Obtém soma 15.',
        'Controla a multiplicidade do centro.',
        'Conclui pela equação ou argumento equivalente.',
      ],
      q: 'No quadrado mágico 3×3 com 1 a 9, prove que o centro vale 5.',
      o: [],
      e: 'As quatro linhas que passam pelo centro somam 4×15=60. Contam os demais números uma vez e o centro quatro vezes. Logo 60=45+3c, de onde c=5.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'choice',
      q: "Qual valor mostra que a afirmação 'todo número primo é ímpar' é falsa?",
      o: ['1', '2', '9'],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 1,
      t: '13',
      kind: 'choice',
      q: "Para mostrar que 'se um quadrilátero tem os quatro lados iguais, então é um quadrado' é falsa, basta apresentar:",
      o: [
        'Um quadrado de lado 5',
        'Um retângulo que não é quadrado',
        'Um losango com ângulos de 60° e 120°',
      ],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 3,
      t: '13',
      kind: 'numeric',
      q: 'Um estudante afirma que n² + n + 41 é primo para todo inteiro positivo n. Qual é o menor valor de n que mostra que ele está errado?',
      o: [],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 6,
      t: '13',
      kind: 'numeric',
      q: 'Alguém afirma que a soma de dois números primos é sempre par. Qual é o menor primo que serve como uma das parcelas de um contraexemplo?',
      o: [],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'Investigue a expressão indicada. Os primeiros valores parecem primos. Encontre um valor que dê um número composto e informe n. Isso refuta a afirmação universal. Expressão: n² + n + 41.',
      o: [],
      lab: { kind: 'counterexample', value: 2 },
      label: 'Valor de n',
    },
    {
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'Investigue a expressão indicada. Os primeiros valores parecem primos. Encontre um valor que dê um número composto e informe n. Isso refuta a afirmação universal. Expressão: n² − n + 41.',
      o: [],
      lab: { kind: 'counterexample', value: 3 },
      label: 'Valor de n',
      transfer: true,
    },
    {
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Afirmação: “Para todo inteiro n ≥ 0, n² > n”. Encontre um contraexemplo no controle e informe esse n. Testar vários casos favoráveis não provaria a afirmação.',
      o: [],
      lab: { kind: 'counterexample', value: 2 },
      label: 'Valor de n',
    },
    {
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Afirmação: “Para todo inteiro n ≥ 0, n² > n”. Encontre um contraexemplo no controle e informe esse n. Testar vários casos favoráveis não provaria a afirmação.',
      o: [],
      lab: { kind: 'counterexample', value: 3 },
      label: 'Valor de n',
      transfer: true,
    },
    {
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      rubric: [
        'Usar que o conjunto é finito e não vazio',
        'Usar a positividade',
        'Escolher um extremo e justificar a desigualdade',
      ],
      q: 'Use um elemento de valor mínimo para construir um argumento que não dependa de testar todos os exemplos. Em qualquer conjunto finito não vazio de inteiros positivos, um dos números não pode ser a soma de dois números do próprio conjunto.',
      o: [],
      e: 'Um conjunto finito e não vazio possui um menor elemento m. Como m é positivo, qualquer soma de dois elementos vale pelo menos 2m, que é maior que m.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      rubric: [
        'Usar que o conjunto é finito e não vazio',
        'Usar a positividade',
        'Escolher um extremo e justificar a desigualdade',
      ],
      q: 'Use um elemento de valor mínimo para construir um argumento que não dependa de testar todos os exemplos. Em qualquer conjunto finito não vazio de inteiros positivos, um dos números não pode ser a soma de dois números do próprio conjunto.',
      o: [],
      e: 'Um conjunto finito e não vazio possui um menor elemento m. Como m é positivo, qualquer soma de dois elementos vale pelo menos 2m, que é maior que m.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Passe de exemplos a uma razão que vale para qualquer inteiro. Organize as etapas e escreva a prova. O produto de dois inteiros consecutivos é sempre par.',
      o: [],
      e: 'Entre dois inteiros consecutivos há um par. O produto tem, portanto, um fator 2.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: [
        'Declarar um inteiro arbitrário',
        'Cobrir todos os casos do domínio',
        'Conectar cada etapa à conclusão',
      ],
      q: 'Passe de exemplos a uma razão que vale para qualquer inteiro. Organize as etapas e escreva a prova. O quadrado de qualquer inteiro ímpar é ímpar.',
      o: [],
      e: 'Um ímpar tem a forma 2k + 1. Seu quadrado é 4k² + 4k + 1, que deixa resto 1 na divisão por 2.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 48,
      j: 0,
      t: 'divisibilidade',
      kind: 'justification',
      rubric: [
        'Representa os três consecutivos.',
        'Demonstra a soma.',
        'Justifica a existência de um fator múltiplo de três.',
      ],
      q: 'Prove que a soma de três inteiros consecutivos é divisível por três. Depois diga se o produto deles também é divisível por três e por quê.',
      o: [],
      e: 'A soma é n+(n+1)+(n+2)=3(n+1). Entre três consecutivos há um múltiplo de três, então o produto também é divisível por três.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 13,
      j: 2,
      t: '13',
      kind: 'choice',
      q: "Em uma turma, 'nenhum aluno tirou nota abaixo de 6'. Isso é o mesmo que:",
      o: [
        'Todos os alunos tiraram nota acima de 6',
        'Algum aluno tirou nota 6',
        'Todos os alunos tiraram nota maior ou igual a 6',
      ],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 4,
      t: '13',
      kind: 'choice',
      q: "A frase 'existe um número que é maior que todos os outros' é:",
      o: [
        'Falsa, porque para qualquer número existe um maior',
        'Verdadeira para os números de 1 a 100',
        'Verdadeira, e esse número é infinito',
      ],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 5,
      t: '13',
      kind: 'choice',
      q: "Dizem que 'todo número divisível por 9 é divisível por 3'. Qual afirmação NÃO decorre dela?",
      o: [
        'Nenhum número que não é divisível por 3 é divisível por 9',
        'Se 27 é divisível por 9, então é divisível por 3',
        'Todo número divisível por 3 é divisível por 9',
      ],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 13,
      j: 7,
      t: '13',
      kind: 'choice',
      q: "'Todo retângulo é um paralelogramo' e 'alguns paralelogramos não são retângulos'. Juntas, essas frases dizem que:",
      o: [
        'Os retângulos são uma parte dos paralelogramos, mas não todos',
        'Retângulos e paralelogramos são a mesma coisa',
        'Nenhum paralelogramo é retângulo',
      ],
      hint: "Retome a ideia da missão. Para provar que 'todo' é verdadeiro é preciso um argumento geral; para provar que é falso basta um contraexemplo.",
    },
    {
      i: 85,
      j: 0,
      t: 'logica',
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
      limit: 4000,
    },
    {
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'Qual frase nega “Existe um aluno que resolveu todos os problemas”? O universo de alunos e de problemas não é vazio.',
      o: [
        'Nenhum aluno resolveu nenhum problema',
        'Todos resolveram pelo menos um problema',
        'Para cada aluno, existe um problema que ele não resolveu',
        'Existe um problema que ninguém resolveu',
      ],
      lab: { kind: 'quantifier', selected: 0 },
      label: 'Sua conclusão',
    },
    {
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'Qual frase nega “Existe um aluno que resolveu todos os problemas”? O universo de alunos e de problemas não é vazio.',
      o: [
        'Nenhum aluno resolveu nenhum problema',
        'Todos resolveram pelo menos um problema',
        'Para cada aluno, existe um problema que ele não resolveu',
        'Existe um problema que ninguém resolveu',
      ],
      lab: { kind: 'quantifier', selected: 1 },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Na linha escolhida, avalie ((P → Q) e (Q → R)) → (P → R). Compare todas as linhas para examinar a validade dessa forma lógica.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'Na linha escolhida, avalie ((P → Q) e (Q → R)) → (P → R). Compare todas as linhas para examinar a validade dessa forma lógica.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'A implicação P → Q tem sempre o mesmo valor que não Q → não P? Na linha selecionada, responda se essas duas expressões têm o mesmo valor. Compare também com Q → P.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'A implicação P → Q tem sempre o mesmo valor que não Q → não P? Na linha selecionada, responda se essas duas expressões têm o mesmo valor. Compare também com Q → P.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      i: 13,
      j: 8,
      t: '13',
      kind: 'ordering',
      q: 'Rui diz: “Lia e eu mentimos.” Cada um sempre mente ou sempre fala a verdade. Ponha o raciocínio em ordem.',
      o: [],
      hint: 'A conclusão sobre Lia vem depois de saber quem é Rui.',
      order: [
        { label: 'Então Rui mente, e a frase dele é falsa' },
        { label: 'Como a frase é falsa e Rui mente, Lia fala a verdade' },
        { label: 'Supor que Rui fala a verdade' },
        { label: 'Nessa hipótese, a frase diz que Rui mente: não dá certo' },
      ],
    },
    {
      i: 13,
      j: 9,
      t: '13',
      kind: 'justification',
      rubric: [
        'Testei Ana dizendo a verdade e Ana mentindo.',
        'Mostrei que só uma hipótese deu certo.',
        'Terminei dizendo quem fala a verdade.',
      ],
      q: "Mostre como resolver 'Ana diz que Bia mente; Bia diz que Caio mente; Caio diz que Ana e Bia mentem' testando hipóteses.",
      o: [],
      e: "Suponha que Ana diz a verdade: então Bia mente, logo Caio diz a verdade; mas Caio diz que Ana mente, contradição. Então Ana mente, ou seja, Bia diz a verdade; logo Caio mente, e de fato sua frase 'Ana e Bia mentem' é falsa porque Bia não mente. Resposta: só Bia diz a verdade.",
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'justification',
      rubric: [
        'Enigma escrito com três falas e solução declarada (0–2)',
        'Todas as oito hipóteses testadas, com a única que sobrevive (0–3)',
        'Variação analisada mostrando como a unicidade se perde (0–2)',
        'Texto que outra pessoa consegue resolver sem ajuda (0–1)',
      ],
      q: 'Crie um enigma de verdade e mentira com três personagens em que exista exatamente uma solução, e prove que ela é única testando todas as hipóteses.\n\nEscreva as três falas e registre a solução que você tem em mente.',
      o: [],
      e: 'Ana diz que Bia mente. Bia diz que Caio mente. Caio diz que ambos mentem. Minha hipótese é que só Bia diz a verdade.',
      limit: 4000,
    },
    {
      i: 9,
      j: 1,
      t: '9',
      kind: 'justification',
      rubric: [
        'Enigma escrito com três falas e solução declarada (0–2)',
        'Todas as oito hipóteses testadas, com a única que sobrevive (0–3)',
        'Variação analisada mostrando como a unicidade se perde (0–2)',
        'Texto que outra pessoa consegue resolver sem ajuda (0–1)',
      ],
      q: 'Crie um enigma de verdade e mentira com três personagens em que exista exatamente uma solução, e prove que ela é única testando todas as hipóteses.\n\nListe todas as combinações de quem diz a verdade e quem mente e mostre qual delas sobrevive.',
      o: [],
      e: 'Se Bia fala a verdade, Ana e Caio mentem, e as três falas são coerentes. Se Bia mente, Ana e Caio falam a verdade, contrariando a fala de Caio.',
      limit: 4000,
    },
    {
      i: 9,
      j: 2,
      t: '9',
      kind: 'justification',
      rubric: [
        'Enigma escrito com três falas e solução declarada (0–2)',
        'Todas as oito hipóteses testadas, com a única que sobrevive (0–3)',
        'Variação analisada mostrando como a unicidade se perde (0–2)',
        'Texto que outra pessoa consegue resolver sem ajuda (0–1)',
      ],
      q: 'Crie um enigma de verdade e mentira com três personagens em que exista exatamente uma solução, e prove que ela é única testando todas as hipóteses.\n\nTroque uma fala e mostre como o enigma passa a ter duas soluções ou nenhuma.',
      o: [],
      e: 'Se Caio disser que Ana fala a verdade, as sequências V–F–V e F–V–F passam a ser coerentes.',
      limit: 4000,
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'choice',
      q: 'Na lousa estão escritos 10 sinais de mais e 15 sinais de menos. A cada passo, apagam-se dois sinais: iguais viram um mais, diferentes viram um menos. Qual sinal resta no fim?',
      o: [
        'Mais, porque há mais operações que geram mais',
        'Depende da ordem em que os pares são escolhidos',
        'Menos, porque os sinais de menos seguem em número ímpar',
      ],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois sinais. Iguais viram + e diferentes viram −. Preveja o último sinal e explique por que a ordem das escolhas não o altera. Comece com − − + + +.',
      o: [],
      e: 'Cada troca mantém o produto dos sinais. Com dois sinais negativos o produto é positivo. Com três, é negativo.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois sinais. Iguais viram + e diferentes viram −. Preveja o último sinal e explique por que a ordem das escolhas não o altera. Comece com − − − + +.',
      o: [],
      e: 'Cada troca mantém o produto dos sinais. Com dois sinais negativos o produto é positivo. Com três, é negativo.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha duas bolas: cores iguais voltam como uma branca; cores diferentes voltam como uma preta. Preveja a cor da última bola. Comece com 2 bolas pretas e 3 brancas.',
      o: [],
      e: 'O número de bolas pretas diminui em duas ou fica igual. Com um total inicial par de pretas, termina uma branca. Com um total ímpar, termina uma preta.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha duas bolas: cores iguais voltam como uma branca; cores diferentes voltam como uma preta. Preveja a cor da última bola. Comece com 3 bolas pretas e 2 brancas.',
      o: [],
      e: 'O número de bolas pretas diminui em duas ou fica igual. Com um total inicial par de pretas, termina uma branca. Com um total ímpar, termina uma preta.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois copos distintos e vire ambos. Investigue se é possível deixar todos para baixo. Compare a quantidade para cima e sua paridade. São 6 copos: 2 para cima e 4 para baixo.',
      o: [],
      e: 'Há dois copos para cima. Virando esse par, todos ficam para baixo.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois copos distintos e vire ambos. Investigue se é possível deixar todos para baixo. Compare a quantidade para cima e sua paridade. São 6 copos: 3 para cima e 3 para baixo.',
      o: [],
      e: 'Há três copos para cima. Uma jogada muda essa quantidade em −2, 0 ou 2. Um total ímpar nunca chega a zero.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 5,
      j: 3,
      t: '5',
      kind: 'numeric',
      q: 'Uma rã pula sobre pontos numerados de 1 a 100 em linha, sempre para um ponto a 2 ou 4 casas de distância. Começando no 1, quantos dos pontos pares ela consegue visitar?',
      o: [],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 5,
      j: 4,
      t: '5',
      kind: 'choice',
      q: 'Qual afirmação é uma prova correta de que um tabuleiro 5 × 5 não pode ser percorrido por um cavalo passando por cada casa exatamente uma vez e, depois da última, voltando à casa inicial?',
      o: [
        'No 5 × 5, o cavalo não consegue alcançar todas as casas',
        'Cada salto troca a cor, e o ciclo teria 25 casas, número ímpar',
        'Do canto, o cavalo tem só 2 saltos possíveis',
      ],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 53,
      j: 0,
      t: 'paridade',
      kind: 'justification',
      rubric: [
        'Apresenta uma obstrução geral.',
        'Relaciona cada dominó a duas casas ou às cores.',
        'Conclui impossibilidade sem depender de tentativas.',
      ],
      q: 'Um tabuleiro 5×5 alterna duas cores e tem os quatro cantos da mesma cor. Pode ser coberto por dominós 1×2 sem cortar nem sobrepor? Apresente uma razão geral.',
      o: [],
      e: 'Não. Há 25 casas, número ímpar, e cada dominó cobre duas. Também há 13 casas de uma cor e 12 da outra, enquanto cada dominó cobre uma de cada.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Mova e gire a peça de três casas em forma de L sobre uma pintura de xadrez. Quantas cores diferentes ela cobre? Registre também quantas casas de cada cor aparecem. Testar posições ajuda a formular a ideia; explique pela vizinhança por que ela vale em todas as posições.',
      o: [],
      lab: {
        cells: [
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 1,
        shape: 'triangulo',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 4 },
        ],
        pieceRow: 0,
        pieceColumn: 1,
        pieceTurn: 0,
        tilingPower: 2,
        missingRow: 0,
        missingColumn: 0,
        tilingStep: 0,
      },
      label: 'Número de cores diferentes cobertas',
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Mova e gire a peça de três casas em forma de L sobre uma pintura de xadrez. Quantas cores diferentes ela cobre? Registre também quantas casas de cada cor aparecem. Testar posições ajuda a formular a ideia; explique pela vizinhança por que ela vale em todas as posições.',
      o: [],
      lab: {
        cells: [
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 2,
        shape: 'pentagono',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 5 },
        ],
        pieceRow: 1,
        pieceColumn: 1,
        pieceTurn: 1,
        tilingPower: 3,
        missingRow: 1,
        missingColumn: 1,
        tilingStep: 0,
      },
      label: 'Número de cores diferentes cobertas',
      transfer: true,
    },
    {
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      rubric: [
        'Nomear a propriedade preservada',
        'Conferir cada operação permitida',
        'Comparar a propriedade do alvo',
      ],
      q: 'Organize um argumento de impossibilidade. Diferencie uma propriedade preservada de uma lista de tentativas que falharam. Partindo de 2 e somando ou subtraindo 2 a cada passo, é impossível chegar a 7.',
      o: [],
      e: 'O início é par. Somar ou subtrair dois preserva essa paridade em todos os passos. O alvo é ímpar, por isso não pode ser alcançado.',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      rubric: [
        'Nomear a propriedade preservada',
        'Conferir cada operação permitida',
        'Comparar a propriedade do alvo',
      ],
      q: 'Organize um argumento de impossibilidade. Diferencie uma propriedade preservada de uma lista de tentativas que falharam. Partindo de 4 e somando ou subtraindo 2 a cada passo, é impossível chegar a 9.',
      o: [],
      e: 'O início é par. Somar ou subtrair dois preserva essa paridade em todos os passos. O alvo é ímpar, por isso não pode ser alcançado.',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 5,
      j: 6,
      t: '5',
      kind: 'choice',
      q: 'Em uma pilha de 21 palitos, dois jogadores alternam retirando 1, 2 ou 3 palitos, e vence quem tira o último. Para garantir a vitória, um jogador deve sempre deixar para o adversário uma quantidade que seja múltiplo de:',
      o: ['5', '4', '3'],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois números e substitua-os pela soma. Investigue o que não muda e preveja o último número. Comece com 1, 2, 3 e 4.',
      o: [],
      e: 'Apagar a e b retira a + b do total. Escrever a soma devolve exatamente essa quantidade. O valor final é 10.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha dois números e substitua-os pela soma. Investigue o que não muda e preveja o último número. Comece com 2, 3, 4 e 5.',
      o: [],
      e: 'A mesma operação conserva a soma de 2, 3, 4 e 5. O valor final é 14.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 84,
      j: 0,
      t: 'invariante',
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
      limit: 4000,
    },
    {
      i: 5,
      j: 2,
      t: '5',
      kind: 'choice',
      q: 'Um número escrito com os algarismos 1, 2, 3, 4, 5 e 6 em alguma ordem é somado com o número escrito com os mesmos algarismos em outra ordem. A soma pode ser 999.999?',
      o: [
        'Sim: basta cada coluna somar 9, como 3 + 6 e 4 + 5',
        'Sim, por exemplo 123.456 + 876.543',
        'Não: a soma dos dois deixa resto 6 na divisão por 9',
      ],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Substitua dois números pelo valor absoluto de sua diferença. Investigue a paridade do número final, sem confundir isso com preservar a soma exata. Comece com 1, 2, 3 e 4.',
      o: [],
      e: 'Substituir a e b por sua diferença absoluta reduz a soma em duas vezes o menor dos dois. A soma inicial é par e o resultado final também.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Substitua dois números pelo valor absoluto de sua diferença. Investigue a paridade do número final, sem confundir isso com preservar a soma exata. Comece com 2, 3, 4 e 5.',
      o: [],
      e: 'Substituir a e b por sua diferença absoluta reduz a soma em duas vezes o menor dos dois. A soma inicial é par e o resultado final também.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 5,
      j: 5,
      t: '5',
      kind: 'numeric',
      q: 'Escrevem-se os números de 1 a 2.025 em uma lousa. A cada passo, apagam-se dois e escreve-se o valor absoluto da diferença entre eles (zero, se forem iguais). Qual é a paridade do último número? Responda 0 para par e 1 para ímpar.',
      o: [],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 5,
      j: 9,
      t: '5',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a quantidade que se mantém em cada passo do processo.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Mostre que a soma dos números de 1 a 2.025 é ímpar e explique por que isso decide a paridade do número final no jogo de apagar dois e escrever a diferença.',
      o: [],
      e: 'A soma é 2.025 × 2.026 ÷ 2 = 2.025 × 1.013, produto de dois ímpares, portanto ímpar. Trocar dois números pela diferença muda a soma em 2 vezes o menor deles, um número par, então a paridade da soma nunca muda. O último número tem a mesma paridade da soma inicial: ímpar.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha duas cores diferentes que ainda tenham camaleões. Um de cada cor passa para a terceira cor. Investigue a possibilidade de terminar com uma só cor. Há 2 camaleões vermelhos, 3 verdes e 4 azuis.',
      o: [],
      e: 'As diferenças entre as contagens só variam por múltiplos de 3. Para (2, 3, 4), os restos são distintos. Com nove camaleões de uma cor, as diferenças seriam múltiplas de 3. É impossível.',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      rubric: [
        'Descrever a operação permitida',
        'Provar que cada tipo de operação preserva a propriedade',
        'Relacionar o estado inicial ao alvo',
        'Distinguir condição necessária de condição suficiente',
      ],
      q: 'Escolha duas cores diferentes que ainda tenham camaleões. Um de cada cor passa para a terceira cor. Investigue a possibilidade de terminar com uma só cor. Há 2 camaleões vermelhos, 2 verdes e 5 azuis.',
      o: [],
      e: 'Em (2, 2, 5), escolha as duas primeiras cores duas vezes. As quantidades passam por (1, 1, 7) e chegam a (0, 0, 9).',
      lab: { actions: [], selected: [] },
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 5,
      j: 1,
      t: '5',
      kind: 'numeric',
      q: 'Em uma ilha há 13 camaleões vermelhos, 15 verdes e 17 azuis. Quando dois de cores diferentes se encontram, ambos mudam para a terceira cor. Se todos ficarem da mesma cor, quantos camaleões haverá ao todo? Responda 0 se isso for impossível.',
      o: [],
      hint: 'Retome a ideia da missão. Um argumento bem escrito nomeia o invariante, mostra que ele não muda em cada passo e compara o início com o fim.',
    },
    {
      i: 5,
      j: 8,
      t: '5',
      kind: 'ordering',
      q: 'No quadro estão 1, 2, 3, 4 e 5. Cada jogada troca dois números pela diferença deles. O último número pode ser 0? Ponha os passos em ordem.',
      o: [],
      hint: 'A resposta vem depois de saber o que não muda.',
      order: [
        { label: 'Responder: o último número é ímpar, então não pode ser 0' },
        { label: 'Ver que cada jogada tira dessa soma uma quantidade par' },
        { label: 'Concluir que a soma continua ímpar até o fim' },
        { label: 'Somar os números do quadro: 15, que é ímpar' },
      ],
    },
    {
      i: 108,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 42 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 42, 43, 44, 45, 46, 47 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 42 e 45. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
      pede: [
        {
          l: 'A outra posição',
          v: '45',
          d: 'O bloco tem 3 símbolos. De quantas em quantas posições o símbolo volta?',
          e: [['42', 'Essa é a posição do enunciado. Procure a outra.']],
        },
      ],
    },
    {
      i: 109,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 43 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 43, 44, 45, 46, 47, 48 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 43 e 46. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
      pede: [
        {
          l: 'A outra posição',
          v: '46',
          d: 'O bloco tem 3 símbolos. De quantas em quantas posições o símbolo volta?',
          e: [['43', 'Essa é a posição do enunciado. Procure a outra.']],
        },
      ],
    },
    {
      i: 110,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 44 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 44, 45, 46, 47, 48, 49 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 44 e 47. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
      pede: [
        {
          l: 'A outra posição',
          v: '47',
          d: 'O bloco tem 3 símbolos. De quantas em quantas posições o símbolo volta?',
          e: [['44', 'Essa é a posição do enunciado. Procure a outra.']],
        },
      ],
    },
    {
      i: 111,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Usa o período declarado.',
        'Identifica as duas posições.',
        'Justifica pela diferença ou pelos restos.',
      ],
      q: 'A posição 45 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 45, 46, 47, 48, 49, 50 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 45 e 48. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
      pede: [
        {
          l: 'A outra posição',
          v: '48',
          d: 'O bloco tem 3 símbolos. De quantas em quantas posições o símbolo volta?',
          e: [['45', 'Essa é a posição do enunciado. Procure a outra.']],
        },
      ],
    },
    {
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Calcule o resto de n elevado ao expoente indicado, usando o módulo escolhido. Acompanhe os restos das potências; não é necessário calcular uma potência enorme. Módulo 10 revela o algarismo das unidades.',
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
      label: 'Sua resposta',
    },
    {
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Calcule o resto de n elevado ao expoente indicado, usando o módulo escolhido. Acompanhe os restos das potências; não é necessário calcular uma potência enorme. Módulo 10 revela o algarismo das unidades.',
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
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
      label: 'Sua resposta',
    },
    {
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Encontre o menor inteiro não negativo que deixa os dois restos indicados. Se as condições forem incompatíveis, escreva “nenhum”. O padrão se repete a cada MMC dos divisores.',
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
      label: 'Sua resposta',
    },
    {
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Encontre o menor inteiro não negativo que deixa os dois restos indicados. Se as condições forem incompatíveis, escreva “nenhum”. O padrão se repete a cada MMC dos divisores.',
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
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
      label: 'Sua resposta',
    },
    {
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Um processo começa em n e permite somar ou subtrair exatamente o passo escolhido, qualquer número inteiro de vezes. É possível chegar ao alvo indicado em “outro número”? Responda “sim” ou “não” e explique o resto que se conserva. A sequência de exemplos ajuda a investigar, mas não substitui o argumento geral.',
      o: ['sim', 'não'],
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 127,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 4 deixou resto 4. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 128,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 5 deixou resto 5. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 129,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 6 deixou resto 6. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 130,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Relaciona resto e divisor.',
        'Corrige o quociente.',
        'Confere a identidade da divisão.',
      ],
      q: 'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 136,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'justification',
      rubric: ['Obtém quociente e resto.', 'Interpreta o resto.', 'Justifica o veículo adicional.'],
      q: 'Há 1234 passageiros e cada veículo tem sete lugares. Por que usar o quociente inteiro da divisão não basta para decidir a quantidade de veículos?',
      o: [],
      e: '1234=7×176+2. Cento e setenta e seis veículos deixam duas pessoas sem lugar; são necessários 177 para transportar todos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 1,
      j: 6,
      t: '1',
      kind: 'choice',
      q: 'Quantos divisores positivos tem o número 72?',
      o: ['8', '12', '9'],
      hint: 'Retome a ideia da missão. Nos problemas maiores, decida primeiro se a ordem importa, depois se há casos ou restrições.',
    },
    {
      i: 50,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 12 e 18 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '6 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Pedaço em cm',
          v: '6',
          d: 'Procure um número que divida as duas medidas sem sobra.',
          e: [
            ['1', '1 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['2', '2 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['3', '3 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['12', '12 cm não corta a tira de 18 cm sem sobra.'],
          ],
        },
      ],
    },
    {
      i: 51,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 18 e 27 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '9 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Pedaço em cm',
          v: '9',
          d: 'Procure um número que divida as duas medidas sem sobra.',
          e: [
            ['1', '1 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['3', '3 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['18', '18 cm não corta a tira de 27 cm sem sobra.'],
          ],
        },
      ],
    },
    {
      i: 52,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 24 e 36 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '12 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Pedaço em cm',
          v: '12',
          d: 'Procure um número que divida as duas medidas sem sobra.',
          e: [
            ['1', '1 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['2', '2 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['3', '3 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['4', '4 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['6', '6 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['24', '24 cm não corta a tira de 36 cm sem sobra.'],
          ],
        },
      ],
    },
    {
      i: 49,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Traduz ausência de sobra em divisibilidade.',
        'Calcula o MDC.',
        'Justifica maximalidade.',
      ],
      q: 'Você tem tiras de 36 e 54 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '18 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        {
          l: 'Pedaço em cm',
          v: '18',
          d: 'Procure um número que divida as duas medidas sem sobra.',
          e: [
            ['1', '1 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['2', '2 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['3', '3 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['6', '6 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['9', '9 cm serve nas duas tiras, mas existe um pedaço maior.'],
            ['36', '36 cm não corta a tira de 54 cm sem sobra.'],
          ],
        },
      ],
    },
    {
      i: 92,
      j: 0,
      t: 'algoritmos',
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
      limit: 4000,
    },
    {
      i: 131,
      j: 0,
      t: 'medidas-unidades',
      kind: 'justification',
      rubric: [
        'Mantém a mesma fita.',
        'Relaciona as duas contagens.',
        'Distingue grandeza e unidade.',
      ],
      q: 'Uma fita medida em blocos pequenos tem medida 12. A mesma fita mede 6 blocos grandes. O que se pode concluir sobre as unidades, se não há espaços nem sobreposição?',
      o: [],
      e: 'Um bloco grande equivale a dois pequenos. O comprimento é o mesmo; a quantidade de unidades varia inversamente com o tamanho de cada unidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 132,
      j: 0,
      t: 'calendario',
      kind: 'justification',
      rubric: [
        'Lista ou representa as datas.',
        'Distingue intervalos de pontos.',
        'Responde à duração solicitada.',
      ],
      q: 'De 28 de abril a 3 de maio passaram cinco dias, mas alguém contou seis datas. Como as duas contagens podem ser explicadas?',
      o: [],
      e: 'Há cinco intervalos de um dia. Contando ambas as datas extremas, aparecem seis datas. A duração não conta a partida como um dia já transcorrido.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 134,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'justification',
      rubric: [
        'Relaciona as unidades das duas ordens.',
        'Mostra equivalência de cem unidades.',
        'Distingue valor e forma de registrar.',
      ],
      q: 'Ao trocar uma centena por dez dezenas durante uma subtração, o número muda de valor? Justifique.',
      o: [],
      e: 'Não. Uma centena e dez dezenas representam cem unidades; a decomposição muda, mas o total é conservado.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 135,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'justification',
      rubric: [
        'Decompõe catorze em dez e quatro.',
        'Evita repetição ou omissão.',
        'Relaciona a representação à conta.',
      ],
      q: 'Explique por que 26×14 pode ser calculado como 26×10+26×4. Use grupos ou um desenho.',
      o: [],
      e: 'Os catorze grupos se separam em dez e quatro, sem faltar nem repetir grupo. A distributividade conserva o total: 260+104=364.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 100,
      j: 0,
      t: 'igualdade',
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
      limit: 4000,
      pede: [
        {
          l: 'Na menor',
          v: '2',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['6', '6 é a quantidade da maior.']],
        },
        {
          l: 'Na maior',
          v: '6',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['4', '4 é o que cada uma tem depois da troca.']],
        },
      ],
    },
    {
      i: 101,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Representa a razão inicial.',
        'Considera perda e ganho na transferência.',
        'Confere os dois totais finais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 3 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 3; na maior, 9. Se a menor é x, 3x−3=x+3, então x=3.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      limit: 4000,
      pede: [
        {
          l: 'Na menor',
          v: '3',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['9', '9 é a quantidade da maior.']],
        },
        {
          l: 'Na maior',
          v: '9',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['6', '6 é o que cada uma tem depois da troca.']],
        },
      ],
    },
    {
      i: 102,
      j: 0,
      t: 'igualdade',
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
      limit: 4000,
      pede: [
        {
          l: 'Na menor',
          v: '4',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['12', '12 é a quantidade da maior.']],
        },
        {
          l: 'Na maior',
          v: '12',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['8', '8 é o que cada uma tem depois da troca.']],
        },
      ],
    },
    {
      i: 99,
      j: 0,
      t: 'igualdade',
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
      limit: 4000,
      pede: [
        {
          l: 'Na menor',
          v: '6',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['18', '18 é a quantidade da maior.']],
        },
        {
          l: 'Na maior',
          v: '18',
          d: 'Se a menor tem x, a maior tem 3x. Depois da troca, as duas ficam iguais.',
          e: [['12', '12 é o que cada uma tem depois da troca.']],
        },
      ],
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Um tanque tem 3/5 da capacidade ocupados. Colocando mais 120 litros, fica com 4/5. Qual é a capacidade do tanque?',
      o: ['480 litros', '600 litros', '360 litros'],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'Em um clube, 2/3 dos sócios são mulheres. Se saíssem 10 mulheres, elas passariam a ser metade dos sócios restantes. Quantos sócios há hoje?',
      o: ['30', '60', '45'],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 105,
      j: 0,
      t: 'fracoes',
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
      limit: 4000,
      pede: [
        {
          l: 'Sobra de A',
          v: '8',
          d: 'A segunda parte sai só do que restou.',
          e: [
            ['12', '12 é a sobra depois da metade. Falta tirar um terço dela.'],
            ['4', 'A usa um terço do restante, e não um terço do total.'],
          ],
        },
        {
          l: 'Sobra de B',
          v: '8',
          d: 'A segunda parte sai só do que restou.',
          e: [['16', '16 é a sobra depois do terço. Falta tirar metade dela.']],
        },
      ],
    },
    {
      i: 106,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Atualiza a base em cada etapa.',
        'Calcula ou representa as duas sobras.',
        'Explica por que os fatores produzem a mesma proporção.',
      ],
      q: 'Duas pessoas usam uma coleção de 36 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 12. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      limit: 4000,
      pede: [
        {
          l: 'Sobra de A',
          v: '12',
          d: 'A segunda parte sai só do que restou.',
          e: [
            ['18', '18 é a sobra depois da metade. Falta tirar um terço dela.'],
            ['6', 'A usa um terço do restante, e não um terço do total.'],
          ],
        },
        {
          l: 'Sobra de B',
          v: '12',
          d: 'A segunda parte sai só do que restou.',
          e: [['24', '24 é a sobra depois do terço. Falta tirar metade dela.']],
        },
      ],
    },
    {
      i: 107,
      j: 0,
      t: 'fracoes',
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
      limit: 4000,
      pede: [
        {
          l: 'Sobra de A',
          v: '16',
          d: 'A segunda parte sai só do que restou.',
          e: [
            ['24', '24 é a sobra depois da metade. Falta tirar um terço dela.'],
            ['8', 'A usa um terço do restante, e não um terço do total.'],
          ],
        },
        {
          l: 'Sobra de B',
          v: '16',
          d: 'A segunda parte sai só do que restou.',
          e: [['32', '32 é a sobra depois do terço. Falta tirar metade dela.']],
        },
      ],
    },
    {
      i: 104,
      j: 0,
      t: 'fracoes',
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
      limit: 4000,
      pede: [
        {
          l: 'Sobra de A',
          v: '24',
          d: 'A segunda parte sai só do que restou.',
          e: [
            ['36', '36 é a sobra depois da metade. Falta tirar um terço dela.'],
            ['12', 'A usa um terço do restante, e não um terço do total.'],
          ],
        },
        {
          l: 'Sobra de B',
          v: '24',
          d: 'A segunda parte sai só do que restou.',
          e: [['48', '48 é a sobra depois do terço. Falta tirar metade dela.']],
        },
      ],
    },
    {
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Um número de dois algarismos tem soma dos algarismos 11 e, trocando os algarismos de lugar, aumenta 27. Qual é o número?',
      o: [],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Uma torneira enche um tanque em 6 horas e outra em 3 horas. Juntas, em quantas horas enchem o tanque?',
      o: [],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'A diferença entre um número e sua terça parte é 18. Qual é o número?',
      o: [],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Para quais valores de k a equação 2x + k = 2x + 6 tem solução?',
      o: [
        'Só para k = 6, e então qualquer x serve',
        'Para nenhum valor de k',
        'Para qualquer k, com x = 3',
      ],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'Em uma balança, 3 maçãs iguais equilibram 1 pera e 60 g; 1 maçã e 1 pera equilibram 180 g. Quanto pesa uma maçã, em gramas?',
      o: [],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Um trem de 200 m atravessa um túnel de 1.000 m em 60 segundos, da entrada da frente à saída do fim. Qual é a velocidade do trem, em m/s?',
      o: ['20', '16,7', '60'],
      hint: 'Retome a ideia da missão. Uma equação bem montada também prova: se a igualdade só vale para um valor, esse valor é a única resposta.',
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Um serviço cobra a por viagem mais uma taxa b; o outro cobra c por viagem mais uma taxa d. Para que quantidade x os custos ficam iguais? Discuta se a resposta faz sentido no contexto (viagens inteiras e não negativas).',
      o: [],
      lab: {
        a: 2,
        b: 3,
        c: 0,
        d: 11,
        e: 2,
        f: 10,
        p: 4,
        q: 6,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Sua resposta',
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Um serviço cobra a por viagem mais uma taxa b; o outro cobra c por viagem mais uma taxa d. Para que quantidade x os custos ficam iguais? Discuta se a resposta faz sentido no contexto (viagens inteiras e não negativas).',
      o: [],
      lab: {
        a: 3,
        b: 4,
        c: 0,
        d: 19,
        e: 2,
        f: 14,
        p: 5,
        q: 7,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Um serviço cobra a por viagem mais uma taxa b; o outro cobra c por viagem mais uma taxa d. Para que quantidade x os custos ficam iguais? Discuta se a resposta faz sentido no contexto (viagens inteiras e não negativas).',
      o: [],
      lab: {
        a: 2,
        b: 3,
        c: 0,
        d: 11,
        e: 2,
        f: 10,
        p: 4,
        q: 6,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Sua resposta',
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Um serviço cobra a por viagem mais uma taxa b; o outro cobra c por viagem mais uma taxa d. Para que quantidade x os custos ficam iguais? Discuta se a resposta faz sentido no contexto (viagens inteiras e não negativas).',
      o: [],
      lab: {
        a: 3,
        b: 4,
        c: 0,
        d: 19,
        e: 2,
        f: 14,
        p: 5,
        q: 7,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 3,
      j: 8,
      t: '3',
      kind: 'ordering',
      q: 'Resolva y = 2x − 1 e 3x + y = 14. Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Juntar os x e somar 1 aos dois lados: 5x = 15' },
        { label: 'Usar esse x para achar y: 2 × 3 − 1 = 5' },
        { label: 'Pôr 2x − 1 no lugar de y: 3x + 2x − 1 = 14' },
        { label: 'Dividir por 5: x = 3' },
      ],
    },
    {
      i: 3,
      j: 9,
      t: '3',
      kind: 'justification',
      rubric: [
        'Dei um exemplo de sistema com uma solução.',
        'Dei um exemplo sem solução.',
        'Dei um exemplo com infinitas soluções.',
      ],
      q: 'Mostre como decidir se um sistema de duas equações tem uma solução, nenhuma ou infinitas, com um exemplo de cada caso.',
      o: [],
      e: 'Uma solução: x + y = 5 e x − y = 1 dão x = 3, y = 2. Nenhuma: x + y = 5 e x + y = 7 pedem que a mesma soma valha dois números diferentes. Infinitas: x + y = 5 e 2x + 2y = 10 são a mesma condição escrita duas vezes, então todo par que soma 5 serve.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 91,
      j: 0,
      t: 'sistemas',
      kind: 'justification',
      rubric: [
        'Reconhece equações dependentes.',
        'Justifica a contradição do segundo.',
        'Especifica o domínio real.',
      ],
      q: 'O sistema x+y=4 e 2x+2y=8 tem uma única solução real? E x+y=4 junto de 2x+2y=9? Justifique.',
      o: [],
      e: 'O primeiro descreve duas vezes a mesma reta e tem infinitas soluções reais. No segundo, dobrar a primeira condição dá soma 8, incompatível com 9: não há solução.',
      hint: 'Confira o mesmo par de valores nas duas condições.',
      limit: 4000,
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'justification',
      rubric: [
        'Truque descrito e testado com três números (0–2)',
        'Expressão algébrica correta para cada passo (0–3)',
        'Explicação de como recuperar x e discussão de casos de falha (0–2)',
        'Texto que outra pessoa consegue seguir e repetir (0–1)',
      ],
      q: 'Invente um truque. Escolha um número, faça algumas operações e descubra como recuperar o número inicial a partir do resultado. Depois explique por que o truque sempre funciona.\n\nEscreva o truque passo a passo e teste com três números diferentes.',
      o: [],
      e: 'Meu truque é dobrar e somar 3. As entradas 1, 3 e 8 produzem 5, 9 e 19.',
      limit: 4000,
    },
    {
      i: 8,
      j: 1,
      t: '8',
      kind: 'justification',
      rubric: [
        'Truque descrito e testado com três números (0–2)',
        'Expressão algébrica correta para cada passo (0–3)',
        'Explicação de como recuperar x e discussão de casos de falha (0–2)',
        'Texto que outra pessoa consegue seguir e repetir (0–1)',
      ],
      q: 'Invente um truque. Escolha um número, faça algumas operações e descubra como recuperar o número inicial a partir do resultado. Depois explique por que o truque sempre funciona.\n\nChame o número pensado de x e escreva a expressão que cada passo produz, até o resultado final.',
      o: [],
      e: 'Se começo com x, obtenho 2x. Depois da soma, o resultado é 2x + 3.',
      limit: 4000,
    },
    {
      i: 8,
      j: 2,
      t: '8',
      kind: 'justification',
      rubric: [
        'Truque descrito e testado com três números (0–2)',
        'Expressão algébrica correta para cada passo (0–3)',
        'Explicação de como recuperar x e discussão de casos de falha (0–2)',
        'Texto que outra pessoa consegue seguir e repetir (0–1)',
      ],
      q: 'Invente um truque. Escolha um número, faça algumas operações e descubra como recuperar o número inicial a partir do resultado. Depois explique por que o truque sempre funciona.\n\nMostre, com a expressão, como recuperar x a partir do resultado e diga se existe algum número para o qual o truque falha.',
      o: [],
      e: 'Do resultado y, subtraio 3 e divido por 2. Recupero x para qualquer número real porque o divisor nunca é zero.',
      limit: 4000,
    },
    {
      i: 59,
      j: 0,
      t: 'equacao',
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
      limit: 4000,
      pede: [
        { l: 'Uma solução', v: '2', d: 'Qual outro número, vezes ele mesmo, também dá 4?' },
        { l: 'Outra solução', v: '-2', d: 'Qual outro número, vezes ele mesmo, também dá 4?' },
      ],
      solto: true,
    },
    {
      i: 60,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontra as duas raízes.',
        'Confere ambas na equação.',
        'Distingue solução algébrica e restrição contextual.',
      ],
      q: 'Uma pessoa escreve x²=9 e conclui que x=3. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 3 e −3. Se x representa comprimento positivo, só 3 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      limit: 4000,
      pede: [
        { l: 'Uma solução', v: '3', d: 'Qual outro número, vezes ele mesmo, também dá 9?' },
        { l: 'Outra solução', v: '-3', d: 'Qual outro número, vezes ele mesmo, também dá 9?' },
      ],
      solto: true,
    },
    {
      i: 61,
      j: 0,
      t: 'equacao',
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
      limit: 4000,
      pede: [
        { l: 'Uma solução', v: '4', d: 'Qual outro número, vezes ele mesmo, também dá 16?' },
        { l: 'Outra solução', v: '-4', d: 'Qual outro número, vezes ele mesmo, também dá 16?' },
      ],
      solto: true,
    },
    {
      i: 58,
      j: 0,
      t: 'equacao',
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
      limit: 4000,
      pede: [
        { l: 'Uma solução', v: '6', d: 'Qual outro número, vezes ele mesmo, também dá 36?' },
        { l: 'Outra solução', v: '-6', d: 'Qual outro número, vezes ele mesmo, também dá 36?' },
      ],
      solto: true,
    },
    {
      i: 63,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Mostrei com uma conta que o resultado está errado.',
        'Achei no desenho os dois retângulos que faltavam.',
        'Disse que a raiz da soma não é a soma das raízes.',
      ],
      q: 'Uma pessoa calculou √(4 + 25) = 2 + 5 = 7. Mostre com uma conta que está errado e, no desenho, o que ela esqueceu.',
      o: [],
      e: '4 + 25 = 29, e 7 × 7 = 49. A raiz de 29 é perto de 5,4. No quadrado de lado 7 ainda há dois retângulos de 2 × 5, que ela esqueceu.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 64,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Mostrei com uma conta que o resultado está errado.',
        'Achei no desenho os dois retângulos que faltavam.',
        'Disse que a raiz da soma não é a soma das raízes.',
      ],
      q: 'Uma pessoa calculou √(9 + 36) = 3 + 6 = 9. Mostre com uma conta que está errado e, no desenho, o que ela esqueceu.',
      o: [],
      e: '9 + 36 = 45, e 9 × 9 = 81. A raiz de 45 é perto de 6,7. No quadrado de lado 9 ainda há dois retângulos de 3 × 6, que ela esqueceu.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 65,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Mostrei com uma conta que o resultado está errado.',
        'Achei no desenho os dois retângulos que faltavam.',
        'Disse que a raiz da soma não é a soma das raízes.',
      ],
      q: 'Uma pessoa calculou √(16 + 9) = 4 + 3 = 7. Mostre com uma conta que está errado e, no desenho, o que ela esqueceu.',
      o: [],
      e: '16 + 9 = 25, e 7 × 7 = 49. A raiz de 25 é 5. No quadrado de lado 7 ainda há dois retângulos de 4 × 3, que ela esqueceu.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 62,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Mostrei com uma conta que o resultado está errado.',
        'Achei no desenho os dois retângulos que faltavam.',
        'Disse que a raiz da soma não é a soma das raízes.',
      ],
      q: 'Uma pessoa calculou √(36 + 16) = 6 + 4 = 10. Mostre com uma conta que está errado e, no desenho, o que ela esqueceu.',
      o: [],
      e: '36 + 16 = 52, e 10 × 10 = 100. A raiz de 52 é perto de 7,2. No quadrado de lado 10 ainda há dois retângulos de 6 × 4, que ela esqueceu.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 67,
      j: 0,
      t: 'pitagoras',
      kind: 'justification',
      rubric: [
        'Achei o maior lado de cada trio.',
        'Comparei a soma dos dois quadrados menores com o quadrado maior.',
        'Usei a conta, e não a aparência do desenho.',
      ],
      q: 'Quais destes trios de lados formam um triângulo retângulo: 5, 7 e 9; 6, 8 e 10; 9, 12 e 15? Como a conta mostra?',
      o: [],
      e: '5² + 7² = 74 e 9² = 81: não forma. 6² + 8² = 100 e 10² = 100: forma. 9² + 12² = 225 e 15² = 225: forma. Se as duas contas são iguais, o maior lado fica em frente a um ângulo reto.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 72,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−2)²+5? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 5, em x=2, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
      pede: [
        {
          l: 'Menor valor',
          v: '5',
          d: 'O quadrado nunca fica abaixo de 0. Quanto vale a expressão quando ele é 0?',
          e: [['0', 'O quadrado chega a 0, mas ainda falta somar 5.']],
        },
        {
          l: 'Valor de x',
          v: '2',
          d: 'Que x deixa o parêntese igual a 0?',
          e: [['-2', 'Com x = −2, o parêntese vale −4, e não 0.']],
        },
      ],
    },
    {
      i: 73,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−3)²+6? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 6, em x=3, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
      pede: [
        {
          l: 'Menor valor',
          v: '6',
          d: 'O quadrado nunca fica abaixo de 0. Quanto vale a expressão quando ele é 0?',
          e: [['0', 'O quadrado chega a 0, mas ainda falta somar 6.']],
        },
        {
          l: 'Valor de x',
          v: '3',
          d: 'Que x deixa o parêntese igual a 0?',
          e: [['-3', 'Com x = −3, o parêntese vale −6, e não 0.']],
        },
      ],
    },
    {
      i: 74,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−4)²+3? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 3, em x=4, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
      pede: [
        {
          l: 'Menor valor',
          v: '3',
          d: 'O quadrado nunca fica abaixo de 0. Quanto vale a expressão quando ele é 0?',
          e: [['0', 'O quadrado chega a 0, mas ainda falta somar 3.']],
        },
        {
          l: 'Valor de x',
          v: '4',
          d: 'Que x deixa o parêntese igual a 0?',
          e: [['-4', 'Com x = −4, o parêntese vale −8, e não 0.']],
        },
      ],
    },
    {
      i: 71,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usa não negatividade do quadrado.',
        'Exibe o ponto que atinge o limite.',
        'Informa valor mínimo e entrada.',
      ],
      q: 'Para x real, qual é o menor valor de (x−6)²+4? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 4, em x=6, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      limit: 4000,
      pede: [
        {
          l: 'Menor valor',
          v: '4',
          d: 'O quadrado nunca fica abaixo de 0. Quanto vale a expressão quando ele é 0?',
          e: [['0', 'O quadrado chega a 0, mas ainda falta somar 4.']],
        },
        {
          l: 'Valor de x',
          v: '6',
          d: 'Que x deixa o parêntese igual a 0?',
          e: [['-6', 'Com x = −6, o parêntese vale −12, e não 0.']],
        },
      ],
    },
    {
      i: 76,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−7x+10. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 2)(x − 5). As raízes são 2 e 5. Soma: 2 + 5 = 7. Produto: 2 × 5 = 10. São os números que aparecem em P(x).',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        { l: 'Uma raiz', v: '2', d: 'Procure dois números com soma 7 e produto 10.' },
        { l: 'Outra raiz', v: '5', d: 'Procure dois números com soma 7 e produto 10.' },
      ],
      solto: true,
    },
    {
      i: 77,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−9x+18. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 3)(x − 6). As raízes são 3 e 6. Soma: 3 + 6 = 9. Produto: 3 × 6 = 18. São os números que aparecem em P(x).',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        { l: 'Uma raiz', v: '3', d: 'Procure dois números com soma 9 e produto 18.' },
        { l: 'Outra raiz', v: '6', d: 'Procure dois números com soma 9 e produto 18.' },
      ],
      solto: true,
    },
    {
      i: 78,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−7x+12. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 4)(x − 3). As raízes são 4 e 3. Soma: 4 + 3 = 7. Produto: 4 × 3 = 12. São os números que aparecem em P(x).',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        { l: 'Uma raiz', v: '4', d: 'Procure dois números com soma 7 e produto 12.' },
        { l: 'Outra raiz', v: '3', d: 'Procure dois números com soma 7 e produto 12.' },
      ],
      solto: true,
    },
    {
      i: 75,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Apresenta produto equivalente.',
        'Encontra as raízes.',
        'Confere coeficientes por expansão ou soma e produto.',
      ],
      q: 'P(x)=x²−10x+24. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 6)(x − 4). As raízes são 6 e 4. Soma: 6 + 4 = 10. Produto: 6 × 4 = 24. São os números que aparecem em P(x).',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
      pede: [
        { l: 'Uma raiz', v: '6', d: 'Procure dois números com soma 10 e produto 24.' },
        { l: 'Outra raiz', v: '4', d: 'Procure dois números com soma 10 e produto 24.' },
      ],
      solto: true,
    },
    {
      i: 133,
      j: 0,
      t: 'extremos',
      kind: 'justification',
      rubric: [
        'Distingue exemplo de prova do mínimo.',
        'Esgota os pares ou prova limite.',
        'Mantém o domínio de lados inteiros.',
      ],
      q: 'Encontrar uma montagem de perímetro 14 com doze quadradinhos prova que 14 é o menor perímetro de um retângulo de lados inteiros? O que falta conferir?',
      o: [],
      e: 'É preciso examinar todos os pares de fatores de doze ou provar um limite. Os pares 1×12, 2×6, 3×4 esgotam os retângulos, com perímetros 26,16,14.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'choice',
      q: 'R$ 350 serão divididos entre duas pessoas na razão 2 : 5. Quanto recebe quem tem a parte maior?',
      o: ['R$ 100', 'R$ 250', 'R$ 175'],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 1,
      t: '14',
      kind: 'numeric',
      q: '6 operários fazem 300 peças em 5 dias. Quantas peças fazem 9 operários em 4 dias, no mesmo ritmo?',
      o: [],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 2,
      t: '14',
      kind: 'choice',
      q: 'Um suco mistura água e polpa na razão 3 : 1. Para fazer 2 litros de suco, quantos mL de polpa são necessários?',
      o: ['1.500 mL', '500 mL', '667 mL'],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 4,
      t: '14',
      kind: 'choice',
      q: 'Três amigos investem R$ 200, R$ 300 e R$ 500 e dividem um lucro de R$ 150 na proporção do que investiram. Quanto recebe quem investiu R$ 300?',
      o: ['R$ 45', 'R$ 50', 'R$ 30'],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 5,
      t: '14',
      kind: 'numeric',
      q: 'Um caminhão consome 20 litros a cada 100 km. Com 45 litros, quantos quilômetros ele percorre?',
      o: [],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 6,
      t: '14',
      kind: 'choice',
      q: '8 máquinas iguais produzem 960 peças em 6 dias. Quantos dias 12 dessas máquinas levam para produzir 1.440 peças?',
      o: ['9 dias', '6 dias', '4 dias'],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 7,
      t: '14',
      kind: 'choice',
      q: 'Uma liga tem cobre e estanho na razão 9 : 1. Quantos gramas de estanho há em 2,5 kg dessa liga?',
      o: ['278 g', '2.250 g', '250 g'],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 14,
      j: 8,
      t: '14',
      kind: 'ordering',
      q: '3 máquinas iguais fazem 120 peças em 4 horas. Quantas peças 5 máquinas fazem em 6 horas? Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Multiplicar por 5 máquinas: 50 peças por hora' },
        { label: 'Repartir essas 40 pelas 4 horas: 10 peças por hora' },
        { label: 'Multiplicar essas 50 por 6 horas: 300 peças' },
        { label: 'Repartir 120 entre as 3 máquinas: 40 peças cada uma' },
      ],
    },
    {
      i: 14,
      j: 9,
      t: '14',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a razão constante entre as grandezas.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Mostre como decidir se duas grandezas são diretamente proporcionais, inversamente proporcionais ou nenhuma das duas, com um exemplo de cada caso.',
      o: [],
      e: 'Direta: dobrar uma dobra a outra, como litros de gasolina e preço pago. Inversa: dobrar uma reduz a outra à metade, como velocidade e tempo de viagem. Nenhuma: idade e altura de uma pessoa, porque não há razão constante entre elas.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'justification',
      rubric: [
        'Mostrei a conta da farinha e a dos ovos.',
        'Usei a mesma multiplicação nos dois ingredientes.',
      ],
      q: 'Uma receita para 4 pessoas usa 200 g de farinha, 2 ovos e fica 30 minutos no forno. Quanto vai para 8 pessoas? E para 6?',
      o: [],
      e: 'Para 8 pessoas, tudo dobra: 400 g e 4 ovos. Para 6, multiplique por 1,5: 300 g e 3 ovos.',
      limit: 4000,
    },
    {
      i: 11,
      j: 1,
      t: '11',
      kind: 'justification',
      rubric: [
        'Disse o que acompanha o número de pessoas.',
        'Disse o que não acompanha e expliquei por quê.',
      ],
      q: 'Uma receita para 4 pessoas usa 200 g de farinha, 2 ovos e fica 30 minutos no forno. Para 8 pessoas, quais dessas quantidades dobram? Quais não dobram? Explique.',
      o: [],
      e: 'A farinha e os ovos dobram: 400 g e 4 ovos. Eles acompanham o número de pessoas. O tempo de forno não acompanha.',
      limit: 4000,
    },
    {
      i: 11,
      j: 2,
      t: '11',
      kind: 'justification',
      rubric: ['Respondi se o tempo dobra ou não.', 'Expliquei do que o tempo de forno depende.'],
      q: 'Uma receita para 4 pessoas usa 200 g de farinha, 2 ovos e fica 30 minutos no forno. Para 8 pessoas, a massa vai em duas fôrmas iguais, assadas juntas. O tempo de forno dobra? Explique.',
      o: [],
      e: 'Não dobra. Cada fôrma continua com a mesma massa e a mesma altura. As duas assam ao mesmo tempo, em perto de 30 minutos.',
      limit: 4000,
    },
    {
      i: 119,
      j: 0,
      t: 'porcentagem',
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
      limit: 4000,
    },
    {
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Compare os preços finais informados nas duas ofertas e as quantidades que realmente serão usadas. Qual compra atende à necessidade pelo menor total com frete e perdas?',
      o: ['Oferta A', 'Oferta B', 'Mesmo custo'],
      lab: {
        kind: 'shop',
        offerA: { priceCents: 1200, amount: 750, freightCents: 400, lossPercent: 10 },
        offerB: { priceCents: 1500, amount: 1000, freightCents: 800, lossPercent: 20 },
        needed: 1600,
        packsA: 1,
        packsB: 1,
        purchases: 3,
      },
      label: 'Oferta mais econômica',
    },
    {
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Compare os preços finais informados nas duas ofertas e as quantidades que realmente serão usadas. Qual compra atende à necessidade pelo menor total com frete e perdas?',
      o: ['Oferta A', 'Oferta B', 'Mesmo custo'],
      lab: {
        kind: 'shop',
        offerA: { priceCents: 1500, amount: 750, freightCents: 400, lossPercent: 10 },
        offerB: { priceCents: 1600, amount: 1000, freightCents: 800, lossPercent: 20 },
        needed: 2200,
        packsA: 1,
        packsB: 1,
        purchases: 4,
      },
      label: 'Oferta mais econômica',
      transfer: true,
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'justification',
      rubric: [
        'Bases identificadas ou apontadas como ausentes nos três casos (0–2)',
        'Conta refeita com base plausível e leitura correta do efeito (0–3)',
        'Reescrita honesta dos anúncios (0–2)',
        'Registro claro, com as fontes anotadas (0–1)',
      ],
      q: 'Colecione três anúncios reais com porcentagens (desconto, aumento, juros ou pesquisa) e descubra, em cada um, qual é a base. Depois reescreva cada anúncio de um jeito que não engane ninguém.\n\nRegistre os três anúncios e identifique a base de cada porcentagem, ou anote que ela não aparece.',
      o: [],
      e: 'Em “20% de desconto”, a base é o preço anterior. Em “30% mais produto”, é a quantidade anterior. Em “90% aprovam”, procure quem foi consultado.',
      limit: 4000,
    },
    {
      i: 10,
      j: 1,
      t: '10',
      kind: 'justification',
      rubric: [
        'Bases identificadas ou apontadas como ausentes nos três casos (0–2)',
        'Conta refeita com base plausível e leitura correta do efeito (0–3)',
        'Reescrita honesta dos anúncios (0–2)',
        'Registro claro, com as fontes anotadas (0–1)',
      ],
      q: 'Colecione três anúncios reais com porcentagens (desconto, aumento, juros ou pesquisa) e descubra, em cada um, qual é a base. Depois reescreva cada anúncio de um jeito que não engane ninguém.\n\nRefaça a conta de um deles com uma base plausível e mostre como a impressão muda.',
      o: [],
      e: 'Um desconto de 20% em R$ 50 economiza R$ 10. Em R$ 100, o mesmo percentual economiza R$ 20.',
      limit: 4000,
    },
    {
      i: 10,
      j: 2,
      t: '10',
      kind: 'justification',
      rubric: [
        'Bases identificadas ou apontadas como ausentes nos três casos (0–2)',
        'Conta refeita com base plausível e leitura correta do efeito (0–3)',
        'Reescrita honesta dos anúncios (0–2)',
        'Registro claro, com as fontes anotadas (0–1)',
      ],
      q: 'Colecione três anúncios reais com porcentagens (desconto, aumento, juros ou pesquisa) e descubra, em cada um, qual é a base. Depois reescreva cada anúncio de um jeito que não engane ninguém.\n\nReescreva os anúncios com a base explícita e explique o que ficou diferente.',
      o: [],
      e: 'Escrever “90 de 100 entrevistados aprovaram” delimita o grupo e evita generalizar o resultado para toda a população.',
      limit: 4000,
    },
    {
      i: 2,
      j: 0,
      t: '2',
      kind: 'choice',
      q: 'Os pontos (1, 2), (3, 6) e (5, 10) estão alinhados?',
      o: [
        'Sim, porque todos têm y maior que x',
        'Não, porque as coordenadas são todas diferentes',
        'Sim: x sobe 2 e y sobe 4 a cada passo',
      ],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 1,
      t: '2',
      kind: 'numeric',
      q: 'Um triângulo tem vértices (0, 0), (6, 0) e (6, 8). Qual é o seu perímetro?',
      o: [],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'choice',
      q: 'Um quadrado tem dois vértices consecutivos em (1, 1) e (4, 5). Sua área é:',
      o: ['12', '16', '25'],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 3,
      t: '2',
      kind: 'numeric',
      q: 'O ponto (5, 8) é o ponto médio do segmento que começa em (2, 3). Qual é a soma das coordenadas da outra extremidade?',
      o: [],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 4,
      t: '2',
      kind: 'choice',
      q: 'Refletindo o triângulo de vértices (1, 1), (4, 1) e (1, 5) no eixo x e depois no eixo y, o vértice (4, 1) termina em:',
      o: ['(−4, −1)', '(4, −1)', '(−4, 1)'],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 5,
      t: '2',
      kind: 'numeric',
      q: 'Um losango tem vértices (0, 3), (4, 0), (0, −3) e (−4, 0). Qual é a sua área?',
      o: [],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 6,
      t: '2',
      kind: 'choice',
      q: 'Qual ponto está mais perto da origem?',
      o: ['(0, 6)', '(5, 5)', '(3, 4)'],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 7,
      t: '2',
      kind: 'choice',
      q: 'Para que os pontos (0, 1), (2, 5) e (k, 9) estejam alinhados, k deve ser:',
      o: ['6', '4', '3'],
      hint: 'Retome a ideia da missão. Coordenadas transformam geometria em conta: alinhamento vira diferença constante, distância vira Pitágoras e área vira recorte.',
    },
    {
      i: 2,
      j: 8,
      t: '2',
      kind: 'ordering',
      q: 'A(1, 2), B(4, 6) e C(8, 3) formam um triângulo retângulo? Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Comparar com AC, que também dá 50: o ângulo reto fica em B' },
        { label: 'Achar, em cada lado, as diferenças em x e em y' },
        { label: 'Somar os dois resultados menores: 25 + 25 = 50' },
        { label: 'Somar os quadrados dessas diferenças: AB dá 25, BC dá 25 e AC dá 50' },
      ],
    },
    {
      i: 2,
      j: 9,
      t: '2',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a leitura das coordenadas como deslocamentos horizontal e vertical.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Mostre como decidir se três pontos estão alinhados usando só as coordenadas, com um exemplo em que estão e um em que não estão.',
      o: [],
      e: 'Para três pontos distintos, primeiro verifico os valores de x. Se os três forem iguais, os pontos estão alinhados numa reta vertical; se só dois forem iguais, não estão. Se os três x forem diferentes, comparo as inclinações. (1, 2), (3, 6) e (5, 10): 4 ÷ 2 = 2 nos dois trechos, alinhados. (1, 2), (3, 6) e (5, 9): 4 ÷ 2 = 2 e 3 ÷ 2 = 1,5, não alinhados. Já (2, 1), (2, 3) e (2, 5) estão na vertical x = 2, sem dividir por zero.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 69,
      j: 0,
      t: 'coordenadas',
      kind: 'justification',
      rubric: [
        'Calcula o ponto médio.',
        'Compara as três distâncias.',
        'Explica a relação geométrica ou algébrica.',
      ],
      q: 'Os pontos A=(0,0), B=(4,0), C=(4,3) formam um triângulo. Encontre o ponto médio de AC e explique por que ele equidista dos três vértices.',
      o: [],
      e: 'M=(2; 1,5), onde 1,5 é a coordenada vertical. MA=MC=2,5; MB também é raiz de 2²+1,5²=2,5. É o ponto médio da hipotenusa de um triângulo retângulo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'justification',
      rubric: [
        'Origem, unidade e coordenadas registradas com clareza (0–2)',
        'Pistas com deslocamentos corretos e uma distância bem calculada (0–3)',
        'Teste das pistas e análise dos erros (0–2)',
        'Mapa que outra pessoa consegue reproduzir (0–1)',
      ],
      q: "Desenhe uma malha sobre a planta de um cômodo ou do quintal, marque três objetos com coordenadas e escreva pistas só com deslocamentos e distâncias para localizar um 'tesouro'. Cubra o destino e teste as pistas.\n\nDefina a origem e a unidade e registre as coordenadas dos três objetos.",
      o: [],
      e: 'Escolhi o canto inferior esquerdo como origem e cada quadrícula vale 1 m. A mesa está em (1,1), a cadeira em (4,5) e a porta em (6,0).',
      limit: 4000,
    },
    {
      i: 7,
      j: 1,
      t: '7',
      kind: 'justification',
      rubric: [
        'Origem, unidade e coordenadas registradas com clareza (0–2)',
        'Pistas com deslocamentos corretos e uma distância bem calculada (0–3)',
        'Teste das pistas e análise dos erros (0–2)',
        'Mapa que outra pessoa consegue reproduzir (0–1)',
      ],
      q: "Desenhe uma malha sobre a planta de um cômodo ou do quintal, marque três objetos com coordenadas e escreva pistas só com deslocamentos e distâncias para localizar um 'tesouro'. Cubra o destino e teste as pistas.\n\nEscreva pistas que usem deslocamento (direita, cima) e ao menos uma distância em linha reta calculada por Pitágoras.",
      o: [],
      e: 'Da mesa à cadeira são 3 m à direita e 4 m acima. Em linha reta, a distância é √(3² + 4²) = 5 m.',
      limit: 4000,
    },
    {
      i: 7,
      j: 2,
      t: '7',
      kind: 'justification',
      rubric: [
        'Origem, unidade e coordenadas registradas com clareza (0–2)',
        'Pistas com deslocamentos corretos e uma distância bem calculada (0–3)',
        'Teste das pistas e análise dos erros (0–2)',
        'Mapa que outra pessoa consegue reproduzir (0–1)',
      ],
      q: "Desenhe uma malha sobre a planta de um cômodo ou do quintal, marque três objetos com coordenadas e escreva pistas só com deslocamentos e distâncias para localizar um 'tesouro'. Cubra o destino e teste as pistas.\n\nSiga as pistas desde a origem. Registre onde chegou e corrija qualquer pista ambígua.",
      o: [],
      e: 'Uma pista como “ande três” permite mais de uma direção. Diga de onde partir, em que sentido ir e quanto vale cada unidade.',
      limit: 4000,
    },
    {
      i: 14,
      j: 3,
      t: '14',
      kind: 'numeric',
      q: 'Um mapa na escala 1 : 2.500.000 mostra duas cidades a 8 cm de distância. Qual é a distância real, em km?',
      o: [],
      hint: 'Retome a ideia da missão. Quando há três grandezas ou uma divisão em partes, reduza tudo a uma unidade (por pessoa, por dia, por parte) e só então recomponha.',
    },
    {
      i: 16,
      j: 2,
      t: '16',
      kind: 'choice',
      q: 'Um modelo de avião na escala 1 : 40 tem envergadura de 75 cm. A envergadura real é:',
      o: ['3 m', '300 m', '30 m'],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 16,
      j: 4,
      t: '16',
      kind: 'choice',
      q: 'Em uma fotografia, uma pessoa de 1,7 m aparece com 3,4 cm, e um prédio ao lado dela, à mesma distância da câmera, aparece com 30 cm. A altura do prédio é:',
      o: ['51 m', '15 m', '1,5 m'],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 16,
      j: 5,
      t: '16',
      kind: 'numeric',
      q: 'Um retângulo de 12 cm por 18 cm é reduzido, mantendo a forma, para caber em uma moldura de 8 cm de largura. Qual é o comprimento reduzido, em cm?',
      o: [],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 15,
      j: 2,
      t: '15',
      kind: 'numeric',
      q: 'Uma rampa sobe 2 m a cada 5 m de distância horizontal. Uma pessoa está a 7,5 m do início da rampa, medidos na horizontal. A que altura ela está, em m?',
      o: [],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 4,
      t: '15',
      kind: 'numeric',
      q: 'Um espelho está no chão horizontal a 3 m de uma pessoa cujos olhos estão a 1,6 m do chão. Ela vê nele o topo de um prédio vertical cuja base está a 30 m do espelho, no mesmo nível do chão. Qual é a altura do prédio, em m?',
      o: [],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 6,
      t: '15',
      kind: 'numeric',
      q: 'Uma pessoa de 1,8 m está a 4 m de um poste de luz e sua sombra, projetada pela lâmpada no topo do poste, mede 2 m. Qual é a altura do poste, em m?',
      o: [],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 16,
      j: 9,
      t: '16',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a razão constante entre lados correspondentes.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique como a sombra de um objeto e a de uma pessoa, medidas no mesmo instante, permitem descobrir a altura do objeto, e diga que condição precisa valer.',
      o: [],
      e: 'O sol está tão longe que seus raios chegam paralelos; por isso a pessoa e sua sombra e o objeto e sua sombra formam triângulos com os mesmos ângulos, logo semelhantes. Então altura da pessoa ÷ sombra da pessoa = altura do objeto ÷ sombra do objeto. A condição é medir as duas sombras no mesmo instante e em chão plano.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'justification',
      rubric: [
        'Semelhança justificada pelos ângulos, não só afirmada (0–2)',
        'Proporção montada com os lados correspondentes certos (0–3)',
        'Duas medições comparadas com discussão das diferenças (0–2)',
        'Desenho e registro que outra pessoa consegue reproduzir (0–1)',
      ],
      q: 'Escolha algo alto perto de casa, como um poste ou uma árvore, e descubra sua altura sem subir nele, usando sombras ou um espelho no chão. Depois repita em outro horário e compare.\n\nDesenhe os dois triângulos, marque as medidas que você conseguiu obter e explique por que eles são semelhantes.',
      o: [],
      e: 'Uma vara vertical e uma árvore vertical formam triângulos retângulos com suas sombras em chão plano. No mesmo instante, os raios solares dão um segundo ângulo igual.',
      limit: 4000,
    },
    {
      i: 12,
      j: 1,
      t: '12',
      kind: 'justification',
      rubric: [
        'Semelhança justificada pelos ângulos, não só afirmada (0–2)',
        'Proporção montada com os lados correspondentes certos (0–3)',
        'Duas medições comparadas com discussão das diferenças (0–2)',
        'Desenho e registro que outra pessoa consegue reproduzir (0–1)',
      ],
      q: 'Escolha algo alto perto de casa, como um poste ou uma árvore, e descubra sua altura sem subir nele, usando sombras ou um espelho no chão. Depois repita em outro horário e compare.\n\nEscreva a proporção, calcule a altura e registre o resultado com a unidade.',
      o: [],
      e: 'Se 1,6 m de altura correspondem a 2 m de sombra, uma sombra de 8 m indica uma altura de 8 × 1,6 ÷ 2 = 6,4 m.',
      limit: 4000,
    },
    {
      i: 12,
      j: 2,
      t: '12',
      kind: 'justification',
      rubric: [
        'Semelhança justificada pelos ângulos, não só afirmada (0–2)',
        'Proporção montada com os lados correspondentes certos (0–3)',
        'Duas medições comparadas com discussão das diferenças (0–2)',
        'Desenho e registro que outra pessoa consegue reproduzir (0–1)',
      ],
      q: 'Escolha algo alto perto de casa, como um poste ou uma árvore, e descubra sua altura sem subir nele, usando sombras ou um espelho no chão. Depois repita em outro horário e compare.\n\nRefaça em outro horário ou com outro método; compare os resultados e explique de onde vêm as diferenças.',
      o: [],
      e: 'Compare as duas razões com a mesma unidade. Uma sombra com extremidade imprecisa ou uma inclinação do chão pode alterar a estimativa.',
      limit: 4000,
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'numeric',
      q: 'Em um triângulo ABC, uma reta paralela a BC corta AB em D e AC em E. Se AD = 4, DB = 6 e AE = 6, quanto mede EC?',
      o: [],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 1,
      t: '15',
      kind: 'choice',
      q: 'Três retas paralelas cortam duas transversais. Em uma transversal, os segmentos medem 3 cm e 5 cm; na outra, o primeiro segmento mede 6 cm. Quanto mede o segundo segmento da outra transversal?',
      o: ['12 cm', '8 cm', '10 cm'],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 3,
      t: '15',
      kind: 'choice',
      q: 'No triângulo ABC, o segmento DE é paralelo a BC, com D em AB e E em AC. Se AD = 3, AB = 9 e BC = 12, quanto mede DE?',
      o: ['6', '8', '4'],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 5,
      t: '15',
      kind: 'choice',
      q: 'Em um triângulo, o segmento que liga os pontos médios de dois lados, em relação ao terceiro lado, é:',
      o: [
        'Perpendicular e mede a metade dele',
        'Paralelo e mede a metade dele',
        'Paralelo e mede o mesmo que ele',
      ],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 7,
      t: '15',
      kind: 'choice',
      q: 'Em um triângulo ABC, DE é paralelo a BC e divide AB de modo que AD : DB = 1 : 2. Então DE : BC é:',
      o: ['2 : 3', '1 : 2', '1 : 3'],
      hint: 'Retome a ideia da missão. Uma reta paralela a um lado do triângulo recorta um triângulo menor semelhante ao grande.',
    },
    {
      i: 15,
      j: 8,
      t: '15',
      kind: 'ordering',
      q: 'Organize um método para achar uma medida desconhecida em triângulos semelhantes.',
      o: [],
      hint: 'Coloque a representação antes do cálculo e a conferência depois dele.',
      order: [
        { label: 'Emparelhar os lados correspondentes dos dois triângulos' },
        { label: 'Escrever a proporção entre lados correspondentes' },
        { label: 'Resolver a proporção e conferir se a medida cabe na figura' },
        { label: 'Identificar os ângulos iguais que garantem a semelhança' },
      ],
    },
    {
      i: 66,
      j: 0,
      t: 'angulos',
      kind: 'justification',
      rubric: [
        'Usa suplementares.',
        'Usa a soma interna do triângulo.',
        'Relaciona as duas igualdades.',
      ],
      q: 'Em um triângulo, o ângulo externo num vértice é igual à soma dos dois internos não adjacentes. Prove essa relação.',
      o: [],
      e: 'O externo e o interno adjacente somam 180°. Os três internos também somam 180°. Subtrair o adjacente nas duas expressões deixa a soma dos outros dois.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 16,
      j: 1,
      t: '16',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 6 e 8 e hipotenusa 10. Qual é a medida da altura relativa à hipotenusa?',
      o: [],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 15,
      j: 9,
      t: '15',
      kind: 'justification',
      rubric: [
        'Usa com correção a ideia central: a razão constante entre lados correspondentes.',
        'Conecta a relação ao caso ou afirmação da atividade.',
        'Chega a uma conclusão explícita sem depender de autoridade ou opinião.',
      ],
      q: 'Explique por que dois quadrados quaisquer são sempre semelhantes, mas dois retângulos nem sempre são.',
      o: [],
      e: 'Todo quadrado tem quatro ângulos retos e quatro lados iguais, então a razão entre os lados de dois quadrados é a mesma para todos os pares de lados: eles têm a mesma forma. Em dois retângulos os ângulos também são retos, mas a razão entre largura e comprimento pode ser diferente: 2 por 3 e 2 por 5 não são semelhantes.',
      hint: 'Inclua um exemplo, cálculo ou caso que sustente essa relação.',
      limit: 800,
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Compare os retângulos, as razões dos lados correspondentes e seus ângulos retos. Explique por que são semelhantes. Diga também por que só ter um par de lados proporcionais não bastaria para figuras quaisquer.',
      o: [],
      e: 'Os ângulos são retos e os dois pares de lados correspondentes têm o mesmo fator. Alterar só a largura preservaria os ângulos, mas mudaria a forma.',
      hint: 'Nomeie lados correspondentes, razões e ângulos.',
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
      label: 'Justifique com base nos seus testes.',
      open: true,
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Compare os retângulos, as razões dos lados correspondentes e seus ângulos retos. Explique por que são semelhantes. Diga também por que só ter um par de lados proporcionais não bastaria para figuras quaisquer.',
      o: [],
      e: 'Os ângulos são retos e os dois pares de lados correspondentes têm o mesmo fator. Alterar só a largura preservaria os ângulos, mas mudaria a forma.',
      hint: 'Nomeie lados correspondentes, razões e ângulos.',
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
      label: 'Justifique com base nos seus testes.',
      transfer: true,
      open: true,
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'choice',
      q: 'Para garantir que dois triângulos são semelhantes, basta que:',
      o: [
        'Dois ângulos de um sejam iguais a dois ângulos do outro',
        'Os dois tenham a mesma área',
        'Um lado de um seja proporcional a um lado do outro',
      ],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 16,
      j: 7,
      t: '16',
      kind: 'choice',
      q: 'Um triângulo tem lados 5, 12 e 13, e outro tem lados 10, 24 e 26. A razão entre as áreas, do menor para o maior, é:',
      o: ['1 : 4', '1 : 2', '1 : 8'],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 16,
      j: 8,
      t: '16',
      kind: 'ordering',
      q: 'No triângulo ABC, DE é paralela a BC. AD mede 4, AB mede 10 e DE mede 6. Quanto mede BC? Ponha os passos em ordem.',
      o: [],
      hint: 'Cada passo usa o resultado do passo anterior.',
      order: [
        { label: 'Comparar os lados desses triângulos: 4 está para 10 como 6 está para BC' },
        { label: 'Ver que a paralela repete os ângulos de B e de C' },
        { label: 'Resolver: BC = 6 × 10 ÷ 4 = 15' },
        { label: 'Com esses ângulos iguais, ADE e ABC são semelhantes' },
      ],
    },
    {
      i: 94,
      j: 0,
      t: 'poligonos',
      kind: 'justification',
      rubric: [
        'Distingue soma e igualdade.',
        'Indica a condição adicional.',
        'Apresenta ou descreve um contraexemplo admissível.',
      ],
      q: 'Um hexágono tem soma dos ângulos internos igual a 720°. Isso garante que cada ângulo mede 120°? Explique.',
      o: [],
      e: 'Não. A soma não garante igualdade dos ângulos. É preciso saber que todos são iguais; hexágonos convexos irregulares podem ter ângulos diferentes com a mesma soma.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 121,
      j: 0,
      t: 'area',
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
      limit: 4000,
    },
    {
      i: 120,
      j: 0,
      t: 'proporcao',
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
      limit: 4000,
    },
    {
      i: 70,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Justifica semelhança.',
        'Identifica razão dos lados.',
        'Aplica razão quadrática às áreas.',
      ],
      q: 'Em um triângulo, um segmento une os pontos médios de dois lados. Explique por que o triângulo menor tem um quarto da área do maior.',
      o: [],
      e: 'O segmento é paralelo ao terceiro lado; os triângulos são semelhantes com razão linear 1/2. A razão de áreas é (1/2)²=1/4.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 16,
      j: 3,
      t: '16',
      kind: 'numeric',
      q: 'Dois triângulos semelhantes têm áreas 20 cm² e 45 cm². Se um lado do menor mede 4 cm, quanto mede o lado correspondente do maior, em cm?',
      o: [],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 68,
      j: 0,
      t: 'circulo',
      kind: 'justification',
      rubric: [
        'Usa as duas relações corretas.',
        'Identifica fator linear e quadrático.',
        'Distingue as grandezas e unidades.',
      ],
      q: 'O raio de um círculo dobra. Compare o comprimento da circunferência e a área e explique por que os fatores são diferentes.',
      o: [],
      e: 'Comprimento dobra: 2π·2r=2(2πr). Área quadruplica: π(2r)²=4πr².',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 16,
      j: 6,
      t: '16',
      kind: 'choice',
      q: 'Um cone é cortado por um plano paralelo à base, na metade da altura. O raio do círculo do corte, em relação ao raio da base, é:',
      o: ['Igual', 'Um quarto', 'A metade'],
      hint: 'Retome a ideia da missão. Antes de calcular, diga por que as figuras são semelhantes (quais ângulos coincidem).',
    },
    {
      i: 90,
      j: 0,
      t: 'espacial',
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
      limit: 4000,
    },
    {
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Mova o plano de corte paralelo à base. No cone, na pirâmide e no tetraedro, a porcentagem mede a distância do vértice até o plano, como parte da altura. Na esfera, mede a distância do centro ao plano, como parte do raio. Qual é a área da seção?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        shape: 'cilindro',
        width: 3,
        depth: 4,
        height: 6,
        radius: 3,
        cut: 50,
        packing: 2,
        stacks: [1, 1, 0, 2, 1, 0, 0, 0, 0],
        view: 'frente',
        rotation: 0,
        unfolded: false,
        normalX: 1,
        normalY: 1,
        normalZ: 1,
        spaceX: 1,
        spaceY: 1,
        spaceZ: 1,
      },
      label: 'Área da seção em cm²',
    },
    {
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Mova o plano de corte paralelo à base. No cone, na pirâmide e no tetraedro, a porcentagem mede a distância do vértice até o plano, como parte da altura. Na esfera, mede a distância do centro ao plano, como parte do raio. Qual é a área da seção?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        shape: 'cone',
        width: 4,
        depth: 4,
        height: 6,
        radius: 3,
        cut: 50,
        packing: 2,
        stacks: [1, 2, 1, 2, 3, 0, 1, 0, 0],
        view: 'frente',
        rotation: 0,
        unfolded: false,
        normalX: 1,
        normalY: 1,
        normalZ: 1,
        spaceX: 1,
        spaceY: 1,
        spaceZ: 1,
      },
      label: 'Área da seção em cm²',
      transfer: true,
    },
    {
      i: 122,
      j: 0,
      t: 'cubos',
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
      limit: 4000,
    },
    {
      i: 137,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'Antes de montar, as peças têm, respectivamente, 2, 3, 4, 3, 4, 2 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 137,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hint: 'Procure os cantos e as bordas do alvo.',
    },
    {
      i: 137,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Constrói ou descreve dois exemplos válidos.',
        'Confere a mesma projeção frontal.',
        'Aponta uma informação que distingue os exemplos.',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
  ],
  games = [
    [
      'Arranjos e filas',
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8],
      [9, 10, 11, 12, 13],
      'Cinco pessoas sentam numa roda. Só girar a mesa não muda a ordem. Quantas ordens há?',
    ],
    [
      'Senhas e números',
      [14, 15, 16, 17],
      [18, 19, 20, 21, 22],
      [23, 24, 25, 26, 27],
      'Com 0, 1 e 2, sem repetir, quantas senhas de dois dígitos começam com zero?',
    ],
    [
      'Equipes e pares',
      [28, 29, 30, 31],
      [32, 33, 34],
      [35, 36, 37],
      'Com 5 pessoas, quantas duplas não incluem Ana?',
    ],
    [
      'Rotas e conjuntos',
      [38, 39, 40, 41, 42, 43],
      [44, 45, 46, 47, 48],
      [49, 50, 51, 52],
      'De 1 a 12, quantos números são múltiplos de 3 ou de 4?',
    ],
    [
      'Garantias e dados',
      [53, 54, 55, 56],
      [57, 58, 59, 60],
      [61, 62, 63, 64, 65],
      'Quatro caixas recebem 13 fichas. O que sempre acontece?',
    ],
    [
      'Contagem dupla',
      [66, 67, 68, 69],
      [70, 71, 72, 73],
      [74, 75, 76],
      'Oito colegas se cumprimentam uma vez por dupla. Quantos cumprimentos há?',
    ],
    [
      'Provas e exemplos',
      [77, 78, 79, 80],
      [81, 82, 83, 84],
      [85, 86, 87, 88, 89],
      'Qual inteiro refuta a frase “n² é sempre maior que n” para n positivo?',
    ],
    [
      'Lógica das pistas',
      [90, 91, 92, 93, 94],
      [95, 96, 97, 98, 99, 100],
      [101, 102, 103, 104, 105],
      'Como negar “Todos chegaram cedo”?',
    ],
    [
      'Jogos de paridade',
      [106, 107, 108, 109, 110],
      [111, 112, 113, 114, 115],
      [116, 117, 118, 119, 120],
      'É possível deixar cinco copos virados para cima todos para baixo, virando sempre dois?',
    ],
    [
      'O que se conserva?',
      [121, 122, 123, 124],
      [125, 126, 127, 128],
      [129, 130, 131, 132],
      'Trocando dois números pela diferença absoluta, uma soma inicial de 19 pode terminar em 4?',
    ],
    [
      'Ciclos e restos',
      [133, 134, 135, 136],
      [137, 138, 139, 140],
      [141, 142, 143, 144],
      'Começando em 8 e dando saltos de 5 para os dois lados, é possível chegar a 24?',
    ],
    [
      'Divisão e medidas',
      [145, 146, 147, 148, 149],
      [150, 151, 152, 153, 154],
      [155, 156, 157],
      'Com tiras de 20 e 30 cm, qual o maior corte comum sem sobras?',
    ],
    [
      'Partes e trocas',
      [158, 159, 160, 161],
      [162, 163, 164, 165],
      [166, 167, 168, 169],
      'Uma coleção perde metade e depois metade do que restou. Que fração sobra?',
    ],
    [
      'Modelos e sistemas',
      [170, 171, 172, 173],
      [174, 175, 176, 177, 178, 179],
      [180, 181, 182, 183, 184, 185],
      'Dois serviços custam 3x + 5 e 3x + 7. Quando empatam?',
    ],
    [
      'Raízes e domínio',
      [186, 187, 188],
      [189, 190, 191],
      [192, 193, 194],
      'Se a área de um quadrado é 49 cm², quantos valores de comprimento servem para o lado?',
    ],
    [
      'Parábolas e fatores',
      [195, 196, 197, 198],
      [199, 200, 201],
      [202, 203],
      'Qual o menor valor real de (x + 2)² + 7?',
    ],
    [
      'Razões em cadeia',
      [204, 205, 206, 207],
      [208, 209, 210, 211, 212],
      [213, 214, 215],
      'Se o dobro de máquinas iguais trabalha metade do tempo, a produção muda no mesmo ritmo por máquina?',
    ],
    [
      'Ofertas e escolhas',
      [216, 217, 218],
      [219, 220],
      [221],
      'Descontos sucessivos de 10% e 20% equivalem a quanto?',
    ],
    [
      'Plano e distâncias',
      [222, 223, 224, 225],
      [226, 227, 228, 229],
      [230, 231, 232, 233, 234, 235],
      'Qual é o ponto médio de (−2, 1) e (6, 5)?',
    ],
    [
      'Escalas na prática',
      [236, 237, 238, 239],
      [240, 241, 242, 243],
      [244, 245, 246],
      'Uma altura de 2 m projeta 3 m de sombra. No mesmo local e instante, outra sombra mede 9 m. Qual é a altura?',
    ],
    [
      'Retas e triângulos',
      [247, 248, 249],
      [250, 251, 252],
      [253, 254],
      'Uma paralela liga os pontos médios de dois lados. Se a base mede 18, quanto mede o segmento?',
    ],
    [
      'Critérios de semelhança',
      [255, 256, 257],
      [258, 259],
      [260, 261],
      'Ter os quatro ângulos retos garante semelhança entre dois retângulos?',
    ],
    [
      'Áreas em escala',
      [262, 263],
      [264, 265],
      [266],
      'Se o lado de um quadrado triplica, sua área é multiplicada por quanto?',
    ],
    [
      'Cortes e volumes',
      [267, 268],
      [269, 270],
      [271],
      'Ao dobrar apenas o raio de um cilindro, o que acontece com o volume?',
    ],
    [
      'Oficina de sólidos',
      [272],
      [273],
      [274],
      'Um bloco cheio de 3 × 2 × 2 tem a mesma vista frontal de um bloco de 3 × 1 × 2. Quantos cubos a mais ele tem?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-list-ordered"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 5h10" />\n  <path d="M11 12h10" />\n  <path d="M11 19h10" />\n  <path d="M4 4h1v5" />\n  <path d="M4 9h2" />\n  <path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-network"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="16" y="16" width="6" height="6" rx="1" />\n  <rect x="2" y="16" width="6" height="6" rx="1" />\n  <rect x="9" y="2" width="6" height="6" rx="1" />\n  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />\n  <path d="M12 12V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-messages-square"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />\n  <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-contrast"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 18a6 6 0 0 0 0-12z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m2 9 3-3 3 3" />\n  <path d="M13 18H7a2 2 0 0 1-2-2V6" />\n  <path d="m22 15-3 3-3-3" />\n  <path d="M11 6h6a2 2 0 0 1 2 2v10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-rotate-cw"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-split"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 3h5v5" />\n  <path d="M8 3H3v5" />\n  <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />\n  <path d="m15 9 6-6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-radical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12h3.28a1 1 0 0 1 .948.684l2.298 7.934a.5.5 0 0 0 .96-.044L13.82 4.771A1 1 0 0 1 14.792 4H21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-spline"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-sliders-horizontal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-badge-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m15 9-6 6" />\n  <path d="M9 9h.01" />\n  <path d="M15 15h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-map-pin"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />\n  <circle cx="12" cy="10" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scan"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-shapes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-square-dashed"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 3a2 2 0 0 0-2 2" />\n  <path d="M19 3a2 2 0 0 1 2 2" />\n  <path d="M21 19a2 2 0 0 1-2 2" />\n  <path d="M5 21a2 2 0 0 1-2-2" />\n  <path d="M9 3h1" />\n  <path d="M9 21h1" />\n  <path d="M14 3h1" />\n  <path d="M14 21h1" />\n  <path d="M3 9v1" />\n  <path d="M21 9v1" />\n  <path d="M3 14v1" />\n  <path d="M21 14v1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-cylinder"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <ellipse cx="12" cy="5" rx="9" ry="3" />\n  <path d="M3 5v14a9 3 0 0 0 18 0V5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [0, 1, 1],
        [0, 2, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
    },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
        [1, 1, 0],
      ],
    },
    {
      id: 'p6',
      nome: 'Peça 6',
      cor: '#a3271f',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
  ],
  bridges = [
    [
      'Cinco pessoas sentam numa roda. Só girar a mesa não muda a ordem. Quantas ordens há?',
      '24',
      '120',
      'Fixe uma pessoa e distribua as quatro restantes em 4 × 3 × 2 × 1 ordens.',
    ],
    [
      'Com 0, 1 e 2, sem repetir, quantas senhas de dois dígitos começam com zero?',
      '2',
      '3',
      'Depois do zero só restam 1 e 2.',
    ],
    [
      'Com 5 pessoas, quantas duplas não incluem Ana?',
      '6',
      '12',
      'Restam quatro pessoas. Os 12 pares ordenados representam seis duplas.',
    ],
    [
      'De 1 a 12, quantos números são múltiplos de 3 ou de 4?',
      '6',
      '7',
      'O 12 pertence às duas listas. Conte-o uma única vez.',
    ],
    [
      'Quatro caixas recebem 13 fichas. O que sempre acontece?',
      'Alguma tem 4 ou mais',
      'Todas têm pelo menos 3',
      'Com até três por caixa caberiam apenas 12 fichas.',
    ],
    [
      'Oito colegas se cumprimentam uma vez por dupla. Quantos cumprimentos há?',
      '28',
      '56',
      'Cada um conta sete encontros. Os dois participantes contam o mesmo encontro.',
    ],
    [
      'Qual inteiro refuta a frase “n² é sempre maior que n” para n positivo?',
      '1',
      '2',
      'O quadrado de 1 é o próprio 1.',
    ],
    [
      'Como negar “Todos chegaram cedo”?',
      'Alguém não chegou cedo',
      'Ninguém chegou cedo',
      'Uma única pessoa que não chegou cedo já torna a frase falsa.',
    ],
    [
      'É possível deixar cinco copos virados para cima todos para baixo, virando sempre dois?',
      'Não',
      'Sim',
      'A quantidade para cima varia em zero ou duas unidades. Cinco e zero têm paridades distintas.',
    ],
    [
      'Trocando dois números pela diferença absoluta, uma soma inicial de 19 pode terminar em 4?',
      'Não',
      'Sim',
      'A soma perde duas vezes o menor número, preservando a paridade.',
    ],
    [
      'Começando em 8 e dando saltos de 5 para os dois lados, é possível chegar a 24?',
      'Não',
      'Sim',
      'A diferença 16 não é múltipla de 5.',
    ],
    [
      'Com tiras de 20 e 30 cm, qual o maior corte comum sem sobras?',
      '10 cm',
      '5 cm',
      'O comprimento precisa dividir os dois e, portanto, a diferença de 10 cm.',
    ],
    [
      'Uma coleção perde metade e depois metade do que restou. Que fração sobra?',
      '1/4',
      'Zero',
      'Na segunda etapa a base já é metade da inicial.',
    ],
    [
      'Dois serviços custam 3x + 5 e 3x + 7. Quando empatam?',
      'Nunca',
      'Em x = 2',
      'A diferença é sempre 2, seja qual for x.',
    ],
    [
      'Se a área de um quadrado é 49 cm², quantos valores de comprimento servem para o lado?',
      'Um',
      'Dois',
      'A equação admite ±7, mas a medida deve ser positiva.',
    ],
    [
      'Qual o menor valor real de (x + 2)² + 7?',
      '7',
      '9',
      'O quadrado vale zero em −2 e nunca é negativo.',
    ],
    [
      'Se o dobro de máquinas iguais trabalha metade do tempo, a produção muda no mesmo ritmo por máquina?',
      'Não muda',
      'Dobra',
      'O produto de máquinas por tempo é o mesmo.',
    ],
    [
      'Descontos sucessivos de 10% e 20% equivalem a quanto?',
      '28%',
      '30%',
      'O preço final é 0,9 × 0,8 = 0,72 do original.',
    ],
    [
      'Qual é o ponto médio de (−2, 1) e (6, 5)?',
      '(2, 3)',
      '(4, 2)',
      'Faça a média das abscissas e das ordenadas separadamente.',
    ],
    [
      'Uma altura de 2 m projeta 3 m de sombra. No mesmo local e instante, outra sombra mede 9 m. Qual é a altura?',
      '6 m',
      '13,5 m',
      'A sombra triplicou, portanto a altura também triplica.',
    ],
    [
      'Uma paralela liga os pontos médios de dois lados. Se a base mede 18, quanto mede o segmento?',
      '9',
      '6',
      'Os lados correspondentes estão na razão 1 para 2.',
    ],
    [
      'Ter os quatro ângulos retos garante semelhança entre dois retângulos?',
      'Não',
      'Sim',
      'Um quadrado e um retângulo de lados 1 e 3 têm os mesmos ângulos e proporções diferentes.',
    ],
    [
      'Se o lado de um quadrado triplica, sua área é multiplicada por quanto?',
      '9',
      '3',
      'Há dois fatores de comprimento na área, cada um multiplicado por 3.',
    ],
    [
      'Ao dobrar apenas o raio de um cilindro, o que acontece com o volume?',
      'Quadruplica',
      'Dobra',
      'O raio aparece ao quadrado na área da base. A altura ficou fixa.',
    ],
    [
      'Um bloco cheio de 3 × 2 × 2 tem a mesma vista frontal de um bloco de 3 × 1 × 2. Quantos cubos a mais ele tem?',
      '6',
      '3',
      'A fileira adicional tem três colunas com duas unidades em cada uma.',
    ],
  ],
  prompts = [
    'Ao fixar uma referência, que repetições você elimina?',
    'Compare senhas e números. Quando o zero pode ocupar o primeiro lugar?',
    'Compare escolher com ordem e sem ordem. O que acontece ao trocar os nomes?',
    'Como separar os casos sem perder ou repetir a interseção?',
    'Construa uma distribuição extrema. O que ela mostra e o que ainda precisa ser provado?',
    'Qual é a unidade de contagem em cada uma das duas listas?',
    'Qual a diferença entre refutar uma regra e provar que ela vale sempre?',
    'Que exemplo distingue a negação de uma frase mais forte?',
    'Liste todos os efeitos de uma jogada. O que permanece igual?',
    'Compare a soma exata e sua paridade após cada operação.',
    'Que resto distingue os destinos possíveis?',
    'Como provar que o maior comprimento encontrado é máximo?',
    'O que muda quando você troca a ordem das operações?',
    'Explique o que a inclinação e o valor inicial dizem sobre as soluções.',
    'Como o contexto limita as soluções de uma equação?',
    'Como distinguir um mínimo observado de um mínimo demonstrado?',
    'Qual grandeza se mantém constante? Em que caso esse modelo deixaria de funcionar?',
    'Em qual base cada percentual é calculado? Inclua frete e perdas ao comparar ofertas.',
    'Como verificar a mesma distância com um desenho e com uma conta?',
    'Que condições devem ser mantidas para comparar duas medições?',
    'Quais segmentos se correspondem? Compare a parte com o lado inteiro.',
    'Qual condição falta quando só os ângulos são conhecidos?',
    'Mostre por decomposição de onde vem o fator quadrático.',
    'O que a vista de cima permite concluir sobre a altura?',
    'Explique que outra vista permite distinguir blocos com a mesma frente.',
  ],
  compareIdeas = prompts,
  explainFinal = prompts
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Arquiteto · Avançado</strong><h1>Mapa de atividades</h1></div>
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
  finishFlags()
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Contagem e dados',
    'Lógica e invariantes',
    'Números e álgebra',
    'Modelos e medidas',
    'Geometria e espaço',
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
    'Matemática. Arquiteto. Avançado. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
function speak(one) {
  readQuestion(one)
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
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
  S = draft?.S || initialBoard(k, reset)
  if (!draft) delete S.reviewed
  ans = draft?.ans ?? ''
  win = review = false
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  get('play').classList.remove('showMore')
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
  mobileCheck()
  get('normal').setAttribute('tabindex', '-1')
  get('normal').focus({ preventScroll: true })
}
function again() {
  resetTest()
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
    '<h2>Para acompanhar</h2><p>Proponha um plano e confira se ele atende a todas as condições. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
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
      [
        'Meu plano e minha previsão',
        'Outra estratégia que testei',
        'Qual funciona melhor? Justifique com um critério.',
      ]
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
  if (end) syncFinal()
}
function openLab() {
  if (activeLabs.has(id)) send({ type: 'lab', id })
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = revisedTool()
  if (!win && !review && D.i >= 6 && D.i <= 12 && D.j) {
    art += pastSteps()
  }
  if (D.i === 137 && D.j === 1 && !win) art += pieceButtons()
  if (D.i === 137 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
  get('board').inert = win || review
  get('play').dataset.topic = D.i
  get('board').classList.toggle('studyPairs', false)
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
          justification: 'Justifique sua conclusão.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ()
      ? askedFields() +
        '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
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
  get('answer').classList.toggle(
    'long',
    !win &&
      (!!D.pede || options.some((x) => x.length > 17 || x.split(' ').some((w) => w.length > 9))),
  )
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML('beforeend', btn('Continuar no laboratório', 'openLab()'))
  enhance()
  enrich()
  addReadouts()
  addLiveTools()
  finishStage()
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
  get('check').setAttribute('aria-label', get('check').textContent.replace(' →', ''))
  mobileCheck()
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
  mobileCheck()
}
function edit(o) {
  if (D.i === 103 && o.size && S.idx >= o.size) o.idx = o.size - 1
  if ('a' in o || 'b' in o) {
    if (D.i === 8) o.tricks = []
  }
  if ('bottom' in o || 'tops' in o) o.ban = []
  if ('target' in o && D.i === 83) o.dice = []
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
    if (ans !== '') {
      S.previous = ans
      ans = ''
    }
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
  if (!win && !review) {
    S.helped = true
    save()
    learnHint()
  } else msg(win ? detail : 'Releia sua ideia e compare com o exemplo.')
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
    const wrong = askedMistake()
    if (wrong) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(wrong)
    }
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Escreva sua ideia ou escolha “Expliquei em voz alta”.')
    }
    if (!review) {
      S.firstTry ??= String(ans)
      review = true
      draw()
      msg('Compare sua ideia com os critérios. Você pode ajustá-la.')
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
    if (!options.length && String(ans).trim().length > 40)
      return msg('Use uma forma mais curta para a resposta.')
    if (
      D.t === 'probabilidade' &&
      D.q.includes('fração') &&
      !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim())
    )
      return msg('Registre a chance como fração. Use a barra para separar as duas quantidades.')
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
      : D.kind === 'numeric' || (D.lab && !openQ() && !options.length)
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
    return msg(responseTip() || feedback || (D.lab ? labMistake() : clue()))
  }
  if (attempt) activeLabs.add(id)
  if (!openQ() && feedback) S.labFeedback = (D.lab && labExplanation()) || feedback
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
