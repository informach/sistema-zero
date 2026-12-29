// Casos próprios do intermediário de finanças do Realizador, jogos 1 a 12 (revisão de 22/12/2026, aplicados por
// jogos_dicas_intermediario_20261222.ts). Cada rodada aqui repetia a rodada do Visionário de antes da revisão
// (e do Arquiteto), com a mesma situação e os mesmos números. Agora cada uma tem situação de adulto, com a mesma
// mecânica, o mesmo accepted e a alternativa certa na mesma posição. Nos relatórios, as frases novas mantêm o
// padrão de verdadeiras e falsas; nas fichas em linhas, cada linha pede a mesma ficha de antes. A conta de cada
// caso está no comentário acima dele.
import type { Caso, Fontes, Palavra } from './jogos_casos_intermediario_tipos'

export const CASOS_I1: Caso[] = [
  {
    // Venda 230; furadeira 190: sobram 230 − 190 = 40. Preço novo 260: faltam 260 − 230 = 30.
    g: 1,
    r: 3,
    antes:
      'Caio quer o livro de Bia. Ela prefere um jogo. Duda paga R$ 32 pelo jogo de Caio e Bia pede R$ 30 pelo livro.',
    q: 'Joel quer a furadeira usada de Sueli, que prefere dinheiro. Um vizinho paga R$ 230 pela bicicleta ergométrica de Joel, e Sueli pede R$ 190 pela furadeira.',
    items: [
      'Joel pode vender a bicicleta e pagar a furadeira.',
      'Depois das duas operações, sobram R$ 40.',
      'Sueli precisa aceitar a bicicleta para vender a furadeira.',
    ],
    h: 'Quem paga a Joel? Quem vende a furadeira? Acompanhe as duas operações na ordem.',
    ask: 'Sueli só aceita dinheiro e agora pede R$ 260. O que recomendar a Joel depois da venda?',
    proof: [
      'Entregar a bicicleta que já vendeu.',
      'Juntar mais R$ 30 ou negociar o preço.',
      'Comprar e ficar com R$ 30.',
    ],
    cue: 'Compare o que entrou com a venda e o preço novo. A bicicleta já tem outro dono.',
  },
  {
    // Saldo: 2.600 − 1.200 do Pix = 1.400.
    g: 2,
    r: 1,
    antes: 'Lia vai pagar o conserto do celular e contratar proteção contra roubo. Quem faz o quê?',
    q: 'Patrícia pagou a franquia na oficina por Pix e acionou o seguro do carro. Quem faz o quê?',
    facts: [
      'Enviou à oficina o Pix de R$ 1.200 autorizado por Patrícia.',
      'Analisa a batida conforme a apólice do carro.',
      'Caiu de R$ 2.600 para R$ 1.400.',
    ],
  },
  {
    g: 2,
    r: 2,
    antes: 'Um aplicativo reúne conta e seguro. A quem encaminhar cada pedido?',
    q: 'O aplicativo do banco de Renato mostra a conta e o seguro residencial. A quem levar cada pedido?',
    rows: [
      'Contestar um boleto de R$ 480 que foi debitado duas vezes.',
      'Pedir a indenização do curto-circuito prevista na apólice.',
    ],
    ask: 'O seguro residencial foi contratado pelo aplicativo do banco. Quem paga a indenização?',
    proof: [
      'O banco, porque o aplicativo é dele.',
      'Quem recebeu o boleto.',
      'A seguradora que assina a apólice.',
    ],
    cue: 'Separe quem vende o produto de quem responde pelo contrato.',
  },
  {
    // Dois Pix de 1.200, um devido: contestar 1.200 (não 2.400).
    g: 2,
    r: 3,
    antes:
      'A apólice foi contratada no app da conta. O pagamento de R$ 28 saiu duas vezes e a seguradora ainda analisa o pedido.',
    q: 'O seguro do carro de Patrícia foi contratado no aplicativo do banco. O Pix de R$ 1.200 para a oficina saiu duas vezes, e a seguradora ainda analisa a batida.',
    items: [
      'A instituição da conta consegue mostrar as duas saídas de R$ 1.200.',
      'O Pix repetido aumenta a indenização da batida.',
      'A apólice define o que será indenizado.',
    ],
    h: 'Separe o que aconteceu na conta do que a seguradora ainda vai decidir. Um Pix repetido muda o contrato do seguro?',
    ask: 'O extrato oficial mostra dois Pix de R$ 1.200, mas só um era devido. Que valor contestar, e com quem?',
    proof: [
      'R$ 1.200, com a instituição da conta.',
      'R$ 2.400, com a seguradora.',
      'Nada, porque o carro tem seguro.',
    ],
    cue: 'Quanto saiu sem ser devido? A análise da batida corre em outro lugar.',
  },
  {
    g: 3,
    r: 1,
    antes: 'A mesma bicicleta aparece em três planos. Identifique o papel de cada informação.',
    q: 'A mesma moto usada aparece no plano de três pessoas. Identifique o papel de cada informação.',
    facts: [
      'Edson faz entregas e a moto dele foi dada como perda total.',
      'Luana quer uma moto mais nova, mas a dela roda sem problema.',
      '“Preço válido só para quem fechar hoje.”',
    ],
  },
  {
    g: 3,
    r: 2,
    antes: 'Uma aluna quer a bicicleta da vitrine. O contexto mudou. Como classificar a compra?',
    q: 'Wanda quer a geladeira da vitrine. O contexto mudou. Como classificar a compra?',
    rows: [
      'A geladeira atual gela bem e cabe na cozinha.',
      'A atual parou, o conserto custa quase o preço de uma nova e Wanda guarda a comida da semana.',
    ],
    ask: 'Que informação faria a segunda compra deixar de ser urgente?',
    proof: [
      'A geladeira nova ganhou mais avaliações.',
      'A assistência técnica achou uma peça que deixa o conserto barato.',
      'A loja trocou a foto do anúncio.',
    ],
    cue: 'Existe outro jeito viável de conservar a comida? O anúncio, sozinho, não decide.',
  },
  {
    g: 3,
    r: 3,
    antes:
      'Rafa precisa ir ao treino. Há ônibus gratuito no horário e uma bicicleta em promoção. A loja anuncia “última chance”.',
    q: 'Tiago trabalha no turno da noite. A empresa oferece van gratuita no horário, e uma moto usada está em promoção. A loja anuncia “últimas horas”.',
    items: [
      'A van da empresa resolve o trajeto do turno.',
      'A promoção mostra que Tiago não pode ficar sem a moto.',
      'O prazo do anúncio pode apressar a decisão.',
    ],
    h: 'Que caminhos levam Tiago ao trabalho? Separe o que diz respeito ao trajeto do que é pressão da loja.',
    ask: 'A van deixou de passar no bairro. Um colega oferece carona segura e gratuita em todos os turnos. Como avaliar a promoção?',
    proof: [
      'Declarar a moto indispensável.',
      'Fechar antes que o prazo do anúncio acabe.',
      'Comparar a carona com o custo de ter a moto, como seguro, combustível e manutenção.',
    ],
    cue: 'O que Tiago precisa é chegar ao turno. Sobrou algum jeito viável de chegar?',
  },
  {
    // Hoje: 2.850 − 1.900 = 950. Amanhã com a restituição: 950 + 120 = 1.070.
    // Restituição adiada e tarifa de 45: 950 − 45 = 905 (1.025 = erro de contar a restituição).
    g: 4,
    r: 3,
    antes:
      'O caixa começou zerado. Entraram R$ 1.540 e saíram R$ 770. Um extra de R$ 10 só chega amanhã.',
    q: 'A conta-salário de Ronaldo começou o mês zerada. Entraram R$ 2.850 do salário e saíram R$ 1.900 do aluguel e das contas. Uma restituição de R$ 120 só cai amanhã.',
    items: [
      'Os R$ 120 já podem ser gastos hoje.',
      'O fechamento de hoje é R$ 950.',
      'Com a restituição, amanhã haverá R$ 1.070 se nada mais mudar.',
    ],
    h: 'Feche a conta no fim de hoje. A restituição fica antes ou depois dessa linha?',
    ask: 'A restituição foi adiada e amanhã sai a tarifa do pacote, de R$ 45. Quanto Ronaldo poderá usar sem ficar no negativo?',
    proof: ['R$ 1.025.', 'R$ 905.', 'R$ 950.'],
    cue: 'Use só o dinheiro que já está na conta. Depois desconte o que sai amanhã.',
  },
  {
    // A: 1.890 + 110 = 2.000; B: 2.040. A economiza 40 (150 é só a diferença das etiquetas).
    // Entrega de A em 150: 1.890 + 150 = 2.040, empate.
    g: 5,
    r: 3,
    antes:
      'A vende por R$ 40 e cobra R$ 10 de entrega. B cobra R$ 52 com entrega. Ambos entregam no prazo.',
    q: 'Na loja A, a máquina de lavar custa R$ 1.890 mais R$ 110 de entrega. Na loja B, sai por R$ 2.040 com entrega. As duas instalam no mesmo prazo.',
    items: [
      'A custa R$ 2.000 no total.',
      'A economiza R$ 40.',
      'A economiza R$ 150 com a entrega.',
    ],
    h: 'Ponha a entrega de cada loja na conta antes de comparar. A diferença entre as etiquetas mede outra coisa.',
    ask: 'A entrega de A sobe para R$ 150. Se B puder entregar dois dias antes, sem custo a mais, o que muda?',
    proof: [
      'Os custos empatam e B ganha no prazo.',
      'A ainda custa R$ 40 a menos.',
      'B agora custa R$ 150 a mais.',
    ],
    cue: 'Refaça só o total de A. Depois veja se sobra algum critério além do preço.',
  },
  {
    // 600 + 3 × 700 = 2.700; no quarto mês 3.400 > 3.000. Quatro meses bastam (não cinco).
    // Quarto depósito de 200: 2.700 + 200 = 2.900, faltam 100 (500 = erro de comparar 700 com 200).
    g: 6,
    r: 3,
    antes: 'A meta é R$ 110. Já há R$ 20 e cada rodada completa soma R$ 25, sem juros.',
    q: 'Sueli quer juntar R$ 3.000 para a caução do aluguel. Já tem R$ 600 e guarda R$ 700 por mês do salário, sem juros.',
    items: [
      'Depois de três meses, ela terá R$ 2.700.',
      'No quarto mês, ela já alcança a caução.',
      'Ela precisará de cinco meses de depósito.',
    ],
    h: 'Faça uma linha por mês. Comece com os R$ 600 já guardados e pare quando alcançar a meta.',
    ask: 'Depois de três meses, ela só consegue guardar R$ 200 no quarto. Qual ajuste completa a caução?',
    proof: ['Buscar mais R$ 500.', 'Encerrar com R$ 100 de sobra.', 'Buscar mais R$ 100.'],
    cue: 'Quanto há depois de três meses? Ponha o depósito menor em cima e meça a distância até a caução.',
  },
  {
    // 30% de 400 = 120 separadas; 25% de 120 = 30 vendidas (25% de 400 seria 100).
    // Para vender 45 com 25%: 45 × 4 = 180 separadas (225 = 45 × 5; 120 = o grupo de antes).
    g: 7,
    r: 3,
    antes: 'Uma coleção tem 120 peças. A equipe separa metade e vende 25% das separadas.',
    q: 'Uma distribuidora recebeu 400 caixas de café. Separou 30% para o atacado e vendeu 25% das separadas.',
    items: [
      'Foram separadas 120 caixas.',
      'A venda corresponde a 25% das 400 caixas.',
      'Foram vendidas 30 caixas.',
    ],
    h: 'Primeiro calcule as separadas. A venda acontece dentro desse grupo menor.',
    ask: 'A distribuidora quer vender 45 caixas no atacado, mantendo os 25% das separadas. Quantas deve separar?',
    proof: ['225 caixas.', '180 caixas.', '120 caixas.'],
    cue: 'A venda é sempre um quarto das separadas. Monte a conta ao contrário, partindo da venda.',
  },
  {
    // 1.500 + 10% = 1.650 (+150); 1.650 − 10% = 1.485 (−165). Não volta a 1.500.
    // Abatimento de 120: 1.650 − 120 = 1.530, R$ 30 a mais que 1.500.
    g: 8,
    r: 3,
    antes: 'O preço era R$ 200. Subiu 10% e depois caiu 10% sobre o novo preço.',
    q: 'O aluguel do apartamento de Marina era R$ 1.500. Subiu 10% no reajuste e, depois de uma negociação, caiu 10% sobre o valor novo.',
    items: [
      'O aluguel voltou a R$ 1.500.',
      'O reajuste acrescentou R$ 150.',
      'A negociação retirou R$ 165.',
    ],
    h: 'Descubra quanto vale 10% de cada aluguel. Quanto entrou no reajuste e quanto saiu na negociação?',
    ask: 'Em vez dos 10%, o proprietário aceita tirar R$ 120 dos R$ 1.650. Qual a diferença frente aos R$ 1.500 do início?',
    proof: ['R$ 30 a mais.', 'R$ 30 a menos.', 'O aluguel volta ao inicial.'],
    cue: 'O abatimento agora é em reais, não em porcentagem. Aplique sobre o aluguel reajustado e olhe o ponto de partida.',
  },
  {
    // 2% de 2.400 = 48 por mês, sempre sobre 2.400 (o quarto mês não rende mais que o primeiro).
    // Montante: 2.400 + 4 × 48 = 2.592. Base nova de 2.000: 2% de 2.000 = 40.
    g: 9,
    r: 3,
    antes: 'Uma simulação usa R$ 200 a juros simples de 10% por mês durante dois meses.',
    q: 'Joel emprestou R$ 2.400 ao irmão, a juros simples de 2% ao mês, por quatro meses.',
    items: [
      'Os juros do quarto mês são maiores que os do primeiro.',
      'Cada mês produz R$ 48 de juros.',
      'O montante chega a R$ 2.592.',
    ],
    h: 'No regime simples, que valor serve de base em todos os meses?',
    ask: 'No quarto mês, o irmão devolve R$ 400 e a base combinada passa a R$ 2.000. Mantidos os 2%, qual o juro só desse mês?',
    proof: ['R$ 48.', 'R$ 2.040.', 'R$ 40.'],
    cue: 'A base combinada mudou. Separe o juro do mês do valor total devido.',
  },
  {
    // 4.000 × 1,02 = 4.080; 4.080 × 1,02 = 4.161,60. Ganho: 161,60.
    // Saque de 580 depois do mês 1: (4.080 − 580) × 1,02 = 3.500 × 1,02 = 3.570
    // (3.581,60 = 4.161,60 − 580, o erro de tirar o saque só no fim).
    g: 10,
    r: 3,
    antes: 'Em dois meses, R$ 200 a 10% compostos ao mês viram R$ 242. Não há depósitos.',
    q: 'A primeira aplicação de Luana, R$ 4.000 a 2% compostos ao mês, vira R$ 4.161,60 em dois meses. Não há depósitos.',
    items: [
      'O segundo mês começa com R$ 4.080.',
      'O ganho acumulado é de R$ 161,60.',
      'O segundo mês volta a usar a base de R$ 4.000.',
    ],
    h: 'Calcule o saldo do primeiro mês. Use esse saldo como base e separe o ganho do montante.',
    ask: 'Se Luana sacar R$ 580 depois do primeiro mês, quanto haverá no fim do segundo?',
    proof: ['R$ 4.161,60.', 'R$ 3.570.', 'R$ 3.581,60.'],
    cue: 'O saque sai antes do segundo mês. Sobre que valor o segundo mês rende?',
  },
  {
    // 12 × 520 = 6.240; acréscimo: 6.240 − 5.000 = 1.240. Parcela com 190 de juros: 520 − 190 = 330.
    g: 11,
    r: 3,
    antes:
      'Um aparelho custa R$ 200 à vista ou quatro parcelas de R$ 60. O anúncio destaca só a parcela.',
    q: 'Um empréstimo pessoal de R$ 5.000 é pago em 12 parcelas de R$ 520. O anúncio destaca só a parcela.',
    items: [
      'O compromisso total soma R$ 6.240.',
      'Cada parcela reduz a dívida em R$ 520, mesmo com juros.',
      'O acréscimo sobre o valor emprestado é R$ 1.240.',
    ],
    h: 'Compare a soma das parcelas com o valor emprestado. Uma parcela com juros reduz a dívida pelo valor inteiro?',
    ask: 'Na primeira parcela de R$ 520 há R$ 190 de juros. Sem outras cobranças, quanto diminui a dívida?',
    proof: ['R$ 330.', 'R$ 520.', 'R$ 190.'],
    cue: 'Os juros vêm dentro da parcela. Que parte sobra para abater a dívida?',
  },
  {
    // Saldo: 800 × 1,11 = 888; supermercado: 800 × 1,05 = 840; 888 ÷ 840 ≈ 1,06 mês.
    // Média de preços não diz o que houve com cada produto. Com alta de 11%: 888 ÷ 888 = 1.
    g: 12,
    r: 3,
    antes:
      'O saldo cresceu 12% e o preço da cesta subiu 6% no mesmo ano. Ambos começaram em R$ 100.',
    q: 'Em um ano, a reserva de emergência de Renato rendeu 11% e o custo do supermercado do mês subiu 5%. Os dois começaram em R$ 800.',
    items: [
      'O saldo final paga mais de um mês de supermercado.',
      'Cada produto do supermercado subiu 5%.',
      'O preço de algum produto pode ter caído.',
    ],
    h: 'Compare as duas altas. Uma média de preços diz o que aconteceu com cada produto?',
    ask: 'Se o supermercado subisse 11%, em vez de 5%, quantos meses de compras o saldo final pagaria?',
    proof: [
      'Mais de um, porque o saldo rendeu.',
      'Menos de um, porque houve inflação.',
      'Um mês, como no início.',
    ],
    cue: 'Escreva os dois valores finais lado a lado. Se a alta for igual, o que acontece com a razão entre eles?',
  },
]

// "Investigar o caso" do relatório dos jogos sem teste numérico (2 e 3), refeito pelos casos novos.
export const FONTES_I1: Fontes = {
  2: [
    'Origem do registro',
    'Print recebido',
    'Extrato do aplicativo',
    'A imagem chegou por mensagem de um número desconhecido e pode ter sido editada. Sozinha, ela não prova o débito.',
    'O extrato aberto no próprio aplicativo mostra os dois Pix de R$ 1.200 para a oficina, com data e destinatário.',
    'Conta',
    'Seguro',
    'A instituição da conta pode abrir a contestação do Pix repetido.',
    'A seguradora decide sobre a batida pelo que está na apólice.',
  ],
  3: [
    'Como chegar ao turno',
    'Van da empresa',
    'Carona do colega',
    'A van leva Tiago ao trabalho no horário do turno, sem custo.',
    'Mesmo sem a van, a carona segura e gratuita cobre todos os turnos. Compare com o custo de ter a moto.',
    'Anúncio',
    'Sem prazo',
    'O anúncio apressa a decisão, mas não muda o trajeto.',
    'Sem o prazo na tela, sobra tempo para comparar as opções.',
  ],
}

// O caderno dos jogos 2 e 3 já é genérico (não cita o caso de antes nem dá a resposta): nada a trocar.
export const PALAVRAS_I1: Palavra[] = []
