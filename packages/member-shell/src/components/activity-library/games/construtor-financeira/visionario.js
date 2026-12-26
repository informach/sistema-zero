import { M, mil, num, pct } from './arquiteto-calculos'
export const visionStyles = `#work button.revisit{color:#722c0a;background:#fff4e5;border-color:#b8410a;box-shadow:0 3px #b8410a}
#work .report button.revisit i{background:#913c0d;color:white}
#work .goods .goodsRemove{width:min(14%,45px);min-width:0;height:40px;min-height:0;background:transparent;box-shadow:none;border:none;border-radius:6px;display:flex;padding:1px;touch-action:manipulation}
#work .goods .goodsRemove:hover{background:#fbdad2;transform:translateY(-2px)}
#work .goods .goodsRemove .pic{width:100%;height:100%;max-width:34px}
#work .goods .goodsRemove:before{display:none}
#trail .tabs button.vHub{background:#ffca3a;border-color:#f6ac15;box-shadow:0 3px #d99508;color:#162550}
#trail .tabs .vHub svg{color:#172547}
#trail .tabs{gap:10px}
#trail button.score{cursor:pointer;gap:6px}
#trail .mapTop h1{font-size:clamp(24px,2.38vw,37px)}
#library.vision{width:min(915px,96vw);max-width:96vw;max-height:94dvh;padding:clamp(14px,2.3vw,30px);color:#132144;border-radius:24px;border:2px solid #b9cdfb;background:#fff;text-align:left;font:750 16px/1.36 var(--font-nunito,Nunito),sans-serif;overflow-y:auto}
#library.vision[open]{display:flex;flex-direction:column;gap:16px}
#library.vision>*{flex-shrink:0;margin:0}
.vision .vHead,.vFoot,.vSteps,.vControls label,.vSheet #vLedger>div,.vChoose,.vFilters{display:flex;align-items:center;gap:12px}
.vHead>div{flex:1}
#library .vHead h2{font:800 clamp(22px,2vw,30px)/1.1 var(--font-baloo,Baloo),sans-serif;margin:2px 0 0;color:#142146}
#library.vision .vHead small{font:950 12px var(--font-nunito,Nunito),sans-serif;color:var(--dark);letter-spacing:.06em}
.vision .vHead img.pic{width:54px;height:54px}
#library.vision .cross{width:44px;height:44px;min-width:44px;padding:6px}
#library.vision .cross svg{height:20px}
#library.vision p{margin:0;font-size:16px;line-height:1.4}
#library.vision button{font:900 16px/1.18 var(--font-nunito,Nunito),sans-serif;white-space:normal;min-height:44px;padding:9px 14px;border-radius:13px}
#library.vision .vSteps button{flex:1}
#library.vision label,#library.vision strong,#library.vision b{font-weight:950}
#library.vision .vGrid,#library.vision .vChoose{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#library.vision .vPrompt{font-size:17px;color:#132144}
#library.vision .vTest,#library.vision .vControls,#library.vision .vSheet{padding:16px;display:flex;gap:12px;flex-direction:column;justify-content:space-between;min-width:0;border:1.5px solid #cad7f2;border-radius:18px;background:#f5f8ff}
#library.vision h3{font:800 21px/1.15 var(--font-baloo,Baloo),sans-serif;color:var(--dark);margin:0}
#library .vSheet #vLedger>div{justify-content:space-between;line-height:1.18;padding:5px 0;gap:5px}
#vLedger>div:last-child{border-top:2px dashed var(--edge);margin-top:2px;font-size:19px;color:var(--dark);font-weight:950}
#library.vision small{color:#435574;font:750 14px/1.3 var(--font-nunito,Nunito),sans-serif}
.vSheet small,.foundRow small{display:block}
.vGauge{display:grid;gap:5px}
.vGauge i{background:#037958;height:9px;border-radius:9px;transition:width .24s}
.vGauge i+i{background:#b53756}
#vStatus,#vCheck:not(:empty),.vTip{font-weight:850;padding:10px 12px;background:#e3edff;color:#163976;border-radius:12px}
#library .vControls label{flex-wrap:wrap;justify-content:space-between;gap:3px}
#library .vControls input{accent-color:var(--berry);width:100%;height:32px;padding:0;cursor:pointer;margin:0}
#library .vControls output{color:var(--dark);font-size:19px;font-weight:950}
#library .related{border-top:1px solid var(--edge);padding-top:12px}
#library .related button.textBtn{padding:7px 0;background:none;box-shadow:none;border:none;color:var(--dark);text-decoration:underline;min-height:40px}
#library .vFoot{justify-content:center;flex-wrap:wrap}
#vSaved{text-align:center}
#library.vision .vTest:nth-child(2){background:#effbf6;border-color:#a2d8c8}
#library.vision .vTest strong{color:#11244a;font-size:22px}
#library.vision .blank{align-items:center;justify-content:center;text-align:center}
#library.vision .blank img{height:74px}
#library.vision select,#library.vision textarea,#library.vision input[type=search]{width:100%;max-width:100%;color:#152343;background:white;border:2px solid #b7c9ee;border-radius:12px;min-width:0;min-height:48px;font:750 16px var(--font-nunito,Nunito),sans-serif;padding:8px}
.vWriting textarea,.vChoose select{display:block;margin-top:5px}
#library.vision .vFilters select{width:28%}
#library.vision .vFilters input{width:44%}
#library.vision.finder{width:min(820px,96vw)}
#library.vision #findV{overflow-y:auto;height:54dvh;min-height:135px;display:flex;flex-direction:column;gap:11px;padding:5px 8px;flex-shrink:1}
#library.vision .foundRow{width:100%;display:grid;grid-template-columns:42px 1fr auto;gap:12px;text-align:left;justify-items:start;padding:11px 14px;min-height:76px;flex:none;color:#152343}
#library.vision .foundRow:hover{background:#edf3ff}
#library .foundRow small{margin-top:3px}
#library .foundRow img{width:40px;height:40px}
#library .foundRow b{color:#12419f}
#library.vision :focus-visible{outline:3px solid #985100;outline-offset:2px}
@media(max-width:920px){#trail .tabs button{gap:4px;font-size:15px;padding:6px 10px}#trail .tabs button svg{width:18px}}
@media(max-width:740px){
 #trail .tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:9px}
 #trail .tabs button{font-size:14px;gap:4px;padding-inline:3px}
 #trail .tabs button svg{display:none}
 #trail .tabs button small{font-size:11px}
 #library.vision[open]{gap:12px}
 #library.vision .vGrid,#library.vision .vChoose{grid-template-columns:1fr}
 #library.vision .vHead .pic{display:none}
 #library.vision .vSteps{gap:7px}
 #library.vision .vSteps button{font-size:14px;padding:5px 3px}
 #library.vision .vFoot button{flex:1 1 40%}
 #library.vision .vFilters{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 #library.vision .vFilters select,#library.vision .vFilters input{width:100%;font-size:15px}
 #library.vision .vFilters input{grid-column:1/-1}
 #library.vision .foundRow{grid-template-columns:1fr auto;gap:8px}
 #library.vision .foundRow img{display:none}
 #library.vision .foundRow b{font-size:14px}
 #work .goods .goodsRemove{height:32px;padding:0}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
#work .report.training.stage2 button:nth-child(2),#work .report.training.stage3 button:nth-child(2){background:#ffefd0;border-color:#e69a15;box-shadow:0 3px #dfaa46;color:#653400}
#work .report.training button:nth-child(2).active i,#work .report.training.stage3 button:nth-child(2) i{background:#914100;color:#fff}
#work .report.training.stage3 button:nth-child(2){background:#fff2eb;border-color:#ffbb9a;box-shadow:0 2px #ffbb9a}
#work .report.training.stage3 button:nth-child(3){animation:aiRise .35s ease-out}
@media(prefers-reduced-motion:reduce){#work .report.training.stage3 button:nth-child(3){animation:none}}
#library.vision .vControls input[type=range]{min-width:100%;max-width:none;flex:0 0 100%;width:100%;box-shadow:none}
#library.vision .vSteps button:disabled{opacity:1;background:#e7edf8;color:#566582;border-color:#bdcadd;box-shadow:0 3px #c6d3e8;cursor:default}
#library.vision .vHead h2:focus{outline:none}
#library.vision .vHead h2{padding:0}
#library.vision .vGauge{display:grid;grid-template-columns:auto 1fr;align-items:center;font-size:13px;gap:3px 12px}
#library.vision .vGauge i{display:block}
#library.vision .vGauge div:last-child i{background:#b53756}
#library.vision button{margin:0}
#library.vision .vHead .cross{flex:0 0 44px}
#library.vision .vHead{gap:10px}
#library.vision .vTest,#library.vision .vControls,#library.vision .vSheet{gap:8px}
@media(max-height:820px){#library.vision[open]{gap:12px;padding:19px}#library.vision .vSheet #vLedger>div{padding:3px 0}}
@media(max-width:520px){#library.vision[open]{padding:12px}#library.vision .vHead h2{font-size:19px}#library.vision .vHead small{font-size:10px}#library.vision .vHead{gap:6px}#library.vision .vSteps button{padding-inline:0;font-size:13px}#library.vision .vSteps{gap:4px}}
#library.experiment{width:min(740px,96vw)}
#library .meterV{padding:18px;border:1px solid var(--edge);background:var(--paper);border-radius:17px;display:grid;gap:13px}
#library .meterV label,#library #outV>div:first-child,.moveV{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
#library .meterV output,#library #outV strong{font:800 24px/1.2 var(--font-baloo,Baloo),sans-serif;color:var(--dark)}
#library .moveV{flex-wrap:nowrap}
#library .moveV input[type=range]{min-width:0;width:100%;max-width:none;height:42px;accent-color:var(--berry);padding:0;box-shadow:none}
#library #outV{border-top:1px dashed var(--edge);display:grid;gap:9px;padding-top:10px}
#library #outV p{color:#425275}
#library .research{border-radius:14px;background:#f3f7ff;line-height:1.3;padding:13px;text-align:left}
#library .research[hidden]{display:none}
#library .research p{font-size:15px;color:#223860;margin:7px 0;line-height:1.32}
#library .research button{min-height:42px;margin-top:4px;font-size:14px}
#library .docsV button{padding:16px;display:flex;flex-direction:column;align-items:flex-start;justify-content:start;gap:10px;line-height:1.35;text-align:left;color:#24395e}
#library .docsV strong{font-size:17px;color:var(--dark)}
#library .docsV button[aria-pressed=true]{background:var(--ground);border-color:var(--berry);box-shadow:0 3px var(--berry)}
#library .docsV button[aria-pressed=true] strong:before{content:"● ";color:var(--dark)}
#library #proofMessage{text-align:center}
#library #docsResult:empty{display:none}
#library .vision .vFoot button:disabled,#library.vision button:disabled{opacity:1;background:#e4ecf6;color:#52607a;border-color:#b6c7df;box-shadow:0 2px #c6d3e8}
#play .evidenceButton{min-height:44px}
#work .evidenceButton{margin:10px auto 0}
#work .goods button.goodsRemove{touch-action:manipulation}
#library.vision .vHead{position:sticky;top:-20px;z-index:6;background:white;padding:5px 0}
@media(max-width:740px){
#library .docsV button{padding:10px;gap:5px}
#library .meterV{padding:12px}
#library .meterV output,#library #outV strong{font-size:20px}
#library.vision .vHead{top:-12px}
#library.vision .vSteps button{min-height:44px}
#play .evidenceButton{margin-top:2px}
#play[data-state=win] .recap{gap:5px;padding:10px}
#play[data-state=win] .side .endActions{gap:7px}
#play[data-state=win] .receipt{padding:8px;gap:3px}
}


.lossRow{display:flex;align-items:center;gap:16px;background:#eff4ff;padding:9px 16px;border-radius:13px;justify-content:space-between}
#library.vision .lossRow input{flex:1;max-width:none;height:38px;padding:0;box-shadow:none;min-width:50px;accent-color:var(--berry)}
#library .lossRow output{font-weight:950;min-width:96px;color:var(--dark)}
.lossV{height:8px;background:#dfe7f2;border-radius:8px;overflow:hidden}
.lossV i{height:100%;display:block;transition:width .22s;border-radius:8px}
#liveBalanceV{display:none}
#library.vision #vSaved button{border-radius:10px;padding:7px 10px;font-size:14px;min-height:42px}
#library.vision #vSaved span{display:block;margin-bottom:7px}
@media(max-width:740px){#library.vision .lossRow{display:grid;grid-template-columns:1fr auto;gap:4px}#library.vision .lossRow input{grid-column:1/-1;grid-row:2;width:100%}
#liveBalanceV{display:block;text-align:center;font-weight:950;background:#deebff;color:#163776;border-radius:12px;padding:10px 5px}
#library.vision .vSteps button{overflow-wrap:normal}
}

@media(max-width:740px){
 #play[data-state=win] .side .testSummary{font-size:14px;line-height:1.24;padding:7px;gap:4px}
 #play[data-state=win] .side .testSummary p{margin:2px 0}
 #play[data-state=win] .side .testSummary small{font-size:14px}
 #play[data-state=win] .resultFile{padding:8px;gap:5px}
}
@media(max-width:740px){
 #play[data-state=win] .endActions:has(> :nth-child(4)) button.variant{grid-column:auto;grid-row:auto}
 #play[data-state=win] .endActions .example{white-space:normal;min-width:0;min-height:44px}
 #play[data-state=win] .endActions .example:last-child:nth-child(odd){grid-column:1/-1}
 #play[data-state=win]:has(.testSummary) .talk{display:none}
 #play[data-state=win]:has(.testSummary){grid-template-rows:auto minmax(min-content,1fr) auto;gap:9px}
 #play[data-state=win] .side:has(.testSummary) .meta{display:none}
 #play[data-state=win] .side:has(.testSummary) h2::before{content:'★ ';color:var(--dark)}
 #play[data-state=win] .testSummary small{margin-top:3px}
}
`
export const refsV = {
  13: [
    'A meta Selic mudou nesta reunião?',
    'Comunicado da decisão',
    'O Copom manteve a meta na reunião de hoje.',
    'Anúncio da loja',
    'O parcelamento passou de 2% para 3% ao mês.',
    'Uma loja informa o crédito próprio. A decisão de política monetária vem do Copom.',
  ],
  17: [
    'Qual regra determina a remuneração deste título?',
    'Termo da aplicação',
    'A remuneração acompanha 100% da referência diária, sem percentual anual fixo.',
    'Resumo do ano passado',
    'O rendimento no período anterior foi de 9%.',
    'O termo fixa a regra. O resultado passado descreve um período já encerrado.',
  ],
  18: [
    'Por que dois índices podem variar de forma diferente?',
    'Nota metodológica',
    'Um índice acompanha preços ao consumidor. O outro inclui preços ao produtor, ao consumidor e da construção.',
    'Boletim mensal',
    'O primeiro índice subiu 0,4% e o segundo, 0,7%.',
    'Os números mostram a diferença. A descrição das cestas ajuda a explicá-la.',
  ],
  20: [
    'Quem é responsável pelo pagamento no vencimento?',
    'Identificação do título',
    'Título público federal emitido pelo Tesouro Nacional.',
    'Recibo da corretora',
    'A ordem de compra foi executada pelo aplicativo da corretora.',
    'O emissor assume a dívida. O canal executa a ordem.',
  ],
  21: [
    'A aplicação torna seu titular sócio?',
    'Instrumento contratado',
    'Certificado de Depósito Bancário emitido pelo banco Alfa.',
    'Tela de acesso',
    'A plataforma também negocia ações da empresa Beta.',
    'A natureza do contrato define o vínculo. O catálogo da plataforma reúne produtos de tipos diferentes.',
  ],
  22: [
    'O fundo da vitrine está entre os produtos cobertos?',
    'Quadro de cobertura',
    'Cotas de fundos de investimento estão fora da garantia ordinária do FGC.',
    'Ficha institucional',
    'O banco que distribui o fundo é associado ao FGC.',
    'É preciso conferir a elegibilidade do produto, além da instituição.',
  ],
  24: [
    'A que se refere a alta divulgada?',
    'Rodapé do gráfico',
    'Indicador acompanhado no período · Ibovespa. Variação da carteira teórica de 3%.',
    'Cadastro da bolsa',
    'A B3 administra o ambiente de negociação de ações.',
    'A legenda identifica o que foi medido. O cadastro descreve a instituição.',
  ],
  29: [
    'Quem supervisiona a oferta pública de ações?',
    'Guia de atribuições',
    'A CVM supervisiona o mercado de valores mobiliários e as ofertas públicas sob sua competência.',
    'Página do Banco Central',
    'O Banco Central supervisiona instituições bancárias.',
    'Localize a atividade fiscalizada. A palavra banco não resolve uma questão sobre oferta de ações.',
  ],
  30: [
    'Qual indicador foi pactuado?',
    'Cláusula de remuneração',
    'Atualização pela Taxa Referencial, acrescida da parcela adicional prevista.',
    'Boletim de inflação',
    'O IPCA foi divulgado na manhã de hoje.',
    'Leia o nome completo da referência no documento do produto.',
  ],
  32: [
    'Por quanto o título pode ser vendido hoje, antes do vencimento?',
    'Cotação de recompra',
    'Preço de venda disponível neste momento · R$ 97 por título.',
    'Comprovante histórico',
    'Preço pago na data da compra · R$ 100 por título.',
    'O preço da contratação não fixa o preço de saída antecipada.',
  ],
  34: [
    'O dinheiro estará em conta no sábado?',
    'Regras de movimentação',
    'Neste exemplo, ordens no sábado são aceitas, com crédito somente na segunda-feira.',
    'Resumo da remuneração',
    'A taxa acompanha a Selic segundo as condições do título.',
    'A regra de juros não indica a data de liquidação. Os prazos mostrados aqui são fictícios.',
  ],
  35: [
    'Quem assume a obrigação de pagar a letra?',
    'Registro da emissão',
    'Letra de crédito emitida pelo Banco Horizonte, responsável pelo pagamento conforme o contrato.',
    'Descrição do lastro',
    'A carteira reúne operações de crédito imobiliário.',
    'O setor do crédito não substitui o nome da instituição emissora.',
  ],
  36: [
    'Onde procurar as condições de garantia deste RDC?',
    'Termo da cooperativa',
    'Depósito cooperativo contratado em instituição associada ao FGCoop.',
    'Anúncio de um banco',
    'O banco oferece RDB elegível ao FGC.',
    'A segunda oferta é de outra instituição e de outro produto.',
  ],
  37: [
    'Existem outros créditos que compartilham o limite deste titular?',
    'Extrato consolidado',
    'O titular já tem R$ 80 mil em depósitos elegíveis em outra instituição do mesmo grupo de bancos.',
    'Catálogo do aplicativo',
    'A tela inicial oferece CDB, fundo de ações e títulos públicos.',
    'A lista de ofertas não mostra o que o titular já possui no grupo.',
  ],
  38: [
    'Qual é a origem dos recebimentos deste Fiagro?',
    'Relatório de carteira',
    'A carteira do exemplo inclui recebíveis da cadeia do agronegócio.',
    'Histórico de pagamentos',
    'O fundo distribuiu R$ 2 por cota no último mês.',
    'O relatório identifica os ativos. Uma distribuição anterior não revela sozinha a origem do fluxo.',
  ],
  39: [
    'A que ativo este BDR dá exposição?',
    'Programa de recibos',
    'Cada recibo do caso representa uma fração de ação da companhia estrangeira Norte.',
    'Ficha de outro fundo',
    'O ETF da plataforma busca acompanhar uma carteira de ações.',
    'Consulte o documento do próprio recibo para identificar o ativo representado.',
  ],
  41: [
    'Qual meta Selic vale para identificar a faixa no exemplo?',
    'Registro da meta',
    'Meta vigente no início do período de rendimento · 8,5% ao ano.',
    'Extrato de conta',
    'Saldo no início do período · R$ 850.',
    'O valor do saldo ajuda a calcular reais. A regra depende da meta anual.',
  ],
  48: [
    'A promessa de ressarcimento garante dinheiro amanhã?',
    'Condições da garantia',
    'O pagamento exige conferência e validação dos créditos. Não consta prazo de um dia.',
    'Projeção do emissor',
    'Retorno projetado de 9% no período, sujeito às condições descritas.',
    'Não há confirmação de acesso até amanhã. A projeção de retorno não informa o prazo de ressarcimento.',
  ],
}
const balanceV = (v) =>
  Math.abs(v) < 0.005 ? 'O valor é exato.' : (v > 0 ? 'Sobram ' : 'Faltam ') + M(Math.abs(v)) + '.'
const timeV = (x, y) =>
  x === y
    ? 'No limite da data.'
    : x > y
      ? 'O dinheiro chega tarde.'
      : 'O dinheiro chega antes do uso.'
export const testsV = {
  1: [
    'Preço de um kit',
    25,
    45,
    5,
    30,
    M,
    'Dois kits e dois cartazes de R$ 15. Verba de R$ 90.',
    (x) => ['Custo do pedido', M(2 * x + 30), '2 × ' + M(x) + ' + R$ 30', balanceV(60 - 2 * x)],
  ],
  2: [
    'Valor devolvido',
    0,
    60,
    5,
    0,
    M,
    'O caixa enviou R$ 60 por Pix, sem tarifa.',
    (x) => [
      'Saída líquida',
      M(60 - x),
      'R$ 60 − ' + M(x),
      'A gráfica fica com ' + M(60 - x) + ' do envio.',
    ],
  ],
  3: [
    'Preço do cabo',
    10,
    100,
    2,
    18,
    M,
    'O microfone funciona. O kit com cabo e microfone custa R$ 95.',
    (x) => [
      'Diferença',
      M(Math.abs(95 - x)),
      'Kit de R$ 95 e cabo de ' + M(x),
      x < 95
        ? 'O cabo custa menos e resolve a necessidade.'
        : 'O kit custa menos. Confira a compatibilidade.',
    ],
  ],
  4: [
    'Conta de junho',
    60,
    160,
    10,
    100,
    M,
    'Maio fechou com R$ 110. O patrocínio ainda não entrou.',
    (x) => ['Saldo após a conta', M(110 - x), 'R$ 110 − ' + M(x), balanceV(110 - x)],
  ],
  5: [
    'Participantes',
    5,
    25,
    1,
    12,
    num,
    'Uma caneta por pessoa. Caixas de 6 por R$ 18 ou de 10 por R$ 25.',
    (x) => {
      const a = Math.ceil(x / 6),
        b = Math.ceil(x / 10)
      return [
        'Pedidos A e B',
        M(a * 18) + ' e ' + M(b * 25),
        a + ' × R$ 18 ou ' + b + ' × R$ 25',
        'Canetas de sobra · A ' + (6 * a - x) + ' e B ' + (10 * b - x) + '.',
      ]
    },
  ],
  6: [
    'Prazo em meses',
    1,
    8,
    1,
    4,
    num,
    'Meta de R$ 600 e reserva de R$ 200. Sem juros.',
    (x) => [
      'Aporte mensal médio',
      M(400 / x),
      '(R$ 600 − R$ 200) ÷ ' + x,
      'Ajuste centavos no último aporte, se necessário.',
    ],
  ],
  7: [
    'Parcela da iluminação',
    0,
    100,
    10,
    50,
    pct,
    'O som recebe metade da sobra dos R$ 360.',
    (x) => [
      'Valor para o som',
      M((360 - 3.6 * x) / 2),
      '(R$ 360 − ' + M(3.6 * x) + ') ÷ 2',
      'O som recebe ' + pct((100 - x) / 2) + ' do total.',
    ],
  ],
  8: [
    'Alta após o desconto',
    0,
    50,
    5,
    20,
    pct,
    'O preço caiu de R$ 100 para R$ 80.',
    (x) => [
      'Preço reajustado',
      M(80 + 0.8 * x),
      'R$ 80 + ' + M(0.8 * x),
      'Se o caixa tiver R$ 100, qual o saldo? ' + balanceV(20 - 0.8 * x),
    ],
  ],
  9: [
    'Meses',
    0,
    10,
    1,
    3,
    num,
    'R$ 500 a juros simples de 2% ao mês.',
    (x) => [
      'Montante',
      M(500 + 10 * x),
      'R$ 500 + ' + x + ' × R$ 10',
      'Juros acumulados · ' + M(x * 10),
    ],
  ],
  10: [
    'Meses',
    0,
    6,
    1,
    1,
    num,
    'R$ 100 a juros compostos de 10% ao mês.',
    (x) => [
      'Saldo ao fim do período',
      M(100 * 1.1 ** x),
      'R$ 100 × 1,10 elevado a ' + x,
      'Esse saldo vira a base do período seguinte.',
    ],
  ],
  11: [
    'Juros da primeira parcela',
    0,
    50,
    5,
    10,
    M,
    'Uma parcela de R$ 170 contém apenas juros e amortização.',
    (x) => [
      'Redução do principal',
      M(170 - x),
      'R$ 170 − ' + M(x),
      'A parte usada para pagar juros não reduz o principal.',
    ],
  ],
  12: [
    'Preço da cesta',
    180,
    250,
    10,
    220,
    M,
    'Há R$ 200 disponíveis para a cesta.',
    (x) => ['Saldo após a compra', M(200 - x), 'R$ 200 − ' + M(x), balanceV(200 - x)],
  ],
  14: [
    'Valor da farinha',
    100,
    500,
    50,
    300,
    M,
    'Os pães finais somam R$ 900. A farinha só foi usada nesses pães.',
    (x) => [
      'Custo já incluído',
      M(x),
      'Somar a farinha outra vez daria ' + M(900 + x) + '.',
      'O valor dos pães finais segue em R$ 900.',
    ],
  ],
  15: [
    'Prazo de acesso em dias',
    0,
    120,
    10,
    90,
    num,
    'A gravação requer R$ 350 no dia 30. O saldo é liberado de uma vez.',
    (x) => [
      'Disponível no dia 30',
      M(x <= 30 ? 350 : 0),
      'Liberação no dia ' + x + ' · uso no dia 30',
      timeV(x, 30),
    ],
  ],
  16: [
    'Mês do resgate',
    1,
    8,
    1,
    6,
    num,
    'O valor deve estar disponível no fim do mês 4.',
    (x) => [
      'Liberação',
      'Mês ' + x,
      'Distância até a data de uso em meses · ' + Math.abs(4 - x),
      timeV(x, 4),
    ],
  ],
  19: [
    'Valor na caderneta',
    0,
    120,
    10,
    60,
    M,
    'O grupo separou R$ 120. O restante fica reservado em caixa.',
    (x) => [
      'Reserva em caixa',
      M(120 - x),
      'R$ 120 − ' + M(x),
      'Mudar o destino preserva o total poupado.',
    ],
  ],
  23: [
    'Dividendos',
    0,
    10,
    1,
    3,
    M,
    'Compra por R$ 40 e venda por R$ 36, sem custos.',
    (x) => [
      'Resultado total',
      M(x - 4),
      'R$ 36 + ' + M(x) + ' − R$ 40',
      'Os dividendos compensam a perda de preço a partir de R$ 4.',
    ],
  ],
  25: [
    'Preço final da cesta',
    90,
    130,
    5,
    110,
    M,
    'Saldo e cesta iniciais de R$ 100. Saldo final de R$ 110 após custos.',
    (x) => [
      'Ganho real',
      pct((110 / x - 1) * 100),
      '(110 ÷ ' + x + ' − 1) × 100',
      'Relação entre saldo e preço da cesta · ' + num(110 / x),
    ],
  ],
  26: [
    'Proposta no mês 2',
    540,
    560,
    1.25,
    550,
    M,
    'R$ 500 hoje a 5% ao mês com juros compostos.',
    (x) => [
      'Diferença',
      M(x - 551.25),
      M(x) + ' − (R$ 500 × 1,05 × 1,05)',
      x === 551.25
        ? 'Valores equivalentes.'
        : x < 551.25
          ? 'A opção de hoje vale mais no mês 2.'
          : 'A proposta futura vale mais.',
    ],
  ],
  27: [
    'Meses de assinatura',
    1,
    3,
    1,
    1,
    num,
    'Primeiro mês por R$ 10 e mais dois meses por R$ 40 cada.',
    (x) => [
      'Gasto acumulado',
      M(10 + 40 * (x - 1)),
      'R$ 10 + ' + (x - 1) + ' × R$ 40',
      'Confira a renovação no canal oficial. Nunca compartilhe códigos de acesso.',
    ],
  ],
  28: [
    'Desconto',
    0,
    50,
    5,
    25,
    pct,
    'Preço cheio de R$ 160. Compare a economia com o total pago.',
    (x) => ['Economia', M(1.6 * x), 'R$ 160 × ' + pct(x), 'A pagar · ' + M(160 - 1.6 * x)],
  ],
  31: [
    'Dia do saque em maio',
    1,
    20,
    1,
    11,
    num,
    'Depósito em 12 de abril. Considere o crédito efetuado em 12 de maio.',
    (x) => [
      'Ciclos completos',
      x >= 12 ? '1' : '0',
      'Saque em ' + x + ' de maio',
      x < 12 ? 'Saque antes do aniversário.' : 'O depósito passou pelo primeiro crédito.',
    ],
  ],
  33: [
    'Anos de pagamentos',
    1,
    20,
    1,
    5,
    num,
    'Depois da conversão, são 12 pagamentos por ano.',
    (x) => [
      'Pagamentos mensais',
      num(x * 12),
      x + ' × 12',
      'O período de acumulação precede essa fase.',
    ],
  ],
  40: [
    'Custos',
    0,
    6,
    1,
    1,
    M,
    'Compra por R$ 80, venda por R$ 75 e R$ 7 distribuídos.',
    (x) => [
      'Resultado líquido',
      M(2 - x),
      'R$ 75 + R$ 7 − R$ 80 − ' + M(x),
      'Compare os custos com o ganho bruto de R$ 2.',
    ],
  ],
  42: [
    'Limite global livre',
    100,
    300,
    10,
    300,
    mil,
    'R$ 290 mil elegíveis no mesmo grupo. Teto de R$ 250 mil.',
    (x) => [
      'Cobertura máxima',
      mil(Math.min(250, x)),
      'Menor entre R$ 290 mil, R$ 250 mil e ' + mil(x),
      mil(290 - Math.min(250, x)) + ' excedem o limite aplicável.',
    ],
  ],
  43: [
    'Imprevisto',
    0,
    200,
    10,
    0,
    M,
    'R$ 1.200 menos R$ 750, R$ 160 e R$ 150 já comprometidos.',
    (x) => ['Saldo livre', M(140 - x), 'R$ 140 − ' + M(x), balanceV(140 - x)],
  ],
  44: [
    'Meses',
    0,
    8,
    1,
    1,
    num,
    'R$ 2.000 a 1% ao mês, sem aportes.',
    (x) => {
      const a = 2000 + 20 * x,
        b = 2000 * 1.01 ** x
      return [
        'Diferença',
        M(b - a),
        'Compostos ' + M(b) + ' − simples ' + M(a),
        x < 2 ? 'Os saldos ainda coincidem.' : 'Os juros anteriores também rendem no composto.',
      ]
    },
  ],
  45: [
    'Aumento da verba',
    0,
    10,
    1,
    0,
    pct,
    'Cesta de R$ 100. Comida de R$ 60 sobe 10%. Transporte de R$ 40 cai 5%.',
    (x) => ['Saldo após a compra', M(x - 4), M(100 + x) + ' − (R$ 66 + R$ 38)', balanceV(x - 4)],
  ],
  46: [
    'Meses para o crédito',
    0,
    4,
    1,
    2,
    num,
    'Fim da carência no mês 3. Pagamento no fim do mês 4.',
    (x) => ['Mês de acesso', String(3 + x), '3 + ' + x, timeV(3 + x, 4)],
  ],
  47: [
    'Perda no preparo',
    0,
    40,
    5,
    10,
    pct,
    'São necessários 1,8 kg úteis. Cada pacote de 1 kg custa R$ 16. Frete único de R$ 6.',
    (x) => {
      const a = 1000 - 10 * x,
        b = Math.ceil(1800 / a)
      return [
        'Pacotes necessários',
        String(b),
        a + ' g úteis por pacote · ' + num(a * b) + ' g no pedido',
        'Pedido com frete · ' + M(b * 16 + 6),
      ]
    },
  ],
}

// A simulação e as notas livres não entram na resposta que vale pontos.
// O projeto é comum à biblioteca do aluno. As evidências pertencem à tentativa.
export function mountVisionario({
  $,
  book,
  btn,
  ico,
  pic,
  title,
  pr,
  range3,
  count,
  logbook,
  same,
  say,
  silence,
  notice,
  host,
  games,
  vocab,
  game,
  active,
  open,
}) {
  const DATA = games.map((g) => [g.title, g.img, null, g.original, g.skill])
  const storage = host.projectKey ? 'zero.visionario.projeto.' + host.projectKey : null
  const journal = host.attemptId ? 'zero.visionario.testes.' + host.attemptId : null
  function read(key) {
    try {
      return (key && JSON.parse(sessionStorage.getItem(key))) || {}
    } catch {
      return {}
    }
  }
  const saved = read(storage)
  book.fair = saved.fair
  const evidence = read(journal)
  function persist() {
    try {
      if (storage)
        sessionStorage.setItem(storage, JSON.stringify({ fair: book.fair, order: saved.order }))
      if (journal) {
        const entry = logbook()
        if (entry.proof)
          sessionStorage.setItem(
            journal,
            JSON.stringify({ proof: entry.proof, variable: entry.variable }),
          )
      }
    } catch {
      notice('Não foi possível salvar nesta aba. Você pode baixar o parecer.')
    }
  }
  function restore() {
    if (!journal) return
    const entry = logbook()
    if (!entry.proof) {
      entry.proof = Array.isArray(evidence.proof)
        ? evidence.proof.filter((t) => typeof t === 'string').slice(-2)
        : []
      entry.variable = evidence.variable
    }
  }
  const vd = $('library')
  const cleanV = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const safeV = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  function vOpen(kind, label, html) {
    silence()
    vd.className = 'vision ' + kind
    vd.setAttribute('aria-label', label)
    vd.innerHTML = html
    if (!vd.open) vd.showModal()
    vd.scrollTop = 0
    vd.querySelector('input[type=search],h2')?.focus({ preventScroll: true })
  }
  vd.addEventListener('cancel', () => (vd.className = ''))
  vd.addEventListener('close', () => {
    if (!vd.open) vd.className = ''
  })
  const xclose = () => btn('close', ico('X'), 'cross', title('Fechar'))
  function finder() {
    const macro = (i) =>
      [23, 24, 38, 39, 40].includes(i)
        ? 3
        : [15, 16, 17, 18, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 36, 37, 41, 42, 46, 48].includes(
              i,
            )
          ? 2
          : 1
    vOpen(
      'finder',
      'Buscar no percurso',
      `<div class="vHead"><div><small>MEU PERCURSO · ${Object.keys(book.done).length} DE 144 ESTRELAS</small><h2 tabindex="-1">Buscar atividades</h2></div>${xclose()}</div>
 <div class="vFilters"><input type="search" id="queryV" aria-label="Buscar tema ou número" placeholder="Ex. juros, Pix, FGC ou 43"><select id="macroV" aria-label="Filtrar por tema"><option value="0">Todos os temas</option><option value="1">Finanças básicas</option><option value="2">Renda fixa</option><option value="3">Renda variável</option></select><select id="progressV" aria-label="Progresso"><option value="0">Todo o percurso</option><option value="1">Para começar</option><option value="2">Em andamento</option><option value="3">Concluídas</option></select></div>
 <span id="foundV" role="status"></span><section id="findV"></section>`,
    )
    const q = $('queryV'),
      area = $('findV')
    let list = []
    function filter() {
      const terms = cleanV(q.value.trim()),
        k = +$('macroV').value,
        z = +$('progressV').value
      list = DATA.flatMap(([name, img, , original, skill], idx) => {
        const id = idx + 1,
          done = count(id),
          active = done || range3.some((l) => book.draft[id + '-' + l])
        if ((k && macro(id) !== k) || (z && (done === 3 ? 3 : active ? 2 : 1) !== z)) return []
        const words = cleanV(
          [name, original, skill, ...vocab[id], games[idx].rounds[2].q].join(' '),
        )
        if (
          terms &&
          (/^\d+$/.test(terms)
            ? +terms !== id
            : !terms.split(/\s+/).every((t) => words.includes(t)))
        )
          return []
        return [
          btn(
            'goV:' + id,
            pic(img) +
              '<span><strong>' +
              id +
              ' · ' +
              name +
              '</strong><small>' +
              original +
              '</small></span><b>★ ' +
              done +
              '/3</b>',
            'foundRow',
          ),
        ]
      })
      $('foundV').textContent =
        list.length === 1
          ? '1 atividade'
          : list.length
            ? list.length + ' atividades'
            : 'Nenhum resultado. Tente outro termo ou remova um filtro.'
      area.innerHTML = list.join('')
      area.scrollTop = 0
    }
    q.oninput = filter
    q.onkeydown = (e) => {
      if (e.key === 'Enter') area.querySelector('button')?.click()
    }
    $('macroV').onchange = $('progressV').onchange = filter
    filter()
    q.focus()
  }
  const knobs = [
    ['Público pagante', 20, 100, 5],
    ['Ingresso', 5, 20, 1],
    ['Custo por pessoa', 2, 6, 1],
  ]
  const types = ['Grêmio estudantil', 'Equipe de produção', 'Conselho da escola']
  const defaultsV = [60, 10, 3]
  const validV = (a) =>
    Array.isArray(a) &&
    a.length === 3 &&
    knobs.every(
      ([, lo, hi, step], i) =>
        Number.isInteger(a[i]) && a[i] >= lo && a[i] <= hi && !((a[i] - lo) % step),
    )
  const calcV = ([p, t, u], lost = 10) => ({
    total: p * t,
    charge: u * p + 390,
    net: p * (t - u) - 390,
    min: t > u ? Math.ceil(490 / (t - u)) : null,
    stress: (p - lost) * (t - u) - 390,
  })
  function getFair() {
    const old = book.fair || {}
    book.fair = {
      lost: [5, 10, 15, 20].includes(old.lost) ? old.lost : 10,
      editing:
        [0, 1].includes(old.editing) && validV(old.tests?.[old.editing]) ? old.editing : null,
      params: validV(old.params) ? old.params : defaultsV.slice(),
      tests: Array.isArray(old.tests) ? old.tests.filter(validV).slice(-2) : [],
      recipient: range3.includes(old.recipient) ? old.recipient : 0,
      text: String(old.text || '').slice(0, 500),
      selected: old.selected === 1 ? 1 : 0,
      final: !!old.final,
    }
    return book.fair
  }
  const vInfo = (t) => '<div class="vTip">' + t + '</div>'
  function project(step = 0) {
    const f = getFair()
    if (step !== 0) f.editing = null
    const intro = `<div class="vHead">${pic('backpack')}<div><small>MEU PROJETO · FESTIVAL DA ESCOLA</small><h2 tabindex="-1">Quanto cobrar pelo ingresso?</h2></div>${btn('speakProject:' + step, ico('Volume2'), 'cross', title('Ouvir instrução'))}${xclose()}</div>
 <div class="vSteps" role="group" aria-label="Etapas do projeto">${['Simular', 'Comparar', 'Comunicar'].map((a, i) => btn('sheet:' + i, i + 1 + ' · ' + a, step === i ? 'primary' : '', pr(step === i) + (i === 2 && f.tests.length < 2 ? ' disabled title="Guarde dois cenários antes de comunicar"' : ''))).join('')}</div>`
    if (!step) {
      const order = (book.done['1-0'] && book.draft['1-0']?.play?.values) || saved.order,
        real =
          Array.isArray(order) &&
          order.length === 2 &&
          order.every(Number.isInteger) &&
          15 * order[0] + 30 * order[1] === 90
      const msg = real
        ? 'Pedido da atividade 1 · ' +
          order[0] +
          ' cartazes e ' +
          order[1] +
          (order[1] === 1 ? ' kit' : ' kits') +
          ' por R$ 90.'
        : 'Divulgação · R$ 90 para cartazes e kits.'
      vOpen(
        'project',
        'Simulador do festival',
        intro +
          `<p class="vPrompt">O espaço custa R$ 300 e a divulgação, R$ 90. Guarde pelo menos <b>R$ 100</b> após os custos, com ingresso de até <b>R$ 12</b>. O local comporta 100 pessoas.</p>
 <div class="vGrid"><section class="vControls">${knobs.map(([l, a, b, d], i) => `<label>${l}<output id="vOut${i}" for="knob${i}"></output><input type="range" id="knob${i}" min="${a}" max="${b}" step="${d}" value="${f.params[i]}"></label>`).join('')}<div id="liveBalanceV"></div><div class="related">${msg} ${host.screen === 'map' && host.open ? btn('goV:1', 'Abrir atividade 1 ' + ico('ArrowRight'), 'textBtn') : ''}</div></section>
 <section class="vSheet"><h3>Planilha do festival</h3><div id="vLedger"></div><div class="vGauge" aria-hidden="true"><span>Receita</span><div><i></i></div><span>Custos</span><div><i></i></div></div><div id="vStatus" role="status"></div></section></div>
 <div class="vFoot">${btn('initialV', ico('RotateCcw') + ' Valores iniciais', '')}${btn('saveV', ico('BookOpen') + ' Guardar cenário', 'primary')}${btn('sheet:1', 'Comparar ' + ico('ArrowRight'), '')}</div><small id="vSaved" role="status"></small>`,
      )
      for (const i of knobs.keys()) {
        $('knob' + i).oninput = () => {
          f.params[i] = +$('knob' + i).value
          persist()
          drawV()
        }
      }
      drawV()
    } else if (step === 1) {
      const views = f.tests.map((v, i) => {
        const a = calcV(v, f.lost)
        return `<div class="vTest"><h3>Cenário ${'AB'[i]}</h3><p>${v[0]} pessoas × ${M(v[1])} por ingresso</p><p>Custo variável · ${M(v[2])} por pessoa</p><strong>Saldo · ${M(a.net)}</strong><p>Com ${v[0] - f.lost} pagantes · <b id="after${i}">${M(a.stress)}</b></p><div class="lossV" aria-hidden="true"><i></i></div><div class="vTip" role="status" id="stress${i}"></div>${btn('restoreV:' + i, 'Ajustar cenário', '')} </div>`
      })
      vOpen(
        'project',
        'Comparar cenários',
        intro +
          `<p class="vPrompt">O ingresso pode custar até R$ 12. Qual cenário preserva os R$ 100 mesmo se o público cair?</p>${views.length ? '<div class="lossRow"><label for="loss">Queda de público</label><input id="loss" type="range" min="5" max="20" step="5" value="' + f.lost + '"><output for="loss" id="lostAmount"></output></div>' : ''}<div class="vGrid">${views.join('')}${views.length < 2 ? '<div class="vTest blank">' + pic('graph') + '<b>' + (!views.length ? 'Guarde dois cenários.' : 'Mude um dado e guarde outro cenário.') + '</b>' + btn('sheet:0', 'Voltar à simulação', 'primary') + '</div>' : ''}</div>${views.length === 2 ? vInfo(deltasV(f.tests)) : ''}<div class="vFoot">${btn('sheet:0', 'Nova simulação', '')}${views.length === 2 ? btn('sheet:2', 'Escrever parecer ' + ico('ArrowRight'), 'primary') : ''}</div>`,
      )
      if (views.length) {
        const input = $('loss')
        function stress() {
          $('lostAmount').textContent = f.lost + ' pessoas'
          input.setAttribute('aria-valuetext', f.lost + ' pessoas a menos')
          f.tests.forEach((v, j) => {
            const a = calcV(v, f.lost)
            $('after' + j).parentElement.innerHTML =
              'Com ' +
              (v[0] - f.lost) +
              ' pagantes · <b id="after' +
              j +
              '">' +
              M(a.stress) +
              '</b>'
            const track = vd.querySelectorAll('.lossV i')[j]
            track.style.width = Math.max(0, Math.min(100, a.stress)) + '%'
            track.style.background = a.stress >= 100 ? '#007654' : '#ad4721'
            $('stress' + j).textContent =
              v[1] > 12
                ? 'O ingresso ultrapassa o teto em ' + M(v[1] - 12) + '.'
                : a.net < 100
                  ? 'O cenário inicial já fica abaixo da meta.'
                  : a.stress >= 100
                    ? a.stress === 100
                      ? 'A meta é atingida no limite.'
                      : 'A meta resiste à queda. Margem de ' + M(a.stress - 100) + '.'
                    : 'Após a queda, faltam ' + M(100 - a.stress) + ' para a meta.'
          })
        }
        input.oninput = () => {
          f.lost = +input.value
          f.final = false
          stress()
          persist()
        }
        stress()
      }
    } else {
      if (f.tests.length !== 2) {
        project(1)
        return
      }
      vOpen(
        'project',
        'Parecer para a escola',
        intro +
          `<div class="vChoose"><label>Para quem?<select id="recV">${types.map((a, i) => '<option value="' + i + '">' + a + '</option>').join('')}</select></label><label>Qual proposta defender?<select id="selV"><option value="0">Cenário A</option><option value="1">Cenário B</option></select></label></div><div id="vProof"></div>
 <label class="vWriting">Meu parecer<textarea maxlength="500" rows="4" id="textV" placeholder="Recomendo… porque… Se o público cair… Antes de fechar, eu verificaria…"></textarea></label><small>Use apenas dados fictícios. O registro fica nesta aba. Você também pode apresentar oralmente.</small>
 <div class="vFoot">${btn('sheet:1', 'Rever cenários', '')}${btn('reviewV', 'Conferir plano', 'primary')}${btn('docV', 'Salvar parecer (.txt)', '')}</div><div id="vCheck" role="status"></div>`,
      )
      $('recV').value = f.recipient
      $('selV').value = f.selected
      $('textV').value = f.text
      const refresh = () => {
        $('vProof').innerHTML = vInfo(safeV(noteV(f)))
        $('vCheck').textContent = f.final
          ? 'Plano conferido. A justificativa é de sua autoria e pode ser discutida com a turma.'
          : f.text
            ? 'Rascunho salvo. Confira se a justificativa acompanha os dados do cenário.'
            : ''
      }
      function edit() {
        f.text = $('textV').value
        f.recipient = +$('recV').value
        f.selected = +$('selV').value
        f.final = false
        persist()
        refresh()
      }
      $('recV').onchange = $('selV').onchange = $('textV').oninput = edit
      refresh()
    }
  }
  function noteV(f) {
    const t = f.tests[f.selected],
      a = calcV(t, f.lost)
    return (
      'Cenário ' +
      'AB'[f.selected] +
      ' · ' +
      t[0] +
      ' ingressos a ' +
      M(t[1]) +
      '. Receita de ' +
      M(a.total) +
      ' e custo de ' +
      M(a.charge) +
      '. Saldo de ' +
      M(a.net) +
      '. Com ' +
      f.lost +
      ' pessoas a menos, o saldo seria ' +
      M(a.stress) +
      '.'
    )
  }
  function deltasV(t) {
    const dx = calcV(t[1]).net - calcV(t[0]).net
    return (
      'De A para B · ' +
      t[0]
        .map((x, i) =>
          x === t[1][i]
            ? ''
            : knobs[i][0] + ' de ' + (i ? M(x) : x) + ' para ' + (i ? M(t[1][i]) : t[1][i]),
        )
        .filter(Boolean)
        .join(' • ') +
      '. ' +
      (dx
        ? 'O saldo ' + (dx > 0 ? 'aumenta ' : 'cai ') + M(Math.abs(dx)) + '.'
        : 'O saldo se mantém.')
    )
  }
  function drawV() {
    const f = book.fair,
      [p, t, u] = f.params,
      a = calcV(f.params),
      scale = Math.max(a.total, a.charge, 1)
    f.params.forEach((x, i) => {
      $('vOut' + i).textContent = i ? M(x) : x + ' pessoas'
      $('knob' + i).setAttribute('aria-valuetext', $('vOut' + i).textContent)
    })
    $('vLedger').innerHTML = [
      ['Receita', p + ' × ' + M(t), a.total],
      ['Custos fixos', '300 + 90', 390],
      ['Custo variável', p + ' × ' + M(u), p * u],
      ['Saldo', 'Receita − custos', a.net],
    ]
      .map(
        ([l, formula, x]) =>
          '<div><span>' +
          l +
          '<small>' +
          formula +
          '</small></span><strong>' +
          M(x) +
          '</strong></div>',
      )
      .join('')
    vd.querySelectorAll('.vGauge i').forEach((el, i) => {
      el.style.width = ((i ? a.charge : a.total) / scale) * 100 + '%'
    })
    $('vStatus').textContent =
      t > 12
        ? 'O ingresso excede o teto em ' + M(t - 12) + '.'
        : a.net >= 100
          ? 'Meta alcançada. O mínimo para esse preço é de ' + a.min + ' pagantes.'
          : !a.min || a.min > 100
            ? 'Mesmo com a sala cheia, a meta não cabe. Reveja preço ou custo.'
            : 'Faltam ' +
              M(100 - a.net) +
              '. Com esse preço, são necessários ' +
              a.min +
              ' pagantes.'
    const updating = f.editing !== null && f.tests.length === 2
    vd.querySelector('[data-do=saveV]').innerHTML =
      ico('BookOpen') + (updating ? ' Atualizar ' + 'AB'[f.editing] : ' Guardar cenário')
    vd.querySelector('[data-do="sheet:2"]').disabled = f.tests.length < 2
    if (f.tests.length === 2) vd.querySelector('[data-do="sheet:2"]').removeAttribute('title')
    $('liveBalanceV').textContent = 'Saldo · ' + M(a.net) + '  /  Meta · R$ 100'
    $('vSaved').textContent = updating
      ? 'Você está ajustando o cenário ' + 'AB'[f.editing] + '. O outro será mantido.'
      : f.tests.length === 2
        ? 'Os dois cenários estão salvos. Escolha qual substituir ao guardar.'
        : f.tests.length + ' de 2 cenários guardados. Guarde duas opções diferentes.'
  }
  function vAction(x) {
    const [k, val] = x.split(':'),
      i = +val,
      f = book.fair
    if (['keepV', 'deleteV', 'moreV', 'lessV', 'sourceV', 'proofAudio', 'inquiryV'].includes(k))
      return handleInquiry(k, i)
    if (k === 'speakProject') {
      if (active()) silence()
      else
        say(
          [
            'Guarde dois cenários com valores diferentes. Confira o saldo depois de pagar o espaço, a divulgação e o custo por pessoa. A meta é guardar pelo menos cem reais com ingresso de até doze reais.',
            'Compare o saldo dos dois cenários. Mude a queda de público e observe se a meta continua ao alcance.',
            'Escolha um cenário e explique a decisão para a equipe. Use o saldo e o risco de queda de público como evidências.',
          ][i],
        )
      return true
    }
    if (k === 'finder') {
      finder()
      return true
    }
    if (k === 'projects' || k === 'sheet') {
      project(i || 0)
      return true
    }
    if (k === 'goV') {
      vd.close()
      open(i)
      return true
    }
    if (k === 'initialV' || k === 'restoreV') {
      f.editing = k === 'restoreV' && f.tests.length === 2 ? i : null
      f.params = (k === 'initialV' ? defaultsV : f.tests[i]).slice()
      persist()
      project()
      return true
    }
    if (k === 'saveV') {
      if (f.tests.some((t) => same(t, f.params))) {
        $('vSaved').textContent = 'Este cenário já está salvo. Mude um dado antes de guardar.'
        return true
      }
      if (f.tests.length === 2) {
        const options = f.editing === null ? [0, 1] : [f.editing]
        $('vSaved').innerHTML =
          '<span>Qual cenário atualizar? Seu parecer será mantido como rascunho.</span> ' +
          options
            .map((t) => btn('replaceV:' + t, 'Substituir ' + 'AB'[t], '', 'id="vReplace' + t + '"'))
            .join(' ') +
          btn('cancelV', 'Cancelar', '')
        $('vSaved').scrollIntoView({ block: 'nearest' })
        return true
      }
      addV(f.tests.length)
      return true
    }
    if (k === 'cancelV') {
      drawV()
      return true
    }
    if (k === 'replaceV' && [0, 1].includes(i)) {
      addV(i)
      return true
    }
    function addV(at) {
      f.tests[at] = f.params.slice()
      if (!f.text.trim()) f.selected = at
      f.editing = null
      f.final = false
      persist()
      drawV()
      $('vSaved').textContent =
        f.tests.length === 1
          ? 'Cenário A guardado. Mude um dado e guarde a segunda opção.'
          : 'Cenário ' + 'AB'[at] + ' guardado. Compare as propostas e revise o parecer.'
    }
    if (k === 'reviewV') {
      const t = f.tests[f.selected],
        a = calcV(t, f.lost)
      f.final = t[1] <= 12 && a.net >= 100
      persist()
      $('vCheck').textContent =
        t[1] > 12
          ? 'O ingresso precisa custar até R$ 12. Reveja os cenários.'
          : a.net < 100
            ? 'Faltam ' + M(100 - a.net) + ' para a reserva. Ajuste a proposta.'
            : 'Plano viável. ' +
              (a.stress < 100
                ? 'Discuta como proteger a reserva se o público cair.'
                : 'A meta resiste à queda de público.') +
              ' A avaliação do texto cabe à turma.'
      $('vCheck').scrollIntoView({ block: 'nearest' })
      return true
    }
    if (k === 'docV') {
      const output = [
        'Festival da escola · Simulação',
        types[f.recipient],
        'Meta de R$ 100 e ingresso de até R$ 12.',
        ...f.tests.map(
          (t, j) => noteV({ ...f, selected: j }) + ' Custo variável de ' + M(t[2]) + ' por pessoa.',
        ),
        deltasV(f.tests),
        'Proposta escolhida · ' + 'AB'[f.selected],
        f.text || 'Justificativa oral',
        f.final ? 'Critérios numéricos atendidos.' : 'Rascunho para revisão.',
      ].join('\n\n')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }))
      link.download = 'parecer-festival.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      $('vCheck').textContent = 'Parecer preparado para download.'
      return true
    }
    return false
  }

  function savedInquiry() {
    restore()
    const e = logbook()
    if (!Array.isArray(e.proof)) e.proof = []
    return e.proof
  }
  function mirrorInquiry() {
    const box = $('proofNotes')
    if (!box) return
    const lines = savedInquiry()
    box.innerHTML = lines.length
      ? '<strong>Investigação · ' +
        lines.length +
        ' de 2</strong>' +
        lines.map((t) => '<p>' + safeV(t) + '</p>').join('') +
        btn('deleteV', 'Remover último registro', 'example')
      : ''
    box.hidden = !lines.length
  }
  function openInquiry() {
    restore()
    const n = game(),
      g = testsV[n],
      e = logbook()
    const start = `<div class="vHead">${pic(DATA[n - 1][1])}<div><small>${n} · ${DATA[n - 1][0]}</small><h2 tabindex="-1">${g ? 'Testar hipótese' : 'Conferir fontes'}</h2></div>${btn('proofAudio', ico('Volume2'), 'cross', title('Ouvir instrução'))}${xclose()}</div>`
    const end = `<div id="proofNotes" class="research" hidden></div><div class="vFoot">${btn('close', 'Voltar ao caso', '')}${btn('keepV', ico('BookOpen') + ' Registrar no caderno', 'primary')}</div><small role="status" id="proofMessage">Guarde até dois registros para comparar. O novo substitui o mais antigo.</small>`
    if (g) {
      const [label, min, max, step, initial, format, context, read] = g
      const draft =
        Number.isFinite(e.variable) && e.variable >= min && e.variable <= max ? e.variable : initial
      vOpen(
        'experiment',
        'Testar hipótese',
        start +
          `<p class="vPrompt">${context}</p>
 <section class="meterV"><label for="trialV">${label} <output for="trialV" id="valueV"></output></label><div class="moveV">${btn('lessV', ico('Minus'), 'cross', title('Diminuir ' + label))}<input type="range" id="trialV" min="${min}" max="${max}" step="${step}" value="${draft}">${btn('moreV', ico('Plus'), 'cross', title('Aumentar ' + label))}</div>
 <div id="outV" aria-live="polite"></div></section>${end}`,
      )
      const bar = $('trialV')
      function redraw() {
        const x = +bar.value,
          [name, result, calc, meaning] = read(x)
        $('valueV').textContent = format(x)
        bar.setAttribute('aria-valuetext', format(x))
        $('outV').innerHTML =
          '<div><span>' +
          name +
          '</span><strong>' +
          result +
          '</strong></div><p>' +
          calc +
          '</p>' +
          vInfo(meaning)
        for (const [type, value] of [
          ['lessV', min],
          ['moreV', max],
        ])
          vd.querySelector('[data-do=' + type + ']').disabled = x === value
        e.variable = x
        vd.dataset.note = label + ' · ' + format(x) + ' → ' + name + ' · ' + result + '. ' + meaning
        $('proofMessage').textContent = 'Altere um dado e compare o resultado com a sua previsão.'
        persist()
      }
      bar.oninput = redraw
      redraw()
    } else {
      const [question, title1, data1, title2, data2] = refsV[n],
        cards = [
          [title1, data1],
          [title2, data2],
        ]
      const rev = [13, 20, 22, 29, 32, 35, 36, 39, 48].includes(n)
      const order = rev ? [1, 0] : [0, 1]
      vOpen(
        'experiment',
        'Conferir fontes',
        start +
          `<small>Documentos fictícios para esta investigação</small><h3>${question}</h3><p>Qual documento ajuda a responder? Leia os dois e escolha.</p><div class="vGrid docsV">${order.map((id, i) => btn('sourceV:' + id, '<strong>' + 'AB'[i] + ' · ' + cards[id][0] + '</strong><span>' + cards[id][1] + '</span>', '', pr(false))).join('')}</div><div role="status" id="docsResult"></div>${end}`,
      )
      vd.dataset.note = ''
    }
    mirrorInquiry()
  }
  function handleInquiry(k, i) {
    const n = game()
    if (k === 'inquiryV') {
      openInquiry()
      return true
    }
    if (k === 'proofAudio') {
      if (active()) silence()
      else
        say(
          testsV[n]
            ? 'Mude apenas um valor. Guarde dois resultados para compará-los no caderno.'
            : 'Compare as duas fontes. Qual delas ajuda a responder à pergunta?',
        )
      return true
    }
    if (k === 'lessV' || k === 'moreV') {
      const el = $('trialV')
      k === 'moreV' ? el.stepUp() : el.stepDown()
      el.oninput()
      return true
    }
    if (k === 'sourceV') {
      const [, a, d, , , h] = refsV[n]
      for (const el of vd.querySelectorAll('.docsV button')) {
        el.setAttribute('aria-pressed', String(el.dataset.do === 'sourceV:' + i))
      }
      $('docsResult').innerHTML = vInfo(
        i
          ? 'Essa fonte fala de outro aspecto. ' + h + ' Tente a outra ficha.'
          : 'Essa fonte sustenta a análise. ' + h,
      )
      vd.dataset.note = i ? '' : a + ' · ' + d
      return true
    }
    if (k === 'deleteV' || k === 'keepV') {
      const list = savedInquiry()
      if (k === 'deleteV') list.pop()
      else if (!vd.dataset.note || list.at(-1) === vd.dataset.note) {
        $('proofMessage').textContent = vd.dataset.note
          ? 'Esse resultado já está no caderno.'
          : 'Falta escolher a fonte que responde à pergunta.'
        return true
      } else {
        list.push(vd.dataset.note)
        if (list.length > 2) list.shift()
      }
      persist()
      mirrorInquiry()
      if ($('proofMessage'))
        $('proofMessage').textContent =
          k === 'keepV' ? 'Registro salvo. Você pode voltar ao caso.' : 'Registro removido.'
      return true
    }
    return false
  }

  function map() {
    const trail = $('trail')
    const score = trail.querySelector('.score')
    score.outerHTML = btn(
      'finder',
      score.innerHTML + ' ⌄',
      'score',
      title('Meu percurso · ' + Object.keys(book.done).length + ' de 144 estrelas'),
    )
    const tabs = trail.querySelector('.tabs')
    tabs.insertAdjacentHTML(
      'beforeend',
      btn('finder', ico('Search') + 'Buscar', 'vSearch') +
        btn('projects', ico('BookOpen') + 'Meu projeto', 'vHub'),
    )
  }
  function investigate(target) {
    target.insertAdjacentHTML(
      'beforeend',
      btn(
        'inquiryV',
        ico('Search') + (testsV[game()] ? ' Testar hipótese' : ' Conferir fontes'),
        'example evidenceButton',
      ),
    )
  }
  function rememberOrder() {
    if (game() === 1 && book.done['1-0'] && book.draft['1-0']?.play?.values) {
      saved.order = book.draft['1-0'].play.values
      persist()
    }
  }
  return { map, investigate, action: vAction, mirrorInquiry, rememberOrder }
}
