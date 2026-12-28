import { type AulasExploradorDoGrupo, CRIE_O_SEU, DESAFIO } from './aulas-tipos'
import { momentoDeAntes, momentoNovo, TEMA_DO_MODULO } from './construtor-ano-comum'

/**
 * O "Faça você" dos módulos 4 a 6 do curso de matemática do Construtor (as 45 aulas de 27/12/2026):
 * frações, números com vírgula e chance; preços, por cento e proporção; mapas, caminhos e tamanhos.
 */
const [, , , T4, T5, T6] = TEMA_DO_MODULO
const novo4 = momentoNovo(T4)
const antes4 = momentoDeAntes(T4)
const novo5 = momentoNovo(T5)
const antes5 = momentoDeAntes(T5)
const novo6 = momentoNovo(T6)
const antes6 = momentoDeAntes(T6)

/** Quem digita sem a vírgula escreve um número cem vezes maior. */
const semVirgula = (centavos: number) => ({
  valor: centavos * 100,
  fala: 'Falta a vírgula. Ela separa os reais dos centavos.',
})

export const CONSTRUTOR_ANO_2: AulasExploradorDoGrupo = {
  // ── Módulo 4 · Frações, números com vírgula e chance ──
  16: [
    antes4(4, 1, { rever: 'No vídeo: quando a história continua, o resto vira o novo inteiro.' }),
    antes4(4, 2, { rever: 'No vídeo: antes de calcular, pergunte: metade de quê?' }),
  ],
  17: [
    novo4({
      prompt: 'Leve cada bandeira ao lugar da fração. Escolha primeiro o corte da reta.',
      hints: [
        'O número de baixo diz em quantas partes cortar do 0 ao 1.',
        'O número de cima diz quantas partes andar.',
      ],
      rever: 'No vídeo: quanto mais partes, menor é cada uma.',
      config: {
        quadro: {
          tipo: 'posicoes',
          desenho: 'reta',
          de: 0,
          ate: 2,
          linhas: [
            { rotulo: '1/10', n: 1, d: 10, cortes: [2, 4, 10] },
            { rotulo: '3/4', n: 3, d: 4, cortes: [2, 4, 10] },
            { rotulo: '5/4', n: 5, d: 4, cortes: [2, 4, 10] },
          ],
        },
        painel: {
          titulo: 'As bandeiras',
          linhas: ['1/10, 3/4 e 5/4', 'Uma delas passa do 1.'],
        },
        depois: {
          pergunta: 'Qual é o maior pedaço: 1/6 ou 1/8?',
          cartas: ['1/8, porque 8 é maior que 6', '1/6, porque são menos partes', 'São iguais'],
        },
        plano: ['Pôr as bandeiras', 'Comparar pedaços'],
      },
      solution: {
        acerto: 'As três bandeiras estão no lugar.',
        depois: {
          certa: 1,
          porques: [
            'Cortar em 8 faz pedaços menores do que cortar em 6.',
            '',
            'O inteiro é o mesmo, mas um foi cortado em mais partes.',
          ],
        },
        explanation: 'Isso! Quanto mais partes, menor é cada uma. E 5/4 passou de um inteiro.',
      },
    }),
    novo4({
      prompt: 'São 3 pizzas para 4 amigos. Escolha o corte e dê a mesma quantidade a cada um.',
      hints: ['O corte precisa dar fatias para todos, sem sobrar.'],
      rever: 'No vídeo: corte cada inteiro no número de amigos e dê uma fatia de cada.',
      config: {
        quadro: { tipo: 'pizzas', inteiros: 3, pessoas: 4, cortes: [2, 3, 4] },
        painel: {
          titulo: 'Cada amigo ganha',
          linhas: ['[] fatias.', 'Cada pizza foi cortada', 'em [] partes.'],
        },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Quantas fatias cada amigo ganhou?',
        plano: ['Cortar e repartir', 'Escrever a fração'],
      },
      solution: {
        acerto: 'Todos ganharam a mesma quantidade.',
        registro: [
          {
            certo: 3,
            erros: [{ valor: 12, fala: '12 são todas as fatias. Conte as de um amigo só.' }],
            outro: 'Conte as fatias no prato de um amigo.',
          },
          {
            certo: 4,
            erros: [
              { valor: 12, fala: 'Cada pizza foi cortada em quantas partes? Olhe uma só.' },
              { valor: 3, fala: '3 são as pizzas. Em quantas partes cada uma foi cortada?' },
            ],
            outro: 'Em quantas partes cada pizza foi cortada?',
          },
        ],
        explanation: 'Isso! 3 fatias de um quarto: cada amigo ganha 3/4 de pizza.',
      },
    }),
  ],
  18: [
    novo4({
      prompt: 'Compare 1/2 com 2/3: corte as barras até os pedaços terem o mesmo tamanho.',
      hints: ['Procure um número que sirva para as duas: grupos de 2 e grupos de 3.'],
      rever: 'No vídeo: para comparar, corte as duas barras do mesmo jeito.',
      config: {
        quadro: {
          tipo: 'cortar',
          barras: [
            { n: 1, d: 2 },
            { n: 2, d: 3 },
          ],
          ate: 5,
        },
        painel: { titulo: 'Com pedaços iguais', linhas: ['1/2 = []/6', '2/3 = []/6'] },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Quantos pedaços estão pintados na primeira barra?',
        depois: {
          pergunta: 'E agora, qual fração é maior?',
          cartas: ['1/2', '2/3', 'São iguais'],
        },
        plano: ['Cortar igual', 'Contar os pintados', 'Comparar'],
      },
      solution: {
        acerto: 'Agora todos os pedaços são sextos.',
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 1, fala: 'O pintado foi cortado também. Conte os pedaços dele agora.' },
            ],
            outro: 'Conte os pedaços pintados da primeira barra.',
          },
          {
            certo: 4,
            erros: [
              { valor: 2, fala: 'O pintado foi cortado também. Conte os pedaços dele agora.' },
            ],
            outro: 'Conte os pedaços pintados da segunda barra.',
          },
        ],
        depois: {
          certa: 1,
          porques: [
            '1/2 são 3 pedaços, e 2/3 são 4 pedaços do mesmo tamanho.',
            '',
            '3 pedaços e 4 pedaços do mesmo tamanho não ocupam o mesmo lugar.',
          ],
        },
        explanation: 'Isso! 3/6 e 4/6: com pedaços iguais, dá para ver que 2/3 é maior.',
      },
    }),
    novo4({
      prompt: 'Toque nas frações em ordem, da menor para a maior.',
      hints: ['Pense em todas cortadas em oitavos: 1/4 são 2/8.'],
      rever: 'No vídeo: um meio, dois quartos e quatro oitavos ocupam o mesmo pedaço da barra.',
      config: {
        quadro: {
          tipo: 'fila',
          sentido: 'crescente',
          itens: [
            { rotulo: '1/2', valor: 4, barra: [1, 2] },
            { rotulo: '3/8', valor: 3, barra: [3, 8] },
            { rotulo: '3/4', valor: 6, barra: [3, 4] },
            { rotulo: '1/4', valor: 2, barra: [1, 4] },
          ],
        },
        painel: { titulo: 'Tudo em oitavos', linhas: ['1/2 = []/8', '3/4 = []/8'] },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Meia barra são quantos oitavos?',
        plano: ['Pôr em ordem', 'Escrever em oitavos'],
      },
      solution: {
        acerto: 'A fila está em ordem.',
        registro: [
          {
            certo: 4,
            erros: [{ valor: 1, fala: 'Cada metade tem mais de um oitavo. Corte a barra em 8.' }],
            outro: 'Corte a barra em 8 e conte a metade.',
          },
          {
            certo: 6,
            erros: [{ valor: 3, fala: 'Cada quarto são dois oitavos. Conte os três quartos.' }],
            outro: 'Cada quarto são dois oitavos. São três quartos.',
          },
        ],
        explanation: 'Isso! 2/8, 3/8, 4/8 e 6/8: em oitavos, a ordem aparece.',
      },
    }),
  ],
  19: [
    novo4({
      prompt: 'Junte moedas até dar R$ 2,45.',
      hints: ['Comece pelos reais inteiros. Depois os 45 centavos.'],
      rever:
        'No vídeo: antes da vírgula ficam os inteiros. Depois dela, os décimos e os centésimos.',
      config: {
        quadro: { tipo: 'dinheiro', modo: 'montar', pecas: [100, 50, 25, 10, 5], alvo: 245 },
        painel: {
          titulo: 'Casa por casa',
          linhas: ['R$ 2,45 são', '[] inteiros,', '[] décimos e', '[] centésimos'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }],
        pede: 'Leia o 2,45. Quantos reais inteiros são?',
        plano: ['Juntar as moedas', 'Ler casa por casa'],
      },
      solution: {
        acerto: 'Deu R$ 2,45 certinho.',
        registro: [
          { certo: 2, outro: 'Olhe o que está antes da vírgula.' },
          {
            certo: 4,
            erros: [
              { valor: 45, fala: '45 são os centésimos todos. O décimo é só a primeira casa.' },
            ],
            outro: 'O décimo é a primeira casa depois da vírgula.',
          },
          {
            certo: 5,
            erros: [
              { valor: 45, fala: 'As 4 dezenas de centavos já viraram décimos. Quanto resta?' },
            ],
            outro: 'O centésimo é a segunda casa depois da vírgula.',
          },
        ],
        explanation:
          'Isso! 2 inteiros, 4 décimos e 5 centésimos. Um décimo de real são 10 centavos.',
      },
    }),
    novo4({
      prompt: 'Leve a bandeira ao 3,4. Escolha primeiro o corte da reta.',
      hints: ['Do 3 ao 4, corte em décimos. Depois ande 4 deles.'],
      rever: 'No vídeo: cada inteiro da reta se corta em dez partes, e cada parte é um décimo.',
      config: {
        quadro: {
          tipo: 'posicoes',
          desenho: 'reta',
          de: 3,
          ate: 5,
          linhas: [{ rotulo: '3,4', n: 34, d: 10, cortes: [2, 4, 10] }],
        },
        painel: { titulo: 'Na reta', linhas: ['O 3,4 fica entre o 3 e o 4.'] },
        depois: {
          pergunta: 'Olhe para os décimos. Qual é maior: 2,6 ou 2,35?',
          cartas: [
            '2,35, porque 35 é maior que 6',
            '2,6, porque 6 décimos são mais que 3',
            'São iguais',
          ],
        },
        plano: ['Achar na reta', 'Comparar pela casa'],
      },
      solution: {
        acerto: 'A bandeira está no 3,4.',
        depois: {
          certa: 1,
          porques: [
            '35 centésimos são 3 décimos e meio. No outro há 6 décimos.',
            '',
            'Compare a primeira casa depois da vírgula: 6 e 3.',
          ],
        },
        explanation: 'Isso! Primeiro compare os inteiros, depois os décimos, depois os centésimos.',
      },
    }),
    novo4({
      nome: DESAFIO,
      prompt: 'Toque nos números em ordem, do menor para o maior.',
      hints: ['Olhe primeiro o que está antes da vírgula.', '0,8 também pode ser escrito 0,80.'],
      rever: 'No vídeo: oito décimos e oitenta centésimos são a mesma quantidade.',
      config: {
        quadro: {
          tipo: 'fila',
          sentido: 'crescente',
          itens: [
            { rotulo: '1,2', valor: 120 },
            { rotulo: '0,75', valor: 75 },
            { rotulo: '1,05', valor: 105 },
            { rotulo: '0,8', valor: 80 },
          ],
        },
        painel: { titulo: 'Compare', linhas: ['Primeiro os inteiros,', 'depois os décimos.'] },
        depois: {
          pergunta: 'Por que 1,2 é maior que 1,05?',
          cartas: [
            '2 décimos são mais que 0 décimos',
            '1,2 tem menos algarismos',
            '5 é maior que 2',
          ],
        },
        plano: ['Pôr em ordem', 'Dizer por quê'],
      },
      solution: {
        acerto: 'A fila está em ordem.',
        depois: {
          certa: 0,
          porques: [
            '',
            'A quantidade de algarismos não decide. Olhe a casa dos décimos.',
            'O 5 está nos centésimos, e o 2, nos décimos. Que casa vale mais?',
          ],
        },
        explanation: 'Isso! 1,20 e 1,05: na casa dos décimos, 2 é mais que 0.',
      },
    }),
  ],
  20: [
    novo4({
      prompt: 'Encha o saco com 8 bolinhas para a vermelha ter mais chance de sair.',
      hints: ['Ponha mais vermelhas do que cada uma das outras cores.'],
      rever: 'No vídeo: tem mais chance o que aparece mais vezes entre tudo o que pode sair.',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'saco',
            cores: ['vermelho', 'azul', 'amarelo'],
            total: 8,
            regra: 'mais',
            cor: 0,
          },
        },
        painel: {
          titulo: 'O saco',
          linhas: ['8 bolinhas ao todo.', 'A vermelha com mais chance.'],
        },
        depois: {
          pergunta: 'Você tira uma sem olhar. É certeza que sai vermelha?',
          cartas: [
            'Sim, porque há mais vermelhas',
            'Não: outra cor também pode sair',
            'Sim, se mexer bem o saco',
          ],
        },
        plano: ['Encher o saco', 'Pensar na chance'],
      },
      solution: {
        acerto: 'A vermelha tem mais chance.',
        depois: {
          certa: 1,
          porques: [
            'Mais chance não é certeza. O que mais há no saco?',
            '',
            'Mexer não muda o que há no saco.',
          ],
        },
        explanation: 'Isso! Ter mais chance não é ter certeza, enquanto houver outra cor no saco.',
      },
    }),
    novo4({
      prompt: 'A roleta tem 8 partes iguais. Pinte 5 delas.',
      hints: ['Todas as partes têm o mesmo tamanho, então têm a mesma chance.'],
      rever: 'No vídeo: a chance é uma fração: as partes que servem, entre todas as partes iguais.',
      config: {
        quadro: { tipo: 'ano', quadro: { tipo: 'pintar', forma: 'roda', partes: 8, alvo: 5 } },
        painel: {
          titulo: 'A chance',
          linhas: ['Parar numa parte pintada:', '[] em []', 'Parar numa sem pintura:', '[] em 8'],
        },
        lacunas: [{ max: 2 }, { max: 2 }, { max: 2 }],
        pede: 'Quantas partes servem para parar na cor?',
        plano: ['Pintar a roleta', 'Escrever a chance'],
      },
      solution: {
        acerto: 'A roleta está pintada.',
        registro: [
          { certo: 5, outro: 'Conte as partes pintadas.' },
          {
            certo: 8,
            erros: [{ valor: 3, fala: '3 são só as sem pintura. Conte todas as partes.' }],
            outro: 'Conte todas as partes da roleta.',
          },
          {
            certo: 3,
            erros: [{ valor: 5, fala: 'Essas são as pintadas. Conte as outras.' }],
            outro: 'Conte as partes que ficaram sem pintura.',
          },
        ],
        explanation: 'Isso! 5 em 8 é a fração 5/8. E 3/8 é a chance de parar fora da cor.',
      },
    }),
  ],
  // ── Módulo 5 · Preços, por cento e proporção ──
  21: [
    novo5({
      prompt: 'O lanche custa R$ 3,80 e o suco, R$ 2,65. Junte as fichas e troque.',
      hints: [
        'Dez décimos viram um inteiro.',
        'A vírgula fica sempre depois da casa das unidades.',
      ],
      rever: 'No vídeo: vírgula embaixo de vírgula, e cada casa com a sua.',
      config: {
        quadro: { tipo: 'fichas', maior: 1, menor: -2, a: 380, b: 265 },
        painel: { titulo: 'A cantina', linhas: ['3,80 + 2,65', '= R$ []'] },
        lacunas: [{ max: 6, decimais: 2 }],
        pede: 'Escreva quanto custam os dois juntos, com a vírgula.',
        plano: ['Juntar e trocar', 'Escrever a soma'],
      },
      solution: {
        acerto: 'Nenhuma casa ficou com dez fichas.',
        registro: [
          {
            certo: 645,
            erros: [
              { valor: 545, fala: 'Faltou o inteiro que veio da troca dos décimos.' },
              semVirgula(645),
              { valor: 6450, fala: 'A vírgula fica depois da casa das unidades.' },
            ],
            outro: 'Leia as fichas de cada casa, com a vírgula depois das unidades.',
          },
        ],
        explanation: 'R$ 6,45! Catorze décimos viraram 1 inteiro e 4 décimos.',
      },
    }),
    novo5({
      prompt: 'Dedé paga R$ 6,45 com uma nota de R$ 10,00. Monte o troco.',
      hints: ['Complete aos poucos: de 6,45 a 6,50, depois a 7,00, depois a 10,00.'],
      rever:
        'No vídeo: o troco é o que falta para chegar do preço até o dinheiro que a pessoa deu.',
      config: {
        quadro: {
          tipo: 'dinheiro',
          modo: 'troco',
          pecas: [500, 200, 100, 50, 10, 5],
          alvo: 1000,
          preco: 645,
        },
        painel: { titulo: 'O troco', linhas: ['10,00 − 6,45', '= R$ []'] },
        lacunas: [{ max: 6, decimais: 2 }],
        pede: 'Quanto deu o troco? Escreva com a vírgula.',
        plano: ['Montar o troco', 'Escrever o valor'],
      },
      solution: {
        acerto: 'De R$ 6,45 você chegou a R$ 10,00.',
        registro: [
          {
            certo: 355,
            erros: [
              { valor: 455, fala: '6,45 mais 4,55 passa de 10,00. Conte de novo as moedas.' },
              { valor: 445, fala: '6,45 mais 4,45 passa de 10,00. Conte de novo as moedas.' },
              semVirgula(355),
            ],
            outro: 'Some as notas e as moedas do troco.',
          },
        ],
        explanation: 'R$ 3,55 de troco! Confira: 6,45 + 3,55 = 10,00.',
      },
    }),
    novo5({
      nome: CRIE_O_SEU,
      prompt: 'Invente uma compra. Toque em cada espaço para escolher.',
      hints: ['Complete do preço até a nota: primeiro os centavos, depois os reais.'],
      rever:
        'No vídeo: o troco é o que falta para chegar do preço até o dinheiro que a pessoa deu.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['Debinha', 'Dedé', 'Zappy'] },
            { texto: 'comprou' },
            { opcoes: ['um caderno', 'um estojo', 'um gibi', 'uma régua'] },
            { texto: 'por' },
            { numero: { min: 250, max: 1950, passo: 50, jeito: 'centavos' } },
            { texto: 'e pagou com uma nota de' },
            { numero: { min: 2000, max: 5000, passo: 3000, jeito: 'centavos' } },
            { texto: '.' },
          ],
          conta: { op: '-', a: 1, b: 0 },
        },
        painel: { titulo: 'O troco', linhas: ['Recebeu de volta:', 'R$ []'] },
        lacunas: [{ max: 6, decimais: 2, daConta: true }],
        pede: 'Quanto voltou de troco? Escreva com a vírgula.',
        plano: ['Inventar a compra', 'Calcular o troco'],
      },
      solution: {
        acerto: 'A compra está pronta.',
        registro: [{ outro: 'Comece no preço e complete até o valor da nota.' }],
        explanation: 'Troco certo! Somado ao preço, ele chega ao valor da nota.',
      },
    }),
  ],
  22: [
    novo5({
      prompt: 'Reparta R$ 10,00 entre 4 amigos, com a mesma quantia para cada um.',
      hints: ['Dê primeiro R$ 2,00 a cada um. O que sobra vira moedas.'],
      rever: 'No vídeo: o real que sobra vira centavos e ainda dá para repartir.',
      config: {
        quadro: {
          tipo: 'dinheiro',
          modo: 'repartir',
          pecas: [500, 200, 100, 50, 25, 10],
          alvo: 1000,
          pessoas: 4,
        },
        painel: { titulo: 'Cada amigo', linhas: ['10,00 ÷ 4', '= R$ []'] },
        lacunas: [{ max: 6, decimais: 2 }],
        pede: 'Quanto cada amigo recebeu? Escreva com a vírgula.',
        plano: ['Repartir tudo', 'Escrever o valor'],
      },
      solution: {
        acerto: 'Não sobrou nada na mesa.',
        registro: [
          {
            certo: 250,
            erros: [
              { valor: 200, fala: 'E os centavos que você deu a cada um?' },
              { valor: 1000, fala: 'R$ 10,00 é o total. Some só o de um amigo.' },
              semVirgula(250),
            ],
            outro: 'Some o que está na frente de um amigo.',
          },
        ],
        explanation: 'R$ 2,50 para cada um! Confira: 4 × 2,50 = 10,00.',
      },
    }),
    novo5({
      prompt: 'O tênis custa R$ 90,00 à vista ou 4 parcelas de R$ 25,00. Junte as parcelas.',
      hints: ['Some 25,00 quatro vezes, ou faça 4 × 25.'],
      rever: 'No vídeo: some todas as parcelas antes de comparar com o preço à vista.',
      config: {
        quadro: {
          tipo: 'vezes',
          nome: 'parcela',
          valor: 2500,
          vezes: 4,
          contra: { nome: 'À vista', valor: 9000 },
        },
        painel: {
          titulo: 'O preço do tênis',
          linhas: ['À vista: R$ 90,00', 'Em 4 parcelas: R$ []', 'Diferença: R$ []'],
        },
        lacunas: [
          { max: 7, decimais: 2 },
          { max: 7, decimais: 2 },
        ],
        pede: 'Quanto dão as 4 parcelas juntas?',
        depois: {
          pergunta: 'Antes de comprar, qual pergunta ajuda mais?',
          cartas: [
            'Eu preciso mesmo disso?',
            'Dá para pagar em mais vezes?',
            'Qual cor está na moda?',
          ],
        },
        plano: ['Juntar as parcelas', 'Comparar os preços', 'Pensar na compra'],
      },
      solution: {
        acerto: 'As 4 parcelas estão na mesa.',
        registro: [
          {
            certo: 10_000,
            erros: [
              { valor: 2500, fala: 'R$ 25,00 é uma parcela só. São 4.' },
              { valor: 1_000_000, fala: 'Falta a vírgula. Ela separa os reais dos centavos.' },
            ],
            outro: 'Some R$ 25,00 quatro vezes.',
          },
          {
            certo: 1000,
            erros: [
              { valor: 19_000, fala: 'A diferença é quanto um passa do outro. Tire, não some.' },
              { valor: 100_000, fala: 'Falta a vírgula. Ela separa os reais dos centavos.' },
            ],
            outro: 'Tire R$ 90,00 do total das parcelas.',
          },
        ],
        depois: {
          certa: 0,
          porques: [
            '',
            'Mais parcelas não deixam o tênis mais barato.',
            'A moda passa, e a conta fica. O que vem antes de escolher a cor?',
          ],
        },
        explanation: 'Isso! Em parcelas são R$ 10,00 a mais. E a primeira pergunta é se precisa.',
      },
    }),
    novo5({
      nome: CRIE_O_SEU,
      prompt: 'Invente um problema de preço. Toque em cada espaço para escolher.',
      hints: ['Multiplique os reais inteiros primeiro. Depois os centavos.'],
      rever:
        'No vídeo: três sucos de quatro e cinquenta são três vezes o quatro e três vezes o cinquenta.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['Dedé', 'Debinha', 'Júlio'] },
            { texto: 'comprou' },
            { numero: { min: 2, max: 6, passo: 1 } },
            { opcoes: ['sucos', 'cadernos', 'pães de queijo'] },
            { texto: 'por' },
            { numero: { min: 150, max: 950, passo: 50, jeito: 'centavos' } },
            { texto: 'cada um.' },
          ],
          conta: { op: '×', a: 0, b: 1 },
        },
        painel: { titulo: 'O total', linhas: ['Pagou ao todo:', 'R$ []'] },
        lacunas: [{ max: 6, decimais: 2, daConta: true }],
        pede: 'Quanto pagou por tudo? Escreva com a vírgula.',
        plano: ['Inventar o problema', 'Calcular o total'],
      },
      solution: {
        acerto: 'O problema está pronto.',
        registro: [
          { outro: 'Some o preço uma vez para cada coisa comprada. Cuidado com os centavos.' },
        ],
        explanation: 'Total certo! Você inventou e resolveu um problema de preço.',
      },
    }),
  ],
  23: [
    novo5({
      prompt: 'Pinte 75% na primeira barra e 10% na segunda. Escolha o corte de cada uma.',
      hints: ['75% são três quartos.', '10% é uma parte de dez.'],
      rever: 'No vídeo: cem por cento é o inteiro, e vinte e cinco por cento é um quarto dele.',
      config: {
        quadro: {
          tipo: 'posicoes',
          desenho: 'barra',
          de: 0,
          ate: 1,
          inteiro: '100%',
          linhas: [
            { rotulo: '75%', n: 75, d: 100, cortes: [2, 4, 10] },
            { rotulo: '10%', n: 10, d: 100, cortes: [2, 4, 10] },
          ],
        },
        painel: {
          titulo: 'A barra vale 40',
          linhas: ['100% são 40', '75% são []', '10% são []'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'Se a barra inteira vale 40, quanto valem 75%?',
        plano: ['Pintar as barras', 'Calcular as partes'],
      },
      solution: {
        acerto: 'As duas partes estão pintadas.',
        registro: [
          {
            certo: 30,
            erros: [
              { valor: 10, fala: '10 é um quarto só. 75% são três quartos.' },
              { valor: 75, fala: '75 é por cento. Quanto é isso de 40?' },
              { valor: 20, fala: '20 é a metade, 50%. Falta mais um quarto.' },
            ],
            outro: 'Reparta 40 em 4 e conte 3 partes.',
          },
          {
            certo: 4,
            erros: [{ valor: 10, fala: '10 é por cento. Quanto é isso de 40?' }],
            outro: 'Reparta 40 em 10 e conte uma parte.',
          },
        ],
        explanation: 'Isso! Três quartos de 40 são 30, e um décimo de 40 são 4.',
      },
    }),
    antes5(13, 1, { rever: 'No vídeo: depois do aumento, o inteiro é outro.' }),
  ],
  24: [
    novo5({
      prompt: 'Debinha tem o dobro de Dedé, e a prima deles tem o triplo de Dedé. Ponha as barras.',
      hints: ['O dobro são duas barras iguais à de Dedé. O triplo são três.'],
      rever: 'No vídeo: o dobro são duas barras iguais, e o triplo são três.',
      config: {
        quadro: {
          tipo: 'razao',
          coisa: 'figurinhas',
          parte: 6,
          linhas: [
            { nome: 'Dedé', vezes: 1 },
            { nome: 'Debinha', vezes: 2 },
            { nome: 'Prima', vezes: 3 },
          ],
        },
        painel: {
          titulo: 'As figurinhas',
          linhas: ['Dedé: 6', 'Debinha: []', 'Prima: []'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'Cada barra vale 6. Quantas Debinha tem?',
        plano: ['Pôr as barras', 'Contar as figurinhas'],
      },
      solution: {
        acerto: 'As barras contam a história.',
        registro: [
          {
            certo: 12,
            erros: [{ valor: 8, fala: 'O dobro é 2 vezes 6, e não 2 a mais.' }],
            outro: 'São duas barras de 6.',
          },
          {
            certo: 18,
            erros: [
              { valor: 9, fala: 'O triplo é 3 vezes 6, e não 3 a mais.' },
              { valor: 36, fala: 'O triplo é de Dedé, que tem 6. Não é de Debinha.' },
            ],
            outro: 'São três barras de 6.',
          },
        ],
        explanation: 'Isso! 2 × 6 = 12 e 3 × 6 = 18.',
      },
    }),
    novo5({
      prompt: 'Reparta 36 figurinhas: Debinha fica com o triplo de Dedé.',
      hints: [
        'Uma barra para Dedé e três para Debinha. Quantas barras são ao todo?',
        'Aumente o valor da barra até o total dar 36.',
      ],
      rever: 'No vídeo: conte quantas barras iguais há ao todo e só depois reparta.',
      config: {
        quadro: {
          tipo: 'razao',
          coisa: 'figurinhas',
          parte: 9,
          total: 36,
          linhas: [
            { nome: 'Dedé', vezes: 1 },
            { nome: 'Debinha', vezes: 3 },
          ],
        },
        painel: { titulo: '36 ao todo', linhas: ['Dedé: []', 'Debinha: []'] },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'Com quantas Dedé ficou?',
        plano: ['Pôr as barras', 'Contar de cada um'],
      },
      solution: {
        acerto: 'As barras somam 36.',
        registro: [
          {
            certo: 9,
            erros: [
              { valor: 12, fala: 'São 4 barras iguais ao todo, e não 3. Conte a de Dedé também.' },
              { valor: 18, fala: '18 é a metade. As partes não são iguais.' },
            ],
            outro: 'Veja quanto vale uma barra.',
          },
          {
            certo: 27,
            erros: [{ valor: 24, fala: '3 barras de 8 dariam 24. Quanto vale cada barra aqui?' }],
            outro: 'São três barras iguais à de Dedé.',
          },
        ],
        explanation: 'Isso! São 4 barras de 9: 9 para Dedé e 27 para Debinha. Juntas, 36.',
      },
    }),
  ],
  25: [
    novo5({
      prompt: 'A receita serve 4 pessoas. Complete a tabela para 2 e para 6 pessoas.',
      hints: ['2 pessoas são a metade de 4.', '6 pessoas são 3 vezes 2 pessoas.'],
      rever: 'No vídeo: ache primeiro quanto vale para uma parte menor e depois multiplique.',
      config: {
        quadro: {
          tipo: 'proporcao',
          coisa: 'pessoas',
          colunas: [4, 2, 6],
          linhas: [
            { nome: 'farinha', unidade: 'xícaras', valores: [6, 3, 9], passo: 1 },
            { nome: 'ovos', valores: [2, 1, 3], passo: 1 },
            { nome: 'leite', unidade: 'mL', valores: [400, 200, 600], passo: 100 },
          ],
        },
        painel: {
          titulo: 'Para 10 pessoas',
          linhas: ['[] xícaras de farinha', '[] ovos'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'E para 10 pessoas? Quantas xícaras de farinha?',
        plano: ['Completar a tabela', 'Ir além da tabela'],
      },
      solution: {
        acerto: 'A tabela cresceu junto.',
        registro: [
          {
            certo: 15,
            erros: [
              { valor: 12, fala: '10 pessoas são 5 vezes 2 pessoas. Multiplique, não some.' },
              { valor: 13, fala: 'Some a receita de 4 com a de 6: 6 e 9 xícaras.' },
            ],
            outro: '10 pessoas são 5 vezes 2 pessoas. Quantas xícaras para 2?',
          },
          {
            certo: 5,
            erros: [{ valor: 8, fala: '10 pessoas são 5 vezes 2 pessoas. Multiplique, não some.' }],
            outro: 'Para 2 pessoas é 1 ovo. E para 5 vezes isso?',
          },
        ],
        explanation: 'Isso! 5 vezes a receita de 2 pessoas: 15 xícaras e 5 ovos.',
      },
    }),
    novo5({
      prompt: 'O que cresce junto e o que não cresce? Leve cada história ao seu lugar.',
      hints: ['Se dobrar um, o outro dobra também?'],
      rever: 'No vídeo: nem tudo cresce junto. Pergunte sempre: se eu dobrar um, o outro dobra?',
      config: {
        quadro: {
          tipo: 'ano',
          quadro: {
            tipo: 'separar',
            itens: [
              { texto: 'cadernos e o preço deles' },
              { texto: 'crianças andando juntas e o tempo do caminho' },
              { texto: 'bolos e os ovos da receita' },
              { texto: 'pessoas no cinema e a duração do filme' },
            ],
            destinos: [{ texto: 'Cresce junto' }, { texto: 'Não cresce junto' }],
          },
        },
        painel: {
          titulo: 'Os cadernos',
          linhas: ['5 cadernos: R$ 40', '1 caderno: R$ []', '3 cadernos: R$ []'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'O preço cresce junto. Se 5 cadernos custam 40 reais, quanto custa 1?',
        plano: ['Separar as histórias', 'Calcular o que cresce'],
      },
      solution: {
        certo: [0, 1, 0, 1],
        porItem: [
          'Com o dobro de cadernos, o preço dobra.',
          'Elas andam ao mesmo tempo: o caminho leva o mesmo tempo.',
          'Com o dobro de bolos, os ovos dobram.',
          'O filme dura o mesmo com muita ou pouca gente.',
        ],
        acerto: 'Cada história está no seu lugar.',
        registro: [
          {
            certo: 8,
            erros: [{ valor: 36, fala: 'Não é tirar 4: reparta os 40 reais entre os 5 cadernos.' }],
            outro: 'Reparta 40 em 5 partes iguais.',
          },
          {
            certo: 24,
            erros: [{ valor: 38, fala: 'Não é tirar 2: multiplique o preço de um por 3.' }],
            outro: 'Multiplique o preço de um caderno por 3.',
          },
        ],
        explanation: 'Isso! Achando o preço de um, dá para achar o de quantos quiser.',
      },
    }),
  ],
  // ── Módulo 6 · Mapas, caminhos e tamanhos ──
  26: [
    antes6(14, 1, {
      rever: 'No vídeo: cada centímetro do mapa vale muitos centímetros de verdade.',
    }),
    antes6(14, 2, {
      rever: 'No vídeo: cem centímetros fazem um metro.',
      config: { cm: 4, cartas: [3, 4, 5] },
      solution: {
        medida: {
          certo: 4,
          erros: [
            { valor: 3, fala: 'O segmento passa do 3. Olhe na régua onde ele termina.' },
            { valor: 5, fala: 'O segmento termina antes do 5. Olhe na régua.' },
          ],
        },
        registro: [
          {
            certo: 160,
            erros: [
              { valor: 16_000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 1600, fala: '1 m tem 100 cm, não 10.' },
              { valor: 16, fala: '1 m tem 100 cm, não 1.000.' },
            ],
            outro: 'Primeiro os centímetros de verdade. Depois, cada 100 cm é 1 m.',
          },
        ],
        falas: [
          'Agora a escala é 1 : 4.000. Meça o segmento com a régua.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 4 cm. Cada cm do mapa vale 4.000 cm de verdade. Toque em cada cm.',
          'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
        ],
        explanation: 'Isso! 4 × 4.000 cm = 16.000 cm, que são 160 m.',
      },
    }),
  ],
  27: [
    novo6({
      prompt: 'Ache no mapa a casa B3. Depois, E1 e D4.',
      hints: [
        'A letra diz a coluna. O número diz a linha.',
        'Desça pela coluna até a linha certa.',
      ],
      rever: 'No vídeo: primeiro a letra da coluna, depois o número da linha.',
      config: {
        quadro: {
          tipo: 'mapa',
          estilo: 'casas',
          modo: 'achar',
          colunas: 6,
          linhas: 5,
          lugares: [
            { nome: 'escola', desenho: 'escola', onde: [1, 2] },
            { nome: 'padaria', desenho: 'padaria', onde: [4, 0] },
            { nome: 'praça', desenho: 'praca', onde: [3, 3] },
            { nome: 'biblioteca', desenho: 'biblioteca', onde: [4, 2] },
            { nome: 'mercado', desenho: 'mercado', onde: [0, 4] },
            { nome: 'lago', desenho: 'lago', onde: [2, 1] },
          ],
          pedidos: [
            [1, 2],
            [4, 0],
            [3, 3],
          ],
        },
        painel: { titulo: 'Procure', linhas: ['1. B3', '2. E1', '3. D4'] },
        depois: {
          pergunta: 'E a biblioteca? Em que casa do mapa ela fica?',
          cartas: ['E3', 'C5', 'F3'],
        },
        plano: ['Achar os lugares', 'Dizer o lugar'],
      },
      solution: {
        acerto: 'Você achou a escola, a padaria e a praça.',
        depois: {
          certa: 0,
          porques: [
            '',
            'Primeiro vem a letra da coluna. Suba da biblioteca até a letra.',
            'Suba da biblioteca até o alto. Que letra está lá?',
          ],
        },
        explanation: 'E3! Coluna E, linha 3. Uma planilha usa esse mesmo jeito.',
      },
    }),
    novo6({
      prompt: 'Siga as ordens e trace o caminho, casa por casa, até o lugar secreto.',
      hints: ['Vire à direita de quem está andando, e não do mapa.'],
      rever: 'No vídeo: a direita é sempre a de quem anda, mesmo quando ele anda para baixo.',
      config: {
        quadro: {
          tipo: 'mapa',
          estilo: 'casas',
          modo: 'seguir',
          colunas: 7,
          linhas: 5,
          lugares: [
            { nome: 'biblioteca', desenho: 'biblioteca', onde: [1, 4] },
            { nome: 'mercado', desenho: 'mercado', onde: [5, 4] },
            { nome: 'padaria', desenho: 'padaria', onde: [6, 1] },
            { nome: 'escola', desenho: 'escola', onde: [0, 2] },
          ],
          inicio: { onde: [0, 0], olha: 1 },
          ordens: [3, 11, 3, 11, 1, 12, 1, 11, 1],
          cheias: [],
        },
        painel: {
          titulo: 'As ordens',
          linhas: ['Comece em A1, olhando', 'para a direita do mapa.'],
        },
        depois: {
          pergunta: 'Aonde o caminho levou?',
          cartas: ['Ao mercado', 'À biblioteca', 'À padaria'],
        },
        plano: ['Traçar o caminho', 'Dizer aonde chegou'],
      },
      solution: {
        acerto: 'O caminho está certo.',
        depois: {
          certa: 1,
          porques: [
            'O mercado fica para o outro lado. Olhe a última casa do caminho.',
            '',
            'A padaria fica bem mais para cima. Olhe a última casa do caminho.',
          ],
        },
        explanation: 'Chegou à biblioteca! Você virou sempre pelo lado de quem anda.',
      },
    }),
    novo6({
      nome: DESAFIO,
      prompt: 'Agora você dá as ordens. Leve o robô até a praça sem bater nas casas.',
      hints: ['Olhe para onde o robô está virado antes de mandar virar.'],
      rever: 'No vídeo: virar muda para onde a pessoa olha, e andar muda o lugar.',
      config: {
        quadro: {
          tipo: 'mapa',
          estilo: 'casas',
          modo: 'montar',
          colunas: 7,
          linhas: 5,
          lugares: [
            { nome: 'praça', desenho: 'praca', onde: [5, 3] },
            { nome: 'casa', desenho: 'casa', onde: [2, 2] },
            { nome: 'casa', desenho: 'casa', onde: [3, 1] },
            { nome: 'casa', desenho: 'casa', onde: [4, 3] },
          ],
          inicio: { onde: [0, 1], olha: 1 },
          destino: [5, 3],
          cheias: [
            [2, 2],
            [3, 1],
            [4, 3],
          ],
        },
        painel: { titulo: 'As ruas', linhas: ['Leve o robô de A2 até F4.'] },
        depois: {
          pergunta: 'Como se chamam duas ruas que nunca se encontram?',
          cartas: ['Perpendiculares', 'Paralelas', 'Transversais'],
        },
        plano: ['Montar as ordens', 'Dar nome às ruas'],
      },
      solution: {
        acerto: 'O robô chegou à praça.',
        depois: {
          certa: 1,
          porques: [
            'Perpendiculares se cruzam e fazem um canto reto.',
            '',
            'A transversal corta as outras ruas.',
          ],
        },
        explanation: 'Isso! Paralelas andam lado a lado, sempre com a mesma distância.',
      },
    }),
  ],
  28: [
    novo6({
      prompt: 'Ache na malha o ponto (4, 1). Depois, o (1, 4) e o (6, 3).',
      hints: ['O primeiro número anda para a direita. O segundo sobe.'],
      rever: 'No vídeo: primeiro ande para a direita, depois para cima.',
      config: {
        quadro: {
          tipo: 'mapa',
          estilo: 'pontos',
          modo: 'achar',
          colunas: 8,
          linhas: 6,
          lugares: [],
          pedidos: [
            [4, 1],
            [1, 4],
            [6, 3],
          ],
        },
        painel: { titulo: 'Procure', linhas: ['1. (4, 1)', '2. (1, 4)', '3. (6, 3)'] },
        depois: {
          pergunta: '(4, 1) e (1, 4) usam os mesmos números. São o mesmo lugar?',
          cartas: ['São, porque os números são iguais', 'Não: a ordem muda o lugar', 'Só às vezes'],
        },
        plano: ['Achar os pontos', 'Comparar os pontos'],
      },
      solution: {
        acerto: 'Os três pontos estão marcados.',
        depois: {
          certa: 1,
          porques: [
            'Olhe a malha: os dois pontos estão longe um do outro.',
            '',
            'Com 4 e 1 trocados, o lugar muda sempre. Olhe a malha.',
          ],
        },
        explanation: 'Isso! O primeiro número anda para a direita e o segundo sobe.',
      },
    }),
    novo6({
      prompt: 'Leve o robô do ponto (1, 1) ao ponto (6, 4). Ele começa olhando para cima.',
      hints: ['Conte quanto falta para cima e quanto falta para a direita.'],
      rever: 'No vídeo: para mudar de lugar, conte quanto anda para a direita e quanto sobe.',
      config: {
        quadro: {
          tipo: 'mapa',
          estilo: 'pontos',
          modo: 'montar',
          colunas: 8,
          linhas: 6,
          lugares: [{ nome: 'bandeira', desenho: 'bandeira', onde: [6, 4] }],
          inicio: { onde: [1, 1], olha: 0 },
          destino: [6, 4],
        },
        painel: {
          titulo: 'De (1, 1) a (6, 4)',
          linhas: ['Para a direita: []', 'Para cima: []'],
        },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Quantos passos para a direita separam os dois pontos?',
        plano: ['Levar o robô', 'Contar os passos'],
      },
      solution: {
        acerto: 'O robô chegou ao (6, 4).',
        registro: [
          {
            certo: 5,
            erros: [{ valor: 6, fala: 'O robô saiu do 1, e não do 0.' }],
            outro: 'Do 1 até o 6, quantos passos?',
          },
          {
            certo: 3,
            erros: [{ valor: 4, fala: 'O robô saiu do 1, e não do 0.' }],
            outro: 'Do 1 até o 4, quantos passos?',
          },
        ],
        explanation: 'Isso! 5 para a direita e 3 para cima levam do (1, 1) ao (6, 4).',
      },
    }),
  ],
  29: [
    antes6(10, 1, {
      rever: 'No vídeo: em cada encontro, some as entradas: a de baixo e a da esquerda.',
    }),
    antes6(10, 2, { rever: 'No vídeo: nas bordas só existe um caminho, sempre reto.' }),
  ],
  30: [
    novo6({
      prompt: 'Desenhe a casinha duas vezes maior. Ligue os pontos e feche a figura.',
      hints: [
        'Conte cada lado da casinha e dobre.',
        'O telhado também dobra: na largura e na altura.',
      ],
      rever: 'No vídeo: a mesma regra vale para todos os lados.',
      config: {
        quadro: {
          tipo: 'desenhar',
          colunas: 13,
          linhas: 9,
          pede: 'escala',
          escala: [2, 1],
          modelo: [
            [1, 7],
            [1, 5],
            [2, 4],
            [3, 5],
            [3, 7],
          ],
          exemplo: [
            [6, 7],
            [6, 3],
            [8, 1],
            [10, 3],
            [10, 7],
          ],
        },
        painel: { titulo: 'O dobro', linhas: ['A casinha tem 2 de largura.', 'A nova tem [].'] },
        lacunas: [{ max: 2 }],
        pede: 'Que largura ficou a casinha nova?',
        depois: {
          pergunta: 'E os cantos da casinha, mudaram?',
          cartas: ['Sim, dobraram', 'Não, continuam iguais', 'Só os do telhado mudaram'],
        },
        plano: ['Desenhar o dobro', 'Conferir a medida', 'Olhar os cantos'],
      },
      solution: {
        acerto: 'A casinha dobrou sem entortar.',
        registro: [{ certo: 4, outro: 'Conte os espaços da parte de baixo da sua casinha.' }],
        depois: {
          certa: 1,
          porques: [
            'Se os cantos abrissem, a casinha entortaria. Compare os dois desenhos.',
            '',
            'Compare a ponta dos dois telhados: a abertura é a mesma.',
          ],
        },
        explanation: 'Isso! Os lados dobraram, e os cantos ficaram iguais. A forma é a mesma.',
      },
    }),
    novo6({
      prompt: 'Uma destas fotos diminuiu sem deformar. Toque nela para medir.',
      hints: ['Divida a largura e a altura pelo mesmo número.'],
      rever: 'No vídeo: se só um lado muda, a foto deforma.',
      config: {
        quadro: {
          tipo: 'fotos',
          original: [6, 4],
          fotos: [
            [4, 2],
            [3, 4],
            [3, 2],
            [6, 2],
          ],
        },
        painel: {
          titulo: 'A foto certa',
          linhas: ['A primeira: 6 por 4', 'Cada lado foi dividido por []'],
        },
        lacunas: [{ max: 2 }],
        pede: 'De 6 por 4 a 3 por 2: cada lado foi dividido por quanto?',
        plano: ['Achar a foto', 'Dizer a regra'],
      },
      solution: {
        acerto: 'Essa não deformou.',
        registro: [
          {
            certo: 2,
            erros: [{ valor: 3, fala: 'De 6 para 3 é a metade. E de 4 para 2?' }],
            outro: '6 dividido por quanto dá 3?',
          },
        ],
        explanation: 'Isso! 6 ÷ 2 = 3 e 4 ÷ 2 = 2. A mesma regra nas duas medidas.',
      },
    }),
  ],
}
