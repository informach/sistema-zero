import { entregar, escolher, juntar, medir, ordenar, type Tarefa, trocar } from './tarefas'

export function eventos(n: number, r: number, b: boolean): Tarefa {
  const q = (b ? 80 : 60) + (n === 2 || n === 7 ? 10 : 0),
    preco = b ? 6 : 5,
    lote = q + 20,
    distancia = b ? 4 : 3
  const previsao = [
    { preco, usos: q },
    { preco: preco + 1, usos: q - 20 },
  ]
  const demanda =
    'A R$ ' +
    preco +
    ', a previsão é de ' +
    q +
    ' aluguéis. A R$ ' +
    (preco + 1) +
    ', de ' +
    (q - 20) +
    '.'
  const receita = q * preco
  const custo = preco * 16 + 2
  const caixa =
    'Há R$ ' + (custo - 10) + ' em caixa. Preparar o lote custa R$ ' + custo + ' antes do evento.'
  const vincular = () => ({
    previsao,
    ...entregar(
      'Ligue cada previsão ao preço pesquisado.',
      demanda,
      [q + ' usos', q - 20 + ' usos'],
      ['R$ ' + (preco + 1), 'R$ ' + preco],
      [1, 0],
      'Mantenha cada quantidade junto do preço da consulta.',
      'A previsão depende do preço observado.',
    ),
  })
  const custos = () =>
    entregar(
      'Classifique cada gasto.',
      'Há uma viagem. A lavagem é cobrada por copo preparado.',
      b ? ['Lavagem de cada copo', 'Uma viagem de ida e volta'] : ['Lavagem', 'Transporte'],
      ['Fixo no evento', 'Varia com o lote'],
      [1, 0],
      'O que muda quando você inclui mais um copo?',
      'A lavagem muda com o lote. A viagem continua a mesma.',
    )
  const capacidade = () => ({
    previsao,
    ...medir(
      'Ajuste o lote à procura prevista.',
      demanda + ' O preço escolhido é R$ ' + preco + '.',
      'dezenas de copos',
      lote / 10,
      q / 10,
      12,
      'Cada toque muda o lote em dez copos.',
      'A quantidade planejada coincide com a previsão.',
    ),
  })
  const campanha = () =>
    escolher(
      'Qual é a receita extra máxima?',
      'Cabem só mais ' + distancia + ' aluguéis a R$ ' + preco + '. A campanha custa R$ 30.',
      ['R$ 30', 'R$ ' + preco * distancia, 'R$ ' + receita],
      1,
      'Multiplique as vagas livres pelo preço.',
      'Mesmo com lotação total, o ganho extra não cobriria a campanha.',
    )
  const medirImpacto = () =>
    juntar(
      'Marque duas medidas que faltam.',
      'O relatório só conta aluguéis. Investigue reutilização e redução de descartáveis.',
      b
        ? ['Nome da campanha', 'Retornos de copos', 'Seguidores', 'Redução de descartáveis']
        : [
            'Valor do ingresso',
            'Copos devolvidos',
            'Curtidas na campanha',
            'Descartáveis evitados',
          ],
      [1, 3],
      'Procure evidências de uso e descarte.',
      'Esses dados ajudam a avaliar o impacto. Falta considerar a lavagem.',
    )
  switch (n) {
    case 1:
      return r === 0
        ? vincular()
        : escolher(
            'Qual é a estimativa de demanda?',
            'O evento recebe ' +
              lote +
              ' pessoas. ' +
              q +
              ' afirmam que alugariam pelo preço oferecido.',
            [lote + ' usos', q + ' usos', 'Todos usarão dois copos'],
            1,
            'Separe presença de intenção.',
            'A previsão ainda precisa ser comparada ao uso real.',
          )
    case 2:
      return r === 0
        ? {
            previsao,
            ...entregar(
              'Associe as previsões à receita prevista.',
              demanda,
              ['R$ ' + receita, 'R$ ' + (preco + 1) * (q - 20)],
              ['Preço R$ ' + preco, 'Preço R$ ' + (preco + 1)],
              [0, 1],
              'Multiplique preço e procura no mesmo ponto.',
              'O maior preço não garantiu a maior receita.',
            ),
          }
        : vincular()
    case 3:
      return r === 0
        ? capacidade()
        : escolher(
            'Quantos copos ficam sem uso?',
            lote + ' preparados e ' + q + ' aluguéis.',
            [q + ' copos', '20 copos', lote + ' copos'],
            1,
            'Desconte os aluguéis do lote.',
            'Mesmo sem uso, esses copos tiveram custo de preparo.',
          )
    case 4:
      return r === 0
        ? custos()
        : escolher(
            'Quanto custa o preparo?',
            'Uma viagem a R$ 40. Lavagem a R$ 1 para cada um dos ' +
              lote +
              ' copos. Só ' +
              q +
              ' foram usados.',
            ['R$ ' + (q + 40), 'R$ ' + lote, 'R$ ' + (lote + 40)],
            2,
            'Inclua todo o lote e uma viagem.',
            'O transporte entra uma vez e a lavagem inclui toda a preparação.',
          )
    case 5:
      return r === 0
        ? medir(
            'Quantos aluguéis são necessários para cobrir o gasto?',
            'Gasto de R$ ' + custo + '. Cada aluguel rende R$ ' + preco + '.',
            'aluguéis',
            13,
            17,
            22,
            'Multiplique a quantidade pelo preço e compare com o gasto.',
            'Dezesseis ainda deixam R$ 2 por cobrir. O próximo gera lucro.',
          )
        : escolher(
            'Qual é o resultado no ponto de equilíbrio?',
            'O custo foi de R$ ' + receita + ' e houve ' + q + ' usos de R$ ' + preco + '.',
            ['Lucro de R$ ' + preco, 'Saldo zero', 'Prejuízo de R$ ' + preco],
            1,
            'Compare custo e receita.',
            'A receita cobriu exatamente o custo.',
          )
    case 6:
      return r === 0
        ? campanha()
        : ordenar(
            'Organize a decisão de divulgação.',
            'A capacidade é limitada.',
            b
              ? [
                  'Contar os copos livres',
                  'Projetar os usos extras possíveis',
                  'Calcular o retorno líquido',
                ]
              : ['Medir vagas livres', 'Estimar receita extra', 'Comparar com o gasto'],
            Number(b),
            'Calcule o que cabe antes de estimar o retorno.',
            'O custo da campanha deve ser comparado ao efeito adicional.',
          )
    case 7:
      return r === 0
        ? juntar(
            'Escolha dois cenários para medir só o efeito do preço.',
            'Mantenha a campanha e o público iguais.',
            [
              'Sem anúncio · R$ ' + preco,
              'Com anúncio · R$ ' + preco,
              'Sem anúncio · R$ ' + (preco + 1),
            ],
            [0, 2],
            'Mude uma variável por vez.',
            'O par escolhido isola a mudança de preço.',
          )
        : capacidade()
    case 8:
      return r === 0
        ? escolher(
            'O preparo pode começar?',
            caixa + ' A receita prevista é de R$ ' + receita + '.',
            ['Sim, a receita é maior', 'Faltam R$ 10 agora', 'Não haverá lucro'],
            1,
            'Receita futura ainda não entrou no caixa.',
            'É preciso cobrir a falta antes de começar.',
          )
        : medir(
            'Reserve o máximo de dezenas para anúncios.',
            'Caixa de R$ ' + (custo + q) + '. O preparo exige R$ ' + custo + '.',
            'dezenas de reais',
            1,
            q / 10,
            12,
            'Desconte o preparo. Divida o restante por dez.',
            'O gasto total cabe no caixa.',
          )
    case 9:
      return r === 0
        ? medirImpacto()
        : trocar(
            'Corrija o indicador de retorno.',
            q + ' aluguéis e ' + (q - 10) + ' devoluções.',
            [String(q), String(q - 10), '10'],
            ['Usos', 'Devoluções', 'Não devolvidos'],
            [0, 1, 2],
            [0, 0, 2],
            'Compare cada indicador com seu registro de origem.',
            'Você separou uso de devolução.',
          )
    default:
      return r === 0
        ? ordenar(
            'Planeje uma comparação de impacto.',
            'Use dois eventos equivalentes.',
            ['Registrar a referência', 'Testar a reutilização', 'Comparar os descartes'],
            1,
            'Antes de mudar, registre o ponto de partida.',
            'Agora há uma referência para interpretar o piloto.',
          )
        : escolher(
            'Compare a taxa de retorno.',
            'A recebeu 48 de 60 copos. B recebeu 27 de 30.',
            ['A teve a maior taxa', 'B teve a maior taxa', 'As taxas empataram'],
            1,
            'Divida cada número de devoluções pelos usos do mesmo evento.',
            'A teve 80% de retorno e B teve 90%.',
          )
  }
}
