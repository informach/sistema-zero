import type { ProvaDoArquiteto } from './tipos'

/**
 * OBMEP 2 · 2ª fase do Arquiteto (versão 2): 6 questões em itens, da mais fácil à mais difícil.
 * a e b com resposta em número (4 e 6 pontos, corrigidos na hora); c é um argumento em três partes
 * (o que vou mostrar, por quê, como conferi), escrito, desenhado ou falado (10 pontos, nota do
 * responsável pela rubrica). A questão 3 é a do protótipo (os apertos de mão).
 */
export const OBMEP_2_FASE_2: ProvaDoArquiteto = {
  arquivo: 'obmep-2-fase-2',
  titulo: 'OBMEP 2 · 2ª fase',
  pausas: [2, 4],
  questoes: [
    {
      tipo: 'itens',
      tema: 'Dois descontos seguidos',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'porcentagem-n2-2#8' },
      enunciado:
        'Uma bicicleta custa 200 reais. A loja dá 20% de desconto e, para quem paga à vista, mais 10% de desconto sobre o novo preço.',
      figura: {
        desenho: 'ars-descontos',
        titulo: 'O preço e os dois descontos',
        descricao:
          'Uma etiqueta com o preço de 200 reais. Uma seta leva a um cartão de 20% de desconto; dele, outra seta leva a um cartão de mais 10% à vista. No fim, uma etiqueta com um ponto de interrogação.',
        valores: {
          preco: 200,
          moeda: 'reais',
          primeiro: ['20% de', 'desconto'],
          segundo: ['mais 10%', 'à vista'],
        },
      },
      itens: [
        {
          pergunta: 'Quanto custa a bicicleta depois do primeiro desconto?',
          resposta: 160,
          unidade: 'reais',
          erros: [
            {
              valor: 40,
              porque: 'Esse é o desconto. A pergunta é quanto a bicicleta passa a custar.',
              tipo: 'pergunta',
            },
            {
              valor: 180,
              porque: 'Tirou 20 reais. O desconto é de 20% de 200, que são 40 reais.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Pense primeiro em 100 reais: 20% são 20 reais. Em 200 reais, é o dobro, 40. A bicicleta passa a custar 200 − 40 = 160 reais.',
        },
        {
          pergunta: 'Quanto paga quem compra à vista, com os dois descontos?',
          resposta: 144,
          unidade: 'reais',
          erros: [
            {
              valor: 140,
              porque:
                'Somou os descontos: 30% de 200. Mas os 10% saem do novo preço, 160, e não dos 200.',
              tipo: 'relacao',
            },
            {
              valor: 16,
              porque: 'Esse é o segundo desconto. A pergunta é quanto se paga no fim.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'O segundo desconto é sobre o novo preço, 160 reais. 10% de 160 são 16 reais. Quem paga à vista paga 160 − 16 = 144 reais.',
          outroCaminho: {
            rotulo: 'pelo que sobra',
            texto:
              'Com 20% de desconto, paga-se 80% do preço: 200 × 0,8 = 160. Com mais 10%, paga-se 90% disso: 160 × 0,9 = 144.',
          },
        },
        {
          pergunta:
            'Dois descontos seguidos, de 20% e de 10%, valem o mesmo que um só de 30%? Mostre por quê.',
          respostaModelo: {
            afirmacao: 'Não. Os dois descontos seguidos tiram 28% do preço, não 30%.',
            porque:
              'Depois dos 20%, sobram 80% do preço. Os 10% saem desses 80%, e 10% de 80% são 8% do preço. O desconto todo é 20% + 8% = 28%. Isso vale para qualquer preço, porque não usei os 200 reais.',
            conferi:
              'Com 200 reais: paga-se 144, e 200 − 144 = 56, que são 28% de 200. Com 100 reais: 100 vira 80 e depois 72.',
          },
          rubrica: {
            dez: 'Responde que não, explica que o segundo desconto sai do preço já reduzido (10% de 80% são 8%), chegando a 28% para qualquer preço, e confere com um preço.',
            seis: 'Testa um ou mais preços (200 dá 144, e não 140) sem dizer por que vale para qualquer preço; ou explica os 28% sem conferir com um preço.',
            dois: 'Responde só "não", ou diz que "dá diferente" sem nenhuma conta.',
            zero: 'Em branco, ou responde que sim.',
          },
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'Um preço P vira P × 0,8 e depois P × 0,8 × 0,9 = P × 0,72. Paga-se 72% do preço: o desconto é de 28%.',
          },
          comparar: {
            respostas: [
              'Não. Depois dos 20%, sobram 80% do preço. Os 10% saem desses 80%: 10% de 80% são 8%. O desconto todo é 20% + 8% = 28%, seja qual for o preço. Conferi: 100 reais viram 80 e depois 72.',
              'Não. Com 200 reais: 200 − 40 = 160 e 160 − 16 = 144. Com um desconto de 30%, daria 140. Deu diferente.',
            ],
            melhor: 0,
            porque:
              'A resposta 1 cumpre os três critérios: responde, mostra por que vale para qualquer preço (os 10% saem de 80%, não de 100%) e confere com 100 reais. A 2 só testa os 200 reais: falta o critério 2, mostrar por que vale sempre.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se os descontos viessem na ordem trocada: primeiro 10%, depois 20%?',
        resposta:
          'Dá o mesmo: 200 vira 180 e depois 144. Nas duas ordens, paga-se 90% de 80% do preço, que são 72%.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Dois tipos de ingresso',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'equacoes-recuperacao-2#2' },
      enunciado:
        'No teatro, a inteira custa 30 reais e a meia, 15 reais. Toda sessão lota: são vendidos sempre 50 ingressos.',
      figura: {
        desenho: 'ars-ingressos',
        titulo: 'Os dois ingressos e os 50 lugares',
        descricao:
          'Dois ingressos: a inteira, de 30 reais, e a meia, de 15 reais. Embaixo, a plateia com 50 lugares, em 5 fileiras de 10, e a legenda: sessão lotada.',
        valores: { inteira: 30, meia: 15, lugares: 50, moeda: 'reais' },
      },
      itens: [
        {
          pergunta: 'Numa sessão, foram vendidas 20 inteiras. Quanto o teatro arrecadou?',
          resposta: 1050,
          unidade: 'reais',
          erros: [
            {
              valor: 600,
              porque: 'Contou só as 20 inteiras. Os outros 30 ingressos são meias, e também pagam.',
              tipo: 'casos',
            },
            {
              valor: 1500,
              porque: 'Cobrou os 50 ingressos como inteira. Só 20 são inteiras; 30 são meias.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Se 20 são inteiras, as outras 30 são meias. Inteiras: 20 × 30 = 600 reais. Meias: 30 × 15 = 450 reais. Juntas: 600 + 450 = 1050 reais.',
        },
        {
          pergunta: 'Noutra sessão, o teatro arrecadou 1200 reais. Quantas meias foram vendidas?',
          resposta: 20,
          unidade: 'meias',
          erros: [
            {
              valor: 30,
              porque:
                'Essas são as inteiras: 30 × 30 + 20 × 15 = 1200. A pergunta é quantas meias.',
              tipo: 'pergunta',
            },
            {
              valor: 80,
              porque: 'Fez 1200 ÷ 15, como se todos fossem meia. Mas são só 50 ingressos.',
              tipo: 'relacao',
            },
            {
              valor: 40,
              porque:
                'Fez 1200 ÷ 30, como se todos fossem inteira. Faltou testar: aí seriam 40 ingressos, não 50.',
              tipo: 'testar',
            },
          ],
          comoPensar:
            'Comece com todas meias: 50 × 15 = 750 reais. Faltam 1200 − 750 = 450. Cada meia trocada por inteira soma 15: 450 ÷ 15 = 30 inteiras. Sobram 50 − 30 = 20 meias. Confira: 900 + 300 = 1200.',
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'inteiras + meias = 50 e 30 × inteiras + 15 × meias = 1200. Dividindo a segunda por 15: 2 × inteiras + meias = 80. Tirando a primeira: inteiras = 30, e meias = 20.',
          },
        },
        {
          pergunta:
            'Alguém anotou que uma sessão arrecadou 1000 reais. Mostre que a anotação está errada.',
          respostaModelo: {
            afirmacao: 'Nenhuma sessão arrecada exatamente 1000 reais.',
            porque:
              'Com todas meias, são 750 reais. Cada meia trocada por inteira soma 15 reais. Então a sessão arrecada 750, 765, 780, …: sempre 750 mais um múltiplo de 15. Para dar 1000, faltariam 250, e 250 não é múltiplo de 15 (15 × 16 = 240 e 15 × 17 = 255).',
            conferi:
              '16 inteiras dão 750 + 240 = 990 reais, e 17 dão 1005: o 1000 fica no meio. Confiro a de 16 direto: 16 × 30 + 34 × 15 = 480 + 510 = 990.',
          },
          rubrica: {
            dez: 'Mostra que a arrecadação anda de 15 em 15 a partir de 750 (ou que é sempre múltiplo de 15), que 1000 não cabe, e confere com os vizinhos 990 e 1005.',
            seis: 'Testa quantidades de inteiras e acha 990 e 1005 sem dizer por que não há nada entre eles; ou dá o argumento dos múltiplos de 15 sem conferir.',
            dois: 'Só diz que está errada, ou que "não dá conta exata", sem mostrar.',
            zero: 'Em branco, ou mostra uma combinação que daria 1000 (com conta errada).',
          },
          outroCaminho: {
            rotulo: 'pelos múltiplos de 15',
            texto:
              '30 e 15 são múltiplos de 15, então tudo o que a sessão arrecada também é. 1000 não é: 15 × 66 = 990 e 15 × 67 = 1005.',
          },
          comparar: {
            respostas: [
              'Está errada. Trocar uma meia por uma inteira soma 15 reais, então a sessão arrecada de 15 em 15 a partir de 750. E 1000 − 750 = 250 não é múltiplo de 15.',
              'Está errada. 30 e 15 são múltiplos de 15, então tudo o que o teatro arrecada é múltiplo de 15. 1000 não é. Conferi: 16 inteiras dão 990 e 17 dão 1005.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: responde, mostra por que vale para qualquer sessão (tudo é múltiplo de 15) e confere com 16 e 17 inteiras. A 1 tem um bom porquê, mas não confere com nenhum caso: falta o critério 3.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se a anotação dissesse 1530 reais?',
        resposta:
          'Também estaria errada, por outro motivo: 1530 é múltiplo de 15, mas o máximo, com as 50 inteiras, é 50 × 30 = 1500 reais.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Apertos de mão',
      aula: 3,
      treino: { nivel: 'intermediario', jogo: 2, caso: 'contagem-casos-4#1' },
      enunciado:
        'Numa festa, cada pessoa aperta a mão de todas as outras uma vez. Cada linha da figura é um aperto de mão.',
      figura: {
        desenho: 'ars-apertos',
        titulo: 'Duas rodas de pessoas e os apertos de mão',
        descricao:
          'À esquerda, 3 pessoas ligadas por 3 linhas: 3 apertos. À direita, 4 pessoas, cada uma ligada a todas as outras, com 6 linhas: 6 apertos.',
        valores: { rodas: [3, 4] },
      },
      itens: [
        {
          pergunta: 'Quantos apertos de mão há numa festa com 6 pessoas?',
          resposta: 15,
          unidade: 'apertos',
          erros: [
            {
              valor: 30,
              porque:
                'Fez 6 × 5: cada aperto foi contado duas vezes, uma por pessoa. Falta dividir por 2.',
              tipo: 'casos',
            },
            {
              valor: 36,
              porque:
                'Fez 6 × 6: contou o aperto de cada pessoa com ela mesma e cada aperto duas vezes.',
              tipo: 'casos',
            },
          ],
          comoPensar:
            'Desenhe 6 pessoas numa roda e ligue: a primeira aperta 5 mãos; a segunda, mais 4 novas; depois 3, 2 e 1. São 5 + 4 + 3 + 2 + 1 = 15 apertos.',
          outroCaminho: {
            rotulo: 'contando duas vezes',
            texto:
              'Cada uma das 6 pessoas aperta 5 mãos: 6 × 5 = 30. Cada aperto foi contado duas vezes, uma por pessoa: 30 ÷ 2 = 15.',
          },
        },
        {
          pergunta: 'Numa festa houve 45 apertos de mão. Quantas pessoas havia?',
          resposta: 10,
          unidade: 'pessoas',
          erros: [
            {
              valor: 9,
              porque:
                'Esse é o número de mãos que cada pessoa aperta: 10 × 9 ÷ 2 = 45. A pergunta é quantas pessoas.',
              tipo: 'pergunta',
            },
            {
              valor: 90,
              porque:
                'Parou no meio: 90 = 45 × 2 é pessoas vezes mãos de cada uma. Falta achar os dois números seguidos, 10 × 9.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Monte a tabela: cada pessoa que chega aperta a mão de todas as que já estavam. 2 → 1, 3 → 3, 4 → 6, 5 → 10, 6 → 15, 7 → 21, 8 → 28, 9 → 36, 10 → 45. São 10 pessoas.',
          outroCaminho: {
            rotulo: 'pela regra',
            texto:
              'pessoas × (pessoas − 1) ÷ 2 = 45, então pessoas × (pessoas − 1) = 90. Dois números seguidos com produto 90: 10 × 9. São 10 pessoas.',
          },
        },
        {
          pergunta: 'Alguma festa pode ter exatamente 50 apertos de mão? Mostre por quê.',
          respostaModelo: {
            afirmacao: 'Não. Nenhuma festa tem exatamente 50 apertos de mão.',
            porque:
              'Cada pessoa aperta a mão de todas as outras, e cada aperto junta duas pessoas: o total é pessoas × (pessoas − 1) ÷ 2. Cada pessoa que chega traz apertos novos, então o total só cresce: 10 pessoas dão 45 e 11 dão 55. O 50 fica entre 45 e 55 e nunca aparece.',
            conferi:
              'Pela tabela: 2 → 1, 3 → 3, 4 → 6, 5 → 10, … 10 → 45, 11 → 55. E 4 pessoas dão 6 apertos, como na figura.',
          },
          rubrica: {
            dez: 'Responde que não, explica por que o total só cresce (cada pessoa a mais traz apertos novos, ou a regra pessoas × (pessoas − 1) ÷ 2) e mostra que 50 fica entre 45 e 55.',
            seis: 'Mostra a tabela até 55, mas não diz por que depois o número só cresce; ou dá a regra e o porquê sem mostrar onde o 50 fica.',
            dois: 'Responde só "não", sem argumento.',
            zero: 'Em branco, ou responde "sim".',
          },
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'Com n pessoas: n(n − 1) ÷ 2 = 50 pede n(n − 1) = 100, dois números seguidos com produto 100. Mas 9 × 10 = 90 e 10 × 11 = 110.',
          },
          comparar: {
            respostas: [
              'Não. Fiz a tabela: 9 pessoas, 36; 10, 45; 11, 55. O 50 ficou de fora.',
              'Não. Cada aperto conta duas vezes: pessoas × (pessoas − 1) ÷ 2, que só cresce. 10 pessoas dão 45 e 11 dão 55. Conferi: 4 pessoas, 6, como na figura.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: responde, diz por que vale para qualquer número de pessoas e confere com um caso. A 1 mostra a tabela até 55, mas não diz por que, depois de 11 pessoas, o número só cresce: falta o critério 2.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se a festa tivesse 66 apertos de mão?',
        resposta:
          'Teria 12 pessoas: 12 × 11 ÷ 2 = 66. Pela tabela, 11 pessoas dão 55, e a 12ª aperta 11 mãos: 55 + 11 = 66.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Contorno e área na ampliação',
      aula: 15,
      treino: { nivel: 'avancado', jogo: 23, caso: 'mo.arquiteto.proporcao.advanced.1' },
      enunciado:
        'A planta de uma sala é um retângulo de 4 cm por 3 cm. O arquiteto amplia o desenho: cada medida fica 3 vezes maior.',
      figura: {
        desenho: 'ars-ampliacao',
        titulo: 'A planta e o desenho ampliado',
        descricao:
          'À esquerda, a planta: um retângulo quadriculado de 4 cm por 3 cm, em quadradinhos de 1 cm. Uma seta com a legenda cada medida × 3 leva a um retângulo maior, sem medidas, com a legenda ampliada.',
        valores: { comprimento: 4, largura: 3, vezes: 3, unidade: 'cm' },
      },
      itens: [
        {
          pergunta: 'Qual é o perímetro do desenho ampliado?',
          resposta: 42,
          unidade: 'cm',
          erros: [
            {
              valor: 14,
              porque: 'Esse é o perímetro da planta. A pergunta é o do desenho ampliado.',
              tipo: 'pergunta',
            },
            {
              valor: 21,
              porque: 'Somou 12 e 9, só dois lados. O contorno tem quatro: 12 + 9 + 12 + 9.',
              tipo: 'casos',
            },
            {
              valor: 126,
              porque:
                'Multiplicou o perímetro por 9, como se faz com a área. O contorno é uma medida: cresce 3 vezes.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Comece pela planta: o contorno é 4 + 3 + 4 + 3 = 14 cm. Ampliada, ela mede 12 cm por 9 cm: 12 + 9 + 12 + 9 = 42 cm, 3 vezes 14.',
        },
        {
          pergunta:
            'Outra ampliação da mesma planta ficou com 48 cm² de área. Cada medida ficou quantas vezes maior?',
          resposta: 2,
          unidade: 'vezes',
          erros: [
            {
              valor: 4,
              porque:
                'A área cresceu 4 vezes: 48 ÷ 12. Cada medida cresce menos, porque a área é medida vezes medida: 2 × 2 = 4.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'A planta tem área 4 × 3 = 12 cm². Teste ampliações: 2 vezes dá 8 cm por 6 cm, área 48. É essa. (3 vezes daria 12 por 9, área 108.)',
          outroCaminho: {
            rotulo: 'pela área',
            texto:
              'A área cresceu 48 ÷ 12 = 4 vezes. Como área é medida vezes medida, cada medida cresceu um número que, vezes ele mesmo, dá 4: o 2.',
          },
        },
        {
          pergunta:
            'O cliente diz: “as medidas triplicaram, então a área também triplicou”. Ele tem razão? Mostre por quê.',
          respostaModelo: {
            afirmacao: 'Não. Com as medidas 3 vezes maiores, a área fica 9 vezes maior.',
            porque:
              'Divido a planta em quadradinhos de 1 cm. Na ampliação, cada quadradinho vira um quadrado de 3 cm por 3 cm, que tem 3 × 3 = 9 quadradinhos. Isso vale para todo quadradinho, então a área toda fica 9 vezes maior, não 3.',
            conferi:
              'A planta tem 4 × 3 = 12 cm². Ampliada, mede 12 cm por 9 cm: 108 cm², e 108 = 9 × 12.',
          },
          rubrica: {
            dez: 'Responde que não, explica que o comprimento e a largura crescem 3 vezes cada um, então a área cresce 3 × 3 = 9 vezes (ou que cada quadradinho vira 9), e confere com as áreas 12 e 108.',
            seis: 'Calcula 12 e 108 e conclui "9 vezes" sem dizer por quê; ou explica o 3 × 3 sem conferir com as medidas.',
            dois: 'Responde só "não", ou só diz que a área cresce mais, sem conta.',
            zero: 'Em branco, ou concorda que a área triplica.',
          },
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'Um retângulo de lados a e b tem área a × b. Ampliado 3 vezes: (3 × a) × (3 × b) = 9 × a × b.',
          },
          comparar: {
            respostas: [
              'Não. Cada quadradinho de 1 cm vira um quadrado de 3 cm por 3 cm, com 9 quadradinhos dentro. Então a área fica 9 vezes maior, não 3. Conferi: 4 por 3 dá 12; 12 por 9 dá 108, que é 9 × 12.',
              'Não tem razão. O comprimento fica 3 vezes maior e a largura também, então a área fica 3 × 3 = 9 vezes maior.',
            ],
            melhor: 0,
            porque:
              'A resposta 1 cumpre os três critérios: responde, mostra por que (cada quadradinho vira 9) e confere com as áreas 12 e 108. A 2 explica bem, mas não confere com as medidas da planta: falta o critério 3.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se a ampliação fosse de 10 vezes?',
        resposta:
          'O perímetro ficaria 10 vezes maior, 140 cm, e a área, 10 × 10 = 100 vezes maior: 40 cm por 30 cm dá 1200 cm².',
      },
    },
    {
      tipo: 'itens',
      tema: 'Diagonal da caixa e rota pelas paredes',
      aula: 16,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'pitagoras-5#3' },
      enunciado:
        'Uma caixa tem fundo de 4 cm por 3 cm e 12 cm de altura. A e B são cantos opostos: A embaixo, B no alto.',
      figura: {
        desenho: 'ars-caixa',
        titulo: 'A caixa e os cantos A e B',
        descricao:
          'Uma caixa alta, desenhada em perspectiva: fundo de 4 cm por 3 cm e 12 cm de altura. O canto A fica embaixo, na frente, à esquerda; o canto B fica no alto, atrás, à direita.',
        valores: { comprimento: 4, largura: 3, altura: 12 },
      },
      itens: [
        {
          pergunta: 'Quanto mede a diagonal do fundo da caixa?',
          resposta: 5,
          unidade: 'cm',
          erros: [
            {
              valor: 7,
              porque:
                'Somou 4 + 3: isso é andar pela borda do fundo. A diagonal corta caminho e é mais curta.',
              tipo: 'relacao',
            },
            {
              valor: 25,
              porque:
                'Esse é o quadrado da diagonal: 16 + 9. Falta achar o número que, vezes ele mesmo, dá 25.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Desenhe o fundo visto de cima: um retângulo de 4 por 3. A diagonal fecha um triângulo retângulo com lados 4 e 3: 4 × 4 + 3 × 3 = 16 + 9 = 25, e 5 × 5 = 25. São 5 cm.',
        },
        {
          pergunta: 'Qual é a distância em linha reta de A até B, por dentro da caixa?',
          resposta: 13,
          unidade: 'cm',
          erros: [
            {
              valor: 17,
              porque:
                'Somou a diagonal do fundo e a altura, 5 + 12. A reta de A até B corta caminho: é o lado maior de um triângulo retângulo.',
              tipo: 'relacao',
            },
            {
              valor: 169,
              porque:
                'Esse é o quadrado da distância: 25 + 144. Falta achar o número que, vezes ele mesmo, dá 169.',
              tipo: 'pergunta',
            },
            {
              valor: 19,
              porque:
                'Somou 4 + 3 + 12: é o caminho pelas arestas. A reta por dentro é mais curta.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Suba em escada: a diagonal do fundo (5 cm) e a altura (12 cm) formam um triângulo retângulo em pé, dentro da caixa, e AB é o lado maior. 5 × 5 + 12 × 12 = 25 + 144 = 169 = 13 × 13. São 13 cm.',
          outroCaminho: {
            rotulo: 'em símbolos',
            texto: 'AB² = 4² + 3² + 12² = 16 + 9 + 144 = 169, então AB = 13.',
          },
        },
        {
          pergunta:
            'Mostre que uma formiga, andando só pelas paredes, vai de A até B com menos de 14 cm.',
          respostaModelo: {
            afirmacao: 'Há um caminho pelas paredes, de A até B, com menos de 14 cm.',
            porque:
              'Abro as duas paredes que a formiga usa, a de 4 cm e a de 3 cm, uma ao lado da outra: viram um retângulo de 7 cm por 12 cm, com A e B em cantos opostos. Em linha reta nesse retângulo, o caminho ao quadrado é 7 × 7 + 12 × 12 = 49 + 144 = 193. Como 14 × 14 = 196, o caminho tem menos de 14 cm.',
            conferi:
              'Não pode ter menos de 13 cm, a reta por dentro: 13 × 13 = 169, menor que 193. E é mais curto que subir pela aresta e cruzar a tampa: 12 + 5 = 17 cm.',
          },
          rubrica: {
            dez: 'Abre duas paredes vizinhas num retângulo de 7 cm por 12 cm, usa Pitágoras (49 + 144 = 193), compara com 14 × 14 = 196 e confere com outro caminho ou com a reta por dentro, de 13 cm.',
            seis: 'Abre as paredes e chega a 193, menor que 196, sem conferir com outro caminho; ou mede o caminho num desenho e diz que tem menos de 14, sem a conta de Pitágoras.',
            dois: 'Só afirma que dá, ou soma arestas (19 cm, 17 cm) sem chegar abaixo de 14.',
            zero: 'Em branco, ou diz que não dá.',
          },
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'Com as paredes abertas: caminho² = (4 + 3)² + 12² = 193 < 196 = 14², então o caminho é menor que 14.',
          },
          comparar: {
            respostas: [
              'Sim. Desenhei as duas paredes abertas, lado a lado, e medi a reta com a régua: deu uns 13,9 cm. Conferi: é mais que 13, a reta por dentro.',
              'Sim. Abro as paredes de 4 e de 3 lado a lado: um retângulo de 7 por 12. A reta nele, ao quadrado, dá 49 + 144 = 193, menos que 14 × 14 = 196. Conferi: subir pela aresta e cruzar a tampa dá 12 + 5 = 17, mais longo.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: responde, mostra por que com a conta (193 é menor que 196) e confere com outro caminho. A 1 mede no desenho, e a régua não garante que fica abaixo de 14: falta o critério 2.',
          },
        },
      ],
      eSe: {
        pergunta:
          'E se a caixa tivesse o dobro de cada medida: fundo de 8 cm por 6 cm e 24 cm de altura?',
        resposta:
          'Tudo dobra: a diagonal do fundo vira 10 cm (64 + 36 = 100) e a reta de A até B, 26 cm (100 + 576 = 676 = 26 × 26).',
      },
    },
    {
      tipo: 'itens',
      tema: 'Fichas que viram: o que não muda',
      aula: 22,
      treino: { nivel: 'avancado', jogo: 9, caso: 'laboratorio.l15.processo-copos#1' },
      enunciado:
        'Dez fichas têm um lado azul e o outro branco. Começam todas com o azul para cima. Cada jogada vira exatamente duas fichas, quaisquer.',
      figura: {
        desenho: 'ars-fichas',
        titulo: 'As dez fichas no começo e a jogada',
        descricao:
          'Dez fichas em fila, todas com o lado azul para cima. Embaixo, uma ficha mostrada dos dois lados, azul e branco, e um cartão: cada jogada vira exatamente 2 fichas.',
        valores: { total: 10, vira: 2 },
      },
      itens: [
        {
          pergunta:
            'Depois de 3 jogadas, qual é o maior número possível de fichas brancas para cima?',
          resposta: 6,
          unidade: 'fichas',
          erros: [
            {
              valor: 3,
              porque: 'Contou uma ficha por jogada. Cada jogada vira exatamente 2.',
              tipo: 'relacao',
            },
            {
              valor: 4,
              porque: 'Essas são as azuis que sobram. A pergunta é quantas ficam brancas.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Para ter o máximo de brancas, vire sempre 2 azuis. Depois de 1 jogada, 2 brancas; de 2, 4; de 3, 6.',
        },
        {
          pergunta:
            'Depois de exatamente 4 jogadas, quantas quantidades diferentes de fichas brancas para cima são possíveis?',
          resposta: 5,
          erros: [
            {
              valor: 9,
              porque: 'Contou de 0 a 8, com os ímpares. Um número ímpar de brancas nunca aparece.',
              tipo: 'casos',
            },
            {
              valor: 4,
              porque: 'Esqueceu o 0: dá para virar 2 fichas e, depois, desvirar as mesmas.',
              tipo: 'casos',
            },
            {
              valor: 8,
              porque:
                'Esse é o maior número de brancas. A pergunta é quantas quantidades diferentes dá para ter.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Faça a tabela. Começo: 0 brancas. Cada jogada soma 2 (vira duas azuis), tira 2 (duas brancas) ou não muda (uma de cada). Depois de 1: 2. De 2: 0, 2 ou 4. De 3: 0, 2, 4 ou 6. De 4: 0, 2, 4, 6 ou 8. São 5 quantidades.',
        },
        {
          pergunta: 'Dá para deixar exatamente 7 fichas brancas para cima? Mostre por quê.',
          respostaModelo: {
            afirmacao: 'Não dá: o número de fichas brancas para cima é sempre par, e 7 é ímpar.',
            porque:
              'No começo há 0 brancas, um número par. Cada jogada vira duas fichas: se as duas eram azuis, as brancas aumentam 2; se eram brancas, diminuem 2; se era uma de cada, uma vira branca e a outra azul, e o número fica igual. Somar 2, tirar 2 ou não mudar nunca troca um número par por um ímpar.',
            conferi:
              'Testei: depois de 1 jogada, 2 brancas; de 2, 0, 2 ou 4. Nunca apareceu ímpar. E 7 brancas deixariam 3 azuis, também ímpar.',
          },
          rubrica: {
            dez: 'Responde que não, mostra que cada jogada muda as brancas em +2, −2 ou 0 (os três casos), conclui que o número fica sempre par e confere com algumas jogadas.',
            seis: 'Testa várias jogadas e só vê números pares, sem explicar por quê; ou explica os três casos sem conferir com jogadas.',
            dois: 'Responde só "não", ou diz que "7 é ímpar" sem ligar à jogada.',
            zero: 'Em branco, ou responde que dá (com uma sequência de jogadas errada).',
          },
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              'Se a jogada vira x azuis (x = 0, 1 ou 2) e 2 − x brancas, as brancas mudam x − (2 − x) = 2x − 2: −2, 0 ou +2, sempre par.',
          },
          comparar: {
            respostas: [
              'Não dá. Cada jogada muda as brancas em +2 (vira duas azuis), −2 (duas brancas) ou 0 (uma de cada). Começa em 0, então é sempre par, e 7 é ímpar. Conferi: joguei 4 vezes e deu 2, 4, 2, 4.',
              'As brancas mudam de 2 em 2 ou ficam iguais, então o número de brancas é sempre par. Testei: 2, 4, 2, 4, 6.',
            ],
            melhor: 0,
            porque:
              'A resposta 1 cumpre os três critérios: responde, mostra por que (os três casos da jogada) e confere jogando. A 2 explica e confere, mas não responde à pergunta: não diz se dá ou não para ter 7 brancas. Falta o critério 1.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se cada jogada virasse exatamente 3 fichas?',
        resposta:
          'Aí dá. Vire 3 azuis (3 brancas), mais 3 azuis (6 brancas) e, depois, 2 azuis e 1 branca (7 brancas). Virando 3, as brancas mudam um número ímpar a cada jogada, e o par deixa de se manter.',
      },
    },
  ],
}
