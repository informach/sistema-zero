// Casos próprios do intermediário de finanças do Realizador, jogos 37 a 48 (revisão de 22/12/2026, aplicados
// por jogos_dicas_intermediario_20261222.ts). Cada rodada aqui repetia o intermediário do Visionário de antes da
// revisão e do Arquiteto. Situações de adulto, mesma mecânica, mesmo accepted, a alternativa certa na mesma
// posição; nos relatórios, o mesmo padrão de frases verdadeiras e falsas. Os jogos 40 a 48 só têm relatório
// fora do laboratório. Os testes numéricos do relatório estão em
// packages/member-shell/.../construtor-financeira/realizador-intermediario-casos.js.
import type { Caso, Fontes, Palavra } from './jogos_casos_intermediario_tipos'

export const CASOS_I4: Caso[] = [
  {
    // Fichas: 0 Elegível, 1 Sem FGC, 2 Investigar.
    g: 37,
    r: 1,
    antes: 'O aplicativo agrupou tudo como protegido. Reconstrua a análise de cada posição.',
    q: 'Osvaldo aplicou a rescisão pelo aplicativo de uma corretora, que marca todas as posições como protegidas. Refaça a análise de cada uma.',
    facts: [
      'Depósito a prazo em banco associado ao FGC, com as condições do caso atendidas.',
      'Ações ordinárias do mesmo banco que emitiu o depósito.',
      'Título de renda fixa cujo emissor não aparece no extrato.',
    ],
  },
  {
    // Linha 1 → Elegível (ficha 1); linha 2 → Sem FGC (ficha 0).
    g: 37,
    r: 2,
    antes: 'Considere R$ 5 mil em cada posição e saldo de cobertura suficiente.',
    q: 'Yara tem R$ 8 mil em cada posição e ainda tem limite de cobertura sobrando.',
    rows: [
      'RDB de um banco médio associado ao FGC, dentro das condições da garantia.',
      'Ações desse mesmo banco, compradas pelo home broker.',
    ],
    ask: 'O banco das ações é o mesmo do RDB, e ele é associado ao FGC. Isso protege as ações de Yara?',
    proof: [
      'Não. As ações seguem fora da garantia ordinária.',
      'Sim. Elas passam a contar como depósito elegível.',
      'Sim. O preço das ações ganha um piso.',
    ],
    cue: 'A garantia vale para a instituição inteira ou para alguns produtos dela?',
  },
  {
    // Elegível: só o CDB de 25 mil. Trocando as ações por CDB elegível: 25 + 35 = 60 mil de depósitos, abaixo
    // do teto de 250 mil do conglomerado; com 45 mil livres na janela global, ficam cobertos 45 mil.
    g: 37,
    r: 3,
    antes:
      'Há R$ 20 mil em ação e R$ 30 mil em CDB elegível de banco associado. O teto está livre.',
    q: 'Cristiano tem R$ 35 mil em ações de uma rede de farmácias e R$ 25 mil em CDB elegível de banco associado. O teto está livre.',
    items: [
      'Só os R$ 25 mil do CDB entram na conta da garantia ordinária.',
      'As ações continuam sujeitas às oscilações do mercado.',
      'As duas posições, que somam R$ 60 mil, têm a mesma proteção.',
    ],
    h: 'Separe a parte do capital de uma empresa do crédito que o banco precisa devolver.',
    ask: 'Cristiano vende as ações e põe os R$ 35 mil em outro CDB elegível do mesmo banco. Se só restarem R$ 45 mil livres no limite global, quanto fica coberto?',
    proof: ['R$ 25 mil.', 'R$ 45 mil.', 'R$ 60 mil.'],
    cue: 'Há dois limites em jogo: o do conglomerado e o que resta na janela global. Qual aperta primeiro?',
  },
  {
    // Fichas: 0 FII, 1 Fiagro, 2 Dados faltando.
    g: 38,
    r: 1,
    antes: 'Um anúncio de fundo promete renda. Classifique a carteira ou identifique o que falta.',
    q: 'Irene recebeu de um assessor dois anúncios de fundos que prometem renda mensal. Classifique a carteira ou veja o que falta.',
    facts: [
      'A carteira tem lajes corporativas e um hospital alugados.',
      'O regulamento prevê a compra de CPRs de produtores de café.',
      'O material mostra só o rendimento do mês passado e o nome do gestor.',
    ],
  },
  {
    // Linha 1 → FII (ficha 0); linha 2 → Fiagro (ficha 1).
    g: 38,
    r: 2,
    antes: 'O mesmo gestor criou dois fundos. Qual é o foco de cada carteira?',
    q: 'Uma gestora lançou dois fundos que Fábio está avaliando. Qual é o foco de cada carteira?',
    rows: [
      'Centros logísticos alugados para redes de varejo.',
      'Recebíveis de cooperativas de cana e de leite.',
    ],
    ask: 'Saber que um fundo é de logística basta para medir a concentração dele?',
    proof: [
      'Sim. Fundos de logística têm o mesmo risco.',
      'Sim. O segmento informa quantos inquilinos há.',
      'Não. É preciso ver os ativos, os pesos e quem paga.',
    ],
    cue: 'O segmento diz onde o fundo investe. Que documento mostra de quem ele depende?',
  },
  {
    // Oito contratos de mesmo valor: um atraso expõe 1/8 da receita prevista.
    g: 38,
    r: 3,
    antes:
      'O FII tem seis galpões alugados à mesma empresa. O Fiagro tem créditos de vários produtores.',
    q: 'O FII que Fábio avalia tem oito lojas alugadas à mesma rede de supermercados. O Fiagro tem créditos de muitos produtores.',
    items: [
      'As oito lojas dependem do mesmo pagador.',
      'Oito imóveis garantem oito rendas independentes.',
      'Falta conferir quanto cada produtor pesa no Fiagro.',
    ],
    h: 'Quantos pagadores diferentes existem? Um único atraso atingiria quantos contratos?',
    ask: 'As oito lojas passam a ser alugadas para oito redes independentes, com aluguéis iguais. Se uma rede deixar de pagar, que parte da receita prevista fica exposta?',
    proof: ['Um oitavo.', 'Toda a receita.', 'Nenhuma parte.'],
    cue: 'Se os contratos têm o mesmo valor, quanto cada um pesa no total? Espalhar os inquilinos reduz o risco, sem zerar.',
  },
  {
    // Fichas: 0 ETF, 1 BDR, 2 Referência.
    g: 39,
    r: 1,
    antes: 'O código de negociação esconde o que há por trás. Leia os documentos.',
    q: 'Beatriz abriu a lista de ativos da corretora e só vê códigos. Leia o documento de cada um.',
    facts: [
      'Cotas de um fundo que replica um índice de empresas pagadoras de dividendos.',
      'Certificado negociado na B3 que representa ações de uma montadora estrangeira.',
      'Indicador que serve de régua para o desempenho do fundo.',
    ],
  },
  {
    // Linha 1 → ETF (ficha 0); linha 2 → BDR (ficha 1).
    g: 39,
    r: 2,
    antes: 'Separe o veículo de investimento daquilo que ele acompanha ou representa.',
    q: 'Beatriz separa o produto daquilo que ele replica ou representa.',
    rows: [
      'Fundo negociado em bolsa que replica um índice de títulos atrelados à inflação.',
      'Certificado emitido no Brasil com lastro em ações de uma rede de cafeterias americana.',
    ],
    ask: 'Se o primeiro fundo trocar de índice e passar a replicar ações de bancos, ele continua sendo ETF?',
    proof: [
      'Não. Passa a ser BDR.',
      'Sim. Mudam o índice e o risco.',
      'Não. ETF só replica renda fixa.',
    ],
    cue: 'O que a troca mudou: o formato do produto ou o índice que ele segue?',
  },
  {
    // A montadora aparece no ETF de ações e no BDR: a mesma empresa por dois caminhos.
    g: 39,
    r: 3,
    antes:
      'Um ETF acompanha renda fixa. Outro acompanha ações. Um BDR representa ações de uma empresa no exterior.',
    q: 'Um ETF de Beatriz replica títulos públicos. Outro replica ações de grandes empresas americanas. Um BDR representa ações de uma montadora de lá.',
    items: [
      'Os dois ETFs podem subir e cair em momentos diferentes.',
      'Todo ETF replica as mesmas ações.',
      'O preço do BDR acompanha o ativo que ele representa.',
    ],
    h: 'Leia o que há por trás de cada código. O mesmo formato pode seguir índices bem diferentes.',
    ask: 'A lista do ETF de ações mostra a montadora com peso de 3%, e o BDR representa essa montadora. O que concluir?',
    proof: [
      'As duas carteiras são iguais.',
      'O ETF de títulos públicos também tem a montadora.',
      'Beatriz tem a mesma empresa por dois caminhos.',
    ],
    cue: 'Compare a lista do ETF com o ativo do certificado. O que aparece nos dois?',
  },
  {
    // Venda: 2.250 − 2.400 = −150. Total: 2.250 + 190 − 2.400 = +40. Com R$ 150 de rendimentos: 0.
    g: 40,
    r: 3,
    antes: 'Uma cota foi comprada por R$ 80 e vendida por R$ 74. Distribuiu R$ 9, sem custos.',
    q: 'Adriano comprou um lote de cotas de um FII por R$ 2.400 e vendeu por R$ 2.250. Nesse tempo, recebeu R$ 190 de rendimentos, sem custos.',
    items: [
      'O prejuízo total foi de R$ 150.',
      'A venda, sozinha, perdeu R$ 150.',
      'O resultado bruto total foi positivo em R$ 40.',
    ],
    h: 'Ache a queda das cotas em reais e compare com os rendimentos recebidos.',
    ask: 'Os rendimentos recebidos mudam para R$ 150. Qual é o resultado bruto da operação?',
    proof: ['Perda de R$ 150.', 'Zero.', 'Ganho de R$ 150.'],
    cue: 'Some a venda e os rendimentos novos e compare com o que Adriano pagou.',
  },
  {
    // 70% de 6% = 4,2% ao ano. Meta de 7,5% (até 8,5%): 70% de 7,5% = 5,25% ao ano.
    g: 41,
    r: 3,
    antes:
      'Para um depósito novo, a meta Selic fictícia é 8% ao ano. A regra usa 70% da meta antes da mensalização e da TR.',
    q: 'Wesley abriu uma poupança para a reserva de emergência. No exemplo, a meta Selic é 6% ao ano e a regra usa 70% da meta antes de passar para o mês e somar a TR.',
    items: [
      'A referência adicional anual é 4,2%.',
      'Ainda falta passar a taxa para o mês e somar a TR.',
      'A poupança credita 4,2% todo mês.',
    ],
    h: 'Em que unidade está o resultado da regra? O que falta para chegar ao crédito do mês?',
    ask: 'A meta sobe para 7,5% ao ano. Que referência usar antes de passar para o mês e somar a TR?',
    proof: ['5,25% ao ano.', '0,5% ao mês.', '7,5% ao mês.'],
    cue: 'Confira em qual faixa a meta nova cai antes de escolher a regra.',
  },
  {
    // 210 + 75 = 285 mil no mesmo conglomerado: 35 mil passam do teto de 250 mil. Em conglomerados
    // independentes, cada um cabe no seu teto; com 240 mil livres na janela global, 285 − 240 = 45 mil de fora.
    g: 42,
    r: 3,
    antes:
      'Uma pessoa tem CDB de R$ 180 mil e RDB de R$ 90 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil e janela global livre.',
    q: 'Denise recebeu uma herança e tem CDB de R$ 210 mil e LCI de R$ 75 mil, elegíveis, no mesmo conglomerado. Teto de R$ 250 mil e janela global livre.',
    items: [
      'Os créditos somam R$ 285 mil.',
      'R$ 35 mil passam do teto do conglomerado.',
      'Cada produto tem um teto próprio de R$ 250 mil.',
    ],
    h: 'São dois produtos, mas quantos conglomerados? Responda isso antes de aplicar o teto.',
    ask: 'Os emissores passam a ser de conglomerados independentes. Se só restarem R$ 240 mil no limite global, quanto fica fora da cobertura neste modelo?',
    proof: ['R$ 35 mil.', 'Nada.', 'R$ 45 mil.'],
    cue: 'Com conglomerados separados, cada teto comporta o seu depósito. E a janela global, comporta a soma?',
  },
  {
    // Faltam 4.900 − 1.300 = 3.600; em 12 meses, 300 por mês. 4.900 ÷ 12 ≈ 408,33 usa a meta inteira (falso).
    // Em 7 meses: 3.600 ÷ 7 = 514,2857…: R$ 514,29 para não faltar. 4.900 ÷ 7 = 700 (erro da meta inteira).
    g: 43,
    r: 3,
    antes: 'A equipe tem R$ 200 para uma meta de R$ 1.200 em oito meses. Não há juros.',
    q: 'Valéria já tem R$ 1.300 para a caução e a mudança de apartamento, com meta de R$ 4.900 em doze meses. Não há juros.',
    items: [
      'Faltam R$ 3.600.',
      'É preciso guardar R$ 408,34 por mês para chegar exatamente à meta.',
      'O aporte mensal exato é R$ 300.',
    ],
    h: 'A meta já inclui o que Valéria guardou? Comece pelo que ainda falta.',
    ask: 'Se o prazo cair para sete meses, qual aporte mensal igual evita faltar dinheiro?',
    proof: ['R$ 700.', 'R$ 514,29.', 'R$ 514,28.'],
    cue: 'Faça a conta com o que falta, não com a meta inteira. E confira se sete depósitos iguais fecham o valor.',
  },
  {
    // Simples: 5.000 × 1,5% × 4 = 300, total 5.300. Compostos: 5.000 × 1,015⁴ = 5.306,82. Mês 1: 75;
    // mês 2: 5.075 × 1,5% = 76,125. Diferença: 6,82.
    g: 44,
    r: 3,
    antes: 'R$ 1.000 rendem 1% ao mês por seis meses. Juros compostos, sem depósitos ou saques.',
    q: 'Fábio aplicou R$ 5.000 da rescisão a 1,5% ao mês por quatro meses, a juros compostos, sem depósitos nem saques.',
    items: [
      'O saldo final é exatamente R$ 5.300.',
      'O primeiro mês rende R$ 75.',
      'O segundo mês rende cerca de R$ 76,13.',
    ],
    h: 'Compare o rendimento do primeiro mês com o do segundo. Multiplicar o primeiro por quatro respeita a base de cada mês?',
    ask: 'Se os juros fossem simples, quanto Fábio deixaria de ganhar em quatro meses?',
    proof: ['Cerca de R$ 6,82.', 'R$ 300.', 'R$ 75.'],
    cue: 'Monte o saldo dos quatro meses nas duas regras e compare só a diferença final.',
  },
  {
    // 1,09 ÷ 1,04 = 1,04808: ganho real de cerca de 4,81%. Com preços +11%: 1,09 ÷ 1,11 = 0,98198, cerca de −1,80%.
    g: 45,
    r: 3,
    antes: 'Uma carteira sobe 10% e os preços sobem 5% no mesmo período. Sem taxas ou impostos.',
    q: 'O CDB de Irene rende 9% no ano e os preços sobem 4% no mesmo período, sem taxas nem impostos.',
    items: [
      'O ganho real é exatamente a diferença, 5%.',
      'O rendimento nominal ficou acima da inflação.',
      'O ganho real fica perto de 4,81%.',
    ],
    h: 'Quanto da cesta de hoje o novo saldo compra? Veja se subtrair as taxas dá o valor exato ou só uma aproximação.',
    ask: 'Se os preços subirem 11%, com o mesmo ganho nominal, qual será a variação real?',
    proof: ['Exatamente −2%.', 'Cerca de +1,80%.', 'Cerca de −1,80%.'],
    cue: 'Monte o fator do saldo e o fator dos preços e compare os dois na mesma conta.',
  },
  {
    // Liberação no mês 10, vencimento no mês 11: um mês de sobra. Atraso de um mês: liberação no mês 11, no
    // vencimento, sem a sobra.
    g: 46,
    r: 3,
    antes: 'O dinheiro só fica disponível no fim do mês 8. A conta vence no fim do mês 9.',
    q: 'A LCI de Osvaldo só pode ser resgatada no fim do mês 10. A parcela do seguro do carro vence no fim do mês 11.',
    items: [
      'A liberação vem antes da parcela, no modelo.',
      'Sobra um mês de folga.',
      'A folga elimina qualquer risco de perda no investimento.',
    ],
    h: 'A data de liberação diz quando o dinheiro chega. Ela diz algo sobre quanto vai chegar?',
    ask: 'A liberação passa para o fim do mês 11, junto com o vencimento. Osvaldo só fica tranquilo com um mês de sobra. E agora?',
    proof: [
      'O dinheiro chega um mês depois da parcela.',
      'Dá para pagar, mas sem o mês de sobra que ele quer.',
      'Continua sobrando um mês.',
    ],
    cue: 'Separe duas perguntas: o dinheiro chega a tempo? E chega com a sobra que ele pede?',
  },
  {
    // 3 × 1.200 = 3.600 g ≥ 3.400 g; 3 × 58 + 12 = 186. Perda de 8%: 1.104 g úteis por saco; 3 sacos = 3.312 g,
    // não bastam; 4 sacos: 4 × 58 + 12 = 244. Frete repetido: 4 × 58 + 4 × 12 = 280.
    g: 47,
    r: 3,
    antes:
      'Um pacote tem 750 g e custa R$ 15. O pedido exige 2.200 g e o frete único é R$ 4. Sem perdas.',
    q: 'Um saco de 1.200 g de café em grãos custa R$ 58. O escritório de Yara precisa de 3.400 g para o mês, e o frete único é R$ 12. Sem perdas.',
    items: [
      'Três sacos entregam 3.600 g.',
      'O frete entra três vezes na conta.',
      'O pedido custa R$ 186.',
    ],
    h: 'Multiplique o peso pelo número de sacos. Quantas entregas foram feitas?',
    ask: 'Com perda de 8% em cada saco, qual o custo mínimo para ter 3.400 g úteis?',
    proof: ['R$ 244.', 'R$ 186.', 'R$ 280.'],
    cue: 'Desconte a perda de cada saco antes de contar quantos bastam. O frete depende do número de sacos?',
  },
  {
    // 2.400 − 1.800 = 600, 25% da compra. Alta de 25% sobre 1.800 = 2.250: faltam 150. Recuperar tudo pede
    // 600 ÷ 1.800 ≈ 33,3%.
    g: 48,
    r: 3,
    antes: 'O preço de uma ação caiu de R$ 1.500 para R$ 1.200. Ignore distribuições e custos.',
    q: 'A posição de Cristiano em ações de uma empresa de energia caiu de R$ 2.400 para R$ 1.800. Ignore dividendos e custos.',
    items: [
      'A perda é de R$ 600.',
      'Uma alta de 25% a partir de R$ 1.800 recupera tudo.',
      'A queda é de 25% do valor de compra.',
    ],
    h: 'Compare o valor de onde a queda parte com o valor de onde a recuperação parte.',
    ask: 'Depois da queda, a posição sobe 25%. Como fica frente à compra?',
    proof: ['Recuperou tudo.', 'Sobram R$ 150.', 'Ainda faltam R$ 150.'],
    cue: 'Os 25% de alta incidem sobre qual valor? Compare o resultado com os R$ 2.400.',
  },
]

// "Investigar o caso" do relatório nos jogos sem teste numérico, refeito pelos casos novos.
export const FONTES_I4: Fontes = {
  37: [
    'Limite global ainda livre',
    'R$ 60 mil livres',
    'R$ 45 mil livres',
    'Com os dois CDBs elegíveis, Cristiano tem R$ 60 mil em depósitos. Esse limite comporta tudo.',
    'Os dois CDBs somam R$ 60 mil. Se só restam R$ 45 mil na janela global, uma parte fica de fora.',
    'Antes da venda',
    'Depois da venda',
    'As ações de R$ 35 mil ficam fora da garantia. Só o CDB de R$ 25 mil é elegível.',
    'Os dois CDBs são elegíveis. Aplique os limites depois de conferir o produto e o emissor.',
  ],
  38: [
    'Inquilinos das lojas',
    'Uma rede',
    'Oito redes',
    'Se a única rede atrasar, os oito aluguéis podem parar ao mesmo tempo.',
    'Se uma das oito redes atrasar, os outros sete contratos seguem com pagadores diferentes.',
    'Imóveis',
    'Pagadores',
    'Contar as lojas mostra quantos imóveis o fundo tem.',
    'Ver quem paga cada aluguel mostra onde o risco se repete.',
  ],
  39: [
    'Carteira do ETF de ações',
    'Com a montadora',
    'Sem a montadora',
    'O BDR representa a montadora. A lista do ETF também a inclui, então a exposição se repete.',
    'O BDR representa a montadora. A lista do ETF não a inclui diretamente.',
    'Cotação',
    'Lista de ativos',
    'Cotações parecidas não dizem quais empresas estão no fundo.',
    'A lista com os pesos permite comparar o fundo com o que o certificado representa.',
  ],
}

// Caderno: a lâmpada das fichas do jogo 39 dava a conclusão do relatório.
export const PALAVRAS_I4: Palavra[] = [
  [
    39,
    3,
    'Instrumentos distintos podem carregar exposição à mesma empresa.',
    'Separe o formato do produto daquilo que ele replica. Qual dos dois a mudança alterou?',
  ],
]
