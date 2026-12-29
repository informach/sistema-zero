// A situação própria (15 a 17 anos) de cada laboratório do Visionário, com os números já na escala do jogo
// (ESCALA_DOS_LABORATORIOS; nos jogos de SEM_ESCALA, os números do Arquiteto). Chave: "jogo.rodada".
// `cena` troca campos da rodada ("proof.1" = um item da lista); `gabarito`, campos do gabarito.
// Além do enunciado, as contas escritas sem R$ (b #12.2, a #25.2) e as falas com o valor por extenso
// (b #44) acompanham a escala. Lido por jogos_laboratorios_20261222.ts.
import type { NivelDoVisionario } from '../../../../../packages/core/src/activity-games/visionario-laboratorios'

type Texto = { cena?: Record<string, unknown>; gabarito?: Record<string, unknown> }

export const TEXTOS_DOS_LABORATORIOS: Record<NivelDoVisionario, Record<string, Texto>> = {
  basico: {
    '1.1': {
      cena: {
        q: 'O grêmio tem R$ 180 para divulgar o festival de bandas. Um cartaz A3 custa R$ 30 e um kit de adesivos custa R$ 60.',
      },
    },
    '1.2': {
      cena: {
        q: 'O festival de bandas tem R$ 240 em caixa. O grêmio precisa reservar R$ 40 para o transporte do equipamento.',
      },
    },
    '4.1': {
      cena: {
        q: 'O mês do cineclube da escola abriu com R$ 200. Entraram R$ 1.200 de ingressos e saíram R$ 500 com o aluguel do projetor.',
      },
    },
    '4.2': {
      cena: {
        q: 'O mês do cineclube abriu com R$ 200. Entraram R$ 1.200 de ingressos e saíram R$ 500 com o projetor. Uma conta extra levou R$ 150.',
      },
    },
    '5.1': {
      cena: {
        q: 'Para o cursinho, a caixa A tem 6 canetas marca-texto por R$ 36 e a caixa B, 10 por R$ 50. Compare compras separadas.',
      },
    },
    '5.2': {
      cena: {
        q: 'A turma do cursinho cresceu. A caixa A tem 6 canetas marca-texto por R$ 36 e a caixa B, 10 por R$ 50. Compare compras separadas.',
      },
    },
    '6.1': {
      cena: {
        q: 'A viagem de formatura custa R$ 2.100 e você já guardou R$ 300 do estágio. Sem juros ou retiradas.',
      },
    },
    '6.2': {
      cena: {
        q: 'A viagem de formatura custa R$ 2.100 e você já guardou R$ 600 do estágio. Sem juros ou retiradas.',
      },
    },
    '7.1': {
      cena: {
        q: 'A divulgação da feira de profissões pode usar até um quarto da verba de R$ 1.600 do grêmio.',
      },
    },
    '7.2': {
      cena: {
        q: 'A divulgação da feira de profissões pode usar até um quarto da nova verba de R$ 2.400 do grêmio.',
      },
    },
    '8.1': {
      cena: {
        q: 'O ingresso do show custa R$ 400. Ele entra em promoção e, depois, um aumento incide sobre o novo preço.',
      },
    },
    '8.2': {
      cena: {
        q: 'O ingresso do festival custa R$ 400. Ele entra em promoção e, depois, um aumento incide sobre o novo preço.',
      },
    },
    '9.1': {
      cena: {
        q: 'Você aplicou R$ 5.000 da bolsa de iniciação científica a juros simples. A taxa mensal incide sempre sobre o capital inicial.',
      },
    },
    '9.2': {
      cena: {
        q: 'Sua irmã aplicou R$ 6.000 a juros simples para a faculdade. A taxa mensal incide sempre sobre o capital inicial.',
      },
    },
    '10.1': {
      cena: {
        q: 'Num simulador de sala, R$ 2.000 do estágio rendem juros compostos de 10% ao mês, sem depósitos nem custos. O saldo vira a nova base.',
      },
    },
    '10.2': {
      cena: {
        q: 'No mesmo simulador, R$ 2.000 do estágio rendem juros compostos de 10% ao mês, sem depósitos nem custos. O saldo vira a nova base.',
      },
    },
    '11.1': {
      cena: {
        q: 'À vista, o notebook usado para a faculdade custa R$ 1.200. A loja oferece 4 parcelas iguais, sem entrada ou taxas extras.',
      },
    },
    '11.2': {
      cena: {
        q: 'À vista, o notebook novo custa R$ 1.800. A loja oferece 6 parcelas iguais, sem entrada ou taxas extras.',
      },
    },
    '12.1': {
      cena: {
        q: 'No primeiro emprego, o salário líquido e o custo da cesta do mês eram R$ 1.000. A cesta subiu 5%.',
      },
    },
    '12.2': {
      cena: {
        q: 'No primeiro emprego, o salário líquido e o custo da cesta do mês eram R$ 1.000. A cesta subiu 10%.',
        'proof.1': 'Dividir 1.110 por 1.100 e subtrair 1.',
        'proof.2': 'Subtrair 1.100 de 1.110 e chamar de 1% exato.',
      },
      gabarito: {
        lesson:
          'A diferença é de R$ 10. Dividir esses R$ 10 pelo novo preço de R$ 1.100 dá cerca de 0,91%.',
      },
    },
    '14.1': {
      cena: { q: 'Seu brechó online recebeu R$ 600 por uma encomenda. Cada peça custa R$ 60.' },
    },
    '14.2': {
      cena: {
        q: 'No mês passado, seu brechó online vendeu 10 peças a R$ 60 cada. Agora cada peça custa R$ 75.',
      },
    },
    '18.1': {
      cena: {
        q: 'Você vai aplicar R$ 2.000 do estágio num período com CDI de 10%. Use um modelo proporcional, sem taxas ou impostos.',
      },
    },
    '18.2': {
      cena: {
        q: 'Você vai aplicar R$ 2.000 do estágio num período com CDI de 8%. Use um modelo proporcional, sem taxas ou impostos.',
        cue: 'Ponto percentual mede a distância entre duas taxas. Ponha a taxa do contrato ao lado da do CDI.',
        forecast: [
          'Com CDI de 8% no período, um CDB a 100% do CDI renderia mais ou menos que R$ 176 sobre R$ 2.000?',
          'Mais',
          'Menos',
        ],
      },
      gabarito: {
        prediction: 'Menos',
        detail:
          'A 100% do CDI, o modelo rende R$ 160. Para chegar a R$ 176, o percentual precisa passar de 100%.',
      },
    },
    '23.1': {
      cena: {
        q: 'Com o dinheiro guardado, você comprou uma ação por R$ 250. O preço caiu R$ 30. Sem custos.',
      },
    },
    '23.2': {
      cena: {
        q: 'Você comprou uma ação por R$ 250 e o preço caiu R$ 30. A corretora cobrou R$ 10 em custos totais.',
      },
    },
    '25.1': {
      cena: {
        q: 'Você aplicou R$ 1.000 da bolsa, com custo de R$ 20. A cesta de R$ 1.000 subiu 5%.',
      },
    },
    '25.2': {
      cena: {
        q: 'Você aplicou R$ 1.000 da bolsa, com custo de R$ 40. A cesta de R$ 1.000 subiu 10%.',
      },
    },
    '26.1': {
      cena: {
        q: 'Um cliente da sua loja de capinhas quer pagar depois. Compare R$ 2.000 hoje com uma proposta para daqui a um mês. Taxa composta de 5% ao mês, sem custos.',
      },
    },
    '26.2': {
      cena: {
        q: 'Outro cliente da loja de capinhas quer pagar depois. Compare R$ 2.000 hoje com uma proposta para daqui a dois meses. Taxa composta de 5% ao mês, sem custos.',
        forecast: [
          'A 5% ao mês compostos, o valor equivalente a R$ 2.000 no mês 2 fica acima ou abaixo de R$ 2.200?',
          'Acima',
          'Abaixo',
        ],
      },
      gabarito: {
        prediction: 'Acima',
      },
    },
    '40.1': {
      cena: {
        q: 'No primeiro fundo imobiliário, você comprou 3 cotas por R$ 1.000 cada e vendeu por R$ 960 cada. Sem custos. Cada cota pagou a mesma distribuição.',
      },
    },
    '40.2': {
      cena: {
        q: 'Depois, você comprou 5 cotas por R$ 1.000 cada e vendeu por R$ 980 cada. Os custos do pedido inteiro foram R$ 60.',
        cue: 'A distribuição menor se repete em todas as cotas do pedido. Refaça o total recebido e o ganho.',
        forecast: [
          'Uma cota caiu R$ 20. Cinco cotas pagaram R$ 40 cada. Antes dos custos, quanto sobra após descontar a queda das cinco?',
          'R$ 100',
          'R$ 180',
        ],
      },
      gabarito: {
        prediction: 'R$ 100',
        detail: 'A queda totalizou R$ 100. Os pagamentos somaram R$ 200.',
      },
    },
    '42.1': {
      cena: {
        q: 'Sua avó tem R$ 160 mil em CDB elegível num grupo financeiro. Teto ordinário de R$ 250 mil. Limite global livre.',
      },
    },
    '42.2': {
      cena: {
        q: 'Sua avó tem R$ 160 mil em CDB elegível no grupo. Teto ordinário de R$ 250 mil. Restam R$ 180 mil do limite global.',
      },
    },
    '43.1': { cena: { q: 'O grêmio recebe R$ 2.400 por mês. As despesas fixas somam R$ 1.500.' } },
    '43.2': {
      cena: {
        q: 'O grêmio recebe R$ 2.400 por mês. As despesas fixas somam R$ 1.500 e há R$ 120 de imprevisto.',
      },
    },
    '44.1': {
      cena: {
        q: 'Você simula R$ 2.000 da bolsa a 1% ao mês, sem custos ou aportes.',
        'lines.0': 'Os dois saldos começam em dois mil reais. Vou avançar um mês.',
        'lines.2': 'A diferença chegou a vinte centavos. Observe a barra do segundo mês.',
      },
    },
    '44.2': {
      cena: {
        q: 'Você simula de novo R$ 2.000 da bolsa a 1% ao mês, sem custos ou aportes.',
        'lines.0': 'Os dois saldos começam em dois mil reais. Vou avançar um mês.',
        'lines.2': 'A diferença chegou a vinte centavos. Observe a barra do segundo mês.',
      },
    },
    '45.1': {
      cena: {
        q: 'A cesta do mês na república custa R$ 1.000, com quantidades fixas. Alimentos sobem 10%. Transporte fica estável.',
      },
    },
    '45.2': {
      cena: {
        q: 'A cesta do mês na república custa R$ 1.000, com quantidades fixas. Alimentos sobem 20%. Transporte cai 10%.',
        cue: 'Calcule quanto a cesta inteira variou. A renda precisa subir na mesma proporção.',
      },
    },
    '46.1': {
      cena: {
        q: 'O dinheiro do intercâmbio será usado no fim do mês 3. O crédito ocorre no fim da carência.',
      },
    },
    '46.2': {
      cena: {
        q: 'A matrícula do cursinho será paga no fim do mês 5. O crédito demora mais um mês depois da carência.',
        forecast: [
          'O uso é no fim do mês 5, e o crédito chega um mês depois da carência. Uma carência de 5 meses dá tempo?',
          'Dá tempo',
          'Não dá tempo',
        ],
      },
      gabarito: {
        prediction: 'Não dá tempo',
      },
    },
    '47.1': {
      cena: {
        q: 'Para a semana de provas, as castanhas A têm 750 g por R$ 60 e as B, 1 kg por R$ 75. Sem frete nem perdas.',
        cue: 'Um pacote de A tem três quartos de quilo. Que preço teria um quilo inteiro de A?',
      },
    },
    '47.2': {
      cena: {
        q: 'As castanhas A custam R$ 60 por 750 g e perdem 10%. As B custam R$ 75 por 1 kg e perdem 20%. Frete por pedido de R$ 20 em A e R$ 40 em B.',
      },
    },
  },
  intermediario: {
    '1.1': {
      cena: {
        q: 'Na feira de trocas do grêmio, Bia vende um livro de vestibular por R$ 150 e não quer trocas. Você tem R$ 0. Cada jogo usado vale R$ 90 e cada gibi vale R$ 30.',
      },
    },
    '1.2': {
      cena: {
        q: 'Bia vende o livro de vestibular por R$ 180 e não quer trocas. Você tem R$ 30. Na feira do grêmio, cada jogo usado vale R$ 90 e cada gibi vale R$ 30.',
      },
    },
    '4.1': {
      cena: {
        q: 'No mês do estágio, entraram R$ 2.040 e saíram R$ 1.020. Depois entrou mais R$ 10 de reembolso. O mês começou zerado.',
      },
    },
    '4.2': {
      cena: {
        q: 'No mês do estágio, entraram R$ 2.080 e saíram R$ 1.040. Depois entrou mais R$ 20 de reembolso. O mês começou zerado.',
      },
    },
    '5.1': {
      cena: {
        q: 'Você quer um fone para as aulas online. Ele custa R$ 350 na loja A, mais R$ 90 de entrega. Na loja B, custa R$ 460 com entrega incluída.',
      },
    },
    '5.2': {
      cena: {
        q: 'O fone sem fio custa R$ 400 na loja A, mais R$ 100 de entrega. Na loja B, custa R$ 520 com entrega incluída.',
      },
    },
    '6.1': {
      cena: {
        q: 'A meta para a inscrição no vestibular é R$ 1.000. Já há R$ 200 e cada rodada de aulas particulares acrescenta R$ 200, sem juros.',
      },
    },
    '6.2': {
      cena: {
        q: 'A meta para o curso de inglês é R$ 1.100. Já há R$ 200 e cada rodada de bicos acrescenta R$ 250, sem juros.',
      },
    },
    '7.1': {
      cena: {
        q: 'O grêmio recebeu 80 adesivos de uma marca parceira. Metade vai para a oficina de design e o restante para o mural da escola.',
      },
    },
    '7.2': {
      cena: {
        q: 'O grêmio recebeu 120 adesivos de uma marca parceira. Metade vai para a oficina de design e o restante para o mural da escola.',
      },
    },
    '8.1': {
      cena: {
        q: 'O tênis de corrida de R$ 1.000 sobe 10%. Depois, a loja dá 10% de desconto sobre o valor reajustado.',
      },
    },
    '8.2': {
      cena: {
        q: 'O console de R$ 2.000 sobe 10%. Depois, a loja dá 10% de desconto sobre o valor reajustado.',
      },
    },
    '9.1': {
      cena: {
        q: 'Simule R$ 1.000 da bolsa de iniciação científica a 10% ao mês por 2 meses, com juros simples. Sem novos depósitos.',
      },
    },
    '9.2': {
      cena: {
        q: 'Simule R$ 2.000 guardados do estágio a 10% ao mês por 2 meses, com juros simples. Sem novos depósitos.',
      },
    },
    '10.1': {
      cena: {
        q: 'Simule R$ 1.000 da bolsa de iniciação científica a 10% ao mês por 2 meses, com juros compostos. Sem novos depósitos.',
      },
    },
    '10.2': {
      cena: {
        q: 'Simule R$ 2.000 guardados do estágio a 10% ao mês por 2 meses, com juros compostos. Sem novos depósitos.',
      },
    },
    '11.1': {
      cena: {
        q: 'Para o primeiro emprego, um celular usado custa R$ 900 à vista ou quatro parcelas de R$ 250, sem entrada ou taxas extras.',
      },
    },
    '11.2': {
      cena: {
        q: 'Um celular seminovo custa R$ 1.000 à vista ou quatro parcelas de R$ 300, sem entrada ou taxas extras.',
      },
    },
    '12.1': {
      cena: {
        q: 'A reserva do estágio e a cesta do mês começam em R$ 1.000 cada. O saldo cresce 10% e a cesta, 5%. Sem custos.',
      },
    },
    '12.2': {
      cena: {
        q: 'A reserva do estágio e a cesta do mês começam em R$ 1.000 cada. O saldo cresce 12% e a cesta, 6%. Sem custos.',
      },
    },
    '18.1': {
      cena: {
        q: 'Você compara CDBs para o dinheiro do estágio. Neste modelo de um período, o CDI ficou em 8%. O contrato paga 100% dessa referência.',
      },
    },
    '18.2': {
      cena: {
        q: 'Outro banco oferece um CDB para o dinheiro do estágio. Neste modelo de um período, o CDI ficou em 10%. O contrato paga 110% dessa referência.',
      },
    },
    '23.1': {
      cena: {
        q: 'Na primeira ação que você comprou: compra por R$ 250, venda por R$ 230 e distribuição de R$ 30. Sem custos.',
      },
    },
    '23.2': {
      cena: {
        q: 'Na segunda ação: compra por R$ 300, venda por R$ 280 e distribuição de R$ 40. Sem custos.',
      },
    },
    '25.1': {
      cena: {
        q: 'A reserva da faculdade e a cesta do mês começam em R$ 1.000 cada. O saldo cresce 10% e a cesta, 5%. Sem custos.',
      },
    },
    '25.2': {
      cena: {
        q: 'A reserva da faculdade e a cesta do mês começam em R$ 1.000 cada. O saldo cresce 12% e a cesta, 6%. Depois, desconte R$ 60 de tarifa da corretora.',
      },
    },
    '26.1': {
      cena: {
        q: 'Você precisa de R$ 1.210 em dois meses para a matrícula do cursinho. Use 10% ao mês, com juros compostos e sem custos.',
      },
    },
    '26.2': {
      cena: {
        q: 'Você precisa de R$ 2.420 em dois meses para a viagem de formatura. Use 10% ao mês, com juros compostos e sem custos.',
      },
    },
    '28.1': {
      cena: {
        q: 'Na lista do cursinho, o enunciado pede os juros. A resposta anotada foi R$ 2.240, que é o montante. O capital era R$ 2.000.',
      },
    },
    '28.2': {
      cena: {
        q: 'Na lista do cursinho, o enunciado pede os juros. A resposta anotada foi R$ 3.360, que é o montante. O capital era R$ 3.000.',
      },
    },
    '40.1': {
      cena: {
        q: 'Uma cota do seu primeiro fundo imobiliário: compra por R$ 200, venda por R$ 170 e distribuição de R$ 20. Sem custos.',
      },
    },
    '40.2': {
      cena: {
        q: 'Outra cota do fundo: compra por R$ 400, venda por R$ 370 e distribuição de R$ 45. Sem custos.',
      },
    },
    '41.1': {
      cena: {
        q: 'Sua mãe pergunta quanto rende a poupança nova. A meta Selic fictícia é de 8% ao ano. Até 8,5%, use 70% da meta antes de mensalizar e incluir a TR.',
      },
    },
    '41.2': {
      cena: {
        q: 'Sua mãe quer comparar outra poupança nova. A meta Selic fictícia é de 8,5% ao ano. Até 8,5%, use 70% da meta antes de mensalizar e incluir a TR.',
      },
    },
    '42.1': {
      cena: {
        q: 'Seu tio tem CDB de R$ 180 mil e RDB de R$ 90 mil elegíveis no mesmo grupo. Teto por pessoa e grupo de R$ 250 mil. Janela global livre.',
      },
    },
    '42.2': {
      cena: {
        q: 'Seu tio tem CDB de R$ 180 mil e RDB de R$ 90 mil elegíveis no mesmo grupo. Teto por pessoa e grupo de R$ 250 mil. Restam R$ 200 mil na janela global.',
      },
    },
    '43.1': {
      cena: {
        q: 'O grupo da formatura já tem R$ 400. A meta é R$ 2.400 em 8 meses, sem rendimento.',
      },
    },
    '43.2': {
      cena: {
        q: 'O grupo da formatura já tem R$ 400. A nova meta é R$ 3.600 em 10 meses, sem rendimento.',
      },
    },
    '44.1': {
      cena: {
        q: 'Simule R$ 2.000 do primeiro salário a 1% ao mês por 6 meses, com juros compostos. Sem novos depósitos.',
      },
    },
    '44.2': {
      cena: {
        q: 'Simule R$ 3.000 do primeiro salário a 1,5% ao mês por 9 meses, com juros compostos. Sem novos depósitos.',
      },
    },
    '45.1': {
      cena: {
        q: 'Você guarda a reserva da faculdade. Por 6 meses, o saldo cresce 1% ao mês e os preços, 0,5% ao mês. Taxas compostas, sem custos.',
      },
    },
    '45.2': {
      cena: {
        q: 'Você guarda a reserva da faculdade. Por 9 meses, o saldo cresce 1,5% ao mês e os preços, 0,75% ao mês. Taxas compostas, sem custos.',
      },
    },
    '46.1': {
      cena: {
        q: 'O CDB do estágio fica disponível no fim do mês 6. A mensalidade do cursinho vence no fim do mês 4. Considere crédito imediato após a carência.',
      },
    },
    '46.2': {
      cena: {
        q: 'O CDB do estágio fica disponível no fim do mês 8. A taxa do vestibular vence no fim do mês 9. Considere crédito imediato após a carência.',
      },
    },
    '47.1': {
      cena: {
        q: 'A festa junina do grêmio precisa de 1.600 g de castanhas. Cada pacote A tem 750 g por R$ 60. Frete único de R$ 20. Sem perdas.',
      },
    },
    '47.2': {
      cena: {
        q: 'A festa do grêmio precisa de 2.200 g de castanhas. Cada pacote A tem 750 g por R$ 75. Frete único de R$ 20. Sem perdas.',
      },
    },
    '48.1': {
      cena: {
        q: 'A primeira ação que você comprou passou de R$ 2.000 para R$ 2.200. Não houve dividendos, impostos ou tarifas.',
      },
    },
    '48.2': {
      cena: {
        q: 'Outra ação da sua carteira passou de R$ 3.000 para R$ 3.600. Não houve dividendos, impostos ou tarifas.',
      },
    },
  },
  avancado: {
    '1.1': {
      cena: {
        q: 'O pagamento do bico veio em dinheiro. Cinco notas de R$ 100 valem R$ 500. Dá para manter o valor usando menos notas?',
      },
    },
    '1.2': {
      cena: {
        q: 'Sua carteira tinha seis notas de R$ 100 do estágio. Reduza o volume sem perder dinheiro.',
      },
    },
    '3.1': {
      cena: {
        q: 'Mochila para a faculdade por R$ 350. Com estojo, R$ 410. Estojo avulso por R$ 90. Só a mochila tem uso.',
      },
    },
    '3.2': {
      cena: {
        q: 'Mochila de notebook por R$ 450. Com estojo, R$ 525. Estojo avulso por R$ 100. Os dois itens têm uso.',
      },
    },
    '4.1': {
      cena: {
        q: 'Na conta do estágio há R$ 2.040, com R$ 1.020 já comprometidos. A nova compra custa R$ 1.030.',
      },
    },
    '4.2': {
      cena: {
        q: 'Na conta do estágio há R$ 2.080, com R$ 1.040 já comprometidos. A nova compra custa R$ 1.060.',
      },
    },
    '5.1': {
      cena: {
        q: 'Uma camisa social para a entrevista custa R$ 175 e o pacote com duas custa R$ 345. Só uma tem uso.',
      },
    },
    '5.2': {
      cena: {
        q: 'Uma calça social para a entrevista custa R$ 200 e o pacote com duas custa R$ 395. Só uma tem uso.',
      },
    },
    '6.1': {
      cena: {
        q: 'Já há R$ 200 para o curso de programação. A meta de R$ 1.000 subiu R$ 200. Cada aporte continua em R$ 200.',
      },
    },
    '6.2': {
      cena: {
        q: 'Já há R$ 200 para o curso de programação. A meta de R$ 1.100 subiu R$ 250. Cada aporte continua em R$ 250.',
      },
    },
    '7.1': {
      cena: {
        q: 'O clube de leitura tem duas coleções doadas, com 80 e 160 peças. Separe metade de cada uma.',
      },
    },
    '7.2': {
      cena: {
        q: 'O clube de leitura tem duas coleções doadas, com 120 e 240 peças. Separe metade de cada uma.',
      },
    },
    '8.1': {
      cena: { q: 'Um celular de R$ 1.000 sobe 20% e depois cai 20%. Sem outros movimentos.' },
    },
    '8.2': {
      cena: { q: 'Um notebook de R$ 2.000 sobe 20% e depois cai 20%. Sem outros movimentos.' },
    },
    '9.1': {
      cena: {
        q: 'Após 3 meses a 10% ao mês, com juros simples, a aplicação do estágio chegou a R$ 1.300. Sem aportes.',
      },
    },
    '9.2': {
      cena: {
        q: 'Após 3 meses a 10% ao mês, com juros simples, a aplicação do estágio chegou a R$ 2.600. Sem aportes.',
      },
    },
    '10.1': {
      cena: {
        q: 'Após 3 meses a 10% ao mês, com juros compostos, a reserva da bolsa chegou a R$ 1.331. Sem aportes.',
      },
    },
    '10.2': {
      cena: {
        q: 'Após 3 meses a 10% ao mês, com juros compostos, a reserva da bolsa chegou a R$ 2.662. Sem aportes.',
      },
    },
    '11.1': {
      cena: {
        q: 'Na conta do estágio há R$ 1.500. O curso de idiomas custa R$ 1.000 à vista ou duas de R$ 550, a primeira hoje. Amanhã vencem R$ 650 da república.',
      },
    },
    '11.2': {
      cena: {
        q: 'Na conta do estágio há R$ 1.700. O curso de idiomas custa R$ 1.000 à vista ou duas de R$ 550, a primeira hoje. Amanhã vencem R$ 650 da república.',
      },
    },
    '12.1': {
      cena: {
        q: 'A reserva do estágio cresceu 10% líquidos e os preços subiram 5% no mesmo período.',
      },
    },
    '12.2': {
      cena: {
        q: 'A reserva do estágio cresceu 12% líquidos e os preços subiram 6% no mesmo período.',
      },
    },
    '14.1': { cena: { q: 'Seu brechó vendia 100 peças a R$ 50. Agora vende 100 peças a R$ 60.' } },
    '14.2': { cena: { q: 'Seu brechó vendia 100 peças a R$ 50. Agora vende 90 peças a R$ 60.' } },
    '18.1': {
      cena: {
        q: 'Simule 100% do CDI com CDI de 10% no período. Capital de R$ 2.000 do estágio, sem custos.',
      },
    },
    '18.2': {
      cena: {
        q: 'Simule 110% do CDI com CDI de 8% no período. Capital de R$ 2.000 do estágio, sem custos.',
      },
    },
    '22.1': {
      cena: {
        q: 'Sua avó tem R$ 180 mil e R$ 120 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '22.2': {
      cena: {
        q: 'Sua avó tem R$ 150 mil e R$ 150 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '23.1': {
      cena: {
        q: 'Uma cota que você comprou distribuiu R$ 30. Simule compra por R$ 500 e venda por R$ 500, sem custos.',
      },
    },
    '23.2': {
      cena: {
        q: 'Uma cota que você comprou distribuiu R$ 40. Simule compra por R$ 500 e venda por R$ 445, sem custos.',
      },
    },
    '25.1': {
      cena: {
        q: 'A reserva da faculdade foi de R$ 1.000 a R$ 1.100 líquidos. A cesta de R$ 1.000 passou a R$ 1.050.',
      },
    },
    '25.2': {
      cena: {
        q: 'A reserva da faculdade foi de R$ 1.000 a R$ 1.120 líquidos. A cesta de R$ 1.000 passou a R$ 1.060.',
        'proof.0': '(1.120 ÷ 1.060 − 1) × 100.',
        'proof.2': '1.060 ÷ 1.120 × 100.',
      },
    },
    '26.1': {
      cena: {
        q: 'Dois clientes do seu trabalho de design: A paga R$ 1.000 hoje. B paga R$ 1.000 daqui a 1 mês. Taxa de comparação de 10% ao mês.',
      },
    },
    '26.2': {
      cena: {
        q: 'Dois clientes do seu trabalho de design: A paga R$ 1.000 hoje. B paga R$ 1.000 daqui a 2 meses. Taxa de comparação de 10% ao mês.',
      },
    },
    '30.1': {
      cena: {
        q: 'Simule 110% do CDI com CDI de 10% no período. Capital de R$ 2.000 do primeiro salário, sem custos.',
      },
    },
    '30.2': {
      cena: {
        q: 'Simule 110% do CDI com CDI de 8% no período. Capital de R$ 2.000 do primeiro salário, sem custos.',
      },
    },
    '31.1': {
      cena: {
        q: 'A conta do estágio tinha R$ 1.000, recebeu um depósito de R$ 300 e terminou com R$ 1.350. Sem saídas.',
      },
    },
    '31.2': {
      cena: {
        q: 'A conta do estágio tinha R$ 1.000, recebeu um depósito de R$ 500 e terminou com R$ 1.500. Sem saídas.',
      },
    },
    '37.1': {
      cena: {
        q: 'Seu tio tem R$ 180 mil e R$ 180 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '37.2': {
      cena: {
        q: 'Seu tio tem R$ 150 mil e R$ 150 mil elegíveis em grupos independentes. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '41.1': {
      cena: {
        q: 'Antes de abrir a poupança do estágio, compare 0,5% ao mês com 5,6% ao ano, antes da TR. Use capitalização composta.',
      },
    },
    '41.2': {
      cena: {
        q: 'Para a reserva da faculdade, compare 0,5% ao mês com 5,6% ao ano, antes da TR. Use capitalização composta.',
      },
    },
    '42.1': {
      cena: {
        q: 'Na mesma janela de quatro anos, o FGC já pagou R$ 900 mil computáveis ao CPF da sua avó. Novo crédito elegível de R$ 250 mil. Teto global de R$ 1 milhão.',
      },
    },
    '42.2': {
      cena: {
        q: 'Na mesma janela de quatro anos, o FGC já pagou R$ 700 mil computáveis ao CPF da sua avó. Novo crédito elegível de R$ 250 mil. Teto global de R$ 1 milhão.',
      },
    },
    '43.1': {
      cena: {
        q: 'Renda do estágio e da bolsa: R$ 3.000. Compromissos: R$ 2.200. Já há R$ 400 para juntar R$ 2.400 em 8 meses, sem juros.',
      },
    },
    '43.2': {
      cena: {
        q: 'Renda do estágio e da bolsa: R$ 3.600. Compromissos: R$ 2.460. Já há R$ 400 para juntar R$ 3.600 em 10 meses, sem juros.',
      },
    },
    '44.1': { cena: { q: 'Projete R$ 2.000 da reserva a 1% ao mês por 6 meses, sem aportes.' } },
    '44.2': { cena: { q: 'Projete R$ 3.000 da reserva a 1,5% ao mês por 9 meses, sem aportes.' } },
    '45.1': {
      cena: {
        q: 'Na república, a cesta fixa tem 60% em alimentos, com alta de 10%. O restante é transporte, com queda de 5%.',
      },
    },
    '45.2': {
      cena: {
        q: 'Na república, a cesta fixa tem 40% em alimentos, com alta de 15%. O restante é transporte, com queda de 10%.',
      },
    },
    '46.1': {
      cena: {
        q: 'Intercâmbio de R$ 2.060 no mês 4. Aplicação de R$ 2.000 a 1% ao mês por 6 meses. Bloqueio até o mês 6.',
      },
    },
    '46.2': {
      cena: {
        q: 'Intercâmbio de R$ 3.200 no mês 9. Aplicação de R$ 3.000 a 1,5% ao mês por 9 meses. Bloqueio até o mês 8.',
      },
    },
    '47.1': {
      cena: {
        q: 'Para a semana de provas, meta de 1.600 g úteis de castanhas. A tem 750 g por R$ 60, perda de 10% e frete de R$ 20. B tem 1 kg por R$ 75, perda de 20% e frete de R$ 40.',
      },
    },
    '47.2': {
      cena: {
        q: 'Para a festa do grêmio, meta de 2.200 g úteis de castanhas. A tem 750 g por R$ 75, perda de 10% e frete de R$ 20. B tem 1 kg por R$ 80, perda de 20% e frete de R$ 40.',
      },
    },
    '48.1': {
      cena: {
        q: 'A carteira de investimentos do estágio, de R$ 2.000, sobe 10% e depois cai 5%. Sem outros movimentos.',
      },
    },
    '48.2': {
      cena: { q: 'Uma carteira de R$ 3.000 sobe 15% e depois cai 10%. Sem outros movimentos.' },
    },
  },
}
