import { ARQ_SEMELHANCA_PEDIDO_CURTO } from './q1'
import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 6 da revisão de 22/12/2026 (aulas 31 a 36). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os protótipos (`rr2-aulas.ts`, `rr3-aulas.ts`) repetiam os números do Inventor 16 e 18, do
 * Arquiteto 10, 11, 13 e 15 e do Visionário 6, 7 e 22 (e o momento 2 da aula 34 repetia a aula 20
 * do próprio Realizador). Aqui cada momento ganha um caso que nenhuma outra faixa usa, com tudo o
 * que depende dos números recalculado pela mecânica (`n2.ts`, `n3.ts`, `q1.ts`, `k3.ts`): a fala do
 * começo, as dicas, a config, a solução, a previsão e a situação nova. As dicas, os retornos e as
 * previsões apontam o que conferir, sem dizer a resposta; a festa e as falas da situação nova (que
 * só aparecem depois do acerto) podem dizer. A semelhança ganhou duas figuras por acréscimo
 * (`retangulo-8-15-17` e `isosceles-10-10-16`): as quatro de antes já eram de outras faixas.
 */

const CONTE_A_URNA = 'Conte só o que ficou na urna: as A em cima, todas embaixo.'
const SOBRA_FICA = 'A jogada mexe só em pares: a sobra continua a de antes.'

export const CASOS_RV6: CasosDoRealizador = {
  // ── Aula 31 · Contar chances sem supor igualdade indevida (`aula_inv_urna`)
  // Antes: 2 A e 5 B (2/7, 1/6, 2/42) e 4 A e 4 B (4/8, 3/7, 12/56), os do Inventor 16 e do
  // protótipo do Arquiteto 20; o retorno da 2ª fração dizia quantas peças sobravam ("sobram 6").
  // Agora: momento 1 com 3 A e 6 B → 3/9, 2/8 e 6/72 (= 1/12); a previsão compara com 1/9, a chance
  // de duas A se a peça voltasse. Momento 2 com 4 A e 6 B → 4/10 (pronta), 3/9 e 12/90 (= 2/15); a
  // previsão: a 2ª retirada tem menos chance de A. Os produtos cabem nas caixas de dois algarismos.
  31: [
    {
      hints: [
        'Em cima, quantas A; embaixo, quantas peças ao todo.',
        'Depois de tirar uma A, conte a urna de novo: a peça não volta.',
      ],
      config: { urna: 'BABBBABBA' },
      solution: {
        fracoes: [
          {
            certo: [3, 9],
            erros: [
              { fracao: [3, 6], fala: 'Embaixo vão todas as peças, A e B juntas.' },
              {
                fracao: [1, 2],
                igual: true,
                fala: 'A e B não têm a mesma chance: conte quantas são de cada.',
              },
              { fracao: [6, 9], fala: 'Essas são as B. Em cima vão as A.' },
            ],
            outro: 'Em cima, quantas A. Embaixo, quantas peças ao todo.',
          },
          {
            certo: [2, 8],
            erros: [
              {
                fracao: [3, 9],
                igual: true,
                fala: 'A A que saiu não voltou: a urna não é mais a do começo.',
              },
              { fracao: [2, 9], fala: 'A peça saiu: agora há menos peças na urna.' },
              { fracao: [3, 8], fala: 'Uma A saiu: conte as A que sobraram.' },
            ],
            outro: CONTE_A_URNA,
          },
          {
            certo: [6, 72],
            erros: [
              {
                fracao: [9, 81],
                igual: true,
                fala: 'Isso usa 3/9 nas duas. A 2ª chance é a da urna depois da retirada.',
              },
            ],
          },
        ],
        explanation:
          'Isso! 3/9 × 2/8 = 6/72, ou 1/12. Menos que 1/9: sem devolver, a 2ª A fica mais difícil.',
      },
      prever: {
        pergunta: '3 A em 9 peças, sem devolver. A chance de duas A seguidas passa de 1/9?',
        opcoes: ['Passa de 1/9', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa equipe de 8 pessoas, 2 trabalham à noite. O curso sorteia 2 vagas, sem repetir pessoa. Qual a chance de as 2 serem da noite?',
        metodos: [
          {
            t: 'Atualizar a equipe: 2/8 × 1/7',
            fala: 'É a mesma matemática da aula: quem foi sorteado sai. 2/8 × 1/7 = 2/56 = 1/28.',
          },
          {
            t: 'Usar 2/8 nas duas: 2/8 × 2/8',
            fala: '2/8 × 2/8 deixa a mesma pessoa ser sorteada duas vezes. Quem saiu não volta: a 2ª é outra conta.',
          },
          {
            t: 'Perguntar quem quer ir ao curso',
            fala: 'Faz sentido na equipe, mas não responde: a pergunta é a chance do sorteio.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante a conta 2/8 × 1/7?',
        razoes: [
          {
            t: 'Noite ou dia: duas opções, metade de chance cada.',
            porque: 'As opções não têm a mesma chance: só 2 das 8 pessoas são da noite.',
          },
          { t: 'O 1º sorteado sai: na 2ª vaga, sobra 1 da noite em 7 pessoas.', porque: '' },
          {
            t: 'Já vi duas pessoas da noite irem juntas ao curso.',
            porque:
              'Um caso lembrado não dá a chance. A conta vem da equipe: depois do 1º, sobra 1 da noite em 7.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 4 A e 6 B. A 1ª ser A: 4/10. Tire uma A da urna.',
      hints: [
        'Tire uma A e conte de novo o que sobrou na urna.',
        'As duas seguidas: multiplique as duas chances.',
      ],
      config: { urna: 'ABBABBABBA' },
      solution: {
        fracoes: [
          { certo: [4, 10] },
          {
            certo: [3, 9],
            erros: [
              {
                fracao: [4, 10],
                igual: true,
                fala: 'A A que saiu não voltou: a urna não é mais a do começo.',
              },
              { fracao: [4, 9], fala: 'Uma A saiu: conte as A que sobraram.' },
              { fracao: [3, 10], fala: 'A peça saiu: agora há menos peças na urna.' },
            ],
            outro: CONTE_A_URNA,
          },
          {
            certo: [12, 90],
            erros: [
              {
                fracao: [4, 25],
                igual: true,
                fala: 'Isso usa 4/10 nas duas. A 2ª chance é a da urna depois da retirada.',
              },
            ],
          },
        ],
        explanation:
          'Isso! 4/10 × 3/9 = 12/90, ou 2/15. A 2ª retirada tem 3 A em 9: menos chance que no começo.',
      },
      prever: {
        pergunta: '4 A em 10. Depois de sair uma A, a chance de outra A fica maior ou menor?',
        opcoes: ['Maior', 'A mesma', 'Menor'],
        certo: 2,
      },
      situacao: {
        contexto:
          'Uma caixa tem 5 lâmpadas boas e 5 queimadas. Você testa 2, sem devolver. Qual a chance de pegar 2 queimadas?',
        metodos: [
          {
            t: 'Metade de cada: 1/2 × 1/2',
            fala: '1/2 × 1/2 = 1/4 supõe que a 2ª ainda é metade. A lâmpada testada não volta à caixa.',
          },
          {
            t: 'Testar todas as lâmpadas da caixa',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é a chance de pegar 2 queimadas.',
          },
          {
            t: 'Sem devolver: 5/10 × 4/9',
            fala: 'É a mesma matemática da aula: a 1ª sai da caixa. 5/10 × 4/9 = 20/90 = 2/9.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que confiar em 2/9, e não em 1/4?',
        razoes: [
          {
            t: 'Depois da 1ª queimada, a caixa muda: 4 queimadas em 9, não metade.',
            porque: '',
          },
          {
            t: 'Com metade de cada, tanto faz devolver ou não.',
            porque: 'Faz diferença: sem devolver, a 2ª é 4/9, e 4/9 é menos que 1/2.',
          },
          {
            t: 'A chance de duas coisas é a soma das duas chances.',
            porque: '5/10 + 4/9 passa de 1, e nenhuma chance passa de 1. As duas juntas pedem ×.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 32 · O que uma transformação não consegue mudar (`aula_inv_invariante`)
  // Antes: 5 peças e alvo 12; (3, 9) e alvo (5, 8): os do Inventor 18 e dos protótipos do
  // Arquiteto 22 e do Visionário 22 (o momento 2 também era o momento 1 da aula 47). O retorno do 0
  // dizia "uma peça ficou sem par" (a resposta).
  // Agora: momento 1 com 13 peças, 4 jogadas e alvo 6 → sobra 1 e 1 (todos ímpares; 6 é par), com
  // `semAntecipar` (`n3.ts`: as falas fixas não anunciam "todos ímpares" nem repetem a sobra).
  // Momento 2: (5, 14), 4 passes e alvo (9, 11) → somas 19 e 20; depois dos 4 passes o histórico
  // chega a (9, 10): o a passou pelo 9 do alvo e o b não.
  32: [
    {
      prompt: 'Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar ao alvo.',
      hints: ['Jogue e olhe o histórico: o que todos os números têm em comum?'],
      config: { montes: [13], alvo: [6], jogadas: 4, lacunas: [1, 1], semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 6, fala: 'Esses são os pares. A sobra é o que ficou fora deles.' },
              { valor: 0, fala: 'Olhe o desenho: alguma peça ficou sem par?' },
            ],
            outro: 'Se sobrassem 2, elas formariam mais um par.',
          },
          {
            certo: 1,
            erros: [
              {
                valor: 0,
                fala: '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
              },
              { valor: 3, fala: 'Os 2 que entram formam um par novo: a sobra não muda.' },
            ],
            outro: SOBRA_FICA,
          },
        ],
        explanation:
          'Isso! A sobra fica sempre 1: todo número do jogo é ímpar. 6 é par: não dá para chegar.',
      },
      prever: {
        pergunta: 'Começando em 13, com +2 e −2, dá para chegar a 6?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um caixa só recebe e paga em notas de R$ 2. Abriu o dia com R$ 37. Pode fechar o dia com exatamente R$ 50?',
        metodos: [
          {
            t: 'Simular 3 dias de movimento e ver',
            fala: 'Simular alguns dias sugere, mas não prova: é preciso ver que cada nota mantém a paridade.',
          },
          {
            t: 'Ver a paridade: ±2 não muda o ímpar',
            fala: 'É a mesma matemática da aula: cada nota de 2 mantém o total ímpar. 50 é par: não fecha.',
          },
          {
            t: 'Contar as notas da gaveta agora',
            fala: 'Contar ajuda no caixa, mas não responde: a pergunta é se 50 é possível.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que não dá?',
        razoes: [
          {
            t: 'Em 3 dias de teste, nunca fechou par.',
            porque:
              'Testes não cobrem todos os dias. A prova: ímpar mais ou menos 2 continua ímpar.',
          },
          {
            t: 'R$ 50 é muito mais que R$ 37.',
            porque:
              'Não é o tamanho: R$ 39 também é mais, e fecha com uma nota a mais. O que conta é a paridade.',
          },
          {
            t: 'Cada nota de 2 tira ou põe um par: 37 é ímpar e o total fica ímpar.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora dois montes. Passe 1 de b para a, 4 vezes, e tente chegar ao alvo.',
      hints: ['Some cada dupla do histórico. Essa soma muda quando você passa 1?'],
      config: { montes: [5, 14], alvo: [9, 11], jogadas: 4, lacunas: [2, 2] },
      solution: {
        registro: [
          {
            certo: 19,
            erros: [
              { valor: 70, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 9, fala: 'Esse é o a de agora. Some a 1ª dupla do histórico.' },
            ],
            outro: 'Some as duas quantidades da 1ª dupla do histórico.',
          },
          {
            certo: 20,
            erros: [
              { valor: 19, fala: 'Essa é a soma do começo. Agora some os dois números do alvo.' },
              { valor: 99, fala: 'Aqui é somar, não multiplicar.' },
            ],
            outro: 'Confira: some os dois números do alvo.',
          },
        ],
        explanation: 'Isso! A soma fica sempre 19, e (9, 11) soma 20. Não dá para chegar.',
      },
      prever: {
        pergunta: 'De (5, 14), passando 1 de b para a, dá para chegar a (9, 11)?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Duas filiais têm 120 e 80 cadeiras. O gerente só transfere cadeiras entre elas. Dá para ficar com 150 e 60?',
        metodos: [
          {
            t: 'Olhar só a 1ª filial: 120 vira 150',
            fala: '120 vira 150 com 30 da outra, mas ela cai para 50, não 60. Olhe as duas juntas.',
          },
          {
            t: 'Comparar os totais: 120 + 80 e 150 + 60',
            fala: 'É a mesma matemática da aula: transferir não muda o total, 200. O alvo soma 210: não dá.',
          },
          {
            t: 'Pedir mais cadeiras ao fornecedor',
            fala: 'Comprar muda o problema: a pergunta é só com transferências entre as filiais.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que dá para ter certeza de que não dá?',
        razoes: [
          {
            t: 'A 2ª filial nunca pode ficar com menos cadeiras.',
            porque: 'Pode: cada transferência para a 1ª tira da 2ª. O que não muda é o total.',
          },
          {
            t: 'Transferir tira de uma e põe na outra: o total fica 200; o alvo soma 210.',
            porque: '',
          },
          {
            t: 'Tentei 4 transferências e não deu.',
            porque:
              '4 tentativas não cobrem todas. A prova é o total: 200 depois de qualquer transferência.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 33 · Equações, restrições e soluções que precisam voltar ao início (`aula_arq_candidatos`)
  // Antes: soma 7 e diferença 3 (maior 5) e soma 8 e diferença 0 (maior 4), os dos protótipos do
  // Arquiteto 10 e do Visionário 6; o retorno do 5 no maior + maior ("5 é um maior só") confirmava a
  // resposta, e a situação do momento 2 (x² = 36) era a mesma conta do Visionário.
  // Agora: soma 8 e diferença 4 → par 6 e 2; registro 8, 4 e maior + maior = 12; o maior é 6.
  // Momento 2: soma 7 e diferença 1 → par 4 e 3; o maior é 4 (acima da metade de 7). A situação do
  // momento 2 volta ao enunciado: x(x + 2) = 24 dá 4 ou −6, e lado não é negativo.
  // `semAntecipar` (`q1.ts`): a fala do par certo não diz a diferença nem o par que responde.
  33: [
    {
      prompt: 'Estes pares somam 8. Toque num par para testar a diferença.',
      hints: ['Toque nos pares da tabela e compare a diferença de cada um com 4.'],
      config: { soma: 8, diferenca: 4, semAntecipar: true },
      solution: {
        maior: 6,
        registro: [
          {
            certo: 8,
            erros: [{ valor: 4, fala: '4 é a diferença. Aqui é a soma: o maior mais o menor.' }],
            outro: 'Some os dois números da linha marcada.',
          },
          {
            certo: 4,
            erros: [{ valor: 8, fala: '8 é a soma. A diferença é o maior menos o menor.' }],
            outro: 'Tire o menor do maior, na linha marcada.',
          },
          {
            certo: 12,
            erros: [
              { valor: 4, fala: '8 − 4 tira a diferença: dá menor + menor. Aqui é maior + maior.' },
              { valor: 6, fala: 'Aqui são dois maiores: maior + maior.' },
              { valor: 8, fala: '8 é só a soma. Junte também a outra condição, a diferença.' },
              { valor: 32, fala: 'Junte as condições somando, não multiplicando.' },
            ],
            outro: 'Some as duas condições: a soma e a diferença.',
          },
        ],
        explanation: 'Isso! Maior + maior = 12, então o maior é 6. Só o par 6 e 2 serve.',
      },
      prever: {
        pergunta: 'Quantos pares somam 8 e têm diferença 4?',
        opcoes: ['Nenhum', 'Um só', 'Vários'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um sofá e uma poltrona custam R$ 2.100 juntos, e o sofá custa R$ 900 a mais. Quanto custa o sofá?',
        metodos: [
          {
            t: 'Dividir 2.100 por 2: R$ 1.050',
            fala: '1.050 e 1.050 têm diferença 0, não 900. Falta usar a segunda condição.',
          },
          {
            t: 'Pegar o preço na etiqueta da loja',
            fala: 'Faz sentido na loja, mas não responde: a pergunta é o preço pelas duas condições.',
          },
          {
            t: 'Somar 2.100 + 900 e dividir por 2',
            fala: 'É a mesma matemática da aula: 2.100 + 900 = 3.000, e 3.000 ÷ 2 = 1.500. O sofá custa R$ 1.500.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante que R$ 1.500 está certo?',
        razoes: [
          {
            t: 'Porque 1.500 passa da metade de 2.100.',
            porque: 'R$ 1.200 também passa da metade, mas 1.200 e 900 têm diferença 300, não 900.',
          },
          {
            t: 'Voltando ao início: 1.500 + 600 = 2.100 e 1.500 − 600 = 900. As duas batem.',
            porque: '',
          },
          {
            t: 'Porque o sofá é o mais caro dos dois.',
            porque:
              'Isso não dá o valor: R$ 1.800 também seria o mais caro, e 1.800 − 300 = 1.500, não 900.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora os pares somam 7 e a diferença é 1. Teste os pares.',
      hints: ['Procure o par com diferença 1: o ponto cai na linha tracejada.'],
      config: { soma: 7, diferenca: 1, semAntecipar: true },
      solution: {
        maior: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 7, fala: '7 é a soma dos dois. O maior é um número só.' },
              { valor: 1, fala: '1 é a diferença. O maior é um dos números do par.' },
              { valor: 3, fala: 'Confira: a pergunta pede o maior do par.' },
            ],
            outro: 'Leia o maior na linha em que as duas condições batem.',
          },
        ],
        explanation: 'O maior é 4: só 4 e 3 somam 7 com diferença 1.',
      },
      prever: {
        pergunta: 'Somam 7 e a diferença é 1. O maior fica acima ou abaixo da metade de 7?',
        opcoes: ['Acima', 'Abaixo'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma horta retangular tem 24 m², com um lado 2 m maior que o outro. x(x + 2) = 24 dá x = 4 ou x = −6. E o lado menor?',
        metodos: [
          {
            t: 'Ficar com x = 4 e deixar o −6 de fora',
            fala: 'É a mesma matemática da aula: as duas resolvem a equação, mas lado é positivo: 4 m.',
          },
          {
            t: 'Dividir 24 por 2: o lado mede 12 m',
            fala: '12 × 14 = 168, não 24. A área é lado vezes lado, não a área dividida por 2.',
          },
          {
            t: 'Medir a horta com a trena',
            fala: 'Faz sentido no quintal, mas não responde: a equação já dá o lado.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que o −6 fica de fora?',
        razoes: [
          {
            t: 'Porque números negativos não resolvem equações.',
            porque:
              '(−6) × (−4) = 24: o −6 resolve a equação. Quem o tira é a condição do problema.',
          },
          {
            t: 'Porque o 4 apareceu primeiro na conta.',
            porque:
              'A ordem não decide: as duas raízes valem na equação. Decide a condição de medida.',
          },
          {
            t: 'Lado é medida, x > 0: só o 4 volta ao início e cumpre a condição.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 34 · Bases diferentes e porcentagens de trás para frente (`aula_con_porcento`)
  // Momento 1 (300, +20%, −25%): já era próprio do protótipo; só a previsão muda (as opções eram
  // 90%, 95% e 100%, e o 90 é a 3ª lacuna). Agora a previsão pergunta se o final fica acima ou
  // abaixo do começo, a ideia da aula (os dois percentuais não se anulam).
  // Momento 2, antes: 400 com +20% e −25% (360), o do Construtor 13, do protótipo do Arquiteto 11 e
  // da aula 20 do Realizador; o retorno do 380 dizia o novo valor ("do novo valor, 480").
  // Agora: 520 com +30% (676) e −25% (−169) → 507, ainda abaixo dos 520; a previsão: com um aumento
  // maior, o final ainda fica abaixo? A situação do momento 2 é o aluguel de trás para frente.
  34: [
    {
      // Revisão do Faça você: as falas e os retornos não dão mais a conta pronta da lacuna seguinte
      // ("Agora 300 + 60", "Agora 360 − 90", "Confira: 360 menos os 90").
      solution: {
        registro: [
          {
            certo: 60,
            erros: [
              { valor: 30, fala: '30 é 10%, uma coluna só. 20% são duas colunas.' },
              { valor: 20, fala: '20 é a taxa, não o valor. Cada coluna vale 10% de 300.' },
            ],
            outro: 'Cada coluna é 10% de 300. Quanto valem duas?',
          },
          { certo: 360, outro: 'Confira: o valor de antes mais o aumento.' },
          {
            certo: 90,
            erros: [{ valor: 75, fala: '75 é 25% de 300. Os 25% são do novo valor, 360.' }],
            outro: '25% é um quarto da barra nova. Quanto vale cada quarto?',
          },
          {
            certo: 270,
            erros: [{ valor: 285, fala: '285 tira 25% de 300. A base agora é o novo valor.' }],
            outro: 'Confira: o novo valor menos o que saiu.',
          },
        ],
        falas: [
          'A barra toda é 100% = 300. Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 300? Use o teclado.',
          'Isso: 20% de 300 é 60. Quanto ficou depois do aumento?',
          '300 aumentou para 360. A base mudou: toque em Nova barra.',
          'Agora 100% são 360. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% de 360?',
          'Isso: um quarto de 360 é 90. Quanto sobrou?',
        ],
      },
      prever: {
        pergunta: '300 sobe 20% e depois desce 25%. O final fica acima ou abaixo de 300?',
        opcoes: ['Acima', 'Igual', 'Abaixo'],
        certo: 2,
      },
    },
    {
      prompt: 'Comece pelo aumento: toque nas colunas novas da barra.',
      hints: [
        'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
        'Os 25% são do novo valor, não de 520.',
      ],
      // O plano do protótipo dizia "Aumentar 20%"; aqui o aumento é de 30%.
      config: { base: 520, aumento: 30, plano: ['Aumentar 30%', 'Nova base', 'Tirar 25%'] },
      solution: {
        registro: [
          {
            certo: 507,
            erros: [
              { valor: 546, fala: 'Os 25% são do novo valor, não de 520.' },
              { valor: 390, fala: 'Falta o aumento de 30% antes de tirar os 25%.' },
              { valor: 520, fala: 'Aumentar 30% e tirar 25% não se anulam.' },
              { valor: 676, fala: 'Esse é o valor depois do aumento. Falta tirar 25%.' },
            ],
            outro: 'Confira: 30% de 520 a mais, depois tire um quarto do novo valor.',
          },
        ],
        falas: [
          'Comece pelo aumento: toque nas colunas novas da barra.',
          'Três colunas: 30% a mais. Agora a base mudou: toque em Nova barra.',
          'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
          'Agora digite o resultado: quanto ficou?',
        ],
        explanation: 'Isso! 520 virou 676, e um quarto de 676 é 169: dá 507, ainda menos que 520.',
      },
      prever: {
        pergunta:
          'Agora o aumento é de 30%, e o desconto, de 25%. O final ainda fica abaixo de 520?',
        opcoes: ['Fica abaixo', 'Passa de 520'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Depois de um reajuste de 8%, o aluguel passou a R$ 1.350. Qual era o aluguel antes do reajuste?',
        metodos: [
          {
            t: 'Tirar 8% de 1.350: 1.350 − 108',
            fala: 'Os 8% eram do aluguel antigo, não de 1.350. 1.242 com 8% de reajuste dá 1.341,36.',
          },
          {
            t: 'Dividir 1.350 por 1,08',
            fala: 'É a mesma matemática da aula: o novo é 108% do antigo. 1.350 ÷ 1,08 = R$ 1.250.',
          },
          {
            t: 'Olhar o contrato do ano passado',
            fala: 'Faz sentido em casa, mas não responde: o reajuste e o valor novo já dão o antigo.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que dividir por 1,08 funciona?',
        razoes: [
          {
            t: 'Porque 8% de 1.350 é 108.',
            porque: '108 é 8% do aluguel novo. O reajuste foi 8% do antigo: 100.',
          },
          {
            t: 'Porque dividir sempre desfaz uma porcentagem.',
            porque:
              'Só com o fator certo: 1.350 ÷ 0,92 dá cerca de 1.467, e isso não volta a 1.350.',
          },
          {
            t: 'O reajuste multiplicou por 1,08; dividir por 1,08 volta: 1.250 × 1,08 = 1.350.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 35 · Ligar tabelas, expressões e gráficos (`aula_arq_regras`)
  // Antes: 2x + 2 e x + 7 (x = 5, saída 12) e 2x + 4 e x + 8 (x = 4, saída 12), os dos protótipos
  // do Arquiteto 13 e do Visionário 7; o "No vídeo:" do momento 2 citava outras regras.
  // Agora: 2x + 3 e x + 9 → x + 3 = 9, x = 6, as duas dão 15. Momento 2: 2x + 1 e x + 6 → x = 5, as
  // duas dão 11 (antes do x = 6 do momento 1: a distância começa em 5, não em 6).
  // `semAntecipar` (`q1.ts`): a coluna do empate não é anunciada e o toque nela não diz o x nem a
  // saída. Os retornos do número da saída não repetem o número.
  35: [
    {
      prompt: 'Em x = 0, f dá 3 e g dá 9. Avance x, um passo por vez.',
      hints: ['Avance x e acompanhe a distância entre as duas saídas.'],
      config: { fMais: 3, gMais: 9, semAntecipar: true },
      solution: {
        entrada: 6,
        saida: 15,
        registro: [
          {
            certo: 9,
            erros: [
              {
                valor: 15,
                fala: 'Esse número é a saída. Aqui é o lado direito sem o x: x + 9 menos x.',
              },
              { valor: 18, fala: 'Tire x dos dois lados, não some.' },
            ],
            outro: 'Do lado direito, x + 9 menos x: o que sobra?',
          },
          {
            certo: 6,
            erros: [
              { valor: 15, fala: 'Esse número é a saída. A pergunta pede a entrada x.' },
              { valor: 12, fala: 'Tire 3 dos dois lados; não some.' },
              { valor: 9, fala: '9 é o lado direito. Agora tire 3 dos dois lados.' },
            ],
            outro: 'Tire 3 dos dois lados da igualdade e leia o x.',
          },
        ],
        explanation: 'Isso! x = 6: as duas regras dão 15. A resposta é a entrada.',
      },
      prever: {
        pergunta: 'f começa em 3 e g em 9. Quando as saídas empatarem, vão passar de 12?',
        opcoes: ['Passam de 12', 'Não passam'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um frete cobra R$ 40 mais R$ 3 por km; outro, R$ 70 mais R$ 2 por km. Com quantos km os dois custam igual?',
        metodos: [
          {
            t: 'Igualar 40 + 3x = 70 + 2x',
            fala: 'É a mesma matemática da aula: x = 30 km. Os dois cobram R$ 130.',
          },
          {
            t: 'Responder o preço do empate',
            fala: 'O preço é a saída. A pergunta pede a entrada: quantos km.',
          },
          {
            t: 'Ficar com o frete que um vizinho usa',
            fala: 'Faz sentido na mudança, mas não responde: a pergunta é em que distância os preços empatam.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante que 30 km é o empate?',
        razoes: [
          {
            t: 'Porque 70 − 40 = 30 já é a resposta.',
            porque:
              'Aqui coincide porque cada km encurta a distância em 1. Com R$ 4 por km no 1º, seriam 15 km.',
          },
          { t: 'Com x = 30: 40 + 90 = 130 e 70 + 60 = 130. As duas saídas batem.', porque: '' },
          {
            t: 'Porque o 1º frete cobra mais por km.',
            porque:
              'Isso diz quem sobe mais rápido, não onde empatam: em 20 km, um dá 100 e o outro, 110.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora f(x) = 2x + 1 e g(x) = x + 6. Avance x e ache o empate.',
      hints: ['f sobe 2 por passo e g sobe 1: a distância cai 1 a cada passo.'],
      config: { fMais: 1, gMais: 6, semAntecipar: true },
      solution: {
        entrada: 5,
        saida: 11,
        registro: [
          {
            certo: 5,
            erros: [
              {
                valor: 11,
                fala: 'Esse número é a saída das duas regras. A pergunta pede a entrada x.',
              },
              { valor: 6, fala: '6 é a saída de g em x = 0. Leia o x da coluna do empate.' },
              { valor: 1, fala: '1 é a saída de f em x = 0. Leia o x da coluna do empate.' },
            ],
            outro: 'Leia o x da coluna onde f e g dão o mesmo.',
          },
        ],
        explanation: 'x = 5: as duas regras dão 11. O 11 é a saída; a resposta é a entrada.',
      },
      prever: {
        pergunta: 'Agora 2x + 1 e x + 6. O empate vem antes de x = 6?',
        opcoes: ['Vem antes', 'Em x = 6', 'Vem depois'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma diarista cobra R$ 50 mais R$ 30 por hora; outra, R$ 90 mais R$ 25 por hora. Com quantas horas o preço é igual?',
        metodos: [
          {
            t: 'Escolher a taxa fixa mais barata',
            fala: 'Faz sentido no orçamento, mas não responde: a pergunta é com quantas horas os preços empatam.',
          },
          {
            t: 'Dividir a diferença das taxas fixas por 25',
            fala: 'Cada hora aproxima os preços pela diferença 30 − 25, não por 25.',
          },
          {
            t: 'Igualar 50 + 30h = 90 + 25h',
            fala: 'É a mesma matemática da aula: 5h = 40, então h = 8. Em 8 horas, as duas cobram R$ 290.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que dá para confiar nas 8 horas?',
        razoes: [
          { t: 'Com h = 8: 50 + 240 = 290 e 90 + 200 = 290. Os preços batem.', porque: '' },
          {
            t: 'Porque 8 horas é um dia de trabalho.',
            porque: 'Ser comum não prova: em 7 horas, uma cobra 260 e a outra, 265.',
          },
          {
            t: 'Porque depois de 8 horas os preços seguem iguais.',
            porque: 'Não seguem: em 9 horas, uma cobra 320 e a outra, 315. Empatam só em 8.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 36 · Mesma forma, medidas que mudam por fatores (`aula_arq_semelhanca`)
  // Antes: o retângulo 3-4-5 (área 6 → 24) e o isósceles 5-5-6 (área 12 → 48), os do Arquiteto 15
  // e dos protótipos; a previsão do momento 1 tinha a resposta entre as opções ("4 cópias"). As
  // quatro figuras da mecânica já eram de outras faixas.
  // Agora (figuras novas em `q1.ts`, por acréscimo): o retângulo 8-15-17, de área 60 (maior 240), e
  // o isósceles 10-10-16 (base 16, altura 6: área 48 → 192).
  36: [
    {
      // A fala do começo curta (`pedidoCurto`, `q1.ts`): a mesma depois de recomeçar.
      prompt: ARQ_SEMELHANCA_PEDIDO_CURTO,
      hints: ['Ligue cada lado do menor ao lado do maior que é o dobro dele.'],
      config: { figura: 'retangulo-8-15-17', pedidoCurto: true },
      solution: {
        areaMaior: 240,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 2, fala: '2 é o fator do lado. Conte as cópias que cobrem o maior.' },
              { valor: 8, fala: 'Conte só as cópias dentro do maior.' },
            ],
            outro: 'O lado é que dobrou. Conte as cópias que cobrem o maior.',
          },
          {
            certo: 240,
            erros: [
              {
                valor: 120,
                fala: '120 = 60 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
              },
              { valor: 64, fala: '60 + 4 soma. Cada cópia tem a área inteira do menor.' },
            ],
            outro: 'Cada cópia tem a área do menor. Junte todas as que cobrem o maior.',
          },
        ],
        explanation: 'Isso! Lado × 2, área × 4: 4 cópias de 60 dão 240.',
      },
      prever: {
        pergunta: 'A área do menor é 60. Com o lado dobrado, a do maior passa de 200?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma planta baixa de 20 cm × 30 cm vai ser impressa com os dois lados multiplicados por 3. Quantas vezes a área do papel aumenta?',
        metodos: [
          {
            t: 'Usar o fator ao quadrado: 3 × 3',
            fala: 'É a mesma matemática da aula: lados × 3, área × 9. 600 cm² viram 5.400 cm².',
          },
          {
            t: 'Triplicar: a área aumenta 3 vezes',
            fala: '× 3 vale para cada lado. A área usa os dois lados, e os dois triplicam juntos.',
          },
          {
            t: 'Pedir o orçamento na gráfica',
            fala: 'Faz sentido na gráfica, mas não responde: a pergunta é quanto a área cresce.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que a área multiplica por 9?',
        razoes: [
          {
            t: 'Porque ampliar sempre multiplica a área por 9.',
            porque: 'Depende do fator: com os lados × 2, a área vira × 4, não × 9.',
          },
          { t: 'Os dois lados triplicam: 60 × 90 = 5.400, e 5.400 ÷ 600 = 9.', porque: '' },
          {
            t: 'Porque 3 + 3 + 3 = 9.',
            porque:
              'Somar o fator não é a regra: com os lados × 4, 4 + 4 + 4 = 12, e a área vira × 16.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt:
        'Agora o menor tem área 48. Ligue cada lado do menor ao lado correspondente do maior.',
      hints: ['O lado dobrou. Quantas cópias do menor cobrem o maior?'],
      config: { figura: 'isosceles-10-10-16' },
      solution: {
        areaMaior: 192,
        registro: [
          {
            certo: 192,
            erros: [
              {
                valor: 96,
                fala: '96 = 48 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
              },
              { valor: 144, fala: '144 = 48 × 3: três cópias ainda não cobrem o maior.' },
              { valor: 52, fala: '48 + 4 soma. Cada cópia tem a área inteira do menor.' },
            ],
            outro: 'O lado dobrou. Quantas cópias de área 48 cobrem o maior?',
          },
        ],
        explanation: 'Área 192: o lado dobrou e cabem 4 cópias de área 48.',
      },
      prever: {
        pergunta: 'Agora o menor tem área 48. O número de cópias que cobrem o maior muda?',
        opcoes: ['Continua o mesmo', 'Muda'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um piso de 15 m² gastou 3 sacos de argamassa. Outro cômodo, com a mesma forma, tem as medidas dobradas. Quantos sacos ele gasta?',
        metodos: [
          {
            t: 'Dobrar os sacos: 6',
            fala: 'Dobrar vale para as medidas. A argamassa segue a área, que cresce mais que o dobro.',
          },
          {
            t: 'Área × 4: 60 m², então 12 sacos',
            fala: 'É a mesma matemática da aula: medidas × 2, área × 4. São 60 m² e 12 sacos.',
          },
          {
            t: 'Comprar um saco a mais por garantia',
            fala: 'Sobra ajuda na obra, mas não responde: a pergunta é quanto o cômodo pede.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os 12 sacos?',
        razoes: [
          {
            t: 'A argamassa segue a área: 15 × 4 = 60 m², e 60 m² pedem 4 × 3 = 12 sacos.',
            porque: '',
          },
          {
            t: 'Porque 15 × 2 = 30 m².',
            porque: '30 m² seria dobrar uma medida só. Com as duas dobradas, 15 vira 60.',
          },
          {
            t: 'Porque o material sempre dobra quando o cômodo cresce.',
            porque: 'Não há essa regra: com as medidas × 3, a área vira × 9, e a argamassa também.',
          },
        ],
        certa: 0,
      },
    },
  ],
}
