import { type VilaCena, type VilaLugar, vilaPrecisa } from './vila-recados'

/**
 * O que dizer de cada resposta errada da Vila (24/12/2026): só o engano, com os números da mesa.
 * Compara a resposta marcada com as contas que a criança costuma confundir. Só o servidor importa
 * este arquivo (`evaluate.ts`): ele conhece a resposta certa.
 */
type Caso = readonly [valor: number, recado: string]
const AB = ['A', 'B'] as const
const LETRA = { basico: 'b', intermediario: 'i', avancado: 'a' } as const
const moedas = (n: number) => `${n} ${n === 1 ? 'moeda' : 'moedas'}`

/** Respostas em palavras, ou em que o número não segue a regra da mesa: rodada, resposta e recado. */
const ESPECIAIS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'b25.3': {
    'Enviar a senha':
      'Pare! Senha é segredo. Não envie para ninguém. Chame um adulto de confiança.',
    'Clicar logo': 'Pressa é sinal de golpe. Não clique. Chame um adulto de confiança.',
  },
  'b44.1': { Sim: 'No caminho A, o preço caiu de 5 para 4.' },
  'i1.1': {
    Nada: 'Léo trocou a maçã por uma das ofertas. Veja o que ficou na mão dele.',
    Pão: 'Léo não quis o pão. Ele queria suco.',
  },
  'i5.1': {
    '3': 'Faltou juntar a entrega de A, que custa 1.',
    '1': 'Esse é o preço da entrega. A pergunta é a diferença entre A e B.',
  },
  'i5.2': {
    '3': 'Faltou juntar a entrega de A, que custa 1.',
    '1': 'Esse é o preço da entrega. A pergunta é a diferença entre A e B.',
  },
  'i6.3': {
    '0': 'Com duas semanas, o cofre ainda não chega a 10.',
    '4': 'Esse é o tanto que entrou em duas semanas. A pergunta é quanto falta.',
  },
  'i7.3': {
    '5': 'Essa é a metade de hoje. A pergunta é quanto ela ganhou.',
    '2': 'Chegaram 2 fichas, mas elas foram divididas entre os dois potes.',
  },
  'i8.1': {
    '10': 'Esse é o preço do começo. A pergunta é quanto cada etiqueta mudou.',
    '8': 'Esse é o preço do meio. A pergunta é quanto cada etiqueta mudou.',
  },
  'i8.3': {
    'Sim, ficou 8': 'O preço caiu 4 e subiu só 2. Ele não voltou ao começo.',
    'Caiu para 2': 'O 2 é o tanto que o preço subiu. Veja em quanto ele parou.',
  },
  'i9.1': {
    'O número da rodada': 'A rodada mudou: primeiro a 1, depois a 2.',
    'O saldo': 'O saldo mudou: 10, depois 11, depois 12.',
  },
  'i9.2': {
    '11': 'Esse é o total no fim. A pergunta é só o que entrou.',
    '5': 'Esse é o tanto do começo. A pergunta é só o que entrou depois.',
  },
  'i9.3': {
    '22': 'Essa trilha não dobra. Ela ganha 1 em cada rodada.',
    '11': 'O 11 é o último saldo. A pergunta é sobre a rodada seguinte.',
  },
  'i10.1': {
    '4': 'Esse é o verde depois da primeira rodada. Falta a segunda.',
    '6': 'Esse é o total do azul. A pergunta é sobre o verde.',
  },
  'i10.2': {
    '8': 'Esse é o total do verde. A pergunta é só sobre o que entrou.',
    '4': 'Esse é o ganho do verde. Falta comparar com o do azul.',
  },
  'i10.3': {
    'Somou 3 a 6': 'Somar 3 é a regra do azul. A regra do verde é outra.',
    'Dobrou 3 uma vez': 'Dobrar 3 uma vez dá 6. O verde passou de 6.',
  },
  'i12.1': {
    '5': 'Esses são os pães de antes. A pergunta é quantos a menos.',
    '2': 'Esses são os pães de agora. A pergunta é quantos a menos.',
  },
  'i12.3': {
    Agora: 'Agora há mais moedas, mas cada pão custa 3. Conte os pães.',
    Empate: 'Antes cabiam 5 pães. Agora cabem 4.',
  },
  'i23.1': {
    'Só cair': 'Olhe também o caminho B: ele foi de 5 para 6.',
    'Só subir': 'Olhe também o caminho A: ele foi de 5 para 4.',
  },
  'i23.2': {
    A: 'Em A, o preço foi de 5 para 7. Isso é ganho.',
    Ambos: 'Em A, o preço foi de 5 para 7. Isso é ganho.',
  },
  'i23.3': {
    Sim: 'No caminho B, o preço caiu de 5 para 4.',
    'Só amanhã': 'Ninguém sabe o preço de amanhã. No caminho B, ele caiu.',
  },
  'i25.1': {
    '4': 'Esse é só o preço do anúncio. Faltam a entrega e a assinatura.',
    '6': 'Faltou juntar a assinatura do mês, que custa 1.',
  },
  'i25.2': {
    Empate: 'Em A, a assinatura se repete por 3 meses. O total passa de 8.',
    A: 'O anúncio de A parece barato, mas a assinatura se repete por 3 meses.',
  },
  'i25.3': {
    Empate: 'Em A, a assinatura se repete por 3 meses. O total passa de 9.',
    A: 'O anúncio de A parece barato, mas a assinatura se repete por 3 meses.',
  },
  'i26.1': {
    '10': 'Esse é o total do cofre. Ele junta o começo e os juros.',
    '8': 'Esse é o tanto do começo. A pergunta é só sobre os juros.',
  },
  'i26.2': {
    '2': 'Esses são só os juros. Falta juntar o começo.',
    '8': 'Esse é o tanto do começo. Falta juntar os juros.',
  },
  'i26.3': {
    '13': 'Esse é o total do cofre. Ele junta o começo e os juros.',
    '10': 'Esse é o tanto do começo. A pergunta é só sobre os juros.',
  },
  'i38.1': {
    '5': 'Essa é só a venda. Falta juntar a distribuição.',
    '1': 'Essa é a diferença para o preço pago. A pergunta é tudo o que entrou.',
  },
  'i38.2': {
    'Perda de 1': 'Você olhou só a venda. Falta juntar a distribuição de 1.',
    'Ganho de 1': 'A distribuição foi de 1, mas a venda deu menos do que Lia pagou.',
  },
  'i38.3': {
    'Ganho de 9': 'O 9 é tudo o que Lia recebeu. Ela tinha pago 8.',
    'Perda de 2': 'Você olhou só a venda. Falta juntar a distribuição de 3.',
  },
  'i40.1': {
    Iguais: 'Na primeira vez entrou o mesmo tanto. Olhe a segunda vez.',
    Azul: 'O azul ganha sempre 2. Olhe quanto o verde ganhou na segunda vez.',
  },
  'i40.2': {
    '6': 'As duas trilhas tinham 6 depois da primeira vez. Olhe o fim.',
    '12': 'Esse é o total do verde. Falta comparar com o do azul.',
  },
  'i40.3': {
    '2': 'As duas trilhas começaram com 2. Olhe o fim.',
    '4': 'As duas trilhas tinham 4 depois da primeira vez. Olhe o fim.',
  },
  'i44.1': {
    'Os dois': 'O caminho A foi de 5 para 4. Ele terminou abaixo.',
    A: 'O caminho A foi de 5 para 4. Ele terminou abaixo.',
  },
  'i44.2': {
    Empate: 'Uma mudança foi de 6 para 3. A outra foi de 6 para 7. Os tamanhos são diferentes.',
    'Alta de 1': 'A alta foi de 6 para 7. Compare com a queda, que foi de 6 para 3.',
  },
  'i44.3': {
    'Após uma alta': 'Depois da alta ainda pode vir queda. O caminho B foi de 6 para 3.',
    Sempre: 'No caminho B, o preço caiu de 6 para 3.',
  },
  'a1.3': {
    'Só o valor': 'O valor é 10 antes e 10 depois.',
    'Os dois': 'O valor é 10 antes e 10 depois. Ele não mudou.',
  },
  'a4.1': {
    '4': 'Essa é a reserva. A pergunta é quanto falta para a compra.',
    Nada: 'Depois da reserva sobram 5. A compra custa 6.',
  },
  'a4.2': {
    '10': 'Esse é o total da carteira. Uma parte já tem destino.',
    '6': 'Esse é o preço da compra. A pergunta é quanto está livre.',
  },
  'a4.3': {
    'Falta 1': 'Tirando a reserva de 4, ficam 6. A compra custa 6.',
    'Sobram 2': 'Tirando a reserva de 4, ficam 6. A compra custa 6.',
  },
  'a5.2': {
    '12': 'Esse é o preço de duas maçãs soltas. O pedido é de uma só.',
    '11': 'Esse é o preço do pacote com duas. O pedido é de uma só.',
  },
  'a8.2': {
    Nada: 'O preço caiu 2 e subiu só 1. Ele ainda não voltou a 10.',
    '2': 'Esse foi o desconto. Depois dele, o preço subiu 1.',
  },
  'a8.3': {
    '4': 'Esse é o aumento inteiro. Antes dele, o preço tinha caído 2.',
    '6': 'Você juntou as duas etiquetas. Uma tira e a outra põe.',
  },
  'a9.1': {
    'O saldo': 'O saldo mudou: 3, depois 5, depois 7.',
    'O total de 3': 'O 3 é só o começo. Depois o total cresceu.',
  },
  'a9.3': {
    'O começo': 'O 5 é o lugar de onde a trilha saiu. Olhe o que entrou em cada vez.',
    'O saldo final': 'O saldo mudou: 5, depois 8, depois 11.',
  },
  'a10.1': {
    '12': 'Esse é o total da verde no fim. A pergunta é quanto entrou.',
    '3': 'Esse é o ganho do primeiro salto. Olhe o segundo.',
  },
  'a10.2': {
    Azul: 'A azul soma 1 por vez: 1, 2, 3.',
    'As duas': 'A azul soma 1 por vez: 1, 2, 3.',
  },
  'a10.3': {
    Azul: 'A azul soma 1 por vez: 2, 3, 4.',
    Nenhuma: 'Conte de novo as fichas no fim de cada trilha.',
  },
  'a11.1': {
    Parcelas: 'As duas parcelas de 4 somam 8. À vista custa 7.',
    Empate: 'As duas parcelas de 4 somam 8. À vista custa 7.',
  },
  'a11.2': {
    Nada: 'Pagando 7, ficam só 3 moedas. Lia quer guardar 4.',
    '2 moedas': 'Pagando 7, ficam 3 moedas. Lia quer guardar 4.',
  },
  'a11.3': {
    'Faltam 4': 'O 4 é a reserva. Tirando a reserva, ficam 7 moedas.',
    'Falta 1': 'Tirando a reserva de 4, ficam 7 moedas. A compra custa 7.',
  },
  'a12.2': {
    '5': 'Esses são os pães de antes. A pergunta é quantos a menos.',
    '2': 'Esses são os pães de agora. A pergunta é quantos a menos.',
  },
  'a14.1': {
    Diminuiu: 'Foram 4 pães antes e 4 pães depois.',
    Aumentou: 'Foram 4 pães antes e 4 pães depois. O que subiu foi outra coisa.',
  },
  'a14.2': {
    'Preço maior': 'Cada pão custa 2 nas duas fornadas.',
    'Menos pães': 'Foram 4 pães antes e 6 depois.',
  },
  'a14.3': {
    'Só a quantidade': 'O preço também mudou: foi de 2 para 3.',
    'Só o preço': 'A quantidade também mudou: foi de 4 para 5 pães.',
  },
  'a23.2': {
    'Caminho B': 'No caminho B, Lia vende por 4 o que custou 5.',
    'Nos dois': 'No caminho B, Lia vende por 4 o que custou 5.',
  },
  'a23.3': {
    'Sim, sempre': 'No caminho A, o preço caiu de 5 para 3.',
    'Só por ser sócio': 'Lia é sócia e, no caminho A, o preço caiu de 5 para 3.',
  },
  'a29.1': {
    '6': 'Esse é o saldo do fim. Ele junta o começo e o depósito.',
    '2': 'Essas 2 moedas são o depósito. Foi Lia quem pôs.',
  },
  'a29.2': {
    '3': 'Entraram 3 moedas, mas 2 delas foram o depósito de Lia.',
    '7': 'Esse é o saldo do fim. Ele junta o começo e as entradas.',
  },
  'a29.3': {
    'Ganhou 1': 'O saldo foi de 4 para 7 por causa do depósito de 3.',
    'Ganhou 3': 'As 3 moedas foram o depósito. Foi Lia quem pôs.',
  },
  'a40.1': {
    Azul: 'A azul soma 2 por vez: 2, 4, 6.',
    Empate: 'As duas passam pelo 4 na primeira vez. Olhe a segunda.',
  },
  'a40.2': {
    '12': 'Esse é o fim da verde. A pergunta é sobre a azul.',
    '6': 'Esse é o ponto da azul depois da primeira vez. Falta a segunda.',
  },
  'a40.3': {
    'Ficaram iguais': 'Uma trilha soma 3 e a outra dobra. Compare os dois fins.',
    'Só no fim': 'No fim, a azul tem 10 e a verde tem 16.',
  },
  'a41.3': {
    Igual: 'Agora cabem 8 pães. Compare com 10.',
    '2 a mais': 'Agora cabem 8 pães. Compare com 10.',
  },
  'a43.2': {
    '16': 'A entrega é cobrada uma vez só, mesmo com dois pacotes.',
    '12': 'Esses são só os dois pacotes. Falta a entrega.',
  },
  'a44.1': {
    Empata: 'Lia pagou 5 e vendeu por 4. Os valores são diferentes.',
    'Ganha 1': 'Lia pagou 5 e vendeu por 4. Voltou menos do que ela pagou.',
  },
  'a44.2': {
    'Ganha 7': 'O 7 é o preço da venda. Lia tinha pago 6.',
    'Perde 3': 'Essa é a queda do caminho A. A pergunta é sobre vender por 7.',
  },
  'a44.3': {
    'Ganho certo': 'No caminho B, o preço caiu de 6 para 3.',
    'Preço igual': 'O caminho A foi para 7 e o B foi para 3.',
  },
}

function caixa(cena: VilaCena, lugar: VilaLugar, marcou: string): string {
  const [prazo = 0, diaA = 0, diaB = 0, temA = 0, temB = 0] = cena.p
  const precisa = vilaPrecisa(cena, lugar)
  const dias = [diaA, diaB]
  const tem = [temA, temB]
  const problema = (i: 0 | 1) =>
    (dias[i] ?? 0) > prazo
      ? `A caixa ${AB[i]} só abre no dia ${dias[i]}. O prazo é o dia ${prazo}.`
      : (tem[i] ?? 0) < precisa
        ? `A caixa ${AB[i]} tem ${moedas(tem[i] ?? 0)}. É preciso ter ${precisa}.`
        : ''
  const soA = /(^|Só )A$/.test(marcou)
  const soB = /(^|Só )B$/.test(marcou)
  if (soA || soB) {
    const i = soA ? 0 : 1
    const outra = soA ? 1 : 0
    return (
      problema(i) ||
      (lugar.tier === 'basico' && lugar.game === 16
        ? `A caixa ${AB[i]} dá ${tem[i]} fichas. Olhe quantas dá a outra.`
        : `A caixa ${AB[i]} serve. Olhe também a caixa ${AB[outra]}: ela abre no dia ${dias[outra]}.`)
    )
  }
  if (marcou === 'Empate')
    return problema(0) || problema(1) || `A caixa A dá ${temA} fichas e a B dá ${temB}.`
  if (marcou === 'Uma') return `A caixa B abre no dia ${diaB}. Abrir no próprio dia também vale.`
  if (/Nenhuma/.test(marcou))
    return precisa
      ? 'Uma das caixas serve. Confira o dia e as moedas de cada uma.'
      : `A caixa A abre no dia ${diaA}. O prazo é o dia ${prazo}.`
  return problema(0) || problema(1)
}

function numero(cena: VilaCena, lugar: VilaLugar, marcou: number, certo: number): string {
  const [x = 0, y = 0, z = 0] = cena.p
  const basico = lugar.tier === 'basico'
  const passou = marcou > certo
  const diz = (casos: readonly Caso[], resto: string) =>
    casos.find(([n]) => n === marcou)?.[1] ?? resto
  switch (cena.mode) {
    case 'bag':
      return lugar.round === 3
        ? 'Esse não é o preço da dupla. Confira as duas etiquetas que estão na cesta.'
        : passou
          ? `Conte só as moedas que ainda estão na carteira.`
          : `Você tirou moeda a mais. A maçã custa ${z}.`
    case 'change':
      return diz(
        [
          [y, 'Esse é o preço do suco. O troco é o que volta para Lia.'],
          [x, 'Esse é o valor da nota de Lia. O troco é só o que volta.'],
        ],
        '',
      )
    case 'pix':
      if (lugar.round === 1) return `Da conta de Lia saíram ${z} moedas. Conte só as que ficaram.`
      if (lugar.round === 2)
        return diz(
          [
            [x - z, 'Esse é o tanto que ficou com Lia. A pergunta é sobre a padaria.'],
            [z, `Esse é o valor do Pix. A padaria já tinha ${moedas(y)}.`],
          ],
          '',
        )
      return diz(
        [
          [x, 'Essa era só a conta de Lia no começo. Falta juntar a da padaria.'],
          [x + z, 'O Pix não é dinheiro novo. Ele só mudou de conta.'],
        ],
        'Esse não é o total das duas contas. Conte as duas fileiras de moedas.',
      )
    case 'cash':
      return diz(
        [
          [x + y, `Falta tirar os copos, que custam ${z}.`],
          [y, 'Esse é o valor da venda. A pergunta é quanto ficou no caixa.'],
          [z, 'Esse é o preço dos copos. A pergunta é quanto ficou no caixa.'],
          [x, 'Esse é o tanto do começo. Depois dinheiro entrou e saiu.'],
        ],
        `Ficou dinheiro a mais nessa conta. Os copos tiram ${z}.`,
      )
    case 'ledger':
      return diz(
        [
          [x + y, 'Esse é o saldo do meio. Ainda falta um movimento.'],
          [x - y + z, 'Os copos tiram dinheiro do caixa. O sinal deles é de menos.'],
          [
            x + y - z,
            z < 0 ? 'A entrega tira dinheiro do caixa.' : 'A última moeda entrou no caixa.',
          ],
        ],
        '',
      )
    case 'goal': {
      if (lugar.game === 6 && basico && lugar.round === 1)
        return `A bicicleta custa ${y} e já havia ${x}. Conte só o que faltava.`
      return diz(
        [
          [y - x, 'Esse é o tanto de moedas que faltava. A pergunta é quantas semanas.'],
          [z, 'Esse é o depósito de uma semana. A pergunta é quantas semanas.'],
        ],
        passou
          ? `Conte só os depósitos. As ${x} moedas do começo não são uma semana.`
          : `Com ${marcou} ${marcou === 1 ? 'semana' : 'semanas'}, o cofre ainda não chega a ${y}.`,
      )
    }
    case 'half':
      return marcou === x
        ? 'Esse é o total. Metade é uma de duas partes iguais.'
        : `Com ${marcou} em um pote, o outro fica com ${x - marcou}. As partes não são iguais.`
    case 'discount':
      if (cena.p.length === 2) {
        const mudou = Math.abs(marcou - x)
        return `Você ${y < 0 ? 'tirou' : 'juntou'} ${mudou}. A etiqueta ${y < 0 ? 'tira' : 'junta'} ${Math.abs(y)}.`
      }
      return diz(
        [
          [x + y, 'Esse é o preço depois da primeira etiqueta. Falta a segunda.'],
          [x, 'Esse é o preço do começo. As etiquetas mudaram esse valor.'],
          [x + z, `Faltou a primeira etiqueta, que tira ${Math.abs(y)}.`],
        ],
        `A primeira etiqueta tira ${Math.abs(y)}. A segunda junta ${z}. Confira as duas.`,
      )
    case 'grow': {
      if (lugar.game === 40)
        return lugar.round === 3
          ? 'Compare os dois fins: 8 fichas no azul e 16 no verde.'
          : 'Olhe quantas fichas o verde já tinha antes da segunda rodada.'
      const entra = basico ? x : z
      if (lugar.game === 10)
        return passou
          ? 'Passou. O verde dobra o que já tem, uma vez em cada rodada.'
          : 'Ainda falta. O verde dobra o que já tem, uma vez em cada rodada.'
      return diz(
        [
          [entra * y, `Falta contar as ${x} fichas do começo.`],
          [x + entra, 'Esse é o total depois da primeira vez. Falta a segunda.'],
        ],
        passou
          ? `Passou. Entram ${entra} em cada rodada, e foram ${y} rodadas.`
          : `Ainda falta. Entram ${entra} em cada rodada, e foram ${y} rodadas.`,
      )
    }
    case 'parts': {
      const total = y * z
      if (certo === total)
        return marcou === x
          ? 'Esse é o preço à vista. A pergunta é sobre as parcelas.'
          : `São ${y} parcelas de ${z}. Some todas.`
      return diz(
        [
          [total, `Esse é o total das parcelas. Falta comparar com ${x}.`],
          [x, `Esse é o preço à vista. A pergunta é a diferença.`],
          [0, `As parcelas somam ${total}. À vista custa ${x}. Não é igual.`],
          [z, 'Esse é o valor de uma parcela. A pergunta é a diferença.'],
          [y, 'Esse é o número de parcelas. A pergunta é a diferença.'],
        ],
        `As parcelas somam ${total}. À vista custa ${x}. Compare os dois.`,
      )
    }
    case 'offer':
      return lugar.round === 1
        ? `O preço é ${x} e a entrega custa ${y}. Junte os dois.`
        : `São ${x} moedas por mês, durante ${z} meses.`
    case 'read':
      return diz(
        lugar.round === 1
          ? [
              [y, 'Essas são as moedas que saíram. A pergunta é quanto ficou.'],
              [x, 'Esse é o tanto do começo. Depois Lia gastou uma parte.'],
            ]
          : lugar.round === 2
            ? [
                [x, 'Esse é o tanto do começo. A pergunta é quanto saiu.'],
                [x - y, 'Esse é o tanto que ficou. A pergunta é quanto saiu.'],
              ]
            : [
                [y, 'Esse é só o gasto. Antes de gastar, Lia tinha mais.'],
                [x - y, 'Esse é o tanto que ficou. Antes de gastar, Lia tinha mais.'],
              ],
        '',
      )
    case 'split': {
      const separadas = x - certo
      return diz(
        lugar.round === 3
          ? [[separadas, 'Essas são as que você separou. A pergunta é quantas ficaram livres.']]
          : [
              [separadas, 'Essas são as que você separou. A pergunta é quantas ficaram livres.'],
              [z, 'Essa é a parte da meta. A pergunta é quantas ficaram livres.'],
              [y, 'Essa é a parte do almoço. A pergunta é quantas ficaram livres.'],
            ],
        `Das ${x} moedas, ${separadas} já têm destino. Conte só as que ficaram na carteira.`,
      )
    }
    case 'power': {
      const antes = Math.floor(x / y)
      const depois = Math.floor(z / (cena.p[3] || 1))
      return diz(
        [
          [antes, 'Esses são os pães de antes. A pergunta é a diferença.'],
          [depois, 'Esses são os pães de depois. A pergunta é a diferença.'],
          [z - x, `São ${z - x} moedas a mais. A pergunta é quantos pães a mais.`],
        ],
        `Antes cabiam ${antes} pães. Depois cabem ${depois}.`,
      )
    }
    case 'path':
      return marcou === z
        ? `O ${z} é o preço final em B. Compare com o começo.`
        : `Em B, o preço foi de ${x} para ${z}. Conte quantas moedas caíram.`
    default:
      return ''
  }
}

function palavra(cena: VilaCena, lugar: VilaLugar, marcou: string): string {
  const [x = 0, y = 0, z = 0, l = 0] = cena.p
  switch (cena.mode) {
    case 'unit': {
      if (marcou === 'Empate') return 'Uma maçã de A e uma maçã de B não custam o mesmo.'
      const [leva, custa] = marcou === 'A' ? [x, y] : [z, l]
      return `O pacote ${marcou} custa ${custa} e leva ${leva} ${leva === 1 ? 'maçã' : 'maçãs'}. Olhe uma maçã só.`
    }
    case 'price':
      return `A cesta custava ${x + y} antes e custa ${z + l} depois.`
    case 'power':
      return `Antes cabiam ${Math.floor(x / y)} pães. Depois cabem ${Math.floor(z / l)}.`
    case 'pack': {
      const [pacote, avulsa] = lugar.tier === 'avancado' ? [z, l] : [6, 4]
      return `Em A, o pedido custa ${Math.ceil(x / 2) * pacote + y}. Em B, custa ${x * avulsa}.`
    }
    case 'income':
      return `Lia pagou ${x} e recebeu ${y + z}, juntando as duas entradas.`
    case 'path': {
      // A rodada pede o caminho da queda: o outro subiu.
      const subiu = y > x ? 0 : 1
      return `No caminho ${AB[subiu]}, o preço subiu de ${x} para ${cena.p[subiu + 1]}.`
    }
    case 'notes': {
      const [antes = 0, depois = 0] = (cena.notes ?? []).map((n) => n.reduce((s, k) => s + k, 0))
      return `As notas de antes somam ${antes}. A de depois vale ${depois}.`
    }
    case 'kit':
      return y
        ? `Separados, o livro e o lápis custam ${x + y}. O kit custa ${z}.`
        : `O livro sozinho custa ${x}. O kit custa ${z}.`
    case 'halves':
      return `Metade de ${x} é ${x / 2}. Metade de ${y} é ${y / 2}.`
    case 'freight':
      return `Em A, junte a entrega: ${x} mais ${y}. Em B são ${z + l}.`
    default:
      return ''
  }
}

/** O recado da resposta marcada. Vazio nas rodadas de placas e de ler: ali vale a dica da rodada. */
export function vilaEngano(cena: VilaCena, lugar: VilaLugar, marcou: string, certo: string) {
  if (marcou === certo) return ''
  const pronto =
    ESPECIAIS[`${LETRA[lugar.tier]}${lugar.game}.${lugar.round}`]?.[marcou] ??
    (cena.mode === 'time' ? caixa(cena, lugar, marcou) : undefined)
  if (pronto !== undefined) return pronto
  const [m, c] = [Number(marcou), Number(certo)]
  return Number.isNaN(m) || Number.isNaN(c)
    ? palavra(cena, lugar, marcou)
    : numero(cena, lugar, m, c)
}
