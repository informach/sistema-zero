import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
  vilaSteps,
} from '@sistemazero/core/activity-games/vila'
import {
  advancedDemos,
  areas as districts,
  intermediateDemos,
} from '@sistemazero/core/activity-games/vila-map'
import {
  vilaConta,
  vilaFalta,
  vilaFeito,
  vilaPasso,
  vilaSegredo,
} from '@sistemazero/core/activity-games/vila-recados'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { advancedStyles } from './advanced-styles'
import figures from './art.json'
import I from './icons.json'
import { intermediateStyles } from './intermediate-styles'
import { styles } from './styles'

// O único HTML ilustrado vem do pacote do jogo, nunca da ficha ou de campos do aluno.
const A = Object.fromEntries(
  Object.entries(figures).map(([name, src]) => [
    name,
    src.startsWith('data:')
      ? src
      : 'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(src)
          .replaceAll("'", '%27')
          .replaceAll('(', '%28')
          .replaceAll(')', '%29'),
  ]),
)

const order = districts.flatMap((a) => a[4])
export const vilaOrder = order
/** Uma instância por tela. O ShadowRoot isola estilos e eventos do Kids e do Admin.
 * @param {HTMLElement} element
 * @param {import('./contract').VilaOptions} host
 */
export function mountVila(element, host) {
  const scope = element.shadowRoot ?? element.attachShadow({ mode: 'open' })
  const advanced = host.tier === 'avancado'
  const guided = advanced || host.tier === 'intermediario'
  const D = advanced
    ? VILA_AVANCADO.map((game) => ({
        ...game,
        rounds: game.rounds.map((scene) =>
          scene.notes ? { ...scene, base: scene.p, p: scene.notes } : scene,
        ),
      }))
    : guided
      ? VILA_INTERMEDIARIO
      : VILA_MISSOES
  const roundNames = advanced
    ? ['Explorar', 'Comparar', 'E se mudar?']
    : ['Experimentar', 'O que mudou?', guided ? 'Explicar' : 'Desafio']
  const areas = guided
    ? districts.map((d, i) =>
        d.map((x, j) =>
          j === 5
            ? advanced
              ? [
                  'Mais notas na carteira sempre valem mais?',
                  'O que muda se a meta ficar mais cara?',
                  'Teste duas regras e compare os caminhos.',
                  'O que precisa acontecer até a data do plano?',
                  'O que pode mudar de um mês para o outro?',
                  'Qual pista faria você mudar de ideia?',
                ][i]
              : [
                  'O que muda se a feira aceitar uma troca?',
                  'Quanto guardar para realizar o plano?',
                  'Vamos comparar o começo com o fim?',
                  'O dinheiro chega quando você precisa?',
                  'Descubra o que pode mudar o resultado.',
                  'Qual pista ajuda a tomar uma decisão?',
                ][i]
            : x,
        ),
      )
    : districts
  const field = host.screen === 'field'
  element.toggleAttribute('data-field', field)
  scope.innerHTML =
    '<style>' +
    styles +
    (guided ? intermediateStyles : '') +
    (advanced ? advancedStyles : '') +
    '</style><div role="alert" id="alert"></div><main id="app"></main><slot></slot><dialog id="modal"></dialog><div id="sr" class="sr" aria-live="polite"></div>'
  const $ = (s) => scope.querySelector(s),
    root = $('#app'),
    modal = $('#modal'),
    star = I.Star,
    arrow = I.ArrowRight
  const life = new AbortController()
  const listen = (on, type, fn) => on.addEventListener(type, fn, { signal: life.signal })
  const safe = (text) => {
    const node = document.createElement('span')
    node.textContent = text
    return node.innerHTML
  }
  let busy = false,
    dirty = false,
    celebration = 'Rodada completa!'
  const art = (name, s = 48, alt = '') =>
    `<img src="${A[name]}" width="${s}" height="${s}" style="--s:${s}" alt="${alt}" data-art="${name}" draggable="false">`
  const button = (a, body, cl = '', label = '', extra = '') =>
    `<button type="button" class="${cl}" data-a="${a}" ${label ? 'aria-label="' + label + '"' : ''} ${extra}>${body}</button>`
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  /** Nestes jogos o preço aparece como na loja, "R$ 6,00", e a fala diz "6 reais". */
  const reais = () =>
    advanced ? [1, 3, 4, 5, 8, 11, 43].includes(id) : !guided && id === 1 && level === 1
  const preco = (n) => (reais() ? 'R$ ' + n + (n === '?' ? '' : ',00') : String(n))
  /** O mesmo valor dentro de uma frase. */
  const valor = (n) => (reais() ? n + (n === 1 ? ' real' : ' reais') : String(n))
  const badge = (n, ico = 'coin') =>
    `<span class="amount">${reais() ? preco(n) : art(ico, 24) + n}</span>`
  const chips = (n, total = n) =>
    `<span class="coins" role="img" aria-label="${n} de ${total} moedas">${list(total, (i) => (i < n ? art('coin', 27) : '<i></i>'))}</span>`
  const row = (...s) => '<div class="row">' + s.join('') + '</div>',
    col = (...s) => '<div class="col">' + s.join('') + '</div>',
    small = (t) => '<small>' + t + '</small>',
    flag = (text, style = '') => '<span class="flag ' + style + '">' + text + '</span>'
  const idx = (i) => areas.findIndex((a) => a[4].includes(i))
  const prefs = {
    won: [...(host.progress?.won ?? [])],
    drafts: {},
    area: host.progress?.area ?? 0,
    quiet: false,
  }
  for (const [key, d] of Object.entries(host.progress?.drafts ?? {})) {
    prefs.drafts[key] = {
      ...d.play,
      prove: !!d.play?.proving || d.play?.why !== undefined,
      why: d.play?.why ?? -1,
      touched: d.touched,
      history: [],
      links: d.play ? [...d.play.links] : [-1, -1],
    }
  }
  try {
    prefs.quiet = sessionStorage.getItem('vila.silencio') === '1'
  } catch {}
  function recentDraft(ids) {
    return ids
      .flatMap((id) => [0, 1, 2].map((level) => ({ id, level, d: prefs.drafts[id + '-' + level] })))
      .filter((e) => e.d)
      .sort((a, b) => b.d.touched - a.d.touched)[0]
  }
  let pageNo = -1,
    only = 'all',
    returnTo = '',
    area = prefs.area,
    id = 1,
    level = 0,
    view = 'map',
    v,
    g,
    r,
    selected = -1,
    notice = '',
    noticeKind = '',
    demo = 0,
    running = false,
    timer = 0,
    panel = '',
    snapshot,
    wasWrong = false,
    erros = 0,
    vistos = []
  const key = () => id + '-' + level,
    passed = (i, n) => prefs.won.includes(i + '-' + n),
    count = (i) => [0, 1, 2].filter((n) => passed(i, n)).length
  function save() {
    try {
      sessionStorage.setItem('vila.silencio', prefs.quiet ? '1' : '0')
    } catch {}
  }
  function stop() {
    host.stop()
  }
  function say(text, force = false) {
    if (!prefs.quiet || force)
      host.speak((Array.isArray(text) ? text : [text]).filter(Boolean).map(String))
  }
  function announce(t) {
    $('#sr').textContent = t
    say(t)
  }
  function stars(i) {
    return (
      '<span class="stars" aria-label="' +
      count(i) +
      ' de 3 estrelas">' +
      list(3, (n) => '<i class="' + (passed(i, n) ? 'won' : '') + '">' + star + '</i>') +
      '</span>'
    )
  }
  function meter() {
    return `<span class="meter" aria-label="${prefs.won.length} de 132 estrelas">${star}<span>${prefs.won.length} <small>/ 132</small></span></span>`
  }
  function controls() {
    return (
      button('adult', I.Users + '<span>Para o adulto</span>', 'white top', 'Para o adulto') +
      button(
        'mute',
        prefs.quiet ? I.VolumeX : I.Volume2,
        'white mute',
        prefs.quiet ? 'Ativar som' : 'Silenciar',
      ) +
      button('hear', I.Volume2 + '<span>Ouvir</span>', 'yellow top', 'Ouvir de novo')
    )
  }
  /** O nome que a criança lê neste mapa; a Vila das Moedas é o lugar dos três. */
  const nome = libraryLearnerName(
    'educacao-financeira-explorador-' +
      (advanced ? 'avancado' : guided ? 'intermediario' : 'basico'),
  )
  function header() {
    return `<header>${view === 'map' ? `${button('map', I.ArrowLeft, 'white back', host.exitLabel ?? 'Voltar às bibliotecas')}<div class="brand">${art('coin', 58)}<div><h1>${nome.title}</h1><small>Vila das Moedas · ${nome.label.split(' · ')[1]}</small></div></div><div class="spacer"></div>${meter()}` : `${button('map', I.ArrowLeft, 'white back', 'Voltar ao mapa')}<div class="brand gamebrand"><span>${art(g.icon, 46)}</span><div><h1>${g.title}</h1><small>${nome.title}</small></div></div><nav aria-label="Rodadas">${list(3, (i) => button('round:' + i, passed(id, i) ? star : i + 1, (i === level ? 'here ' : '') + (passed(id, i) ? 'done' : ''), 'Rodada ' + (i + 1) + ' · ' + roundNames[i], i === level ? 'aria-current="step"' : ''))}</nav>`}${controls()}</header>`
  }
  /**
   * A pergunta fica no alto do balão o tempo todo, com o que já foi feito (✓) logo acima. O recado
   * (pista, acerto ou quase) entra embaixo, sem tirar a pergunta da tela.
   */
  function guide(t, pose = 'ztalk', aviso = '', tipo = 'dica', antes = []) {
    const linhas = antes.map((linha) => '<div>' + small('✓ ' + linha) + '</div>').join('')
    const recado = aviso ? `<div role="status" data-resposta="${tipo}">${aviso}</div>` : ''
    return `<div class="guide">${art(pose, 83, 'Zappy')}<div class="bubble"><div>${linhas}<div>${t}</div>${recado}</div></div></div>`
  }
  function mission(i, chosen) {
    const item = D[i - 1],
      n = count(i),
      pending = [0, 1, 2].some((k) => prefs.drafts[i + '-' + k])
    return button(
      'game:' + i,
      `<span class="mini">${art(item.icon, 48)}</span><span><b>${item.title}</b>${stars(i)}${pending ? '<em>Continuar</em>' : n === 3 ? '<em>Concluída</em>' : ''}</span>${I.ChevronRight}`,
      'mission ' + (chosen ? 'chosen' : ''),
      item.title + ', ' + n + ' de 3 estrelas',
    )
  }
  const portrait = () =>
    matchMedia('(min-width:601px) and (max-width:1100px) and (orientation:portrait)').matches
  function map() {
    const z = areas[area],
      pending = recentDraft(z[4]),
      first = pending?.id ?? z[4].find((i) => count(i) < 3) ?? z[4][0]
    const per = portrait()
        ? 3
        : innerWidth > 800
          ? innerHeight >= 920
            ? 4
            : 3
          : guided || innerWidth >= 601
            ? 3
            : 10,
      pages = Math.ceil(z[4].length / per)
    pageNo = Math.max(
      0,
      Math.min(pages - 1, pageNo < 0 ? Math.floor(z[4].indexOf(first) / per) : pageNo),
    )
    const slice = z[4].slice(pageNo * per, pageNo * per + per)
    const target = slice.includes(first) ? first : (slice.find((i) => count(i) < 3) ?? slice[0])
    return `<div class="layout"><section class="atlas" aria-label="Mapa da vila" style="background-image:url(${A.village})">
 ${button('all', I.ListFilter + 'Todas as missões', 'white directory')}
 ${areas
   .map(([name, icon, x, y, ids, , color], i) => {
     const total = ids.filter((k) => count(k) === 3).length
     return button(
       'zone:' + i,
       `<span class="building">${art(icon, 92)}<b>${total === ids.length ? I.Check : i + 1}</b></span><span class="district">${name}</span><span class="dots">${ids.map((k) => '<i class="' + (count(k) === 3 ? 'full' : count(k) ? 'some' : '') + '"></i>').join('')}</span>`,
       'zone ' + (area === i ? 'active' : ''),
       name + ', ' + total + ' de ' + ids.length + ' missões completas',
       `style="--x:${x / 9}%;--y:${y / 7.24}%;--c:${color}" aria-pressed="${area === i}"`,
     )
   })
   .join('')}
 <span class="avatar" style="--x:${(z[2] + 104) / 9}%;--y:${(z[3] - 37) / 7.24}%">${art('zappy', 78)}</span>
 <div class="mapkey">${I.Compass} ${order.filter((i) => count(i) === 3).length} de 44 missões</div></section>
 <section class="card side" id="side" style="--c:${z[6]}">
 <div class="side-title"><div>${small('BAIRRO ' + (area + 1) + ' DE 6')}<h2>${z[0]}</h2></div>${art(z[1], 64)}</div>
 ${guide(z[5])}
 <div class="list-title">Missões <span>${z[4].filter((i) => count(i) === 3).length} / ${z[4].length}</span></div>
 <div class="track"><i style="width:${(100 * z[4].reduce((s, i) => s + count(i), 0)) / (z[4].length * 3)}%"></i></div>
 <div class="missions">${slice.map((i) => mission(i, i === target)).join('')}</div>
 <div class="mapfoot">${pages > 1 ? '<div class="pager">' + button('page:-1', I.ChevronLeft, 'soft', 'Missões anteriores', pageNo === 0 ? 'disabled' : '') + '<span aria-live="polite">' + (pageNo + 1) + ' / ' + pages + '</span>' + button('page:1', I.ChevronRight, 'soft', 'Mais missões', pageNo + 1 === pages ? 'disabled' : '') + '</div>' : ''}
 ${button('game:' + target, (recentDraft([target]) ? 'Retomar' : count(target) === 3 ? 'Repetir' : count(target) ? 'Continuar' : 'Vamos lá!') + arrow, 'green mainbtn', 'Abrir ' + D[target - 1].title)}</div></section></div>`
  }
  const basicDemos = {
    bag: [
      'Toque na maçã para pegar.',
      'A maçã foi para a cesta.',
      'A maçã voltou. As moedas também!',
    ],
    match: [
      'Escolha uma placa.',
      'Veja a placa azul. Agora procure o desenho.',
      'A placa encaixou! Você pode trocar depois.',
    ],
    stamp: ['Escolha um carimbo.', 'Agora escolha um recado.', 'O carimbo ficou no recado.'],
    split: ['Toque na carteira.', 'Escolha o destino da moeda.', 'Uma moeda foi para o almoço.'],
    pix: [
      'Toque no celular.',
      'Escolha a conta da padaria.',
      'Saiu uma moeda de Debinha e entrou uma na padaria.',
    ],
    goal: [
      'Escolha o depósito da semana.',
      'Agora toque no cofre.',
      'O total cresceu. Veja quanto falta.',
    ],
    half: ['Toque no pote de Debinha.', 'Agora toque no pote de Dedé.', 'Uma ficha mudou de lado.'],
    cash: [
      'Receba a venda do suco.',
      'O saldo cresceu. Pague os copos.',
      'O dinheiro dos copos saiu.',
    ],
    income: [
      'Receba o valor da venda.',
      'Agora junte a distribuição.',
      'Compare o total com o preço pago.',
    ],
    grow: [
      'Veja o grupo do começo.',
      'Avance uma vez. Observe o total.',
      'Avance mais uma vez. Quanto entrou?',
    ],
    pack: [
      'Pegue um pacote na loja A.',
      'Veja o total com a entrega.',
      'Pegue um pacote na outra loja e compare.',
    ],
    unit: [
      'Toque para repartir o preço.',
      'Veja as moedas de cada maçã.',
      'Agora compare com a outra loja.',
    ],
    discount: [
      'Toque para aplicar a etiqueta.',
      'O preço mudou.',
      'Desfaça para ver o preço inicial.',
    ],
    parts: [
      'Toque para somar a parcela.',
      'Entrou a primeira parcela.',
      'O segundo mês também conta.',
    ],
    time: [
      'Veja o dia da festa.',
      'Toque para testar a primeira caixa.',
      'Teste a outra. Veja as datas.',
    ],
    price: [
      'Observe os dois preços.',
      'Toque para somar a primeira cesta.',
      'Some a segunda e compare.',
    ],
    power: [
      'Veja quanto custa um pão.',
      'Toque para comprar os pães.',
      'Compre de novo com os outros preços.',
    ],
    path: [
      'Veja o preço do começo.',
      'Abra um caminho.',
      'Veja como o preço pode mudar no outro caminho.',
    ],
    file: ['Abra uma pista.', 'Veja a informação que apareceu.', 'Abra a outra para comparar.'],
    offer: ['Confira a oferta.', 'Abra as condições.', 'Leia a mensagem antes de escolher.'],
    read: ['Veja o que a pergunta pede.', 'Abra a pista do início.', 'Agora confira o gasto.'],
  }
  basicDemos.juice = [
    'Toque no suco para pegar.',
    'O suco foi para a cesta.',
    'O suco voltou. As moedas também!',
  ]
  const practiceCards = {
    terms: ['Cesta', 'Carteira'],
    art: ['basket', 'wallet'],
    labels: ['Guarda comida.', 'Leva dinheiro.'],
    samples: ['Lanche da tarde.', 'Moedas para a feira.'],
  }
  basicDemos.match = [
    'Toque numa placa e depois no desenho.',
    'A placa escolhida fica azul.',
    'A placa chegou ao desenho. Você pode trocar.',
  ]
  basicDemos.stamp = [
    'Aperte um carimbo.',
    'Agora toque no recado que combina.',
    'O recado ganhou o carimbo.',
  ]
  basicDemos.change = [
    'Pegue uma nota do caixa.',
    'A nota de 2 foi para a mão de Debinha.',
    'Mais uma nota de 2. Ainda não é o troco todo: confira quanto falta.',
  ]
  basicDemos.rebuild = [
    'Olhe a primeira informação.',
    'Procure a sobra no primeiro cartão.',
    'Agora observe o gasto.',
  ]
  const demoTexts = advanced ? advancedDemos : guided ? intermediateDemos : basicDemos
  function caseArt(n, k, i) {
    if (advanced) return null
    const icons = {
      2: ['phone shield', 'paper shield'],
      3: ['lia leo', 'bike bike'],
      13: ['bank bank', 'bank dial'],
      14: ['factory people', 'shop house'],
      15: ['wallet pig', 'wallet plant'],
      17: ['paper dial', 'paper graph'],
      18: ['basket bank', 'bank basket'],
      19: ['open calendar', 'wallet calendar'],
      20: ['book people', 'paper school'],
      21: ['paper factory', 'share graph'],
      22: ['bank basket', 'shop paper'],
      24: ['shop share', 'graph basket'],
      27: ['shield people', 'graph bank'],
      28: ['bank basket', 'paper basket'],
      29: ['open calendar', 'wallet paper'],
      30: ['bank basket', 'paper bank'],
      31: ['book people', 'book people'],
      32: ['open clock', 'clock paper'],
      33: ['paper house', 'paper plant'],
      34: ['people bank', 'people bank'],
      35: ['bank share', 'phone graph'],
      36: ['house plant', 'house plant'],
      37: ['graph globe', 'paper share'],
    }
    return icons[n]?.[k - 1]?.split(' ')[i]
  }
  function advancedPicture(n, k, i) {
    const [, t, d] = r.cards[i]
    const day = (a) => row(art('calendar', 35), flag('Dia ' + a, 'blue'))
    const marker = (label, b = 'blue') => flag(label, b)
    const call = {
      1: [['4 × 25 centavos', '1 real']],
      2: [
        ['CDB', 'Selic'],
        ['Oferta nova', 'Mesma meta'],
      ],
      7: [['25%', '50%']],
      13: [
        ['8%', '12%'],
        ['8%', '8%'],
      ],
      16: [
        ['Crédito', '8 → 6'],
        ['Sem pagamento', 'Ver regras'],
      ],
      17: [
        ['9 no fim', '9 no fim'],
        ['9 no fim', '7 hoje'],
      ],
      18: [
        ['1 mês', '2 meses'],
        ['Janeiro · +2', 'Janeiro · +1'],
      ],
      19: [
        ['Fixo', 'Segue a Selic'],
        ['Alta', 'Mais baixa'],
      ],
      20: [
        ['Horários amplos', 'Outra regra'],
        ['Agora', 'Amanhã'],
      ],
      21: [
        ['Banco', 'Cooperativa'],
        ['Cooperativa', 'Banco'],
      ],
      22: [
        ['CDB', 'Cota'],
        ['Empresa', 'Cota'],
      ],
      24: [
        ['Subiu', 'Caiu'],
        ['Caiu um pouco', 'Subiu'],
      ],
      25: [
        ['Segredo', 'Código'],
        ['Foto', 'Código'],
      ],
      26: [
        ['A · 3', 'B · 4'],
        ['5 − 1', 'A · 4   B · 3'],
      ],
      27: [
        ['Atende', 'Fiscaliza'],
        ['Depósitos', 'Regras'],
      ],
      28: [
        ['100%', '50%'],
        ['100%', '50%'],
      ],
      30: [
        ['IPCA', 'Taxa fixa'],
        ['9', '8'],
      ],
      31: [
        ['5 anos', '20 anos'],
        ['Voltou', 'Ganho'],
      ],
      32: [
        ['Selic', 'Horários'],
        ['Selic', 'Pausa'],
      ],
      33: [
        ['LCI', 'LCA'],
        ['9', '6'],
      ],
      34: [
        ['CDB', 'RDC'],
        ['Banco', 'RDB'],
      ],
      35: [
        ['Vila', 'Vila'],
        ['Vila', 'Praia'],
      ],
      36: [
        ['3', '?'],
        ['3', '1'],
      ],
      37: [
        ['Empresa', 'Fundo'],
        ['Fábrica', 'Loja'],
      ],
      38: [
        ['2', '?'],
        ['4', '2'],
      ],
      43: [['R$ 14,00 + R$ 8,00', 'R$ 21,00']],
    }
    if (n === 28 && k === 2)
      return row(
        marker(i ? '50%' : '100%'),
        '<span class="ruler">' + list(i ? 6 : 12, () => '<i></i>') + '</span>',
      )
    if (n === 23) return i ? row(chips(2), chips(2), chips(2)) : chips(6)
    if (n === 31 && k === 1) return row(list(i ? 4 : 1, () => marker('5 anos')))
    if (n === 33 && k === 2) return day(i ? 6 : 9)
    if (n === 31 && k === 2) return chips(i ? 2 : 3)
    if ([36, 38].includes(n) && d.match(/\d/)) return chips(Number(d.match(/\d/)[0]))
    if (n === 25) return row(art('alerta', 35), marker(call[n][k - 1][i], 'warn'))
    return marker(call[n]?.[k - 1]?.[i] || t)
  }

  function casePicture(n, k, i) {
    if (advanced) return advancedPicture(n, k, i)
    const group = (name, num) => row(list(num, () => art(name, 31)))
    const day = (d) => row(art('calendar', 32), flag('Dia ' + d, 'blue'))
    if (n === 2 && k === 2) return flag(i ? 'Furto' : 'Pix', i ? 'blue' : '')
    if (n === 19 && k === 2) return i ? day(10) : row(day(8), flag('Saldo 0', 'warn'))
    if (n === 29 && k === 2) return i ? row(day(5), I.Check) : art('open', 42)
    if (n === 17 && k === 2) return flag(i ? 'CDI · ?' : '5% ao ano', i ? 'blue' : '')
    if (n === 13 && k === 1) return chips(i ? 3 : 4)
    if (n === 34 && k === 2) return row(art(i ? 'bank' : 'people', 36), art('shield', 35))
    if (n === 3 && k === 2) return i ? flag('Quebrou', 'warn') : flag('Funcionava')
    if (n === 30 && k === 1 && i) return row(flag('IPCA', 'blue'), I.Plus, flag('Taxa fixa'))
    if (n === 21 && k === 1 && i) return row(art('factory', 36), arrow, art('wallet', 36))
    if (n === 15 && k === 2 && !i) return flag('Depósitos · 0', 'blue')
    if (n === 32 && k === 1 && i) return row(I.Pause, flag('Pausa', 'warn'))
    if (n === 31 || (n === 20 && k === 1)) {
      const count = k === 1 ? (i ? 4 : 1) : i ? 3 : 0
      return count
        ? '<span class=yearsline>' + list(count, () => flag('5', 'blue')) + '</span>'
        : flag('Fim')
    }
    if (n === 15) return k === 1 && i === 0 ? chips(5) : k === 2 && i === 1 ? chips(1) : ''
    if (n === 14 && k === 1)
      return i ? chips(4) : row(art('bread', 30), flag('8', 'blue'), I.ArrowRight, flag('12'))
    if (n === 19 && k === 1) return day(i ? 10 : 8)
    if (n === 29 && k === 1) return day(i ? 5 : 2)
    if (n === 3 && k === 1)
      return row(art('bike', 36), i ? I.Check : arrow, i ? '' : art('school', 36))
    if (n === 24 && k === 1) return group('shop', i ? 1 : 3)
    if (n === 37 && k === 2)
      return row(flag(i ? 'Ações' : 'Títulos', i ? '' : 'blue'), art(i ? 'share' : 'paper', 32))
    if (n === 13 && k === 2) return i ? flag('?', 'blue') : flag(I.ArrowUp + 'Selic')
    if (n === 35 && k === 2 && i) return flag(I.ArrowDown + 'Preço', 'warn')
    return ''
  }
  const drills = [
    [
      ['apple', 'Maçã', 'É uma fruta.'],
      ['juice', 'Suco', 'É uma bebida.'],
    ],
    [
      ['pig', 'Cofrinho', 'Guarda moedas.'],
      ['calendar', 'Calendário', 'Marca as semanas.'],
    ],
    [
      ['clock', 'Relógio', 'Mostra a hora.'],
      ['tag', 'Etiqueta', 'Mostra o preço.'],
    ],
    [
      ['wallet', 'Carteira', 'Leva dinheiro.'],
      ['bank', 'Banco', 'Guarda depósitos.'],
    ],
    [
      ['basket', 'Cesta', 'Reúne produtos.'],
      ['graph', 'Gráfico', 'Mostra mudanças.'],
    ],
    [
      ['shield', 'Escudo', 'Indica proteção.'],
      ['book', 'Livro', 'Conta histórias.'],
    ],
  ]
  const rehearsals = [
    [
      ['apple', 'Fruta', 'A maçã custa 3.'],
      ['juice', 'Bebida', 'O suco custa 2.'],
    ],
    [
      ['pig', 'Cofrinho', 'Debinha já tem 4 moedas.'],
      ['bike', 'Meta', 'A bicicleta custa 7.'],
    ],
    [
      ['tag', 'Ontem', 'O pão custava 2.'],
      ['bread', 'Hoje', 'O mesmo pão custa 3.'],
    ],
    [
      ['calendar', 'Plano', 'A festa é no dia 5.'],
      ['chest', 'Caixa', 'Abre no dia 2.'],
    ],
    [
      ['shop', 'Loja', 'Vendeu 3 bolas.'],
      ['wallet', 'Caixa', 'Recebeu 6 moedas.'],
    ],
    [
      ['phone', 'Mensagem', 'Pede uma senha.'],
      ['shield', 'Aviso', 'Sua senha é secreta.'],
    ],
  ]
  const ordemDeTreino = [
    ['clock', 'Ontem', 'Veio primeiro.'],
    ['calendar', 'Hoje', 'Veio depois.'],
  ]
  function rehearsal() {
    const orig = r
    const values = advanced
      ? {
          notes: [[2, 2], [5]],
          budget: [7, 2, 4],
          kit: [3, 2, 4],
          factory: [2, 2, 3, 2],
          halves: [4, 8],
          ledger: [3, 2, 1],
          split: [8, 4, 4],
          goal: [1, 7, 2],
          discount: [6, -2, 1],
          grow: [1, 2, 1],
          power: [8, 2, 8, 4],
          time: [3, 2, 5, 8, 9],
          path: [4, 6, 3],
          pack: [2, 1, 6, 4],
        }
      : {
          ledger: id === 26 ? [4, 1, 2] : [6, -2, 3],
          freight: [4, 1, 5, 0],
          goal: [1, 7, 2],
          half: [6],
          discount: level === 2 ? [4, -2, 1] : [6, -2, 1],
          parts: [5, 3, 2],
          grow: [1, 3, 1],
          power: [8, 2, 8, 4],
          time: [3, 2, 5, 5, 7],
          path: [4, 6, 3],
          offer: [2, 1, 1, 2, 6],
          income: [4, 3, 1],
          pack: [2, 1],
          order: [2],
        }
    const drill = drills[area]
    const practice = {
      terms: drill.map((x) => x[1]),
      art: drill.map((x) => x[0]),
      labels: drill.map((x) => x[2]),
    }
    try {
      r = {
        ...orig,
        p: values[orig.mode] || orig.p,
        cards: orig.mode === 'order' ? ordemDeTreino : orig.cards ? rehearsals[area] : undefined,
      }
      return drawExample(practice)
    } finally {
      r = orig
    }
  }
  function drawExample(practice) {
    const w = fresh(),
      m = r.mode
    let a = -1
    if (pair()) {
      if (demo === 1) a = 0
      if (demo === 2) w.links[0] = 0
    } else if (['half', 'goal', 'split'].includes(m)) {
      if (demo === 1) a = 3
      if (demo === 2) operate(w, 0)
    } else if (m === 'notes') {
      w.a = demo
    } else if (m === 'bag') {
      if (demo === 1) operate(w, 0)
    } else if (demo) {
      operate(w, 0)
      if (demo === 2) operate(w, ['parts', 'discount', 'grow', 'ledger'].includes(m) ? 0 : 1)
    }
    if (m === 'proof' && demo < 2) a = 3
    const text = demoTexts[demoType()][demo]
    const aim = pair()
      ? ['pick:0', 'act:0']
      : ['goal', 'half', 'split', 'proof'].includes(m)
        ? ['select', 'act:0']
        : ['act:0', 'act:' + (['parts', 'discount', 'ledger', 'grow', 'bag'].includes(m) ? 0 : 1)]
    if (m === 'proof') aim[1] = 'act:1'
    if (m === 'notes') aim[1] = 'act:0'
    const scene = table(w, true, a, practice)
    const board =
      demo === 2
        ? scene
        : scene.replace('data-a="' + aim[demo] + '"', 'data-point data-a="' + aim[demo] + '"')
    return `<section class="card tutorial"><div class="between"><h2>Veja como</h2><span class="training">${['trade', 'bag', 'split'].includes(m) ? 'Passo a passo' : 'Exemplo de treino'}</span>${button('run', running ? I.Pause + 'Pausar' : I.Play + (demo === 1 ? 'Continuar' : 'Assistir'), 'soft')}${button('again', I.RotateCcw + 'Ver de novo', 'soft')}</div><div class="screen" inert>${board}</div>
 <div class="captions">${button('prev', I.ArrowLeft, 'soft', 'Passo anterior', demo ? '' : 'disabled')}<div role="status">${text}<div class="steps">${list(3, (i) => '<i class="' + (i === demo ? 'active' : '') + '"></i>')}</div></div>${button('next', arrow, 'soft', 'Passo seguinte', demo === 2 ? 'disabled' : '')}</div></section>`
  }

  function demoType() {
    if (advanced) return r.mode
    if (guided)
      return r.mode === 'trade' && level === 1 ? 'direct' : id === 26 ? 'interest' : r.mode
    return r.mode === 'read' && level === 2 ? 'rebuild' : r.mode
  }
  function preview() {
    if (guided) return rehearsal()
    let w = fresh(),
      m = demoType(),
      a = -1
    if (pair()) {
      if (demo === 1) a = 0
      if (demo === 2) w.links[0] = 0
    } else if (['half', 'goal', 'pix', 'split'].includes(m)) {
      if (demo === 1) a = 3
      if (demo === 2) operate(w, 0)
    } else if (m === 'change') {
      w.a = demo
    } else if (['bag', 'juice', 'discount'].includes(m)) {
      if (demo === 1) operate(w, 0)
    } else if (demo) {
      operate(w, 0)
      if (demo === 2) operate(w, ['parts', 'grow'].includes(m) ? 0 : 1)
    }
    return `<section class="card tutorial"><div class="between"><h2>Veja como</h2>${button('run', running ? I.Pause + 'Pausar' : I.Play + 'Assistir', 'soft')}${button('again', I.RotateCcw + 'Ver de novo', 'soft')}</div><div class="screen" inert>${table(w, true, a)}</div>
 <div class="captions">${button('prev', I.ArrowLeft, 'soft', 'Passo anterior', demo ? '' : 'disabled')}<div role="status">${demoTexts[m][demo]}<div class="steps">${list(3, (i) => '<i class="' + (i === demo ? 'active' : '') + '"></i>')}</div></div>${button('next', arrow, 'soft', 'Passo seguinte', demo === 2 ? 'disabled' : '')}</div></section>`
  }
  function intro() {
    return `<div class="intro"><section class="card story"><div class="awning"></div>${small('RODADA ' + (level + 1) + ' DE 3 · ' + roundNames[level].toUpperCase())}${art('ztalk', 110, 'Zappy')}<h2>${g.title}</h2><div class="bubble">${g.story[level]}</div><div class="sample">${art(g.icon, 61)}${art('coin', 50)}${art('flag', 60)}</div></section>${preview()}</div><div class="go"><div class="card levels">${roundNames.map((n, i) => button('round:' + i, star + (i + 1) + ' · ' + n, (level === i ? 'sel ' : '') + (passed(id, i) ? 'done' : ''))).join('')}</div>${button('start', (prefs.drafts[key()] ? 'Continuar' : passed(id, level) ? 'Jogar de novo' : 'Vamos!') + arrow, 'green mainbtn')}</div>`
  }
  function fresh() {
    return {
      mode: r.mode,
      flip: Math.random() < 0.5,
      a: 0,
      b: 0,
      c: 0,
      links: [-1, -1],
      answer: -1,
      idea: -1,
      why: -1,
      prove: false,
      history: [],
    }
  }
  const val = (w, i) => w['abc'[i]],
    pair = () => ['match', 'stamp'].includes(r.mode)
  /** As placas nas três frases. A terceira é a frase que sobra, do intermediário em diante. */
  const postas = (w) => [...w.links, w.c - 1]
  const frases = () => [
    ...(r.mode === 'stamp' ? g.samples : g.labels),
    ...(r.mode === 'match' && g.sobra ? [g.sobra[1]] : []),
  ]
  /** A frase que sobra não fica sempre no mesmo lugar. */
  const ordemDasFrases = (w) =>
    frases().length < 3
      ? [+!!w.flip, +!w.flip]
      : [
          [0, 1, 2],
          [1, 2, 0],
          [2, 0, 1],
          [0, 2, 1],
          [1, 0, 2],
          [2, 1, 0],
        ][(id * 2 + +!!w.flip) % 6]
  /** Onde a criança está, para os recados que saem dos números da mesa. */
  const lugar = () => ({
    tier: host.tier ?? 'basico',
    game: id,
    round: level + 1,
    titulos: (r.cards ?? (r.mode === 'file' ? g.cards : undefined))?.map((c) => c[1]),
    placas: g.terms,
    frases: r.mode === 'stamp' ? g.samples : g.labels,
    descoberta: g.fact,
  })
  const cena = () => (r.base ? { ...r, p: r.base } : r)
  /** O valor do desafio em "Mudar valor": com ele, a mesa ainda é a da pergunta. */
  function valorDoDesafio() {
    const { p } = g.rounds[2]
    return id === 1 ? p[0].length : p[labs[id][2]]
  }
  /** Rodada em que a mesa escreveria a resposta. O número pedido vira "?" até a criança acertar. */
  const esconde = (w, tutorial = false) =>
    vilaSegredo(lugar()) &&
    !w.prove &&
    !(tutorial && guided) &&
    !(w.lab && w.lab !== valorDoDesafio()) &&
    !(w.day && w.day !== r.p[0])
  const segredo = (w, tutorial = false) => esconde(w, tutorial) && ready(w)
  const spent = (w) => r.p.slice(2).reduce((s, n, i) => s + val(w, i) * n, 0)
  function limit(i) {
    return Math.ceil(r.p[0] / (i ? 1 : 2))
  }
  function size() {
    if (r.mode === 'change') return Math.max(vilaSteps(r), v.a + v.b)
    return r.mode === 'notes' ? r.p[0].length + r.p[1].length : vilaSteps(r)
  }
  function ready(w) {
    const [x, y, z] = r.p
    if (pair()) return postas(w).filter((b) => b >= 0).length === 2
    if (r.mode === 'change') return troco(w) === x - y
    if (level === 2 && r.mode === 'bag') return w.a + w.b + w.c === 2 && spent(w) <= x - 2
    if (level === 2 && r.mode === 'split')
      return w.a + w.b === (guided ? 8 : 7) && Math.min(w.a, w.b) >= 3
    if (r.mode === 'bag') return w.a + w.b * 2 + w.c * 4 === y
    if (r.mode === 'split') return w.a === y && w.b === z
    if (r.mode === 'half') return w.a === x / 2
    if (r.mode === 'pack') return w.a === limit(0) && w.b === limit(1)
    return w.a + w.b === size()
  }
  function operate(w, i) {
    const k = 'abc'[i],
      m = r.mode,
      [a, b, c] = r.p
    if (m === 'order') {
      if (i < w.a) return 'Esse já está na fila.'
      if (i > w.a) return r.cards[i][1] + ' veio depois. Ainda falta um mais antigo.'
      w.a++
      return
    }
    if (m === 'notes') {
      if (w[k] >= r.p[i].length) return 'Já somou este lado. Confira o outro.'
      w[k]++
      return
    }
    if (m === 'budget' && i && !w.a) return 'Separe primeiro o que já tem destino.'

    if (m === 'bag') {
      w[k] = 1 - w[k]
      return
    }
    if ((guided ? ['offer', 'trade'] : ['cash', 'income']).includes(m) && i && !w.a)
      return 'Comece pela primeira etapa.'
    if (m === 'change') {
      if (troco(w) >= a - b)
        return troco(w) === a - b
          ? 'O troco está completo. Compare o preço com o que voltou.'
          : 'O troco passou do valor. Tire uma nota.'
    } else if (m === 'split') {
      if (level === 2) {
        if (w.a + w.b >= a || (guided ? w[k] >= 5 : !w.practice && w[k] >= 4))
          return 'Escolha o outro destino ou devolva uma moeda.'
      } else if (w.a + w.b >= a || w[k] >= (i ? c : b) + 1)
        return 'Tire uma moeda para mudar de lugar.'
    } else if (m === 'half') {
      if (w.a >= a) return 'Devolva uma ficha ao pote.'
    } else if (m === 'pack') {
      if (w[k] >= limit(i)) return 'Este pedido já está completo.'
    } else if (['goal', 'parts', 'grow', 'discount', 'pix', 'ledger'].includes(m)) {
      if (w.a >= size()) return 'Você chegou ao fim desta sequência.'
    } else if (w[k]) {
      if (guided) return 'Teste o outro lado para comparar.'
      if (w.a && w.b) return 'Você já conferiu os dois lados.'
      return m === 'cash'
        ? 'A venda já entrou. Agora pague os copos.'
        : m === 'income'
          ? 'O valor da venda já entrou. Some a distribuição.'
          : 'Abra a outra pista para comparar.'
    }
    w[k]++
  }

  const bagTip = (w) => vilaFalta(cena(), w, lugar(), ready(w))
  /** O troco do básico é com notas: `a` conta as pequenas e `b`, as grandes. */
  const troco = (w) => w.a * r.p[2] + w.b * r.p[3]
  const nota = (i) => '<span class="money note5">' + r.p[2 + i] + '</span>'
  const trocoTip = (w) => {
    const [x, y] = r.p,
      n = troco(w)
    if (n > x - y) return 'O troco passou do valor. Tire uma nota.'
    return n
      ? 'Com o preço, já são ' + (y + n) + '. Falta chegar a ' + x + '.'
      : 'Escolha uma nota do caixa.'
  }
  function victory() {
    return safe(celebration)
  }
  /** As linhas com ✓: o que a criança já fez nesta rodada. */
  function feito() {
    if (pair() || v.practice || v.predict || !ready(v)) return []
    return [vilaFeito(cena(), v, lugar()), ...(v.prove ? [r.q + ' ' + r.opts[v.answer] + '.'] : [])]
  }
  /** A mesma frase não volta enquanto houver outra para dizer. */
  function recado(textos) {
    const vezes = (t) => vistos.filter((x) => x === t).length
    const texto = textos.filter(Boolean).reduce((menos, t) => (vezes(t) < vezes(menos) ? t : menos))
    vistos.push(texto)
    return texto
  }
  const aspas = (t) => '“' + t.replace(/\.$/, '') + '”'
  /** Onde a criança lê o que a placa quer dizer, sem a frase pronta. */
  const ondeLer = (placa) =>
    guided ? 'Toque em “Descoberta” e leia o cartão ' + aspas(g.terms[placa]) + '.' : g.fact
  /** A pista é o próximo passo. Pedida de novo, ela mostra o passo com os números da mesa. */
  function pista() {
    if (v.prove)
      return r.proofAsk
        ? [
            'Senha é segredo. Ninguém deve pedir a sua.',
            'Pressa e pedido de senha são sinais de golpe. O que protege Debinha?',
          ]
        : [
            advanced ? g.whyHint : 'Qual das duas frases fala do que você viu na mesa?',
            'Sua resposta foi ' + aspas(r.opts[v.answer]) + '. Qual frase mostra o motivo?',
          ]
    if (advanced && v.practice && r.cards)
      return [ready(v) ? g.whyHint : 'Abra a outra comparação.']
    if (pair()) {
      const falta = [0, 1].filter((i) => v.links[i] !== i)
      return [
        ...(falta.length ? falta : [0, 1]).map(
          (i) =>
            'Leia de novo: ' +
            aspas(frases()[i]) +
            (r.mode === 'stamp' ? '. Qual carimbo combina?' : '. Qual placa combina?'),
        ),
        ondeLer(falta[0] ?? 0),
      ]
    }
    if (!ready(v))
      return [vilaFalta(cena(), v, lugar(), false), 'Toque em “Ver como” para assistir ao passo.']
    return [r.hint, vilaPasso(cena(), v, lugar())]
  }
  /** Primeiro erro: só o engano. Do segundo em diante: o próximo passo. */
  function engano(reply) {
    if (pair()) {
      const trocadas = ordemDasFrases(v).filter((i) => postas(v)[i] >= 0 && postas(v)[i] !== i)
      const [primeira, ...outras] = trocadas.map(
        (i) =>
          'Leia de novo: ' +
          aspas(frases()[i]) +
          '. Ela combina com ' +
          (r.mode === 'stamp' ? 'o carimbo ' : 'a placa ') +
          g.terms[postas(v)[i]] +
          '?',
      )
      const ler = ondeLer(postas(v)[trocadas[0]])
      return erros > 1 ? [ler, primeira, ...outras] : [primeira, ...outras, ler]
    }
    const textos = [safe(reply.feedback ?? ''), ...pista()]
    return erros > 1 ? textos.reverse() : textos
  }
  function offerText(i) {
    return i
      ? level === 2
        ? 'Envie sua senha agora!'
        : 'Paga uma vez só.'
      : level === 1
        ? 'Por mês, durante três meses.'
        : level === 2
          ? 'Oferta só por um minuto!'
          : 'Mais duas moedas de entrega.'
  }
  function hidePrediction() {
    if (guided) return ['proof', 'bag', 'path', 'offer'].includes(r.mode)
    return ['file', 'offer', 'read', 'path', 'bag'].includes(r.mode)
  }
  const total = (w) => r.p[0] + r.p.slice(1, w.a + 1).reduce((a, b) => a + b, 0)
  function dayResult(w) {
    const need = id === 16 ? 6 : 8,
      d = w.day || r.p[0]
    if (esconde(w)) return 'Este é o dia do desafio. Mude o dia e veja o que muda.'
    const yes = [0, 1].map((i) => r.p[i + 1] <= d && r.p[i + 3] >= need)
    return [
      'Nenhuma caixa resolve sozinha.',
      'A caixa A já tem o necessário.',
      'A caixa B já tem o necessário.',
      'As duas caixas servem.',
    ][+yes[0] + 2 * yes[1]]
  }
  const labs = {
    1: ['Notas de 5', [2, 3, 4, 5], 0, 'Quantas notas de 5 valem uma de 20?'],
    3: ['Preço do lápis', [1, 2, 3], 1, 'Mude o preço do lápis. Quando o kit compensa?'],
    4: ['Na carteira', [9, 10, 11], 0, 'Com quanto dinheiro a compra cabe sem mexer na reserva?'],
    5: ['Pedido', [1, 2, 3, 4], 0, 'Mude o pedido. Qual banca fica mais barata?'],
    6: ['Meta', [6, 10, 14], 1, 'Mude a meta. Quantas semanas serão necessárias?'],
    7: ['Fichas de Dedé', [6, 12, 18, 24], 1, 'Mude o total de Dedé. Como muda a metade?'],
    8: ['Aumento', [1, 2, 4], 2, 'Quanto o preço precisa subir para voltar ao início?'],
    9: ['Ganho por vez', [1, 2, 3], 2, 'Mude o tamanho do salto. Onde termina o grupo?'],
    10: ['Começo', [1, 2, 3], 0, 'Mude o começo. O que acontece com o grupo verde?'],
    11: ['Na carteira', [10, 11, 12], 0, 'Quanto é preciso ter para pagar hoje e guardar 4?'],
    12: ['Preço depois', [2, 3, 5], 3, 'Mude o preço. Quantos pães cabem nos mesmos 15?'],
    14: ['Preço depois', [1, 2, 3], 3, 'Mude só o preço. O número de pães mudou?'],
    23: ['Preço em B', [8, 10, 13], 2, 'Mude o preço de venda em B. Há ganho ou perda?'],
    29: ['Depósito', [1, 2, 3], 1, 'Mude o depósito. Apareceu algum rendimento?'],
    40: ['Começo', [2, 3, 4], 0, 'Mude o começo. As duas regras ficaram iguais?'],
    41: ['Preço depois', [3, 4, 5], 3, 'Quando a carteira maior compra menos pães?'],
    43: ['Pedido', [1, 2, 3, 4], 0, 'Mude o pedido e observe o gasto com a entrega.'],
    44: ['Preço em B', [5, 8, 12], 2, 'Mude o preço em B. O resultado em A também muda?'],
  }
  function experiment(n) {
    const [, options, at] = labs[id]
    const original = g.rounds[2],
      p = original.p.slice()
    const value = n ?? (id === 1 ? original.p[0].length : p[at])
    if (!options.includes(value)) return
    p[at] = id === 1 ? Array(value).fill(p[0][0]) : value
    r = { ...original, p }
    v = fresh()
    v.practice = true
    v.lab = value
    if (r.mode === 'notes') {
      v.a = p[0].length
      v.b = p[1].length
    } else if (r.mode === 'pack') {
      v.a = limit(0)
      v.b = limit(1)
    } else if (['goal', 'grow', 'discount', 'ledger'].includes(r.mode)) {
      v.a = size()
    } else v.a = v.b = 1
  }
  function labControls() {
    const [label, options] = labs[id]
    return (
      '<div class="response compare whenLab">' +
      row(
        small(label),
        options
          .map((n) =>
            button(
              'tune:' + n,
              n,
              v.lab === n ? 'blueBtn' : 'white',
              label + ' ' + n,
              'aria-pressed="' + (n === v.lab) + '"',
            ),
          )
          .join(''),
      ) +
      button('trial', I.ArrowLeft + 'Voltar ao desafio', 'yellow') +
      '</div>'
    )
  }
  function summary() {
    const [x, y, z, k] = r.p
    const cards = (a, b) => [String(a), String(b)]
    switch (r.mode) {
      case 'notes':
        return cards(
          x.reduce((s, n) => s + n, 0),
          y[0],
        )
      case 'kit':
        return cards(x + y, z)
      case 'budget':
        return ['Saldo de ' + (x - y) + '.', String(z)]
      case 'pack':
        return cards(Math.ceil(x / 2) * z + y, k * x)
      case 'goal':
        return cards(size(), y)
      case 'halves':
        return cards(x / 2, y / 2)
      case 'discount':
      case 'ledger':
        return ['Total de ' + (x + y + z) + '.']
      case 'grow':
        return id === 9 ? [String(x + y * z)] : cards(x + y * z, x * 2 ** y)
      case 'power':
        return cards(Math.floor(x / y), Math.floor(z / k))
      case 'factory':
        return cards(x * y, z * k)
      case 'path':
        return cards(y, z)
      default:
        return []
    }
  }
  function labReading() {
    if (esconde(v)) return []
    const names = {
      notes: ['Antes', 'Depois'],
      budget: ['Livres', 'Preço'],
      pack: ['Banca A', 'Banca B'],
      kit: ['Separados', 'Kit'],
      goal: ['Semanas', 'Meta'],
      halves: ['Debinha', 'Dedé'],
      power: ['Antes', 'Depois'],
      factory: ['Antes', 'Depois'],
      grow: ['Azul', 'Verde'],
      path: ['Caminho A', 'Caminho B'],
    }
    return summary().flatMap((x, i) => [names[r.mode]?.[i], x])
  }
  function details(old) {
    const i = old.a === v.a ? 1 : 0
    const [x, y, z, k] = r.p
    switch (r.mode) {
      case 'notes':
        return 'Total de ' + valor(r.p[i].slice(0, val(v, i)).reduce((s, n) => s + n, 0)) + '.'
      case 'budget':
        return 'A reserva está separada. Agora teste a compra.'
      case 'split':
        return x - v.a - v.b + ' na carteira.'
      case 'goal':
        return 'Total de ' + (x + v.a * z) + '.'
      case 'ledger':
      case 'discount':
        return 'Saldo de ' + valor(total(v)) + '.'
      case 'kit':
        return 'Total de ' + valor(i ? z : x + y) + '.'
      case 'pack':
        return 'Total de ' + valor(i ? v.b * k : v.a ? v.a * z + y : 0) + '.'
      case 'halves':
        return 'Aqui as duas partes têm o mesmo tamanho.'
      case 'factory':
        return 'Total de ' + (i ? z * k : x * y) + '.'
      default:
        return ''
    }
  }

  const bill = (n) => '<span class="banknote money' + n + '"><b>' + n + '</b></span>'
  function ledgerCompare(w) {
    const days = id === 30 ? ['Ontem', 'Hoje'] : ['Caso 2', 'Caso 3']
    const cards = g.compare
      .map(([label, then, now], i) => {
        const open = val(w, i) > 0
        return button(
          'act:' + i,
          row(art(g.rounds[2].cards[i][0], 49), '<b>' + label + '</b>') +
            '<span class="evolves"><span>' +
            small(days[0]) +
            '<strong>' +
            then +
            '</strong></span>' +
            arrow +
            '<span class="' +
            (open ? 'reveal' : 'coverNew') +
            '">' +
            small(days[1]) +
            '<strong>' +
            (open ? now : I.Eye + ' Ver') +
            '</strong></span></span>',
          'tile changing ' + (open ? 'lit' : ''),
          '',
          'aria-expanded="' + !!open + '" data-n="' + i + '"',
        )
      })
      .join('')
    return (
      '<div class="table prior"><div class="topline">' +
      row(art(g.icon, 46), '<b>O que mudou?</b>', flag(w.a + w.b + ' de 2', 'blue')) +
      button('undo', I.Undo2 + 'Desfazer', 'soft miniBtn', '', w.history.length ? '' : 'disabled') +
      '</div><div class="bench">' +
      cards +
      '</div><div class="response compare">' +
      small(ready(w) ? 'Compare as duas pistas.' : 'Toque para ver o que mudou.') +
      button('trial', I.ArrowLeft + 'Voltar ao desafio', 'yellow') +
      '</div></div>'
    )
  }
  function labCompare() {
    const base = g.rounds[2].p
    const result = (p) => {
      const [a, b, c, d] = p
      switch (r.mode) {
        case 'notes':
          return a.reduce((s, n) => s + n, 0) + ' e ' + b[0]
        case 'kit':
          return a + b === c ? 'Empate' : a + b < c ? 'Separados' : 'Kit'
        case 'budget':
          return a - b < c
            ? 'Falta ' + valor(c - a + b)
            : a - b === c
              ? 'Cabe certinho'
              : 'Sobra ' + valor(a - b - c)
        case 'pack': {
          const A = Math.ceil(a / 2) * c + b,
            B = a * d
          return A === B ? 'Empate' : A < B ? 'Banca A' : 'Banca B'
        }
        case 'goal':
          return (b - a) / c + ' ' + (b - a === c ? 'semana' : 'semanas')
        case 'halves':
          return 'Dedé · ' + b / 2
        case 'discount':
          return 'Preço · ' + valor(a + b + c)
        case 'ledger':
          return 'Saldo · ' + (a + b + c)
        case 'grow':
          return id === 9 ? 'Fim · ' + (a + b * c) : 'Verde · ' + a * 2 ** b
        case 'factory':
          return 'Valor · ' + c * d
        case 'power':
          return Math.floor(c / d) + ' pães'
        case 'path':
          return c < a ? 'Perda de ' + (a - c) : c > a ? 'Ganho de ' + (c - a) : 'Mesmo preço'
      }
    }
    const at = labs[id][2],
      n = id === 1 ? base[0].length : base[at]
    return (
      '<div class="labRecap" aria-live="polite">' +
      flag(
        'Com ' + n + ' → ' + (vilaSegredo(lugar()) && r.mode !== 'ledger' ? '?' : result(base)),
        'blue',
      ) +
      (n === v.lab ? '' : arrow + flag('Com ' + v.lab + ' → ' + result(r.p))) +
      '</div>'
    )
  }
  function visualHint() {
    const help = panel ? '#modal ' : '.playing '
    const selector = v.prove
      ? '.evidence .choice'
      : pair()
        ? '.plate:not(.dim)'
        : v.lab
          ? '.whenLab button'
          : ready(v)
            ? '.bench .tile,.bench .growth,.bench .entry'
            : '.tile:not(.lit):not(:disabled)'
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    scope.querySelectorAll(help + selector.split(',').join(',' + help)).forEach((el) => {
      el.animate(
        [
          { outline: '3px solid transparent' },
          { outline: '4px solid #f19600' },
          { outline: '3px solid transparent' },
        ],
        { duration: 1300, iterations: 2 },
      )
    })
  }
  function cancelFlights() {
    scope.querySelectorAll('.traveller').forEach((el) => {
      el.getAnimations().forEach((a) => {
        a.cancel()
      })
      el.remove()
    })
  }

  const naCesta = (w) => ['Maçã', 'Suco', 'Bolo'].filter((_, i) => val(w, i)).join(' e ')
  function comparePlans() {
    if (v.lab) return labControls()
    if (r.mode === 'time')
      return (
        '<div class="response compare whenLab">' +
        row(
          small('Dia do pagamento'),
          list(5, (i) =>
            button(
              'day:' + (i + 1),
              i + 1,
              i + 1 === v.day ? 'blueBtn' : 'white',
              'Dia ' + (i + 1),
              'aria-pressed="' + (i + 1 === v.day) + '"',
            ),
          ),
        ) +
        flag(dayResult(v), 'blue') +
        button('trial', I.ArrowLeft + 'Voltar ao desafio', 'yellow') +
        '</div>'
      )

    const summarize = (w) => {
      const [x, y, z] = r.p
      const n = (valor) => (segredo(w) ? '?' : valor)
      switch (r.mode) {
        case 'bag':
          if (segredo(w)) return naCesta(w) + ' · Cesta ?'
          return (
            'Cesta ' +
            spent(w) +
            ' · ' +
            (x < spent(w) ? 'Falta ' + (spent(w) - x) : 'Sobra ' + (x - spent(w)))
          )
        case 'split':
          return 'Almoço ' + w.a + ' · Meta ' + w.b + ' · Livres ' + n(x - w.a - w.b)
        case 'goal':
          return 'Semana ' + n(w.a) + ' · Cofre ' + (x + w.a * z)
        case 'half':
          return 'Debinha ' + (x - w.a) + ' · Dedé ' + w.a
        case 'pack':
          return 'A ' + (w.a ? 6 * w.a + y : 0) + ' · B ' + 4 * w.b
        case 'parts':
          return w.a * z + ' em ' + w.a + ' parcelas'
        case 'discount':
          return 'Preço ' + n(total(w))
        case 'ledger':
          return 'Saldo ' + n(total(w))
        case 'offer':
          return 'A ' + (x + w.a * y + w.b * z * r.p[3]) + ' · B ' + r.p[4]
        case 'freight':
          return 'A ' + (w.a ? x + y : '?') + ' · B ' + (w.b ? z + r.p[3] : '?')
        case 'time':
          return 'A ' + (w.a ? 'dia ' + y : '?') + ' · B ' + (w.b ? 'dia ' + z : '?')
        case 'path':
          return 'A ' + (w.a ? y : '?') + ' · B ' + (w.b ? z : '?')
        case 'power':
          return (
            'Pães ' + (w.a ? Math.floor(x / y) : '?') + ' e ' + (w.b ? Math.floor(z / r.p[3]) : '?')
          )
        case 'proof':
          return w.a + w.b + ' de 2 pistas'
        case 'income':
          return 'Recebido ' + (w.a * y + w.b * z)
        case 'grow':
          return (
            'Rodada ' + w.a + ' · ' + (id === 9 ? x + z * w.a : x + z * w.a + ' e ' + x * 2 ** w.a)
          )
        default:
          return ''
      }
    }
    const old = summarize(snapshot)
    return (
      '<div class="response compare">' +
      (old
        ? row(
            col(small('Antes'), flag(old, 'blue')),
            arrow,
            col(small('Agora'), flag(summarize(v))),
          )
        : flag(
            snapshot.answer < 0 ? 'Teste livre' : 'Sua escolha · ' + r.opts[snapshot.answer],
            'blue',
          )) +
      button('trial', I.ArrowLeft + 'Voltar ao desafio', 'yellow') +
      (['bag', 'split'].includes(r.mode) && ready(v) && summarize(snapshot) !== summarize(v)
        ? button('adopt', 'Usar este plano' + arrow, 'green')
        : '') +
      '</div>'
    )
  }

  function comparison() {
    if (guided) return comparePlans()
    const summarize = (w) => {
      const [x, y] = r.p
      const n = (valor) => (segredo(w) ? '?' : valor)
      switch (r.mode) {
        case 'bag':
          if (segredo(w)) return naCesta(w) + ' · Cesta ?'
          return (
            'Cesta ' +
            spent(w) +
            ' · ' +
            (x < spent(w) ? 'Falta ' + (spent(w) - x) : 'Sobra ' + (x - spent(w)))
          )
        case 'split':
          return 'Almoço ' + w.a + ' · Meta ' + w.b + ' · Livres ' + n(x - w.a - w.b)
        case 'pix':
          return 'Debinha ' + (x - w.a) + ' · Padaria ' + (y + w.a)
        case 'goal':
          return 'Semana ' + n(w.a) + ' · Cofre ' + (x + w.a * r.p[2])
        case 'half':
          return 'Debinha ' + (x - w.a) + ' · Dedé ' + w.a
        case 'pack':
          return 'A ' + (w.a ? 6 * w.a + y : 0) + ' · B ' + 4 * w.b
        case 'parts':
          return w.a * r.p[2] + ' em ' + w.a + ' parcelas'
        case 'discount':
          return 'Preço ' + n(x + r.p.slice(1, w.a + 1).reduce((a, b) => a + b, 0))
        case 'cash':
        case 'income':
          return 'Total ' + n((id === 4 ? x : 0) + w.a * y + (id === 4 ? -1 : 1) * w.b * r.p[2])
        case 'grow':
          return (
            'Rodada ' +
            w.a +
            ' · ' +
            (id === 9
              ? n(x + (r.p[2] ?? x) * w.a)
              : id === 10
                ? n(x * 2 ** w.a)
                : x * (w.a + 1) + ' e ' + x * 2 ** w.a)
          )
        default:
          return ''
      }
    }
    const old = summarize(snapshot)
    return (
      '<div class="response compare">' +
      (old
        ? row(
            col(small('Antes'), flag(old, 'blue')),
            arrow,
            col(small('Agora'), flag(summarize(v))),
          )
        : flag(
            snapshot.answer < 0 ? 'Teste livre' : 'Sua escolha · ' + r.opts[snapshot.answer],
            'blue',
          )) +
      button('trial', I.ArrowLeft + 'Voltar ao desafio', 'yellow') +
      '</div>'
    )
  }

  function guidedTable(w, tutorial = false, sel = selected, practice = null) {
    if (!tutorial && w.practice && r.cards && advanced) return ledgerCompare(w)
    const { mode: m, p } = r,
      [origin, y, z, l] = p,
      x = m === 'time' && w.practice ? w.day : origin,
      { a, b } = w,
      u = ready(w),
      // q: a mesa está pronta e o número pedido fica "?". antes: vale desde o começo.
      antes = esconde(w, tutorial),
      q = antes && u
    let head = '',
      out = '',
      task = ''
    const tile = (i, html, cl = '', data = '', label = '') =>
      button('act:' + i, html, 'tile ' + cl, label, `data-n="${i}" ${data}`)
    const source = (k, title, txt) =>
      button(
        'select',
        art(k, 85) + '<b>' + title + '</b>' + small(txt),
        'tile source ' + (sel === 3 ? 'lit' : ''),
        '',
        'data-drag="source"',
      )
    const drop = (i) => 'data-drop="' + i + '"',
      two = (fn) => [0, 1].map(fn).join(''),
      lit = (n) => (n ? 'lit' : ''),
      capt = (t) => '<b>' + t + '</b>',
      coins = (k, t, n, total = n, oculto = false) =>
        row(art(k, 58), col(small(t), chips(n, total)), badge(oculto ? '?' : n))
    const back = (i, txt = 'Tirar uma') =>
      button(
        'remove:' + i,
        I.Minus + txt,
        'soft miniBtn',
        txt +
          (m === 'split'
            ? i
              ? ' da meta'
              : ' do almoço'
            : m === 'pack'
              ? i
                ? ' da banca B'
                : ' da banca A'
              : ''),
        val(w, i) ? '' : 'disabled',
      )
    const face = (k, n = 76) =>
      art(
        k,
        n,
        {
          trade: { juice: 'suco', bread: 'pão', apple: 'maçã', coin: 'moedas' },
          power: { wallet: 'Carteira', bread: 'Preço do pão' },
          freight: { car: 'Entrega' },
        }[m]?.[k] || '',
      )
    const AB = (i) => '<i class="ab">' + 'AB'[i] + '</i>'
    if (pair()) {
      const t = tutorial ? practice : g,
        onde = postas(w)
      const plate = (i) =>
        button(
          'pick:' + i,
          t.terms[i],
          'plate ' + (sel === i ? 'lit' : onde.includes(i) ? 'dim' : ''),
          '',
          'data-drag="plate" aria-pressed="' + (sel === i) + '"',
        )
      const dest = (i) => {
        const from = onde[i],
          has = from >= 0
        return tile(
          i,
          face(i === 2 ? t.sobra[0] : t.art[i], 76) +
            capt(i === 2 ? t.sobra[1] : t.labels[i]) +
            `<span class="slot ${has ? 'filled' : ''}">${has ? t.terms[from] : I.Plus + 'Colocar placa'}</span>`,
          (has ? 'attached ' : '') +
            (wasWrong && has && from !== i && !tutorial ? 'incorrect' : ''),
          drop(i),
        )
      }
      head = flag('Placas da vila', 'blue') + small('Toque ou arraste')
      out = col(row(plate(0), plate(1)), row(...(tutorial ? [0, 1] : ordemDasFrases(w)).map(dest)))
      task = sel >= 0 ? 'Agora escolha o destino.' : 'Escolha uma placa e toque no lugar.'
    } else if (m === 'notes') {
      const counted = (i) => p[i].slice(0, val(w, i)).reduce((s, k) => s + k, 0)
      head =
        row(face('wallet', 48), capt('Valor das notas')) + flag(a + b + ' de ' + size(), 'blue')
      out = two((i) => {
        const n = val(w, i),
          t = i ? 'Depois' : 'Antes',
          done = n === p[i].length
        const cash =
          '<div class="cash">' +
          p[i]
            .map(
              (k, j) =>
                '<span class="billspace ' +
                (j < n ? 'empty' : '') +
                '">' +
                (j < n ? I.Check : bill(k)) +
                '</span>',
            )
            .join('') +
          '</div>'
        const total = counted(i)
        const pocket =
          '<div class="billdrop" data-drop="bill' +
          i +
          '">' +
          row(
            '<span class="pocket">' +
              list(n, (j) => '<span style="--j:' + j + '">' + bill(p[i][j]) + '</span>') +
              face('wallet', 62) +
              '</span>',
            badge(total),
          ) +
          '</div>'
        const desc = t + '. Notas de ' + p[i].join(', ') + '. Total na carteira ' + total + '.'
        return col(
          tile(
            i,
            capt(t) +
              cash +
              flag(
                done ? I.Check + 'Tudo na carteira' : I.Plus + ' Somar nota',
                done ? '' : 'blue',
              ),
            'wide bills ' + lit(done),
            'data-drag="note' + i + '"' + (done ? ' disabled' : ''),
            desc,
          ),
          pocket,
        )
      })
      task = u ? '' : 'Toque em uma nota ou arraste até a carteira.'
    } else if (m === 'kit') {
      head =
        row(face('book', 50), capt(y ? 'Livro e lápis' : 'Só o livro')) +
        flag('Lista de Debinha', 'blue')
      out = two((i) => {
        const n = val(w, i)
        return tile(
          i,
          '<div class="awning"></div>' +
            capt(i ? 'Kit com brinde' : y ? 'Separados' : 'Só livro') +
            row(
              face('book', 60),
              i ? '' : badge(x),
              i || y ? face('pencil', 52) : '',
              i ? badge(z) : y ? badge(y) : '',
            ) +
            (n ? row(small('Total'), badge(i ? z : x + y)) : flag('Ver total', 'blue')),
          'stall ' + lit(n),
        )
      })
    } else if (m === 'halves') {
      head = row(face('jar', 48), capt('50% = metade')) + small('Dividir em dois grupos iguais')
      out = two((i) => {
        const n = p[i],
          open = val(w, i)
        const group = (k) => '<div class="marbles">' + list(k, () => '<i></i>') + '</div>'
        return tile(
          i,
          row(
            face(i ? 'leo' : 'lia', 54),
            capt(i ? 'Dedé' : 'Debinha'),
            flag(n + ' fichas', 'blue'),
          ) +
            (open
              ? row(...[0, 1].map(() => col(group(n / 2), flag(n / 2))))
              : col(group(n), flag('Dividir', 'blue'))),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'factory') {
      head = row(face('factory', 52), capt('Padaria da vila')) + small('Valor da produção')
      out = two((i) => {
        const n = p[2 * i],
          price = p[2 * i + 1],
          open = val(w, i)
        return tile(
          i,
          capt(i ? 'Depois' : 'Antes') +
            row(list(n, () => face('bread', 40))) +
            row(small('Cada pão'), badge(price)) +
            (open ? row(capt('Total'), badge(n * price)) : flag('Descobrir valor', 'blue')),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'budget') {
      const balance = x - y * a,
        after = balance - z * b,
        free = after < 0 ? balance : after
      head = coins('wallet', 'Livres', free, x, antes && a) + flag('Início · ' + preco(x), 'blue')
      const fee = id === 11 ? 'À vista' : 'Compra'
      out = two((i) => {
        const done = val(w, i),
          ok = done && after >= 0
        return tile(
          i,
          face(i ? 'basket' : 'pig', 73) +
            capt(i ? fee : 'Reserva') +
            badge(i ? z : y) +
            (done
              ? flag(
                  i ? (antes ? 'Testei' : ok ? 'Pago!' : 'Não coube') : 'Separei',
                  i && !ok && !antes ? 'warn' : '',
                )
              : flag(i ? 'Testar compra' : 'Separar', 'blue')),
          'wide ' + lit(done),
          drop(i),
        )
      })
      if (a && b && after < 0 && !antes) task = 'Faltou dinheiro.'
    } else if (advanced && m === 'ledger') {
      const balance = total(w)
      head =
        coins('wallet', 'Saldo', balance, balance, q && !advanced) + flag('Começo · ' + x, 'blue')
      out = col(
        row(
          two((i) => {
            const delta = p[i + 1],
              done = i < a
            return `<div class="entry ${done ? 'posted' : ''}" data-entry="${i}">${row(face(i ? 'plant' : 'wallet', 54), capt(i ? 'Rendimento' : 'Depósito'))}${row(flag((delta < 0 ? '− ' : '+ ') + (antes && i && advanced ? '?' : Math.abs(delta)), delta < 0 ? 'warn' : ''), done ? I.Check : small('Passo ' + (i + 1)))}${done ? capt('Saldo ' + (q && i && !advanced ? '?' : x + y + (i ? z : 0))) : small('A registrar')}</div>`
          }),
        ),
        tile(
          0,
          (u ? 'Movimentos registrados' : a ? 'Ver rendimento' : 'Fazer depósito') + arrow,
          'horizontal',
          u ? 'disabled' : '',
        ),
      )
    } else if (m === 'trade') {
      const has = (a && x) || b
      const wish = x ? 'bread' : 'juice'
      head =
        flag(
          x
            ? b
              ? 'Outra compra · moedas'
              : a
                ? 'Troca direta · pão'
                : 'Duas tentativas'
            : 'Feira da vila',
          'blue',
        ) + row(small('Debinha quer'), face('apple', 42), small('Dedé quer'), face(wish, 42))
      const person = (who, name, want, hold) =>
        '<div class="person" ' +
        (who === 'leo' ? 'data-drop="leo"' : '') +
        '>' +
        row(face(who, 91), col(capt(name), row(small('Quero'), face(want, 36)))) +
        row(hold) +
        '</div>'
      const bid = (i, k, t) =>
        tile(i, face(k, 47) + capt(t), 'bid ' + (val(w, i) ? 'lit' : ''), 'data-drag="bid"')
      out =
        person(
          'lia',
          'Debinha',
          'apple',
          has ? row(face('apple', 60), flag('Maçã')) : face('basket', 57),
        ) +
        col(
          row(bid(0, 'bread', 'Pão'), bid(1, 'coin', 'Moedas')),
          row(
            a
              ? flag(
                  antes ? 'Pão · ?' : x ? '1 · Pão aceito' : 'Pão recusado',
                  x || antes ? '' : 'warn',
                )
              : '',
            b ? flag(antes ? 'Moedas · ?' : x ? '2 · Moedas aceitas' : 'Moedas aceitas') : '',
          ),
        ) +
        person('leo', 'Dedé', wish, has ? face(b ? 'coin' : 'bread', 60) : face('apple', 57))
      task = a
        ? x
          ? 'Agora simule outra compra com moedas.'
          : 'Teste também as moedas.'
        : 'Toque no pão ou leve-o até Dedé.'
    } else if (m === 'ledger') {
      const balance = total(w)
      head =
        coins('wallet', 'Saldo', balance, balance, q && !advanced) + flag('Começo · ' + x, 'blue')
      out = col(
        row(
          two((i) => {
            const delta = p[i + 1],
              done = i < a
            return `<div class="entry ${done ? 'posted' : ''}" data-entry="${i}">${row(face(id === 26 ? 'plant' : delta < 0 ? 'basket' : 'juice', 54), capt(id === 26 ? 'Juros' : delta < 0 ? (i ? 'Entrega' : 'Copos') : 'Venda'))}${row(flag((delta < 0 ? '− ' : '+ ') + (antes && i && advanced ? '?' : Math.abs(delta)), delta < 0 ? 'warn' : ''), done ? I.Check : small('Passo ' + (i + 1)))}${done ? capt('Saldo ' + (q && i && !advanced ? '?' : x + y + (i ? z : 0))) : small('A registrar')}</div>`
          }),
        ),
        tile(
          0,
          (u
            ? 'Movimentos registrados'
            : id === 26
              ? 'Receber juros'
              : p[a + 1] < 0
                ? 'Registrar saída'
                : 'Registrar entrada') + arrow,
          'horizontal',
          u ? 'disabled' : '',
        ),
      )
    } else if (m === 'freight') {
      head = flag('Mesmo lanche', 'blue') + small('Preço + entrega')
      out = two((i) => {
        const n = val(w, i),
          item = p[2 * i],
          fee = p[2 * i + 1]
        return tile(
          i,
          '<div class="awning"></div>' +
            row(AB(i), face('juice', 48), badge(item)) +
            row(face('car', 46), small(fee ? 'Entrega + ' + fee : 'Entrega incluída')) +
            (n ? row(capt('Total'), badge(item + fee)) : flag('Somar', 'blue')),
          'stall ' + lit(n),
        )
      })
    } else if (m === 'offer') {
      const n = x + a * y + b * z * l
      head =
        flag('Oferta por ' + l + (l === 1 ? ' mês' : ' meses'), 'blue') +
        row(capt('Total A'), badge(q ? '?' : n))
      out =
        col(
          row(
            AB(0),
            face('tag', 45),
            capt('Anúncio'),
            badge(x),
            level === 2 && !tutorial ? flag(face('alerta', 26) + 'Pede senha', 'warn') : '',
          ),
          row(
            tile(
              0,
              face('car', 56) + capt('Entrega') + (a ? badge(y) : flag('Abrir', 'blue')),
              lit(a),
            ),
            tile(
              1,
              face('calendar', 56) +
                capt('Assinatura') +
                (b ? row(small(l + ' × ' + z), badge(z * l)) : flag('Abrir', 'blue')),
              lit(b),
            ),
          ),
        ) +
        arrow +
        '<div class="entry">' +
        row(AB(1), face('shop', 65)) +
        capt('Tudo incluído') +
        badge(p[4]) +
        '</div>'
    } else if (m === 'order') {
      const cheia = r.cards.length === 5,
        completa = a === r.cards.length
      // Pronta, a fila aparece em ordem e a frase da primeira peça volta para o alto.
      head =
        row(
          face(completa ? r.cards[0][0] : g.icon, 46),
          completa && !tutorial ? small(r.cards[0][2]) : capt('Do mais antigo ao mais novo'),
        ) + flag(a + ' de ' + r.cards.length, 'blue')
      // A fila não abre na ordem certa: a criança é que põe os números.
      out = (completa ? r.cards.map((_, i) => i) : cheia ? [2, 4, 1, 0, 3] : [1, 0])
        .map((i) => {
          const [symbol, title] = r.cards[i],
            done = i < a
          return tile(
            i,
            face(symbol, cheia ? 52 : 64) +
              capt(title) +
              (done ? flag(I.Check + (i + 1) + 'º') : flag('Escolher', 'blue')),
            lit(done),
          )
        })
        .join('')
      task = a ? r.cards[a - 1][2] + ' O que veio logo depois?' : 'Qual é o mais antigo?'
    } else if (m === 'file' || m === 'proof') {
      head =
        row(
          face(tutorial ? areas[area][1] : g.icon, 46),
          capt(m === 'proof' ? 'Qual é a pista?' : 'Pistas da vila'),
        ) + flag(a + b + ' de 2', 'blue')
      const clues = [0, 1].map((i) => {
        const [symbol, title, desc] = r.cards[i]
        const icon = tutorial ? symbol : caseArt(id, level, i) || symbol
        const open = val(w, i),
          visual = tutorial ? '' : casePicture(id, level, i)
        return tile(
          i,
          row(face(icon, 64), capt(title)) +
            (open
              ? '<span class="fact">' + desc + '</span>' + visual
              : flag((m === 'proof' ? I.Search : I.BookOpen) + 'Abrir pista', 'blue')),
          'case ' + lit(open),
          drop(i) + ' aria-expanded="' + !!open + '"',
        )
      })
      const lens = button(
        'select',
        I.Search + 'Lupa',
        'lens ' + (sel === 3 ? 'lit' : ''),
        'Usar lupa',
        'data-drag="source"',
      )
      out = clues[0] + (m === 'proof' ? lens : '') + clues[1]
      task =
        a + b
          ? 'Abra a pista que falta.'
          : m === 'proof'
            ? 'Use a lupa ou toque.'
            : 'Toque nos dois cartões.'
    } else if (m === 'bag') {
      const cost = spent(w),
        left = x - cost
      head =
        coins('wallet', 'Carteira', Math.max(0, left), x, q && level < 2) +
        row(
          small('Na cesta'),
          badge(q && level === 2 ? '?' : cost),
          flag(
            left < 0
              ? 'Falta ' + -left
              : q && level < 2
                ? 'Sobram ?'
                : left === 1
                  ? 'Sobra 1'
                  : 'Sobram ' + left,
            left < 0 || (level === 2 && left < 2) ? 'warn' : '',
          ),
        )
      const ks = ['apple', 'juice', 'cake'],
        names = ['Maçã', 'Suco', 'Bolo']
      out = `<div class="shelf" data-drop="return"><div class="awning"></div>${row(...p.slice(2).map((price, i) => (val(w, i) ? '<div class="blank">' + face(ks[i], 73) + names[i] + badge(price) + '</div>' : tile(i, face(ks[i], 77) + names[i] + badge(price), 'food', 'data-drag="food"', names[i] + ', ' + price + ' moedas'))))}</div>${arrow}<div class="basket" data-drop="basket">${face('basket', 86)}${cost ? row(...p.slice(2).map((_price, i) => (val(w, i) ? tile(i, face(ks[i], 51) + small('Retirar'), 'taken', 'data-drag="taken"', 'Retirar ' + names[i]) : ''))) : small('Cesta vazia')}</div>`
      if (cost && !u) task = bagTip(w)
      if (level === 2 && u) task = 'A volta está garantida!'
    } else if (m === 'split' || m === 'goal') {
      const split = m === 'split'
      if (split) {
        head =
          coins('wallet', 'Livres', x - a - b, x, q) +
          (level === 2
            ? flag(a + b + ' de 8 separadas', a + b > 8 ? 'warn' : a + b === 8 ? '' : 'blue')
            : '')
        out =
          source('wallet', 'Carteira', 'Uma por vez') +
          arrow +
          two((i) => {
            const n = val(w, i),
              cap = level === 2 ? 3 : p[i + 1]
            return col(
              tile(
                i,
                face(i ? 'pig' : 'basket') +
                  capt(i ? 'Meta' : 'Almoço') +
                  chips(n, Math.max(cap, n)) +
                  flag(
                    level === 2 ? n + ' · mínimo 3' : n + ' de ' + cap,
                    level === 2
                      ? n >= 3
                        ? ''
                        : 'blue'
                      : n > cap
                        ? 'warn'
                        : n === cap
                          ? ''
                          : 'blue',
                  ),
                lit(level === 2 ? n >= 3 : n === cap),
                drop(i),
              ),
              back(i),
            )
          })
        if (level === 2)
          task =
            a + b > 8
              ? 'Use só oito moedas. Devolva uma à carteira.'
              : a + b === 7
                ? 'Onde vai a última moeda?'
                : ''
        else if (a > y || b > z) task = 'Passou da marca. Retire uma moeda.'
      } else {
        const now = x + a * z
        head =
          row(face('bike', 64), capt('Meta da bicicleta'), badge(y)) +
          flag('Semana ' + (q ? '?' : a), 'blue')
        out =
          source('wallet', 'Depósito', z + ' por semana') +
          arrow +
          tile(
            0,
            row(face('pig', 86), capt(now + ' de ' + y)) +
              chips(now, y) +
              flag('No começo havia ' + x, 'blue'),
            'wide ' + lit(u),
            drop(0),
          )
      }
    } else if (m === 'half') {
      head = flag('Total de ' + x + ' fichas', 'blue') + capt('50% = metade')
      out =
        col(
          button(
            'select',
            face('jar', 73) + capt('Pote de Debinha') + chips(x - a, x) + badge(q ? '?' : x - a),
            'tile ' + lit(sel === 3),
            '',
            'data-drag="source"',
          ),
          back(0, 'Devolver'),
        ) +
        arrow +
        tile(
          0,
          face('jar', 73) + capt('Pote de Dedé') + chips(a, x) + badge(q ? '?' : a),
          '',
          drop(0),
        )
      task =
        a > x / 2
          ? 'Devolva uma ficha e compare os grupos.'
          : 'Toque no pote de Dedé para mover uma ficha.'
    } else if (m === 'income') {
      const now = a * y + b * z
      head = coins('wallet', 'Recebido', now, now, q) + flag('Preço pago · ' + x, 'blue')
      out = two((i) =>
        tile(
          i,
          AB(i) +
            face(['share', 'wallet'][i]) +
            capt(['Venda', 'Distribuição'][i]) +
            row(capt('+'), badge(i ? z : y)) +
            flag(val(w, i) ? 'Feito' : 'Receber', val(w, i) ? '' : 'blue'),
          lit(val(w, i)),
        ),
      )
    } else if (m === 'pack') {
      head = row(
        small('Pedido'),
        list(x, () => face('apple', 36)),
        flag(advanced && !y ? 'Sem frete' : 'Entrega uma vez', 'blue'),
      )
      out = two((i) => {
        const n = val(w, i),
          q = i ? 1 : 2,
          cost = advanced ? (i ? l : z) : i ? 4 : 6,
          fee = !i ? y : 0,
          total = n * cost + (n ? fee : 0)
        return col(
          tile(
            i,
            '<div class="awning"></div>' +
              row(
                AB(i),
                list(q, () => face('apple', 40)),
                badge(cost),
              ) +
              row(
                small(advanced && !fee ? 'Sem frete' : 'Entrega + ' + preco(fee)),
                flag(n * q + (n * q === 1 ? ' maçã' : ' maçãs'), 'blue'),
              ) +
              (n
                ? row(
                    capt('Total'),
                    badge(q && !i ? '?' : total),
                    flag(n === limit(i) ? I.Check : '+ Pacote', n === limit(i) ? '' : 'blue'),
                  )
                : flag('+ Pacote', 'blue')),
            'stall ' + lit(n),
          ),
          back(i, 'Tirar pacote'),
        )
      })
    } else if (m === 'parts' || m === 'discount') {
      const parts = m === 'parts',
        now = parts ? a * z : x + p.slice(1, a + 1).reduce((s, v) => s + v, 0),
        // A 8.1 pergunta quanto cada etiqueta mudou: ela mostra o preço de antes e o de depois.
        passo = antes && !advanced && level === 0,
        ate = (n) => x + p.slice(1, n + 1).reduce((s, v) => s + v, 0),
        daEtiqueta = (i) =>
          passo
            ? i < a
              ? ate(i) + ' → ' + ate(i + 1)
              : p[i + 1] > 0
                ? 'Aumento'
                : 'Desconto'
            : (p[i + 1] > 0 ? '+' : '−') + preco(Math.abs(p[i + 1]))
      head =
        coins('wallet', parts ? 'Total das parcelas' : 'Preço agora', now, now, q && !passo) +
        flag((parts ? 'À vista · ' : 'Preço inicial · ') + preco(x), 'blue')
      out = col(
        row(
          list(
            size(),
            (i) =>
              `<div class="slip ${i < a ? 'used' : ''}">${face(parts ? 'calendar' : p[i + 1] > 0 ? 'aumento' : 'desconto', 60)}${small(parts ? 'Mês ' + (i + 1) : advanced ? (i ? 'Aumento' : 'Desconto') : level === 2 ? (i ? 'Sobe 50%' : 'Cai 50%') : 'Etiqueta ' + (i + 1))}${capt(parts ? z + ' moedas' : daEtiqueta(i))}${i < a ? I.Check : ''}</div>`,
          ),
        ),
        tile(
          0,
          u ? I.Check + 'Tudo calculado' : (parts ? 'Somar parcela' : 'Aplicar etiqueta') + arrow,
          'horizontal',
          u ? 'disabled' : '',
        ),
      )
    } else if (m === 'grow') {
      const fixed = id === 9
      const vezOculta = (f, i) => q && i === y && (id === 10 ? advanced || !f : f)
      head =
        flag('Começo · ' + x, 'blue') +
        capt('Rodada ' + a + ' de ' + y) +
        small('Regra de brincadeira')
      const path = (f) =>
        `<div class="growth ${f ? 'simple' : ''}">${row(face(f ? 'coin' : 'plant', 45), capt(f ? 'Azul · + ' + z : 'Verde · dobrar'))}${row(
          list(y + 1, (i) => {
            const n = f ? x + z * i : x * 2 ** i
            return (
              (i ? arrow : '') +
              col(
                flag(i === 0 ? 'Início' : 'Vez ' + i, 'blue'),
                i <= a ? chips(n) : '<b>?</b>',
                i <= a ? badge(vezOculta(f, i) ? '?' : n) : '',
              )
            )
          }),
        )}</div>`
      out = col(
        path(true) + (fixed ? '' : path(false)),
        tile(
          0,
          u ? I.Check + 'Rodadas completas' : arrow + 'Avançar rodada',
          'horizontal',
          u ? 'disabled' : '',
        ),
      )
    } else if (m === 'time') {
      head = row(
        face('flag', 48),
        capt((advanced && id === 15 ? 'Plano' : id === 16 ? 'Conserto' : 'Festa') + ' no dia ' + x),
        flag(
          level === 2 ? (id === 16 ? 'Preciso de 6' : 'Preciso de 8') : 'Verifique o prazo',
          'gold',
        ),
      )
      out = two((i) => {
        const when = p[1 + i],
          n = p[3 + i],
          open = val(w, i)
        return tile(
          i,
          row(AB(i), face(open && when <= x && !antes ? 'open' : 'chest', 76), badge(n)) +
            capt('Abre no dia ' + when) +
            `<div class="days">${list(5, (j) => '<span class="' + (when === (j === 4 && y === 1 && z === 90 ? 90 : j + 1) && open ? 'when ' : '') + (j + 1 === x ? 'due' : '') + '">' + (j === 4 && z === 90 ? '…90' : j + 1) + '</span>')}</div>` +
            (open && antes
              ? flag(level === 2 ? 'Serve?' : 'A tempo?', 'blue')
              : open
                ? flag(
                    when > x
                      ? 'Abre tarde'
                      : level === 2 && n < (id === 16 ? 6 : 8)
                        ? n + 1 === (id === 16 ? 6 : 8)
                          ? 'Falta 1 moeda'
                          : 'Faltam ' + ((id === 16 ? 6 : 8) - n) + ' moedas'
                        : level === 2
                          ? 'A tempo · valor suficiente'
                          : 'A tempo',
                    when <= x && !(level === 2 && n < (id === 16 ? 6 : 8)) ? '' : 'warn',
                  )
                : flag('Testar', 'blue')),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'power') {
      head = flag('Mesmo tipo de pão', 'blue')
      out = two((i) => {
        const n = p[2 * i],
          k = p[2 * i + 1],
          open = val(w, i),
          total = Math.floor(n / k)
        return tile(
          i,
          capt(i ? 'Depois' : 'Antes') +
            row(face('wallet', 46), badge(n), face('bread', 47), badge(k)) +
            (open
              ? col(
                  '<span class="coins">' + list(total, () => face('bread', 32)) + '</span>',
                  flag(total + ' pães · sobra ' + (n % k)),
                )
              : flag('Comprar', 'blue')),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'path') {
      head = row(face('share', 49), capt('Valor no começo'), chips(x), badge(x))
      out = two((i) =>
        tile(
          i,
          row(AB(i), capt('Caminho ' + (i ? 'B' : 'A'))) +
            face('share', 61) +
            (val(w, i)
              ? col(
                  row(chips(p[i + 1]), badge(p[i + 1])),
                  antes
                    ? flag(x + ' → ' + p[i + 1], 'blue')
                    : p[i + 1] === x
                      ? flag('Igual', 'blue')
                      : flag(p[i + 1] > x ? 'Subiu' : 'Caiu', p[i + 1] > x ? '' : 'warn'),
                )
              : flag('Descobrir', 'blue')),
          'wide ' + lit(val(w, i)),
        ),
      )
    }
    if (m === 'goal' && level === 2 && !tutorial) {
      const trail = list(
        antes ? Math.min(a + 2, size() + 1) : size() + 1,
        (i) =>
          '<span class="' +
          (i === a ? 'current' : i < a ? 'past' : '') +
          '">' +
          (i ? (antes ? '+ ' + z : 'Sem. ' + i) : 'Início') +
          '<b>' +
          (i <= a ? x + i * z : '?') +
          '</b></span>',
      )
      out = '<div class="col">' + row(out) + '<div class="trail">' + trail + '</div></div>'
    }
    if (!tutorial && w.practice && m === 'time') head += flag('Desafio · dia ' + r.p[0], 'blue')
    else if (!tutorial && w.lab) head += labCompare()
    else if (advanced && !tutorial && !w.practice && !w.prove && !pair() && m !== 'time')
      head += '<span class="stepnote">' + I.Lightbulb + g.story[level] + '</span>'
    else if (
      !advanced &&
      !tutorial &&
      !w.prove &&
      [
        'file',
        'proof',
        'power',
        'ledger',
        'pack',
        'parts',
        'path',
        'grow',
        'half',
        'goal',
        'offer',
        'income',
        'discount',
        'freight',
      ].includes(m)
    )
      head += '<span class="stepnote">' + I.Lightbulb + g.story[level] + '</span>'
    const undo = button(
      'undo',
      I.Undo2 + 'Desfazer',
      'soft miniBtn',
      '',
      w.history.length && !tutorial ? '' : 'disabled',
    )
    return `<div class="table ${m} ${w.lab ? 'freeLab' : ''} ${tutorial ? 'demotable' : ''}" data-frame="${demo}" data-example="${demoType()}"><div class="topline">${head}${tutorial || w.lab ? '' : undo}</div><div class="bench">${out}</div>${tutorial ? '' : response(task)}</div>`
  }

  function table(w, tutorial = false, sel = selected, practice = null) {
    if (guided) return guidedTable(w, tutorial, sel, practice)
    const { mode: m, p } = r,
      [x, y, z] = p,
      { a, b } = w,
      u = ready(w),
      // q: a mesa está pronta e o número pedido fica "?". antes: vale desde o começo.
      antes = esconde(w, tutorial),
      q = antes && u
    let head = '',
      out = '',
      task = '',
      extra = ''
    const tile = (i, html, cl = '', data = '', label = '') =>
      button('act:' + i, html, 'tile ' + cl, label, `data-n="${i}" ${data}`)
    const source = (k, title, txt) =>
      button(
        'select',
        art(k, 85) + '<b>' + title + '</b>' + small(txt),
        'tile source ' + (sel === 3 ? 'lit' : ''),
        '',
        'data-drag="source"',
      )
    const drop = (i) => 'data-drop="' + i + '"',
      two = (fn) => [0, 1].map(fn).join(''),
      lit = (n) => (n ? 'lit' : ''),
      capt = (t) => '<b>' + t + '</b>',
      coins = (k, t, n, total = n, oculto = false) =>
        row(art(k, 58), col(small(t), chips(n, total)), badge(oculto ? '?' : n))
    const back = (i, txt = 'Tirar uma') =>
      button('remove:' + i, I.Minus + txt, 'soft miniBtn', '', val(w, i) ? '' : 'disabled')
    const face = (k, n = 76) => art(k, n)
    const AB = (i) => '<i class="ab">' + 'AB'[i] + '</i>'
    if (pair()) {
      const g = tutorial ? practiceCards : D[id - 1]
      const stamp = m === 'stamp',
        reverse = tutorial ? false : !!w.flip
      const plate = (i) =>
        button(
          'pick:' + i,
          (stamp ? face(g.art[i], 42) : '') + g.terms[i],
          'plate ' + (sel === i ? 'lit' : w.links.includes(i) ? 'dim' : ''),
          '',
          'data-drag="plate" aria-pressed="' + (sel === i) + '"',
        )
      const dest = (i) => {
        const from = w.links[i],
          has = from >= 0
        return tile(
          i,
          (stamp ? AB(i) : face(g.art[i], 76)) +
            capt((stamp ? g.samples : g.labels)[i]) +
            `<span class="slot ${has ? 'filled' : ''}">${has ? g.terms[from] : I.Plus + (stamp ? 'Carimbar' : 'Colocar placa')}</span>`,
          (has ? 'attached ' : '') +
            (wasWrong && has && from !== i && !tutorial ? 'incorrect' : ''),
          drop(i),
        )
      }
      head = flag(stamp ? 'Correio da vila' : 'Placas da vila', 'blue') + small('Toque ou arraste')
      out = col(
        row(plate(stamp ? 1 : 0), plate(stamp ? 0 : 1)),
        row(dest(+reverse), dest(+!reverse)),
      )
      task =
        sel >= 0
          ? 'Agora escolha o destino.'
          : stamp
            ? 'Escolha o carimbo e toque no recado.'
            : 'Escolha uma placa e toque no lugar.'
    } else if (m === 'change') {
      const n = troco(w),
        falta = x - y
      head =
        row(face('basket', 42), capt('Lanche'), badge(y)) +
        row(small('Debinha pagou com'), '<strong class="note5">' + x + '</strong>') +
        flag('Preço + troco = ' + x, 'blue')
      out =
        '<div class="till">' +
        capt('Caixa da feira') +
        row(
          two((i) =>
            col(
              tile(
                i,
                nota(i) + small('Vale ' + p[2 + i]),
                'moneybtn',
                'data-drag="money"',
                'Pegar nota de ' + p[2 + i],
              ),
              back(i, 'Tirar'),
            ),
          ),
        ) +
        '</div>' +
        arrow +
        '<div class="paytray" data-drop="pay">' +
        row(face('wallet', 56), capt('Troco de Debinha')) +
        row(list(b, () => nota(1)) + list(a, () => nota(0)) || small('Toque nas notas')) +
        flag(
          'Troco · ' + (q ? '?' : preco(n)),
          n > falta ? 'warn' : n === falta && !tutorial ? '' : 'blue',
        ) +
        '</div>'
      task = trocoTip(w)
    } else if (m === 'bag') {
      const cost = spent(w),
        left = x - cost
      head =
        coins('wallet', 'Carteira', Math.max(0, left), x, q && level < 2) +
        row(
          small('Na cesta'),
          badge(q && level === 2 ? '?' : cost),
          flag(
            left < 0
              ? 'Falta ' + -left
              : q && level < 2
                ? 'Sobram ?'
                : left === 1
                  ? 'Sobra 1'
                  : 'Sobram ' + left,
            left < 0 || (level === 2 && left < 2) ? 'warn' : '',
          ),
        )
      const ks = ['apple', 'juice', 'cake'],
        names = ['Maçã', 'Suco', 'Bolo']
      out = `<div class="shelf" data-drop="return"><div class="awning"></div>${row(...p.slice(2).map((price, i) => (val(w, i) ? '<div class="blank">' + face(ks[i], 73) + names[i] + badge(price) + '</div>' : tile(i, face(ks[i], 77) + names[i] + badge(price), 'food', 'data-drag="food"', names[i] + ', ' + price + ' moedas'))))}</div>${arrow}<div class="basket" data-drop="basket">${face('basket', 86)}${cost ? row(...p.slice(2).map((_price, i) => (val(w, i) ? tile(i, face(ks[i], 51) + small('Retirar'), 'taken', 'data-drag="taken"', 'Retirar ' + names[i]) : ''))) : small('Cesta vazia')}</div>`
      if (cost && !u) task = bagTip(w)
      if (level === 2 && u) task = 'A volta está garantida!'
    } else if (m === 'split' || m === 'pix' || m === 'goal') {
      const split = m === 'split',
        pix = m === 'pix'
      if (split) {
        head =
          coins('wallet', 'Livres', x - a - b, x, q) +
          (level === 2
            ? flag(a + b + ' de 7 separadas', a + b > 7 ? 'warn' : a + b === 7 ? '' : 'blue')
            : '')
        out =
          source('wallet', 'Carteira', 'Uma por vez') +
          arrow +
          two((i) => {
            const n = val(w, i),
              cap = level === 2 ? 3 : p[i + 1]
            return col(
              tile(
                i,
                face(i ? 'pig' : 'basket') +
                  capt(i ? 'Meta' : 'Almoço') +
                  chips(n, Math.max(cap, n)) +
                  flag(
                    level === 2 ? n + ' · mínimo 3' : n + ' de ' + cap,
                    level === 2
                      ? n >= 3
                        ? ''
                        : 'blue'
                      : n > cap
                        ? 'warn'
                        : n === cap
                          ? ''
                          : 'blue',
                  ),
                lit(level === 2 ? n >= 3 : n === cap),
                drop(i),
              ),
              back(i),
            )
          })
        if (level === 2)
          task =
            a + b > 7
              ? 'Use só sete moedas. Devolva uma à carteira.'
              : a === 3 && b === 3
                ? 'Onde vai a última moeda?'
                : ''
        else if (a > y || b > z) task = 'Passou da marca. Retire uma moeda.'
      } else if (pix) {
        head =
          coins('lia', 'Conta de Debinha', x - a, x, q && level === 0) +
          flag('Pix de ' + z + ' moedas', 'blue')
        out =
          source('phone', 'Pix', 'Uma por vez') +
          arrow +
          tile(
            0,
            face('market') +
              capt('Conta da padaria') +
              chips(y + a) +
              badge(q && level === 1 ? '?' : y + a),
            lit(a),
            drop(0),
          )
      } else {
        const now = x + a * z
        head =
          row(face('bike', 64), capt('Meta da bicicleta'), badge(y)) +
          flag('Semana ' + (q ? '?' : a), 'blue')
        out =
          source('wallet', 'Depósito', z + ' por semana') +
          arrow +
          tile(
            0,
            row(face('pig', 86), capt(now + ' de ' + y)) +
              chips(now, y) +
              flag('No começo havia ' + x, 'blue'),
            'wide ' + lit(u),
            drop(0),
          )
      }
    } else if (m === 'half') {
      head = flag('Total de ' + x + ' fichas', 'blue') + capt('50% = metade')
      out =
        col(
          button(
            'select',
            face('jar', 73) + capt('Pote de Debinha') + chips(x - a, x) + badge(q ? '?' : x - a),
            'tile ' + lit(sel === 3),
            '',
            'data-drag="source"',
          ),
          back(0, 'Devolver'),
        ) +
        arrow +
        tile(
          0,
          face('jar', 73) + capt('Pote de Dedé') + chips(a, x) + badge(q ? '?' : a),
          '',
          drop(0),
        )
      task =
        a > x / 2
          ? 'Devolva uma ficha e compare os grupos.'
          : 'Toque no pote de Dedé para mover uma ficha.'
    } else if (m === 'cash' || m === 'income') {
      const cash = m === 'cash',
        now = (cash ? x : 0) + a * y + (cash ? -1 : 1) * b * z
      head =
        coins('wallet', cash ? 'Saldo' : 'Recebido', now, now, q) +
        flag((cash ? 'Começo · ' : 'Preço pago · ') + x, 'blue')
      out = two((i) =>
        tile(
          i,
          AB(i) +
            face((cash ? ['juice', 'basket'] : ['share', 'wallet'])[i]) +
            capt((cash ? ['Venda', 'Copos'] : ['Venda', 'Distribuição'])[i]) +
            row(capt(cash && i ? '−' : '+'), badge(i ? z : y)) +
            flag(val(w, i) ? 'Feito' : cash && i ? 'Pagar' : 'Receber', val(w, i) ? '' : 'blue'),
          lit(val(w, i)),
        ),
      )
    } else if (m === 'pack' || m === 'unit') {
      const pack = m === 'pack'
      head = pack
        ? row(
            small('Pedido'),
            list(x, () => face('apple', 36)),
            flag('Entrega uma vez', 'blue'),
          )
        : flag('Compare uma maçã de cada vez', 'blue')
      out = two((i) => {
        const n = val(w, i),
          q = pack ? (i ? 1 : 2) : p[2 * i],
          cost = pack ? (i ? 4 : 6) : p[2 * i + 1],
          fee = pack && !i ? y : 0,
          total = n * cost + (n ? fee : 0)
        return col(
          tile(
            i,
            '<div class="awning"></div>' +
              row(
                AB(i),
                list(q, () => face('apple', 40)),
                badge(cost),
              ) +
              (pack
                ? row(
                    small('Entrega + ' + fee),
                    flag(n * q + (n * q === 1 ? ' maçã' : ' maçãs'), 'blue'),
                  )
                : '') +
              (pack
                ? n
                  ? row(capt('Total'), badge(total))
                  : flag('+ Pacote', 'blue')
                : n
                  ? row(...Array.from({ length: q }, () => col(face('apple', 32), chips(cost / q))))
                  : flag('Repartir', 'blue')),
            'stall ' + lit(n),
          ),
          pack ? back(i, 'Tirar pacote') : '',
        )
      })
    } else if (m === 'parts' || m === 'discount') {
      const parts = m === 'parts',
        now = parts ? a * z : x + p.slice(1, a + 1).reduce((s, v) => s + v, 0)
      head =
        coins(
          'wallet',
          parts ? 'Total das parcelas' : 'Preço agora',
          now,
          // As moedas que saíram do preço continuam desenhadas, vazias, para contar.
          parts ? now : Math.max(now, x),
          q,
        ) + flag((parts ? 'À vista · ' : 'Preço inicial · ') + x, 'blue')
      out = col(
        row(
          list(
            size(),
            (i) =>
              `<div class="slip ${i < a ? 'used' : ''}">${face(parts ? 'calendar' : p[i + 1] > 0 ? 'aumento' : 'desconto', 60)}${small(parts ? 'Mês ' + (i + 1) : level === 2 ? (i ? 'Sobe 50%' : 'Cai 50%') : 'Etiqueta ' + (i + 1))}${capt(parts ? z + ' moedas' : (r.tags?.[i] ?? (p[i + 1] > 0 ? '+' : '−') + Math.abs(p[i + 1])))}${i < a ? I.Check : ''}</div>`,
          ),
        ),
        tile(
          0,
          u ? I.Check + 'Tudo calculado' : (parts ? 'Somar parcela' : 'Aplicar etiqueta') + arrow,
          'horizontal',
          u ? 'disabled' : '',
        ),
      )
    } else if (m === 'grow') {
      const fixed = id === 9,
        compound = id === 10
      const ganho = z ?? x
      const vezOculta = (f, i) => q && (id === 40 ? !f && i === 1 : i === y)
      head =
        flag('Começo · ' + x, 'blue') +
        capt('Rodada ' + a + ' de ' + y) +
        small('Regra de brincadeira')
      const path = (f) =>
        `<div class="growth ${f ? 'simple' : ''}">${row(face(f ? 'coin' : 'plant', 45), capt(f ? 'Sempre + ' + ganho : 'Dobrar o saldo'))}${row(
          list(y + 1, (i) => {
            const n = f ? x + ganho * i : x * 2 ** i
            return (
              (i ? arrow : '') +
              col(
                flag(i === 0 ? 'Início' : 'Vez ' + i, 'blue'),
                i <= a ? chips(n) : '<b>?</b>',
                i <= a ? badge(vezOculta(f, i) ? '?' : n) : '',
              )
            )
          }),
        )}</div>`
      out = col(
        (compound ? '' : path(true)) + (fixed ? '' : path(false)),
        tile(0, arrow + 'Avançar rodada', 'horizontal'),
      )
    } else if (m === 'time') {
      head = row(face('flag', 48), capt('Festa no dia ' + x), flag('Preciso das fichas', 'gold'))
      out = two((i) => {
        const when = p[1 + i],
          n = p[3 + i],
          open = val(w, i)
        return tile(
          i,
          row(AB(i), face(open && when <= x && !antes ? 'open' : 'chest', 76), badge(n)) +
            capt('Abre no dia ' + when) +
            `<div class="days">${list(5, (j) => '<span class="' + (when === j + 1 && open ? 'when ' : '') + (j + 1 === x ? 'due' : '') + '">' + (j + 1) + '</span>')}</div>` +
            (open
              ? antes
                ? flag('A tempo?', 'blue')
                : flag(when <= x ? 'A tempo' : 'Depois', when <= x ? '' : 'warn')
              : flag('Testar', 'blue')),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'price' || m === 'power') {
      const power = m === 'power'
      head = flag(power ? 'Mesmo tipo de pão' : 'Um pão e um suco', 'blue')
      out = two((i) => {
        const n = p[2 * i],
          k = p[2 * i + 1],
          open = val(w, i),
          total = Math.floor(n / k)
        return tile(
          i,
          capt(i ? 'Depois' : 'Antes') +
            (power
              ? row(face('wallet', 46), badge(n), face('bread', 47), badge(k))
              : row(face('bread', 50), badge(n), face('juice', 50), badge(k))) +
            (open
              ? power
                ? col(
                    '<span class="coins">' + list(total, () => face('bread', 32)) + '</span>',
                    flag(total + ' pães · sobra ' + (n % k)),
                  )
                : row(chips(n + k), badge(n + k))
              : flag(power ? 'Comprar' : 'Somar', 'blue')),
          'wide ' + lit(open),
        )
      })
    } else if (m === 'path') {
      head = row(face('share', 49), capt('Valor no começo'), chips(x), badge(x))
      out = two((i) =>
        tile(
          i,
          row(AB(i), capt('Caminho ' + (i ? 'B' : 'A'))) +
            face('share', 61) +
            (val(w, i)
              ? col(
                  row(chips(p[i + 1]), badge(p[i + 1])),
                  antes
                    ? flag(x + ' → ' + p[i + 1], 'blue')
                    : flag(p[i + 1] > x ? 'Subiu' : 'Caiu', p[i + 1] > x ? '' : 'warn'),
                )
              : flag('Descobrir', 'blue')),
          'wide ' + lit(val(w, i)),
        ),
      )
    } else if (m === 'file' || m === 'offer' || m === 'read') {
      const file = m === 'file',
        offer = m === 'offer'
      head = file
        ? tutorial
          ? flag('Exemplo · Lanche de Debinha', 'blue')
          : row(face(g.icon, 45), capt(g.title))
        : offer
          ? row(face('phone', 52), capt('Oferta'), badge(x))
          : flag(level === 2 ? 'Depois da compra' : 'Siga a pergunta', 'blue')
      if (file && !tutorial && id === 22)
        extra =
          '<span class="cover">' +
          list(
            7,
            (i) =>
              '<i class="' +
              (w.a && i < 5 ? 'safe' : '') +
              '">' +
              (w.b ? face('coin', 29) : '') +
              '</i>',
          ) +
          '</span>' +
          flag(w.a ? 'Limite · 5' : 'Escudo', 'gold')
      if (file && !tutorial && id === 24)
        head = flag('Índice da vila · subiu', 'blue') + small('Duas lojas de brincadeira')
      if (file && !tutorial && id === 31)
        head = row(face('calendar', 45), capt('Cada bloco vale 5 anos'))
      out = two((i) => {
        const card =
          tutorial && file
            ? [
                ['basket', 'Lanche', 'O lanche custou três.'],
                ['wallet', 'Carteira', 'Debinha tinha cinco.'],
              ][i]
            : file
              ? g.cards[i]
              : null
        const k = file
          ? card[0]
          : offer
            ? i
              ? level === 2
                ? 'alerta'
                : 'phone'
              : 'tag'
            : i
              ? 'basket'
              : 'wallet'
        const title = file
          ? card[1]
          : offer
            ? i
              ? 'Mensagem'
              : 'Condições'
            : i
              ? 'Gasto'
              : level === 2
                ? 'Sobra'
                : 'Início'
        const n = level === 2 && !i ? x - y : p[i]
        const body = file
          ? card[2]
          : offer
            ? offerText(i)
            : row(chips(n), badge(antes && i && !offer ? '?' : n))
        const visual =
          !file || tutorial
            ? ''
            : id === 31
              ? '<div class="years">' +
                list(
                  4,
                  (j) =>
                    '<i class="' +
                    (i || j === 0 ? 'filled' : '') +
                    '">' +
                    (i || j === 0 ? '5' : '') +
                    '</i>',
                ) +
                '</div>'
              : id === 24
                ? flag(i ? '− 1' : '+ 3', i ? 'warn' : '')
                : id === 14
                  ? badge(i ? 6 : 4)
                  : id === 15 && !i
                    ? chips(3)
                    : ''
        return tile(
          i,
          face(k, 67) +
            capt(title) +
            (val(w, i)
              ? '<span class="fact">' + body + '</span>' + visual
              : flag('Abrir pista', 'blue')),
          'wide ' + lit(val(w, i)),
        )
      })
    }

    const undo = button(
      'undo',
      I.Undo2 + 'Desfazer',
      'soft miniBtn',
      '',
      w.history.length && !tutorial ? '' : 'disabled',
    )
    return `<div class="table ${m} ${tutorial ? 'demotable' : ''}" data-frame="${demo}" data-example="${demoType()}"><div class="topline">${head}${tutorial ? '' : undo}</div><div class="bench">${out}${extra ? '<div class="extra">' + extra + '</div>' : ''}</div>${tutorial ? '' : response(task)}</div>`
  }

  function response(task) {
    let opt = false
    if (v.practice) return comparison()
    if (v.prove) return proofRow()
    if ((ready(v) || v.predict) && !pair()) {
      opt = r.opts
        .map((o, i) =>
          button(
            (v.predict ? 'guess:' : 'answer:') + i,
            (level === 2 && (!guided || !r.opts.some((o) => /(^| )[AB]( |$)/.test(o)))
              ? '<i class="ab">' + 'ABCDE'[i] + '</i>'
              : '') + o,
            'choice ' +
              ((v.predict ? v.idea : v.answer) === i ? (wasWrong ? 'incorrect' : 'lit') : ''),
            '',
            'aria-pressed="' + ((v.predict ? v.idea : v.answer) === i) + '"',
          ),
        )
        .join('')
      return `<div class="response ${v.predict ? 'prediction' : ''}">${opt}${v.predict ? button('predict', 'Experimentar' + arrow, 'blueBtn') : level === 2 ? button('trial', guided && ['bag', 'split'].includes(r.mode) ? 'Comparar planos' : guided && r.mode === 'time' ? 'Mudar o dia' : advanced ? (labs[id] ? 'Mudar valor' : 'Comparar pistas') : 'Testar de novo', 'soft') : ''}</div>`
    }
    // Na meta, na metade e no troco, o número de passos é a resposta: aparecem só os já dados.
    const contar = esconde(v) && ['goal', 'half', 'change'].includes(r.mode)
    const progress = pair()
      ? postas(v).filter((i) => i >= 0).length
      : r.mode === 'change'
        ? v.a + v.b
        : r.mode === 'half'
          ? v.a
          : v.a + v.b + v.c
    return `<div class="response">${pair() ? flag(progress + ' de 2', 'blue') : row(list(contar ? progress + 1 : size(), (i) => '<i class="tick ' + (i < progress ? 'ok' : '') + '">' + (i < progress ? I.Check : contar ? '?' : i + 1) + '</i>'))}${task && !notice ? small(task) : ''}${level === 2 && !v.history.length && !hidePrediction() ? button('predict', I.Lightbulb + (v.idea >= 0 ? 'Ideia · ' + r.opts[v.idea] : 'Quero prever'), 'yellow') : level === 2 && v.idea >= 0 ? flag('Minha ideia · ' + r.opts[v.idea], 'blue') : ''}</div>`
  }
  function ask() {
    if (v.lab) return labs[id][3]
    if (advanced && v.practice && r.cards)
      return ready(v)
        ? 'Reveja as pistas e volte à sua escolha.'
        : 'Abra as duas comparações. O que mudou?'
    return v.practice && r.mode === 'time'
      ? 'Mude o dia do pagamento. Qual caixa serve agora?'
      : v.prove
        ? (r.proofAsk ?? 'Qual pista explica sua resposta?')
        : guided &&
            v.practice &&
            ready(v) &&
            ['bag', 'split'].includes(r.mode) &&
            (snapshot.a !== v.a || snapshot.b !== v.b || snapshot.c !== v.c)
          ? 'Sua nova escolha está pronta. Você pode usá-la ou voltar à anterior.'
          : v.practice
            ? r.ask
            : v.predict || (ready(v) && !pair())
              ? r.q
              : r.ask
  }
  function play() {
    return `<section class="playing ${wasWrong ? 'wrong' : ''} ${v.predict ? 'predicting' : ''}">${guide(ask(), notice ? 'zlook' : 'ztalk', notice, noticeKind || 'dica', feito())}<div class="card toy">${table(v)}</div>
 <div class="tools"><span class="tip">${I.MousePointerClick} ${v.practice ? 'Experimente sem perder a escolha.' : v.prove ? (r.proofAsk ? 'Escolha e confira.' : 'Mostre por quê.') : v.predict ? 'O palpite não vale ponto.' : ready(v) && v.idea >= 0 ? 'Sua ideia era ' + r.opts[v.idea] + '. E agora?' : pair() ? 'Toque ou arraste.' : ready(v) ? 'Escolha e confira.' : 'Toque nas figuras para testar.'}</span>
 ${button('fact', I.BookOpen + 'Descoberta', 'white')}${button('hint', I.Lightbulb + 'Pista', 'white')}${button('reset', I.RotateCcw + 'Reiniciar', 'white')}${button('help', I.Play + 'Ver como', 'white')}${v.practice || v.predict ? '' : button('check', I.Check + 'Conferir', 'blueBtn primary')}</div></section>`
  }
  function proofRow() {
    return (
      '<div class="response evidence">' +
      flag(r.opts[v.answer], 'blue') +
      r.proof
        .map((o, i) =>
          button(
            'why:' + i,
            o,
            'choice ' + (v.why === i ? (wasWrong ? 'incorrect' : 'lit') : ''),
            '',
            'aria-pressed="' + (v.why === i) + '"',
          ),
        )
        .join('') +
      button('revise', I.ArrowLeft + 'Rever', 'soft') +
      '</div>'
    )
  }
  /** Depois do acerto, a conta inteira entra no lugar do "?". */
  function resposta() {
    const conta = vilaConta(cena(), v, lugar()),
      certa = r.opts[v.answer]
    if (!conta) return flag(certa)
    return conta.endsWith(' = ' + certa) ? flag(conta) : flag(conta, 'blue') + flag(certa)
  }
  function guidedReceipt() {
    if (pair())
      return row(
        ...g.terms.map((t, i) => col(art(g.art[i], 55), '<b>' + t + '</b>', small(g.labels[i]))),
      )
    const [x, y, z] = r.p,
      { a, b } = v
    const block = (k, l, n, unit = '') =>
      col(
        art(k, 48),
        small(l),
        unit ? flag(n + ' ' + (n === 1 ? unit : unit + 's'), 'blue') : badge(n),
      )
    let pic = ''
    switch (r.mode) {
      case 'notes':
        pic = row(
          ...r.p.map((p, i) =>
            block(
              'wallet',
              i ? 'Depois' : 'Antes',
              p.reduce((s, n) => s + n, 0),
            ),
          ),
        )
        break
      case 'budget':
        pic = row(
          block('pig', 'Reserva', y),
          block('wallet', 'Valor livre', x - y),
          block('basket', 'Preço', z),
        )
        break
      case 'kit':
        pic = row(block('book', y ? 'Separados' : 'Livro', x + y), block('pencil', 'Kit', z))
        break
      case 'halves':
        pic = row(
          block('lia', 'Metade de ' + x, x / 2, 'ficha'),
          block('leo', 'Metade de ' + y, y / 2, 'ficha'),
        )
        break
      case 'factory':
        pic = row(block('bread', x + ' pães', x * y), block('bread', z + ' pães', z * r.p[3]))
        break
      case 'trade':
        pic = row(
          col(art('bread', 52), flag(level ? 'Pão aceito' : 'Pão recusado', level ? '' : 'warn')),
          col(art('coin', 52), flag('Moedas aceitas')),
          arrow,
          col(art('apple', 52), small('Uma maçã')),
        )
        break
      case 'bag':
        pic = row(
          col(
            row(...['apple', 'juice', 'cake'].map((icon, i) => (val(v, i) ? art(icon, 45) : ''))),
            small('Na cesta'),
            badge(spent(v)),
          ),
          arrow,
          block('wallet', 'Sobrou', x - spent(v)),
        )
        break
      case 'split':
        pic = row(
          block('basket', 'Almoço', a),
          block('pig', 'Meta', b),
          block('wallet', 'Livres', x - a - b),
        )
        break
      case 'goal':
        pic = row(
          block('pig', 'Início', x),
          block('calendar', 'Tempo', a, 'semana'),
          block('bike', 'Meta', y),
        )
        break
      case 'half':
        pic = row(block('jar', 'Debinha', x - a, 'ficha'), block('jar', 'Dedé', a, 'ficha'))
        break
      case 'freight':
        pic = row(block('juice', 'Banca A', x + y), block('juice', 'Banca B', z + r.p[3]))
        break
      case 'ledger':
      case 'discount':
        pic = row(
          block(g.icon, 'Antes', x),
          arrow,
          block(g.icon, 'Passo 1', x + y),
          arrow,
          block(g.icon, 'Fim', x + y + z),
        )
        break
      case 'time':
        pic = row(
          block('chest', 'A · dia ' + y, r.p[3]),
          col(art('flag', 48), small('Prazo'), flag('Dia ' + x, 'gold')),
          block('chest', 'B · dia ' + z, r.p[4]),
        )
        break
      case 'parts':
        pic = row(block('wallet', 'À vista', x), block('calendar', 'Parcelado', y * z))
        break
      case 'pack':
        pic = row(
          block('apple', 'Banca A', Math.ceil(x / 2) * (advanced ? z : 6) + y),
          block('apple', 'Banca B', x * (advanced ? r.p[3] : 4)),
        )
        break
      case 'power':
        pic = row(
          col(art('bread', 48), small('Antes'), flag(Math.floor(x / y) + ' pães')),
          col(art('bread', 48), small('Depois'), flag(Math.floor(z / r.p[3]) + ' pães')),
        )
        break
      case 'path':
        pic = row(
          block('share', 'Início', x),
          block('graph', 'Caminho A', y),
          block('graph', 'Caminho B', z),
        )
        break
      case 'income':
        pic = row(block('share', 'Compra', x), block('wallet', 'Recebido', y + z))
        break
      case 'grow':
        pic = row(
          block('wallet', 'Início', x),
          block('coin', 'Soma fixa', x + y * z),
          id === 9 ? '' : block('plant', 'Dobro', x * 2 ** y),
        )
        break
      case 'offer':
        pic = row(block('tag', 'Oferta A', x + y + z * r.p[3]), block('shop', 'Oferta B', r.p[4]))
        break
      default:
        pic = row(...r.cards.map(([k, t], i) => col(art(caseArt(id, level, i) || k, 56), small(t))))
    }
    return col(
      pic,
      v.idea >= 0
        ? row(
            small('Palpite'),
            flag(r.opts[v.idea], 'blue'),
            arrow,
            small('Resultado'),
            flag(r.opts[v.answer]),
          )
        : row(small(r.q), resposta()),
      v.prove ? flag(I.Check + r.proof[v.why], 'blue') : '',
    )
  }

  function receipt() {
    if (guided) return guidedReceipt()
    const [x, y, z, l] = r.p
    const block = (icon, t, num) =>
      col(art(icon, 43), small(t), typeof num === 'number' ? badge(num) : '<b>' + num + '</b>')
    const [a, b] = [v.a, v.b],
      m = r.mode
    let picture = ''
    switch (m) {
      case 'bag':
        picture = row(
          col(
            row(
              ...['apple', 'juice', 'cake']
                .filter((_, i) => val(v, i))
                .map((name) => art(name, 46)),
            ),
            small('Na cesta'),
            badge(spent(v)),
          ),
          arrow,
          block('wallet', 'Sobrou', x - spent(v)),
        )
        break
      case 'change':
        picture = row(
          block('basket', 'Preço', y),
          I.Plus,
          col(row(list(b, () => nota(1)) + list(a, () => nota(0))), small('Troco'), badge(x - y)),
          '<b>=</b>',
          col('<strong class="note5">' + x + '</strong>', small('Nota de Debinha')),
        )
        break
      case 'split':
        picture = row(
          block('basket', 'Almoço', a),
          block('pig', 'Meta', b),
          block('wallet', 'Livre', x - a - b),
        )
        break
      case 'pix':
        picture = row(
          block('lia', 'Debinha', x - a),
          block('phone', 'Pix', a),
          block('market', 'Padaria', y + a),
        )
        break
      case 'goal':
        picture = row(
          block('pig', 'Começo', x),
          arrow,
          block('calendar', 'Semanas', String(a)),
          arrow,
          block('bike', 'Meta', y),
        )
        break
      case 'half':
        picture = row(block('jar', 'Debinha', x - a), block('jar', 'Dedé', a))
        break
      case 'unit':
        picture = row(block('apple', 'Uma em A', y / x), block('apple', 'Uma em B', l / z))
        break
      case 'cash':
        picture = row(
          block('wallet', 'Antes', x),
          block('juice', 'Venda', y),
          block('basket', 'Copos', z),
          block('wallet', 'Saldo', x + y - z),
        )
        break
      case 'parts':
        picture = row(block('wallet', 'À vista', x), block('calendar', 'Parcelado', y * z))
        break
      case 'discount':
        picture = row(
          ...[
            x,
            ...r.p.slice(1).map((_n, j) => x + r.p.slice(1, j + 2).reduce((s, t) => s + t, 0)),
          ].map((n, i) => block('tag', i ? 'Preço ' + i : 'Início', n)),
        )
        break
      case 'read':
        picture = row(
          block('wallet', 'Antes', x),
          block('basket', 'Gasto', y),
          block('wallet', 'Sobra', x - y),
        )
        break
      case 'pack':
        picture = row(block('apple', 'Loja A', 6 * a + y), block('apple', 'Loja B', 4 * b))
        break
      case 'power':
        picture = row(
          block('bread', 'Antes', Math.floor(x / y) + ' pães'),
          block('bread', 'Depois', Math.floor(z / l) + ' pães'),
        )
        break
      case 'price':
        picture = row(block('basket', 'Antes', x + y), block('basket', 'Depois', z + l))
        break
      case 'time':
        picture = row(
          block(y <= x ? 'open' : 'chest', 'Caixa A', 'Dia ' + y),
          block('flag', 'Festa', 'Dia ' + x),
          block(z <= x ? 'open' : 'chest', 'Caixa B', 'Dia ' + z),
        )
        break
      case 'income':
        picture = row(block('share', 'Preço', x), block('wallet', 'Recebido', y + z))
        break
      case 'path':
        picture = row(block('share', 'Começo', x), block('share', 'A', y), block('share', 'B', z))
        break
      case 'grow':
        picture = row(
          block('wallet', 'Começo', x),
          id === 10 ? '' : block('coin', 'Azul', x + (z ?? x) * a),
          id === 9 ? '' : block('plant', 'Verde', x * 2 ** a),
        )
        break
    }
    if (pair())
      return row(
        ...g.terms.map((t, i) =>
          col(
            art(g.art[i], 54),
            '<b>' + t + '</b>',
            small((m === 'match' ? g.labels : g.samples)[i]),
          ),
        ),
      )
    return col(
      picture || art(g.icon, 52),
      v.idea >= 0
        ? row(
            small('Palpite'),
            flag(r.opts[v.idea], 'blue'),
            arrow,
            small('Resultado'),
            flag(r.opts[v.answer]),
          )
        : row(small(r.q), resposta()),
    )
  }

  function win() {
    const all = count(id) === 3,
      other = [(level + 1) % 3, (level + 2) % 3, level].find((n) => !passed(id, n))
    const next = host.noNext ? null : nextGame()
    return `<section class="card win"><div class="row">${art('zwin', 124)}<div>${stars(id)}<h2>${prefs.won.length === 132 ? 'Vila completa!' : all ? 'Missão completa!' : 'Rodada ' + (level + 1) + ' completa!'}</h2></div></div>
 <div class="bubble">${victory()}</div>
 <div class="receipt">${receipt()}</div>
 <p>${all ? 'Você ganhou as três estrelas desta missão.' : 'Como descobriu? Mostre no desenho.'}</p>
 <div class="row">${button('replay', I.RotateCcw + 'Jogar de novo', 'white')}${button('continue', (all ? (next ? 'Próxima missão' : 'Ver a vila') : 'Rodada ' + (other + 1)) + arrow, 'blueBtn primary')}</div>
 <div class="row">${button('fact', I.Star + 'Minha descoberta', 'soft')}${button('map', I.Map + 'Voltar à vila', 'link')}</div></section>`
  }
  function nextGame() {
    const i = order.indexOf(id)
    return [...order.slice(i + 1), ...order.slice(0, i)].find((k) => count(k) < 3)
  }
  function remember() {
    if (view === 'play' && !v.practice) {
      changed()
      if (
        v.history.length ||
        v.idea >= 0 ||
        v.predict ||
        v.a ||
        v.b ||
        v.c ||
        v.links.some((n) => n >= 0)
      ) {
        v.touched = Date.now()
        prefs.drafts[key()] = v
      } else delete prefs.drafts[key()]
      save()
    }
  }
  function render(top = false) {
    const focus = scope.activeElement?.dataset?.a
    const previous = new Map(
      [...scope.querySelectorAll('#app [data-drag] img:first-child')].map((el) => [
        el.dataset.art,
        el.getBoundingClientRect(),
      ]),
    )
    root.innerHTML =
      (field ? '' : header()) +
      (view === 'map' ? map() : view === 'intro' ? intro() : view === 'play' ? play() : win())
    if (field) {
      if (!guided || level !== 2 || v.prove) root.querySelector('[data-a=check]')?.remove()
      root.querySelector('[data-a=hint]')?.remove()
    }
    if (host.locked)
      root.querySelectorAll('[data-a=start],.table button,.tools button').forEach((el) => {
        el.disabled = true
      })
    if (host.completed || (view === 'win' && count(id) === 3))
      root.querySelectorAll('nav button').forEach((el) => {
        el.disabled = true
      })
    if (view === 'play' && (v.prove || v.predict || v.lab)) {
      if (advanced)
        root.querySelectorAll('.bench button').forEach((el) => {
          el.disabled = true
          el.style.opacity = 1
        })
      else root.querySelector('.bench').inert = true
      const undo = root.querySelector('[data-a=undo]')
      if (undo) undo.disabled = true
    }
    if (!top && focus)
      root.querySelector('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
    if (top) {
      element.scrollTop = 0
      const h = root.querySelector(view === 'win' ? '.win h2' : 'h1')
      if (h) {
        h.tabIndex = -1
        h.focus({ preventScroll: true })
      }
    } else if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
      scope.querySelectorAll('#app [data-drag] img:first-child').forEach((el) => {
        const b = el.getBoundingClientRect(),
          a = previous.get(el.dataset.art)
        if (a && Math.hypot(a.x - b.x, a.y - b.y) > 45)
          el.animate(
            [
              { transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(1.1)` },
              { transform: 'none' },
            ],
            { duration: 490, easing: 'ease-out' },
          )
      })
    if (view === 'play' && !top && focus && !scope.activeElement) {
      const next = root.querySelector(
        '.response button:not(:disabled),[data-a="check"]:not(:disabled)',
      )
      next?.focus({ preventScroll: true })
    }
    if (view === 'map' && $('.chosen')) {
      const box = $('.missions')
      if ($('.chosen').offsetTop - box.offsetTop > box.clientHeight - 60)
        box.scrollTop = $('.chosen').offsetTop - box.offsetTop - 20
    }
  }
  function readAloud(force = false) {
    const t =
      panel === 'demo' || (view === 'intro' && force && demo > 0)
        ? demoTexts[demoType()][demo]
        : view === 'intro'
          ? $('.story .bubble').textContent
          : view === 'map'
            ? areas[area][5]
            : view === 'win'
              ? victory()
              : ask()
    let text = view === 'intro' && running && !panel && !force ? [t, demoTexts[demoType()][0]] : [t]
    const linhas = view === 'play' && !panel ? feito() : []
    if (view === 'play' && !panel) {
      if (guided) {
        if (force && !linhas.length && !v.predict && !v.practice && g.story[level] !== t)
          text.unshift(g.story[level])
        if (v.lab) {
          if (force) text.push(...labReading())
        } else if (advanced && v.practice && r.cards) {
          if (force)
            g.compare.forEach((c, i) => {
              text.push(...c.slice(0, val(v, i) ? 3 : 2))
            })
        } else if (v.practice && r.mode === 'time') text.push(dayResult(v))
        else if (v.prove) text.push(...r.proof)
        else if (pair() && force)
          text.push(...g.terms, ...ordemDasFrases(v).map((i) => frases()[i]))
        else if (t === r.q) {
          if (force && r.cards) text = [...r.cards.flatMap((c) => c.slice(1)), r.q]
          text.push(...r.opts)
        } else if (r.cards && force)
          r.cards.forEach((card, i) => {
            text.push(...card.slice(1, val(v, i) ? 3 : 2))
          })
      } else if (pair() && force)
        text.push(...[...scope.querySelectorAll('.plate,.bench .tile b')].map((e) => e.textContent))
      else if (t === r.q) {
        if (force && r.mode === 'file') text = [...g.cards.flatMap((c) => c.slice(1)), r.q]
        text.push(...r.opts)
      } else if (r.mode === 'file' && force)
        g.cards.forEach((card, i) => {
          text.push(...card.slice(1, val(v, i) ? 3 : 2))
        })
      // "Ouvir" lê tudo o que está no balão. O recado novo vem primeiro quando ele acaba de chegar.
      if (force) text = [...linhas, ...text, notice]
      else if (notice) text.unshift(notice)
    }
    say(text, force)
  }
  function openMission(i, n, direct = false) {
    clearTimeout(timer)
    stop()
    area = idx(i)
    id = i
    g = D[i - 1]
    level = n ?? recentDraft([i])?.level ?? [0, 1, 2].find((j) => !passed(i, j)) ?? 0
    r = g.rounds[level]
    host.onRound?.(level)
    view = 'intro'
    demo = 0
    selected = -1
    notice = ''
    wasWrong = false
    erros = 0
    vistos = []
    v = fresh()
    running = !matchMedia('(prefers-reduced-motion:reduce)').matches
    save()
    if (direct) {
      start()
      return
    }
    render(true)
    readAloud()
    schedule()
  }
  function start(clean = false) {
    clearTimeout(timer)
    running = false
    if (clean) delete prefs.drafts[key()]
    view = 'play'
    notice = ''
    selected = -1
    wasWrong = false
    erros = 0
    vistos = []
    v = (!clean && prefs.drafts[key()]) || fresh()
    v.mode = r.mode
    v.flip ??= Math.random() < 0.5
    if (host.completed) {
      view = 'win'
      celebration = 'Você ganhou as três estrelas desta missão.'
    }
    render(true)
    if (!field) readAloud()
  }
  function schedule(delay = 3350) {
    clearTimeout(timer)
    if (running && demo < 2)
      timer = setTimeout(() => {
        if (host.speaking()) {
          schedule(350)
          return
        }
        frame(demo + 1, true)
      }, delay)
  }
  function frame(n, auto = false) {
    const last = demo
    cancelFlights()
    demo = n
    running = auto && demo < 2
    const screen = (panel === 'demo' ? modal : root).querySelector('.tutorial')
    const product = '[data-drag] [data-art="' + (level === 1 ? 'juice' : 'apple') + '"]'
    const old = screen.querySelector(product)?.getBoundingClientRect(),
      focus = scope.activeElement?.dataset.a
    screen.outerHTML = preview()
    const next = (panel === 'demo' ? modal : root).querySelector('.tutorial')
    if (focus) {
      let target = next.querySelector('[data-a="' + focus + '"]:not(:disabled)')
      if (!target && ['next', 'prev', 'again', 'run'].includes(focus))
        target = next.querySelector('[data-a="' + (demo === 2 ? 'again' : 'next') + '"]')
      target?.focus({ preventScroll: true })
    }

    if (r.mode === 'bag' && old && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const apple = next.querySelector(product),
        box = apple.getBoundingClientRect()
      apple.animate(
        [
          { transform: `translate(${old.x - box.x}px,${old.y - box.y}px) scale(1.2)` },
          { transform: 'none' },
        ],
        { duration: 650, easing: 'ease-in-out' },
      )
    }
    if (!advanced || n > last) illustrate(next)
    else if (n < last && r.mode === 'notes' && n === last - 1)
      fly(
        next.querySelector('[data-drop=bill0] .pocket'),
        next.querySelector('.billspace:nth-child(' + last + ')'),
        bill(2),
      )
    say(demoTexts[demoType()][demo])
    schedule()
  }
  function fly(from, to, html) {
    if (!from || !to || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const container = from.closest('.tutorial,.playing')
    const a = from.getBoundingClientRect(),
      b = to.getBoundingClientRect(),
      c = container.getBoundingClientRect()
    const token = document.createElement('span')
    token.className = 'traveller'
    token.setAttribute('aria-hidden', 'true')
    token.innerHTML = html
    container.append(token)
    const x = a.left + a.width / 2 - c.left,
      y = a.top + a.height / 2 - c.top
    const dx = b.left + b.width / 2 - c.left - x,
      dy = b.top + b.height / 2 - c.top - y
    token.style.left = x + 'px'
    token.style.top = y + 'px'
    const animation = token.animate(
      [
        { transform: 'translate(0,0) scale(.8)' },
        { transform: `translate(${dx / 2}px,${dy / 2 - 35}px) scale(1.15)`, offset: 0.47 },
        { transform: `translate(${dx}px,${dy}px) scale(.7)` },
      ],
      { duration: from.closest('.tutorial') ? 690 : 425, easing: 'ease-in-out' },
    )
    animation.onfinish = () => token.remove()
  }
  function guidedMove(old, scope = root) {
    const get = (x) => scope.querySelector('.table ' + x)
    if (pair()) {
      const agora = postas(v),
        i = agora.findIndex((placa, i) => placa >= 0 && placa !== postas(old)[i])
      if (i >= 0)
        fly(
          get('[data-a="pick:' + agora[i] + '"]'),
          get('[data-drop="' + i + '"] .slot'),
          '<b>' + g.terms[agora[i]] + '</b>',
        )
      return
    }
    const i = v.a === old.a ? 1 : 0
    const delta = val(v, i) - val(old, i)
    if (r.mode === 'notes')
      return fly(
        get('[data-n="' + i + '"] .billspace:nth-child(' + val(v, i) + ')'),
        get('[data-drop="bill' + i + '"] .pocket'),
        bill(r.p[i][val(v, i) - 1]),
      )
    if (r.mode === 'pack' && delta < 0) {
      const target = get('[data-n="' + i + '"]')
      return fly(
        target.querySelector('.flag'),
        target.querySelector('.amount'),
        art('apple', 40) + (i ? '' : art('apple', 40)),
      )
    }
    if (['split', 'pix', 'half', 'goal'].includes(r.mode)) {
      const dest = get('[data-drop="' + i + '"]'),
        source = get('[data-drag="source"]')
      fly(
        delta < 0 ? dest : source,
        delta < 0 ? source : dest,
        art('coin', 44) + (r.mode === 'goal' ? '<b>× ' + r.p[2] + '</b>' : ''),
      )
    } else showMove(scope, r.mode === 'ledger' ? v.a - 1 : i)
  }
  function showMove(scope, i) {
    const get = (s) => scope.querySelector('.table ' + s)
    if (r.mode === 'notes')
      fly(
        get('[data-n="0"] .billspace:nth-child(' + (i + 1) + ')'),
        get('[data-drop=bill0] .pocket'),
        bill(2),
      )
    if (r.mode === 'budget' && i && scope === root && esconde(v)) return
    if (r.mode === 'budget' && i && scope.querySelector('.flag.warn')) {
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        get('[data-n="1"]').animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-8px)' },
            { transform: 'translateX(6px)' },
            { transform: 'none' },
          ],
          { duration: 440 },
        )
    } else if (r.mode === 'budget')
      fly(get('.topline .amount'), get('[data-n="' + i + '"]'), art('coin', 43))

    if (['parts', 'discount'].includes(r.mode)) {
      const box =
        scope.querySelector('.bench .slip.used:last-of-type') ||
        [...scope.querySelectorAll('.bench .slip.used')].at(-1)
      const wallet = get('.topline .amount')
      const up = r.mode === 'parts' || scope.querySelectorAll('.bench .slip.used').length > 1
      fly(up ? box : wallet, up ? wallet : box, art('coin', 44))
    }
    if (r.mode === 'pack') {
      const stall = get('[data-n="' + i + '"]')
      if (stall)
        fly(
          stall.querySelector('.amount'),
          stall.querySelector('.flag'),
          art('apple', 40) + (i ? '' : art('apple', 40)),
        )
    }
    if (r.mode === 'freight') {
      const stall = get('[data-n="' + i + '"]')
      if (stall && i === 0)
        fly(
          stall.querySelector('[data-art=car]'),
          [...stall.querySelectorAll('.amount')].at(-1),
          art('coin', 42),
        )
    }
    if (r.mode === 'proof') fly(get('.lens'), get('[data-n="' + i + '"]'), I.Search)
    if (r.mode === 'trade') {
      const src = get('[data-n="' + i + '"]'),
        leo = get('[data-drop=leo]'),
        lia = get('.person:first-child')
      if (i || r.p[0]) {
        fly(src, leo, art(i ? 'coin' : 'bread', 52))
        fly(leo, lia, art('apple', 64))
      } else if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        src?.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(40px)' },
            { transform: 'translateX(0)' },
          ],
          { duration: 500 },
        )
    }
    if (r.mode === 'ledger') {
      const a = get('[data-entry="' + i + '"]'),
        b = get('.topline .amount')
      const value = scope === root || !advanced ? r.p[i + 1] : [2, 1][i]
      if (value > 0) fly(a, b, art('coin', 44) + (value === 1 ? '' : '<b>× ' + value + '</b>'))
      else if (value < 0) fly(b, a, art('coin', 44))
    }
    if (['income', 'offer'].includes(r.mode))
      fly(get('[data-n="' + i + '"]'), get('.topline .amount'), art('coin', 45))
  }
  function guidedIllustrate(screen) {
    const get = (s) => screen.querySelector(s)
    if (demo === 2 && pair())
      fly(get('[data-a="pick:0"]'), get('.filled'), '<b>' + drills[area][0][1] + '</b>')
    if (demo === 2 && ['split', 'pix', 'half', 'goal'].includes(r.mode))
      fly(
        get('[data-drag="source"]'),
        get('[data-drop="0"]'),
        art('coin', 46) + (r.mode === 'goal' ? '<b>× ' + r.p[2] + '</b>' : ''),
      )
    if (demo > 0) showMove(screen, demo - 1)
  }

  function animateMove(old, scope = root) {
    if (guided) return guidedMove(old, scope)
    const get = (x) => scope.querySelector('.table ' + x)
    if (pair()) {
      const agora = postas(v),
        i = agora.findIndex((placa, i) => placa >= 0 && placa !== postas(old)[i])
      if (i >= 0)
        fly(
          get('[data-a="pick:' + agora[i] + '"]'),
          get('[data-drop="' + i + '"] .slot'),
          '<b>' + g.terms[agora[i]] + '</b>',
        )
      return
    }
    const i = v.a === old.a ? 1 : 0
    const delta = val(v, i) - val(old, i)
    if (['split', 'pix', 'half', 'goal'].includes(r.mode)) {
      const dest = get('[data-drop="' + i + '"]'),
        source = get('[data-drag="source"]')
      fly(
        delta < 0 ? dest : source,
        delta < 0 ? source : dest,
        art('coin', 44) + (r.mode === 'goal' ? '<b>× ' + r.p[2] + '</b>' : ''),
      )
    } else if (r.mode === 'change') {
      const coin = get('[data-n="' + i + '"]'),
        tray = get('.paytray')
      fly(delta < 0 ? tray : coin, delta < 0 ? coin : tray, nota(i))
    }
  }
  function illustrate(screen) {
    if (guided) return guidedIllustrate(screen)
    const get = (s) => screen.querySelector(s)
    if (demo === 2 && pair()) fly(get('[data-a="pick:0"]'), get('.filled'), '<b>Cesta</b>')
    if (demo === 2 && ['split', 'pix', 'half', 'goal'].includes(r.mode))
      fly(
        get('[data-drag="source"]'),
        get('[data-drop="0"]'),
        art('coin', 46) + (r.mode === 'goal' ? '<b>× ' + r.p[2] + '</b>' : ''),
      )
    if (demo > 0 && r.mode === 'change') fly(get('[data-n="0"]'), get('.paytray'), nota(0))
  }

  function notify(t, kind = 'dica', errou = false) {
    notice = t
    noticeKind = kind
    wasWrong = errou
    render()
    announce(t)
  }
  function move(change) {
    const oldAsk = ask(),
      copy = { a: v.a, b: v.b, c: v.c, links: v.links.slice() },
      err = change()
    if (err) {
      if (ready(v) && !pair()) return readAloud()
      return notify(err)
    }
    v.history = [...v.history, copy].slice(-40)
    selected = -1
    notice = ''
    wasWrong = false
    v.answer = -1
    remember()
    render()
    animateMove(copy)
    if (guided) {
      if (v.practice && ready(v) && ['bag', 'split'].includes(r.mode) && oldAsk !== ask())
        return announce(ask())
      if (advanced && !ready(v) && !v.practice && details(copy)) return announce(details(copy))
      if (advanced && r.cards && v.practice) return say(g.compare[v.a !== copy.a ? 0 : 1])
      if (r.mode === 'trade' && v.a && !v.b)
        announce(
          level
            ? 'Dedé aceitou o pão. Agora teste outra compra com moedas.'
            : 'Dedé quer suco. Tente oferecer as moedas.',
        )
      else if (r.cards) {
        const i = r.mode === 'order' ? v.a - 1 : v.a !== copy.a ? 0 : 1
        say([...r.cards[i].slice(1), ...(ready(v) && !v.practice ? [r.q, ...r.opts] : [])])
      } else if (r.mode === 'split' && level === 2 && v.a + v.b === 7 && !v.practice)
        announce('Você pode mudar o destino da última moeda.')
      else if (oldAsk !== ask()) readAloud()
      else if (pair() && ready(v)) announce('Você pode mudar de ideia antes de conferir.')
      else if (r.mode === 'bag' && !ready(v) && v.a + v.b + v.c > 0) announce(bagTip(v))
      return
    }
    if (r.mode === 'change' && !ready(v) && !v.practice) announce(trocoTip(v))
    else if (r.mode === 'split' && level === 2 && v.a === 3 && v.b === 3 && !v.practice)
      announce('A sétima moeda pode ir para qualquer lado.')
    else if (r.mode === 'file') {
      const i = v.a !== copy.a ? 0 : 1
      say([...g.cards[i].slice(1), ...(ready(v) && !v.practice ? [r.q, ...r.opts] : [])])
    } else if (r.mode === 'offer') {
      const i = v.a !== copy.a ? 0 : 1
      say([offerText(i), ...(ready(v) && !v.practice ? [r.q, ...r.opts] : [])])
    } else if (oldAsk !== ask()) readAloud()
    else if (pair() && ready(v)) announce('Você pode mudar de ideia antes de conferir.')
    else if (r.mode === 'bag' && !ready(v) && v.a + v.b + v.c > 0) announce(bagTip(v))
  }
  function clearModal() {
    cancelFlights()
    clearTimeout(timer)
    stop()
    panel = ''
    modal.close()
    modal.innerHTML = ''
    if (returnTo) root.querySelector('[data-a="' + returnTo + '"]')?.focus({ preventScroll: true })
  }
  const helpText =
    () => `<h2>Para o adulto</h2><p>Explorador · 7 a 8 anos. São 44 missões em seis bairros. As moedas das histórias são de brincadeira. As estrelas mostram o que foi concluído.</p>
 ${view !== 'map' ? `<div class="note"><b>${g.source}</b><p>${g.skill}</p>${advanced ? `<h3>Converse sobre a decisão</h3><p>${g.coach}</p>${button('coach', I.Volume2 + 'Ouvir a pergunta', 'white')}` : `<p>${r.hint}</p>`}</div>` : ''}
 <h3>Como acompanhar</h3><p>Peça à criança que mostre o que mudou. Se precisar, use as setas de “Ver como”. Quando aparecer “Quero prever”, convide a criança a comparar o palpite com o resultado. Nos casos com informações escondidas, deixe que investigue primeiro. ${guided ? 'Na terceira rodada, escolha uma resposta e uma pista para explicar. ' : ''}${advanced ? 'Em “Mudar valor”, teste outros preços, quantidades ou saldos. Em “Comparar pistas”, revele dois casos lado a lado. ' : ''}Um palpite diferente do resultado não tira estrelas.</p>
 <h3>Termos novos</h3><p>Leia os cartões junto com a criança. Ela pode consultar o modelo e ouvir as pistas. Não é necessário decorar as siglas. Taxas e crescimentos são exemplos simplificados, sem recomendação de investimento.</p>
 <h3>Progresso</h3><p>As estrelas acompanham as rodadas conferidas pelo Sistema Zero. Ao sair pela seta, a tentativa fica guardada.</p>`
  function pop(name) {
    stop()
    clearTimeout(timer)
    if (!panel) returnTo = scope.activeElement?.dataset?.a || ''
    panel = name
    if (name === 'all') {
      only = 'all'
    }
    if (name === 'demo') {
      demo = 0
      running = !matchMedia('(prefers-reduced-motion:reduce)').matches
    }
    const content =
      name === 'fact'
        ? `<h2>${g.title}</h2><div class="note">${guided ? '<div class="vocab">' + g.dictionary.map(([icon, label, desc], i) => button('vocab:' + i, art(icon, 50) + '<b>' + label + '</b><span>' + desc + '</span>' + I.Volume2, 'term', 'Ouvir ' + label + ', ' + desc, 'aria-pressed="false"')).join('') + '</div>' : row(art(g.icon, 92), art('zlook', 98))}<p>${g.fact}</p></div>${button('readFact', I.Volume2 + 'Ouvir', 'yellow')}`
        : name === 'adult'
          ? helpText()
          : name === 'demo'
            ? preview()
            : name === 'all'
              ? `<h2>Todas as missões</h2><p>${prefs.won.length} de 132 estrelas</p><input type="search" id="filter" aria-label="Buscar missão" placeholder="Buscar missão ou assunto">${filters()}<div id="results">${results('')}</div>`
              : ''
    modal.className = name
    modal.innerHTML = `<div class="pophead">${guided && name === 'demo' ? button('hear', I.Volume2 + 'Ouvir o passo', 'yellow') : ''}${button('close', I.X + (name === 'demo' ? 'Voltar ao jogo' : 'Fechar'), 'soft')}</div>${content}`
    modal.setAttribute('aria-label', modal.querySelector('h2')?.textContent || 'Ajuda')
    if (!modal.open) modal.showModal()
    else modal.querySelector('button')?.focus()
    modal.scrollTop = 0
    if (name === 'fact') say(g.fact)
    if (name === 'demo') {
      say(demoTexts[demoType()][0])
      schedule()
    }
  }
  const tabs = [
    ['all', 'Todas'],
    ['draft', 'Em andamento'],
    ['open', 'Por fazer'],
    ['won', 'Concluídas'],
  ]
  function statusOf(i) {
    return count(i) === 3 ? 'won' : count(i) || recentDraft([i]) ? 'draft' : 'open'
  }
  function filters() {
    return (
      '<div class="filters">' +
      tabs
        .map(([k, t]) =>
          button(
            'filter:' + k,
            t + ' · ' + (k === 'all' ? 44 : order.filter((i) => statusOf(i) === k).length),
            k === only ? 'blueBtn' : 'soft',
            '',
            'aria-pressed="' + (k === only) + '"',
          ),
        )
        .join('') +
      '</div>'
    )
  }
  function results(search) {
    const norm = (t) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    const html = areas
      .map(([title, , , , ids]) => {
        const choices = ids.filter(
          (i) =>
            (only === 'all' || statusOf(i) === only) &&
            norm(
              [
                D[i - 1].title,
                D[i - 1].source,
                D[i - 1].terms ?? '',
                D[i - 1].fact,
                D[i - 1].skill,
                D[i - 1].dictionary,
                ...D[i - 1].rounds.flatMap((k) => [k.q, k.cards || '', k.opts]),
                ...D[i - 1].story,
                title,
              ].join(' '),
            ).includes(norm(search.trim())),
        )
        return choices.length
          ? '<h3>' +
              title +
              '</h3><div class="directoryGrid">' +
              choices.map((i) => mission(i, false)).join('') +
              '</div>'
          : ''
      })
      .join('')
    return html || '<p>Nenhuma missão encontrada. Tente outro filtro ou nome.</p>'
  }
  function playState() {
    const { a, b, c, links, answer, idea, prove, why } = v.practice ? snapshot : v
    return {
      mechanic: 'vila',
      a,
      b,
      c,
      links: [...links],
      answer,
      idea,
      ...(prove && why >= 0 ? { why } : prove ? { proving: true } : {}),
    }
  }
  function changed() {
    if (view !== 'play' || v.practice) return
    dirty = true
    host.onChange?.(level, playState())
  }
  async function flush() {
    if (dirty && view === 'play' && host.save) {
      await host.save(level, playState())
      dirty = false
    }
  }
  async function action(a) {
    if (busy || life.signal.aborted) return
    $('#alert').textContent = ''
    busy = true
    try {
      const task = handle(a)
      if (task instanceof Promise) {
        root.setAttribute('aria-busy', 'true')
        await task
      }
    } catch (e) {
      if (!life.signal.aborted) {
        const alert = $('#alert')
        alert.textContent =
          e instanceof Error ? e.message : 'Não foi possível guardar. Tente de novo.'
        if (e?.status === 409)
          alert.insertAdjacentHTML('beforeend', button('reload', 'Recarregar', 'white'))
      }
    } finally {
      busy = false
      root.removeAttribute('aria-busy')
    }
  }
  function handle(a) {
    const [cmd, arg] = a.split(':'),
      i = Number(arg)
    if (cmd === 'filter') {
      only = arg
      $('.filters').outerHTML = filters()
      $('#results').innerHTML = results($('#filter').value)
      modal.querySelector('[data-a="' + a + '"]').focus({ preventScroll: true })
      return
    }
    if (cmd === 'vocab') {
      const t = modal.querySelector('[data-a="' + a + '"]')
      modal.querySelectorAll('.term').forEach((el) => {
        el.setAttribute('aria-pressed', String(el === t))
      })
      return say(g.dictionary[i].slice(1), true)
    }

    if (cmd === 'coach') return say(g.coach, true)
    if (cmd === 'readFact') return say(g.fact, true)
    if (['adult', 'all', 'fact'].includes(cmd)) return pop(cmd)
    if (cmd === 'close') {
      clearModal()
      if (view === 'intro' && running) schedule()
      return
    }
    if (cmd === 'mute') {
      prefs.quiet = !prefs.quiet
      stop()
      save()
      render()
      if (!prefs.quiet) readAloud(true)
      return
    }
    if (cmd === 'hear') return readAloud(true)
    if (cmd === 'page') {
      pageNo += i
      render()
      if (guided && innerWidth <= 600)
        $('#side').scrollIntoView({ block: 'nearest', behavior: 'instant' })
      if (!scope.activeElement)
        root.querySelector('.missions button')?.focus({ preventScroll: true })
      return
    }
    if (cmd === 'map') {
      stop()
      clearTimeout(timer)
      return flush().then(() => host.exit?.())
    }
    if (cmd === 'zone') {
      pageNo = -1
      clearTimeout(timer)
      stop()
      view = 'map'
      if (cmd === 'zone') area = i
      save()
      render(cmd === 'map')
      if (cmd === 'zone') {
        say(areas[area][5])
        if (innerWidth <= 600) $('#side').scrollIntoView({ block: 'start', behavior: 'instant' })
      }
      return
    }
    if (cmd === 'reload') {
      window.location.reload()
      return
    }
    if (cmd === 'game') {
      stop()
      if (panel) clearModal()
      return host.open?.(i)
    }
    if (cmd === 'round')
      return flush().then(() => {
        if (!life.signal.aborted) openMission(id, i)
      })
    if (cmd === 'start' && host.screen === 'sheet') {
      clearTimeout(timer)
      stop()
      return host.start?.(level)
    }
    if (cmd === 'replay' && count(id) === 3) return host.restart?.()
    if (cmd === 'start' || cmd === 'replay') return start(cmd === 'replay')
    if (cmd === 'continue') {
      if (count(id) < 3)
        return openMission(
          id,
          [(level + 1) % 3, (level + 2) % 3, level].find((n) => !passed(id, n)),
        )
      const next = nextGame()
      return next && !host.noNext ? host.open?.(next) : host.exit?.()
    }
    if (cmd === 'run' && running) {
      clearTimeout(timer)
      running = false
      stop()
      const el = (panel ? modal : root).querySelector('[data-a=run]')
      el.innerHTML = I.Play + 'Assistir'
      return
    }
    if (cmd === 'run') return frame(demo === 2 ? 0 : demo, true)
    if (cmd === 'again') return frame(0, true)
    if (cmd === 'next' || cmd === 'prev') return frame(demo + (cmd === 'next' ? 1 : -1))
    if (view !== 'play') return
    if (cmd === 'help') return pop('demo')
    if (cmd === 'hint') {
      host.onHint?.(level)
      changed()
      notify(
        v.lab
          ? labs[id][3]
          : v.practice && r.mode === 'time'
            ? 'Observe se a caixa abre a tempo e se as moedas bastam.'
            : recado(pista()),
        'dica',
      )
      if (advanced) return visualHint()
      const target =
        $('.table .choice')?.parentNode ||
        (pair()
          ? $('.table .plate:not(.dim)')
          : r.mode === 'bag'
            ? $('.table .basket')
            : r.mode === 'split'
              ? $('.table .bench')
              : $('.table .tile:not(.lit)'))
      target?.classList.add('glow')
      return
    }
    if (cmd === 'reset') {
      if (v.lab) experiment()
      else if (v.practice) {
        v = fresh()
        v.practice = true
        if (guided && r.mode === 'time') {
          v.day = r.p[0]
          v.a = v.b = 1
        }
      } else {
        v = fresh()
        erros = 0
        vistos = []
        delete prefs.drafts[key()]
        save()
      }
      selected = -1
      notice = ''
      wasWrong = false
      changed()
      render()
      return readAloud()
    }
    if (cmd === 'predict') {
      v.predict = !v.predict
      selected = -1
      notice = ''
      wasWrong = false
      remember()
      render()
      return readAloud()
    }
    if (cmd === 'adopt' && v.practice && ready(v)) {
      v.idea = snapshot.idea
      v.practice = false
      v.answer = -1
      snapshot = null
      notice = ''
      selected = -1
      wasWrong = false
      remember()
      render()
      readAloud()
      return
    }
    if (cmd === 'day' && v.practice && r.mode === 'time' && i >= 1 && i <= 5) {
      v.day = i
      notice = ''
      render()
      return announce(dayResult(v))
    }

    if (cmd === 'tune' && v.lab) {
      experiment(i)
      notice = ''
      wasWrong = false
      render()
      say(labReading())
      return
    }
    if (cmd === 'trial') {
      if (!v.practice && advanced && labs[id]) {
        snapshot = v
        experiment()
      } else if (!v.practice) {
        snapshot = v
        v = fresh()
        v.practice = true
        if (guided && r.mode === 'time') {
          v.day = r.p[0]
          v.a = v.b = 1
        }
      } else {
        if (advanced) r = g.rounds[level]
        v = snapshot
        snapshot = null
      }
      selected = -1
      notice = ''
      wasWrong = false
      render()
      return readAloud()
    }
    if (cmd === 'why') {
      v.why = i
      notice = ''
      wasWrong = false
      remember()
      render()
      return announce(r.proof[i])
    }
    if (cmd === 'revise') {
      v.prove = false
      v.why = -1
      notice = ''
      wasWrong = false
      remember()
      render()
      return readAloud()
    }

    if (cmd === 'answer' || cmd === 'guess') {
      if (cmd === 'answer') v.answer = i
      else v.idea = i
      notice = ''
      wasWrong = false
      remember()
      render()
      return announce(r.opts[i])
    }
    if (cmd === 'undo') {
      const last = v.history.pop()
      if (!last) return
      const side = v.a === last.a ? 1 : 0
      if (last) Object.assign(v, last)
      v.answer = -1
      selected = -1
      notice = ''
      wasWrong = false
      remember()
      render()
      if (r.mode === 'notes') {
        fly(
          $('[data-drop="bill' + side + '"] .pocket'),
          $('[data-n="' + side + '"] .billspace:nth-child(' + (val(v, side) + 1) + ')'),
          bill(r.p[side][val(v, side)]),
        )
        return announce('A nota voltou para fora da carteira.')
      }

      return readAloud()
    }
    if (cmd === 'select' && r.mode === 'proof') {
      selected = 3
      notice = ''
      render()
      announce('A lupa está pronta. Toque em uma pista.')
      return
    }

    // Meta completa ou Pix enviado: não há mais o que levar, e a pergunta já está no balão.
    if (cmd === 'select' && ['goal', 'pix'].includes(r.mode) && ready(v)) return readAloud()
    if (cmd === 'select' || cmd === 'pick') {
      selected = cmd === 'select' ? 3 : i
      wasWrong = false
      noticeKind = 'dica'
      notice =
        cmd === 'pick'
          ? g.terms[i] +
            ' · ' +
            (r.mode === 'match' ? 'Qual frase combina?' : 'Qual recado combina?')
          : 'Agora escolha o destino.'
      render()
      if (cmd === 'pick') say([g.terms[i]])
      else say('Agora escolha o destino.')
      return
    }
    if (v.lab && ['act', 'remove'].includes(cmd)) return
    if (cmd === 'act') {
      if (r.mode === 'time' && v.practice) return announce(dayResult(v))
      if (r.cards && val(v, i)) {
        selected = -1
        render()
        return say(advanced && v.practice ? g.compare[i] : r.cards[i].slice(1))
      }

      if (pair()) {
        const onde = postas(v)
        if (selected < 0 && onde[i] < 0)
          return notify(
            r.mode === 'stamp' ? 'Primeiro escolha um carimbo.' : 'Primeiro escolha uma placa.',
          )
        return move(() => {
          const cur = onde.indexOf(selected),
            old = onde[i]
          if (cur >= 0 && selected !== -1) onde[cur] = old
          onde[i] = selected
          v.links = [onde[0], onde[1]]
          v.c = onde[2] + 1
        })
      }
      return move(() => operate(v, i))
    }
    if (cmd === 'remove')
      return move(() => {
        const k = 'abc'[i]
        if (v[k]) v[k]--
      })
    if (cmd === 'check' && !v.predict && !v.practice) {
      const falta = v.prove
        ? v.why < 0 && 'Falta escolher uma das frases. Toque nela.'
        : vilaFalta(cena(), v, lugar(), ready(v))
      if (falta) return notify(falta, 'quase')
      // Na prévia (sem servidor) a mesa só mostra a pergunta da pista.
      if (guided && level === 2 && !v.prove && field) return askWhy()
      return submit()
    }
  }
  /** A resposta está certa: agora a criança escolhe a pista que explica. */
  function askWhy() {
    v.prove = true
    v.why = -1
    erros = 0
    remember()
    notice = r.proofAsk
      ? 'Isso! Agora responda à outra pergunta.'
      : 'Isso! Agora escolha a pista que explica.'
    noticeKind = 'certa'
    wasWrong = false
    render()
    $('#sr').textContent = notice
    readAloud()
  }
  async function submit() {
    const reply = await host.submit(level, playState())
    if (life.signal.aborted || field) return
    dirty = false
    if (!reply.passed) {
      if (guided && !v.prove && reply.retryReason) return askWhy()
      if (guided && v.prove && !reply.retryReason) {
        v.prove = false
        v.why = -1
        remember()
      }
      erros++
      notify((reply.retryReason ? '' : 'Ainda não. ') + recado(engano(reply)), 'quase', true)
      return
    }
    celebration = reply.feedback || 'Rodada completa!'
    if (!passed(id, level)) prefs.won.push(key())
    if (reply.completedGames)
      for (const game of reply.completedGames)
        for (const n of [0, 1, 2]) if (!passed(game, n)) prefs.won.push(game + '-' + n)
    delete prefs.drafts[key()]
    view = 'win'
    render(true)
    say(celebration)
  }
  let drag = null,
    suppress = false,
    screenChange
  listen(window, 'resize', () => {
    clearTimeout(screenChange)
    screenChange = setTimeout(() => {
      if (view === 'map' && !panel) {
        pageNo = -1
        render()
      }
    }, 145)
  })
  listen(scope, 'pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    suppress = false
    const el = e.target.closest('[data-drag]')
    if (!el || busy || host.locked || view !== 'play' || panel || v.predict || v.prove || v.lab)
      return
    el.setPointerCapture(e.pointerId)
    drag = { el, x: e.clientX, y: e.clientY }
  })
  listen(scope, 'pointermove', (e) => {
    if (!drag || !e.isPrimary) return
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) {
      const ghost = drag.el.cloneNode(true)
      ghost.className = 'ghost'
      ghost.removeAttribute('data-a')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.tabIndex = -1
      if (drag.el.dataset.drag === 'source' && ['split', 'half', 'goal'].includes(r.mode))
        ghost.innerHTML = art('coin', 48) + (r.mode === 'goal' ? '<b>× ' + r.p[2] + '</b>' : '')
      if (drag.el.dataset.drag.startsWith('note')) {
        const side = Number(drag.el.dataset.drag.slice(-1))
        ghost.innerHTML = bill(r.p[side][val(v, side)])
        ghost.classList.add('noteGhost')
      }
      scope.append(ghost)
      drag.ghost = ghost
    }
    if (drag.ghost) {
      const target = scope.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]')
      root.querySelectorAll('.landing').forEach((el) => {
        el.classList.remove('landing')
      })
      if (target && canDrop(drag.el.dataset.drag, target.dataset.drop))
        target.classList.add('landing')
      drag.ghost.style.left = e.clientX + 'px'
      drag.ghost.style.top = e.clientY + 'px'
    }
  })
  function canDrop(src, dest) {
    if (src.startsWith('note')) return dest === 'bill' + src.slice(-1)
    return (
      (src === 'money' && dest === 'pay') ||
      (src === 'bid' && dest === 'leo') ||
      (src === 'food' && dest === 'basket') ||
      (src === 'taken' && dest === 'return') ||
      (['source', 'plate'].includes(src) && ['0', '1', '2'].includes(dest))
    )
  }
  function drop(e) {
    if (!drag || !e.isPrimary) return
    const d = drag
    drag = null
    if (!d.ghost) return
    suppress = true
    d.ghost.remove()
    root.querySelectorAll('.landing').forEach((el) => {
      el.classList.remove('landing')
    })
    if (e.type === 'pointercancel') return
    const dest = scope.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]')?.dataset.drop,
      src = d.el.dataset.drag
    if (src.startsWith('note') && dest?.startsWith('bill') && root.contains(d.el) && !panel)
      return canDrop(src, dest)
        ? action(d.el.dataset.a)
        : notify('Essa nota pertence à outra carteira.', 'quase', true)
    if (!dest || !canDrop(src, dest) || !root.contains(d.el) || panel) return
    if ((src === 'money' && dest === 'pay') || (src === 'bid' && dest === 'leo'))
      action(d.el.dataset.a)
    else if ((src === 'food' && dest === 'basket') || (src === 'taken' && dest === 'return'))
      action(d.el.dataset.a)
    else if (['source', 'plate'].includes(src)) {
      selected = src === 'plate' ? Number(d.el.dataset.a.split(':')[1]) : 3
      action('act:' + dest)
    }
  }
  listen(window, 'blur', () => {
    if (drag) drop({ isPrimary: true, type: 'pointercancel' })
  })

  listen(scope, 'pointerup', drop)
  listen(scope, 'pointercancel', drop)
  listen(scope, 'click', (e) => {
    const btn = e.target.closest('button[data-a]')
    if (btn && !btn.disabled && (!suppress || e.detail === 0)) action(btn.dataset.a)
    suppress = false
  })
  modal.oncancel = (e) => {
    e.preventDefault()
    action('close')
  }
  modal.oninput = (e) => {
    if (e.target.id === 'filter') $('#results').innerHTML = results(e.target.value)
  }

  if (host.screen === 'map') render()
  else openMission(host.game, host.level, host.screen !== 'sheet')
  return () => {
    life.abort()
    clearTimeout(timer)
    clearTimeout(screenChange)
    stop()
    if (modal.open) modal.close()
    scope.replaceChildren()
  }
}
