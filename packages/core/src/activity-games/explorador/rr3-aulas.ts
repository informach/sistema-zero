import { AULAS_VISIONARIO_BASE } from '../aulas-visionario'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type MudaRea, momentoDe, type PassoRea, realizador, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador do grupo rr3, que reaproveitam o brinquedo do
 * Visionário: R36←V15, R37←V16, R38←V11, R40←V08, R41←V09, R42←V10, R43←V17, R44←V19, R45←V20,
 * R47←V23, R48←V27, R49←V35, R50←V36, R51←V37 e R52←V38.
 *
 * Os protótipos (`gen-aulas-rea/rNN.py`, canvas de 19/12/2026) são os do Visionário com o mesmo
 * brinquedo (conferido linha a linha contra `gen-aulas-vis/vNN.py`): os mesmos números, plano,
 * falas, dicas e festa. Mudam o tema (o do módulo do Realizador), a previsão em R40–R45 e o passo
 * final: no lugar da fronteira (`FRONTEIRA`), a situação nova (`SITUACAO`). Fora isso, só o
 * "No vídeo:" do segundo momento muda, em R43 e R45 (`muda`). Por isso cada momento parte do
 * momento do Visionário correspondente e passa por `realizador` com o tema, a previsão e a
 * situação do protótipo. A fala da razão certa é a da festa (`explanation`).
 *
 * Nas aulas 48 a 52 (2 vídeos) o "Faça você" fica no fim da aula; o momento 1 é a verificação do
 * vídeo 2 e o momento 2 troca os dados, como no Visionário.
 */

const par = (
  aula: number,
  aulaVisionario: number,
  [m1, m2]: readonly [PassoRea, PassoRea],
  [muda1, muda2]: readonly [MudaRea, MudaRea] = [{}, {}],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  realizador(momentoDe(AULAS_VISIONARIO_BASE, aulaVisionario, 1), temaRealizador(aula), m1, muda1),
  realizador(momentoDe(AULAS_VISIONARIO_BASE, aulaVisionario, 2), temaRealizador(aula), m2, muda2),
]

export const RR3_AULAS: AulasFaiscaDoGrupo = {
  // R36 · Mesma forma, medidas que mudam por fatores (base V15)
  36: par(36, 15, [
    {
      prever: {
        perg: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
        ops: ['2 cópias', '4 cópias', '8 cópias'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma foto de 10 cm × 15 cm vai ser ampliada com os dois lados multiplicados por 2. Quantas vezes a área aumenta?',
        metodos: [
          {
            t: 'Dobrar: a área aumenta 2 vezes',
            fala: '× 2 vale para cada lado. A área usa os dois lados, e os dois dobram juntos.',
          },
          {
            t: 'Pedir o orçamento na gráfica',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto a área cresce.',
          },
          {
            t: 'Usar o fator ao quadrado: 2 × 2',
            fala: 'É a mesma matemática da aula: lados × 2, área × 4. 150 cm² viram 600 cm².',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que a área multiplica por 4?',
        razoes: [
          {
            t: 'Porque a foto tem 4 cantos.',
            porque: 'Um triângulo tem 3 cantos e, com os lados × 2, a área também vira × 4.',
          },
          { t: 'Os dois lados dobram: 20 × 30 = 600, e 600 ÷ 150 = 4.', porque: '' },
          {
            t: 'Porque ampliar sempre multiplica a área por 4.',
            porque: 'Depende do fator: com os lados × 3, a área vira × 9, não × 4.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Agora o menor tem área 12. O número de cópias muda?',
        ops: ['Continua 4', 'Vira 8'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma parede de 12 m² gasta 2 litros de tinta. Outra, com a mesma forma, tem as medidas dobradas. Quantos litros ela gasta?',
        metodos: [
          {
            t: 'Área × 4: 48 m², então 8 litros',
            fala: 'É a mesma matemática da aula: medidas × 2, área × 4. São 48 m² e 8 litros.',
          },
          {
            t: 'Dobrar a tinta: 4 litros',
            fala: 'Dobrar vale para as medidas. A tinta segue a área, que cresce mais que o dobro.',
          },
          {
            t: 'Comprar uma lata a mais por garantia',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos litros a parede pede.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante os 8 litros?',
        razoes: [
          {
            t: 'Porque a tinta sempre dobra quando a parede cresce.',
            porque: 'Não há essa regra: com as medidas × 3, a área vira × 9, e a tinta também.',
          },
          {
            t: 'Porque 12 × 2 = 24 m².',
            porque: '24 m² seria dobrar uma medida só. Com as duas dobradas, 12 vira 48.',
          },
          {
            t: 'A tinta segue a área: 12 × 4 = 48 m², e 48 m² gastam 4 × 2 = 8 litros.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ]),
  // R37 · Distâncias com triângulos retângulos (base V16)
  37: par(37, 16, [
    {
      prever: {
        perg: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
        ops: ['Mais que 16', 'Exatamente 16', 'Menos que 16'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma escada de 5 m está apoiada num muro, com o pé a 3 m da parede. Até que altura do muro ela chega?',
        metodos: [
          {
            t: 'Fazer 5 − 3 = 2 m',
            fala: 'Tirar os comprimentos não vale: 2² + 3² = 13, não 25. A conta usa os quadrados.',
          },
          {
            t: 'Fazer 5² − 3² = 16 e tirar a raiz',
            fala: 'É a mesma matemática da aula: 25 − 9 = 16, e a raiz é 4. A escada chega a 4 m.',
          },
          {
            t: 'Encostar a escada e conferir no olho',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede a altura antes de subir.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que usar os quadrados aqui?',
        razoes: [
          {
            t: 'Muro e chão formam ângulo reto, e a escada é a hipotenusa: 3² + 4² = 5².',
            porque: '',
          },
          {
            t: 'Porque toda escada forma um triângulo.',
            porque: 'Formar triângulo não basta: sem ângulo reto, a² + b² = c² não vale.',
          },
          {
            t: 'Porque 3, 4 e 5 são números seguidos.',
            porque: 'Ser seguido não garante: 4, 5 e 6 são seguidos, e 16 + 25 = 41, não 36.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
        ops: ['Dobra', 'Não dobra'],
        certo: 0,
      },
      situacao: {
        contexto:
          'A tela de uma TV tem 100 cm de diagonal e 60 cm de altura. Qual é a largura da tela?',
        metodos: [
          {
            t: 'Fazer 100² + 60² e tirar a raiz',
            fala: 'Aqui a diagonal é a hipotenusa. Somar os quadrados dá um lado maior que a diagonal.',
          },
          {
            t: 'Medir com uma fita na loja',
            fala: 'Faz sentido na vida, mas não responde: a diagonal e a altura já dão a largura.',
          },
          {
            t: 'Fazer 100² − 60² e tirar a raiz',
            fala: 'É a mesma matemática da aula: 10.000 − 3.600 = 6.400, e a raiz é 80. São 80 cm.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante os 80 cm?',
        razoes: [
          {
            t: 'Porque 100 − 60 = 40, e o dobro dá 80.',
            porque: 'Bate por acaso: com diagonal 13 e altura 5, daria 16, mas a largura é 12.',
          },
          { t: 'Conferindo: 60² + 80² = 3.600 + 6.400 = 10.000 = 100².', porque: '' },
          {
            t: 'Porque a largura é maior que a altura.',
            porque: 'Isso só diz que passa de 60: com 70, 60² + 70² = 8.500, não 10.000.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R38 · Ordem, repetição e restrições (base V11)
  38: par(38, 11, [
    {
      prever: {
        perg: '2 objetos iguais em 3 caixas. Quantas distribuições?',
        ops: ['Menos de 9', '9', 'Mais de 9'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Você vai marcar 2 folgas iguais em 3 semanas, e pode pôr as 2 na mesma semana. De quantos jeitos dá para marcar?',
        metodos: [
          {
            t: '3 × 3 = 9: cada folga escolhe a semana',
            fala: 'As folgas são iguais: folga 1 na semana A e 2 na B é o mesmo que o contrário.',
          },
          {
            t: 'Folgas e 2 separadores: 2 lugares em 4',
            fala: 'É a mesma matemática da aula: 4 × 3 ÷ 2 = 6 jeitos de marcar as folgas.',
          },
          {
            t: 'Marcar quando a chefia liberar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos jeitos existem.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que os separadores contam certo?',
        razoes: [
          {
            t: 'Porque são 2 folgas e 3 semanas: 2 × 3 = 6.',
            porque: 'Bate por acaso: com 3 folgas e 3 semanas, 3 × 3 = 9, mas são 10 jeitos.',
          },
          {
            t: 'Porque nenhuma semana pode ficar sem folga.',
            porque: 'Pode: as 2 folgas na mesma semana deixam outras vazias, e isso conta.',
          },
          {
            t: 'Cada fila de folgas e separadores é um jeito, e cada jeito vira uma só fila.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'De 2 para 4 objetos. As distribuições...',
        ops: ['Dobram', 'Mais que dobram', 'Menos que dobram'],
        certo: 1,
      },
      situacao: {
        contexto:
          '4 caixas iguais de água vão para 3 setores de uma obra, e algum setor pode ficar sem. Quantas distribuições existem?',
        metodos: [
          {
            t: '4 caixas e 2 separadores: 2 lugares em 6',
            fala: 'É a mesma matemática da aula: 6 × 5 ÷ 2 = 15 jeitos de distribuir.',
          },
          {
            t: 'Mandar mais para o setor que pedir',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas distribuições existem.',
          },
          {
            t: '3 × 3 × 3 × 3 = 81',
            fala: 'Isso trata as caixas como diferentes. Iguais, trocar duas de setor não muda nada.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante as 15 distribuições?',
        razoes: [
          {
            t: 'Porque a ordem dos setores não importa.',
            porque: 'Importa: 3 caixas no setor A e 1 no B é diferente de 1 no A e 3 no B.',
          },
          {
            t: 'Caixas iguais e setores com nome: cada fila de 6 lugares é uma distribuição.',
            porque: '',
          },
          {
            t: 'Porque nenhum setor fica vazio.',
            porque: 'Setor vazio entra: 4, 0, 0 é uma distribuição. Sem vazio seriam só 3.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R40 · Estrutura algébrica para economizar contas (base V08)
  40: par(40, 8, [
    {
      prever: {
        perg: 'Para achar o resto de x³ + 2x + 5 por x − 2, é preciso fazer a divisão toda?',
        ops: ['É preciso', 'Não é preciso'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um técnico cobra (h − 2) × R$ 40 + R$ 90 por h horas de serviço, com h ≥ 2. Quanto custa um serviço de 2 horas?',
        metodos: [
          {
            t: 'Trocar h por 2: o fator h − 2 zera',
            fala: 'É a mesma matemática da aula: em h = 2, h − 2 = 0 e a parcela some. Custa R$ 90.',
          },
          {
            t: 'Fazer 2 × 40 + 90 = R$ 170',
            fala: 'Isso troca h − 2 por 2. Em h = 2, h − 2 vale 0: a conta é 0 × 40 + 90.',
          },
          {
            t: 'Pedir orçamento a outro técnico',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto esta regra cobra.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante os R$ 90?',
        razoes: [
          {
            t: 'R$ 90 é a taxa de visita de todo técnico.',
            porque: 'Isso não está nos dados: o 90 sobra porque (2 − 2) × 40 = 0.',
          },
          { t: 'Em h = 2, h − 2 = 0: a parcela de R$ 40 por hora vira 0.', porque: '' },
          {
            t: 'Basta riscar os dois 2 da conta.',
            porque: 'Riscar parcelas não vale: a parcela some porque 0 × 40 = 0, pela conta.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Só os números mudaram: 4x e 4. O atalho de trocar x por 2 ainda serve?',
        ops: ['Serve', 'Não: tem de dividir'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Plano A: R$ 20 + R$ 5 por GB. Plano B: R$ 10 por GB. Com 4 GB, os dois dão R$ 40. Eles custam sempre igual?',
        metodos: [
          {
            t: 'Sim: deram igual com 4 GB',
            fala: 'Igual em 4 GB não é igual sempre: com 10 GB, A dá R$ 70 e B dá R$ 100.',
          },
          {
            t: 'Escolher o plano que os amigos usam',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é se as contas batem sempre.',
          },
          {
            t: 'Testar outro valor, como 10 GB',
            fala: 'É a mesma matemática da aula: com 10 GB, A = 70 e B = 100. Não custam sempre igual.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que 1 teste a mais já decide?',
        razoes: [
          { t: '"Sempre igual" exige bater em todo GB: 1 valor diferente já derruba.', porque: '' },
          {
            t: '10 GB é o uso mais comum.',
            porque: 'O uso não importa: com 5 GB, A dá R$ 45 e B dá R$ 50, também diferentes.',
          },
          {
            t: 'Se as contas batem em 1 valor, batem em todos.',
            porque: 'Não: batem em 4 GB, mas em 10 GB dão R$ 70 e R$ 100.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R41 · Sequências definidas pelo próximo passo (base V09)
  41: par(41, 9, [
    {
      prever: {
        perg: 'Você tem a₁ e a₂. Quantas somas faltam para chegar ao a₅?',
        ops: ['2', '3', '5'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma conta tem R$ 300 no mês 1. Todo mês entram R$ 150 e saem R$ 50 de tarifa. Qual é o saldo no mês 6?',
        metodos: [
          {
            t: 'Olhar o extrato do ano passado',
            fala: 'Faz sentido na vida, mas não responde: o saldo de agora vem da regra, mês a mês.',
          },
          {
            t: 'Fazer 300 + 6 × 100 = R$ 900',
            fala: 'Do mês 1 ao mês 6 são 5 passos, não 6: R$ 900 conta um mês a mais.',
          },
          {
            t: 'Somar 100 por mês: do mês 1 ao 6, 5 passos',
            fala: 'É a mesma ideia da aula: cada mês vem do anterior + 100. São 5 passos: R$ 800.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante os R$ 800?',
        razoes: [
          {
            t: 'Toda conta que cresce soma sempre o mesmo por mês.',
            porque:
              'Nem toda: com juros, cada mês soma mais que o anterior. Aqui a regra fixa é + 100.',
          },
          { t: 'Cada mês vem do anterior + 100, e do mês 1 ao 6 há 5 passos.', porque: '' },
          {
            t: 'São R$ 100 somados 6 vezes, uma por mês.',
            porque: '6 vezes dá R$ 900: o mês 1 já começa com R$ 300, sem passo antes dele.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'O a₂ passou de 3 para 4. O a₅ também sobe só 1?',
        ops: ['Sobe só 1', 'Sobe mais que 1'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um vídeo teve 200 visualizações no dia 1. A cada dia, as visualizações do dia dobram. Quantas no dia 5?',
        metodos: [
          {
            t: 'Seguir a regra: 400, 800, 1.600, 3.200',
            fala: 'É a mesma ideia da aula: cada dia vem do anterior pela regra. Do dia 1 ao 5, 4 dobras: 3.200.',
          },
          {
            t: 'Somar 200 por dia: 200 + 4 × 200',
            fala: 'Isso trata como PA. A regra dobra: o aumento cresce a cada dia, não é sempre 200.',
          },
          {
            t: 'Ver quanto vídeos parecidos tiveram',
            fala: 'Faz sentido na vida, mas não responde: a resposta sai da regra, dia a dia.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante as 3.200?',
        razoes: [
          { t: 'Cada dia é o dobro do anterior, e do dia 1 ao 5 há 4 dobras.', porque: '' },
          {
            t: 'Todo número que cresce aumenta sempre do mesmo tanto.',
            porque: 'Não aqui: de 200 para 400 sobe 200; de 1.600 para 3.200 sobe 1.600.',
          },
          {
            t: 'São 5 dias, então são 5 dobras.',
            porque: '5 dobras dariam 6.400: o dia 1 já tem 200, sem dobra antes dele.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R42 · Passar de exemplos para uma prova (base V10)
  42: par(42, 10, [
    {
      prever: {
        perg: 'Cada ímpar vira uma camada em L. Depois de 7 camadas, a figura é um quadrado?',
        ops: ['É um quadrado', 'Fica torta'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Numa obra, quem está num degrau da escada sempre consegue subir ao próximo. O pedreiro está no 1º degrau. Ele chega ao 30º?',
        metodos: [
          {
            t: 'Base e passo: está no 1º e sempre sobe 1',
            fala: 'É a mesma ideia da aula: a base (1º degrau) e o passo (ao próximo) levam a todos. Chega.',
          },
          {
            t: 'Subir até o 5º e concluir',
            fala: 'Até o 5º são só 5 exemplos. O que garante o 30º é o passo valer em todo degrau.',
          },
          {
            t: 'Ver se ele parece cansado',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o que as duas condições garantem.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante que ele chega ao 30º?',
        razoes: [
          {
            t: 'Ele já subiu 5 degraus sem problema.',
            porque:
              '5 exemplos não bastam: o que leva ao 30º é subir de qualquer degrau ao próximo.',
          },
          {
            t: 'Começa no 1º e, de qualquer degrau, sobe ao próximo: a cadeia não para.',
            porque: '',
          },
          {
            t: 'Escadas de obra têm no máximo 30 degraus.',
            porque: 'Isso nem está nos dados: com 50 degraus, a cadeia também chegaria ao fim.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Antes, 7 camadas uma a uma. Para valer em todo k, é preciso montar todas?',
        ops: ['É preciso', 'Não: basta o passo'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Num grupo de 20 pessoas, quem recebe um aviso repassa a quem ainda não recebeu. Ninguém recebeu ainda. Todos vão saber?',
        metodos: [
          {
            t: 'Sim: cada um repassa ao próximo',
            fala: 'O passo existe, mas ninguém recebeu: sem o 1º caso, a cadeia nem começa.',
          },
          {
            t: 'Conferir se alguém recebeu o 1º aviso',
            fala: 'É a mesma ideia da aula: sem a base, o passo não leva a ninguém. Assim, ninguém fica sabendo.',
          },
          {
            t: 'Esperar para ver o que acontece',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a regra garante.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que a resposta é não?',
        razoes: [
          {
            t: 'O passo só leva adiante se a cadeia começar: falta a base, o 1º aviso.',
            porque: '',
          },
          {
            t: '20 pessoas é gente demais para um aviso.',
            porque: 'O número não importa: com um 1º aviso, o repasse chegaria aos 20.',
          },
          {
            t: 'Se todos vão saber, então alguém já recebeu antes.',
            porque: 'Isso usa a conclusão como premissa: parte do que se quer provar.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R43 · Escolher coordenadas para revelar relações (base V17); muda o "No vídeo:" do momento 2
  43: par(
    43,
    17,
    [
      {
        prever: {
          perg: 'A em (0, 0) e B em (12, 16). A reta AB fica mais perto de 20 ou de 28?',
          ops: ['De 20', 'De 28'],
          certo: 0,
        },
        situacao: {
          contexto:
            'No mapa do bairro, em quadras, a farmácia está em (3, 1) e o mercado em (9, 9). Qual é a distância em linha reta entre eles?',
          metodos: [
            {
              t: 'Usar só o mercado: √(9 × 9 + 9 × 9)',
              fala: 'Isso mede de (0, 0) até o mercado. A farmácia não está na origem: use as diferenças 6 e 8.',
            },
            {
              t: 'Pôr a farmácia na origem: lados 6 e 8',
              fala: 'É a mesma matemática da aula: com a farmácia em (0, 0), o mercado vira (6, 8). Dá 10 quadras.',
            },
            {
              t: 'Andar e contar as quadras',
              fala: 'Faz sentido na vida, mas não responde: pelas ruas, o caminho não é a linha reta.',
            },
          ],
          metodoCerto: 1,
          perg: 'Por que dá para confiar nas 10 quadras?',
          razoes: [
            { t: 'Mudar a origem não muda distâncias: só as diferenças 6 e 8 contam.', porque: '' },
            {
              t: 'A distância é a soma das diferenças: 6 + 8.',
              porque: '6 + 8 = 14 é o caminho em L. A reta é menor: 10 × 10 = 100 = 36 + 64.',
            },
            {
              t: 'O mercado tem coordenadas maiores, então está longe.',
              porque:
                'Maior não diz quanto: de (8, 9) até (9, 9), coordenadas grandes, a distância é 1.',
            },
          ],
          certa: 0,
        },
      },
      {
        prever: {
          perg: 'Agora B = (24, 32): o dobro de cada coordenada. É preciso refazer tudo do zero?',
          ops: ['É preciso', 'Não: AB dobra'],
          certo: 1,
        },
        situacao: {
          contexto:
            'Num galpão, a câmera fica no canto (0, 0). Uma prateleira está em (24, 32) e outra em (32, 24), em metros. Qual fica mais longe?',
          metodos: [
            {
              t: 'Calcular as duas distâncias por Pitágoras',
              fala: 'É a mesma matemática da aula: 576 + 1024 = 1600 nas duas. Ficam a 40 m, empatadas.',
            },
            {
              t: 'A de (32, 24): está mais à direita',
              fala: 'A direita não decide: 32 × 32 + 24 × 24 = 1600, igual a 24 × 24 + 32 × 32.',
            },
            {
              t: 'Ver qual parece longe na imagem',
              fala: 'Faz sentido na vida, mas não responde: a imagem engana, a conta dá a distância.',
            },
          ],
          metodoCerto: 0,
          perg: 'O que garante que ficam à mesma distância?',
          razoes: [
            {
              t: 'As duas estão no mesmo lado do galpão.',
              porque: 'Mesmo lado não basta: (10, 10) também está ali e fica a só uns 14 m.',
            },
            {
              t: 'Nas duas, os catetos são 24 e 32, só em outra ordem: a soma dá 1600.',
              porque: '',
            },
            {
              t: 'Todo ponto com x + y = 56 fica a 40 m.',
              porque: 'Não: (56, 0) tem x + y = 56 e fica a 56 m da câmera.',
            },
          ],
          certa: 1,
        },
      },
    ],
    [{}, { rever: 'No vídeo: da origem até (2, 3, 6), √(4 + 9 + 36) = √49 = 7.' }],
  ),
  // R44 · Relacionar ângulos e medidas (base V19)
  44: par(44, 19, [
    {
      prever: {
        perg: 'Catetos 15 e 20. A hipotenusa vai passar de 30?',
        ops: ['Passa de 30', 'Fica abaixo de 30'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma rampa de 13 m sobe 5 m de altura e avança 12 m no chão. Qual é o seno do ângulo entre a rampa e o chão?',
        metodos: [
          {
            t: 'Altura (oposta ao ângulo) ÷ rampa',
            fala: 'É a mesma matemática da aula: o oposto é a altura, 5; a hipotenusa é a rampa, 13. Seno = 5/13.',
          },
          {
            t: 'Usar o avanço no chão: 12/13',
            fala: 'Os 12 m no chão encostam no ângulo: são o adjacente. O oposto é a altura, 5 m.',
          },
          {
            t: 'Ver se a rampa parece íngreme',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede a razão entre os lados.',
          },
        ],
        metodoCerto: 0,
        perg: 'Por que o seno é 5/13?',
        razoes: [
          {
            t: '5 é o menor lado.',
            porque:
              'O tamanho não decide: para o ângulo do alto, o oposto é o 12, e o seno é 12/13.',
          },
          {
            t: 'A altura de 5 m fica de frente para o ângulo do chão, e 13 é a hipotenusa.',
            porque: '',
          },
          {
            t: 'Seno é sempre o lado em pé sobre o deitado.',
            porque:
              'Em pé sobre deitado dá 5/12, que é a tangente. O seno divide pela hipotenusa, 13.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Lados 8 e 8 com 30° entre eles. A altura vai ser a metade do lado?',
        ops: ['É a metade', 'É o lado todo'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um terreno triangular tem dois lados de 20 m e 30 m, com ângulo de 30° entre eles. Qual é a área do terreno?',
        metodos: [
          {
            t: 'Fazer 20 × 30 ÷ 2 = 300 m²',
            fala: 'Isso vale com ângulo reto. Com 30°, a altura é só 30 × sen 30°, bem menos que 30.',
          },
          {
            t: 'Comparar com o terreno do vizinho',
            fala: 'Faz sentido na vida, mas não responde: a área sai dos lados e do ângulo.',
          },
          {
            t: 'Altura com sen 30°, depois base × altura ÷ 2',
            fala: 'É a mesma matemática da aula: altura 30 × 1/2 = 15 m; área 20 × 15 ÷ 2 = 150 m².',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante os 150 m²?',
        razoes: [
          { t: 'A altura é 30 × sen 30° = 15, e a área é base × altura ÷ 2.', porque: '' },
          {
            t: 'Área de triângulo é sempre lado × lado ÷ 2.',
            porque: 'Só com ângulo reto entre os lados. Com 30°, 300 m² passa do real.',
          },
          {
            t: 'A calculadora dá sen 30 ≈ −0,99: é só usar.',
            porque: 'Esse é o 30 em radianos, não em graus. Em graus, sen 30° = 1/2.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R45 · Dependência, condicionamento e equiprobabilidade (base V20); muda o "No vídeo:" do momento 2
  45: par(
    45,
    20,
    [
      {
        prever: {
          perg: 'Com 2 moedas, sair 0, 1 ou 2 caras: os três têm a mesma chance?',
          ops: ['Mesma chance', 'Não têm'],
          certo: 1,
        },
        situacao: {
          contexto:
            'Você mandou 2 currículos. Cada empresa responde com chance 1/2, uma sem influenciar a outra. Qual a chance de ao menos 1 resposta?',
          metodos: [
            {
              t: 'Pelo contrário: nenhuma resposta é 1/4',
              fala: 'É a mesma matemática da aula: nenhuma resposta é 1 caso em 4. Ao menos 1: 1 − 1/4 = 3/4.',
            },
            {
              t: 'Somar: 1/2 + 1/2 = 1, certeza',
              fala: 'Somar conta 2 vezes o caso em que as duas respondem. E as duas podem não responder.',
            },
            {
              t: 'Mandar mais currículos por garantia',
              fala: 'Faz sentido na vida, mas não responde: a pergunta é a chance com estes 2.',
            },
          ],
          metodoCerto: 0,
          perg: 'Por que dá para confiar nos 3/4?',
          razoes: [
            {
              t: 'Ou responde ou não: são só 2 casos, 1/2 cada.',
              porque: 'São 4 casos, não 2: sim-sim, sim-não, não-sim e não-não.',
            },
            {
              t: 'Respostas independentes: os 4 casos (sim-sim, sim-não…) têm a mesma chance.',
              porque: '',
            },
            {
              t: 'Com 2 tentativas, a chance sempre dobra.',
              porque: 'Dobrar daria 1/2 × 2 = 1, certeza. Mas não-não ainda pode acontecer.',
            },
          ],
          certa: 1,
        },
      },
      {
        prever: {
          perg: 'Agora 2 dados. Soma 7 e soma 12: qual sai mais?',
          ops: ['A 7', 'Mesma chance', 'A 12'],
          certo: 0,
        },
        situacao: {
          contexto:
            'De 30 clientes, 12 pagaram no cartão e 4 desses pediram nota. Sorteando 1 que pagou no cartão, qual a chance de ter pedido nota?',
          metodos: [
            {
              t: 'Pensar que pouca gente pede nota',
              fala: 'Faz sentido na vida, mas não responde: a chance sai da contagem dos casos.',
            },
            {
              t: '4 em 30: quem pediu nota entre todos',
              fala: '4/30 olha todos os clientes. A pergunta já diz que pagou no cartão: o universo é 12.',
            },
            {
              t: 'Contar só quem pagou no cartão: 4 em 12',
              fala: 'É a mesma matemática da aula: a condição restringe o universo. 4 em 12 = 1/3.',
            },
          ],
          metodoCerto: 2,
          perg: 'O que garante o 1/3?',
          razoes: [
            {
              t: 'O sorteio é entre os 12 do cartão, cada um com a mesma chance; 4 pediram.',
              porque: '',
            },
            {
              t: 'Nota fiscal sai em 1 de cada 3 compras.',
              porque: 'Isso não está nos dados: entre todos, 4 de 30 pediram, bem menos que 1/3.',
            },
            {
              t: 'Quanto mais clientes, menor a chance.',
              porque: 'O total não entra: com 300 clientes e os mesmos 12 no cartão, ainda é 4/12.',
            },
          ],
          certa: 0,
        },
      },
    ],
    [
      {},
      {
        rever:
          'No vídeo: os resultados de dois lançamentos são pares, e as somas não têm a mesma chance.',
      },
    ],
  ),
  // R47 · Escrever para que outra pessoa possa conferir (base V23)
  47: par(47, 23, [
    {
      prever: {
        perg: 'De (3, 9), passando 1 de cada vez, dá para chegar a (5, 8)?',
        ops: ['Dá', 'Não dá'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma cozinha de restaurante tem 12 pessoas em 2 turnos: 5 de manhã e 7 à tarde. Remanejar só muda gente de turno. Dá para ficar 6 e 8?',
        metodos: [
          {
            t: 'Comparar o total antes e depois',
            fala: 'É a mesma matemática da aula: remanejar mantém 12 pessoas, e 6 + 8 = 14. Não dá.',
          },
          {
            t: 'Testar 3 remanejamentos e ver se dá',
            fala: '3 testes sem achar 6 e 8 não provam nada: falta dizer o que nunca muda.',
          },
          {
            t: 'Perguntar à gerência se cabe',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é se a conta fecha.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante que não dá?',
        razoes: [
          {
            t: 'Porque 6 e 8 são números pares.',
            porque:
              '4 e 8 também são pares, e (4, 8) sai de (5, 7) com 1 troca. O que decide é o total.',
          },
          { t: 'Mudar de turno não muda o total: sempre 12. E 6 + 8 = 14.', porque: '' },
          {
            t: 'Porque a tarde não pode passar de 7 pessoas.',
            porque: 'Pode: passando 1 da manhã, fica (4, 8). O que barra o (6, 8) é o total 12.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Agora um monte de 5 e jogadas de +2 ou −2. Dá para chegar a 12?',
        ops: ['Dá', 'Não dá'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa loja, tudo custa R$ 4, R$ 6 ou R$ 10. Somando só esses preços, uma compra pode dar exatamente R$ 51?',
        metodos: [
          {
            t: 'Ver se 51 divide por 4, por 6 ou por 10',
            fala: '46 também não divide por nenhum e sai: 6 + 10 + 10 + 10 + 10. Dividir não decide.',
          },
          {
            t: 'Pedir para o caixa somar de novo',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é se 51 pode sair dessas somas.',
          },
          {
            t: 'Ver se cada preço é par ou ímpar',
            fala: 'É a mesma matemática da aula: somar pares sempre dá par, e 51 é ímpar. Não dá.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar no "não dá"?',
        razoes: [
          { t: 'Cada preço par mantém a soma par, e 51 é ímpar.', porque: '' },
          {
            t: 'Porque R$ 51 é caro demais para essa loja.',
            porque: 'Não é o valor: R$ 50 sai com 5 itens de R$ 10. O que barra é 51 ser ímpar.',
          },
          {
            t: 'Porque nenhum preço termina em 1.',
            porque: 'Nenhum termina em 2, e 12 = 6 + 6 sai. O final não decide; ser par, sim.',
          },
        ],
        certa: 0,
      },
    },
  ]),
  // R48 · Códigos e números escondidos (base V27)
  48: par(48, 27, [
    {
      prever: {
        perg: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
        ops: ['Mais que 6', 'Menos que 6'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Duas camisetas iguais e um boné de R$ 6 custaram R$ 56 no total. Quanto custou cada camiseta?',
        metodos: [
          {
            t: 'Tirar o boné e repartir o resto por 2',
            fala: 'É a mesma matemática da aula: 56 − 6 = 50; 50 ÷ 2 = 25. Cada camiseta custou R$ 25.',
          },
          {
            t: 'Dividir 56 por 2 e tirar 6',
            fala: '56 ÷ 2 reparte o boné também. Primeiro tire o boné do total, depois reparta.',
          },
          {
            t: 'Perguntar o preço na loja',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a nota já diz.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante os R$ 25?',
        razoes: [
          {
            t: 'Porque camiseta costuma custar uns R$ 25.',
            porque: 'Costume não prova: com um total de R$ 66, cada uma sairia R$ 30.',
          },
          {
            t: 'Porque 25 + 25 = 50.',
            porque: 'Isso confere só as camisetas. A nota tem o boné: é preciso ver se dá 56.',
          },
          { t: 'Conferindo: 25 + 25 + 6 = 56, o total da nota.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
        ops: ['Menos', 'Mais'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Num café, 2 cafés custam R$ 12, e 1 café com 1 pão de queijo, R$ 10. Quanto custam 2 pães de queijo e 1 café?',
        metodos: [
          {
            t: 'Pedir e ver quanto dá no caixa',
            fala: 'Faz sentido na vida, mas não responde: dá para saber antes, pelas contas que você já tem.',
          },
          {
            t: 'Somar as contas: 12 + 10 = 22',
            fala: '22 junta 3 cafés e 1 pão de queijo, não o pedido. Ache primeiro o valor de cada item.',
          },
          {
            t: 'Achar o café, depois o pão de queijo',
            fala: 'É a mesma matemática da aula: café 12 ÷ 2 = 6; pão 10 − 6 = 4. 4 + 4 + 6 = R$ 14.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar nos valores?',
        razoes: [
          {
            t: 'Porque o pão de queijo é mais barato que o café.',
            porque:
              'Mais barato não dá o valor: R$ 3 ou R$ 5 também seriam, e não fecham os R$ 10.',
          },
          { t: 'Café 6 e pão 4 conferem as duas contas: 6 + 6 = 12 e 6 + 4 = 10.', porque: '' },
          {
            t: 'Porque 6 + 4 = 10 confere a segunda conta.',
            porque: 'Uma conta só não basta: 5 e 5 também dão 10, mas 2 cafés de 5 não dão 12.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R49 · Escolher e conferir as quatro operações (base V35)
  49: par(49, 35, [
    {
      prever: {
        perg: '31 peças em caixas de 5: bastam 6 caixas?',
        ops: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma obra precisa de 50 sacos de cimento, e a picape leva no máximo 8 sacos por viagem. Quantas viagens são precisas?',
        metodos: [
          {
            t: '50 ÷ 8 dá 6: fazer 6 viagens',
            fala: '6 viagens levam 48 sacos. Ficam 2 no depósito: o resto também precisa ir.',
          },
          {
            t: 'Encher a picape o quanto der e ver',
            fala: 'Faz sentido na vida, mas não responde: dá para saber antes quantas viagens marcar.',
          },
          {
            t: 'Dividir e dar uma viagem para a sobra',
            fala: 'É a mesma matemática da aula: 6 × 8 = 48, sobram 2. Mais 1 viagem: são 7.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que são 7, e não 6?',
        razoes: [
          {
            t: 'Porque a divisão sempre se arredonda para cima.',
            porque: 'Nem sempre: com 48 sacos, 48 ÷ 8 = 6 exato, e 6 viagens bastam.',
          },
          {
            t: 'Os 2 sacos que sobram também precisam ir: o resto pede mais uma viagem.',
            porque: '',
          },
          {
            t: 'Porque 7 é o mais perto de 50 ÷ 8.',
            porque: '50 ÷ 8 = 6,25: o mais perto é 6, e 6 viagens deixam 2 sacos para trás.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
        ops: ['Sobra', 'Fica certinho'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um cartão de transporte tem R$ 47 de crédito, e cada passagem custa R$ 6. Quantas passagens inteiras dá para pagar?',
        metodos: [
          {
            t: 'Dividir e ver o que o resto significa',
            fala: 'É a mesma matemática da aula: 7 × 6 = 42, sobram R$ 5. O resto não paga outra: 7 passagens.',
          },
          {
            t: 'Dar mais uma para o resto: 8',
            fala: 'Nas caixas, a sobra pedia mais uma. Aqui, R$ 5 não pagam uma passagem de R$ 6.',
          },
          {
            t: 'Passar o cartão até ser recusado',
            fala: 'Faz sentido na vida, mas não responde: dá para saber antes, sem ficar na catraca.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante as 7 passagens?',
        razoes: [
          {
            t: 'Na aula a resposta subiu, então aqui desce.',
            porque: 'Não é regra de subir ou descer: decide o que o resto significa em cada caso.',
          },
          {
            t: 'Porque 47 ÷ 6 dá quase 8.',
            porque: 'Quase 8 não paga 8: 8 passagens custam R$ 48, e o cartão tem R$ 47.',
          },
          {
            t: '7 × 6 = 42 cabe no crédito; a sobra de R$ 5 é menor que uma passagem.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ]),
  // R50 · Comprimento, massa e capacidade: a unidade importa (base V36)
  50: par(50, 36, [
    {
      prever: {
        perg: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
        ops: ['Mais de 1 kg', 'Menos de 1 kg'],
        certo: 1,
      },
      situacao: {
        contexto:
          'A bagagem de um voo pode ter até 23 kg. A mala já pesa 21800 g. Quantos gramas ainda dá para colocar?',
        metodos: [
          {
            t: 'Subtrair direto: 21800 − 23',
            fala: 'Isso mistura kg com g, e o resultado não tem sentido. Primeiro, 23 kg = 23000 g.',
          },
          {
            t: 'Ir colocando até a balança acusar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos gramas ainda cabem.',
          },
          {
            t: 'Passar 23 kg para gramas e subtrair',
            fala: 'É a mesma matemática da aula: 23000 − 21800 = 1200. Ainda cabem 1200 g.',
          },
        ],
        metodoCerto: 2,
        perg: 'Por que dá para confiar nos 1200 g?',
        razoes: [
          {
            t: 'Porque 1200 g parece razoável para uma mala.',
            porque: 'Parecer não garante: com 22500 g na mala, caberiam só 500 g.',
          },
          { t: 'As duas medidas estão em gramas antes da conta: 23 kg = 23000 g.', porque: '' },
          {
            t: 'Porque é só tirar o número menor do maior.',
            porque: '21800 − 23 também tira o menor do maior e dá 21777: unidades misturadas.',
          },
        ],
        certa: 1,
      },
    },
    {
      prever: {
        perg: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
        ops: ['Mais que antes', 'Menos que antes'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma receita para vender na feira pede 2 L de leite. Você tem 3 caixas de 500 mL. Quantos mL faltam?',
        metodos: [
          {
            t: 'Passar 2 L para 2000 mL e comparar',
            fala: 'É a mesma matemática da aula: 3 × 500 = 1500 mL, e 2000 − 1500 = 500 mL faltam.',
          },
          {
            t: 'Ver que 3 caixas passam de 2 litros',
            fala: '3 é mais que 2, mas são caixas de 500 mL: 1500 mL ainda é menos que 2000 mL.',
          },
          {
            t: 'Comprar mais uma caixa por garantia',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos mL faltam.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante que faltam 500 mL?',
        razoes: [
          {
            t: 'Porque uma caixa a mais sempre resolve.',
            porque: 'Comprar não é a conta: se a receita pedisse 3 L, faltariam 1500 mL.',
          },
          {
            t: 'Porque litro e mililitro valem o mesmo.',
            porque: 'Não valem: 1 L tem 1000 mL. Sem converter, 2 e 1500 não se comparam.',
          },
          { t: 'Tudo em mL: 2 L = 2000 mL e 3 × 500 = 1500 mL; a diferença é 500.', porque: '' },
        ],
        certa: 2,
      },
    },
  ]),
  // R51 · Semanas, meses e intervalos de tempo (base V37)
  51: par(51, 37, [
    {
      prever: {
        perg: 'O evento passa das 10h por mais ou menos de 1 hora?',
        ops: ['Mais de 1 hora', 'Menos'],
        certo: 0,
      },
      situacao: {
        contexto: 'O último ônibus sai às 22h35 e a viagem dura 50 minutos. A que horas ele chega?',
        metodos: [
          {
            t: 'Somar como número: 22h85',
            fala: '85 minutos não cabem num horário: 60 minutos viram 1 hora. Chega às 23h25.',
          },
          {
            t: '25 min até as 23h, depois mais 25',
            fala: 'É a mesma matemática da aula: 25 até as 23h e sobram 25. Chega às 23h25.',
          },
          {
            t: 'Pedir para avisarem quando chegar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é a hora da chegada.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que esse caminho serve?',
        razoes: [
          { t: 'Parar na hora cheia faz a troca de 60 minutos por 1 hora.', porque: '' },
          {
            t: 'Porque viagem de noite termina antes da meia-noite.',
            porque: 'Não há essa regra: com 90 minutos de viagem, chegaria à 0h05.',
          },
          {
            t: 'Porque minutos se somam como centavos.',
            porque: 'Não: 100 centavos fazem 1 real, mas 60 minutos fazem 1 hora.',
          },
        ],
        certa: 0,
      },
    },
    {
      prever: {
        perg: 'O filme passa das 15h por mais de 1 hora?',
        ops: ['Mais', 'Menos'],
        certo: 0,
      },
      situacao: {
        contexto:
          'O prazo de 10 dias para entregar documentos começa a contar em 26 de abril. Em que dia ele termina?',
        metodos: [
          {
            t: 'Contar como se abril tivesse 31 dias',
            fala: 'Abril tem 30 dias. Com 31, daria 5 de maio, um dia antes do certo.',
          },
          {
            t: 'Esperar a empresa avisar o vencimento',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é em que dia o prazo termina.',
          },
          {
            t: '4 dias até 30 de abril, depois mais 6',
            fala: 'É a mesma matemática da aula: 4 dias fecham abril e sobram 6. Termina em 6 de maio.',
          },
        ],
        metodoCerto: 2,
        perg: 'O que garante o dia 6 de maio?',
        razoes: [
          {
            t: 'Prazos sempre terminam no começo do mês.',
            porque: 'Não há essa regra: 10 dias a partir de 5 de abril terminam em 15 de abril.',
          },
          { t: 'Abril tem 30 dias: 4 fecham o mês, e os 6 que restam caem em maio.', porque: '' },
          {
            t: 'Porque 26 + 10 = 36, e basta tirar 30.',
            porque:
              'Tirar 30 só vale em mês de 30 dias: de 26 de março, que tem 31, cai em 5 de abril.',
          },
        ],
        certa: 1,
      },
    },
  ]),
  // R52 · Como saber que não existe uma escolha melhor (base V38)
  52: par(52, 38, [
    {
      prever: {
        perg: 'O retângulo mais comprido, 1 × 12, tem o menor contorno?',
        ops: ['Tem', 'Não tem'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um celular de R$ 1.200 pode ser pago à vista com 10% de desconto, em 3 × R$ 400 ou em 12 × R$ 105. Qual sai mais barato?',
        metodos: [
          {
            t: 'Calcular o total de cada opção e comparar',
            fala: 'É a mesma matemática da aula: R$ 1.080, R$ 1.200 e R$ 1.260. À vista é o menor.',
          },
          {
            t: 'Escolher a parcela que cabe no mês',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é qual sai mais barato no total.',
          },
          {
            t: 'Escolher a menor parcela: 12 × R$ 105',
            fala: '105 é a menor parcela, mas 12 × 105 = R$ 1.260, o total mais caro.',
          },
        ],
        metodoCerto: 0,
        perg: 'O que garante que não há opção melhor?',
        razoes: [
          {
            t: 'Desconto à vista é sempre a melhor escolha.',
            porque: 'Nem sempre: 1% à vista dá R$ 1.188, mais caro que 10 × R$ 115 = R$ 1.150.',
          },
          {
            t: 'A menor parcela pesa menos no bolso.',
            porque: 'Pesa menos por mês, mas 12 × 105 = R$ 1.260 no total, a opção mais cara.',
          },
          { t: 'As 3 opções foram calculadas e comparadas; o menor total é R$ 1.080.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prever: {
        perg: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
        ops: ['Sim', 'Não'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma obra precisa de 7 sacos de cimento. O saco custa R$ 40, e o pacote com 3 sacos, R$ 105. Qual é o menor gasto?',
        metodos: [
          {
            t: 'Levar 3 pacotes: o pacote é mais barato',
            fala: '3 pacotes dão 9 sacos por R$ 315 e sobram 2. Com 2 pacotes e 1 saco, sai R$ 250.',
          },
          {
            t: 'Testar 0, 1, 2 e 3 pacotes e somar',
            fala: 'É a mesma matemática da aula: R$ 280, 265, 250 e 315. 2 pacotes e 1 saco: R$ 250.',
          },
          {
            t: 'Comprar o que o pedreiro costuma pedir',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o menor gasto para 7 sacos.',
          },
        ],
        metodoCerto: 1,
        perg: 'Por que R$ 250 é o menor?',
        razoes: [
          { t: 'Todas as escolhas, de 0 a 3 pacotes, foram testadas.', porque: '' },
          {
            t: 'Porque usar mais pacotes sempre economiza.',
            porque: '3 pacotes custam R$ 315, mais que 2 pacotes e 1 saco: sobra cimento pago.',
          },
          {
            t: 'Porque R$ 250 é um número redondo.',
            porque: 'Ser redondo não prova nada: 280 também é, e é o gasto com 7 sacos avulsos.',
          },
        ],
        certa: 0,
      },
    },
  ]),
}
