import { entregar, escolher, juntar, medir, ordenar, type Tarefa, trocar } from './tarefas'

const rs = (v: number) => 'R$ ' + v
export function grafica(n: number, r: number, b: boolean): Tarefa {
  const qtd = (b ? 34 : 23) + (n === 8 ? 2 : n === 10 ? 5 : 0),
    cap = b ? 10 : 8,
    dias = Math.ceil(qtd / cap),
    prazo = dias + 1
  const lote = qtd + ' cadernos. Capacidade de ' + cap + ' por dia.'
  const material = 3 * qtd,
    equipe = 45 * dias,
    gasto = material + equipe
  const custo = lote + ' Papel a R$ 3 por unidade e diária de R$ 45.'
  const receita = b ? 400 : 300
  const limite = receita - 60
  const ajustar = (pedido: string, cena: string, meta: number, dica: string, unidade = 'dias') =>
    medir(
      pedido,
      cena,
      unidade,
      1,
      meta,
      10,
      dica,
      'O planejamento reserva os ' + unidade + ' necessários.',
    )
  const separar = () =>
    entregar(
      'Distribua os valores no orçamento.',
      custo,
      [rs(equipe), rs(gasto), rs(material)],
      ['Papel', 'Equipe', 'Total'],
      [2, 0, 1],
      'Papel por unidade e equipe por dia inteiro.',
      'O orçamento inclui material e todas as diárias.',
    )
  const contas = () =>
    juntar(
      'Marque os custos que fazem parte do orçamento.',
      custo,
      ['Receita', 'Papel', 'Equipe', 'Margem desejada'],
      [1, 2],
      'O que a gráfica vai pagar?',
      'Receita e lucro desejado não são gastos.',
    )
  const planejar = () =>
    ordenar(
      'Organize o prazo deste pedido.',
      'A gráfica só inicia o lote depois de receber o papel.',
      b
        ? ['Receber papel', 'Imprimir capas', 'Encadernar os exemplares']
        : ['Receber papel', 'Produzir cadernos', 'Entregar o lote'],
      Number(b),
      'Qual etapa fornece o insumo da próxima?',
      'O calendário precisa incluir a espera do papel.',
    )
  switch (n) {
    case 1:
      return r === 0
        ? ajustar(
            'Reserve os lotes necessários.',
            qtd + ' cadernos. Cada lote comporta ' + cap + '.',
            dias,
            'Um lote incompleto também ocupa espaço.',
            'lotes',
          )
        : escolher(
            'Quantos vão no último lote?',
            lote,
            [String(cap), String(qtd % cap), String(qtd)],
            1,
            'Desconte os lotes completos.',
            'A última parte também precisa de produção.',
          )
    case 2:
      return r === 0
        ? ajustar(
            'Quantos dias inteiros de produção?',
            lote,
            dias,
            'Verifique se sobra algo depois dos dias completos.',
          )
        : escolher(
            'Que equipe atende em dois dias?',
            qtd + ' cadernos. Selecione a menor capacidade suficiente.',
            [cap + ' por dia', Math.ceil(qtd / 2) + ' por dia', qtd + ' por dia'],
            1,
            'Multiplique cada capacidade por dois.',
            'A equipe atende sem reservar capacidade desnecessária.',
          )
    case 3:
      return r === 0
        ? contas()
        : escolher(
            'Calcule só o custo do material.',
            qtd + ' unidades. Papel a R$ 3 por unidade.',
            [rs(material), rs(material + 3), rs(qtd)],
            0,
            'Multiplique o preço unitário pelo tamanho do lote.',
            'Cada unidade recebeu sua parte do orçamento.',
          )
    case 4:
      return r === 0
        ? planejar()
        : ajustar(
            'Marque o dia da entrega.',
            lote + ' O papel leva dois dias. Produza a partir do terceiro.',
            dias + 2,
            'Some espera e produção. Não há trabalho antes do papel.',
          )
    case 5:
      return r === 0
        ? escolher(
            'Reserve o pagamento da equipe.',
            lote + ' A equipe cobra R$ 45 por dia iniciado.',
            [rs(equipe - 45), rs(equipe), rs(equipe + 45)],
            1,
            'Conte o último dia mesmo se sobrar tempo.',
            'A diária inclui o último dia parcial.',
          )
        : separar()
    case 6:
      return r === 0
        ? escolher(
            'Selecione o menor custo viável.',
            'Prazo de ' + prazo + ' dias. O tempo inclui o frete.',
            [
              rs(gasto - 50) + ' · ' + (prazo + 1) + ' dias',
              rs(gasto + 15) + ' · 2 dias',
              rs(gasto) + ' · ' + prazo + ' dias',
            ],
            2,
            'Retire os atrasados antes de comparar preços.',
            'O menor preço isolado perderia o prazo.',
          )
        : entregar(
            'Associe as propostas ao dia de entrega.',
            lote + ' Expressa sem espera e econômica com dois dias de espera.',
            [dias + ' dias', dias + 2 + ' dias'],
            ['Econômica', 'Expressa'],
            [1, 0],
            'Adicione o transporte aos dias de produção.',
            'A espera aumenta o prazo total.',
          )
    case 7:
      return r === 0
        ? escolher(
            'Calcule a margem sobre a venda.',
            'Receita de ' + rs(receita) + ' e lucro de ' + rs(receita / 5) + '.',
            ['25%', '20%', '80%'],
            1,
            'Divida o lucro pela receita.',
            'Um quinto da receita ficou como lucro.',
          )
        : trocar(
            'Corrija só a margem.',
            'Gastos de ' + rs(receita * 0.8) + ' e venda de ' + rs(receita) + '.',
            [rs(receita / 5), '25%', '20%'],
            ['Lucro', 'Margem'],
            [0, 2],
            [0, 1],
            'Use a venda como base da porcentagem.',
            'O lucro foi mantido e a porcentagem foi corrigida.',
          )
    case 8:
      return r === 0
        ? escolher(
            'Defina o teto dos gastos.',
            'Venda por ' + rs(receita) + '. Preserve R$ 60 de lucro.',
            [rs(receita), rs(limite), rs(receita + 60)],
            1,
            'Reserve o lucro antes de contratar.',
            'Acima desse teto o ganho ficaria menor que R$ 60.',
          )
        : separar()
    case 9:
      return r === 0
        ? juntar(
            'Marque os dois planos viáveis.',
            'Prazo de ' + prazo + ' dias e gasto máximo de ' + rs(limite) + '.',
            [
              rs(limite - 10) + ' · 2 dias',
              rs(limite) + ' · ' + prazo + ' dias',
              rs(limite + 10) + ' · 2 dias',
              rs(limite - 20) + ' · 8 dias',
            ],
            [0, 1],
            'Confira as duas condições de cada plano.',
            'Os dois planos respeitam custo e prazo.',
          )
        : ordenar(
            'Compare as propostas viáveis.',
            'Comece pelo maior lucro. Os cartões mostram custos. A receita é igual.',
            [rs(gasto - 30), rs(gasto), rs(gasto + 20)],
            Number(b),
            'Considere os valores como custos.',
            'Com receita igual, o menor custo resulta no maior lucro.',
          )
    default:
      return r === 0
        ? ajustar(
            'Inclua a espera no cronograma.',
            lote + ' O fornecedor ocupa o primeiro dia.',
            prazo,
            'Conte um dia antes de iniciar a produção.',
          )
        : separar()
  }
}
