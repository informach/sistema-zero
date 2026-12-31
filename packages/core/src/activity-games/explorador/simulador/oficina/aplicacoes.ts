import type { AgeBand } from '../../../../age-bands/vocabulary'
import { entregar, escolher, juntar, medir, type Tarefa } from './tarefas'

// Cada caso fecha uma aula sem exigir controles que ainda serão ensinados.
export function aplicar(f: AgeBand, n: number, b: boolean): Tarefa {
  const q = b ? 9 : 7
  const valor = (
    pedido: string,
    cena: string,
    v: number,
    dica: string,
    efeito: string,
    unidade = 'reais',
  ) => medir(pedido, cena, unidade, Math.max(0, v - (b ? 2 : 4)), v, v + 5, dica, efeito)
  const preco = (
    pedido: string,
    cena: string,
    opcoes: number[],
    resposta: number,
    dica: string,
    efeito: string,
  ) =>
    escolher(
      pedido,
      cena,
      opcoes.map((x) => 'R$ ' + x),
      resposta,
      dica,
      efeito,
    )
  if (f === 'explorador' && b) {
    const banca = ['maçã|1 moeda', 'banana|2 moedas', 'uva|3 moedas']
    switch (n) {
      case 1:
        return escolher(
          'Escolha a fruta da etiqueta.',
          'O preço tem de ser duas moedas.',
          banca,
          1,
          'Confira o número embaixo de cada fruta.',
          'O preço da fruta é o da etiqueta.',
        )
      case 2:
        return juntar(
          'Separe duas frutas diferentes.',
          'As duas juntas custam cinco moedas.',
          banca,
          [1, 2],
          'Escolha uma e conte quanto falta para cinco.',
          'A soma dos dois preços bateu com a etiqueta.',
        )
      case 6:
        return juntar(
          'Monte a sacola com três frutas.',
          'Inclua a banana. Use exatamente quatro moedas.',
          banca,
          [0, 1, 0],
          'Reserve o preço da banana antes de completar os outros dois lugares.',
          'O item pedido entrou e a quantia deu certinho.',
        )
      case 8:
        return medir(
          'Ajuste a conta depois da troca.',
          'A sacola custa seis moedas. Sai a maçã de uma e entra a uva de três.',
          'moedas',
          6,
          8,
          10,
          'Retire uma moeda e depois coloque três.',
          'O valor subiu duas moedas. As outras frutas continuaram na sacola.',
        )
      case 9:
        return escolher(
          'Qual pacote pode sair?',
          'Duas frutas diferentes sem uva. Até quatro moedas.',
          ['maçã|banana|3 moedas', 'maçã|uva|4 moedas', 'banana|banana|4 moedas'],
          0,
          'Confira os tipos mesmo quando o preço cabe no limite.',
          'A entrega respeitou o gosto do cliente e ainda sobrou uma moeda.',
        )
      case 10:
        return juntar(
          'Atenda o último cliente da fila.',
          'Três frutas. Sem maçã. Use exatamente oito moedas.',
          banca,
          [2, 1, 2],
          'Experimente os dois tipos permitidos e conte o que falta para oito.',
          'Você conferiu quantidade, preferência e preço.',
        )
    }
  }
  if (f === 'construtor') {
    const lote = q + ' copos feitos. ' + (q - 1) + ' vendidos.'
    switch (n) {
      case 1:
        return valor(
          'Quantos comprariam ao todo?',
          q + ' pessoas aceitaram o preço de manhã e mais 2 à tarde. Não há repetição.',
          q + 2,
          'Junte as duas filas.',
          'A previsão usa os dois turnos.',
          'copos',
        )
      case 2:
        return valor(
          'Ajuste o lote para atender a fila sem sobra.',
          q + ' pedidos e uma desistência.',
          q - 1,
          'Quem desistiu saiu da fila.',
          'Cada pessoa que ficou terá um copo.',
          'copos',
        )
      case 3:
        return preco(
          'Quanto entrou no caixa?',
          lote + ' Cada venda rende R$ 3.',
          [3 * q, 3 * (q - 1), q - 1],
          1,
          'Conte só os copos vendidos.',
          'O copo que sobrou não trouxe dinheiro.',
        )
      case 4:
        return preco(
          'Qual foi o gasto?',
          lote + ' Cada preparo usa R$ 1 de fruta e R$ 2 de outros ingredientes.',
          [3 * (q - 1), q, 3 * q],
          2,
          'Some o gasto de um copo. Repita para cada copo feito.',
          'O material do copo que sobrou também foi pago.',
        )
      case 5:
        return valor(
          'Ajuste o preço para manter a mesma sobra por copo.',
          'Custa R$ 2 e vende por R$ ' + q + '. Agora o custo subiu para R$ 3.',
          q + 1,
          'Quanto aumentou o custo?',
          'Somar o aumento ao preço mantém a diferença. A fila pode mudar.',
        )
    }
  }
  if (f === 'arquiteto') {
    const dias = b ? 4 : 3,
      un = 10 * dias - 2,
      material = un * 4
    const prazo = un + ' unidades a 10 por dia.'
    switch (n) {
      case 1:
        return entregar(
          'Registre o pedido.',
          un + ' cadernos. Entrega em ' + dias + ' dias. Caixas com até 10.',
          [dias + ' dias', un + ' unidades', '10 unidades'],
          ['Quantidade total', 'Prazo'],
          [1, 0],
          'Separe tamanho da caixa e tamanho do pedido.',
          'O plano parte da quantidade total e da data limite.',
        )
      case 2:
        return valor(
          'Ajuste a capacidade mínima diária.',
          un + ' unidades em ' + dias + ' dias.',
          10,
          'Teste se uma unidade a menos por dia basta.',
          'Uma fração de unidade exige arredondar para cima.',
          'unidades por dia',
        )
      case 3:
        return preco(
          'Quanto reservar só para o papel?',
          un + ' cadernos. Cada um exige duas folhas de R$ 2.',
          [un * 2, material, material + 4],
          1,
          'Calcule o custo por unidade antes de multiplicar pelo lote.',
          'Duas folhas por unidade entraram na conta.',
        )
      case 4:
        return valor(
          'Quantos dias podem ser usados para o transporte?',
          prazo + ' Prazo total de ' + (dias + 2) + ' dias. As etapas não se sobrepõem.',
          2,
          'Reserve primeiro o tempo de produção.',
          'A espera cabe no tempo restante.',
          'dias',
        )
      case 5:
        return preco(
          'Calcule o orçamento completo.',
          prazo + ' Equipe a R$ 60 por dia e papel a R$ 4 por unidade.',
          [material, material + 60 * (dias - 1), material + 60 * dias],
          2,
          'Some material e dias iniciados.',
          'A equipe recebeu inclusive o último dia.',
        )
      case 6:
        return escolher(
          'Qual fornecedor preserva o prazo pelo menor custo?',
          prazo + ' Entrega em ' + (dias + 1) + ' dias. A produção começa após o transporte.',
          ['Hoje · R$ 90', 'Em 1 dia · R$ 70', 'Em 2 dias · R$ 60'],
          1,
          'Desconte os dias inteiros de produção.',
          'O frete de um dia cabe no prazo e economiza frente à entrega imediata.',
        )
    }
  }
  if (f === 'visionario') {
    const pessoas = q * 10,
      usos = pessoas - 20
    switch (n) {
      case 1:
        return escolher(
          'Que dado ajuda a rever a previsão depois do evento?',
          pessoas + ' presentes. ' + usos + ' disseram que alugariam.',
          ['Pessoas convidadas', 'Aluguéis registrados', 'Impressões do anúncio'],
          1,
          'Busque a ação realizada.',
          'A comparação entre intenção e uso permite calibrar a previsão.',
        )
      case 2:
        return {
          previsao: [
            { preco: 4, usos: pessoas },
            { preco: 5, usos },
          ],
          ...preco(
            'Qual a maior receita estimada?',
            pessoas + ' usos a R$ 4 ou ' + usos + ' usos a R$ 5. Há capacidade para todos.',
            [usos * 5, pessoas * 5, pessoas * 4],
            2,
            'Multiplique cada preço por sua própria previsão.',
            'O ganho de volume compensou o preço menor.',
          ),
        }
      case 3:
        return valor(
          'Estime quantos pedidos ficarão sem copo.',
          pessoas + ' pedidos. Só há ' + usos + ' copos e não há reposição.',
          20,
          'Subtraia a capacidade da demanda.',
          'Usar o lote inteiro não garante atender a todos.',
          'pedidos',
        )
      case 4:
        return preco(
          'Quanto aumenta o custo ao incluir mais copos?',
          q + ' copos extras, R$ 2 por preparo. A mesma viagem custa R$ 40.',
          [q * 2, 40 + q * 2, 40],
          0,
          'Inclua somente o gasto que muda.',
          'O transporte já estava contratado.',
        )
      case 5:
        return valor(
          'Quantos usos deixam o saldo exatamente em zero?',
          'Custo total de R$ ' + q * 5 + ' e aluguel de R$ 5.',
          q,
          'Divida o custo pelo preço.',
          'Nesse ponto o lote se paga. O próximo uso gera ganho.',
          'usos',
        )
      case 6:
        return preco(
          'Calcule o ganho adicional da campanha.',
          q + ' aluguéis extras de R$ 6 com copos já preparados. Divulgação de R$ 30.',
          [q * 6, q * 6 - 30, 30],
          1,
          'Desconte o anúncio da receita adicional.',
          'O retorno paga o anúncio e ainda há ganho.',
        )
      case 7:
        return escolher(
          'Qual plano amplia o uso com resultado positivo?',
          'Hoje são ' + usos + ' usos. Custo total de R$ ' + pessoas * 3 + '.',
          [usos + ' a R$ 6', pessoas + ' a R$ 3', pessoas + ' a R$ 4'],
          2,
          'Exija aumento de uso e receita acima do custo.',
          'O preço cobre os gastos sem perder o alcance.',
        )
    }
  }
  if (f === 'realizador') {
    const total = q * 100,
      sinal = total / 4
    switch (n) {
      case 1:
        return escolher(
          'Que ponto precisa ser renegociado?',
          'O cliente aceita até R$ ' +
            total +
            ' e exige entrega em 5 dias. Proposta de R$ ' +
            (total - 50) +
            ' com prazo de 7 dias.',
          ['Preço', 'Prazo', 'Ambos'],
          1,
          'Confira valor e data separadamente.',
          'A proposta cabe no orçamento, mas chega tarde.',
        )
      case 2:
        return preco(
          'Quanto resta após os custos?',
          'Preço de R$ ' + total + '. Material de R$ 150 e quatro horas a R$ 50.',
          [total - 150, total - 200, total - 350],
          2,
          'Inclua o trabalho no custo.',
          'A estimativa remunera as horas antes de calcular o resultado.',
        )
      case 3:
        return preco(
          'Qual o sinal máximo?',
          'Cliente aceita até 50% de R$ ' + total + '.',
          [sinal, sinal * 2, total],
          1,
          'Cinquenta por cento é metade.',
          'Só metade pode entrar antes da entrega.',
        )
      case 4:
        return preco(
          'Quanto pode gastar hoje?',
          'Caixa de R$ 50. Entrada de 25% sobre R$ ' + total + '. Restante só na entrega.',
          [50 + sinal, 50 + total, sinal],
          0,
          'Inclua o caixa e o que entrou.',
          'O valor a receber ficou fora do saldo de hoje.',
        )
      case 5:
        return preco(
          'Que valor falta receber?',
          'Preço de R$ ' + total + '. Entrada de 25% já paga e custo de R$ 100.',
          [total - 100, sinal, total - sinal],
          2,
          'O custo não muda a parcela do cliente.',
          'A cobrança desconta apenas o sinal recebido.',
        )
      case 6:
        return escolher(
          'Identifique a situação.',
          'Receita de R$ ' +
            total +
            ' só na entrega. Gasto imediato de R$ ' +
            (total - 100) +
            '. Caixa de R$ 50.',
          ['Lucro e falta de caixa', 'Prejuízo', 'Caixa suficiente'],
          0,
          'Compare as datas antes de somar tudo.',
          'Há ganho de R$ 100 no fim, mas falta financiar o início.',
        )
      case 7:
        return preco(
          'Atualize o lucro estimado.',
          'Receita de R$ ' + total + '. Custos de R$ 400 mais duas revisões de R$ 60 cada.',
          [total - 400, total - 520, total - 460],
          1,
          'Inclua as duas revisões no custo.',
          'O trabalho extra reduz o resultado se o preço não mudar.',
        )
    }
  }
  throw Error('Aplicação ausente em ' + f + '/' + n)
}
