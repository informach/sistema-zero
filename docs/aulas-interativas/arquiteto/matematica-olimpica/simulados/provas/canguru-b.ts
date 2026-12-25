import type { ProvaDoArquiteto } from './tipos'

/**
 * Canguru B do Arquiteto (versão 2, 8º ano): 30 questões autorais em 3 blocos de 10 (3, 4 e 5
 * pontos), do mais fácil ao mais difícil dentro de cada bloco. Cada errada é um engano real, com o
 * porquê e o tipo; a correção traz dois caminhos (o caso e outro) e um "E se…?". A certa aparece 6
 * vezes em cada letra. Sem calculadora e sem prova formal.
 */
export const CANGURU_B: ProvaDoArquiteto = {
  arquivo: 'canguru-b',
  titulo: 'Canguru B',
  pausas: [10, 20],
  questoes: [
    // 1–10 · 3 pontos
    {
      tema: 'Frações e decimais na reta',
      aula: 26,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.arquiteto.divisao-euclidiana.basic.1' },
      pontos: 3,
      enunciado:
        'Na reta, as marcas estão à mesma distância umas das outras, e o 0 e o 1 estão escritos nela. Que número fica no ponto P?',
      figura: {
        desenho: 'arb-reta',
        titulo: 'A reta com o 0, o 1 e o P',
        descricao:
          'Uma reta com 13 marcas à mesma distância. O 0 está na 3ª marca e o 1 na 7ª, quatro espaços depois. O ponto P está na 12ª marca, nove espaços depois do 0.',
        valores: { marcas: 13, zero: 2, um: 6, ponto: 11 },
      },
      alternativas: ['2,25', '1,8', '0,9', '2,75', '9'],
      certa: 0,
      porques: {
        1: 'Contou as 5 marcas do 0 ao 1. O que divide o 1 são os 4 espaços entre elas.',
        2: 'Supôs que cada espaço vale 0,1. Do 0 ao 1 há 4 espaços, então cada um vale 0,25.',
        3: 'Contou os espaços a partir da primeira marca do desenho. A contagem começa no 0.',
        4: '9 é quantos espaços há do 0 ao P, não o número que fica em P.',
      },
      tipos: {
        1: 'casos',
        2: 'relacao',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'Conte os espaços, não as marcas: do 0 ao 1 há 4 espaços, então cada espaço vale 1/4 = 0,25. Do 0 ao P há 9 espaços: 9 × 0,25 = 2,25. Confira: o 2 fica 8 espaços depois do 0, e o P, um espaço depois do 2.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'P = 9 × 1/4 = 9/4 = 2,25' },
      eSe: {
        pergunta: 'E se o 1 estivesse 5 espaços depois do 0?',
        resposta: 'P valeria 9/5 = 1,8: cada espaço passaria a valer 1/5.',
      },
    },
    {
      tema: 'Porcentagem de porcentagem',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 11, caso: 'porcentagem-n2-1#8' },
      pontos: 3,
      enunciado:
        'Uma escola tem 800 alunos, e 45% deles são meninas. Das meninas, 30% jogam vôlei. Quantas meninas da escola jogam vôlei?',
      figura: {
        desenho: 'arb-barras',
        titulo: 'A escola e as meninas em barras',
        descricao:
          'Duas barras. A de cima é a escola, 800 alunos: 45% são meninas e o resto, meninos. A de baixo é só a parte das meninas: 30% jogam vôlei.',
        valores: {
          barra1: 'escola: 800 alunos',
          p1: 45,
          rotulos1: ['meninas', 'meninos'],
          barra2: 'embaixo: só as meninas',
          p2: 30,
          rotulos2: ['vôlei', 'outras'],
        },
      },
      alternativas: ['360', '108', '240', '600', '120'],
      certa: 1,
      porques: {
        0: '360 são todas as meninas. Falta pegar 30% delas.',
        2: '240 é 30% da escola inteira. Os 30% são só das meninas.',
        3: 'Somou 45% e 30%. Porcentagem de uma parte não se soma à porcentagem do todo.',
        4: 'Fez 45% − 30% = 15% da escola. Os 30% são calculados sobre as meninas.',
      },
      tipos: {
        0: 'pergunta',
        2: 'relacao',
        3: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Vá por partes. 10% de 800 é 80, então 45% são 4,5 × 80 = 360 meninas. 10% de 360 é 36, então 30% delas são 3 × 36 = 108.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '0,30 × 0,45 × 800 = 0,135 × 800 = 108 (são 13,5% da escola)',
      },
      eSe: {
        pergunta: 'E se fossem 30% dos meninos?',
        resposta: '132: os meninos são 800 − 360 = 440, e 30% de 440 é 132.',
      },
    },
    {
      tema: 'Razão entre duas partes',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'proporcao-1#3' },
      pontos: 3,
      enunciado:
        'Num clube, a razão entre meninos e meninas é 3 : 5, e há 12 meninas a mais que meninos. Quantas pessoas há no clube?',
      figura: {
        desenho: 'arb-razao',
        titulo: 'Meninos e meninas em partes iguais',
        descricao:
          'Uma fileira de 3 quadrados iguais para os meninos e outra de 5 para as meninas. Os 2 quadrados que as meninas têm a mais estão marcados: 12 a mais.',
        valores: { a: 3, b: 5, nomes: ['meninos', 'meninas'], diferenca: '12 a mais' },
      },
      alternativas: ['18', '96', '48', '30', '20'],
      certa: 2,
      porques: {
        0: '18 são só os meninos. A pergunta é sobre o clube todo.',
        1: 'Usou o 12 como uma parte. Os 12 a mais são 2 partes.',
        3: '30 são só as meninas. Faltam os meninos.',
        4: 'Somou 3, 5 e 12. A razão diz partes, não pessoas.',
      },
      tipos: {
        0: 'pergunta',
        1: 'relacao',
        3: 'pergunta',
        4: 'relacao',
      },
      comoPensar:
        'Desenhe: 3 quadrados para os meninos e 5 para as meninas. A diferença são 2 quadrados, que valem 12 pessoas: cada quadrado vale 6. Ao todo são 8 quadrados: 8 × 6 = 48. Confira: 18 meninos e 30 meninas, 12 a mais.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'meninos 3k e meninas 5k: 5k − 3k = 12 → k = 6; total 8k = 48',
      },
      eSe: {
        pergunta: 'E se a razão fosse 3 : 7, com as mesmas 12 meninas a mais?',
        resposta: '30: a diferença são 4 partes, cada uma vale 3, e o clube tem 10 partes.',
      },
    },
    {
      tema: 'Potências de mesma base',
      aula: 23,
      treino: { nivel: 'basico', jogo: 15, caso: 'mo.arquiteto.potencias.basic.2' },
      pontos: 3,
      enunciado: 'Qual é a metade de 4¹⁰?',
      figura: {
        desenho: 'arb-metade',
        titulo: 'A metade de 4¹⁰',
        descricao:
          'Uma barra com 4¹⁰, que é o 4 multiplicado 10 vezes, partida em duas metades iguais, cada uma com um ponto de interrogação.',
        valores: { numero: '4¹⁰', nota: '4¹⁰ = 4 × 4 × … × 4 (10 fatores)' },
      },
      alternativas: ['4⁵', '2²⁰', '2¹¹', '2¹⁹', '4⁹'],
      certa: 3,
      porques: {
        0: 'Dividiu o expoente por 2. 4⁵ multiplicado por ele mesmo dá 4¹⁰: é muito menos que a metade.',
        1: '2²⁰ é o próprio 4¹⁰, escrito na base 2. Falta tirar a metade.',
        2: 'Escreveu (2²)¹⁰ como 2¹². Potência de potência multiplica os expoentes: 2²⁰.',
        4: 'Tirar 1 do expoente de 4 divide por 4, não por 2.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        2: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Teste com um expoente pequeno: a metade de 4² = 16 é 8 = 2³. Agora escreva tudo na base 2: 4 = 2², então os dez fatores 4 viram vinte fatores 2, e 4¹⁰ = 2²⁰. Tirar a metade tira um fator 2: 2¹⁹.',
      outroCaminho: { rotulo: 'em símbolos', texto: '4¹⁰ ÷ 2 = (2²)¹⁰ ÷ 2 = 2²⁰ ÷ 2¹ = 2¹⁹' },
      eSe: {
        pergunta: 'E a metade de 8¹⁰?',
        resposta: '2²⁹: 8¹⁰ = (2³)¹⁰ = 2³⁰, e a metade tira um fator 2.',
      },
    },
    {
      tema: 'Ângulos entre paralelas',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 24, caso: 'mo.arquiteto.poligonos.intermediate.1' },
      pontos: 3,
      enunciado:
        'As retas r e s são paralelas. Os ângulos marcados medem 40° e 65°. Quanto mede o ângulo x, no bico entre elas?',
      figura: {
        desenho: 'arb-bico',
        titulo: 'O bico entre duas paralelas',
        descricao:
          'Duas retas paralelas na horizontal, r em cima e s embaixo. Entre elas, uma linha em bico: sai de r, desce até um ponto entre as retas e volta até s. Ela faz 40° com r e 65° com s; no bico, o ângulo x.',
        valores: { a: 40, b: 65 },
      },
      alternativas: ['25°', '75°', '255°', '115°', '105°'],
      certa: 4,
      porques: {
        0: 'Subtraiu 65° − 40°. Os dois pedaços do bico se somam.',
        1: 'Tratou os três ângulos como os de um triângulo, somando 180°. Não há triângulo ali.',
        2: '255° é o ângulo do lado de fora do bico. O x é o de dentro.',
        3: 'Usou o ângulo ao lado do 65°, que completa 180°. O x junta os dois ângulos marcados.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        2: 'pergunta',
        3: 'relacao',
      },
      comoPensar:
        'Trace pelo bico uma terceira reta paralela a r e s. Ela parte o x em dois pedaços. O de cima forma com r um par de ângulos alternos: 40°. O de baixo, com s: 65°. Então x = 40° + 65° = 105°.',
      outroCaminho: {
        rotulo: 'pelo triângulo',
        texto:
          'Prolongue o lado de cima do bico até cortar s. Ali ele faz 40° com s (alternos com r). No triângulo que se forma, x é ângulo externo: vale a soma dos dois internos que não encostam nele, 40° + 65° = 105°.',
      },
      eSe: {
        pergunta: 'E se os ângulos marcados fossem 30° e 80°?',
        resposta: '110°: o bico continua sendo a soma, 30° + 80°.',
      },
    },
    {
      tema: 'Área no plano cartesiano',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.arquiteto.area.intermediate.3' },
      pontos: 3,
      enunciado:
        'No plano cartesiano, os pontos A(−3, 1), B(5, 1) e C(2, 6) são os vértices de um triângulo. Qual é a área desse triângulo?',
      figura: {
        desenho: 'arb-plano',
        titulo: 'O triângulo ABC no plano',
        descricao:
          'Um plano cartesiano com malha, x de −4 a 6 e y de −1 a 7. Os pontos A(−3, 1), B(5, 1) e C(2, 6) ligados formando um triângulo.',
        valores: {
          x: [-4, 6],
          y: [-1, 7],
          pontos: [
            [-3, 1],
            [5, 1],
            [2, 6],
          ],
          nomes: ['A', 'B', 'C'],
        },
      },
      alternativas: ['20', '40', '5', '24', '27,5'],
      certa: 0,
      porques: {
        1: 'Fez base vezes altura e não dividiu por 2. Isso é o retângulo em volta.',
        2: 'Usou a base 5 − 3 = 2. De −3 a 5 são 8 unidades.',
        3: 'Usou a altura 6, o y de C. A base está em y = 1: a altura é 5.',
        4: 'Do retângulo de 40, tirou só um dos dois triângulos que sobram.',
      },
      tipos: {
        1: 'relacao',
        2: 'relacao',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'Desenhe os pontos. A e B estão na mesma altura, y = 1: a base vai de −3 a 5, são 8 unidades. C está em y = 6, 5 acima da base: a altura é 5. Área = 8 × 5 ÷ 2 = 20.',
      outroCaminho: {
        rotulo: 'pelo retângulo em volta',
        texto:
          'O retângulo de x = −3 a 5 e de y = 1 a 6 tem 8 × 5 = 40. Fora do triângulo sobram dois triângulos: 5 × 5 ÷ 2 = 12,5 e 3 × 5 ÷ 2 = 7,5. 40 − 12,5 − 7,5 = 20.',
      },
      eSe: {
        pergunta: 'E se C fosse para (−1, 6)?',
        resposta: 'A área continua 20: a base e a altura não mudam.',
      },
    },
    {
      tema: 'Média com frequências',
      aula: 25,
      treino: { nivel: 'basico', jogo: 20, caso: 'mo.arquiteto.dados.basic.1' },
      pontos: 3,
      enunciado:
        'O gráfico mostra em quantos jogos o time fez 0, 1, 2, 3 e 4 gols. Qual é a média de gols por jogo?',
      figura: {
        desenho: 'arb-colunas',
        titulo: 'Os jogos pelo número de gols',
        descricao:
          'Um gráfico de colunas. Na horizontal, os gols de um jogo: 0, 1, 2, 3 e 4. Na vertical, o número de jogos: 1 jogo com 0 gols, 4 jogos com 1 gol, 2 com 2, 2 com 3 e 1 com 4.',
        valores: {
          numeros: [1, 4, 2, 2, 1],
          rotulos: ['0', '1', '2', '3', '4'],
          eixoX: 'gols no jogo',
          eixoY: 'jogos',
        },
      },
      alternativas: ['1', '1,8', '2', '3,6', '18'],
      certa: 1,
      porques: {
        0: '1 gol é a moda, o que mais aparece. A pergunta é a média.',
        2: 'Fez a média de 0, 1, 2, 3 e 4 sem olhar quantos jogos cada um teve.',
        3: 'Dividiu os 18 gols pelas 5 colunas. São 10 jogos.',
        4: '18 é o total de gols. Falta repartir pelos 10 jogos.',
      },
      tipos: {
        0: 'pergunta',
        2: 'relacao',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'Leia cada coluna como uma conta: 1 jogo com 0 gols, 4 jogos com 1 gol (4 gols), 2 com 2 (4 gols), 2 com 3 (6 gols) e 1 com 4 (4 gols). São 10 jogos e 18 gols. Média: 18 ÷ 10 = 1,8.',
      outroCaminho: {
        rotulo: 'comparando com 2',
        texto:
          'Veja quanto cada jogo fica acima ou abaixo de 2 gols: o de 0 fica 2 abaixo, os quatro de 1 ficam 4 abaixo, os de 3 ficam 2 acima e o de 4, 2 acima. Sobram 2 abaixo em 10 jogos: 2 − 0,2 = 1,8.',
      },
      eSe: {
        pergunta: 'E se o time fizesse mais um jogo, com 4 gols?',
        resposta: 'A média subiria para 2: 22 gols em 11 jogos.',
      },
    },
    {
      tema: 'Quantidade de divisores',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 12, caso: 'contagem-casos-5#7' },
      pontos: 3,
      enunciado: 'Quantos divisores positivos tem o número 144?',
      figura: {
        desenho: 'arb-fatores',
        titulo: 'A árvore de fatores de 144',
        descricao: 'Uma árvore: o 144 se abre em 12 e 12, e cada 12 se abre em 3 e 4.',
        valores: { raiz: 144, filhos: [12, 12], netos: [3, 4, 3, 4] },
      },
      alternativas: ['8', '6', '15', '16', '2'],
      certa: 2,
      porques: {
        0: 'Multiplicou os expoentes de 2⁴ × 3², 4 × 2. Cada expoente pode ir de 0 até ele: 5 e 3 escolhas.',
        1: 'Somou os expoentes, 4 + 2. Os divisores combinam as escolhas: 5 × 3.',
        3: 'Contou o 12 duas vezes, no par 12 × 12.',
        4: '2 e 3 são só os divisores primos.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        3: 'casos',
        4: 'pergunta',
      },
      comoPensar:
        'Liste em pares que dão 144: 1 × 144, 2 × 72, 3 × 48, 4 × 36, 6 × 24, 8 × 18, 9 × 16 e 12 × 12. São 7 pares de números diferentes, 14 divisores, mais o 12, que faz par com ele mesmo: 15.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          '144 = 2⁴ × 3²: cada divisor tem de 0 a 4 fatores 2 (5 jeitos) e de 0 a 2 fatores 3 (3 jeitos): 5 × 3 = 15',
      },
      eSe: { pergunta: 'E o número 72?', resposta: '12 divisores: 72 = 2³ × 3², e 4 × 3 = 12.' },
    },
    {
      tema: 'Equação de 1º grau',
      aula: 9,
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.arquiteto.angulos.basic.3' },
      pontos: 3,
      enunciado:
        'Os ângulos de um triângulo medem x, 2x e x + 20°. Quanto mede o maior ângulo desse triângulo?',
      figura: {
        desenho: 'arb-triangulo',
        titulo: 'Um triângulo com os ângulos em x',
        descricao: 'Um triângulo, fora de escala, com os ângulos marcados x, 2x e x + 20°.',
        valores: { angulos: ['x', '2x', 'x + 20°'] },
      },
      alternativas: ['40°', '60°', '90°', '80°', '100°'],
      certa: 3,
      porques: {
        0: '40° é o x. O maior ângulo é o 2x.',
        1: '60° é o x + 20°, mas não é o maior.',
        2: 'Esqueceu os 20°: fez 4x = 180°.',
        4: 'Passou os 20° somando: fez 4x = 200°. Eles passam para o outro lado tirando.',
      },
      tipos: {
        0: 'pergunta',
        1: 'pergunta',
        2: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Teste um valor: com x = 30°, os ângulos seriam 30°, 60° e 50°, soma 140°. Faltam 40°, e cada grau a mais no x põe 4° na soma: o x sobe 10°. Com x = 40°: 40°, 80° e 60°, soma 180°. O maior é 2x = 80°.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'x + 2x + x + 20 = 180 → 4x = 160 → x = 40; o maior é 2x = 80°',
      },
      eSe: {
        pergunta: 'E se os ângulos fossem x, 3x e x + 30°?',
        resposta: '90°: 5x + 30 = 180 dá x = 30°, e 3x = 90°. O triângulo é retângulo.',
      },
    },
    {
      tema: 'Volume e capacidade',
      aula: 33,
      treino: { nivel: 'basico', jogo: 6, caso: 'mo.arquiteto.fracoes.basic.1' },
      pontos: 3,
      enunciado:
        'Um aquário tem a forma de uma caixa de 60 cm de comprimento, 40 cm de largura e 50 cm de altura. Quantos litros cabem nele?',
      figura: {
        desenho: 'arb-caixa',
        titulo: 'O aquário',
        descricao:
          'Uma caixa de vidro com 60 cm de comprimento, 40 cm de largura e 50 cm de altura.',
        valores: { medidas: ['60 cm', '40 cm', '50 cm'] },
      },
      alternativas: ['1 200 L', '12 L', '120 000 L', '150 L', '120 L'],
      certa: 4,
      porques: {
        0: 'Usou 1 L = 100 cm³. Um litro é um cubo de 10 cm: 1 000 cm³.',
        1: 'Dividiu por 10 000. Um litro tem 1 000 cm³.',
        2: '120 000 é o volume em cm³. Falta passar para litros.',
        3: 'Somou as medidas. O volume multiplica as três.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        2: 'pergunta',
        3: 'relacao',
      },
      comoPensar:
        'Um litro é um cubo de 10 cm de lado. No comprimento cabem 6 desses cubos, na largura 4 e na altura 5: 6 × 4 × 5 = 120 cubos, 120 litros.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '60 × 40 × 50 = 120 000 cm³; 1 L = 1 000 cm³ → 120 000 ÷ 1 000 = 120 L',
      },
      eSe: {
        pergunta: 'E se a água chegasse só a 30 cm de altura?',
        resposta: '72 litros: 6 × 4 × 3 cubos de 1 litro.',
      },
    },
    // 11–20 · 4 pontos
    {
      tema: 'Sistema pela tabela',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 17, caso: 'mo.arquiteto.sistemas.intermediate.1' },
      pontos: 4,
      enunciado:
        'Na lanchonete, 2 sucos e 1 sanduíche custam 22 reais, e 1 suco e 2 sanduíches custam 26 reais. Quanto custam juntos 1 suco e 1 sanduíche?',
      figura: {
        desenho: 'arb-tabela',
        titulo: 'Os dois pedidos',
        descricao:
          'Uma tabela com dois pedidos. 1º pedido: 2 sucos e 1 sanduíche, 22 reais. 2º pedido: 1 suco e 2 sanduíches, 26 reais.',
        valores: {
          colunas: ['pedido', 'sucos', 'sanduíches', 'total'],
          celulas: ['1º', '2', '1', 'R$ 22', '2º', '1', '2', 'R$ 26'],
        },
      },
      alternativas: ['48 reais', '24 reais', '16 reais', '10 reais', '4 reais'],
      certa: 2,
      porques: {
        0: '48 reais custam os dois pedidos juntos: 3 sucos e 3 sanduíches.',
        1: 'Fez a média dos pedidos. Cada pedido tem 3 itens, não 2.',
        3: '10 reais é só o sanduíche.',
        4: '4 reais é quanto o sanduíche custa a mais que o suco.',
      },
      tipos: {
        0: 'pergunta',
        1: 'relacao',
        3: 'pergunta',
        4: 'pergunta',
      },
      comoPensar:
        'Some os dois pedidos da tabela: 3 sucos e 3 sanduíches custam 22 + 26 = 48 reais. Isso são 3 vezes o par suco e sanduíche: 48 ÷ 3 = 16 reais.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '2s + c = 22 e s + 2c = 26 → c − s = 4; s = 6 e c = 10 → s + c = 16',
      },
      eSe: {
        pergunta: 'E se o segundo pedido custasse 32 reais?',
        resposta: '18 reais: (22 + 32) ÷ 3 = 18. O suco sairia por 4 e o sanduíche por 14.',
      },
    },
    {
      tema: 'Proporção inversa',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 15, caso: 'proporcao-recuperacao-2#2' },
      pontos: 4,
      enunciado:
        'Seis pintores pintam um muro em 10 dias. Depois de 4 dias de trabalho, 2 pintores saem. Em quantos dias, contando do começo, o muro fica pronto?',
      figura: {
        desenho: 'arb-linha-tempo',
        titulo: 'Os dias de trabalho',
        descricao:
          'Uma linha do tempo. Primeiro trecho: 4 dias com 6 pintores. Segundo trecho: um ponto de interrogação de dias, com 4 pintores. Embaixo: 6 pintores, sozinhos, levariam 10 dias.',
        valores: {
          trechos: ['4 dias', '? dias'],
          pintores: [6, 4],
          nota: '6 pintores levariam 10 dias',
        },
      },
      alternativas: ['9', '8', '15', '12', '13'],
      certa: 4,
      porques: {
        0: '9 são só os dias depois que os 2 saíram. Faltam os 4 do começo.',
        1: 'Fez como se menos pintores terminassem mais rápido. Com menos gente, leva mais tempo.',
        2: '15 dias levariam 4 pintores para o muro todo. Nos 4 primeiros dias eram 6.',
        3: 'Somou 1 dia por pintor que saiu. A relação é de vezes, não de mais.',
      },
      tipos: {
        0: 'pergunta',
        1: 'relacao',
        2: 'pergunta',
        3: 'relacao',
      },
      comoPensar:
        'Conte o muro em dias de trabalho de um pintor: 6 × 10 = 60. Nos 4 primeiros dias, saem 6 × 4 = 24; faltam 36. Com 4 pintores, 36 ÷ 4 = 9 dias. Do começo: 4 + 9 = 13 dias.',
      outroCaminho: {
        rotulo: 'pelo que falta',
        texto:
          'Depois de 4 dias, faltariam 6 dias para os 6 pintores. Com 4, cada um faz o trabalho de 1,5 pintor: 6 × 1,5 = 9 dias. Do começo, 4 + 9 = 13.',
      },
      eSe: {
        pergunta: 'E se, em vez de sair, chegassem mais 2 pintores depois dos 4 dias?',
        resposta:
          '8,5 dias: os 36 dias de trabalho que faltam, divididos por 8 pintores, dão 4,5 dias.',
      },
    },
    {
      tema: 'Área por decomposição',
      aula: 17,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'coordenadas-3#6' },
      pontos: 4,
      enunciado:
        'Na malha, cada quadradinho tem 1 cm de lado. Qual é a área do quadrilátero desenhado, em cm²?',
      figura: {
        desenho: 'arb-malha',
        titulo: 'O quadrilátero na malha',
        descricao:
          'Uma malha quadriculada com um quadrilátero de vértices nos pontos (3, 1), (7, 2), (5, 6) e (1, 5), contando os quadradinhos a partir do canto de baixo à esquerda.',
        valores: {
          ate: [8, 7],
          pontos: [
            [3, 1],
            [7, 2],
            [5, 6],
            [1, 5],
          ],
        },
      },
      alternativas: ['30', '18', '6', '42', '22'],
      certa: 1,
      porques: {
        0: '30 é o retângulo em volta. Faltam tirar os quatro cantos.',
        2: 'Tirou os cantos sem dividir por 2. Cada canto é metade de um retângulo.',
        3: 'Somou os cantos ao retângulo. Eles ficam fora do quadrilátero.',
        4: 'Tirou só três dos quatro cantos.',
      },
      tipos: {
        0: 'pergunta',
        2: 'relacao',
        3: 'relacao',
        4: 'casos',
      },
      comoPensar:
        'Ponha o quadrilátero no menor retângulo da malha que o contém: 6 × 5 = 30 cm². Sobram quatro triângulos retângulos nos cantos: 2 × 4 ÷ 2 = 4, 4 × 1 ÷ 2 = 2, 2 × 4 ÷ 2 = 4 e 4 × 1 ÷ 2 = 2. 30 − 12 = 18 cm².',
      outroCaminho: {
        rotulo: 'contando pontos (fórmula de Pick)',
        texto:
          'Conte os pontos da malha: 16 ficam dentro do quadrilátero e 6 na borda. A área é dentro + borda ÷ 2 − 1 = 16 + 3 − 1 = 18 cm².',
      },
      eSe: {
        pergunta: 'E se o vértice (5, 6) fosse para (7, 6)?',
        resposta:
          '21 cm²: o canto de cima à direita some, e o de cima à esquerda vira um triângulo de 6 × 1 ÷ 2 = 3. 30 − 4 − 2 − 3 = 21.',
      },
    },
    {
      tema: 'Comprimento da circunferência',
      aula: 17,
      treino: { nivel: 'basico', jogo: 24, caso: 'mo.arquiteto.circulo.basic.2' },
      pontos: 4,
      enunciado:
        'Uma pista tem duas retas de 100 m e duas curvas, cada uma meia circunferência de 40 m de diâmetro. Usando π ≈ 3,14, quanto mede uma volta?',
      figura: {
        desenho: 'arb-pista',
        titulo: 'A pista de corrida',
        descricao:
          'Uma pista com duas retas de 100 m e, nas pontas, duas curvas em meia circunferência. O diâmetro de cada curva, de 40 m, está marcado.',
        valores: { reta: '100 m', diametro: '40 m' },
      },
      alternativas: ['451,2 m', '262,8 m', '125,6 m', '325,6 m', '1 456 m'],
      certa: 3,
      porques: {
        0: 'Usou 40 m como raio. 40 m é o diâmetro.',
        1: 'Contou só uma meia circunferência. As duas curvas juntas fazem uma inteira.',
        2: '125,6 m são só as curvas. Faltam as duas retas.',
        4: 'Usou a fórmula da área do círculo, π × r². A volta é um comprimento: π × diâmetro.',
      },
      tipos: {
        0: 'relacao',
        1: 'casos',
        2: 'pergunta',
        4: 'relacao',
      },
      comoPensar:
        'Junte as curvas: duas meias circunferências formam uma circunferência inteira de 40 m de diâmetro, 3,14 × 40 = 125,6 m. Some as retas: 125,6 + 200 = 325,6 m.',
      outroCaminho: {
        rotulo: 'por estimativa',
        texto:
          'Uma circunferência é um pouco mais que 3 diâmetros: mais de 120 m. Com as retas, um pouco mais de 320 m. Só 325,6 m fica perto.',
      },
      eSe: {
        pergunta: 'E quem corre 1 m mais para fora, nas curvas?',
        resposta:
          'Anda 6,28 m a mais por volta: o diâmetro cresce 2 m, e 3,14 × 2 = 6,28. As retas não mudam.',
      },
    },
    {
      tema: 'Contagem com restrição',
      aula: 4,
      treino: { nivel: 'avancado', jogo: 1, caso: 'contagem-casos-3#5' },
      pontos: 4,
      enunciado:
        'Cinco amigos vão sentar numa fila de 5 cadeiras. Debinha e Dedé não querem ficar lado a lado. De quantos jeitos eles podem sentar?',
      figura: {
        desenho: 'arb-cadeiras',
        titulo: 'A fila de cadeiras',
        descricao:
          'Cinco cadeiras numa fila e os cinco amigos: Debinha, Dedé, Helena, Júlio e Zappy. Um aviso: Debinha e Dedé não ficam lado a lado.',
        valores: {
          cadeiras: 5,
          nomes: ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy'],
          regra: 'Debinha e Dedé: não lado a lado',
        },
      },
      alternativas: ['72', '120', '48', '96', '60'],
      certa: 0,
      porques: {
        1: '120 são todos os jeitos, sem a regra.',
        2: '48 são os jeitos com os dois juntos, os que a regra proíbe.',
        3: 'Contou os dois juntos só na ordem Debinha-Dedé. Dedé-Debinha também conta: são 48, não 24.',
        4: 'Deu 2 vizinhos para a Debinha em todo lugar. Na ponta, ela só tem um.',
      },
      tipos: {
        1: 'pergunta',
        2: 'pergunta',
        3: 'casos',
        4: 'casos',
      },
      comoPensar:
        'Comece pelos lugares dos dois. Se a Debinha fica numa ponta (2 jeitos), o Dedé tem 3 cadeiras longe dela; se fica no meio (3 jeitos), o Dedé tem 2. São 2 × 3 + 3 × 2 = 12. Os outros três ocupam as 3 cadeiras que sobram de 3 × 2 × 1 = 6 jeitos: 12 × 6 = 72.',
      outroCaminho: {
        rotulo: 'tirando os juntos',
        texto:
          'Sem regra, são 5 × 4 × 3 × 2 × 1 = 120. Com os dois juntos, trate-os como um bloco: 4 peças, 24 jeitos, vezes 2 ordens dentro do bloco, 48. 120 − 48 = 72.',
      },
      eSe: {
        pergunta: 'E se fossem 6 amigos em 6 cadeiras?',
        resposta: '480: dos 720 jeitos, 240 deixam os dois juntos.',
      },
    },
    {
      tema: 'Chance numa tabela de dupla entrada',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'laboratorio.l14.percentuais-em-dados#1' },
      pontos: 4,
      enunciado:
        'A tabela mostra uma pesquisa com os 50 alunos de uma escola. Sorteando uma das meninas, qual é a chance de ela gostar de Matemática?',
      figura: {
        desenho: 'arb-tabela',
        titulo: 'Quem gosta de Matemática',
        descricao:
          'Uma tabela com duas linhas e duas colunas. Meninos: 12 gostam de Matemática e 18 não gostam. Meninas: 14 gostam e 6 não gostam.',
        valores: {
          colunas: ['alunos', 'gosta', 'não gosta'],
          celulas: ['meninos', '12', '18', 'meninas', '14', '6'],
        },
      },
      alternativas: ['7/25', '13/25', '7/10', '7/13', '3/10'],
      certa: 2,
      porques: {
        0: 'Dividiu as 14 por todos os 50 alunos. O sorteio é só entre as 20 meninas.',
        1: '13/25 é a chance de um aluno qualquer gostar, menino ou menina.',
        3: 'Dividiu pelos 26 que gostam. O sorteio é entre as meninas.',
        4: '3/10 é a chance de a menina não gostar.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'O sorteio é só entre as meninas: olhe só a linha delas. São 14 + 6 = 20 meninas, e 14 gostam. A chance é 14 em 20: 14/20 = 7/10.',
      outroCaminho: {
        rotulo: 'repetindo o sorteio',
        texto:
          'Imagine sortear uma menina 100 vezes: cada uma das 20 sai, em média, 5 vezes. As 14 que gostam saem 70 vezes: 70 em 100, 7/10.',
      },
      eSe: {
        pergunta: 'E sorteando um aluno entre os que gostam, qual é a chance de ser menina?',
        resposta: '7/13: são 26 que gostam, e 14 deles são meninas.',
      },
    },
    {
      tema: 'Dois conjuntos no diagrama',
      aula: 27,
      treino: { nivel: 'avancado', jogo: 4, caso: 'mo.arquiteto.conjuntos.advanced.4' },
      pontos: 4,
      enunciado:
        'Numa turma de 40 alunos, 25 usam ônibus, 18 usam bicicleta e 5 não usam nenhum dos dois. Quantos alunos usam os dois?',
      figura: {
        desenho: 'arb-venn',
        titulo: 'A turma no diagrama',
        descricao:
          'Um retângulo, a turma de 40 alunos, com dois círculos que se cruzam: ônibus, 25 alunos, e bicicleta, 18 alunos. Fora dos círculos, 5 alunos. No cruzamento, um ponto de interrogação.',
        valores: {
          total: 'turma: 40 alunos',
          nomes: ['ônibus: 25', 'bicicleta: 18'],
          fora: 'nenhum: 5',
        },
      },
      alternativas: ['3', '17', '10', '7', '8'],
      certa: 4,
      porques: {
        0: 'Fez 25 + 18 − 40 e esqueceu os 5 que ficam fora dos círculos.',
        1: '17 são os que usam só ônibus.',
        2: '10 são os que usam só bicicleta.',
        3: 'Fez 25 − 18. A diferença dos grupos não diz quem está nos dois.',
      },
      tipos: {
        0: 'casos',
        1: 'pergunta',
        2: 'pergunta',
        3: 'relacao',
      },
      comoPensar:
        'No diagrama, os que usam algum dos dois estão dentro dos círculos: 40 − 5 = 35. Somando 25 + 18 = 43, quem usa os dois foi contado duas vezes: 43 − 35 = 8.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          '(25 − x) + (18 − x) + x + 5 = 40 → 48 − x = 40 → x = 8 (só ônibus 17, só bicicleta 10)',
      },
      eSe: {
        pergunta: 'E se 10 alunos não usassem nenhum dos dois?',
        resposta: '13: dentro dos círculos ficam 30, e 43 − 30 = 13.',
      },
    },
    {
      tema: 'Ciclos no calendário',
      aula: 34,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.arquiteto.calendario.basic.1' },
      pontos: 4,
      enunciado:
        'Num ano, o dia 1º de março caiu num domingo. Em que dia da semana caiu o 1º de setembro desse mesmo ano?',
      figura: {
        desenho: 'arb-calendario',
        titulo: 'O março desse ano',
        descricao:
          'O calendário de março, com o dia 1º num domingo e os 31 dias. Ao lado, a pergunta: 1º de setembro, que dia da semana?',
        valores: { mes: 'março', comeca: 0, dias: 31, pergunta: '1º de setembro: ?' },
      },
      alternativas: ['segunda-feira', 'terça-feira', 'quarta-feira', 'sexta-feira', 'domingo'],
      certa: 1,
      porques: {
        0: 'Contou um dia a menos. De 1º de março a 1º de setembro são 184 dias.',
        2: 'Contou um dia a mais. De 1º de março a 1º de setembro são 184 dias.',
        3: 'Usou 30 dias em todos os meses. Março, maio, julho e agosto têm 31.',
        4: 'Supôs que cada mês tem 4 semanas exatas. Os meses têm 2 ou 3 dias a mais.',
      },
      tipos: {
        0: 'casos',
        2: 'casos',
        3: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Ande de 1º em 1º. Março tem 31 dias, 4 semanas e 3 dias: o 1º de abril cai 3 dias depois do domingo, na quarta. Abril tem 30 (2 a mais): 1º de maio, sexta. Maio, 31: segunda. Junho, 30: quarta. Julho, 31: sábado. Agosto, 31: terça.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '31 + 30 + 31 + 30 + 31 + 31 = 184 = 7 × 26 + 2: dois dias depois do domingo, terça',
      },
      eSe: {
        pergunta: 'E o 1º de dezembro?',
        resposta:
          'Terça-feira também: setembro, outubro e novembro somam 30 + 31 + 30 = 91 dias, 13 semanas exatas.',
      },
    },
    {
      tema: 'Divisibilidade por 4 e por 9',
      aula: 7,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.arquiteto.divisibilidade.basic.3' },
      pontos: 4,
      enunciado:
        'No número 3■4■, cada ■ é um algarismo, e os dois podem ser diferentes. Quantos números assim são múltiplos de 36?',
      figura: {
        desenho: 'arb-numero',
        titulo: 'O número com dois algarismos escondidos',
        descricao:
          'O número 3■4■ em quatro casas: 3, um quadrado escondido, 4 e outro quadrado escondido. Embaixo: múltiplo de 36?',
        valores: { casas: ['3', '■', '4', '■'], pergunta: 'múltiplo de 36?' },
      },
      alternativas: ['1', '6', '11', '3', '30'],
      certa: 3,
      porques: {
        0: 'Só procurou a soma dos algarismos 9. A soma 18 também é múltiplo de 9.',
        1: 'Achou que basta o número ser par. Para 4, os dois últimos algarismos formam um múltiplo de 4.',
        2: 'Só testou a divisão por 9. Também precisa dividir por 4.',
        4: 'Só testou a divisão por 4. Também precisa dividir por 9.',
      },
      tipos: {
        0: 'casos',
        1: 'relacao',
        2: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Múltiplo de 36 é múltiplo de 4 e de 9. Para 4, os dois últimos algarismos, 4■, formam 40, 44 ou 48. Para 9, a soma 3 + ■ + 4 + ■ é 9 ou 18. Teste cada final: com 0, o outro ■ é 2 (3240); com 4, é 7 (3744); com 8, é 3 (3348). São 3.',
      outroCaminho: {
        rotulo: 'pelos múltiplos de 36',
        texto:
          'Os múltiplos de 36 com quatro algarismos começando por 3 vão de 36 × 84 = 3024 a 36 × 111 = 3996. Percorra a lista olhando a 3ª casa: só 3240, 3348 e 3744 têm o 4 ali.',
      },
      eSe: {
        pergunta: 'E se fossem múltiplos de 12?',
        resposta:
          '10: o final é 40, 44 ou 48, e o outro ■ deixa a soma dos algarismos múltipla de 3.',
      },
    },
    {
      tema: 'Função dada por uma tabela',
      aula: 13,
      treino: { nivel: 'basico', jogo: 14, caso: 'mo.arquiteto.funcao.basic.3' },
      pontos: 4,
      enunciado:
        'Uma máquina recebe um número e devolve outro, sempre pela mesma regra. A tabela mostra alguns resultados. Que número ela devolve quando recebe 50?',
      figura: {
        desenho: 'arb-maquina',
        titulo: 'A máquina e a tabela',
        descricao:
          'Uma máquina com uma entrada e uma saída. A tabela: entra 1, sai 7; entra 2, sai 10; entra 3, sai 13; entra 5, sai 19; entra 50, sai um ponto de interrogação.',
        valores: { entradas: [1, 2, 3, 5, 50], saidas: [7, 10, 13, 19] },
      },
      alternativas: ['154', '150', '350', '190', '151'],
      certa: 0,
      porques: {
        1: 'Achou a parte 3 × 50 e esqueceu o 4 que a regra soma.',
        2: 'Fez 7 × 50, como se a saída fosse proporcional à entrada. Com 2, a saída não dobra: dá 10, não 14.',
        3: 'Fez 19 × 10: 50 é 10 vezes 5, mas a saída não cresce 10 vezes.',
        4: 'Contou um salto a menos. Do 1 ao 50 são 49 saltos de 3.',
      },
      tipos: {
        1: 'pergunta',
        2: 'relacao',
        3: 'relacao',
        4: 'casos',
      },
      comoPensar:
        'Olhe os saltos da tabela: do 1 para o 2, a saída sobe 3; do 2 para o 3, sobe 3; do 3 para o 5, sobe 6, 3 por unidade. Do 1 ao 50 são 49 unidades: 7 + 49 × 3 = 154.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'saída = 3 × entrada + 4: 3 × 50 + 4 = 154 (confira: 3 × 5 + 4 = 19)',
      },
      eSe: {
        pergunta: 'E que número entra para sair 100?',
        resposta: '32: 100 − 4 = 96, e 96 ÷ 3 = 32.',
      },
    },
    // 21–30 · 5 pontos
    {
      tema: 'Garantir no pior caso',
      aula: 5,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.arquiteto.gavetas.basic.4' },
      pontos: 5,
      enunciado:
        'Num pote escuro há 10 balas de morango, 7 de uva e 4 de limão. Quantas balas é preciso tirar, sem olhar, para garantir 6 do mesmo sabor?',
      figura: {
        desenho: 'arb-pote',
        titulo: 'O pote de balas',
        descricao: 'Um pote com 10 balas de morango, 7 de uva e 4 de limão, todas misturadas.',
        valores: { sabores: ['morango', 'uva', 'limão'], quantos: [10, 7, 4] },
      },
      alternativas: ['16', '6', '18', '15', '21'],
      certa: 3,
      porques: {
        0: 'Contou 5 de cada sabor no azar. De limão só há 4.',
        1: 'Com 6, só dá certo com sorte. A pergunta é garantir.',
        2: 'Fez 3 sabores × 6. O azar é ter 5, não 6, de cada.',
        4: 'Tirou todas as balas. Com menos, já se garante.',
      },
      tipos: {
        0: 'casos',
        1: 'pergunta',
        2: 'relacao',
        4: 'testar',
      },
      comoPensar:
        'Pense no maior azar: tirar o máximo de balas sem ter 6 de nenhum sabor. São 5 de morango, 5 de uva e as 4 de limão, que nem chegam a 6: 14 balas. A próxima é de morango ou de uva e completa 6: 15.',
      outroCaminho: {
        rotulo: 'testando 14 e 15',
        texto:
          'Com 14 ainda pode faltar: 5, 5 e 4. Com 15, se morango e uva tivessem no máximo 5 cada, seriam no máximo 5 + 5 + 4 = 14 balas. Não dá: algum sabor tem 6.',
      },
      eSe: {
        pergunta: 'E para garantir 4 do mesmo sabor?',
        resposta: '10: o azar é 3 de cada sabor, 9 balas, e a próxima completa 4.',
      },
    },
    {
      tema: 'Dedução em cadeia',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 4, caso: 'logica-n2-recuperacao-2#1' },
      pontos: 5,
      enunciado:
        'Quatro amigos foram ou não a uma festa, e as quatro pistas do cartão são verdadeiras. Pelo menos dois foram. Quem foi à festa?',
      figura: {
        desenho: 'arb-cartao',
        titulo: 'As pistas da festa',
        descricao:
          'Um cartão com quatro pistas. 1: se Helena foi, Júlio foi. 2: se Júlio foi, Dedé não foi. 3: Dedé ou Debinha foi, ou os dois. 4: Debinha só foi se Helena foi.',
        valores: {
          titulo: 'pistas',
          linhas: [
            '1. Se Helena foi, Júlio foi.',
            '2. Se Júlio foi, Dedé não foi.',
            '3. Dedé ou Debinha foi (ou os dois).',
            '4. Debinha só foi se Helena foi.',
          ],
        },
      },
      alternativas: [
        'Helena, Júlio e Debinha',
        'Só o Dedé',
        'Os quatro',
        'Dedé e Debinha',
        'Helena e Júlio',
      ],
      certa: 0,
      porques: {
        1: 'Só o Dedé fecha as quatro pistas, mas é uma pessoa só. Foram pelo menos dois.',
        2: 'Com o Júlio lá, a pista 2 tira o Dedé.',
        3: 'Leu a pista 4 ao contrário. A Debinha só vai se a Helena for, e aqui a Helena não foi.',
        4: 'Parou antes: com o Dedé fora, a pista 3 obriga a Debinha a ir.',
      },
      tipos: {
        1: 'testar',
        2: 'testar',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'Teste a Helena. Se ela não foi, pela pista 4 a Debinha não foi; pela 3, o Dedé foi; e pela 2, com o Dedé lá, o Júlio não foi. Sobra só o Dedé: não serve. Então a Helena foi: o Júlio foi (pista 1), o Dedé não (2) e a Debinha foi (3). A pista 4 confere.',
      outroCaminho: {
        rotulo: 'começando pelo Dedé',
        texto:
          'Se o Dedé foi, pela pista 2 o Júlio não foi; pela 1, a Helena também não; pela 4, a Debinha também não. Seria só o Dedé, menos de dois. Então o Dedé não foi: a Debinha foi (3), a Helena foi (4) e o Júlio foi (1).',
      },
      eSe: {
        pergunta: 'E se o cartão não dissesse que pelo menos dois foram?',
        resposta: 'Haveria duas respostas: Helena, Júlio e Debinha, ou só o Dedé.',
      },
    },
    {
      tema: 'Padrão com expressão',
      aula: 3,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.arquiteto.ciclo.basic.4' },
      pontos: 5,
      enunciado:
        'Piscinas quadradas de ladrilhos são cercadas por uma borda de ladrilhos iguais, como na figura. Uma borda usou 100 ladrilhos. Quantos ladrilhos tem essa piscina?',
      figura: {
        desenho: 'arb-piscinas',
        titulo: 'As piscinas e as bordas',
        descricao:
          'Três piscinas quadradas de ladrilhos azuis, de lado 1, 2 e 3, cada uma cercada por uma volta de ladrilhos amarelos: 8, 12 e 16 ladrilhos na borda.',
        valores: { lados: [1, 2, 3], bordas: [8, 12, 16] },
      },
      alternativas: ['625', '24', '529', '676', '576'],
      certa: 4,
      porques: {
        0: 'Fez 100 ÷ 4 = 25 e esqueceu os 4 ladrilhos dos cantos.',
        1: '24 é o lado da piscina. A pergunta é quantos ladrilhos ela tem.',
        2: 'Tirou os cantos duas vezes: (100 − 8) ÷ 4 = 23. São só 4 cantos.',
        3: '676 é a piscina com a borda junto, o quadrado de lado 26.',
      },
      tipos: {
        0: 'casos',
        1: 'pergunta',
        2: 'casos',
        3: 'pergunta',
      },
      comoPensar:
        'Conte as bordas da figura: 8, 12, 16. Cada lado a mais põe 4 ladrilhos. A piscina de lado n tem na borda 4 fileiras de n, mais os 4 cantos: 4n + 4. Com 100: 4n = 96, n = 24. A piscina tem 24 × 24 = 576 ladrilhos.',
      outroCaminho: {
        rotulo: 'pelo quadrado de fora',
        texto:
          'A piscina e a borda formam um quadrado de lado n + 2, e a borda é o de fora menos o de dentro. Com o de fora de lado 26 e o de dentro de lado 24: 676 − 576 = 100. Confere.',
      },
      eSe: {
        pergunta: 'E se a borda usasse 60 ladrilhos?',
        resposta: '196: 4n + 4 = 60 dá n = 14, e 14 × 14 = 196.',
      },
    },
    {
      tema: 'Procurar o maior com tabela',
      aula: 35,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.arquiteto.area.intermediate.4' },
      pontos: 5,
      enunciado:
        'Escreva 14 como soma de inteiros positivos (pode repetir parcelas) e multiplique as parcelas. Qual é o maior produto possível?',
      figura: {
        desenho: 'arb-parcelas',
        titulo: 'Uma soma e o seu produto',
        descricao:
          'Um exemplo: 14 = 2 + 5 + 7, e o produto 2 × 5 × 7 = 70. Embaixo, a pergunta: o maior produto possível.',
        valores: {
          soma: '14 = 2 + 5 + 7',
          produto: '2 × 5 × 7 = 70',
          pergunta: 'maior produto: ?',
        },
      },
      alternativas: ['49', '128', '162', '100', '120'],
      certa: 2,
      porques: {
        0: 'Testou só com duas parcelas, 7 × 7. Com mais parcelas, o produto cresce.',
        1: 'Usou só parcelas 2. Dois 3 valem mais que três 2: 9 > 8.',
        3: 'Parou em três parcelas, 5 × 5 × 4. Com cinco, dá mais.',
        4: 'Usou parcelas diferentes, 2 + 3 + 4 + 5. O enunciado deixa repetir.',
      },
      tipos: {
        0: 'casos',
        1: 'relacao',
        3: 'casos',
        4: 'testar',
      },
      comoPensar:
        'Monte a tabela pelo número de parcelas, sempre com parcelas quase iguais: 2 parcelas, 7 × 7 = 49; 3, 5 × 5 × 4 = 100; 4, 4 × 4 × 3 × 3 = 144; 5, 3 × 3 × 3 × 3 × 2 = 162; 6, 3 × 3 × 2 × 2 × 2 × 2 = 144. Depois cai. O maior é 162.',
      outroCaminho: {
        rotulo: 'trocando parcelas',
        texto:
          'Uma parcela 4 ou maior pode virar 2 + o resto sem diminuir o produto; um 1 não ajuda; e três 2 valem menos que dois 3 (8 < 9). Sobram só 3 e no máximo dois 2: 14 = 3 + 3 + 3 + 3 + 2, produto 162.',
      },
      eSe: { pergunta: 'E para 10?', resposta: '36: 10 = 3 + 3 + 4, ou 3 + 3 + 2 + 2.' },
    },
    {
      tema: 'Vistas de uma construção',
      aula: 18,
      treino: { nivel: 'avancado', jogo: 25, caso: 'mo.arquiteto.oficina-pecas.advanced#1' },
      pontos: 5,
      enunciado:
        'A figura é a vista de cima de uma construção de cubos iguais: cada número diz quantos cubos há empilhados ali. Quantos quadrados aparecem na vista de frente?',
      figura: {
        desenho: 'arb-vista',
        titulo: 'A construção vista de cima',
        descricao:
          'Uma grade 3 por 3 vista de cima, com a frente embaixo. Fileira de trás: 4, 1 e 3 cubos. Fileira do meio: 1, 1 e 1. Fileira da frente: 2, 3 e 2. Uma seta embaixo marca a frente.',
        valores: {
          alturas: [
            [4, 1, 3],
            [1, 1, 1],
            [2, 3, 2],
          ],
        },
      },
      alternativas: ['18', '10', '8', '7', '9'],
      certa: 1,
      porques: {
        0: '18 é o total de cubos. Da frente, muitos ficam escondidos atrás de outros.',
        2: '8 é a vista de lado: o maior de cada fileira. De frente, vale o maior de cada coluna.',
        3: 'Contou só a fileira da frente. As pilhas mais altas de trás aparecem por cima dela.',
        4: '9 é a vista de cima, um quadrado por pilha.',
      },
      tipos: {
        0: 'pergunta',
        2: 'pergunta',
        3: 'casos',
        4: 'pergunta',
      },
      comoPensar:
        'De frente, cada coluna da grade vira uma coluna de quadrados, tão alta quanto a pilha mais alta dela; as mais baixas ficam escondidas. Coluna da esquerda: 4, 1 e 2, aparece 4. Do meio: 1, 1 e 3, aparece 3. Da direita: 3, 1 e 2, aparece 3. 4 + 3 + 3 = 10.',
      outroCaminho: {
        rotulo: 'desenhando a vista',
        texto:
          'Desenhe na malha a vista de frente: 4 quadrados empilhados à esquerda, 3 no meio e 3 à direita, 10. Desenhe também a de lado: 4, 1 e 3, 8. A mesma construção dá vistas diferentes.',
      },
      eSe: {
        pergunta: 'E na vista de lado, pela direita?',
        resposta: '8 quadrados: de lado aparece a pilha mais alta de cada fileira, 4, 1 e 3.',
      },
    },
    {
      tema: 'Códigos com repetição',
      aula: 24,
      treino: { nivel: 'intermediario', jogo: 1, caso: 'mo.arquiteto.contagem.intermediate.3' },
      pontos: 5,
      enunciado:
        'Uma senha tem 4 algarismos e usa só o 1, o 2 e o 3, cada um pelo menos uma vez. Quantas senhas assim existem?',
      figura: {
        desenho: 'arb-senha',
        titulo: 'A senha de 4 casas',
        descricao:
          'Quatro casas vazias para a senha e as teclas 1, 2 e 3. Embaixo, um exemplo que vale: 1 2 3 1.',
        valores: { casas: 4, teclas: ['1', '2', '3'], exemplo: '1231' },
      },
      alternativas: ['81', '33', '12', '72', '36'],
      certa: 4,
      porques: {
        0: '81 são todas as senhas de 1, 2 e 3, até as que deixam um algarismo de fora.',
        1: 'Tirou as 48 sem algum algarismo, mas 1111, 2222 e 3333 foram tiradas duas vezes. Devolva 3.',
        2: 'Contou com um algarismo fixo repetido. Qualquer um dos três pode ser o repetido.',
        3: 'Tratou as duas cópias do algarismo repetido como diferentes: 3 × 24. Trocar uma pela outra dá a mesma senha.',
      },
      tipos: {
        0: 'pergunta',
        1: 'casos',
        2: 'casos',
        3: 'casos',
      },
      comoPensar:
        'Com 4 casas e 3 algarismos, um deles aparece duas vezes. Escolha qual repete: 3 jeitos. Escolha as 2 casas dele: 6 jeitos. Os outros dois ocupam as 2 casas que sobram de 2 jeitos. 3 × 6 × 2 = 36.',
      outroCaminho: {
        rotulo: 'tirando as que deixam algarismo de fora',
        texto:
          'Sem regra, são 3⁴ = 81. Sem o 1, há 2⁴ = 16; sem o 2, 16; sem o 3, 16. Mas 1111, 2222 e 3333 foram tiradas duas vezes. 81 − 48 + 3 = 36.',
      },
      eSe: {
        pergunta: 'E com 5 algarismos?',
        resposta: '150: 3⁵ = 243, menos 3 × 2⁵ = 96, mais 3: 243 − 96 + 3 = 150.',
      },
    },
    {
      tema: 'Diagonais de um polígono',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 2, caso: 'contagem-casos-4#3' },
      pontos: 5,
      enunciado:
        'Doze pessoas sentam em volta de uma mesa redonda. Cada uma aperta a mão de todas as outras, menos das duas vizinhas. Quantos apertos de mão há?',
      figura: {
        desenho: 'arb-mesa',
        titulo: 'A mesa redonda',
        descricao:
          'Uma mesa redonda com 12 lugares igualmente espaçados. Uma das pessoas está destacada, e as duas vizinhas dela estão marcadas.',
        valores: { lugares: 12 },
      },
      alternativas: ['108', '66', '9', '54', '60'],
      certa: 3,
      porques: {
        0: 'Fez 12 × 9 e não dividiu por 2. Cada aperto junta duas pessoas e foi contado duas vezes.',
        1: '66 são todos os pares, até os de vizinhas.',
        2: '9 são os apertos de uma pessoa só.',
        4: 'Tirou as 2 vizinhas, mas não a própria pessoa: cada uma aperta 9 mãos, não 10.',
      },
      tipos: {
        0: 'casos',
        1: 'casos',
        2: 'pergunta',
        4: 'casos',
      },
      comoPensar:
        'Comece pequeno: com 5 pessoas, cada uma aperta 2 mãos, 5 × 2 ÷ 2 = 5, as diagonais do pentágono. Com 12, cada pessoa aperta a mão de 12 − 3 = 9 (não ela mesma nem as 2 vizinhas). 12 × 9 = 108 conta cada aperto duas vezes: 54.',
      outroCaminho: {
        rotulo: 'pelos pares',
        texto:
          'Todos os pares de pessoas: 12 × 11 ÷ 2 = 66. Os pares de vizinhas são 12, os lados do polígono. 66 − 12 = 54: as diagonais do polígono de 12 lados.',
      },
      eSe: {
        pergunta: 'E se ninguém apertasse também a mão de quem está bem à sua frente?',
        resposta: '48: os 6 pares frente a frente saem dos 54.',
      },
    },
    {
      tema: 'Teorema de Pitágoras',
      aula: 16,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'pitagoras-2#2' },
      pontos: 5,
      enunciado:
        'Uma escada de 2,5 m está encostada numa parede, com o pé a 0,7 m dela. O pé escorrega 0,8 m para longe da parede. Quanto o topo desce?',
      figura: {
        desenho: 'arb-escada',
        titulo: 'A escada que escorrega',
        descricao:
          'Uma parede e o chão. A escada de 2,5 m encostada, com o pé a 0,7 m da parede. Tracejada, a escada depois de o pé escorregar mais 0,8 m.',
        valores: { escada: '2,5 m', pe: '0,7 m', escorrega: '0,8 m' },
      },
      alternativas: ['0,4 m', '0,8 m', '2 m', '2,4 m', '0,5 m'],
      certa: 0,
      porques: {
        1: 'Supôs que o topo desce o mesmo que o pé anda. Não desce: o triângulo muda de forma.',
        2: '2 m é a altura do topo depois, não quanto ele desceu.',
        3: '2,4 m é a altura do topo antes de escorregar.',
        4: 'Supôs que o topo estava a 2,5 m do chão. Inclinada, a escada alcança menos que o comprimento dela.',
      },
      tipos: {
        1: 'relacao',
        2: 'pergunta',
        3: 'pergunta',
        4: 'relacao',
      },
      comoPensar:
        'Desenhe os dois triângulos. Antes: hipotenusa 2,5 e chão 0,7; a altura h tem h² = 6,25 − 0,49 = 5,76, h = 2,4. Depois: chão 0,7 + 0,8 = 1,5; h² = 6,25 − 2,25 = 4, h = 2. O topo desce 2,4 − 2 = 0,4 m.',
      outroCaminho: {
        rotulo: 'pelos triângulos conhecidos',
        texto:
          'Em decímetros: 7, 24 e 25 (49 + 576 = 625) e 15, 20 e 25 (o 3, 4, 5 vezes 5). A altura passa de 24 dm para 20 dm: desce 4 dm, 0,4 m.',
      },
      eSe: {
        pergunta: 'E se o pé escorregasse até 2,4 m da parede?',
        resposta: 'O topo desceria 1,7 m: ficaria a 0,7 m do chão, o mesmo triângulo deitado.',
      },
    },
    {
      tema: 'O que não muda',
      aula: 22,
      treino: { nivel: 'avancado', jogo: 10, caso: 'laboratorio.l15.processo-soma#1' },
      pontos: 5,
      enunciado:
        'Uma barra de chocolate tem 4 × 6 quadradinhos. Cada corte parte um só pedaço em dois, numa linha da grade. Quantos cortes separam os 24 quadradinhos?',
      figura: {
        desenho: 'arb-chocolate',
        titulo: 'A barra de chocolate',
        descricao:
          'Uma barra de 4 por 6 quadradinhos. Um primeiro corte tracejado parte a barra em dois pedaços.',
        valores: { linhas: 4, colunas: 6, corte: 2 },
      },
      alternativas: ['24', '8', '23', '12', 'Depende da ordem dos cortes'],
      certa: 2,
      porques: {
        0: '24 são os quadradinhos. Os cortes são um a menos que os pedaços.',
        1: 'Fez 3 + 5, como se um corte partisse vários pedaços de uma vez. Cada corte parte um só.',
        3: 'Supôs que cada corte solta dois quadradinhos. Cada corte faz só um pedaço a mais.',
        4: 'Teste duas ordens: as duas dão o mesmo. Cada corte aumenta os pedaços em exatamente 1.',
      },
      tipos: {
        0: 'casos',
        1: 'relacao',
        3: 'relacao',
        4: 'testar',
      },
      comoPensar:
        'Teste com barras pequenas: 1 × 2 precisa de 1 corte; 2 × 2, de 3, de qualquer jeito. Cada corte aumenta o número de pedaços em exatamente 1. Começa com 1 pedaço e termina com 24: são 23 cortes, em qualquer ordem.',
      outroCaminho: {
        rotulo: 'cortando primeiro as tiras',
        texto:
          'Corte a barra em 4 tiras de 6: 3 cortes. Cada tira precisa de 5 cortes: 4 × 5 = 20. Total 3 + 20 = 23, o mesmo que a contagem dos pedaços garante.',
      },
      eSe: {
        pergunta: 'E uma barra de 5 × 7?',
        resposta: '34 cortes: começa com 1 pedaço e termina com 35.',
      },
    },
    {
      tema: 'Contraexemplo',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 6, caso: 'restos-2#8' },
      pontos: 5,
      enunciado:
        'Helena disse: “Todo número divisível por 4 e por 6 é divisível por 24.” Qual destes números mostra que a frase de Helena está errada?',
      figura: {
        desenho: 'arb-cartao',
        titulo: 'A frase de Helena',
        descricao:
          'Um cartão com a frase de Helena: todo número divisível por 4 e por 6 é divisível por 24.',
        valores: {
          titulo: 'Helena disse',
          linhas: ['Todo número divisível', 'por 4 e por 6 é', 'divisível por 24.'],
        },
      },
      alternativas: ['24', '36', '18', '20', 'Nenhum: a frase é verdadeira'],
      certa: 1,
      porques: {
        0: '24 é divisível por 4, por 6 e por 24: ele concorda com a frase, não a derruba.',
        2: '18 não é divisível por 4. A frase só fala de números divisíveis por 4 e por 6.',
        3: '20 não é divisível por 6. Não serve para testar a frase.',
        4: 'Supôs que 4 × 6 = 24 garante. O 4 e o 6 têm o fator 2 em comum.',
      },
      tipos: {
        0: 'pergunta',
        2: 'testar',
        3: 'testar',
        4: 'relacao',
      },
      comoPensar:
        'Teste os múltiplos comuns de 4 e 6, do menor para o maior: 12, 24, 36… O 12 já não é divisível por 24. Nas alternativas, o 36 é divisível por 4 (4 × 9) e por 6 (6 × 6), mas 36 ÷ 24 não é exato: ele derruba a frase.',
      outroCaminho: {
        rotulo: 'pelos fatores',
        texto:
          '4 = 2 × 2 e 6 = 2 × 3 têm um 2 em comum. Ser divisível pelos dois garante só 2 × 2 × 3 = 12, não 2 × 2 × 2 × 3 = 24. O contraexemplo tem o 12 e não tem o 24: 36 = 12 × 3.',
      },
      eSe: {
        pergunta: 'E a frase “todo número divisível por 3 e por 8 é divisível por 24”?',
        resposta:
          'É verdadeira: 3 e 8 não têm fator em comum, então ser divisível pelos dois é ser divisível por 24.',
      },
    },
  ],
}
