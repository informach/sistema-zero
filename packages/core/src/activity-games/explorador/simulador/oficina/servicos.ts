import { entregar, escolher, juntar, medir, ordenar, type Tarefa, trocar } from './tarefas'

const rs = (n: number) => 'R$ ' + n
export function servicos(n: number, r: number, b: boolean): Tarefa {
  const p = (b ? 1200 : 800) + (n === 5 ? 200 : n === 6 ? 100 : n === 9 ? 400 : n === 10 ? 600 : 0),
    sinal = p / 4,
    caixa = b ? 120 : 80,
    custo = caixa + sinal + 40
  const acordo = 'Contrato de ' + rs(p) + ' com 25% de sinal. O restante entra na entrega.'
  const ordem = () =>
    ordenar(
      'Organize o fluxo do serviço.',
      'O sinal é exigido antes da execução.',
      b
        ? ['Confirmar a entrada', 'Produzir as fotos', 'Cobrar o restante']
        : ['Receber sinal', 'Executar o serviço', 'Receber saldo'],
      Number(b),
      'Diferencie o que precisa acontecer antes e depois da entrega.',
      'A sequência de recebimentos ficou explícita.',
    )
  const separar = () =>
    entregar(
      'Associe cada valor ao contrato.',
      acordo,
      [rs(p), rs(p - sinal), rs(sinal)],
      ['Sinal', 'Na entrega', 'Preço total'],
      [2, 1, 0],
      'O sinal é parte do preço. Subtraia-o do total.',
      'As duas parcelas recompõem o preço.',
    )
  const completar = () =>
    medir(
      'Ajuste a reserva adicional para cobrir a falta exata.',
      acordo + ' Há ' + rs(caixa) + ' disponíveis e o gasto inicial é de ' + rs(custo) + '.',
      'dezenas de reais',
      0,
      4,
      10,
      'Some saldo e sinal. Compare com a despesa inicial.',
      'Com mais R$ 40 o serviço começa sem saldo negativo.',
    )
  const incluir = () =>
    juntar(
      'Marque as despesas omitidas.',
      'O orçamento inclui material e uma visita. O acordo exige duas visitas e três horas de edição.',
      b
        ? ['Visita adicional', 'Insumos já incluídos', 'Três horas de trabalho', 'Visita incluída']
        : ['Segunda visita', 'Material', 'Tempo de edição', 'Primeira visita'],
      [0, 2],
      'Selecione apenas o que ficou fora da conta.',
      'Agora deslocamento e tempo de trabalho entram no custo.',
    )
  const fechar = () =>
    trocar(
      'Corrija a parcela final.',
      acordo,
      [rs(sinal), rs(p), rs(p - sinal)],
      ['Entrada', 'Saldo'],
      [0, 2],
      [0, 1],
      'O preço total já inclui a entrada.',
      'O sinal deixou de ser contado duas vezes.',
    )
  switch (n) {
    case 1:
      return r === 0
        ? escolher(
            'Selecione uma proposta aceitável.',
            'Preço máximo de ' + rs(p) + '. Sinal limitado a 25%.',
            [rs(p) + ' · 30%', rs(p + 50) + ' · 20%', rs(p) + ' · 20%'],
            2,
            'Verifique os dois limites separadamente.',
            'Preço e sinal respeitam o acordo.',
          )
        : ordem()
    case 2:
      return r === 0
        ? incluir()
        : escolher(
            'Atualize o custo.',
            'A conta de ' + rs(sinal) + ' omitiu três horas a R$ 50 e uma visita de R$ 40.',
            [rs(sinal + 150), rs(sinal + 190), rs(sinal + 40)],
            1,
            'Inclua o tempo e a visita.',
            'A revisão acrescenta R$ 190.',
          )
    case 3:
      return r === 0
        ? separar()
        : escolher(
            'Qual é a nova entrada?',
            'O preço subiu de ' +
              rs(p) +
              ' para ' +
              rs(p + 200) +
              '. O percentual continua em 25%.',
            [rs(sinal), rs(sinal + 200), rs(sinal + 50)],
            2,
            'Use um quarto do novo preço.',
            'O percentual é o mesmo. O sinal cresceu R$ 50.',
          )
    case 4:
      return r === 0
        ? completar()
        : entregar(
            'Associe cada movimento ao momento correto.',
            acordo,
            [rs(p - sinal), rs(sinal)],
            ['Antes de produzir', 'Ao entregar'],
            [1, 0],
            'A primeira parcela corresponde a um quarto do preço.',
            'A previsão considera a data de cada recebimento.',
          )
    case 5:
      return r === 0 ? fechar() : separar()
    case 6:
      return r === 0
        ? escolher(
            'Localize o primeiro problema de caixa.',
            'Saldo ' +
              rs(caixa) +
              '. Segunda entra ' +
              rs(sinal) +
              '. Terça saem ' +
              rs(custo) +
              '. Sexta entra ' +
              rs(p - sinal) +
              '.',
            ['Segunda', 'Terça', 'Sexta'],
            1,
            'Calcule após cada movimento, em ordem.',
            'Na terça falta dinheiro, apesar do saldo positivo na sexta.',
          )
        : completar()
    case 7:
      return r === 0
        ? escolher(
            'Qual a consequência de aceitar sem reajuste?',
            'Lucro previsto de ' + rs(sinal) + '. Mais três horas a R$ 60 cada.',
            [rs(sinal - 60), rs(sinal - 180), rs(sinal + 180)],
            1,
            'Retire do lucro o custo das três horas.',
            'A margem encolhe se o custo sobe e o preço fica igual.',
          )
        : ordenar(
            'Recalcule uma mudança de escopo.',
            'O cliente pediu mais duas revisões.',
            b
              ? ['Dimensionar as revisões', 'Atualizar o preço', 'Confirmar o aceite']
              : ['Estimar o tempo extra', 'Refazer o orçamento', 'Pedir aceite do novo valor'],
            Number(b),
            'A nova proposta depende do esforço adicional.',
            'As revisões deixam de ser trabalho não previsto.',
          )
    case 8:
      return r === 0
        ? escolher(
            'Qual o menor preço aceitável?',
            'Custos de ' + rs(p - 170) + ' e ganho mínimo de R$ 150.',
            [rs(p - 170), rs(p - 20), rs(p)],
            1,
            'Some os custos ao ganho exigido.',
            'O valor mínimo cobre os dois componentes.',
          )
        : juntar(
            'Marque duas saídas que preservam o ganho mínimo.',
            'O teto do cliente está abaixo do preço mínimo.',
            [
              b ? 'Rever as entregas e o custo' : 'Reduzir o escopo e recalcular',
              'Omitir o transporte',
              'Negociar o teto',
              'Tratar o sinal como receita extra',
            ],
            [0, 2],
            'Reveja o combinado sem apagar despesas reais.',
            'A negociação pode mudar o escopo ou o preço.',
          )
    case 9:
      return r === 0
        ? juntar(
            'Marque o que falta antes de fechar.',
            acordo + ' Entrega de 8 fotos.',
            ['Preço', 'Prazo', 'Quantidade', 'Critério de aceite'],
            [1, 3],
            'Confira quando termina e como o cliente aprova.',
            'O acordo passa a prever data e aceite.',
          )
        : fechar()
    default:
      return r === 0
        ? completar()
        : ordenar(
            'Prepare o aceite.',
            'A entrega deve ser verificável.',
            ['Acordar o critério', 'Entregar o combinado', 'Registrar a aprovação'],
            1,
            'O critério precede o teste.',
            'Há um registro verificável do que foi aceito.',
          )
  }
}
