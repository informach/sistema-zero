import {
  type InventorConfig,
  type InventorPlay,
  type InventorSolution,
  inventorGames,
  inventorIntermediateGames,
  inventorScene,
} from './inventor-financas'

// Somente o avaliador recebe a solução da revisão da tentativa.
export function orientarInventor(c: InventorConfig, p: InventorPlay, s: InventorSolution) {
  const scene = inventorScene(c)
  const { kind, h } = scene,
    v = p.values,
    [x = 0, y = 0] = v,
    target = s.accepted[0] ?? [],
    [a = 0, b = 0] = target
  const i = v.findIndex((k, j) => k !== target[j])
  const total = (values: readonly number[]) => values.reduce((acc, t) => acc + t, 0)
  if (c.tier) {
    switch (kind) {
      case 'trade':
        return x === 2
          ? 'Faltou R$ 1. Desfaça a venda e compare as propostas.'
          : x
            ? 'O dinheiro entrou. Falta comprar a bola.'
            : 'Quem quer a pipa? Experimente vender à banca.'
      case 'basket':
        return v[3]
          ? 'O cupom já venceu. Retire o desconto.'
          : v[2] !== target[2]
            ? target[2]
              ? 'Inclua o compromisso com a assinatura.'
              : 'B já tem sua própria coluna. Retire B da soma de A.'
            : !x || !y
              ? 'Junte etiqueta e entrega em A.'
              : 'Compare os totais dos dois pedidos e marque o menor.'
      case 'weeks':
        return x < a
          ? 'Compare o saldo com a meta. Ainda falta dinheiro.'
          : 'Volte uma semana. A meta já era possível?'
      case 'fraction':
        return total(v) > 2
          ? 'Você passou de 50%. Retire uma parte.'
          : 'Compare a seleção com 50% da barra.'
      case 'bill':
        return x > a
          ? 'Retire as parcelas que passaram do contrato.'
          : 'Ainda falta uma parte do compromisso.'
      case 'test':
        return !x
          ? 'Arraste o controle ou toque no sinal de mais.'
          : (x < a ? 'Ainda falta. ' : 'Você passou do ponto. ') + h
      case 'time':
        return v.some((k, i) => k && !target[i])
          ? 'Um plano marcado libera depois da data de uso.'
          : 'Confira se falta um plano que já liberou.'
      case 'growth':
        return c.round === 2 && (y & (y - 1)) === 0
          ? 'Teste outra base antes de decidir.'
          : (inventorIntermediateGames[c.game - 1]?.rounds[2]?.h ?? h)
      case 'discount':
        return !x
          ? 'Faça a primeira mudança.'
          : y < 0
            ? 'Escolha uma base.'
            : 'A etiqueta já mudou. O desconto usa a nova etiqueta.'
      case 'result':
        return x !== 3
          ? 'Falta abrir um preço.'
          : 'div' in scene.visual && y === b - (scene.visual.div ?? 0)
            ? 'Você considerou só a venda. Inclua a distribuição.'
            : 'Compare o total recebido em A com o valor de compra.'
      case 'review':
        if (total(v) === 2) return 'Reveja a frase destacada. ' + h
    }
  }
  switch (kind) {
    case 'kit':
      if (x + y !== 1) return 'A cesta precisa de um motor. Confira quantos você colocou.'
      if (total(v) === 1) return 'O motor já está na cesta. Acrescente uma luz e confira a reserva.'
      return total(v) !== 2
        ? 'Use apenas uma das duas luzes no robô.'
        : 'As peças cabem nos R$ 35, mas sobra menos que R$ 5. Troque uma delas.'
    case 'measure':
      return x + 2 * y === 9
        ? 'O total está certo. Troque duas de cinco por uma de dez.'
        : x + 2 * y < 9
          ? 'Ainda falta dinheiro. Experimente outra nota.'
          : 'Você passou do valor da troca. Retire uma nota e compare.'
    case 'compare':
      return v.includes(-1)
        ? 'Complete os dois quadros.'
        : (x === a ? 'Revise o segundo cálculo. ' : 'Revise o primeiro cálculo. ') + h
    case 'payPix':
      return x < a
        ? 'A loja ainda recebeu menos de R$ 18.'
        : 'O pedido custa menos. Devolva parte do valor.'
    case 'link': {
      const empty = v.indexOf(-1)
      if (empty >= 0)
        return 'Falta o bilhete ' + (empty + 1) + '. Toque na ficha e depois no bilhete.'
      const row = 'rows' in scene ? scene.rows?.[v[i] ?? -1] : undefined
      return row ? 'Reveja o bilhete ' + (i + 1) + '. ' + row[1] + '. ' + row[2] + '.' : h
    }
    case 'review':
      return total(v) === 2
        ? 'Você marcou uma suposição. Compare as frases com o caso.'
        : c.round === 3
          ? 'Escolha exatamente duas afirmações. Toque de novo para retirar.'
          : 'Marque duas frases. Para retirar, toque de novo.'
    case 'inspect':
      return x < 3
        ? 'Abra os dois cartões para comparar as pistas.'
        : y < 0
          ? 'Escolha um dos cartões.'
          : h
    case 'ledger': {
      const k = v.findIndex((on, j) => on && !target[j])
      const row = 'arr' in scene.visual ? scene.visual.arr?.[k] : undefined
      return row ? 'Confira se “' + row[1] + '” deve entrar na conta.' : h
    }
    case 'shop':
      return i < 2
        ? 'Na loja ' +
            (i ? 'B' : 'A') +
            ((v[i] ?? 0) < (target[i] ?? 0) ? ' falta produto.' : ' dá para tirar um pacote.')
        : 'Compare os totais com a entrega e marque uma loja.'
    case 'weeks':
      return x < a
        ? 'Ainda falta R$ ' + (a - x) * (c.round === 1 ? 40 : 35) + '. Avance uma semana.'
        : 'Você já podia pagar antes. Volte uma semana.'
    case 'fraction':
      return total(v) < total(target)
        ? 'Ainda falta uma parte ou mais.'
        : 'Você marcou além do pedido. Retire uma parte.'
    case 'discount':
      return !x
        ? 'Faça a primeira mudança.'
        : y < 0
          ? 'Escolha uma base.'
          : 'A etiqueta já mudou. Procure o preço atualizado.'
    case 'test':
      return x === 0 ? 'Use o sinal de mais ou deslize o controle para testar.' : h
    case 'growth':
      return c.round === 2 && (y & (y - 1)) === 0
        ? 'Teste outra base antes de decidir.'
        : (inventorGames[c.game - 1]?.rounds[2]?.h ?? h)
    case 'bill':
      return x < a ? 'Ainda faltam parcelas no calendário.' : 'Há parcelas além do contrato.'
    case 'power':
      return x > a ? 'O custo passou do limite. Retire um livro.' : 'Ainda cabe outro livro.'
    case 'pair':
      return v.includes(-1)
        ? 'Falta uma escolha.'
        : (x === a ? 'Reveja a segunda linha. ' : 'Reveja a primeira linha. ') + h
    case 'result':
      return x !== 3
        ? 'Abra os dois finais.'
        : (y < b ? 'Aumente' : 'Diminua') + ' o resultado. Confira o sinal dos custos.'
    case 'rent':
      return total(v.slice(0, 3)) === 2
        ? 'Compare a renda atual com os R$ 30 iniciais.'
        : 'Mantenha duas salas ocupadas e uma vazia.'
    case 'race':
      return x < a ? 'Avance até o terceiro mês.' : 'Volte ao mês 2 e confira o saldo composto.'
    case 'time':
      return c.round === 2 && x
        ? 'A só libera depois da data de uso.'
        : 'Veja se algum plano que chega a tempo ficou de fora.'
    default:
      return h
  }
}
