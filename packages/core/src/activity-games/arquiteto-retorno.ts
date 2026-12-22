import {
  arquitetoScene,
  type FinanceAnswer,
  type FinanceConfig,
  type FinanceMove,
} from './arquiteto-financas'
import { escalaDoLaboratorioDoRealizador, nivelDoRealizador } from './realizador-laboratorios'
import { escalaDoLaboratorio, nivelDoVisionario, reaisNaEscala } from './visionario-laboratorios'

// O retorno dos laboratórios do Visionário e do Realizador mostra o dinheiro na escala de cada um
// (visionario-laboratorios.ts e realizador-laboratorios.ts).
export function orientarArquiteto(c: FinanceConfig, p: FinanceMove, s: FinanceAnswer) {
  const texto = orientarNaEscalaDoArquiteto(c, p, s)
  if (arquitetoScene(c).kind !== 'lab') return texto
  if (c.mechanic === 'fin_visionario')
    return reaisNaEscala(texto, escalaDoLaboratorio(nivelDoVisionario(c.tier), c.game))
  if (c.mechanic === 'fin_realizador')
    return reaisNaEscala(texto, escalaDoLaboratorioDoRealizador(nivelDoRealizador(c.tier), c.game))
  return texto
}

// As jogadas guardam índices. Para calcular o efeito da decisão, leia os valores dos controles.
function orientarNaEscalaDoArquiteto(c: FinanceConfig, p: FinanceMove, s: FinanceAnswer) {
  const scene = arquitetoScene(c),
    v = p.values,
    [a = 0, b = 0] = s.accepted[0] ?? [],
    second = c.round === 2
  if (c.tier && scene.kind === 'review') {
    const count = v.filter(Boolean).length
    if (
      count === 2 &&
      (c.tier === 'avancado' || c.mechanic === 'fin_visionario' || c.mechanic === 'fin_realizador')
    )
      return (
        'Reveja a frase ' +
        String.fromCharCode(65 + (s.accepted[0]?.indexOf(0) ?? 0)) +
        '. ' +
        scene.h
      )
    if (count === 2) return scene.h
    return count === 3
      ? 'Você marcou as três. Retire a frase que não se sustenta.'
      : 'Marque duas frases que combinem com o caso.'
  }
  if (scene.kind === 'review')
    return v.filter(Boolean).length === 2
      ? 'Reveja a frase ' +
          String.fromCharCode(65 + (s.accepted[0]?.indexOf(0) ?? 0)) +
          '. ' +
          scene.h
      : 'Marque duas frases. Para remover uma, toque nela de novo.'
  if (scene.kind === 'link') {
    // Aponta o bilhete, sem dizer a descrição da ficha certa (revisão de 22/12/2026).
    const i = v.findIndex((x, j) => x !== s.accepted[0]?.[j])
    return `Confira o bilhete ${i + 1}. De que ele fala? Compare com a descrição de cada ficha.`
  }
  if (scene.kind === 'pair')
    return v.includes(-1)
      ? 'Ainda falta uma linha. Compare as duas fichas.'
      : v[0] === a
        ? 'A primeira linha está certa. Reveja a outra condição.'
        : 'Volte à primeira linha. Releia a pergunta e compare as duas fichas.'
  const [x = 0, y = 0] = v.map((j, i) => scene.visual.controls?.[i]?.values[j] ?? 0)
  if (c.tier === 'avancado') {
    switch (c.game) {
      case 1: {
        const change = 10 * x + 20 * y - (second ? 60 : 50)
        if (second && x + y > 4)
          return change === 0
            ? 'O valor confere, mas há notas demais. Que troca mantém o valor com menos notas?'
            : 'Há mais de quatro notas. Retire uma e confira o total.'
        if (!change)
          return 'O valor confere. Agora use pelo menos uma nota de R$ 20, sem mudar o total.'
        return (
          (change < 0 ? 'Faltam ' : 'Sobram ') +
          'R$ ' +
          Math.abs(change) +
          '. Confira o valor de cada nota.'
        )
      }
      case 30:
        if (c.mechanic === 'fin_realizador' && second)
          return x !== 110
            ? 'O contrato é de 110% do CDI. Ajuste a primeira linha.'
            : y < 8
              ? 'O ganho ainda não chega a R$ 88. Aumente a referência.'
              : 'O ganho passou de R$ 88. Reduza a referência.'
        break
      case 6:
        if (v[0] === a)
          return y < 5
            ? 'Ainda falta dinheiro. Confira o acumulado com mais uma rodada.'
            : 'Você ultrapassou o valor necessário. Tente uma rodada a menos.'
        break
      case 9:
      case 10:
        if (y !== 3) return 'Fixe o prazo em três meses para descobrir a base.'
        return (
          'Compare o saldo com o alvo. ' +
          ((v[0] ?? 0) < a
            ? 'Falta dinheiro. Teste um capital maior.'
            : 'O total passou do alvo. Teste um capital menor.')
        )
      case 11:
        if (x !== 130) return 'Reserve exatamente o que vence amanhã antes de escolher.'
        if (!y) return 'Agora escolha como pagar a compra.'
        return second
          ? 'As duas opções cabem. Compare R$ 200 com o total de duas parcelas de R$ 110.'
          : 'À vista faltariam R$ 30. Compare o valor da primeira parcela com o caixa livre.'
      case 25:
        return v[0] !== a
          ? 'Confira o saldo final informado no caso.'
          : 'Reveja o preço da cesta. A comparação usa os dois valores finais.'
      case 43:
        return !x
          ? 'Reserve uma parte para lazer.'
          : y < (second ? 160 : 125)
            ? 'O aporte não completa a meta a tempo.'
            : 'A soma ultrapassa o disponível. Diminua o lazer ou o aporte.'
      case 46:
        return v[0] !== a
          ? 'Confira em que mês termina o bloqueio.'
          : 'Marque o mês do projeto, mesmo se o dinheiro chegar depois.'
      case 47: {
        const first = x !== a
        return (
          'Na oferta ' +
          (first ? 'A' : 'B') +
          ((first ? x < a : y < b) ? ', ainda falta peso útil.' : ', teste um pacote a menos.')
        )
      }
    }
    const index = v[0] !== a ? 0 : 1
    return (
      (v[0] === a || v[1] === b ? 'Um dado já confere. ' : '') +
      ((v[index] ?? 0) < (index ? b : a) ? 'Aumente' : 'Reduza') +
      ' o valor de “' +
      scene.visual.controls?.[index]?.label +
      '”.'
    )
  }
  if (c.tier) {
    if (c.mechanic === 'fin_visionario' || c.mechanic === 'fin_realizador') {
      if (c.game === 46)
        return v[0] !== a
          ? 'A liberação vem do contrato. Marque o mês em que o dinheiro entra na conta.'
          : 'A liberação confere. Agora marque o vencimento, mesmo que falte dinheiro nessa data.'
      if (c.game === 8 && v[0] === v[1] && v[0] !== a)
        return 'Confira os dois percentuais anunciados. O desconto se aplica ao preço que já subiu.'
      if (c.game === 5 && v[0] !== a)
        return 'Use o frete informado pela loja A, mesmo que os preços já tenham empatado.'
      if (c.game === 42 && v[0] !== a)
        return 'Confira o CDB pelo seu valor total. O teto só entra depois de somar os créditos elegíveis.'
      if (c.game === 44 && v[0] === a)
        return 'A taxa confere. Conte os meses completos, começando no mês zero.'
      if (c.game === 25 && v[0] !== a)
        return 'Comece pelo crescimento bruto do saldo. Compare o que sobrou com o novo preço da cesta.'
    }
    switch (c.game) {
      case 1: {
        const cash = (second ? 6 : 0) + 18 * x + 6 * y
        if (second && x + y > 3) return 'Foram mais de três vendas. Um jogo vale três gibis.'
        if (cash < (second ? 36 : 30)) return 'O caixa ainda não cobre o livro. Venda mais um item.'
        return second
          ? 'O livro cabe. Ainda falta completar a reserva.'
          : 'O caixa passou do preço. Retire um item e confira a diferença.'
      }
      case 6:
        if (v[0] === a)
          return (v[1] ?? 0) < b
            ? 'A meta ainda não foi atingida. Avance uma rodada.'
            : 'A meta já tinha sido alcançada. Volte uma rodada.'
        break
      case 43:
        return v[0] !== a
          ? 'Confira o prazo da meta antes de ajustar o aporte.'
          : (v[1] ?? 0) < b
            ? 'Falta dinheiro. Aumente o valor por mês.'
            : 'A meta já cabe com um aporte menor. Reduza um passo.'
      case 47:
        return x < 3
          ? 'Ainda faltam gramas. Acrescente um pacote inteiro.'
          : x > 3
            ? 'Há pelo menos um pacote inteiro a mais. Retire um.'
            : 'Observe o frete do pedido. Ele é cobrado só uma vez.'
    }
    const i = v[0] !== a ? 0 : 1
    const prefix =
      v[1 - i] === (i ? a : b) ? 'Um dado já confere. ' : 'Confira os dados da missão. '
    return (
      prefix +
      ((v[i] ?? 0) < (i ? b : a) ? 'Aumente' : 'Reduza') +
      ' o valor de “' +
      scene.visual.controls?.[i]?.label +
      '”.'
    )
  }
  switch (c.game) {
    case 1:
      return 15 * x + 30 * y > (second ? 100 : 90)
        ? 'A compra excede o limite. Retire um item e compare.'
        : !x || !y
          ? 'Inclua pelo menos um cartaz e um kit.'
          : 'Ainda cabe mais um cartaz. Confira o valor livre.'
    case 4:
    case 43: {
      const project = c.game === 43,
        free = project ? (second ? 390 : 450) : second ? 150 : 180
      return x + y > free
        ? 'O plano excede o disponível em R$ ' + (x + y - free) + '. Reduza uma das partes.'
        : project
          ? x < 160
            ? 'Confira o valor mínimo para a meta.'
            : 'O evento precisa de exatamente R$ 150.'
          : x !== 60
            ? 'A verba de material deve ser R$ 60.'
            : 'Confira a sobra após o transporte.'
    }
    case 5:
    case 47: {
      const first = v[0] !== a
      return (
        'Na oferta ' +
        (first ? 'A' : 'B') +
        ((first ? x < a : y < b)
          ? ', a quantidade ainda é insuficiente.'
          : ', retire um pacote e confira se a meta continua atendida.')
      )
    }
    case 6: {
      const gap = (second ? 120 : 60) + x * y - 420
      return y !== (second ? 3 : 4)
        ? 'O prazo do plano é de ' + (second ? 3 : 4) + ' meses.'
        : (gap < 0 ? 'Faltam R$ ' : 'Sobram R$ ') + Math.abs(gap) + '. Ajuste o aporte mensal.'
    }
    case 9:
      return second && y !== 4
        ? 'Mantenha o prazo em quatro meses.'
        : !second && x !== 2
          ? 'Mantenha a taxa em 2% ao mês.'
          : ((second ? 600 : 500) * x * y) / 100 < (second ? 72 : 30)
            ? 'O juro acumulado ainda está abaixo do alvo.'
            : 'O juro acumulado passou do alvo.'
    case 10:
      return x < a
        ? 'Veja como o juro cresce no próximo mês.'
        : 'Volte um mês. Confira quando a condição foi atendida pela primeira vez.'
    case 12:
    case 25:
      return (v[0] ?? 0) < a
        ? 'O saldo líquido ainda precisa aumentar.'
        : 'Reduza o aumento até encontrar o menor valor pedido.'
    case 40:
      return x < a
        ? 'A distribuição total ainda não cobre o valor pedido. Observe o resultado das cotas juntas.'
        : 'O ganho ultrapassou o pedido. Reduza a distribuição por cota.'
    case 42:
      return (v[0] ?? 0) < a
        ? 'Ainda há cobertura livre. Aumente o segundo valor.'
        : 'Parte fica fora do limite. Reduza o segundo valor.'
    case 44:
      return x < a
        ? 'Avance no tempo e observe os saldos.'
        : 'Você passou do período. Volte na tabela.'
    case 46:
      return (v[0] ?? 0) > a
        ? 'O recurso chega após o uso. Encurte a carência.'
        : 'Ainda dá para ampliar a carência e chegar a tempo.'
    default:
      return scene.h
  }
}
