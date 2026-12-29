import type { ProvaDoArquiteto } from './tipos'

/**
 * OBMEP 2 · 1ª fase do Arquiteto (versão 2, 8º e 9º anos): 20 questões autorais, uma por aula do
 * curso, em 4 trechos de 5, do mais fácil ao mais difícil, todas com figura. Cada errada tem o
 * porquê e o tipo do engano; a correção traz dois caminhos (pelo caso e outro: em símbolos quando
 * ajuda) e um "E se…?". A certa aparece 4 vezes em cada letra. Portadas do protótipo do canvas
 * (`gen-arq/questoes.py`), onde as contas, a lógica, as contagens e cada "E se…?" foram conferidas.
 */
export const OBMEP_2_FASE_1: ProvaDoArquiteto = {
  arquivo: 'obmep-2-fase-1',
  titulo: 'OBMEP 2 · 1ª fase',
  pausas: [5, 10, 15],
  questoes: [
    // Trecho 1
    {
      tema: 'Porcentagens sucessivas',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'porcentagem-n2-2#1' },
      enunciado:
        'Uma bicicleta custava 500 reais. O preço subiu 20% e, depois, baixou 20%. Quanto ela custa agora?',
      figura: {
        desenho: 'arf-preco',
        titulo: 'Porcentagens sucessivas',
        descricao:
          'Preço de 500 reais, uma seta de mais 20% e outra de menos 20%, e o preço de agora em branco.',
        valores: {},
      },
      alternativas: ['480 reais', '500 reais', '120 reais', '384 reais', '96 reais'],
      certa: 0,
      porques: {
        1: 'O aumento e o desconto não se anulam: os 20% de desconto são de 600, não de 500.',
        2: '120 é o desconto, 20% de 600. Falta tirar do preço.',
        3: 'Deu o desconto duas vezes: 600 × 0,8 × 0,8. Olhe quantos descontos o enunciado dá.',
        4: '0,96 é o fator 1,2 × 0,8. Falta multiplicar por 500.',
      },
      tipos: {
        1: 'relacao',
        2: 'pergunta',
        3: 'testar',
        4: 'pergunta',
      },
      comoPensar:
        'Subiu 20%: 500 + 100 = 600. O desconto é 20% de 600, que é 120: 600 − 120 = 480. Ficou 4% abaixo do começo.',
      outroCaminho: { rotulo: 'em símbolos', texto: '500 × 1,2 × 0,8 = 500 × 0,96 = 480' },
      eSe: {
        pergunta: 'E se primeiro baixasse 20% e depois subisse 20%?',
        resposta: '480 reais de novo: 500 × 0,8 × 1,2. A ordem não muda o resultado.',
      },
    },
    {
      tema: 'Razão numa mistura',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 15, caso: 'proporcao-recuperacao-2#3' },
      enunciado:
        'Um suco leva 2 partes de concentrado para 5 de água. Para fazer 21 litros de suco, quantos litros de concentrado são precisos?',
      figura: {
        desenho: 'arf-suco',
        titulo: 'Razão numa mistura',
        descricao:
          'Duas partes de concentrado e cinco partes de água lado a lado, e 21 litros de suco ao todo.',
        valores: {},
      },
      alternativas: ['8,4', '15', '6', '4,2', '3'],
      certa: 2,
      porques: {
        0: 'Comparou com a água (21 × 2 ÷ 5). A razão é com o total de 7 partes.',
        1: '15 litros é a água. A pergunta é sobre a outra parte da mistura.',
        3: 'Dividiu 21 por 5. O suco tem 2 + 5 = 7 partes.',
        4: '3 litros é uma parte. O concentrado tem duas.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        3: 'relacao',
        4: 'pergunta',
      },
      comoPensar:
        'Cada porção tem 2 + 5 = 7 partes. 21 litros ÷ 7 = 3 litros por parte. Concentrado: 2 partes, 6 litros. Confira: 6 + 15 = 21.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'c = 21 × 2/7 = 6' },
      eSe: {
        pergunta: 'E para 35 litros de suco?',
        resposta: '10 litros: 35 ÷ 7 = 5 por parte, 2 partes.',
      },
    },
    {
      tema: 'Idades numa equação',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 17, caso: 'mo.arquiteto.equacao.intermediate.4' },
      enunciado:
        'Hoje Helena tem o triplo da idade de Dedé. Daqui a 12 anos, ela terá o dobro da idade dele. Quantos anos Dedé tem hoje?',
      figura: {
        desenho: 'arb-tabela',
        titulo: 'Idades numa equação',
        descricao:
          'Uma tabela com a idade de Dedé e a de Helena, hoje e daqui a 12 anos. Hoje, Helena tem o triplo; daqui a 12 anos, o dobro.',
        valores: {
          colunas: ['idade', 'hoje', 'em 12 anos'],
          celulas: ['Dedé', '?', '? + 12', 'Helena', 'o triplo', 'o dobro'],
        },
      },
      alternativas: ['24', '12', '36', '8', '18'],
      certa: 1,
      porques: {
        0: '24 é a idade de Dedé daqui a 12 anos.',
        2: '36 é a idade de Helena hoje.',
        3: 'Com 8, daqui a 12 anos seriam 20 e 36: 36 não é o dobro de 20.',
        4: 'Com 18, daqui a 12 anos seriam 30 e 66: passa do dobro.',
      },
      tipos: {
        0: 'pergunta',
        2: 'pergunta',
        3: 'testar',
        4: 'testar',
      },
      comoPensar:
        'Teste numa tabela: com 10, daqui a 12 anos seriam 22 e 42, quase o dobro; com 12, seriam 24 e 48, o dobro. Dedé tem 12.',
      outroCaminho: { rotulo: 'em símbolos', texto: '3d + 12 = 2(d + 12) → d = 12' },
      eSe: {
        pergunta: 'E se hoje Helena tivesse o quádruplo, e daqui a 12 anos o dobro?',
        resposta: '6 anos: hoje 6 e 24; daqui a 12, 18 e 36.',
      },
    },
    {
      tema: 'O último algarismo de uma potência',
      aula: 23,
      treino: {
        nivel: 'intermediario',
        jogo: 6,
        caso: 'mo.arquiteto.divisao-euclidiana.intermediate.1',
      },
      enunciado: 'Qual é o algarismo das unidades de 7 elevado a 2026?',
      figura: {
        desenho: 'arf-potencias',
        titulo: 'O último algarismo de uma potência',
        descricao:
          'As potências 7, 49, 343, 2401 e 16807, e a pergunta sobre o último algarismo de 7 elevado a 2026.',
        valores: {},
      },
      alternativas: ['7', '1', '3', '9', '2'],
      certa: 3,
      porques: {
        0: 'O último algarismo muda: 7, 9, 3, 1 e repete.',
        1: 'Termina em 1 quando o expoente é múltiplo de 4. 2026 deixa resto 2.',
        2: 'Contou o ciclo a partir do 9: a 1ª potência termina em 7.',
        4: 'Multiplicou 7 por 2026. Elevar é multiplicar 7 por ele mesmo, 2026 vezes.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        2: 'casos',
        4: 'relacao',
      },
      comoPensar:
        'Olhe só o último algarismo: 7, 9, 3, 1, e repete de 4 em 4. 2026 = 4 × 506 + 2: é o 2º do ciclo, o 9.',
      outroCaminho: { rotulo: 'em símbolos', texto: '7^(4k + 2) termina como 7² = 49' },
      eSe: {
        pergunta: 'E 3 elevado a 2026, termina em quê?',
        resposta: 'Em 9: o ciclo é 3, 9, 7, 1, e 2026 é o 2º do ciclo.',
      },
    },
    {
      tema: 'Distância no plano',
      aula: 16,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'coordenadas-3#3' },
      enunciado:
        'Num mapa quadriculado, a escola está no ponto (1, 2) e a praça no ponto (7, 10). Qual é a distância em linha reta entre elas?',
      figura: {
        desenho: 'arf-mapa',
        titulo: 'Distância no plano',
        descricao:
          'Um plano quadriculado com a escola em (1, 2), a praça em (7, 10) e a linha reta entre elas.',
        valores: {},
      },
      alternativas: ['14', '100', '48', '8', '10'],
      certa: 4,
      porques: {
        0: 'Somou 6 e 8: esse é o caminho pelas ruas, não a linha reta.',
        1: '100 é o quadrado da distância. Falta a raiz.',
        2: 'Multiplicou 6 por 8. Na linha reta, quem se soma são os quadrados de 6 e de 8.',
        3: '8 é só o quanto subiu. A linha reta também anda 6 para o lado.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        2: 'relacao',
        3: 'pergunta',
      },
      comoPensar:
        'Ande 6 para a direita (de 1 a 7) e 8 para cima (de 2 a 10). A linha reta fecha um triângulo retângulo de catetos 6 e 8: é o 3, 4, 5 dobrado, então 10.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'd² = 6² + 8² = 100 → d = 10' },
      eSe: {
        pergunta: 'E de (1, 2) até (10, 14)?',
        resposta: '15: andar 9 e subir 12, o 3, 4, 5 vezes três.',
      },
    },
    // Trecho 2
    {
      tema: 'Semelhança com sombras',
      aula: 15,
      treino: { nivel: 'avancado', jogo: 20, caso: 'investigacao.semelhanca#2' },
      enunciado:
        'Na mesma hora, um poste de 6 m faz uma sombra de 4 m, e um prédio faz uma sombra de 18 m. Qual é a altura do prédio?',
      figura: {
        desenho: 'arf-sombras',
        titulo: 'Semelhança com sombras',
        descricao:
          'Um poste de 6 metros com sombra de 4 metros e um prédio com sombra de 18 metros.',
        valores: {},
      },
      alternativas: ['20 m', '12 m', '108 m', '27 m', '16 m'],
      certa: 3,
      porques: {
        0: 'Somou 2 à sombra. A relação entre altura e sombra é de vezes.',
        1: 'Inverteu a razão: 18 × 4 ÷ 6. Quem tem a sombra maior também é mais alto.',
        2: 'Multiplicou 6 por 18 e parou. Falta dividir por 4, a outra sombra.',
        4: 'Tirou 2 da sombra: usou a diferença ao contrário.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        2: 'pergunta',
        4: 'relacao',
      },
      comoPensar:
        'A sombra do prédio é 18 ÷ 4 = 4,5 vezes a do poste. A altura também: 6 × 4,5 = 27 m.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'h/18 = 6/4 → h = 27' },
      eSe: {
        pergunta: 'E se a sombra do prédio fosse 10 m?',
        resposta: '15 m: a altura é 1,5 vez a sombra.',
      },
    },
    {
      tema: 'Ângulos de um polígono regular',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 24, caso: 'mo.arquiteto.angulos.intermediate.4' },
      enunciado: 'Cada ângulo interno de um polígono regular mede 140°. Quantos lados ele tem?',
      figura: {
        desenho: 'arf-poligono',
        titulo: 'Ângulos de um polígono regular',
        descricao: 'Um pedaço de um polígono regular com um ângulo interno de 140 graus.',
        valores: {},
      },
      alternativas: ['9', '8', '10', '40', '7'],
      certa: 0,
      porques: {
        1: 'Com 8 lados, cada ângulo mede 135°.',
        2: 'Com 10 lados, cada ângulo mede 144°.',
        3: '40° é o ângulo de fora, não o número de lados.',
        4: 'Com 7 lados, cada ângulo mede cerca de 128,6°.',
      },
      tipos: {
        1: 'testar',
        2: 'testar',
        3: 'pergunta',
        4: 'testar',
      },
      comoPensar:
        'Ande em volta do polígono: em cada canto você vira 180° − 140° = 40°. Uma volta inteira são 360°: 360 ÷ 40 = 9 cantos.',
      outroCaminho: { rotulo: 'em símbolos', texto: '(n − 2) × 180 = 140n → n = 9' },
      eSe: {
        pergunta: 'E se cada ângulo medisse 150°?',
        resposta: '12 lados: em cada canto vira 30°, e 360 ÷ 30 = 12.',
      },
    },
    {
      tema: 'Média e o valor que saiu',
      aula: 25,
      treino: { nivel: 'avancado', jogo: 5, caso: 'mo.arquiteto.dados.advanced.2' },
      enunciado:
        'A média de cinco números é 8. Tirando um deles, a média dos quatro que sobram é 7. Que número foi tirado?',
      figura: {
        desenho: 'arf-medias',
        titulo: 'Média e o valor que saiu',
        descricao:
          'Cinco quadrados de média 8; depois, quatro quadrados de média 7, e o número que saiu em branco.',
        valores: {},
      },
      alternativas: ['1', '15', '28', '10', '12'],
      certa: 4,
      porques: {
        0: 'A diferença das médias não é o número que saiu.',
        1: 'Somou as duas médias. Para somar, use os totais: média vezes quantos números.',
        2: '28 é a soma dos quatro que sobraram.',
        3: 'Fez 5 × 8 ÷ 4. O total dos cinco é 40; dele, tire o total dos quatro.',
      },
      tipos: {
        0: 'relacao',
        1: 'relacao',
        2: 'pergunta',
        3: 'relacao',
      },
      comoPensar:
        'Cinco números de média 8 somam 40. Quatro de média 7 somam 28. O que saiu é 40 − 28 = 12.',
      outroCaminho: { rotulo: 'em símbolos', texto: '5 × 8 − 4 × 7 = 12' },
      eSe: {
        pergunta: 'E se a média dos quatro que sobram fosse 9?',
        resposta: 'Saiu o 4: 40 − 36.',
      },
    },
    {
      tema: 'Contar com restrição',
      aula: 4,
      treino: { nivel: 'avancado', jogo: 2, caso: 'mo.arquiteto.decimal.advanced.3' },
      enunciado:
        'Com os algarismos 0, 1, 2, 3 e 4, sem repetir, quantos números pares de três algarismos dá para formar?',
      figura: {
        desenho: 'arf-algarismos',
        titulo: 'Contar com restrição',
        descricao: 'Os algarismos 0, 1, 2, 3 e 4, e três casas para formar um número par.',
        valores: {},
      },
      alternativas: ['36', '30', '48', '60', '18'],
      certa: 1,
      porques: {
        0: 'Deixou o zero começar o número quando ele termina em 2 ou 4.',
        2: '48 são todos os números de três algarismos, pares ou não.',
        3: 'Contou 5 × 4 × 3: todos, até os ímpares e os que começam com 0.',
        4: 'Esqueceu os que terminam em 0. Eles também são pares, e são 12.',
      },
      tipos: {
        0: 'casos',
        2: 'casos',
        3: 'casos',
        4: 'casos',
      },
      comoPensar:
        'Separe pelo último algarismo. Terminando em 0: 4 escolhas para o primeiro e 3 para o do meio, 12. Terminando em 2 ou em 4: o primeiro não pode ser 0 nem o último, 3 escolhas, e o do meio, 3: 9 cada, 18. Total 30.',
      outroCaminho: { rotulo: 'em símbolos', texto: '4 × 3 + 2 × (3 × 3) = 30' },
      eSe: {
        pergunta: 'E se fossem os ímpares, em vez dos pares?',
        resposta: '18: terminam em 1 ou 3, e o primeiro não pode ser 0 nem o último: 2 × 3 × 3.',
      },
    },
    {
      tema: 'Chance sem devolver',
      aula: 20,
      treino: {
        nivel: 'intermediario',
        jogo: 3,
        caso: 'mo.arquiteto.probabilidade.intermediate.2',
      },
      enunciado:
        'Numa caixa há 3 bolas vermelhas e 2 azuis. Sem olhar, tiram-se 2 bolas, uma depois da outra, sem devolver. Qual é a chance de as duas serem vermelhas?',
      figura: {
        desenho: 'arf-caixa-bolas',
        titulo: 'Chance sem devolver',
        descricao: 'Uma caixa com 3 bolas vermelhas e 2 azuis, e duas retiradas sem devolver.',
        valores: {},
      },
      alternativas: ['9/25', '3/5', '3/10', '1/3', '1/2'],
      certa: 2,
      porques: {
        0: 'Fez como se devolvesse a bola: 3/5 × 3/5.',
        1: '3/5 é a chance só da primeira bola. Falta a segunda, com uma bola a menos.',
        3: 'Tratou VV, VA e AA como se tivessem a mesma chance.',
        4: 'Supôs meio a meio. As cores não estão em igual número.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        3: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'A primeira é vermelha em 3 de 5. Sobram 2 vermelhas em 4 bolas. Juntas: 3/5 de 2/4 = 6/20 = 3/10. Confira listando os 10 pares possíveis: 3 são de duas vermelhas.',
      outroCaminho: { rotulo: 'em símbolos', texto: '3/5 × 2/4 = 3/10' },
      eSe: {
        pergunta: 'E se a primeira bola voltasse para a caixa?',
        resposta: '9/25: as duas retiradas ficam iguais, 3/5 de 3/5.',
      },
    },
    // Trecho 3
    {
      tema: 'Duas condições ao mesmo tempo',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 17, caso: 'equacoes-4#3' },
      enunciado:
        'Num estacionamento há só carros e motos: 30 veículos e 100 rodas ao todo. Quantas motos há?',
      figura: {
        desenho: 'arf-estacionamento',
        titulo: 'Duas condições ao mesmo tempo',
        descricao: 'Carros e motos num estacionamento: 30 veículos e 100 rodas.',
        valores: {},
      },
      alternativas: ['20', '15', '10', '25', '50'],
      certa: 2,
      porques: {
        0: '20 são os carros. A pergunta é sobre as motos.',
        1: 'Dividiu os veículos ao meio sem olhar as rodas.',
        3: 'Fez 100 ÷ 4: contou só carros. Eles seriam 25, e os veículos são 30.',
        4: 'Fez 100 ÷ 2: contou só motos. Elas seriam 50, e os veículos são 30.',
      },
      tipos: {
        0: 'pergunta',
        1: 'relacao',
        3: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Se todos fossem motos, seriam 60 rodas. Faltam 40, e cada carro põe 2 rodas a mais: 20 carros. Motos: 30 − 20 = 10. Confira: 80 + 20 = 100.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'c + m = 30 e 4c + 2m = 100 → c = 20, m = 10' },
      eSe: {
        pergunta: 'E com 30 veículos e 84 rodas?',
        resposta: '18 motos: todos motos dariam 60 rodas; faltam 24, então 12 carros.',
      },
    },
    {
      tema: 'Área por recorte',
      aula: 17,
      treino: { nivel: 'intermediario', jogo: 23, caso: 'pitagoras-4#4' },
      enunciado:
        'Num quadrado de lado 8 cm, ligam-se os pontos médios dos lados vizinhos, formando outro quadrado. Qual é a área do quadrado de dentro?',
      figura: {
        desenho: 'arf-quadrado-meio',
        titulo: 'Área por recorte',
        descricao:
          'Um quadrado de lado 8 centímetros com outro quadrado dentro, ligando os pontos médios dos lados.',
        valores: {},
      },
      alternativas: ['16 cm²', '64 cm²', '48 cm²', '8 cm²', '32 cm²'],
      certa: 4,
      porques: {
        0: 'Supôs que o de dentro tem lado 4. O lado dele é a diagonal de um quadradinho de lado 4.',
        1: '64 é o quadrado grande inteiro. Falta tirar os quatro cantos.',
        2: 'Tirou 16: os quatro cantos juntos somam 32.',
        3: '8 é um só triângulo de canto. A pergunta é sobre o quadrado do meio.',
      },
      tipos: {
        0: 'relacao',
        1: 'pergunta',
        2: 'testar',
        3: 'pergunta',
      },
      comoPensar:
        'Os quatro cantos que sobram são triângulos de catetos 4 e 4: cada um tem 8 cm², juntos 32. O de dentro tem 64 − 32 = 32 cm², metade do grande.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'lado de dentro: √(4² + 4²) = 4√2; área (4√2)² = 32',
      },
      eSe: {
        pergunta: 'E se ligasse os pontos médios do quadrado de dentro?',
        resposta: '16 cm²: cada vez, a área cai pela metade.',
      },
    },
    {
      tema: 'Garantir no pior caso',
      aula: 5,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'mo.arquiteto.gavetas.intermediate.3' },
      enunciado:
        'Numa gaveta há 10 meias pretas, 8 brancas e 6 azuis. No escuro, quantas meias é preciso tirar para garantir um par de cada cor?',
      figura: {
        desenho: 'arf-meias',
        titulo: 'Garantir no pior caso',
        descricao: 'Uma gaveta com 10 meias pretas, 8 brancas e 6 azuis.',
        valores: {},
      },
      alternativas: ['20', '6', '4', '19', '24'],
      certa: 0,
      porques: {
        1: 'Com 6, dá certo só se saírem 2 de cada cor. O azar pode trazer outras.',
        2: '4 garante um par de alguma cor, não de cada cor.',
        3: 'Com 19, pode ter saído uma azul só.',
        4: 'Tirou todas. Dá com menos.',
      },
      tipos: {
        1: 'casos',
        2: 'pergunta',
        3: 'casos',
        4: 'casos',
      },
      comoPensar:
        'Pense no azar: saem primeiro todas as pretas e todas as brancas, 18 meias, e nenhuma azul. Mais 2 completam o par azul: 20. Com 19, ainda pode faltar uma azul.',
      outroCaminho: {
        rotulo: 'pelo pior caso de cada cor',
        texto:
          'Para faltar o par preto: todas as brancas e azuis e 1 preta, 15. Para faltar o branco: 10 + 6 + 1 = 17. Para faltar o azul: 10 + 8 + 1 = 19. O maior azar é 19; com 20, nada falta.',
      },
      eSe: {
        pergunta: 'E para garantir um par de alguma cor?',
        resposta: '4 meias: com 3 pode sair uma de cada cor.',
      },
    },
    {
      tema: 'Restos que combinam',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 12, caso: 'mo.arquiteto.divisao-euclidiana.advanced.1' },
      enunciado:
        'Qual é o menor número que deixa resto 1 quando dividido por 2, 3, 4, 5 ou 6 e que é múltiplo de 7?',
      figura: {
        desenho: 'arf-restos',
        titulo: 'Restos que combinam',
        descricao:
          'Cinco divisões, por 2, 3, 4, 5 e 6, todas com resto 1, e a condição de ser múltiplo de 7.',
        valores: {},
      },
      alternativas: ['61', '721', '420', '301', '121'],
      certa: 3,
      porques: {
        0: '61 deixa resto 1 em todas, mas não é múltiplo de 7.',
        1: '721 também serve, mas não é o menor.',
        2: '420 é múltiplo de todos, com resto 0, não 1.',
        4: '121 deixa resto 1, mas dividido por 7 sobra 2.',
      },
      tipos: {
        0: 'pergunta',
        1: 'pergunta',
        2: 'relacao',
        4: 'testar',
      },
      comoPensar:
        'Quem deixa resto 1 por 2, 3, 4, 5 e 6 é 1 a mais que um múltiplo de 60: 61, 121, 181, 241, 301… Teste a divisão por 7: o primeiro exato é 301 = 7 × 43.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'n = 60k + 1 e 7 divide n → k = 5' },
      eSe: {
        pergunta: 'E o menor múltiplo de 11 com os mesmos restos?',
        resposta: '121: é 60 × 2 + 1, e 121 = 11 × 11.',
      },
    },
    {
      tema: 'O que não muda',
      aula: 22,
      treino: {
        nivel: 'avancado',
        jogo: 10,
        caso: 'laboratorio.l15.processo-diferenca-absoluta#1',
      },
      enunciado:
        'No quadro estão os números de 1 a 10. Em cada passo, apagam-se dois e escreve-se a diferença deles. No fim sobra um número. Qual pode ser?',
      figura: {
        desenho: 'arf-quadro',
        titulo: 'O que não muda',
        descricao:
          'Um quadro com os números de 1 a 10; em cada passo, dois saem e entra a diferença deles.',
        valores: {},
      },
      alternativas: ['0', '3', '2', '4', '10'],
      certa: 1,
      porques: {
        0: '0 é par. A soma do quadro começa ímpar e continua ímpar.',
        2: '2 é par. Confira o que acontece com a soma em cada passo.',
        3: '4 é par. Trocar dois números pela diferença não muda se a soma é par ou ímpar.',
        4: '10 é par: a soma começa em 55, ímpar.',
      },
      tipos: {
        0: 'relacao',
        2: 'relacao',
        3: 'relacao',
        4: 'relacao',
      },
      comoPensar:
        'Olhe a soma do quadro: começa em 55, ímpar. Trocar a e b por a − b muda a soma em 2 × b, um número par: a soma continua ímpar. No fim só há um número, então ele é ímpar. Das alternativas, só 3.',
      outroCaminho: { rotulo: 'em símbolos', texto: '(a + b) − (a − b) = 2b' },
      eSe: {
        pergunta: 'E se o quadro tivesse de 1 a 8?',
        resposta: 'A soma começa em 36, par: o que sobra é par. Sobrar 3 é impossível.',
      },
    },
    // Trecho 4
    {
      tema: 'A regra de uma sequência',
      aula: 13,
      treino: {
        nivel: 'intermediario',
        jogo: 9,
        caso: 'mo.arquiteto.quadrados-magicos.intermediate.1',
      },
      enunciado: 'A sequência 2, 5, 10, 17, 26, … continua do mesmo jeito. Qual é o 20º termo?',
      figura: {
        desenho: 'arf-sequencia',
        titulo: 'A regra de uma sequência',
        descricao:
          'Os termos 2, 5, 10, 17 e 26 numerados de 1 a 5, e a pergunta sobre o 20º termo.',
        valores: {},
      },
      alternativas: ['400', '362', '59', '401', '441'],
      certa: 3,
      porques: {
        0: '400 é 20 × 20. Falta somar 1.',
        1: '362 é o 19º termo.',
        2: 'Somou 3 a cada termo, mas os saltos crescem: 3, 5, 7, 9…',
        4: 'Usou 21 × 21. O 20º termo usa o 20: 20 × 20 + 1.',
      },
      tipos: {
        0: 'testar',
        1: 'casos',
        2: 'relacao',
        4: 'casos',
      },
      comoPensar:
        'Os saltos são 3, 5, 7, 9…, e os termos são 1 + 1, 4 + 1, 9 + 1, 16 + 1, 25 + 1: um quadrado mais 1. O 20º é 20 × 20 + 1 = 401.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'aₙ = n² + 1' },
      eSe: {
        pergunta: 'E na sequência 3, 6, 11, 18, 27…, o 10º termo?',
        resposta: '102: é cada quadrado mais 2.',
      },
    },
    {
      tema: 'Só uma fala verdadeira',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 4, caso: 'logica-n2-1#3' },
      enunciado:
        'Um dos quatro guardou a bola. Das quatro falas do cartão, só uma é verdadeira. Quem guardou a bola?',
      figura: {
        desenho: 'arb-cartao',
        titulo: 'As quatro falas',
        descricao:
          'Um cartão com quatro falas. Debinha: “Foi a Helena ou o Júlio.” Dedé: “Foi a Debinha.” Helena: “Não foi o Júlio.” Júlio: “Não foi o Dedé.”',
        valores: {
          titulo: 'só uma fala é verdadeira',
          linhas: [
            'Debinha: “Foi a Helena ou o Júlio.”',
            'Dedé: “Foi a Debinha.”',
            'Helena: “Não foi o Júlio.”',
            'Júlio: “Não foi o Dedé.”',
          ],
        },
      },
      alternativas: ['Debinha', 'Helena', 'Dedé', 'Júlio', 'Não dá para saber'],
      certa: 2,
      porques: {
        0: 'Com a Debinha, três falas seriam verdadeiras: a do Dedé, a da Helena e a do Júlio.',
        1: 'Com a Helena, três falas seriam verdadeiras. Só a do Dedé seria falsa.',
        3: 'Com o Júlio, duas falas seriam verdadeiras: a da Debinha e a dele mesmo.',
        4: 'Dá para saber: teste os quatro nomes. Com um deles, sobra uma só fala verdadeira.',
      },
      tipos: {
        0: 'testar',
        1: 'testar',
        3: 'testar',
        4: 'casos',
      },
      comoPensar:
        'Teste um nome de cada vez e conte as falas verdadeiras. Com a Debinha, são 3. Com a Helena, 3. Com o Júlio, 2. Com o Dedé, só a fala da Helena é verdadeira: 1. Foi o Dedé.',
      outroCaminho: {
        rotulo: 'olhando duas falas juntas',
        texto:
          'As falas da Helena e do Júlio não podem ser falsas ao mesmo tempo: a bola estaria com o Júlio e com o Dedé. Então uma das duas é a verdadeira, e as da Debinha e do Dedé são falsas. Não foi a Helena, nem o Júlio, nem a Debinha. Sobra o Dedé.',
      },
      eSe: {
        pergunta: 'E se o cartão dissesse que só uma das falas é falsa?',
        resposta:
          'Haveria duas respostas, Debinha ou Helena: com cada uma, três falas são verdadeiras.',
      },
    },
    {
      tema: 'Cubo pintado',
      aula: 18,
      treino: { nivel: 'intermediario', jogo: 25, caso: 'mo.arquiteto.cubos.intermediate.2' },
      enunciado:
        'Um cubo de madeira de aresta 4 cm é pintado por fora e cortado em 64 cubinhos de 1 cm. Quantos cubinhos têm exatamente duas faces pintadas?',
      figura: {
        desenho: 'arf-cubo',
        titulo: 'Cubo pintado',
        descricao: 'Um cubo de aresta 4 centímetros, pintado por fora e dividido em 64 cubinhos.',
        valores: {},
      },
      alternativas: ['8', '48', '12', '56', '24'],
      certa: 4,
      porques: {
        0: '8 são os cantos, com três faces pintadas.',
        1: 'Contou os 4 de cada aresta: os dos cantos têm três faces.',
        2: 'Contou um por aresta. Cada aresta tem 2 no meio.',
        3: '56 são os que têm pelo menos uma face pintada.',
      },
      tipos: {
        0: 'pergunta',
        1: 'casos',
        2: 'casos',
        3: 'pergunta',
      },
      comoPensar:
        'Duas faces pintadas só nas arestas, sem os cantos. Cada aresta tem 4 cubinhos, 2 no meio. O cubo tem 12 arestas: 12 × 2 = 24.',
      outroCaminho: { rotulo: 'em símbolos', texto: '12 × (4 − 2) = 24' },
      eSe: {
        pergunta: 'E com um cubo de aresta 5 cm?',
        resposta: '36: cada aresta tem 3 no meio, 12 × 3.',
      },
    },
    {
      tema: 'Contar organizando',
      aula: 24,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'contagem-casos-2#2' },
      enunciado: 'Quantos números inteiros de 1 a 999 têm a soma dos algarismos igual a 10?',
      figura: {
        desenho: 'arf-soma-algarismos',
        titulo: 'Contar organizando',
        descricao:
          'Três casas para algarismos, números de 1 a 999 com a soma dos algarismos igual a 10.',
        valores: {},
      },
      alternativas: ['63', '66', '54', '9', '72'],
      certa: 0,
      porques: {
        1: 'Contou casos com um algarismo 10, que não existe.',
        2: 'Contou só os de três algarismos. Faltam os de dois, como 19 e 28.',
        3: 'Contou só os de dois algarismos. Faltam os de três, como 109 e 118.',
        4: 'Contou os de dois algarismos duas vezes, como 019 e 19.',
      },
      tipos: {
        1: 'casos',
        2: 'casos',
        3: 'casos',
        4: 'casos',
      },
      comoPensar:
        'Organize pela centena. Com 0 (dois algarismos), 9 jeitos: 19 a 91. Com 1, 10 jeitos. Com 2, 9. E assim até o 9, com 2 jeitos. Soma: 9 + 10 + 9 + 8 + 7 + 6 + 5 + 4 + 3 + 2 = 63.',
      outroCaminho: {
        rotulo: 'bolinhas e tracinhos',
        texto:
          'Escreva todos com três casas (019, 109…). Dividir 10 bolinhas em 3 casas com 2 tracinhos dá 66 jeitos. Tire os 3 com uma casa valendo 10 (10, 0, 0): 63.',
      },
      eSe: {
        pergunta: 'E com a soma dos algarismos igual a 3?',
        resposta: '10 números: 3, 12, 21, 30, 102, 111, 120, 201, 210 e 300.',
      },
    },
    {
      tema: 'Procurar o maior',
      aula: 35,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.arquiteto.area.intermediate.4' },
      enunciado:
        'Para inteiros positivos x e y com x + 2y = 20, qual é o maior valor possível do produto x · y?',
      figura: {
        desenho: 'arf-extremo',
        titulo: 'Procurar o maior',
        descricao: 'A condição x mais duas vezes y igual a 20, com x e y inteiros positivos.',
        valores: {},
      },
      alternativas: ['100', '50', '48', '42', '54'],
      certa: 1,
      porques: {
        0: 'Usou x = y = 10, mas aí x + 2y = 30.',
        2: 'Com y = 4 dá 48; com y = 5 dá mais.',
        3: 'Com y = 3 dá 42. Teste os outros.',
        4: 'Usou x = 6 e y = 9: aí x + 2y = 24.',
      },
      tipos: {
        0: 'testar',
        2: 'casos',
        3: 'casos',
        4: 'testar',
      },
      comoPensar:
        'Monte a tabela: y = 1 dá 18; y = 2, 32; y = 3, 42; y = 4, 48; y = 5, 50; y = 6, 48; depois cai. O maior é 50, com x = 10 e y = 5.',
      outroCaminho: { rotulo: 'em símbolos', texto: 'x · y = (20 − 2y) · y = 50 − 2(y − 5)²' },
      eSe: { pergunta: 'E se fosse x + 2y = 24?', resposta: '72, com y = 6 e x = 12.' },
    },
  ],
}
