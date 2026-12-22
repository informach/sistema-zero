// Registro da revisão de 22/12/2026 dos textos dos jogos de Educação financeira do Inventor (básico,
// intermediário e avançado, 46 jogos × 3 rodadas cada): dicas, enunciados, metas, perguntas e falas de
// demonstração que davam a resposta antes da hora. Mesmo critério do Construtor
// (construtor/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts): o que aparece antes ou durante a
// tentativa pode dar a pista, o dado e o caminho, nunca o resultado, a combinação aceita, a alternativa certa
// da justificativa nem a conta pronta. Mecânica, números, opções, accepted, reason, bounds, init, labels,
// example, proof, rows, visual, chaves e ordem não mudam. O gabarito privado (explanation, lesson) aparece só
// depois de acertar e fica como está.
//
// Quando cada texto aparece no Inventor (board.js, inventor.js e inventor-avancado.js no member-shell;
// evaluate.ts e inventor-retorno.ts no core). Os três níveis do Inventor usam as regras do avançado do
// Construtor, inclusive o básico:
// - h: a 1ª lâmpada da montagem; depois de um erro, o retorno do avaliador costuma ser ele ou terminar nele
//   ("Reveja a frase destacada. " + h, "Confira o bilhete N. " + h, "Ainda falta. " + h). No growth, o h da
//   3ª rodada vale como retorno nas três rodadas do jogo.
// - words[2]: a 2ª lâmpada da montagem (no avançado, quando words[2] é igual ao h, vale words[1]).
// - words[3]: a lâmpada da justificativa e o retorno de uma justificativa errada ("Confira de novo. " +
//   words[3]), quando a rodada não tem cue. words[1]: a 2ª lâmpada da justificativa. words[0..2] também são
//   o caderno (palavra, definição e exemplo).
// - cue: a 1ª lâmpada da justificativa e o retorno de uma justificativa errada, quando existe.
// - q, goal, ask, evidence, facts, forecast e speech: na tela ou no Ouvir durante a tentativa.
// - lines e inventor-demonstracoes.json: o Ver exemplo, que roda sobre o tabuleiro da própria rodada
//   (as demonstrações por tipo valem para os três níveis).
//
// Substituição textual exata por posição (jogo, rodada, campo): a mesma frase pode se repetir em outras
// rodadas e só a apontada muda. Rodar de novo só confirma que o texto novo está no lugar ("já aplicado").
// Uso, na raiz: bun docs/aulas-interativas/inventor/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts --dry
// Sem --dry, grava. Depois de aplicar, regere com
// bun docs/aulas-interativas/inventor/educacao-financeira/bibliotecas/gerar-jogos.ts (e --check) e rode
// packages/core/tests/activity-games-inventor-financas.test.ts, activity-games-inventor-intermediario.test.ts,
// activity-games-inventor-avancado.test.ts e packages/community-kids/tests/inventor-financeira.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(
  new URL('../../../../../packages/core/src/activity-games/', import.meta.url),
)
const dry = process.argv.includes('--dry')
type Tier = 'b' | 'i' | 'a'
type Kind = 'dica' | 'fato' | 'demonstração'
type Edit = {
  file: string
  path: (string | number)[]
  old: string
  neu: string
  id: string
  kind: Kind
}
const scenes = {
  b: 'inventor-cenas',
  i: 'inventor-intermediario-cenas',
  a: 'inventor-avancado-cenas',
}
const demoFile = 'inventor-demonstracoes'
const kindOf: Record<string, Kind> = {
  h: 'dica',
  cue: 'dica',
  q: 'fato',
  goal: 'fato',
  ask: 'fato',
  evidence: 'fato',
  facts: 'fato',
  forecast: 'fato',
  speech: 'fato',
  lines: 'demonstração',
}
const edits: Edit[] = []
// Campo de uma rodada (h, q, goal, ask, cue, evidence) ou item de uma lista da rodada (lines, facts...).
const round = (
  tier: Tier,
  game: number,
  r: number,
  field: string,
  old: string,
  neu: string,
  index?: number,
) =>
  edits.push({
    file: scenes[tier],
    path: [game - 1, 'rounds', r - 1, field, ...(index === undefined ? [] : [index])],
    old,
    neu,
    id: `${tier} #${game} R${r} ${field}${index === undefined ? '' : `[${index}]`}`,
    kind: kindOf[field] ?? 'fato',
  })
const hint = (tier: Tier, game: number, r: number, old: string, neu: string) =>
  round(tier, game, r, 'h', old, neu)
// words[1], words[2] (2ª lâmpada e caderno) e words[3] (a dica da justificativa).
const word = (tier: Tier, game: number, index: 1 | 2 | 3, old: string, neu: string) =>
  edits.push({
    file: scenes[tier],
    path: [game - 1, 'words', index],
    old,
    neu,
    id: `${tier} #${game} words[${index}]`,
    kind: 'dica',
  })
const why = (tier: Tier, game: number, old: string, neu: string) => word(tier, game, 3, old, neu)
const demo = (key: string, index: number, old: string, neu: string) =>
  edits.push({
    file: demoFile,
    path: [key, index],
    old,
    neu,
    id: `demonstração ${key}[${index}]`,
    kind: 'demonstração',
  })

// ---------- Básico
// ---------- Básico (fork b). Na justificativa do Inventor a lâmpada é words[3]; h volta como retorno de erro
// (no growth, o h da R3 vale para as rodadas 1 e 2). words[2] é a 2ª lâmpada da montagem e o exemplo do caderno.

// #1 a dica da justificativa repetia a alternativa certa ("unidade comum permite comparar")
why(
  'b',
  1,
  'Em reais, dá para comparar peças diferentes e conferir quanto sobra para o próximo passo.',
  'Imagine a troca do livro pelo ingresso. Como você saberia se ela é justa?',
)
// #2 R3: escolher 2 de 3 frases; dizer que a soma não muda eliminava a falsa (o teste exige "R$ 100")
hint(
  'b',
  2,
  3,
  'Procure uma saída igual à entrada. Sem tarifa, a soma continua em R$ 100.',
  'Calcule cada conta depois do envio. Antes, as duas somavam R$ 100. E depois?',
)
why(
  'b',
  2,
  'Separe o que passou de uma conta à outra do que foi para o banco.',
  'A tarifa fica em alguma das duas contas? Refaça a soma depois do pagamento.',
)
// #3 o exemplo do caderno era a pergunta da R2 com a resposta
word(
  'b',
  3,
  2,
  'A câmera já funciona. O evento é ao ar livre e pode chover. Que compra protege a gravação? Capa impermeável compatível, R$ 18.',
  'A lanterna já funciona, mas as pilhas acabaram e o passeio é à noite. O que vem primeiro: pilhas novas ou um adesivo para enfeitar?',
)
hint(
  'b',
  3,
  3,
  'Use a finalidade do projeto para decidir o que vem primeiro.',
  'Para cada frase, confira com os números e com o que ainda falta para gravar.',
)
// #4 R3: a dica da justificativa descrevia a alternativa certa
why(
  'b',
  4,
  'Separe o resultado do período do dinheiro já comprometido.',
  'Pense em duas coisas: o resultado de abril e a reserva para maio. Qual delas a conta nova muda?',
)
// #7 R3: "a fração depende do total" é o porquê da alternativa certa
why(
  'b',
  7,
  'A fração depende do total de cada turma.',
  'Calcule 50% de cada turma. Qual número fica maior?',
)
// #8 a lâmpada dizia qual base escolher (a combinação aceita)
hint(
  'b',
  8,
  1,
  'Use o preço da etiqueta depois da primeira mudança.',
  'Teste as duas bases. Na hora da segunda mudança, qual preço está na etiqueta?',
)
hint(
  'b',
  8,
  2,
  'Use o preço da etiqueta depois da primeira mudança.',
  'Teste as duas bases. Na hora da segunda mudança, qual preço está na etiqueta?',
)
round('b', 8, 2, 'lines', 'E se eu usar a nova etiqueta?', 'Agora vou testar a outra base.', 2)
why(
  'b',
  8,
  'O segundo percentual usa o preço já alterado.',
  'Sobre qual preço o aumento foi calculado? Confira nos seus quadros.',
)
// Ver exemplo do desconto (R1 do #8 e o intermediário sem lines): o exemplo termina na base certa
demo('discount', 2, 'Teste o desconto sobre o novo preço.', 'Agora teste a outra base.')
// #9 e #10: o h da R3 volta como retorno do growth (R1/R2) e dizia a base certa; words[3] dava a alternativa
hint(
  'b',
  9,
  3,
  'No regime simples, cada ganho usa o valor inicial.',
  'Confira no caderno a regra dos juros simples. Que base ela usa em cada mês?',
)
why(
  'b',
  9,
  'No regime simples, cada ganho usa o valor inicial.',
  'Pense no mês que vem. A base dos juros muda ou fica igual?',
)
hint(
  'b',
  10,
  3,
  'No segundo mês, inclua os juros anteriores na base.',
  'Confira no caderno a regra dos juros compostos. Que base ela usa no segundo mês?',
)
why(
  'b',
  10,
  'No segundo mês, inclua os juros anteriores na base.',
  'Lembre a regra dos juros simples. Que base ela usaria no segundo mês?',
)
// #13 a lâmpada da R2 parafraseava o cartão certo; o caderno trazia a pergunta da R2 com a resposta
hint(
  'b',
  13,
  2,
  'A taxa de referência influencia o crédito. Verifique também contrato, prazo e risco.',
  'Leia as duas manchetes. Alguma promete o que só cada contrato pode dizer?',
)
word(
  'b',
  13,
  2,
  'O Copom baixou a meta da Selic. Qual manchete evita prometer um resultado automático? O crédito pode ficar mais barato. Cada contrato tem condições próprias.',
  'A meta da Selic é decidida em reuniões do Copom e serve de referência para outras taxas.',
)
hint(
  'b',
  13,
  3,
  'A taxa de referência influencia o crédito. Verifique também contrato, prazo e risco.',
  'Para cada frase, pergunte: ela é um fato do caso ou uma promessa?',
)
why(
  'b',
  13,
  'Quem definiu as condições daquela parcela?',
  'Pense em quem decide cada coisa: a meta, a taxa de um banco e a parcela já combinada.',
)
// #14 R2: escolher 2 de 3; a lâmpada eliminava a frase falsa. R3: a dica era o porquê certo
hint(
  'b',
  14,
  2,
  'Separe o indicador agregado da situação de cada família.',
  'Para cada frase, pergunte: o caso traz esse dado?',
)
why(
  'b',
  14,
  'Separe o efeito do preço do efeito da quantidade.',
  'Releia o caso. O que mudou de um ano para o outro? E o que o caso não conta?',
)
// #15 o caderno respondia a linha da feira; a lâmpada da R3 era de outro assunto (prazo)
word(
  'b',
  15,
  2,
  'O grupo vai pagar o material em 15 dias. Onde os recursos ficam acessíveis a tempo? Liberação em 7 dias. Ganho previsto de R$ 1.',
  'Separar R$ 5 por semana para um passeio é poupar, mesmo sem nenhuma aplicação.',
)
hint(
  'b',
  15,
  3,
  'A data do pagamento vem antes da comparação de ganhos.',
  'Confira de onde veio cada parte do saldo: o início, a equipe e os juros.',
)
// #16 o caderno era a R2 com a resposta; a lâmpada da R3 eliminava a frase falsa
word(
  'b',
  16,
  2,
  'O emissor pagará como combinado. Lia precisa vender o título hoje e o preço caiu. Qual risco se realizou? A cotação de venda está abaixo do custo.',
  'Uma aplicação que só libera o dinheiro em 30 dias tem pouca liquidez para quem precisa pagar amanhã.',
)
hint(
  'b',
  16,
  3,
  'Separe o preço de venda do cumprimento do contrato.',
  'Compare as datas do caso. O que elas mostram e o que não mostram?',
)
// #17 o caderno respondia a linha da inflação da R2; a lâmpada da R3 decidia as frases
word(
  'b',
  17,
  2,
  'O IPCA variou. Qual dos dois contratos incorpora diretamente essa mudança? IPCA mais 3% ao ano no vencimento.',
  'Um contrato de 8% ao ano é prefixado. Um de 100% do CDI segue uma referência que pode variar.',
)
hint(
  'b',
  17,
  3,
  'Na renda fixa, a regra é combinada. O resultado e o risco dependem das condições.',
  'Para cada frase, procure no caso o que está combinado e o que pode variar.',
)
// #18 R2: a lâmpada dizia "incide na referência" (nome do cartão certo); o caderno era a R2 com a resposta
hint(
  'b',
  18,
  2,
  'O percentual incide na referência. Em contratos reais, confira a forma de acumular a taxa.',
  '110% de quê? Teste cada leitura com os números do caso.',
)
word(
  'b',
  18,
  2,
  'Uma oferta paga 110% do CDI. No modelo, o CDI do período foi 10%. Qual leitura faz sentido? Usar 1,1 vez a taxa. No exemplo simplificado, dá 11%.',
  'No mesmo mês, o IPCA e o IGP-M podem subir valores diferentes, porque olham para preços diferentes.',
)
// #19 R2: a lâmpada parafraseava o cartão certo; caderno com a resposta; R3 a lâmpada confirmava a frase certa
hint(
  'b',
  19,
  2,
  'O hábito pode existir sem a contratação de um produto.',
  'Compare cada diário com o que o aluno fez de fato. Algum conta algo que não aconteceu?',
)
word(
  'b',
  19,
  2,
  'Um aluno guardou R$ 15 em um envelope. Qual registro descreve a ação? Poupou R$ 15 sem contratar uma aplicação.',
  'Separar R$ 10 da mesada para o mês que vem é uma ação. Abrir uma caderneta é contratar um produto.',
)
hint(
  'b',
  19,
  3,
  'O hábito pode existir sem a contratação de um produto.',
  'Para cada frase, confira o que Lu e Beto fizeram de fato.',
)
// #20 R2: a lâmpada apontava o emissor; caderno com a resposta; R3 a lâmpada eliminava a frase falsa
hint(
  'b',
  20,
  2,
  'O canal de compra pode mudar sem alterar o emissor.',
  'Pense no papel de cada um: quem mostra a oferta e quem pegou o dinheiro emprestado?',
)
word(
  'b',
  20,
  2,
  'O título foi comprado pelo aplicativo de um banco. Quem deve pagar conforme o contrato público? É o emissor do título federal.',
  'Um título público pode ser comprado por aplicativos diferentes. O contrato do título continua o mesmo.',
)
hint(
  'b',
  20,
  3,
  'O canal de compra pode mudar sem alterar o emissor.',
  'Pense no papel de cada um: quem comprou, quem vendeu e quem emitiu.',
)
// #21 o caderno respondia a linha "manter o quadro de sócios" da R2
word(
  'b',
  21,
  2,
  'Uma empresa quer captar dinheiro sem admitir novos sócios. Qual emissão representa dívida? Define pagamentos ao credor sob condições contratadas.',
  'Ao comprar um CDB, você empresta ao banco, e ele promete devolver com juros na data combinada.',
)
// #22 caderno com a resposta da R2; R3: a lâmpada eliminava a frase falsa e a dica era a alternativa certa
word(
  'b',
  22,
  2,
  'Dois ativos estão no mesmo aplicativo. Qual pode ter garantia ordinária do FGC, atendidas as demais condições? Depósito elegível de banco associado.',
  'Antes de confiar numa garantia, confira três coisas: o tipo de produto, quem emitiu e o valor.',
)
hint(
  'b',
  22,
  3,
  'A cobertura depende do emissor e do produto. Ela não evita perdas de mercado.',
  'Para cada frase, pergunte: o FGC cobre esse produto? E esse tipo de perda?',
)
why(
  'b',
  22,
  'Segurança de acesso e proteção de depósitos são coisas diferentes.',
  'O selo muda o produto ou quem o emitiu?',
)
// #24 R2: a lâmpada ligava cada pedido ao cartão; caderno com a resposta; R3: a dica era a alternativa certa
hint(
  'b',
  24,
  2,
  'Uma instituição organiza o mercado. Um índice mede a evolução de uma carteira.',
  'Leia cada pedido. Ele pede um lugar ou uma medida?',
)
word(
  'b',
  24,
  2,
  'A turma quer observar como um grupo de ações variou, sem comprar nada. O que consultar? Série de valores do Ibovespa no período.',
  'Um índice funciona como a média da turma: resume muitos números num só.',
)
why(
  'b',
  24,
  'O índice resume um conjunto. Procure o dado individual.',
  'O índice caiu e algumas ações subiram. O que isso diz sobre olhar só o índice?',
)
// #25 R2: a lâmpada descartava o cartão errado; caderno com a resposta; R3: a lâmpada eliminava a frase falsa
hint(
  'b',
  25,
  2,
  'Desconfie da pressa. Nunca envie o código recebido para outra pessoa.',
  'Leia cada caminho. Ele protege seus dados ou os entrega a alguém?',
)
word(
  'b',
  25,
  2,
  'Chegou um pedido de confirmação por link. Qual caminho preserva seus dados? Pare, chame um adulto e abra o site oficial por conta própria.',
  'Antes de assinar, some o preço, a entrega e o que vai se repetir nos próximos meses.',
)
hint(
  'b',
  25,
  3,
  'Desconfie da pressa. Nunca envie o código recebido para outra pessoa.',
  'Confira cada frase com os números do caso e com o que é seguro fazer.',
)
// #26 R1/R2: com a meta, a lâmpada fechava a combinação (cupom fora); R3: a dica era a alternativa certa
hint(
  'b',
  26,
  1,
  'Veja se o pedido inclui o frete. O cupom ainda não vale.',
  'Releia a pergunta. Quais recibos são de material comprado hoje?',
)
hint(
  'b',
  26,
  2,
  'Veja se o pedido inclui o frete. O cupom ainda não vale.',
  'Releia a pergunta. O que entra no custo de hoje e o que fica para outra compra?',
)
hint(
  'b',
  26,
  3,
  'Leia a pergunta primeiro. Confira somando troco e pedido.',
  'Primeiro calcule o pedido com a entrega. Depois descubra o troco.',
)
why(
  'b',
  26,
  'Leia a pergunta primeiro. Confira somando troco e pedido.',
  'Pense numa conta que desfaz a subtração. A que valor ela leva de volta?',
)
// #27 e #28: o caderno era a pergunta da R2 com a resposta
word(
  'b',
  27,
  2,
  'Um fundo de pensão de empregados é uma entidade fechada de previdência complementar. Quem o supervisiona? Entidades fechadas de previdência complementar.',
  'Cada setor tem seu supervisor. Para achar o certo, descubra primeiro que tipo de instituição está no caso.',
)
word(
  'b',
  28,
  2,
  'Um contrato paga 90% do CDI. Se o IPCA variar sozinho, qual parte do contrato muda diretamente? Nenhuma. O contrato usa o CDI.',
  'Cada contrato diz qual referência segue. Para saber o que pode mudá-lo, procure essa referência escrita nele.',
)
// #29 R2: a lâmpada descartava o cartão errado; caderno com a resposta; R3 a lâmpada decidia as frases
hint(
  'b',
  29,
  2,
  'Poder sacar hoje e completar o ciclo de remuneração são condições diferentes.',
  'Marque no calendário o dia do saque e a data de aniversário. Qual vem primeiro?',
)
word(
  'b',
  29,
  2,
  'A pessoa sacou todo o depósito no dia 25 de abril. Como fica aquele ciclo? O dinheiro saiu antes do dia 10 de maio. Não completou o ciclo.',
  'Quem deposita no dia 5 tem aniversário no dia 5 de cada mês. O rendimento entra nessa data.',
)
hint(
  'b',
  29,
  3,
  'Poder sacar hoje e completar o ciclo de remuneração são condições diferentes.',
  'Conte os dias entre o depósito e o saque. O ciclo chegou a fechar?',
)
// #30 R2: a lâmpada parafraseava o cartão certo; caderno com a resposta; R3 a lâmpada eliminava a frase falsa
hint(
  'b',
  30,
  2,
  'O preço antes do vencimento depende do mercado.',
  'A taxa prometida vale em que data? Pense no que acontece antes dela.',
)
word(
  'b',
  30,
  2,
  'O título promete uma taxa no vencimento. E se for vendido antes? Vale a cotação atual, que pode ser menor que o valor pago.',
  'O Tesouro Selic, o Prefixado e o IPCA+ têm regras diferentes para chegar ao valor do vencimento.',
)
hint(
  'b',
  30,
  3,
  'O preço antes do vencimento depende do mercado.',
  'Para cada frase, confira com a regra de cada título.',
)
// #32 R2: a lâmpada apontava o horário certo; caderno com a resposta; R3 lâmpada e dica davam a resposta
hint(
  'b',
  32,
  2,
  'A última meia hora antes da pausa ainda serve.',
  'Teste os horários e leia o aviso de cada um. Qual é o último que ainda dá certo?',
)
word(
  'b',
  32,
  2,
  'Há uma pausa fictícia das 13h às 15h. O pedido precisa ser enviado antes das 14h. Que horário funciona? Serviço aberto antes da manutenção.',
  'Uma loja fecha para almoço das 12h às 13h. Quem chega às 12h15 precisa esperar a reabertura.',
)
hint(
  'b',
  32,
  3,
  'Os horários são do exercício. Consulte as condições próprias de cada título.',
  'Para cada frase, pergunte: o que as duas telas mostram de verdade?',
)
why(
  'b',
  32,
  'Distingua a hora do pedido da hora do crédito.',
  'Pense em tudo o que precisa acontecer até a conta ser paga às 15h30.',
)
// #33 R2: a lâmpada descartava o cartão errado; caderno com a resposta; R3 lâmpada e dica davam a resposta
hint(
  'b',
  33,
  2,
  'O setor de referência não transfere a propriedade do imóvel ou da produção.',
  'Pense no que Lia comprou: um título ou um bem? Releia os dois cartões.',
)
word(
  'b',
  33,
  2,
  'Lia adquiriu uma LCA. Qual registro deve constar na carteira simulada? Crédito perante a instituição emissora.',
  'LCI e LCA têm nomes parecidos, mas ajudam a financiar setores diferentes: imóveis e agronegócio.',
)
hint(
  'b',
  33,
  3,
  'O setor de referência não transfere a propriedade do imóvel ou da produção.',
  'Para cada frase, pergunte: ela descreve o título ou um bem?',
)
why(
  'b',
  33,
  'Financiar uma atividade e comprar o bem são ações diferentes.',
  'Pense no que a LCI dá a quem a comprou. Esse direito muda com a venda do imóvel?',
)
// #34 caderno com a resposta da R2; R3 a lâmpada eliminava a frase falsa
word(
  'b',
  34,
  2,
  'O RDC é de uma cooperativa associada. Em qual mecanismo você verificaria a elegibilidade? Fundo garantidor do cooperativismo de crédito.',
  'Antes de confiar numa garantia, descubra quem recebeu o depósito: um banco ou uma cooperativa.',
)
hint(
  'b',
  34,
  3,
  'Use o tipo de instituição e verifique a associação ao fundo correto.',
  'Para cada frase, pergunte: o caso mostra isso ou é uma suposição?',
)
// #35 caderno com a resposta da R2; R3 a lâmpada eliminava a frase falsa e a dica era a alternativa certa
word(
  'b',
  35,
  2,
  'Qual documento ajuda a verificar a cobertura de um CDB? Produto, banco, grupo e associação ao fundo.',
  'Um aplicativo pode vender CDB, ações e fundos. Cada produto tem a própria regra de proteção.',
)
hint(
  'b',
  35,
  3,
  'O mesmo canal pode distribuir ativos com proteções diferentes.',
  'Para cada frase, pense no que é cada ativo e no que o FGC cobre.',
)
why(
  'b',
  35,
  'Uma ação é uma participação na empresa. Confira o que a garantia cobre.',
  'Releia o que caiu. Esse produto está entre os que o FGC cobre?',
)
// #36 R2: o Ver exemplo contava o resultado ("A renda caiu"); R3 a lâmpada era as duas frases certas
round(
  'b',
  36,
  2,
  'lines',
  'A renda caiu. Vou liberar outra sala.',
  'Observe a renda. Vou liberar outra sala.',
  1,
)
hint(
  'b',
  36,
  3,
  'A política e os ativos distinguem os fundos. O último rendimento não garante o próximo.',
  'Para cada frase, pergunte: o caso sustenta isso ou é um palpite?',
)
why(
  'b',
  36,
  'Procure a receita que pode deixar de entrar.',
  'Pense no caminho do dinheiro, do imóvel até o fundo. Que dado mostra esse caminho?',
)
// #37 caderno com a resposta da R2; R3 lâmpada e dica apontavam as certas
word(
  'b',
  37,
  2,
  'Um ETF acompanha um índice de títulos públicos. O que a sigla permite concluir? O índice seguido pode ser de renda fixa.',
  'Um BDR é negociado no Brasil, mas representa algo de fora, como a ação de uma empresa estrangeira.',
)
hint(
  'b',
  37,
  3,
  'Leia qual índice o fundo segue. Um BDR, por sua vez, representa outro ativo.',
  'Para cada frase, confira com o que a tela mostra.',
)
why(
  'b',
  37,
  'Siga a referência específica desse fundo.',
  'O que há dentro desse ETF? Pense no que faz isso mudar de preço.',
)
// #39 R2: a lâmpada dizia a faixa certa
hint(
  'b',
  39,
  2,
  'Na igualdade vale a faixa de até 8,5%. A TR também entra na remuneração.',
  'Leia com atenção as palavras “até” e “acima de”. Onde fica exatamente 8,5%?',
)
// #41 R1: as duas contas da lâmpada davam exatamente os dois recibos certos
hint(
  'b',
  41,
  1,
  'Multiplique o gasto semanal por quatro. Divida a despesa anual por doze.',
  'Transforme cada gasto em um valor por mês. Cuidado para não contar o mesmo gasto duas vezes.',
)
// #42 R2: o Ver exemplo (demonstração race, só usada aqui) dizia a diferença do mês 2
demo(
  'race',
  2,
  'Surgiu uma diferença de 34 centavos. Vou voltar ao primeiro mês.',
  'Surgiu uma diferença. Vou voltar ao primeiro mês.',
)
// #46 o caderno repetia a alternativa certa da R3; a lâmpada e a dica eliminavam a falsa
word(
  'b',
  46,
  2,
  'Verifique quem promete pagar, o que está coberto, o limite restante e o prazo do ressarcimento.',
  'Duas ofertas com a mesma taxa podem ter emissores e garantias diferentes.',
)
hint(
  'b',
  46,
  3,
  'Compare o responsável e as condições da garantia. A projeção sozinha é insuficiente.',
  'Para cada frase, pergunte: o caso mostra isso ou só supõe?',
)
why(
  'b',
  46,
  'Compare o responsável e as condições da garantia. A projeção sozinha é insuficiente.',
  'A taxa mudou. O que mais pode ser diferente entre as duas ofertas?',
)

// ---------- Intermediário
// ---------- Intermediário (fork i)
// #4 A dica dizia o que entra e o que fica de fora (e a resposta da previsão da R2).
for (const r of [1, 2])
  hint(
    'i',
    4,
    r,
    'O extra aumenta o caixa. A entrega é de outro mês.',
    'Leia a data de cada recibo. Depois veja se o valor entra ou sai.',
  )
// #6 A dica da justificativa fazia a conta.
round(
  'i',
  6,
  2,
  'cue',
  'Some o novo aporte a R$ 95 e compare com R$ 110.',
  'Parta do saldo da terceira semana e acrescente só o que entrou na quarta. Chegou à meta?',
)
// #7 "Metade das 30" já era a resposta.
round(
  'i',
  7,
  2,
  'cue',
  'Só metade das 30 novas precisa entrar na seleção.',
  'Com mais figurinhas, a metade cresce. Qual é a nova metade? Quanto você já separou?',
)
// #8 A dica dizia a base do desconto; a da justificativa repetia a alternativa certa.
for (const r of [1, 2])
  hint(
    'i',
    8,
    r,
    'Use o preço depois da primeira mudança.',
    'Aplique o aumento. Depois compare o desconto calculado em cada base.',
  )
for (const r of [1, 2])
  round('i', 8, r, 'lines', 'Teste o desconto sobre o novo preço.', 'Agora teste a outra base.', 2)
round(
  'i',
  8,
  2,
  'cue',
  'O cupom substitui o desconto. Retire o valor fixo do preço com aumento.',
  'O cupom entra no lugar do desconto. Ele é um valor fixo ou uma porcentagem?',
)
why(
  'i',
  8,
  'O desconto incide sobre o preço com aumento.',
  'Pense no valor sobre o qual os 10% foram calculados em cada mudança.',
)
// #9 e #10 A dica dizia qual base escolher. No growth, o h da R3 também volta como retorno das R1 e R2.
for (const r of [1, 2])
  hint(
    'i',
    9,
    r,
    'No simples, retome o valor inicial.',
    'Releia a regra do regime simples no caderno. Depois teste cada base.',
  )
hint(
  'i',
  9,
  3,
  'No simples, calcule os dois ganhos sobre o capital inicial.',
  'Releia a regra do regime simples. Qual valor serve de base em cada período?',
)
round(
  'i',
  9,
  2,
  'cue',
  'Procure o ganho de um só mês sobre o capital inicial.',
  'O regime e a taxa não mudaram. Como foi calculado cada ganho até aqui?',
)
why(
  'i',
  9,
  'No simples, calcule os dois ganhos sobre o capital inicial.',
  'Lembre a regra do simples. A base muda de um período para outro?',
)
for (const r of [1, 2])
  hint(
    'i',
    10,
    r,
    'No composto, os juros anteriores também rendem.',
    'Releia a regra do regime composto no caderno. Depois teste cada base.',
  )
hint(
  'i',
  10,
  3,
  'Use o saldo já atualizado antes de calcular os próximos juros.',
  'Releia a regra do regime composto. Qual valor serve de base no segundo período?',
)
round(
  'i',
  10,
  2,
  'cue',
  'Na terceira rodada, use o saldo que fechou a segunda.',
  'O regime não mudou. Qual saldo serve de base para o terceiro mês?',
)
// #14 A dica dizia que a farinha fica fora; a da justificativa era a alternativa certa.
hint(
  'i',
  14,
  1,
  'O preço do pão já inclui a farinha.',
  'Para cada valor, pergunte: é produção final ou já foi contado em outro?',
)
why(
  'i',
  14,
  'Para saber quem recebeu, compare os grupos.',
  'O total da vila mostra como a renda foi dividida?',
)
// #17 A dica da justificativa fazia a conta do índice de 6%.
why(
  'i',
  17,
  '100% de uma referência corresponde à referência inteira.',
  'Releia o contrato: 100% de quê? Quanto vale esse índice no fim?',
)
// #18 A dica dizia quantos blocos usar.
hint(
  'i',
  18,
  1,
  'Cada bloco vale um décimo do CDI. Use dez blocos para representar 100% dele.',
  'Cada bloco vale um décimo do CDI. Quantos blocos formam o CDI inteiro?',
)
// #22 A dica da justificativa repetia a alternativa certa.
why(
  'i',
  22,
  'Leia quem emite o produto e qual regra o abrange.',
  'Trocar de aplicativo muda o produto ou quem o emitiu?',
)
// #23 A dica e a da justificativa davam a conta montada.
for (const r of [1, 2])
  hint(
    'i',
    23,
    r,
    'Some a distribuição à venda A e desconte a compra.',
    'Pense em tudo o que entrou com a participação e no que saiu na compra.',
  )
round(
  'i',
  23,
  2,
  'cue',
  'Some a distribuição à venda de B e subtraia a compra.',
  'Faça para B o mesmo caminho que deu o ganho de A.',
)
// #24 A dica da justificativa era a alternativa certa.
why(
  'i',
  24,
  'Acompanhar uma referência também expõe a quedas.',
  'Se o fundo segue o índice, o que acontece com ele quando o índice muda?',
)
// #29 A dica apontava o cartão certo e a alternativa certa da justificativa.
hint(
  'i',
  29,
  2,
  'Procure o lançamento, a data e a descrição.',
  'Abra os dois cartões. Qual deles registra algo que já aconteceu?',
)
why(
  'i',
  29,
  'Procure o lançamento, a data e a descrição.',
  'Pense no que é prova e no que é só previsão.',
)
// #5, #11 e #40 A dica da justificativa ditava a operação inteira e eliminava as alternativas.
round(
  'i',
  5,
  2,
  'cue',
  'Divida o total entregue de A pelo número de cadernos de A.',
  'Para achar o preço por caderno, que total de A você deve usar?',
)
round(
  'i',
  11,
  2,
  'cue',
  'Separe os juros do valor pago. O restante reduz a dívida.',
  'A parcela tem duas partes. Qual delas diminui a dívida?',
)
round(
  'i',
  40,
  2,
  'cue',
  'Desconte do limite global o que já foi pago nessa janela.',
  'O teto global vale para toda a janela de quatro anos. Quanto dele já foi usado?',
)
// #34 A 2ª lâmpada da montagem (o exemplo do caderno) dizia o plano certo da R2.
word(
  'i',
  34,
  2,
  'No banco associado, consulte as condições do FGC. Na cooperativa associada, verifique as regras do FGCoop.',
  'Um recibo de banco e um de cooperativa podem ter fundos garantidores diferentes. Confira o emissor de cada um.',
)
// #38 Mesma dica do #23; a da justificativa dava a conta.
for (const r of [1, 2])
  hint(
    'i',
    38,
    r,
    'Some a distribuição à venda A e desconte a compra.',
    'Pense em tudo o que entrou com a participação e no que saiu na compra.',
  )
round(
  'i',
  38,
  2,
  'cue',
  'Compra e distribuição foram iguais. Compare os dois preços de venda.',
  'De A para B, o que mudou e o que ficou igual?',
)
// #39 A dica dizia quantos blocos usar; a da justificativa apontava a alternativa certa.
hint(
  'i',
  39,
  1,
  'Dez blocos representam a referência inteira, antes de aplicar a regra da poupança.',
  'Quantos blocos formam a referência inteira? Ainda não aplique a regra da poupança.',
)
why(
  'i',
  39,
  'Sete décimos da meta anual ainda são uma referência anual.',
  'Releia a regra da poupança no caderno. O que acontece depois dos 70%?',
)
// #1 R2 O Ver exemplo nomeava a banca certa e mostrava a compra feita com ela.
round(
  'i',
  1,
  2,
  'lines',
  'Há R$ 1 na carteira. Vou testar a banca que paga R$ 7.',
  'Há R$ 1 na carteira. Vou testar uma das bancas.',
  0,
)
round(
  'i',
  1,
  2,
  'lines',
  'Agora há R$ 8. Vou pagar a bola.',
  'Veja a carteira. Vou tentar pagar a bola.',
  1,
)
round(
  'i',
  1,
  2,
  'lines',
  'Leo recebeu a bola de volta. Os R$ 8 voltaram para Lia.',
  'Leo recebeu a bola de volta e o dinheiro voltou para Lia.',
  3,
)
// #41 A dica e a da justificativa davam a conta; a da justificativa da R3 dizia para arredondar para cima.
hint(
  'i',
  41,
  2,
  'Desconte o que já está guardado e divida o restante pelos oito meses.',
  'Quanto ainda falta para a meta? Em quantos meses você vai juntar?',
)
round(
  'i',
  41,
  2,
  'cue',
  'O dinheiro separado para a meta já tem destino. Subtraia o aporte do disponível.',
  'O dinheiro do aporte já tem destino. Quanto fica livre para gastar?',
)
why(
  'i',
  41,
  'Considere só o que falta. Se sobrarem frações de centavo, arredonde para cima.',
  'Considere só o que falta. Com frações de centavo, que valor garante que nada falte?',
)
// #42 A dica da justificativa fazia a comparação; a da R3 era a regra que responde.
round(
  'i',
  42,
  2,
  'cue',
  'Compare 1% de R$ 1.000 com 1% do saldo composto.',
  'No mês seguinte, qual ganho será maior, o do simples ou o do composto? Por quê?',
)
why(
  'i',
  42,
  'No composto, cada saldo passa a ser a base do mês seguinte.',
  'Releia a regra do composto no caderno e pense no fim do primeiro mês.',
)
// #43 A dica da justificativa era o cálculo que separa as alternativas.
why(
  'i',
  43,
  'Divida os fatores acumulados sem arredondar. Tire 1 e converta em porcentagem.',
  'O ganho real compara quantas cestas o dinheiro compra. Como você mediu isso nas rodadas anteriores?',
)
// #45 R1 O Ver exemplo anunciava a massa da resposta.
round(
  'i',
  45,
  1,
  'lines',
  'Agora há 1.350 g úteis. Vou retirar um pacote.',
  'Veja a massa útil agora. Vou retirar um pacote.',
  2,
)
// #46 R2 O Ver exemplo anunciava a resposta; a dica da justificativa era a alternativa certa.
round(
  'i',
  46,
  2,
  'lines',
  'Agora a perda é de 10%. Vou recuar um passo.',
  'Veja o retorno agora. Vou recuar um passo.',
  2,
)
round(
  'i',
  46,
  2,
  'cue',
  'Quem empresta pode cobrar o combinado, mas o devedor pode atrasar.',
  'Compare o papel de quem empresta com o de quem é sócio.',
)

// ---------- Avançado
// ---------- Avançado (Inventor). h = 1ª lâmpada da montagem; se words[2] === h, a 2ª é words[1].
// words[3] = lâmpada da justificativa (sem cue) e retorno da justificativa errada; cue vem antes quando existe.

// #2 Quem decide a taxa?
round(
  'a',
  2,
  2,
  'cue',
  'O banco define condições da oferta e deve informá-las ao cliente.',
  'Releia as fichas. Quem cuida de cada empréstimo e quem cuida da meta nacional?',
)

// #3 O brinde vale a pena?
round(
  'a',
  3,
  2,
  'cue',
  'Some o novo preço do estojo aos R$ 36 do kit.',
  'Refaça o preço dos dois avulsos com o estojo em promoção. Depois compare com o conjunto.',
)

// #4 O saldo escondido (o exemplo termina no desconto certo: a fala não diz que é o valor exato)
round('a', 4, 2, 'lines', 'Desconto · R$ 5. Valor exato.', 'Desconto · R$ 5. Observe o saldo.', 1)

// #7 Metade de quanto? (R2: h deixa de ser igual a words[2]; a 2ª lâmpada passa a ser words[2])
hint(
  'a',
  7,
  2,
  'Cada quarto de A vale 20. Cada quarto de B vale 40.',
  'Descubra quantas peças vale um quarto de cada coleção. Depois junte quartos até 40.',
)

// #9 Descubra a origem
round(
  'a',
  9,
  2,
  'cue',
  'O quinto ganho ainda usa os R$ 200 iniciais.',
  'Em juros simples, sobre qual valor é calculado o próximo ganho?',
)

// #12 O que o saldo compra
hint(
  'a',
  12,
  3,
  'Compare quantas cestas cabiam antes e depois. Divida 110 por 105 antes de arredondar.',
  'Compare quantas cestas o saldo comprava antes e quantas compra depois. Cuidado ao arredondar.',
)

// #13 Além da Selic
hint(
  'a',
  13,
  3,
  'A Selic é referência. Preço e risco do crédito também importam.',
  'Leia cada frase. O que os dois números do caso mostram e o que não mostram?',
)
why(
  'a',
  13,
  'A Selic é referência. Preço e risco do crédito também importam.',
  'A meta caiu. Isso já diz quanto o banco vai cobrar?',
)

// #16 Proteção contra quê?
round(
  'a',
  16,
  2,
  'cue',
  'Pense no que impede a conversão em dinheiro hoje.',
  'O emissor está pagando. O que acontece quando ninguém quer comprar?',
)

// #18 Referência em aberto
round(
  'a',
  18,
  2,
  'cue',
  'A proporção é conhecida. O próximo CDI ainda não.',
  'Pense no que o contrato fixa e no que pode mudar no próximo período.',
)
hint(
  'a',
  18,
  3,
  'Uma proporção conhecida pode depender de uma referência que ainda vai variar.',
  'Leia cada frase. O que o contrato já define e o que ainda depende do futuro?',
)

// #19 A data do depósito
hint(
  'a',
  19,
  2,
  'Nos depósitos novos, até 8,5% ao ano inclusive, vale 70% da meta anual mensalizada, além da TR.',
  'Nos depósitos novos, com meta até 8,5% ao ano, vale 70% da meta mensalizada, além da TR. Acima disso, vale 0,5% ao mês. Onde fica exatamente 8,5%?',
)
round(
  'a',
  19,
  2,
  'cue',
  'Calcule 70% da taxa de 8% antes de convertê-la para o mês.',
  'Que parte da meta anual a regra usa? Aplique essa parte antes de passar para o mês.',
)
why(
  'a',
  19,
  'Nos depósitos novos, até 8,5% ao ano inclusive, vale 70% da meta anual mensalizada, além da TR.',
  'Primeiro veja a data do depósito. Depois compare a meta de 8% com o limite da regra.',
)

// #20 Cada título, uma regra
why(
  'a',
  20,
  'Confira se o fluxo de recebimentos atende ao objetivo.',
  'Releia as opções. Qual delas fala do que o objetivo precisa?',
)

// #21 Para quem vai o dinheiro?
round(
  'a',
  21,
  2,
  'cue',
  'Consulte a instituição que assumiu a dívida.',
  'Pense no que continua igual quando só a vitrine muda.',
)
why(
  'a',
  21,
  'Diferencie o emissor da instituição que distribui o produto.',
  'Trocar a vitrine muda quem assumiu a dívida?',
)

// #28 110% de quê?
round(
  'a',
  28,
  2,
  'cue',
  'Multiplique a referência por 0,90.',
  'Pense no que 90% de uma taxa significa no modelo. Use a referência nova.',
)
hint(
  'a',
  28,
  3,
  'Multiplique a referência por 1,10. A regra não é uma promessa de ganho sobre o capital.',
  'Calcule a taxa do contrato com o CDI do caso. Depois veja o que ela faz com R$ 100.',
)
why(
  'a',
  28,
  'Multiplique a referência por 1,10. A regra não é uma promessa de ganho sobre o capital.',
  'Lembre o que 110% de uma taxa significa no modelo. Aplique à referência nova.',
)

// #31 Renda com fim (h e words[2] trocam juntos: continuam iguais, a 2ª lâmpada segue sendo words[1])
hint(
  'a',
  31,
  1,
  'De cada R$ 120, retire R$ 20 para encontrar o capital devolvido.',
  'Um pagamento junta capital devolvido e rendimento. Se você sabe o rendimento, como acha o capital?',
)
hint(
  'a',
  31,
  2,
  'De cada R$ 120, retire R$ 20 para encontrar o capital devolvido.',
  'Um pagamento junta capital devolvido e rendimento. Se você sabe o rendimento, como acha o capital?',
)
word(
  'a',
  31,
  2,
  'De cada R$ 120, retire R$ 20 para encontrar o capital devolvido.',
  'Um pagamento junta capital devolvido e rendimento. Se você sabe o rendimento, como acha o capital?',
)
round(
  'a',
  31,
  2,
  'cue',
  'Multiplique a parcela de capital por 24.',
  'Use o capital de cada pagamento e o número de pagamentos.',
)

// #32 Leia as condições
why(
  'a',
  32,
  'Confirme as condições atuais na fonte oficial antes de contar com o recurso.',
  'Pense no dia em que o dinheiro será usado. O que precisa estar certo até lá?',
)

// #33 Por trás da sigla
why(
  'a',
  33,
  'Saiba a partir de quando pode pedir o dinheiro e quando ele chega.',
  'Se a data de uso chega antes, o que pode impedir de ter o dinheiro?',
)

// #35 Marcas diferentes
hint(
  'a',
  35,
  3,
  'Marcas comerciais diferentes podem compartilhar um mesmo limite.',
  'Agrupe os créditos pelo conglomerado. Depois leia cada frase.',
)

// #36 O mês seguinte
round(
  'a',
  36,
  2,
  'cue',
  'Some os dois pagamentos por cota e multiplique pela quantidade.',
  'Quanto entrou por cota nos dois meses? Depois pense nas cinco cotas.',
)

// #37 O que o BDR representa?
hint(
  'a',
  37,
  3,
  'Investigue o ativo representado e também a moeda de referência.',
  'Leia cada frase. O que a ficha informa e o que ainda falta saber?',
)

// #38 O pagamento vai repetir?
round(
  'a',
  38,
  2,
  'cue',
  'O que já ocorreu não determina uma distribuição futura.',
  'O caso fala de abril. Ele traz algum dado sobre maio?',
)

// #41 O plano da equipe
round(
  'a',
  41,
  2,
  'cue',
  'Cada real separado para a meta deixa de estar livre naquele mês.',
  'Se o depósito sobe e a renda não muda, de onde sai esse dinheiro?',
)

// #42 Duas curvas de juros
why(
  'a',
  42,
  'Só depois do primeiro período os juros acumulados mudam a base.',
  'Pense no primeiro mês. Os dois regimes partem de qual base?',
)

// ---------- Ver exemplo dos bilhetes (R1): o exemplo põe a ficha certa no primeiro bilhete e a fala
// dizia o nome dela. O nome sai da fala; a mecânica fica (pendência).
for (const [game, ficha] of [
  [2, 'Banco'],
  [13, 'Selic'],
  [15, 'Liquidez'],
  [16, 'Crédito'],
  [17, 'Compra'],
  [19, 'Poupar'],
  [20, 'Selic'],
  [21, 'CDB'],
  [24, 'FII'],
  [25, 'Pressão'],
  [26, 'Hipótese'],
  [27, 'Banco'],
  [30, 'Selic'],
  [32, 'Referência'],
  [33, 'LCI'],
  [34, 'RDB'],
  [36, 'FII'],
  [37, 'BDR'],
] as const)
  round(
    'a',
    game,
    1,
    'lines',
    `Escolhi a ficha ${ficha}. Vou encaixá-la.`,
    'Escolhi uma ficha para testar. Vou encaixá-la.',
    1,
  )

// ---------- Mesma frase em outra rodada: a lâmpada da justificativa mudou, mas a lâmpada da montagem da
// rodada com a justificativa repetia a alternativa certa (ou o porquê dela) antes da tentativa.
hint(
  'i',
  24,
  3,
  'Acompanhar uma referência também expõe a quedas.',
  'Leia cada frase e pense no que o ETF tenta acompanhar.',
)
hint(
  'i',
  42,
  3,
  'No composto, cada saldo passa a ser a base do mês seguinte.',
  'Compare os dois regimes mês a mês. Em qual deles os juros entram na conta seguinte?',
)
hint(
  'a',
  19,
  3,
  'Nos depósitos novos, até 8,5% ao ano inclusive, vale 70% da meta anual mensalizada, além da TR.',
  'Primeiro veja a data de cada depósito. Depois procure a regra que vale para cada um.',
)
hint(
  'a',
  42,
  3,
  'Só depois do primeiro período os juros acumulados mudam a base.',
  'Volte à tabela. Em que mês as duas curvas começam a se separar?',
)

// ---------- Ver exemplo das fichas: o exemplo põe no primeiro bilhete a ficha certa da própria rodada, e a
// fala dizia o nome dela. O nome sai da fala; a mecânica fica (pendência no REVIEW).
const neutral = 'Escolhi uma ficha para testar. Vou colocá-la no bilhete.'
for (const tier of ['b', 'i', 'a'] as const) {
  const games: { rounds: Record<string, unknown>[] }[] = JSON.parse(
    readFileSync(`${dir + scenes[tier]}.json`, 'utf8'),
  )
  for (const [gi, g] of games.entries())
    for (const [ri, r] of g.rounds.entries()) {
      if (r.kind !== 'link' || !Array.isArray(r.lines)) continue
      const pick = (r.example as [string, number][])[0]
      const rows = r.rows as [string, string, string][]
      if (pick?.[0] !== 'pick' || !rows[pick[1]]) throw new Error(`${tier} #${gi + 1} sem pick`)
      const old = `Escolhi esta ficha. ${rows[pick[1]][1]}. Vou colocá-la no bilhete.`
      const now = (r.lines as string[])[1]
      if (now !== old && now !== neutral) continue
      round(tier, gi + 1, ri + 1, 'lines', old, neutral, 1)
    }
}

// ---------- Aplicação: troca a ocorrência exata da posição apontada.
function at(doc: unknown, path: (string | number)[]) {
  let v = doc as Record<string | number, unknown>
  for (const k of path) v = v?.[k] as Record<string | number, unknown>
  return v as unknown
}
// Todas as folhas de texto na ordem do arquivo (a ordem do JSON.parse é a do texto: chaves não numéricas).
function leaves(v: unknown, path: (string | number)[] = [], out: [string, string][] = []) {
  if (typeof v === 'string') out.push([path.join('/'), v])
  else if (Array.isArray(v)) for (const [i, x] of v.entries()) leaves(x, [...path, i], out)
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) leaves(x, [...path, k], out)
  return out
}
const seen = new Set<string>()
for (const e of edits) {
  const key = `${e.file} ${e.path.join('/')}`
  if (seen.has(key)) throw new Error(`${e.id}: posição repetida no registro`)
  seen.add(key)
}
const files = new Map<string, string>()
const log: string[] = []
const count: Record<string, number> = {}
for (const e of edits) {
  const file = `${dir + e.file}.json`
  let src = files.get(file) ?? readFileSync(file, 'utf8')
  const doc = JSON.parse(src)
  const now = at(doc, e.path)
  const tier = e.file === demoFile ? 'demonstrações' : e.id.slice(0, 1)
  const tally = `${tier} ${e.kind}`
  count[tally] = (count[tally] ?? 0) + 1
  if (now === e.neu) {
    log.push(`${e.id} | já aplicado`)
    continue
  }
  if (now !== e.old) throw new Error(`${e.id}: esperava "${e.old}", achei "${String(now)}"`)
  const all = leaves(doc)
  const same = all.filter(([, s]) => s === e.old)
  const nth = same.findIndex(([p]) => p === e.path.join('/'))
  const quoted = JSON.stringify(e.old)
  const parts = src.split(quoted)
  if (parts.length - 1 !== same.length)
    throw new Error(`${e.id}: ${same.length} textos iguais no JSON, ${parts.length - 1} no arquivo`)
  src =
    parts.slice(0, nth + 1).join(quoted) + JSON.stringify(e.neu) + parts.slice(nth + 1).join(quoted)
  if (at(JSON.parse(src), e.path) !== e.neu) throw new Error(`${e.id}: troca fora do lugar`)
  files.set(file, src)
  log.push(`${e.id} | ${e.old} -> ${e.neu}`)
}
// O mesmo texto antigo em outros arquivos do Inventor: no gabarito só aparece depois de acertar.
const others = [
  'inventor-gabarito',
  'inventor-intermediario-gabarito',
  'inventor-avancado-gabarito',
  ...Object.values(scenes),
  demoFile,
]
const kept = new Set<string>()
for (const e of edits)
  for (const f of others) {
    const src = files.get(`${dir + f}.json`) ?? readFileSync(`${dir + f}.json`, 'utf8')
    for (const [p, s] of leaves(JSON.parse(src)))
      if (s === e.old) kept.add(`${f} ${p} | mantido: ${e.old}`)
  }
for (const [p, s] of files) if (!dry) writeFileSync(p, s)
console.log(log.join('\n'))
console.log(`\n${kept.size} textos antigos que continuam em outros lugares:`)
console.log([...kept].join('\n'))
console.log('\nPor nível e tipo:', JSON.stringify(count))
console.log(edits.length, 'substituições em', files.size, 'arquivos', dry ? '(simulação)' : '')
