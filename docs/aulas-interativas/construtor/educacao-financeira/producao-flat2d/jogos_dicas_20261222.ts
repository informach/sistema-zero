// Registro da revisão de 22/12/2026 dos textos dos jogos de Educação financeira do Construtor (básico,
// intermediário e avançado): dicas, enunciados, metas, perguntas e falas de demonstração que davam a resposta
// antes da hora. Mesmo critério da Vila das Moedas do Explorador (producao-flat2d/vila_dicas_20261222.ts):
// o que aparece antes ou durante a tentativa pode dar a pista, o dado e o caminho, nunca o resultado, a
// combinação aceita, a alternativa certa da justificativa nem a conta pronta. Mecânica, números, opções,
// accepted, reason, bounds, init, labels, example, proof, chaves e ordem não mudam.
//
// Quando cada texto aparece (board.js, intermediario.js e avancado.js no member-shell, evaluate.ts no core):
// - h: a lâmpada; no básico também na justificativa; no avançado, a 2ª lâmpada da montagem é words[2];
//   depois de um erro, o retorno do avaliador costuma terminar nele.
// - words[3]: a lâmpada da justificativa no intermediário e no avançado (e o retorno de uma justificativa
//   errada). words[0..2] são o caderno de palavras e não mudam aqui.
// - lines/demonstrações: o Ver exemplo, que roda sobre o tabuleiro da própria rodada.
// - gabarito (explanation, lesson): depois de acertar. Quando o texto antigo também está lá, ele fica.
//
// Substituição textual exata por posição (jogo, rodada, campo): a mesma frase pode se repetir em outras
// rodadas e só a apontada muda. Rodar de novo só confirma que o texto novo está no lugar ("já aplicado").
// Uso, na raiz: bun docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts --dry
// Depois de aplicar, regere com bibliotecas/gerar-jogos.ts (e --check) e rode
// packages/core/tests/activity-games-construtor-financas.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(
  new URL('../../../../../packages/core/src/activity-games/', import.meta.url),
)
const dry = process.argv.includes('--dry')
type Tier = 'b' | 'i' | 'a'
type Kind = 'dica' | 'fato' | 'fala' | 'demonstração'
type Edit = {
  file: string
  path: (string | number)[]
  old: string
  neu: string
  id: string
  kind: Kind
}
const scenes = {
  b: 'construtor-cenas',
  i: 'construtor-intermediario-cenas',
  a: 'construtor-avancado-cenas',
}
const demoFiles = {
  b: 'construtor-demonstracoes',
  i: 'construtor-intermediario-demonstracoes',
  a: 'construtor-avancado-demonstracoes',
}
const kindOf: Record<string, Kind> = {
  h: 'dica',
  words: 'dica',
  q: 'fato',
  goal: 'fato',
  ask: 'fato',
  lines: 'demonstração',
}
const edits: Edit[] = []
// Campo de uma rodada (h, q, goal, ask) ou item de uma lista da rodada (lines).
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
// words[3]: a dica da justificativa no intermediário e no avançado.
const why = (tier: Tier, game: number, old: string, neu: string) =>
  edits.push({
    file: scenes[tier],
    path: [game - 1, 'words', 3],
    old,
    neu,
    id: `${tier} #${game} words[3]`,
    kind: 'dica',
  })
const demo = (tier: Tier, key: string, index: number, old: string, neu: string) =>
  edits.push({
    file: demoFiles[tier],
    path: [key, index],
    old,
    neu,
    id: `${tier} demonstração ${key}[${index}]`,
    kind: 'demonstração',
  })

// ---------- Básico (a dica também aparece na justificativa)
round(
  'b',
  6,
  3,
  'ask',
  'O cofrinho passou de R$ 8 para R$ 13 só com o seu depósito. Houve rendimento?',
  'O cofrinho passou de R$ 8 para R$ 13 na semana em que você depositou R$ 5. Houve rendimento?',
)
hint(
  'b',
  14,
  3,
  'O valor do pão já inclui a farinha. A revenda do objeto usado não é produção nova.',
  'Para cada item, pergunte: ele é produção final deste ano ou já foi contado em outro?',
)
round(
  'b',
  14,
  3,
  'goal',
  'Marque só a produção final deste ano. A bicicleta é de outro ano.',
  'Marque só a produção final deste ano. Toque de novo para retirar.',
)
hint(
  'b',
  20,
  3,
  'Num título público federal, você empresta ao governo federal. O Tesouro Nacional assume a dívida.',
  'Para cada caso, procure quem emitiu a dívida.',
)
hint(
  'b',
  22,
  3,
  'Procure dados sobre o produto, a instituição e o valor.',
  'Para cada pista, pergunte: ela muda a regra de cobertura?',
)
hint(
  'b',
  25,
  3,
  'Antes de comparar preços, proteja seus dados e procure ajuda.',
  'Leia cada ação. Quais protegem seus dados e quais os entregam?',
)
hint(
  'b',
  27,
  3,
  'A CVM supervisiona o mercado de valores mobiliários. O Banco Central supervisiona bancos. A bolsa organiza negociações.',
  'Para cada caso, leia qual é a atividade. Depois procure quem cuida dela.',
)
hint(
  'b',
  29,
  3,
  'Antes do aniversário, a retirada pode perder o rendimento daquele mês.',
  'Compare cada dia com a data do aniversário.',
)
round(
  'b',
  29,
  3,
  'goal',
  'Avance um dia por vez. Neste exemplo, o crédito entra no início do dia 12.',
  'Avance um dia por vez. Neste exemplo, o crédito entra logo no início do dia do aniversário.',
)
hint(
  'b',
  30,
  3,
  'Leia o combinado para o vencimento. Vender antes pode mudar o resultado.',
  'Leia o combinado de cada título. O que fica definido e o que pode variar?',
)
hint(
  'b',
  31,
  3,
  'O Educa+ paga por 5 anos e o RendA+ por 20. Conte a partir do início da renda.',
  'Lembre quanto tempo dura cada renda. Conte a partir do início dos pagamentos.',
)
hint(
  'b',
  34,
  3,
  'Neste exemplo, o RDC é da cooperativa e o RDB é do banco. O FGCoop protege depósitos elegíveis em cooperativas associadas, com limites.',
  'Neste exemplo, o RDC é da cooperativa e o RDB é do banco. Cada fundo garantidor tem regras próprias.',
)
hint(
  'b',
  35,
  3,
  'Procure os depósitos bancários elegíveis. O aplicativo é só o canal de venda.',
  'Leia o tipo de cada produto. Depois lembre o que o FGC pode cobrir.',
)
hint(
  'b',
  36,
  3,
  'FII e Fiagro são fundos. Suas cotas podem variar de preço e o rendimento não é garantido.',
  'FII e Fiagro são fundos de setores diferentes. O cotista tem uma parte do fundo.',
)
hint(
  'b',
  37,
  3,
  'O ETF busca acompanhar um índice. Um BDR é um certificado negociado no Brasil que representa um ativo do exterior.',
  'Para cada caso, separe o que é fundo, o que é certificado e o que é medida.',
)
hint(
  'b',
  40,
  3,
  'Na primeira rodada, as bases são iguais. Na seguinte, só uma das contas inclui os juros na base.',
  'Avance uma rodada por vez e compare a base de cada conta.',
)
round(
  'b',
  42,
  3,
  'ask',
  'O outro plano rende mais, mas libera um dia depois do prazo. Ele serve?',
  'O outro plano rende mais e libera o dinheiro no dia 4. Ele serve?',
)

// ---------- Intermediário
why(
  'i',
  2,
  'Procure no contrato quais imprevistos estão incluídos.',
  'O seguro cobre roubo. Isso diz algo sobre outros danos?',
)
why(
  'i',
  5,
  'Os primeiros R$ 2 de aumento acabam com a vantagem de A. Quanto ainda aumenta?',
  'Compare o aumento da entrega com a vantagem que A tinha.',
)
for (const r of [1, 2, 3])
  hint(
    'i',
    7,
    r,
    'Cada parte é um quarto do todo. Dois quartos formam a metade, ou 50%.',
    'Cada parte é um quarto do todo. Quantos quartos formam a parte pedida?',
  )
why(
  'i',
  15,
  'Procure no extrato uma entrada que venha da aplicação.',
  'Sem depósito nem saque, o que mais pode mudar o saldo?',
)
hint(
  'i',
  16,
  3,
  'Confira a data de acesso e o risco de quem deve não pagar.',
  'Veja o dia de acesso de cada plano e compare com o prazo.',
)
hint(
  'i',
  22,
  2,
  'A garantia depende do produto, da instituição associada e dos limites. Comprar no mesmo lugar não basta.',
  'Abra as duas pistas. Qual delas traz dados que mudam a garantia?',
)
why(
  'i',
  25,
  'Uma mensagem urgente pede um segredo. Quem pode ajudar você a conferir a oferta com segurança?',
  'Releia as opções. Qual delas não entrega nada da sua senha?',
)
for (const r of [1, 2, 3])
  hint(
    'i',
    29,
    r,
    'O dinheiro pode ser retirado antes do crédito. Na poupança, o valor sacado antes do aniversário perde o rendimento desse ciclo.',
    'Compare o dia escolhido com a data do aniversário. Depois decida se o rendimento já entrou.',
  )
hint(
  'i',
  30,
  3,
  'Compare os títulos na data de vencimento. Vender antes pode mudar o resultado.',
  'Leia o combinado de cada título. O que fica definido e o que pode variar?',
)
why(
  'i',
  32,
  'Compare o novo horário da pausa com o momento em que você precisa pagar.',
  'A pausa mudou de horário. O plano antigo ainda serve?',
)
hint(
  'i',
  33,
  2,
  'LCI e LCA são títulos de crédito. Nenhuma das duas entrega a posse de uma casa ou fazenda.',
  'Lembre o que a LCI é. Depois abra os dois documentos e compare.',
)
why(
  'i',
  36,
  'Pense em um mês em que ninguém alugou o prédio.',
  'O que pode mudar no prédio de um mês para o outro?',
)
why(
  'i',
  39,
  'Procure moedas que ainda estejam fora dos dois destinos.',
  'Sem mexer na meta, que moedas ainda podem mudar de destino?',
)
why(
  'i',
  42,
  'As duas datas coincidem. O dinheiro já estará disponível na hora do pagamento?',
  'As duas datas coincidem. Abrir no próprio dia do prazo é tarde demais?',
)
// O exemplo do desconto termina na base certa: a fala não aponta qual é.
demo('i', 'discount', 2, 'Teste o desconto sobre o novo preço.', 'Agora teste a outra base.')

// ---------- Avançado
hint(
  'a',
  2,
  2,
  'Quem define a oferta não decide a meta nacional.',
  'Separe o que o banco decide do que o Copom decide. Depois leia os registros.',
)
hint(
  'a',
  2,
  3,
  'Descubra quem faz a oferta e quem decide a meta nacional.',
  'Leia cada frase e confira quem tem cada papel no caso.',
)
hint(
  'a',
  3,
  2,
  'Três avulsos custam R$ 30. Refaça a conta para quatro.',
  'Calcule os avulsos para cada pedido. Depois compare com o pacote.',
)
hint(
  'a',
  4,
  2,
  'Inclua o que está na carteira e desconte a reserva. O presente ainda não chegou.',
  'Pense no que já está com você hoje e no que já tem destino.',
)
round(
  'a',
  7,
  1,
  'goal',
  'Use dois quartos de cada caixa. Compare os números obtidos.',
  'Cada toque marca um quarto da caixa. Compare os números obtidos.',
)
hint(
  'a',
  7,
  2,
  'Metade são dois quartos. O tamanho de um quarto depende do total.',
  'Quantos quartos formam a metade? O tamanho de um quarto depende do total.',
)
round(
  'a',
  8,
  2,
  'lines',
  'E se eu usar o preço que está na etiqueta agora?',
  'Agora vou testar a outra base.',
  2,
)
why(
  'a',
  9,
  'O ganho de cada período continua igual. Some mais um ao saldo de R$ 120.',
  'Compare os dois ganhos que você montou. O que entra na rodada seguinte?',
)
why(
  'a',
  10,
  'Se o primeiro ganho sair, quanto do dinheiro inicial permanece?',
  'Se o primeiro ganho sair da conta, que saldo fica para render?',
)
hint(
  'a',
  11,
  2,
  'Use o saldo, reserve a conta e tire uma parcela. As outras duas ainda vão vencer.',
  'Escolha uma só forma de pagar a bike. Depois confira o que vence hoje.',
)
hint(
  'a',
  11,
  3,
  'O valor que fica após a conta é menor que o preço à vista.',
  'Primeiro tire a conta do saldo. Depois some as parcelas.',
)
why(
  'a',
  11,
  'Reserve a conta e olhe o dinheiro que fica livre para todos os pagamentos.',
  'Compare o dinheiro livre com o que a bike vai exigir, à vista ou em parcelas.',
)
hint(
  'a',
  13,
  2,
  'A meta influencia os juros. Cada oferta tem custos próprios.',
  'Separe a meta das ofertas de cada banco. Depois leia as manchetes.',
)
hint(
  'a',
  13,
  3,
  'Uma referência influencia a oferta sem determinar todos os custos.',
  'Leia cada frase. Ela ajuda a explicar por que os dois números são diferentes?',
)
why(
  'a',
  13,
  'Empréstimos podem ter custos diferentes mesmo com a mesma taxa de referência.',
  'A meta caiu. Isso já diz quanto custa cada empréstimo?',
)
hint(
  'a',
  14,
  2,
  'Multiplique quantidade pelo preço. Tente dividir 30 em grupos de 5.',
  'Multiplique quantidade pelo preço. Teste preços até chegar a R$ 30 com menos pães.',
)
why(
  'a',
  15,
  'As duas pessoas precisam do dinheiro antes do fim do bloqueio.',
  'Compare o novo prazo de Bia com o fim do bloqueio.',
)
hint(
  'a',
  18,
  3,
  'Compare o mesmo período e o mesmo valor inicial.',
  'Leia cada frase. Ela ajuda a comparar os dois anúncios de forma justa?',
)
hint(
  'a',
  19,
  2,
  'A palavra “até” inclui o próprio limite.',
  'Leia com atenção as palavras “até” e “acima de”. Onde fica exatamente 8,5%?',
)
why(
  'a',
  19,
  'Uma regra pode valer só para depósitos feitos a partir de determinada data.',
  'Pense em depósitos feitos em anos diferentes. Eles seguem sempre a mesma regra?',
)
hint(
  'a',
  20,
  2,
  'Mesmo emissor não significa mesmo acesso.',
  'Abra as duas pistas. Qual delas traz dados que mudam de um título para outro?',
)
hint(
  'a',
  20,
  3,
  'Leia a regra de acesso do título exato que está no cartaz.',
  'Leia cada frase e compare com o que o cartaz promete.',
)
why(
  'a',
  20,
  'Procure a data de uso e descubra quando cada título libera o dinheiro.',
  'Pense no que muda de um título para outro.',
)
why(
  'a',
  22,
  'Procure o tipo de investimento e a instituição que o emitiu.',
  'Trocar de loja muda o produto ou quem o emitiu?',
)
hint(
  'a',
  25,
  2,
  'Use um canal conhecido fora da conversa suspeita.',
  'Desconfie da pressa. Qual plano não depende da mensagem suspeita?',
)
hint(
  'a',
  25,
  3,
  'Se alguém exige segredo ou código, pare e peça ajuda.',
  'Pense no que vem primeiro quando uma mensagem parece estranha.',
)
why(
  'a',
  25,
  'Se a conta do amigo foi usada por outra pessoa, que outro caminho é seguro?',
  'Uma foto pode ser copiada. Quem pode estar usando a conta do amigo?',
)
hint(
  'a',
  26,
  2,
  'O saldo não é gasto. O frete não faz parte do preço dos livros.',
  'Releia a pergunta nova. Quais valores são o preço dos livros?',
)
hint(
  'a',
  27,
  3,
  'Quem fiscaliza o serviço não é quem vende o produto.',
  'Leia cada frase e pense no papel de cada instituição do caso.',
)
why(
  'a',
  27,
  'A loja pode mudar sem trocar o emissor ou a autoridade que supervisiona.',
  'Quem vende mudou. O que pode continuar igual?',
)
hint(
  'a',
  28,
  2,
  'Dez blocos são o total. O bloco extra vale dois pontos.',
  'Cada bloco vale um décimo da referência. Quanto vale um décimo de 20?',
)
round(
  'a',
  29,
  2,
  'goal',
  'Isole o rendimento. O valor retirado precisa voltar ao cálculo.',
  'Isole o rendimento. Pense no que aconteceu com o valor retirado.',
)
hint(
  'a',
  29,
  2,
  'O saque diminuiu o saldo. Para isolar o ganho, some esse valor de volta.',
  'O saque diminuiu o saldo final. Isso esconde parte do ganho?',
)
why(
  'a',
  30,
  'O preço de hoje pode mudar até amanhã. Qual dado falta consultar?',
  'Vender amanhã é antes ou no vencimento? O que isso muda?',
)
round(
  'a',
  31,
  1,
  'goal',
  'Some a devolução e o rendimento atuais.',
  'Marque só o que forma o pagamento deste mês.',
)
hint(
  'a',
  31,
  1,
  'A parcela mistura uma parte do investimento e uma parte de ganho.',
  'Confira de que mês é cada valor e o que ele representa.',
)
hint(
  'a',
  32,
  3,
  'O percentual descreve rendimento. Onde está o horário de acesso?',
  'Leia cada frase. O que o anúncio mostra e o que ele não promete?',
)
why(
  'a',
  32,
  'Marque o horário da pausa e veja quando o dinheiro precisa estar pronto.',
  'A pausa cai bem na hora de pagar. Esperar resolve?',
)
why(
  'a',
  33,
  'Confira em cada documento quem emite, quanto paga e quando devolve.',
  'Duas LCIs com o mesmo nome têm o mesmo documento?',
)
hint(
  'a',
  34,
  3,
  'Confira a instituição que emitiu o produto e as condições do fundo.',
  'Leia cada frase e compare com o que o folheto diz.',
)
hint(
  'a',
  36,
  3,
  'Confira qual mês já terminou e qual pagamento ainda é incerto.',
  'Leia cada frase. Ela fala de um mês que já terminou ou de um que ainda vai chegar?',
)
hint(
  'a',
  37,
  2,
  'O certificado representa outro ativo. Descubra qual.',
  'Pense no que faz o preço de um BDR mudar. Qual pista ajuda a ver isso?',
)
hint(
  'a',
  37,
  3,
  'Veja o que o certificado representa e em qual moeda o ativo é negociado.',
  'Leia cada frase. A sigla sozinha conta toda a história?',
)
why(
  'a',
  37,
  'Uma quantia em dólar pode corresponder a diferentes valores em reais.',
  'Lembre da ficha do câmbio. O que acontece quando o dólar sobe ou desce?',
)
why(
  'a',
  40,
  'No início da terceira rodada, use o saldo composto do final da segunda.',
  'Volte aos saldos que você calculou. Qual deles é o composto?',
)
why(
  'a',
  44,
  'Pense em dois riscos diferentes. O preço da ação pode mudar e a empresa pode atrasar a dívida.',
  'Pense em Ana e em Rui separadamente. O que o prejuízo pode causar a cada um?',
)
demo('a', 'discount', 2, 'Teste o desconto sobre o novo preço.', 'Agora teste a outra base.')

// ---------- Ver exemplo das fichas (intermediário e avançado): o exemplo põe no primeiro bilhete a ficha
// certa da própria rodada, e a fala dizia o nome dela. O nome sai da fala; a mecânica fica (pendência).
const neutral = 'Escolhi uma ficha para testar. Vou colocá-la no bilhete.'
for (const tier of ['i', 'a'] as const) {
  const games: { rounds: Record<string, unknown>[] }[] = JSON.parse(
    readFileSync(`${dir + scenes[tier]}.json`, 'utf8'),
  )
  for (const [gi, g] of games.entries())
    for (const [ri, r] of g.rounds.entries()) {
      if (r.kind !== 'link' || !Array.isArray(r.lines)) continue
      const pick = (r.example as [string, number][])[0]
      const rows = r.rows as [string, string, string][]
      if (pick?.[0] !== 'pick' || !rows[pick[1]]) throw new Error(`${tier} #${gi + 1} sem pick`)
      round(
        tier,
        gi + 1,
        ri + 1,
        'lines',
        `Escolhi esta ficha. ${rows[pick[1]][1]}. Vou colocá-la no bilhete.`,
        neutral,
        1,
      )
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
const files = new Map<string, string>()
const log: string[] = []
const count: Record<string, number> = {}
for (const e of edits) {
  const file = `${dir + e.file}.json`
  let src = files.get(file) ?? readFileSync(file, 'utf8')
  const doc = JSON.parse(src)
  const now = at(doc, e.path)
  const tier = e.id.slice(0, 1)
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
  JSON.parse(src)
  if (at(JSON.parse(src), e.path) !== e.neu) throw new Error(`${e.id}: troca fora do lugar`)
  files.set(file, src)
  log.push(`${e.id} | ${e.old} -> ${e.neu}`)
}
// O mesmo texto antigo em outros arquivos do Construtor: no gabarito só aparece depois de acertar.
const others = [
  'construtor-gabarito',
  'construtor-intermediario-gabarito',
  'construtor-avancado-gabarito',
  ...Object.values(scenes),
  ...Object.values(demoFiles),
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
