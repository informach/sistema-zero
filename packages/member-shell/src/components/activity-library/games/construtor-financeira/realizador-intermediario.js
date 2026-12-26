import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { M } from './arquiteto-intermediario-calculos'
import midQuestions from './realizador-intermediario-pratica.json'
export const stylesRI = `.riMini,.riBrief,.riCompare{font-weight:800;color:#173e8d;background:#edf4ff;border-radius:16px;border:1px solid #b5cdfb;padding:11px 14px;line-height:1.3;font-size:16px}
.riMini,.riCompare>div{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.riMini b{flex-basis:100%}
.riMini span{background:white;border-radius:10px;padding:6px 10px}
.riMini .got,#library button.got{background:#dbf8f0;color:#005744}
#library .riCompare{margin-top:12px}
#library .riCompare button{font-size:16px;min-height:40px;padding:7px 12px;white-space:normal}
#library .riCompare button[aria-pressed=true]{outline:3px solid #2767ef;outline-offset:1px}
#library .riCompare p{font-size:15px;line-height:1.25;margin:10px 0 0}
#work .riBrief{background:#effbf8;color:#005c4d;border-color:#5cd0b0;width:100%;font-size:15px;margin-top:8px}
.riBrief>div{display:grid;grid-template-columns:minmax(92px,30%) 1fr;border-top:1px dashed #81c9b8;margin-top:6px;padding-top:5px;gap:8px}
#library.riQuiz #replyRI{padding:12px;font-size:17px;line-height:1.4;font-weight:800;border-radius:12px;background:#e8f0fc;color:#1c4082}
#library.riQuiz #replyRI.good{background:#e1fbf2;color:#005945}
#library.riQuiz .quizVA button{font-size:18px;text-align:left;white-space:normal}
#library.riQuiz .quizVA button.active{color:#fff;background:#1e52ce;border-color:#1746b3;opacity:1}
#library .riCriteria{display:flex;gap:10px;align-items:center;margin:7px 0;cursor:pointer;font-size:16px}
#library .riCriteria input{width:23px;height:23px;flex:none}
#library .quizVA label{display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-weight:900}
#library .quizVA textarea{font:750 17px var(--font-nunito,Nunito),sans-serif;padding:14px;border:2px solid #9cbaf1;border-radius:12px;resize:vertical}
#library .riBank section{background:#f2f6ff;padding:8px 12px;display:flex;align-items:center;gap:8px;border-radius:14px}
#library .riBank section b{flex:1}
#library .riBank img{width:38px;height:38px}
#library .riBank button{font-size:16px;padding:7px 11px}
#library .vFoot{flex-wrap:wrap}
#library .riCompare small{font-size:13px;letter-spacing:.04em;font-weight:950}
#play .side .riMini + small{font-size:16px;font-weight:800}
#play .side .endActions{width:100%}
@media(min-width:741px) and (max-width:1080px){#trail .tabs{gap:6px}#trail .tabs button{font-size:14px;padding:7px}#trail .tabs small{display:none}}
@media(max-width:740px){#library .riBank section{display:grid;grid-template-columns:1fr 1fr}#library .riBank b{grid-column:span 2}#library .riBank img{display:none}#library .riCompare small{width:100%}#library .riCompare button{font-size:14px;padding:6px}#library .riCompare{padding:10px}#library .riBank section button:only-of-type{grid-column:span 2}#play .riMini{padding:9px;font-size:15px}#library .vFoot button{white-space:normal}#play .endActions button{font-size:14px}#work .riBrief{margin-bottom:8px}}
#library .riFields{display:grid;grid-template-columns:1.6fr 1fr;gap:10px}
#library .riFields>*{min-width:0;width:100%;height:46px;font:800 17px var(--font-nunito,Nunito),sans-serif;color:#142c57;border:2px solid #a5bef5;border-radius:12px;padding:6px 12px;background:#fff}
#library #bankInfo{font-weight:800;color:#38527d;font-size:16px}
#library .riBank section{flex-shrink:0}
#library .riBank .doneRI{background:#e2faf2;color:#00654b;border-color:#449e88;box-shadow:0 3px #91cabe}
#library.riQuiz #replyRI.viWarn{background:#fff3df;color:#833800}
#library.riQuiz .riRubric{color:#075842;font-size:16px;line-height:1.3;padding-top:8px;border-top:1px dashed #73bdad}
#library .bothRI summary{font-size:17px;font-weight:900;cursor:pointer;padding:7px 0}
#library .bothRI details+details{border-top:1px solid #8bb6ea;margin-top:6px}
#library .bothRI p{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:7px 0;margin:0;font-weight:700}
#library .bothRI button{min-width:75px;min-height:40px;font-size:15px}
#library .riCompare button.nextRI{border-color:#1953df;color:#164bc1;background:#fff;box-shadow:0 3px #94b6f7}
#library .riCompare[data-saved="2"]{background:#e5fbf3;border-color:#60bc9e;color:#006649}
#library .riCompare[data-saved="2"] button.got{background:#fff}
#library .riCompare>div{gap:8px}
#library .riCompare p{margin:6px 0 0}
#library.riQuiz #replyRI label{min-height:40px}
#library.riQuiz .quizVA button{min-height:48px}
#library .riBank section button{min-height:44px}
#library .riBank section button:only-of-type{min-width:130px}
#library button[hidden]{display:none!important}
@media(max-width:540px){
 #library .riFields{grid-template-columns:55% 1fr;gap:6px}
 #library .riFields>*{font-size:15px;padding:6px}
 #library #bankInfo{font-size:14px}
 #library .riBank section button{font-size:15px;padding:5px 3px}
 #library .bothRI p{flex-wrap:wrap}
 #library.vision.bankView #findV{height:45dvh}
}
@media(min-width:741px) and (max-width:1080px){#work .riBrief{font-size:14px;padding:8px 10px}#work .riBrief>div{margin-top:3px;padding-top:3px}}
#library .sensitivityRI{border:2px solid #c7dafb;border-radius:14px;overflow:visible;background:#f5f9ff;font-weight:800;flex:none}
#library .sensitivityRI summary{min-height:42px;font-size:17px;cursor:pointer;line-height:1.3;padding:10px 14px;color:#1047bf}
#library .sensitivityRI[open]{padding:0 14px 12px}
#library .sensitivityRI[open] summary{padding-left:0}
.sensitivityRI svg{display:block;width:100%;font:800 17px var(--font-nunito,Nunito),sans-serif;fill:#233b5d;cursor:crosshair}
#library .chartLegend,#library .edgeRI{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:7px 20px}
#library .chartLegend{font-size:16px;color:#145adb}
#library .chartLegend b:nth-child(2){color:#7436ba}
#library .chartLegend b:last-child{color:#006952}
#library .curveBox{margin:auto;width:min(98%,590px)}
#library .sensitivityRI label,#library #netRI{display:block;font-size:17px;text-align:center;line-height:1.35}
#library .sensitivityRI input{width:100%;accent-color:#245bea;height:30px}
#library .edgeRI{gap:8px;margin:10px auto}
#library .edgeRI button{min-height:40px;font-size:16px;min-width:52px;padding:7px 11px}
#library .edgeRI button[aria-pressed=true]{background:#2353d8;color:white}
#library #messageRI{font-size:16px;line-height:1.35;margin:0}
@media(max-width:520px){
 #library .chartLegend{font-size:14px;gap:3px 14px}
 #library .sensitivityRI svg{font-size:23px}
 #library .sensitivityRI[open]{padding:0 8px 10px}
 #library .edgeRI{gap:5px}
 #library .edgeRI button{min-width:42px;padding:6px 8px}
}
#library .journal .savedCase.bothRI p button{width:auto;min-width:78px;flex:none;padding:5px 10px;min-height:42px;margin:0}
#library .journal .savedCase.bothRI details{width:100%;max-width:100%;overflow-wrap:anywhere}
#library .journal .savedCase.bothRI p{flex-wrap:wrap;max-width:100%;margin:3px 0}
@media(min-width:560px){#library .journal .savedCase.bothRI p{flex-wrap:nowrap}}
#library .riFields #bankQuery::placeholder{color:#45597a}
#library.vision.project .sensitivityRI .edgeRI button{width:auto;flex:0 1 auto;min-width:46px}
#library.vision.project .sensitivityRI #dropRI{display:block;min-width:90%;width:95%;margin-inline:auto}
#library.vision.project details.sensitivityRI{scroll-margin:75px 0 82px}
#library .riQuiz #replyRI{scroll-margin-bottom:96px}
#library.riQuiz #replyRI{scroll-margin-bottom:98px}
#library:has(.riCompare) .riCompare{scroll-margin-bottom:125px}
@media(max-width:420px){#library.vision.project .sensitivityRI .edgeRI button{min-width:38px;padding-inline:6px}}
#library.vision .vKnob{min-width:0}
#library.vision .vKnob label{margin:0 0 3px}
#library.vision .vKnob .adjustRI{display:flex;gap:10px;align-items:center}
#library.vision .vKnob .adjustRI button{width:44px;min-width:44px;height:44px;min-height:44px;padding:6px}
#library.vision .vKnob .adjustRI button svg{width:21px;height:21px}
#library.vision .vKnob .adjustRI input[type=range]{display:block;flex:1;min-width:0;width:0;height:38px}
#library.vision .vKnob label,#library.vision .vKnob output{font-size:17px;line-height:1.25}
#library.vision.project .vFoot{background:white}
@media(max-width:420px){
 #library.vision.project .vFoot:has([data-do=csvRI]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;padding:8px 0}
 #library.vision.project .vFoot:has([data-do=csvRI]) button{font-size:14px;line-height:1.2;padding:5px 4px;min-height:42px}
 #library.vision.project .vFoot:has([data-do=csvRI]) button.primary{grid-column:1/-1}
}
`
export function mountStudy({
  $,
  btn,
  pic,
  ico,
  title,
  pr,
  games,
  book,
  count,
  open,
  speak,
  silence,
  vOpen,
  xclose,
  cleanV,
  safeV,
  persist,
  saveTextVI,
  advanced,
  getFair,
  calcV,
  localOK,
  menu,
  current,
}) {
  const DATA = games.map((g) => [g.title, g.img, null, g.original, g.skill])
  const vocab = [null, ...games.map((g) => g.words)],
    vd = $('library')
  const range = (k) => Array.from({ length: k }, (_, j) => j)
  const nativeRI = advanced?.nativeRI ?? midQuestions
  const practiceTips = advanced
    ? games.map((g) => g.rounds[2].h)
    : [
        'O que cada pessoa poderia fazer se a venda e a compra ocorressem em momentos diferentes?',
        'Compare o serviço de pagamento com a proteção contra um risco.',
        'Que consequência ficar sem a bicicleta teria para cada pessoa?',
        'Comece com o que entrou, desconte a saída e some a última entrada.',
        'Inclua a entrega em cada total. Subtraia o menor total do maior.',
        'Desconte o que já existe. Divida o que falta pelo valor de uma rodada e verifique se precisa de mais uma.',
        'Divida a coleção em dois grupos iguais.',
        'Calcule o aumento primeiro. Sobre qual preço incide o desconto?',
        'Calcule os juros de um período sobre o capital inicial. Some ao capital os juros de todos os períodos.',
        'Depois de cada período, use o novo saldo como base do seguinte.',
        'Multiplique o número de prestações pelo valor de cada uma e compare com o preço à vista.',
        'Compare o crescimento da quantia disponível com o dos preços no mesmo intervalo.',
        'Separe uma decisão de juros de uma medição dos preços.',
        'A produção total mostra como a renda é distribuída?',
        'Identifique a origem de cada valor que entrou na caixa.',
        'Compare a data de uso com a primeira data em que o dinheiro estará disponível.',
        'Separe a regra contratada do valor futuro do indicador.',
        'Converta o percentual da referência em um fator e multiplique pelo rendimento da referência.',
        'Confira separadamente a data de saque e o aniversário do depósito.',
        'Observe por quantos anos cada título organiza pagamentos.',
        'Há uma dívida a devolver ou uma parte da empresa a compartilhar?',
        'Veja qual produto foi emitido e por quem. A vitrine do aplicativo é só o canal.',
        'Some a venda e a distribuição. Desconte o que foi pago no início.',
        'Procure a estratégia que tenta reproduzir a composição de um índice.',
        'Divida o fator de crescimento do saldo pelo da cesta. O resultado é maior ou menor que 1?',
        'Para voltar um período, divida pelo fator de crescimento. Repita até chegar a hoje.',
        'Some todos os custos obrigatórios para o mesmo prazo de uso.',
        'Ache 20% da renda e compare com os gastos aceitos.',
        'Confira o setor de cada operação antes de escolher o órgão responsável.',
        'Qual indicador acompanha os preços ao consumidor?',
        'Calcule os juros de um mês sobre a dívida.',
        'Compare uma regra de taxa fixa com uma regra atrelada ao desempenho de um indicador.',
        'Converta cada prazo em meses para comparar o número de pagamentos.',
        'Procure as condições de disponibilidade do serviço nos horários de manutenção.',
        'Compare emprestar a um emissor com ser dono de um imóvel.',
        'Identifique o tipo de instituição emissora antes de comparar os depósitos.',
        'Some todas as parcelas de cada contrato. Compare os totais, e não só a parcela.',
        'Investigue a composição da carteira de cada fundo.',
        'Compare os ativos dos índices que os fundos acompanham.',
        'Além da venda, o investidor recebeu outros valores durante o período?',
        'Use 70% como fator decimal e mantenha a unidade anual.',
        'Ache um doze avos do salário e multiplique pelos meses que contam.',
      ]
  const routesRI = [
    [
      'wallet',
      'Planejar com prazos',
      'Confira o saldo de hoje, a meta mensal e a data em que o recurso ficará disponível.',
      [4, 6, 43, 16],
    ],
    [
      'basket',
      'Avaliar uma compra',
      'Inclua frete, mudança de preço e parcelas na decisão.',
      [5, 8, 11, 12],
    ],
    [
      'phone',
      'Conferir uma oferta',
      'Distinga uma cobrança real de uma mensagem e confira a proteção de cada produto.',
      [2, 27, 29, 36],
    ],
    [
      'graph',
      'Comparar rendimentos',
      'Separe juros de aportes e confronte o retorno com as datas e os preços.',
      [10, 15, 18, 25],
    ],
  ]
  const pathsR = advanced?.routesRI ?? routesRI
  const reviewIds = advanced?.reviewIds ?? [
    1, 4, 5, 6, 8, 9, 10, 11, 12, 27, 15, 16, 17, 18, 20, 35, 41, 22, 23, 39,
  ]
  const topicsRI = [
    ['Finanças básicas', 0, 10],
    ['Renda fixa', 10, 18],
    ['Renda variável', 18, 20],
  ]
  function answersRI() {
    book.practice ??= {}
    return book.practice
  }
  function reviewHome() {
    const records = answersRI(),
      progress = (j) => records['r' + j]?.done,
      done = reviewIds.filter(progress).length,
      redo = reviewIds.filter((j) => records['r' + j]?.retry)
    const next =
      reviewIds.includes(book.reviewAt) && !progress(book.reviewAt)
        ? book.reviewAt
        : reviewIds.find((j) => !progress(j))
    const head =
      '<div class="vHead">' +
      pic('book') +
      '<div><small>REVISÃO · ' +
      done +
      ' DE 20</small><h2 tabindex="-1">' +
      (done === 20 ? 'Revisão concluída' : 'Qual tema praticar?') +
      '</h2></div>' +
      xclose() +
      '</div>'
    const parts = topicsRI
      .map(([title, a, b]) => {
        const ids = reviewIds.slice(a, b),
          closed = ids.filter(progress),
          second = closed.filter((j) => redo.includes(j))
        return (
          '<section class="vTest groupVA"><h3>' +
          title +
          '</h3><div>' +
          ids
            .map((j, k) =>
              btn(
                'quizRI:' + j,
                String(k + a + 1) + (progress(j) ? (redo.includes(j) ? ' ↻' : ' ✓') : ''),
                progress(j) ? (redo.includes(j) ? 'revised' : 'good') : '',
                titleAttr(k + a + 1, j),
              ),
            )
            .join('') +
          '</div><small>' +
          (closed.length - second.length) +
          ' de primeira · ' +
          second.length +
          ' após rever · ' +
          (ids.length - closed.length) +
          ' por fazer</small></section>'
        )
      })
      .join('')
    const again = redo.length
      ? '<details class="retryR"><summary>Para retomar · ' +
        redo.length +
        '</summary><div>' +
        redo.map((j) => btn('quizRI:' + j, DATA[j - 1][0])).join('') +
        '</div></details>'
      : ''
    vOpen(
      advanced ? 'project revisionRA' : 'project',
      'Revisão de 20 questões',
      head +
        '<p>A revisão não altera as estrelas do mapa.</p>' +
        parts +
        again +
        '<div class="vFoot">' +
        btn('bankRI', 'Prática por tema') +
        (advanced ? btn('transfers', 'Novos casos') : '') +
        (done || redo.length ? btn('resetRI', 'Refazer revisão') : '') +
        (next
          ? btn('quizRI:' + next, book.reviewAt ? 'Continuar' : 'Começar', 'primary')
          : btn('close', 'Voltar ao mapa', 'primary')) +
        '</div>',
    )
    function titleAttr(i, j) {
      return title('Questão ' + i + ' · ' + DATA[j - 1][0] + (progress(j) ? ' · resolvida' : ''))
    }
  }
  let bankState = { term: '', filter: 'all', anchor: 0 }
  function bankRI() {
    const records = answersRI(),
      done = Object.keys(records).filter((k) => !k.startsWith('r') && records[k].done).length
    vOpen(
      'finder bankView',
      'Prática por tema',
      '<div class="vHead">' +
        pic('graph') +
        '<div><small>' +
        done +
        ' DE 84 QUESTÕES · ' +
        range(6).filter((i) => count(i + 43) === 3).length +
        ' DE 6 JOGOS</small><h2 tabindex="-1">Prática por tema</h2></div>' +
        xclose() +
        '</div><div class="riFields"><input type="search" id="bankQuery" aria-label="Buscar na prática por tema ou número" placeholder="Tema ou nº"><select id="bankFilter" aria-label="Filtrar prática"><option value="all">Todos os tipos</option><option value="pending">A concluir</option><option value="choice">Escolha</option><option value="numeric">Cálculo</option><option value="write">Justificativa</option><option value="lab">Jogo</option></select></div><div id="bankInfo" role="status"></div><div id="findV" class="riBank"></div><div class="vFoot">' +
        btn('reviewRI', 'Revisão') +
        btn(
          'exportRI',
          'Baixar respostas',
          '',
          done || Object.values(records).some((v) => v.answer !== undefined || v.done)
            ? ''
            : 'disabled',
        ) +
        btn('close', 'Fechar', 'primary') +
        '</div>',
    )
    const query = $('bankQuery'),
      filter = $('bankFilter'),
      list = $('findV')
    query.value = bankState.term
    filter.value = bankState.filter
    function filterRows() {
      const term = cleanV(query.value.trim()),
        kind = filter.value
      bankState.term = query.value
      bankState.filter = kind
      const rows = DATA.flatMap(([name, img, , original, skill], i) => {
        const id = i + 1
        const hay = cleanV(
          [name, original, skill, ...nativeRI[i].map((x) => x.q), ...vocab[id]].join(' '),
        )
        if (
          term &&
          (/^\d+$/.test(term) ? +term !== id : !term.split(/\s+/).every((t) => hay.includes(t)))
        )
          return []
        const actions =
          i < 42
            ? nativeRI[i].flatMap((q, k) => {
                const rec = records[id + '-' + k],
                  type = q.rubric.length ? 'write' : q.opts.length ? 'choice' : 'numeric'
                if (kind !== 'all' && (kind === 'pending' ? rec?.done : kind !== type)) return []
                const label = {
                  write: 'Justificar',
                  choice: 'Escolher',
                  numeric: 'Cálculo ' + (k + 1),
                }[type]
                return [
                  btn(
                    'practiceRI:' + id + ':' + k,
                    label + (rec?.done ? ' ✓' : rec?.seen || rec?.answer !== undefined ? ' …' : ''),
                    rec?.done ? 'doneRI' : '',
                    title(label + ' · ' + name + (rec?.done ? ' · concluído' : '')),
                  ),
                ]
              })
            : kind === 'all' || kind === 'lab' || (kind === 'pending' && count(id) < 3)
              ? [btn('goV:' + id, 'Jogar · ' + count(id) + '/3', count(id) === 3 ? 'doneRI' : '')]
              : []
        if (!actions.length) return []
        return [
          '<section id="bankRow' +
            id +
            '">' +
            pic(img) +
            '<b>' +
            id +
            ' · ' +
            name +
            '</b>' +
            actions.join('') +
            '</section>',
        ]
      })
      $('bankInfo').textContent = rows.length
        ? rows.length +
          (rows.length === 1 ? ' tema encontrado' : ' temas encontrados') +
          ' · ✓ concluído · … em andamento'
        : 'Nenhum resultado. Mude o filtro ou a busca.'
      list.innerHTML = rows.join('') || btn('clearFilterRI', 'Limpar filtros')
      list.scrollTop = 0
    }
    filterRows()
    const anchor = $('bankRow' + bankState.anchor)
    if (anchor) anchor.scrollIntoView({ block: 'nearest' })
    query.oninput = filter.onchange = filterRows
    query.onkeydown = (e) => {
      if (e.key === 'Enter') list.querySelector('button')?.click()
    }
  }

  function readValueRI(raw, unit) {
    let t = raw.trim().replace(/^R\$\s*/i, 'R$')
    if (unit === 'reais') t = t.replace(/^R\$/i, '')
    if (unit.startsWith('porcentagem')) t = t.replace(/%$/, '')
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(t)) t = t.replaceAll('.', '')
    if (!/^\d+(?:[,.]\d{1,2})?$/.test(t)) return null
    return Number(t.replace(',', '.'))
  }
  function practiceRI(j, k = 0, review = false) {
    if (!review) bankState.anchor = j
    const task = nativeRI[j - 1][k],
      { q, opts, a, why, unit, rubric } = task,
      writing = !!rubric.length,
      choice = !!opts.length
    const key = review ? 'r' + j : j + '-' + k
    const answers = answersRI()
    answers[key] ??= {}
    const record = answers[key]
    if (review) {
      book.reviewAt = j
      persist()
    }
    const name = DATA[j - 1][0],
      step = reviewIds.indexOf(j)
    const parent = review ? 'reviewRI' : 'bankRI'
    const header =
      '<div class="vHead">' +
      pic(DATA[j - 1][1]) +
      '<div><small>' +
      (review
        ? 'REVISÃO · ' + (step + 1) + ' DE 20'
        : 'PRÁTICA · ' + j + ' · ' + (k + 1) + ' DE 2') +
      '</small><h2 tabindex="-1">' +
      name +
      '</h2></div>' +
      btn('readRI', ico('Volume2'), 'cross', title('Ouvir questão')) +
      xclose() +
      '</div>'
    const hint = writing
      ? 'Use dados fictícios. Se preferir, explique em voz alta e confira os critérios.'
      : 'Confira o dado e a unidade. Você pode consultar o caderno da atividade.'
    const label =
      unit === 'reais'
        ? 'Valor em R$'
        : unit.startsWith('porcentagem')
          ? 'Percentual' + (unit.endsWith('ao ano') ? ' ao ano' : '')
          : 'Quantidade de ' + unit
    const field = writing
      ? '<label for="answerRI">Minha justificativa · opcional</label><textarea id="answerRI" rows="3" maxlength="4000" placeholder="Minha decisão… O dado que usei… Eu mudaria de ideia se…"></textarea>'
      : choice
        ? opts.map((o, i) => btn('answerRI:' + i, safeV(o), '', pr(false))).join('')
        : '<label>' +
          label +
          '<input id="answerRI" inputmode="decimal" autocomplete="off" placeholder="0,00" maxlength="20"></label>'
    vOpen(
      'project riQuiz',
      name,
      header +
        '<p class="vPrompt">' +
        safeV(q) +
        '</p><div class="quizVA">' +
        field +
        '</div><div id="replyRI" role="status"></div><div class="vFoot">' +
        btn(parent, review ? 'Ver revisão' : 'Todos os temas') +
        btn('qTip', ico('Lightbulb') + ' Dica') +
        btn('verifyRI', writing ? 'Ver critérios' : 'Conferir', 'primary') +
        '</div>',
    )
    const tip = vd.querySelector('[data-do=qTip]'),
      reply = $('replyRI'),
      send = vd.querySelector('[data-do=verifyRI]'),
      input = $('answerRI'),
      buttons = [...vd.querySelectorAll('.quizVA button')]
    if (input && !writing) advanced?.calcRA(reply, input)
    function mark() {
      for (const [i, b] of buttons.entries()) {
        b.classList.toggle('active', record.answer === i)
        b.setAttribute('aria-pressed', record.answer === i)
      }
    }
    function storeRI(value) {
      silence()
      record.answer = value
      persist()
      mark()
      if (!writing || !record.seen) {
        reply.className = ''
        reply.textContent = hint
      }
    }
    if (choice) {
      mark()
      buttons.forEach((b, i) => {
        b.onclick = () => storeRI(i)
      })
    } else {
      input.value = String(record.answer ?? '')
      input.oninput = () => {
        storeRI(input.value)
        if (writing && record.seen) {
          record.done = false
          record.criteria = []
          send.textContent = 'Concluir autoavaliação'
          reply.querySelectorAll('input').forEach((el) => {
            el.checked = false
          })
          persist()
        }
      }
      if (!writing)
        input.onkeydown = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            send.click()
          }
        }
    }
    reply.textContent = hint
    tip.onclick = () => {
      silence()
      reply.className = ''
      reply.textContent = writing
        ? 'Diga o que você escolheu, qual dado usou e o que poderia mudar a decisão.'
        : practiceTips[j - 1]
    }
    function show() {
      tip.hidden = writing
      if (writing) vd.querySelector('[data-do=bankRI]').textContent = 'Sair e salvar'
      if (!writing) {
        tip.textContent = 'Refazer questão'
        tip.onclick = () => {
          answersRI()[key] = { redo: true, retry: !!record.retry }
          persist()
          practiceRI(j, k, review)
        }
      }
      buttons.forEach((b) => {
        b.disabled = true
      })
      if (input && !writing) {
        input.readOnly = true
        vd.querySelector('.calcRA')?.remove()
      }
      reply.className = 'good'
      reply.innerHTML = writing
        ? '<b>Para comparar com sua resposta</b><p>' +
          safeV(a) +
          ' ' +
          safeV(why) +
          '</p>' +
          rubric
            .map(
              (v, i) =>
                '<label class="riCriteria"><input type="checkbox" ' +
                (record.criteria?.[i] ? 'checked' : '') +
                '>' +
                safeV(v) +
                '</label>',
            )
            .join('') +
          '<small>Autoavaliação. O texto livre não recebe nota automática.</small>'
        : '<b>' +
          (record.retry || record.redo ? 'Você revisou a resposta.' : 'Resposta correta.') +
          '</b> ' +
          safeV(why)
      if (writing)
        reply.querySelectorAll('input').forEach((box, i) => {
          box.onchange = () => {
            record.criteria ??= []
            record.criteria[i] = box.checked
            record.done = false
            send.textContent = 'Concluir autoavaliação'
            persist()
          }
        })
      const next = review
        ? reviewIds
            .slice(step + 1)
            .concat(reviewIds.slice(0, step))
            .find((t) => !answersRI()['r' + t]?.done)
        : null
      send.textContent = review
        ? next
          ? 'Próxima questão'
          : 'Ver resultado'
        : k
          ? 'Voltar aos temas'
          : nativeRI[j - 1][1].rubric.length
            ? 'Justificar'
            : 'Segundo caso'
      send.onclick = () =>
        review ? (next ? practiceRI(next, 0, true) : reviewHome()) : k ? bankRI() : practiceRI(j, 1)
      if (writing) {
        const leave = vd.querySelector('[data-do=bankRI]')
        leave.textContent = 'Voltar aos temas'
        send.textContent = record.done ? 'Autoavaliação concluída' : 'Concluir autoavaliação'
        send.disabled = !!record.done
        const status = document.createElement('p')
        status.setAttribute('role', 'status')
        status.className = 'riRubric'
        reply.append(status)
        function progress() {
          const num = (record.criteria || []).filter(Boolean).length
          status.textContent = record.done
            ? 'Você conferiu os critérios.'
            : num +
              ' de ' +
              rubric.length +
              ' critérios conferidos. Marque os que sua explicação atende.'
          send.disabled = !!record.done || !num
        }
        progress()
        reply.onchange = progress
        input.addEventListener('input', progress)
        send.onclick = () => {
          record.done = true
          persist()
          bankRI()
        }
        reply.setAttribute('tabindex', '-1')
        reply.focus({ preventScroll: true })
      } else {
        if ((review && !next) || k === 1)
          vd.querySelector('[data-do="' + parent + '"]').hidden = true
        send.focus({ preventScroll: true })
      }
      reply.scrollIntoView({ block: 'nearest' })
    }
    vd.querySelector('[data-do=readRI]').onclick = () =>
      speak(record.done || record.seen ? [...(writing ? [a] : []), why, ...rubric] : [q, ...opts])
    send.onclick = () => {
      silence()
      const picked = choice ? record.answer : readValueRI(String(record.answer ?? ''), unit)
      if (record.done) return
      if (!writing && picked == null) {
        reply.textContent = choice
          ? 'Selecione uma opção.'
          : 'Use um número com até duas casas decimais.'
        input?.focus()
        return
      }
      if (!writing && a !== picked) {
        record.retry = true
        persist()
        reply.className = 'viWarn'
        reply.textContent = choice
          ? 'Reveja sua escolha. ' + practiceTips[j - 1]
          : (picked > a ? 'Seu resultado ficou acima. ' : 'Seu resultado ficou abaixo. ') +
            practiceTips[j - 1]
        return
      }
      if (writing) record.seen = true
      else record.done = true
      persist()
      show()
    }
    if (record.done || record.seen) show()
  }
  function exportRI() {
    const rows = [
      libraryLearnerName('educacao-financeira-realizador-intermediario').title +
        ' · Prática e revisão',
    ]
    for (const [key, v] of Object.entries(answersRI())) {
      const review = key.startsWith('r'),
        [j, k = 0] = key.replace('r', '').split('-').map(Number),
        item = nativeRI[j - 1]?.[k]
      if (!item || (v.answer === undefined && !v.done)) continue
      rows.push(
        DATA[j - 1][0] +
          ' · ' +
          (review ? 'Revisão' : 'Prática') +
          '\n' +
          item.q +
          '\nMinha resposta · ' +
          (item.opts[v.answer] ??
            (v.answer || (item.rubric.length ? 'Sem registro escrito' : 'Sem resposta'))) +
          '\n' +
          (item.rubric.length
            ? 'Autoavaliação · ' +
              (v.done ? 'concluída' : 'em andamento') +
              '\n' +
              item.rubric.map((x, i) => (v.criteria?.[i] ? '[x] ' : '[ ] ') + x).join('\n')
            : v.done
              ? item.why
              : 'Em andamento'),
      )
    }
    saveTextVI('minhas-respostas', rows.join('\n\n'))
  }
  function actRI(str) {
    const [a, b, c] = str.split(':'),
      i = +b,
      j = +c
    if (a === 'goalsR') goalR()
    else if (a === 'routeR') goalR(i)
    else if (a === 'hearGoals')
      speak(
        'Escolha uma situação do seu dia a dia. Cada percurso sugere quatro atividades. Você pode começar por qualquer uma.',
      )
    else if (a === 'freeR') {
      delete book.route
      persist()
      vd.close()
      menu()
    } else if (a === 'pathGo') {
      book.route = i
      persist()
      vd.close()
      open(j)
    } else if (a === 'reviewRI') reviewHome()
    else if (a === 'bankRI') bankRI()
    else if (a === 'clearFilterRI') {
      bankState = { term: '', filter: 'all', anchor: 0 }
      bankRI()
    } else if (a === 'exportRI') exportRI()
    else if (a === 'csvRI') csvRI()
    else if (a === 'quizRI') practiceRI(i, 0, true)
    else if (a === 'practiceRI') practiceRI(i, j)
    else if (a === 'resetRI')
      vOpen(
        'project',
        'Refazer revisão',
        '<h2 tabindex="-1">Refazer as 20 questões?</h2><p>O mapa, as respostas por tema, o projeto e o caderno continuam salvos.</p><div class="vFoot">' +
          btn('reviewRI', 'Cancelar') +
          btn('confirmReview', 'Refazer revisão', 'primary') +
          '</div>',
      )
    else if (a === 'confirmReview') {
      delete book.reviewAt
      for (const k in answersRI()) if (k.startsWith('r')) delete book.practice[k]
      persist()
      reviewHome()
    } else if (a === 'clearRI')
      vOpen(
        'project',
        'Limpar dados locais',
        '<h2 tabindex="-1">Limpar os dados desta aba?</h2><p>Serão removidos o projeto, a prática, a revisão e as anotações locais do intermediário. As estrelas e as tentativas da plataforma continuam salvas.</p><div class="vFoot">' +
          btn('notesVI', 'Cancelar') +
          btn('confirmClear', 'Limpar dados locais', 'primary') +
          '</div>',
      )
    else if (a === 'confirmClear') {
      bankState = { term: '', filter: 'all', anchor: 0 }
      book.entries = {}
      for (const k of [
        'film',
        'extra',
        'application',
        'fair',
        'practice',
        'reviewAt',
        'route',
        'returnGoal',
      ])
        delete book[k]
      persist()
      vd.close()
      menu()
    } else if (!['answerRI', 'verifyRI', 'readRI', 'qTip'].includes(a)) return false
    return true
  }
  function goalR(i = -1) {
    const head =
      '<div class="vHead"><div><small>POR OBJETIVO · ESCOLHA LIVRE</small><h2 tabindex="-1">O que você quer resolver?</h2></div>' +
      btn('hearGoals', ico('Volume2'), 'cross', title('Ouvir orientação')) +
      xclose() +
      '</div>'
    if (i === -1)
      return vOpen(
        'project',
        'Por objetivo',
        head +
          '<p>Escolha uma situação para ver quatro atividades relacionadas. Você pode parar e retomar quando quiser.</p><div class="vGrid">' +
          pathsR
            .map(([img, s, t, ids], j) =>
              btn(
                'routeR:' + j,
                pic(img) +
                  '<span><b>' +
                  s +
                  '</b><small>' +
                  t +
                  '</small><small class="goCount">' +
                  (book.route === j ? 'Em uso · ' : '') +
                  ids.reduce((z, k) => z + count(k), 0) +
                  ' de 12 estrelas</small></span>' +
                  ico('ChevronRight'),
                'goalR',
              ),
            )
            .join('') +
          '</div><div class="vFoot">' +
          btn('notesVI', ico('BookOpen') + ' Meus registros') +
          (pathsR[book.route] ? btn('freeR', 'Sair do percurso') : '') +
          btn('finder', ico('Search') + ' Buscar no mapa') +
          btn('projects', advanced ? 'Mostra de cinema' : 'Feira do bairro', 'primary') +
          '</div><small>' +
          (localOK()
            ? 'O projeto, a prática e os textos do caderno ficam nesta aba. Baixe uma cópia antes de fechar.'
            : 'Apenas nesta sessão. Faça uma cópia dos registros antes de fechar.') +
          '</small>',
      )
    const [, s, t, ids] = pathsR[i],
      nextR =
        ids.includes(current().n) && count(current().n) < 3
          ? current().n
          : ids.find((j) => count(j) < 3) || ids[0]
    vOpen(
      'project',
      s,
      head +
        '<h3>' +
        s +
        '</h3><p>' +
        t +
        '</p><div class="routeR">' +
        ids
          .map((j) =>
            btn(
              'pathGo:' + i + ':' + j,
              pic(DATA[j - 1][1]) +
                '<span><b>' +
                j +
                ' · ' +
                DATA[j - 1][0] +
                '</b><small>' +
                DATA[j - 1][3] +
                '</small></span><b>' +
                count(j) +
                '/3 ★</b>',
              'goalR',
            ),
          )
          .join('') +
        '</div><div class="vFoot">' +
        btn('goalsR', 'Outros objetivos') +
        btn(
          'pathGo:' + i + ':' + nextR,
          (ids.every((j) => count(j) === 3)
            ? 'Rever '
            : ids.some((j) => count(j))
              ? 'Continuar '
              : 'Começar ') + ico('ArrowRight'),
          'primary',
        ) +
        '</div>',
    )
  }
  function routeNext(n = current().n) {
    const ids = pathsR[book.route]?.[3]
    if (!ids?.includes(n)) return null
    const p = ids.indexOf(n) + 1
    return (
      ids
        .slice(p)
        .concat(ids.slice(0, p))
        .find((j) => count(j) < 3) || 0
    )
  }
  function demandCurve(f) {
    const test = f.tests.map((v) => range(26).map((i) => calcV(v, i)))
    const x = (i) => 78 + i * 19.68
    const high = Math.ceil(Math.max(140, ...test.map((a) => a[0].net)) / 20) * 20
    const low = Math.floor(Math.min(60, ...test.map((a) => a.at(-1).net)) / 20) * 20
    const y = (n) => 17 + ((high - n) * 154) / (high - low)
    const paths = test
      .map(
        (a, j) =>
          '<polyline points="' +
          a.map((z, i) => x(i) + ',' + y(z.net)).join(' ') +
          '" fill="none" stroke="' +
          (j ? '#7436ba' : '#145adb') +
          '" stroke-linejoin="round" stroke-width="4" ' +
          (j ? 'stroke-dasharray="8 4"' : '') +
          '/>',
      )
      .join('')
    const grid = [high, 100, low]
      .map(
        (v) =>
          '<text x="66" y="' +
          (y(v) + 5) +
          '" text-anchor="end">' +
          v +
          '</text><path d="M72 ' +
          y(v) +
          ' H572" stroke="' +
          (v === 100 ? '#007355' : '#b5c9e4') +
          '" stroke-width="2" stroke-dasharray="4 4"/>',
      )
      .join('')
    const axis = [0, 5, 10, 15, 20, 25]
      .map((i) => '<text x="' + x(i) + '" y="196" text-anchor="middle">' + i + '</text>')
      .join('')
    const breaks = []
    for (let i = 1; i <= 25; i++) {
      const [a, b] = test
      const changed = Math.sign(a[i].net - b[i].net) !== Math.sign(a[i - 1].net - b[i - 1].net)
      const lost = test.map((s) => !s[i - 1].issues.length && !!s[i].issues.length)
      if (changed || lost.some(Boolean)) breaks.push(i)
    }
    const slot = document.createElement('details')
    slot.className = 'sensitivityRI'
    slot.innerHTML =
      '<summary>Ver saldos em reais no gráfico</summary><div class="chartLegend"><b>A · linha azul</b><b>B · tracejada</b><b>Meta · R$ 100</b></div><div class="curveBox"><svg viewBox="0 0 590 206" aria-hidden="true">' +
      grid +
      axis +
      paths +
      '<path id="guideRI" stroke="#132a58" stroke-width="2"/><circle id="pointRI0" r="7" fill="#145adb" stroke="#fff" stroke-width="2"/><path id="pointRI1" d="M0 -6 L6 0 0 6 -6 0Z" fill="#7436ba" stroke="#fff" stroke-width="1.5"/></svg></div><label for="dropRI">Queda na procura · <span id="fallRI"></span></label><input id="dropRI" type="range" min="0" max="25" step="1" aria-label="Queda na procura em pessoas"><output for="dropRI" id="netRI"></output><div class="edgeRI"></div><p id="messageRI"></p>'
    $('deltaVI').after(slot)
    const rangeInput = $('dropRI')
    function move(k) {
      $('loss').value = k
      $('loss').oninput()
    }
    const chips = slot.querySelector('.edgeRI')
    for (const k of new Set([0, ...breaks, 25])) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = k ? '−' + k : 'Inicial'
      b.setAttribute(
        'aria-label',
        k
          ? '−' + k + ' · simular queda de ' + k + (k === 1 ? ' pessoa' : ' pessoas')
          : 'Inicial · sem queda',
      )
      b.dataset.drop = k
      b.onclick = () => move(k)
      chips.append(b)
    }
    rangeInput.oninput = () => move(+rangeInput.value)
    slot.querySelector('svg').onclick = (e) => {
      const rect = e.currentTarget.getBoundingClientRect()
      move(
        Math.min(
          25,
          Math.max(0, Math.round((((e.clientX - rect.left) * 590) / rect.width - 78) / 19.68)),
        ),
      )
    }
    slot.ontoggle = () => {
      if (slot.open) slot.scrollIntoView({ block: 'nearest' })
    }
    return () => {
      const i = f.lost,
        [a, b] = test.map((rows) => rows[i])
      rangeInput.value = i
      $('guideRI').setAttribute('d', 'M' + x(i) + ' 10 V175')
      ;[a, b].forEach((t, j) => {
        $('pointRI' + j).setAttribute('transform', 'translate(' + x(i) + ' ' + y(t.net) + ')')
      })
      $('fallRI').textContent = i + (i === 1 ? ' pessoa' : ' pessoas')
      $('netRI').textContent = 'A · ' + M(a.net) + '   /   B · ' + M(b.net)
      for (const el of chips.children)
        el.setAttribute('aria-pressed', String(+el.dataset.drop === i))
      const below = [a, b].flatMap((v, k) => (v.net < 100 ? ['AB'[k]] : []))
      const cap = [a, b].some((v) => v.cost > 390) || f.tests.some((t) => t[1] > 10)
      $('messageRI').textContent =
        (below.length === 2
          ? 'Ambas ficam abaixo da meta.'
          : below.length
            ? 'Só ' + below[0] + ' fica abaixo de R$ 100.'
            : 'As duas atingem R$ 100 ou mais.') +
        ' ' +
        (cap
          ? 'Verifique também os limites de impressão e preço.'
          : a.net === b.net
            ? 'Os saldos empatam. Compare o estoque.'
            : (a.net > b.net ? 'A' : 'B') +
              ' tem saldo maior por ' +
              M(Math.abs(a.net - b.net)) +
              '.') +
        ' ' +
        (a.missed || b.missed
          ? 'Enquanto a procura supera a tiragem, as vendas ficam no limite de exemplares.'
          : 'Cada pessoa a menos reduz a receita pelo preço do livro.')
    }
  }

  function csvRI() {
    const f = getFair(),
      rows = [
        [
          'Plano',
          'Queda na procura',
          'Tiragem',
          'Preço unitário (R$)',
          'Procura inicial',
          'Vendidos',
          'Estoque',
          'Demanda não atendida',
          'Custo (R$)',
          'Receita (R$)',
          'Resultado (R$)',
          'Vendas para a meta',
          'Viável',
        ],
      ]
    f.tests.forEach((v, i) => {
      for (let k = 0; k <= 25; k++) {
        const t = calcV(v, k)
        rows.push([
          'AB'[i],
          k,
          ...v,
          t.sold,
          t.rest,
          t.missed,
          t.cost,
          t.revenue,
          t.net,
          t.min,
          t.issues.length ? 'Não' : 'Sim',
        ])
      }
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          '\ufeff' +
            rows.map((row) => row.map((x) => String(x).replace('.', ',')).join(';')).join('\r\n'),
        ],
        { type: 'text/csv;charset=utf-8' },
      ),
    )
    a.download = 'feira-do-bairro.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  function suggest(n) {
    const ids = pathsR[book.route]?.[3]
    if (!ids?.includes(n)) return null
    const game = count(n) < 3 ? n : routeNext(n)
    return game ? { game, action: 'pathGo:' + book.route + ':' + game } : null
  }
  function navigate(j) {
    if (!pathsR[book.route]?.[3].includes(j)) delete book.route
    persist()
  }
  function map() {
    if (book.returnGoal && pathsR[book.route]) goalR(book.route)
    delete book.returnGoal
    persist()
  }
  function finishRoute() {
    book.returnGoal = true
    persist()
  }
  return {
    readValueRI,
    actRI,
    routeNext,
    navigate,
    suggest,
    finishRoute,
    map,
    demandCurve,
    questions: (id) => nativeRI[id - 1].map((t) => t.q),
  }
}
