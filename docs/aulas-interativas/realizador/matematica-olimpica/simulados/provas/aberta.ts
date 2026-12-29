import type { ProvaDoRealizador } from './tipos'

/**
 * A questão aberta da prova intermediária do Realizador (a do protótipo, `gen-real/discursiva.py`):
 * dois planos de internet do celular, com os preços no enunciado (leitor de tela) e na figura. a) o
 * custo de um mês; b) o empate (8 GB, R$ 62: não depende de GB inteiro); c) a recomendação para
 * quem usa de 6 a 20 GB, com os números, o pior caso e o que falta saber, em três partes, com a
 * autonota. Quem acompanha só dá nota se a pessoa compartilhar o resumo.
 */
export const ABERTA: ProvaDoRealizador = {
  arquivo: 'aberta',
  titulo: 'Prova intermediária · questão aberta',
  pausas: [],
  questoes: [
    {
      tipo: 'itens',
      tema: 'Comparar dois planos',
      aula: 35,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'mo.realizador.funcao.intermediate.1' },
      onde: 'Ao escolher um plano de celular, de luz ou de transporte: comparar pelo seu uso, não pelo preço de entrada.',
      enunciado:
        'Dois planos de internet do celular. Plano A: R$ 30 por mês mais R$ 4 por GB usado. Plano B: R$ 54 por mês mais R$ 1 por GB usado.',
      figura: {
        desenho: 'ra-planos',
        titulo: 'Dois planos de internet',
        descricao:
          'Dois cartões. Plano A: R$ 30 por mês mais R$ 4 por GB. Plano B: R$ 54 por mês mais R$ 1 por GB. Embaixo, o uso no mês em GB, a descobrir.',
        valores: {},
      },
      itens: [
        {
          pergunta: 'No plano A, quanto custa um mês com 10 GB?',
          resposta: 70,
          unidade: 'reais',
          erros: [
            {
              valor: 40,
              porque: 'Contou só os GB: faltam os R$ 30 fixos do mês.',
              tipo: 'pergunta',
            },
            {
              valor: 34,
              porque: 'Somou um GB só: são 10 GB, 10 × R$ 4.',
              tipo: 'relacao',
            },
            {
              valor: 64,
              porque: 'Usou o fixo do plano B (R$ 54) com o GB do A.',
              tipo: 'testar',
            },
          ],
          comoPensar: 'R$ 30 fixos mais 10 × R$ 4 = R$ 40: R$ 70 no mês.',
        },
        {
          pergunta: 'Com quantos GB no mês os dois planos custam o mesmo?',
          resposta: 8,
          unidade: 'GB',
          erros: [
            {
              valor: 9,
              porque: 'Com 9 GB o B já é mais barato: o empate é antes, em 8 GB (R$ 62 nos dois).',
              tipo: 'testar',
            },
            {
              valor: 24,
              porque:
                'Achou a diferença dos fixos (R$ 24), mas não dividiu pela diferença por GB (R$ 3).',
              tipo: 'relacao',
            },
            {
              valor: 6,
              porque: 'Dividiu 24 por 4: a diferença por GB é 4 − 1 = 3.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Numa tabela: com 7 GB, A R$ 58 e B R$ 61; com 8 GB, R$ 62 nos dois; com 9 GB, A R$ 66 e B R$ 63. Acima de 8 GB, o B fica mais barato.',
          outroCaminho: {
            rotulo: 'em símbolos',
            texto:
              '30 + 4g = 54 + g dá 3g = 24, g = 8: empatam em 8 GB; acima disso, o B é mais barato.',
          },
        },
        {
          pergunta:
            'Uma pessoa usa de 6 a 20 GB por mês. Qual plano você indicaria? Mostre com números e diga o que ainda falta saber.',
          partes: [
            {
              rotulo: 'O que os números mostram',
              dica: 'Ex.: até tantos GB, o A sai mais barato; com 20 GB…',
            },
            {
              rotulo: 'A minha recomendação',
              dica: 'Qual plano, para esse uso, e por quê.',
            },
            {
              rotulo: 'O que ainda falta saber',
              dica: 'Uma informação que mudaria a decisão.',
            },
          ],
          investigue: {
            kind: 'linear-vs-linear',
            label: 'GB no mês',
            min: 0,
            max: 30,
            value: 10,
            thousands: 'dot',
            params: {
              startA: 30,
              addA: 4,
              startB: 54,
              addB: 1,
              names: ['plano A', 'plano B'],
              unit: 'GB',
              money: true,
            },
          },
          respostaModelo: {
            afirmacao:
              'Até 8 GB, o A é mais barato; acima, o B. Com 6 GB: A R$ 54, B R$ 60; com 20 GB: A R$ 110, B R$ 74. No pior caso, o B custa R$ 6 a mais (com 6 GB); o A, R$ 36 a mais (com 20 GB).',
            porque:
              'Se a maior parte dos meses passa de 8 GB, o B tende a sair mais barato, e o risco dele é pequeno (no máximo R$ 6 a mais).',
            conferi: 'Falta saber quantos meses ficam abaixo de 8 GB e se há multa ou reajuste.',
          },
          rubrica: {
            dez: 'Compara os planos com números (o empate em 8 GB ou os custos nos extremos), recomenda a partir deles e diz uma informação que falta.',
            seis: 'Compara com números e recomenda, sem dizer o que falta; ou compara com números e diz o que falta, sem recomendar.',
            dois: 'Só recomenda, sem números nem limites.',
            zero: 'Em branco, ou recomenda contra os próprios números.',
          },
          outroCaminho: {
            rotulo: 'pelo pior caso',
            texto:
              'Em vez de um uso médio, compare quanto cada plano custa a mais no pior caso de quem usa de 6 a 20 GB: o B perde no máximo R$ 6; o A, até R$ 36.',
          },
          comparar: {
            respostas: [
              'O B: a taxa fixa é maior, mas o GB é bem mais barato.',
              'Empatam em 8 GB (R$ 62). Com 20 GB, A dá R$ 110 e B R$ 74. Como o uso vai até 20, eu ficaria com o B, mas queria saber quantos meses ficam abaixo de 8 GB.',
            ],
            melhor: 1,
            porque:
              'A 2 compara com números, recomenda a partir deles e diz o que falta saber. A 1 dá um motivo verdadeiro, mas sem números e sem limites: cumpre só parte do critério 2.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se o plano B baixasse o fixo para R$ 45?',
        resposta:
          'Empatariam em 5 GB (R$ 50): 30 + 4g = 45 + g dá g = 5. Para quem usa de 6 a 20 GB, o B passa a valer sempre.',
      },
    },
  ],
}
