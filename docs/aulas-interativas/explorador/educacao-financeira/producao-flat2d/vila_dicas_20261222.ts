// Registro da revisão de 22/12/2026 dos textos da Vila das Moedas (ver REVIEW.md, achado 10): dicas, histórias,
// descobertas e falas de demonstração que davam a resposta antes da hora. Substituição textual exata, com a
// contagem conferida; mecânica, números, opções e soluções não mudam. Já aplicado: rodar de novo só confirma que
// cada texto novo está no lugar e marca a troca como já aplicada.
// Uso, na raiz: bun docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/vila_dicas_20261222.ts --dry
// Depois de aplicar, regere com bibliotecas/gerar-vila.ts e rode packages/core/tests/activity-games-vila.test.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(
  new URL('../../../../../packages/core/src/activity-games/', import.meta.url),
)
const dry = process.argv.includes('--dry')
type Edit = { file: string; old: string; neu: string; key?: string; count: number; id: string }
const edits: Edit[] = []
// hint: troca na cena e na solução (chave "hint")
const hint = (tier: 'b' | 'i' | 'a', id: string, old: string, neu: string) => {
  const [scene, sol] =
    tier === 'b'
      ? ['vila-cenas', 'vila-solucoes']
      : tier === 'i'
        ? ['vila-intermediario', 'vila-intermediario-solucoes']
        : ['vila-avancado', 'vila-avancado-solucoes']
  edits.push({ file: scene, old, neu, key: 'hint', count: 1, id })
  edits.push({ file: sol, old, neu, key: 'hint', count: 1, id })
}
const text = (file: string, id: string, old: string, neu: string, count = 1) =>
  edits.push({ file, old, neu, count, id })

// ---------- Básico
hint(
  'b',
  '#23 R3',
  'Procure a peça que representa parte da empresa.',
  'Abra o cartão da ação e leia o que o dono tem.',
)
text(
  'vila-cenas',
  '#28 fact',
  'TR quer dizer Taxa Referencial. Descubra que referência a regra usa antes de comparar dois rendimentos.',
  'Cada sigla aponta uma referência. Descubra que referência a regra usa antes de comparar dois rendimentos.',
)
text(
  'vila-cenas',
  '#30 fact',
  'O Prefixado tem taxa definida. O Tesouro Selic acompanha a Selic. O IPCA mais combina inflação e uma taxa definida.',
  'O Prefixado tem taxa definida. O Tesouro Selic acompanha a Selic. O IPCA mais junta duas partes. Os cartões mostram quais.',
)
text(
  'vila-cenas',
  '#36 fact',
  'O FII se liga ao setor imobiliário. O Fiagro se liga às cadeias do agronegócio. A carteira mostra os ativos do fundo.',
  'O FII se liga ao setor imobiliário. O Fiagro se liga às cadeias do agronegócio. Cada fundo escolhe onde aplicar o dinheiro.',
)
text(
  'vila-cenas',
  '#44 fact',
  'Na dívida, alguém promete pagar. Na ação, você tem uma parte da empresa. Uma alta de ontem não garante outra amanhã.',
  'Na dívida, alguém promete pagar. Na ação, você tem uma parte da empresa. Abra os dois caminhos antes de prever o preço.',
)

// ---------- Intermediário: dicas que fazem a conta ou leem o resultado
hint(
  'i',
  '#1 R3',
  'Gaste no máximo seis. A carteira começou com oito.',
  'A carteira começou com oito. Separe as duas da volta antes de escolher.',
)
hint('i', '#5 R1', 'Conte de seis até oito.', 'Some a entrega ao preço de A. Depois compare com B.')
hint(
  'i',
  '#6 R2',
  'Separe as seis que faltam em grupos de três.',
  'Descubra quanto falta. Depois separe em grupos de três.',
)
hint(
  'i',
  '#7 R3',
  'Compare cinco em cada pote com quatro em cada pote.',
  'Compare a metade de hoje com a metade de ontem.',
)
hint('i', '#8 R2', 'Comece a segunda conta no oito.', 'Comece a segunda conta no preço que ficou.')
hint(
  'i',
  '#8 R3',
  'Metade de oito é quatro. Quanto é metade de quatro?',
  'Ache a metade de oito. Depois, a metade do preço que ficou.',
)
hint(
  'i',
  '#9 R1',
  'Compare o passo de dez para onze e o de onze para doze.',
  'Compare o que entrou na primeira rodada e na segunda.',
)
hint(
  'i',
  '#10 R1',
  'Na segunda vez, dobre o grupo de quatro.',
  'Na segunda vez, dobre o saldo que o verde já tem.',
)
hint(
  'i',
  '#10 R2',
  'Um ganhou quatro e o outro ganhou duas.',
  'Veja quanto entrou em cada grupo na segunda rodada.',
)
hint(
  'i',
  '#11 R1',
  'Descubra quanto nove passa de seis.',
  'Some as parcelas. Depois veja quanto passa de seis.',
)
hint(
  'i',
  '#12 R1',
  'Compare cinco pães antes e dois agora.',
  'Conte os pães de antes e os de agora. Depois compare.',
)
hint(
  'i',
  '#16 R1',
  'A caixa maior só abre no dia noventa.',
  'Compare o dia de abrir de cada caixa com o dia 1.',
)
hint(
  'i',
  '#16 R3',
  'As dez moedas chegam no dia três.',
  'Confira o valor e o dia de abrir de cada caixa. O prazo é o dia 2.',
)
hint(
  'i',
  '#38 R2',
  'Compare seis pagos e seis recebidos.',
  'Some o que recebeu. Depois compare com os seis pagos.',
)
hint(
  'i',
  '#40 R2',
  'Conte de nove até doze.',
  'Ache os dois saldos finais. Depois conte a distância.',
)
hint(
  'i',
  '#40 R3',
  'Compare o saldo oito com o saldo dezesseis.',
  'Ache o saldo final de cada trilha e compare os dois.',
)
hint('i', '#41 R2', 'Compare doze com dez.', 'Conte os pães de cada compra. Depois compare.')
hint(
  'i',
  '#42 R2',
  'O dia quatro vem antes do cinco.',
  'Compare o dia de abrir de cada caixa com o dia cinco.',
)
hint(
  'i',
  '#42 R3',
  'A tem seis. B tem nove, mas abre no dia quatro.',
  'Confira o valor e o dia de cada caixa. As duas coisas precisam dar certo.',
)
hint(
  'i',
  '#43 R3',
  'Compare quatorze com dezesseis.',
  'Calcule o total de cada banca, com uma entrega só.',
)
hint('i', '#44 R1', 'Procure o seis.', 'Compare o fim de cada caminho com o cinco.')
// Intermediário: história, abertura e descoberta
text(
  'vila-intermediario',
  '#8 story1',
  'A etiqueta de 10 baixa 2 e sobe 2.',
  'A etiqueta de 10 vai baixar e depois subir.',
)
text(
  'vila-intermediario',
  '#9 intro',
  'O cofre ganha sempre o mesmo grupo de fichas.',
  'O cofre ganha fichas a cada rodada.',
)
text(
  'vila-intermediario',
  '#9 story1',
  'O cofre começou com 10 e ganha 1 por rodada.',
  'O cofre começou com 10. Veja o que entra em cada rodada.',
)
text(
  'vila-intermediario',
  '#13 fact',
  'O Copom decide a meta da Selic. O preço da cesta é outra informação. Para saber a inflação medida pelo IPCA, falta o dado de preços.',
  'A meta de juros e a medida de preços são informações diferentes. Confira de onde vem cada número antes de dar a notícia.',
)
text(
  'vila-intermediario',
  '#15 fact',
  'As cinco moedas vieram da Lia. O cofre chegou a quinze. A regra acrescentou uma moeda, sem depósito novo.',
  'Depósito é dinheiro que alguém coloca. Rendimento vem da regra da aplicação. Confira o registro antes de decidir.',
)
text(
  'vila-intermediario',
  '#17 fact',
  'Na renda fixa, conhecemos a regra. O valor final pode variar e existe risco de perda.',
  'Na renda fixa, leia o combinado com calma. Algumas partes podem variar e existe risco de perda.',
)
text(
  'vila-intermediario',
  '#28 fact',
  'O IPCA acompanha a variação dos preços de uma cesta. A TR tem cálculo próprio. Trocá-la pelo IPCA muda o combinado.',
  'O IPCA acompanha a variação dos preços de uma cesta. Cada regra diz qual referência usa. Leia a sigla com atenção.',
)
text(
  'vila-intermediario',
  '#29 fact',
  'O saque está livre. O crédito do dia 5 ainda não chegou. O registro confirma o crédito. Poder sacar não prova que ele ocorreu.',
  'Sacar e receber um crédito podem acontecer em datas diferentes. Antes de contar com o dinheiro, procure a prova de que ele entrou.',
)
text(
  'vila-intermediario',
  '#30 fact',
  'O IPCA+ combina a variação do IPCA com uma taxa definida. No Prefixado deste exemplo, a taxa e o prazo definem o total antes dos impostos.',
  'Cada título do Tesouro tem sua regra. Veja o que fica combinado na compra e o que pode mudar até o vencimento.',
)
text(
  'vila-intermediario',
  '#31 fact',
  'Quatro blocos de cinco anos formam vinte anos. Vinte anos menos cinco deixam quinze anos de pagamentos.',
  'Cada bloco do desenho vale cinco anos. Conte os blocos de cada plano para saber quanto tempo dura a renda.',
)
text(
  'vila-intermediario',
  '#33 fact',
  'A LCI se liga ao crédito imobiliário. Ela não dá a propriedade da casa. A LCA é um título de crédito que o banco emite. A fazenda continua com o dono.',
  'A LCI se liga ao crédito imobiliário. A LCA se liga ao agronegócio. Antes de responder, separe crédito de propriedade.',
)
text(
  'vila-intermediario',
  '#35 fact',
  'O CDB elegível pode ter cobertura limitada. A ação não tem essa garantia. O FGC não repõe perdas de mercado de ações.',
  'O FGC tem regras e limites. Antes de contar com ele, confira o tipo de papel e quem o emitiu.',
)
text(
  'vila-intermediario',
  '#36 fact',
  'O crédito para a colheita é uma pista do agronegócio. Os ativos e as regras ajudam a entender a proposta do fundo.',
  'O FII se liga a imóveis. O Fiagro se liga ao campo. Cada fundo escolhe onde aplicar o dinheiro.',
)
// Intermediário: demonstrações da troca (passo a passo na própria rodada)
text(
  'vila-intermediario-falas',
  'trade 2',
  'Léo recusou o pão. Ele quer suco.',
  'Ofereça o pão e veja o que Léo responde.',
)
text(
  'vila-intermediario-falas',
  'trade 3',
  'Ele aceita as moedas. Lia recebe a maçã.',
  'Agora ofereça as moedas e compare.',
)
text(
  'vila-intermediario-falas',
  'direct 2',
  'Léo aceita o pão. A troca deu certo.',
  'Primeiro teste o pão e veja o sinal.',
)
text(
  'vila-intermediario-falas',
  'direct 3',
  'Em outra tentativa, ele aceita moedas pela mesma maçã.',
  'Depois teste as moedas pela mesma maçã.',
)

// ---------- Avançado
text(
  'vila-avancado',
  '#9 intro+story1',
  'Comece com 3 e ganhe 2 a cada vez.',
  'Comece com 3. Veja quanto entra a cada vez.',
  2,
)
text(
  'vila-avancado',
  '#9 story3',
  'Só o começo mudou. Agora são 5.',
  'Agora o cofre começa com 5. Avance e observe.',
)
text(
  'vila-avancado',
  '#11 intro+story1',
  'À vista custa 7. Duas parcelas de 4 dão 8.',
  'À vista custa 7. A prazo são duas parcelas de 4.',
  2,
)
text(
  'vila-avancado',
  '#11 coach',
  'Se sobrar só 3 para amanhã, o que você mudaria?',
  'Se a reserva de amanhã ficar menor que 4, o que você mudaria?',
)
hint('a', '#13 R2', 'Compare 8 com 12.', 'Leia a taxa de cada pista antes de responder.')
hint(
  'a',
  '#13 R3',
  'Lembre do primeiro contrato, que cobrava 12%.',
  'Lembre da taxa do primeiro contrato da loja.',
)
hint('a', '#18 R2', 'Um mês dura tanto quanto dois?', 'Leia quanto tempo durou cada plano.')
text(
  'vila-avancado',
  '#19 whyHint',
  'Localize 8 e 9 em lados diferentes da marca de 8,5.',
  'Localize 8 e 9 na régua. De que lado da marca de 8,5 fica cada um?',
)
hint(
  'a',
  '#19 R3',
  'Consulte a regra da faixa até 8,5% em Descoberta.',
  'Veja em que faixa fica a nova meta. Depois consulte a regra em Descoberta.',
)
hint(
  'a',
  '#22 R3',
  'Debêntures e cotas de fundo ficam fora dessa garantia.',
  'Leia o tipo de cada produto. Depois confira em Descoberta o que o FGC cobre.',
)
hint(
  'a',
  '#25 R2',
  'Pare antes de responder. Mostre a mensagem a um adulto.',
  'Pare antes de responder. Veja os sinais de alerta nas pistas.',
)
hint(
  'a',
  '#25 R3',
  'Uma foto pode ser copiada. Não compartilhe códigos.',
  'Leia o novo pedido com calma. Quem pode ter mandado essa foto?',
)
text(
  'vila-avancado',
  '#28 whyHint',
  'Conte as marcas da régua inteira. Repare na marca que foi acrescentada.',
  'Conte as marcas das duas réguas. Compare onde cada uma termina.',
)
hint('a', '#35 R3', 'Compare Vila com Praia.', 'Abra as pistas e leia o grupo de cada banco.')
hint(
  'a',
  '#36 R2',
  'O dado de um mês só conta aquele mês.',
  'Procure se já existe um aviso para este mês.',
)
hint(
  'a',
  '#37 R2',
  'Compare ações com cotas de fundo.',
  'Abra os dois certificados. Veja o que cada um representa.',
)
text(
  'vila-avancado-falas',
  'notes 3',
  'A outra entrou. Agora há 4. Faça o mesmo do outro lado.',
  'A outra entrou. Veja o total. Faça o mesmo do outro lado.',
)

// ---------- Rodada 1 de placas (intermediário e avançado): a dica dava o par placa e frase
for (const [tier, f] of [
  ['i', 'vila-intermediario'],
  ['a', 'vila-avancado'],
] as const) {
  const games = JSON.parse(readFileSync(`${dir + f}.json`, 'utf8'))
  for (const m of games) {
    const r = m.rounds[0]
    if (r.mode !== 'match') continue
    const neu = (m.labels as string[]).map((l) => (l.endsWith('.') ? l : `${l}.`)).join(' ')
    hint(tier, `#${m.id} R1 placas`, r.hint, neu)
  }
}

const files = new Map<string, string>()
const log: string[] = []
for (const e of edits) {
  const path = `${dir + e.file}.json`
  let src = files.get(path) ?? readFileSync(path, 'utf8')
  const q = (s: string) => JSON.stringify(s)
  const needle = e.key ? `"${e.key}": ${q(e.old)}` : q(e.old)
  const repl = e.key ? `"${e.key}": ${q(e.neu)}` : q(e.neu)
  const n = src.split(needle).length - 1
  if (n === 0 && src.split(repl).length - 1 >= e.count) {
    log.push(`${e.file} | ${e.id} | já aplicado`)
    continue
  }
  if (n !== e.count)
    throw new Error(`${e.file} ${e.id}: esperava ${e.count}, achei ${n} :: ${e.old}`)
  src = src.split(needle).join(repl)
  files.set(path, src)
  log.push(`${e.file} | ${e.id} | ${e.old} -> ${e.neu}`)
}
for (const [p, s] of files) {
  JSON.parse(s)
  if (!dry) writeFileSync(p, s)
}
console.log(log.join('\n'))
console.log(edits.length, 'substituições em', files.size, 'arquivos', dry ? '(simulação)' : '')
