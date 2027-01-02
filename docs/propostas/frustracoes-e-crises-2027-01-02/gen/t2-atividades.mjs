/** As quatro atividades. Os casos são novos: nenhum aparece nos vídeos. Os textos moram em atividades/textos.mjs, e as cenas em arte-ativ.mjs. */
import './comum.mjs'
import { A2, A4, A5, A6, PEDIDOS } from '../atividades/textos.mjs'
import { CENA } from './arte-ativ.mjs'
import {
  aula,
  btn,
  cel,
  chips,
  des,
  duas,
  FILHO,
  filho,
  ix,
  ops,
  prim,
  quieto,
  tela,
  util,
} from './base.mjs'

const C = (w) => util(w) < 620,
  cena = ([q, o]) => CENA[q](o),
  frame = (c) => `<div class="cena">${cena(c)}</div>`,
  lado = (w, a, b, e = '1.15fr', d = '1fr') => `<div style="${duas(C(w), e, d)}">${a}${b}</div>`
/** O alto da atividade. Na primeira tela, o propósito inteiro. Depois ele encolhe, e a cena com a pergunta sobe. */
const cartao = (w, a, d, x, ini) => {
  const so = cel(w),
    ic = (i, t) =>
      `<button type="button" class="btn btn-s" aria-label="${t}" style="width:44px;min-height:44px;padding:0;justify-content:center">${ix(i, 20, 2.3)}</button>`
  return `<section class="ativ curta"><header>${so && !ini ? '' : `<span class="dz">${des(d, so ? 42 : 62)}</span>`}<div class="nm"><h2>${a.nome}</h2>${ini || !so ? `<p>${a.sub}</p>` : ''}</div><div class="fer">${so ? ic('volume-2', 'Ouvir') + (ini ? '' : ic('rotate-ccw', 'Fazer de novo')) : btn('Ouvir', { i: 'volume-2' }) + btn('Fazer de novo', { i: 'rotate-ccw' })}</div></header>${ini ? `<p class="pra" style="flex:none">${ix('target', 21, 2.3)}<span><b>Pra quê:</b> ${a.pra}</span></p>` : ''}${x}</section>`
}
/** Onde a pessoa tá: os casos e, no fim, a casa dela. */
const abas = (l, k) =>
  `<div class="abas" role="group" aria-label="As partes da atividade" style="grid-template-columns:repeat(${l.length},minmax(0,1fr)) 52px">${[...l, 0].map((t, i) => `<button type="button" class="${i < k ? 'ja' : i === k ? 'on' : ''}"${i === k ? ' aria-current="step"' : ''}${t ? '' : ' aria-label="Na sua casa"'}>${t || ix('house', 21, 2.4)}</button>`).join('')}</div>`
const perg = (t, x) => `<section class="esc"><h3>${t}</h3>${x}</section>`,
  faz = (t) =>
    `<div class="fazer">${ix('arrow-right', 21, 2.6, 'color:var(--blue)')}<span><b>Da próxima vez</b>${t}</span></div>`,
  diz = (t) => `<p class="situ">${t}</p>`
const prova = (l) =>
  `<div class="prova">${[
    ['Num dia calmo', l[0]],
    ['No nervoso', l[1]],
  ]
    .map(
      ([t, [ok, x]]) =>
        `<div>${ix(ok ? 'circle-check' : 'circle-alert', 26, 2.4, `color:${ok ? '#0A7D5C' : '#B4531A'}`)}<span><b>${t}</b>${x}</span></div>`,
    )
    .join('')}</div>`
/** O que aconteceu depois da escolha. No celular, só a escolhida fica na tela, e a cena, a resposta e a explicação cabem juntas. */
const depois = (w, a, seguir) => {
  const c = cel(w),
    st = c ? 'width:100%' : ''
  return `<section class="pista" aria-live="polite"><h3>${a.h}</h3>${a.prova ? prova(a.prova) : ''}<p>${a.p}</p>${a.faz ? faz(a.faz) : ''}</section><div class="pe-f">${a.boa ? prim(seguir, { d: 'arrow-right', st }) + quieto('Ver o que as outras mostram', 'eye') : prim('Tentar outra', { i: 'undo-2', st }) + quieto(seguir, 'arrow-right')}</div>`
}
/** Um momento: a cena, a pergunta e as respostas. k: a resposta tocada. */
const momento = (w, m, k, seguir, topo = '') => {
  const a = m.l[k],
    nomes = m.l.map((x) => [typeof x.t === 'number' ? PEDIDOS[x.t] : x.t]),
    respostas =
      a && cel(w)
        ? `<div class="ops">${ops([nomes[k]], 0).replace(/^<div class="ops">|<\/div>$/g, '')}</div>`
        : ops(nomes, k)
  return `${topo}${lado(w, frame(a?.c ?? m.c), `<div class="col" style="gap:${cel(w) ? 12 : 14}px">${a && cel(w) ? '' : diz(m.tx)}${perg(m.t, respostas)}</div>`)}${a ? depois(w, a, seguir) : ''}`
}
/** Os três cartões do fim, com a cena inteira: o objeto da cena nunca é cortado. */
const tres = (l) =>
  `<ul class="tres t2">${l.map(([c, a, b, p]) => `<li><div class="foto">${cena(c)}</div><div class="tx"><div><small>${a}</small><h3>${b}</h3></div>${p ? `<p>${p}</p>` : ''}</div></li>`).join('')}</ul>`
const cabF = (w, f) =>
  `<div><h3 style="font-size:${cel(w) ? 21 : 25}px;line-height:1.2">${f.h}</h3><p style="margin-top:5px;font-size:17px;line-height:1.5">${f.p}</p></div>`
/** A casa da pessoa: o que ela leva e pra onde a resposta vai. */
const casa = (h, s, x) =>
  `<section class="agora"><div class="tit">${des('lar', 46)}<div style="flex:1;min-width:0"><h3>${h}</h3>${s ? `<p>${s}</p>` : ''}</div></div>${x}</section>`
const quem = `<div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="kicker">Na sua casa, com</span>${filho([FILHO, '8 anos'], 1)}</div>`
const frase = (f, d, r) =>
  `<div class="frase"><p>“${f}”</p><div class="dois"><div><b>Depois</b>${d}</div><div><b>Repare se</b>${r}</div></div><div class="ac">${prim('Vou tentar', { i: 'check' })}${btn('Outra ideia', { i: 'refresh-cw' })}</div></div>`
const obs = (t) =>
  `<p class="guarda">${ix('circle-check', 22, 2.5, 'color:#0A7D5C')}<span>${t}</span></p>`
const grupo = (t, l, on) => `<div class="col" style="gap:10px"><h4>${t}</h4>${chips(l, on)}</div>`

/* ── aula 2 · O que veio antes? ── */
const DIAS = A2.dias.map((d) => d.dia)
const a2 = (w, x, k, ini) =>
  aula(w, 2, 4, cartao(w, A2, 'prato', `${ini || k == null ? '' : abas(DIAS, k)}${x}`, ini))
/** A gravação: três quadros de antes, o que ela fez e o que veio depois. */
const filme = (d, on, abertos) => {
  const q = [...d.antes.map(([, c]) => c), d.fez, d.depois[1]]
  return `<div class="filme" role="group" aria-label="A gravação, do começo ao fim">${q
    .map((c, i) => {
      const ab = i === 3 || i < abertos || (i === 4 && abertos > 4)
      return `<button type="button" class="${i === on ? 'on' : ''}"${i === on ? ' aria-current="true"' : ''} aria-label="${i < 3 ? `Antes, quadro ${i + 1}` : i === 3 ? 'O que ela fez' : 'Depois'}${ab ? '' : ', ainda fechado'}">${ab ? cena(c) : `<span class="tampa">${ix(i === 4 ? 'lock' : 'play', 18, 2.5)}</span>`}</button>`
    })
    .join(
      '',
    )}<small style="grid-column:1/4">Antes</small><small>Ela fez</small><small>Depois</small></div>`
}
const a2abre = (w) => {
  const d = A2.dias[0]
  return a2(
    w,
    `${lado(w, frame(d.fez), `<div class="col" style="gap:14px"><p class="situ">${A2.abre}</p>${prim('Voltar a cena', { i: 'rotate-ccw', st: cel(w) ? 'width:100%' : 'align-self:flex-start' })}</div>`)}`,
    0,
    1,
  )
}
/** Assistindo: o quadro q do dia i, com todos os de antes já vistos. */
const a2volta = (i, q) => (w) => {
  const d = A2.dias[i]
  return a2(
    w,
    lado(
      w,
      `<div class="col" style="gap:10px">${frame(d.antes[q][1])}${filme(d, q, 3)}</div>`,
      `<div class="col" style="gap:12px"><p class="situ"><b>${d.antes[q][0]}</b></p>${perg('Qual pista você investiga?', ops(d.pistas.map((p) => [p.t])))}</div>`,
    ),
    i,
  )
}
/** A escolha abre o quadro do depois, e é ele que mostra se a pista ficou forte. */
const a2pista = (i, k) => (w) => {
  const d = A2.dias[i],
    p = d.pistas[k]
  return a2(
    w,
    `${lado(
      w,
      `<div class="col" style="gap:10px">${frame(d.depois[1])}${filme(d, 4, 5)}</div>`,
      `<div class="col" style="gap:12px"><p class="situ"><b>Depois:</b> ${d.depois[0]}</p>${perg(
        'Sua pista',
        cel(w)
          ? ops([[p.t]], 0)
          : ops(
              d.pistas.map((x) => [x.t]),
              k,
            ),
      )}</div>`,
    )}${depois(w, p, i < 2 ? `Ir pra ${DIAS[i + 1].toLowerCase()}` : 'Agora, na sua casa')}`,
    i,
  )
}
const fig = (l, on) =>
  `<div class="fig">${l.map(([d, t], i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${des(d, 46)}${t}</button>`).join('')}</div>`
const a2casa = (k, on) => (w) => {
  const [t, s, l] = A2.casa.passos[k]
  return a2(
    w,
    `${quem}<div class="col" style="gap:7px"><span class="kicker">Toque ${k + 1} de 3</span><div class="trilho">${[0, 1, 2].map((i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div><section class="esc">${k ? '' : `<p class="situ">${A2.casa.s}</p>`}<h3 style="font-size:21px">${t}</h3><p class="miudo">${s}</p>${fig(l, on)}</section><div class="pe-f">${k ? btn('Voltar', { i: 'arrow-left' }) : ''}${prim('Continuar', { d: 'arrow-right' })}${k ? '' : quieto(A2.casa.semLembrar)}</div>`,
    3,
  )
}
const a2fim = (w) => {
  const p = A2.casa.passos,
    l = [
      ['Antes', p[0][2][1]],
      ['Ele fez', p[1][2][0]],
      ['Depois', p[2][2][3]],
    ]
  return a2(
    w,
    `${cabF(w, A2.fim)}${tres(A2.fim.l.map((x, i) => [[A2.dias[i].antes[1][1], A2.dias[i].antes[1][1], A2.dias[i].antes[1][1]][i], ...x]))}${casa(
      A2.casa.pronto,
      'A última vez que ficou difícil com o Theo.',
      `<div class="frase"><div class="tres3">${l.map(([a, [d, t]]) => `<div>${des(d, 52)}<small>${a}</small><b>${t}</b></div>`).join('')}</div>${grupo('Quando foi?', ['Hoje', 'Ontem', 'Outro dia'], [1])}<div class="ac">${prim(A2.casa.guarda, { i: 'check' })}${btn('Mudar', { i: 'pencil' })}</div></div>${obs(A2.casa.obs)}`,
    )}`,
    3,
  )
}
tela(
  'A2Abre',
  'Quando a atividade abre',
  1440,
  a2abre,
  'A pessoa vê só a reação, como acontece em casa. Aí ela volta a cena, igual a uma câmera, como a Vivi pede no vídeo 3.',
)
tela(
  'A2Volta',
  'Segunda: procurando a pista',
  1440,
  a2volta(0, 1),
  'Agora tem três coisas antes do prato empurrado, e todas podem ter pesado. O quadro do depois fica fechado até a pessoa escolher.',
)
tela(
  'A2Quarta',
  'Quarta: a pista ficou forte',
  1440,
  a2pista(1, 1),
  'O depois é que confirma: o barulho parou, e ela comeu com o mesmo copo. Em todos os dias, a resposta termina em uma coisa pra fazer.',
)
tela(
  'A2Sabado',
  'Sábado: o corpo primeiro',
  1440,
  a2pista(2, 0),
  'O terceiro dia é de dor. A Vivi manda começar pelo corpo, e agora isso é treinado.',
)
tela(
  'A2Fim',
  'O fim, com a primeira anotação',
  1440,
  a2fim,
  'A pessoa conta a última vez do filho em três toques, e isso vira a primeira anotação do Diário. Ela não começa do zero na ferramenta.',
)
tela('A2C', 'Quando abre, no celular', 390, a2abre)
tela(
  'A2VoltaC',
  'Procurando a pista',
  390,
  a2volta(0, 1),
  'Depois da primeira tela, o alto encolhe e a atividade sobe sozinha pro começo da tela. Assim a cena, a pergunta e as respostas cabem juntas, até num celular pequeno.',
)
tela(
  'A2OutraC',
  'Quando a pista fica fraca',
  390,
  a2pista(1, 0),
  'Ninguém lê “errado”. O copo continuou o verde e ela comeu, então a pista perdeu força.',
)
tela('A2SabadoC', 'O dia da dor', 390, a2pista(2, 0))
tela(
  'A2CasaC',
  'Na sua casa, um toque por vez',
  390,
  a2casa(0, 1),
  'São as mesmas figuras do Diário. Quem não lembra agora pode pular.',
)
tela('A2FimC', 'O fim, no celular', 390, a2fim)
tela('A2T', 'No tablet', 768, a2pista(1, 1))

/* ── aula 4 · Quanto ele aguenta hoje? ── */
const T4 = ['Dia bom', 'Dormiu mal', 'Deu errado']
const a4 = (w, x, k, ini) =>
  aula(w, 4, 3, cartao(w, A4, 'espera', `${k == null ? '' : abas(T4, k)}${x}`, ini))
const como = (k) =>
  `<div class="como"><ol aria-label="Como o Beto tá">${A4.sinais.map(([t], i) => `<li class="${i <= k ? `c${i + 1}` : ''}${i === k ? ' aqui' : ''}"${i === k ? ' aria-current="true"' : ''}>${t}</li>`).join('')}</ol></div>`
const seg = (l, on) =>
  `<div class="seg cabe">${l.map((t, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`
const betoS = (k, o = {}) => [
  'beto',
  { ...A4.sinais[k][1], alt: `O Beto: ${A4.sinais[k][0].toLowerCase()}`, ...o },
]
const a4abre = (w) =>
  a4(
    w,
    lado(
      w,
      frame(['beto', { cara: 'alegre', alt: 'O Beto quer a bolha que tá na sua mão' }]),
      `<div class="col" style="gap:14px">${diz(A4.abre)}${prim('Começar', { d: 'arrow-right', st: cel(w) ? 'width:100%' : 'align-self:flex-start' })}</div>`,
    ),
    null,
    1,
  )
const a4escolhe = (dia, a, b) => (w) => {
  const e = A4.esperas[dia],
    ruim = dia === 'ruim' ? 1 : 0
  return a4(
    w,
    `${lado(
      w,
      frame([
        'beto',
        {
          cara: ruim ? 'triste' : 'alegre',
          ruim,
          alt: ruim ? 'O Beto com cara de sono' : 'O Beto quer a bolha',
        },
      ]),
      `<div class="col" style="gap:14px">${perg(e.t, seg(e.l, a))}${perg(A4.meio.t, seg(A4.meio.l, b))}${prim('Começar a espera', { i: 'play', st: cel(w) ? 'width:100%' : 'align-self:flex-start' })}</div>`,
    )}`,
    ruim,
  )
}
/** A espera corre de verdade. A pessoa olha o Beto e decide a hora de parar. */
const a4corre = (k, s, tot, dedos) => (w) =>
  a4(
    w,
    lado(
      w,
      frame(betoS(k, { dedos })),
      `<div class="col" style="gap:14px"><div class="corre"><b>${s}</b><span>de ${tot} segundos</span><i><u style="width:${Math.min(100, (s / tot) * 100)}%"></u></i></div>${como(k)}${prim('Paro aqui', { i: 'hand', st: 'width:100%;min-height:60px;font-size:19px' })}<p class="miudo">Olhe pro Beto. Quando aparecer um sinal, pare.</p></div>`,
    ),
    0,
  )
const a4fins = (k, sin, tx, meio, outro) => (w) => {
  const [h, p, f] = A4.fins[k]
  return a4(
    w,
    `${lado(w, frame(betoS(sin, k === 'parou' ? { cara: 'calma', solta: 1, pula: 0, sinal: 0, pose: undefined } : {})), `<div class="col" style="gap:14px">${diz(tx)}${como(sin)}</div>`)}<section class="pista" aria-live="polite"><h3>${h}</h3><p>${p}</p>${meio == null ? '' : `<p>${A4.meio.efeito[meio]}</p>`}${faz(f)}</section><div class="pe-f">${prim('Tentar outro tamanho', { i: 'rotate-ccw', st: cel(w) ? 'width:100%' : '' })}${quieto(outro, 'arrow-right')}</div>`,
    0,
  )
}
const a4elogio = (k) => (w) => {
  const m = {
    ...A4.elogio,
    tx: 'Três segundos, contando nos dedos. Ele ficou calmo até o fim.',
    c: ['beto', { cara: 'alegre', solta: 1, alt: 'O Beto recebe a bolha' }],
  }
  return a4(w, momento(w, m, k, 'Ir pro outro dia'), 0)
}
const a4ruim = (w) => {
  const [h, p, f] = A4.fins.amanha
  return a4(
    w,
    `${lado(w, frame(['beto', { cara: 'calma', ruim: 1, solta: 1, alt: 'O Beto com sono, brincando com a bolha' }]), `<div class="col" style="gap:14px">${perg(A4.esperas.ruim.t, seg(A4.esperas.ruim.l, 2))}</div>`)}<section class="pista" aria-live="polite"><h3>${h}</h3><p>${p}</p>${faz(f)}</section><div class="pe-f">${prim('Ver quando dá errado', { d: 'arrow-right', st: cel(w) ? 'width:100%' : '' })}${quieto('Tentar 1 segundo', 'rotate-ccw')}</div>`,
    1,
  )
}
const a4errou = (i, k) => (w) =>
  a4(w, momento(w, A4.errou[i], k, i < 2 ? 'Continuar' : 'Agora, na sua casa'), 2)
const casa4 = casa(
  A4.casa.h,
  'O começo do treino, num dia bom.',
  `${grupo(A4.casa.t1, A4.casa.l1, [1])}${grupo(A4.casa.t2, A4.casa.l2, [0])}${frase(A4.casa.frase['Uns segundos'][0], A4.casa.depois['Um brinquedo'], A4.casa.repare)}${obs(A4.casa.obs)}`,
)
const a4fim = (w) =>
  a4(
    w,
    `${cabF(w, A4.fim)}${tres([
      [['beto', { cara: 'festa', solta: 1, alt: 'O Beto com as bolhas' }], ...A4.fim.l[0]],
      [['beto', { cara: 'calma', ruim: 1, alt: 'O Beto com sono' }], ...A4.fim.l[1]],
      [
        [
          'beto',
          { cara: 'calma', derrama: 1, lado: 1, alt: 'Você perto do Beto, com a bolha derramada' },
        ],
        ...A4.fim.l[2],
      ],
    ])}${quem}${casa4}`,
    3,
  )
tela(
  'A4Abre',
  'Quando a atividade abre',
  1440,
  a4abre,
  'O ponto de partida é o que o Beto já conseguiu ontem, como na aula.',
)
tela(
  'A4Corre',
  'A espera correndo',
  1440,
  a4corre(2, 11, 60, '11'),
  'A espera acontece de verdade, segundo por segundo. Os sinais aparecem no Beto, e a pessoa precisa perceber e parar. É isso que ela vai fazer em casa.',
)
tela(
  'A4Deu',
  'Quando deu certo: o que dizer',
  1440,
  a4elogio(0),
  'As três frases são de carinho. A tela mostra por que uma ajuda mais, sem dizer que a outra tá errada.',
)
tela(
  'A4Ruim',
  'O dia em que ele dormiu mal',
  1440,
  a4ruim,
  'Deixar pra amanhã também é uma boa resposta. A atividade nunca ensina a insistir.',
)
tela(
  'A4Errou',
  'Quando alguma coisa dá errado',
  1440,
  a4errou(0, 0),
  'É o segundo vídeo da aula, que não era treinado. São os três passos da Vivi: falar o que viu, esperar e oferecer uma ajuda pequena.',
)
tela(
  'A4Fim',
  'O fim',
  1440,
  a4fim,
  'O tamanho marcado aqui já aparece no treino da espera do “Agora e depois”.',
)
tela('A4C', 'Quando abre, no celular', 390, a4abre)
tela('A4EscolheC', 'O tamanho e a ajuda', 390, a4escolhe('bom', 2, 0))
tela(
  'A4CorreC',
  'A espera correndo',
  390,
  a4corre(2, 11, 60, '11'),
  'O Beto, o sinal e o botão “Paro aqui” ficam juntos na tela, sem rolar.',
)
tela(
  'A4ParouC',
  'Parou no sinal',
  390,
  a4fins('parou', 2, 'Você parou em 11 segundos e entregou a bolha.', 0, 'Ir pro outro dia'),
)
tela(
  'A4PassouC',
  'Passou do ponto',
  390,
  a4fins(
    'passou',
    3,
    'Você pediu um minuto. Aos 6 segundos, em silêncio, ficou demais pra ele.',
    2,
    'Ir pro outro dia',
  ),
  'Sem bronca. A tela conta o que fazer agora e mostra que a ajuda do meio muda o quanto ele aguenta.',
)
tela('A4ErrouC', 'Deu errado: depois da resposta', 390, a4errou(0, 2))
tela('A4Errou3C', 'Deu errado: que ajuda oferecer', 390, a4errou(2))
tela('A4FimC', 'O fim, no celular', 390, a4fim)
tela('A4T', 'No tablet', 768, a4corre(2, 11, 60, '11'))

/* ── aula 5 · Qual pedido cabe aqui? ── */
const a5 = (w, x, k, ini) =>
  aula(
    w,
    5,
    3,
    cartao(
      w,
      A5,
      'dizer',
      `${
        k == null
          ? ''
          : abas(
              A5.gente.map((g) => g.n),
              k,
            )
      }${x}`,
      ini,
    ),
  )
const a5p = (g, i, k) => (w) => {
  const m = A5.gente[g].passos[i]
  return a5(
    w,
    momento(
      w,
      { ...m, l: m.l.map((x) => ({ ...x, c: x.c ?? m.c })) },
      k,
      i < 2
        ? 'Continuar'
        : g < 2
          ? `Ir pr${g ? 'o' : 'a'} ${A5.gente[g + 1].n}`
          : 'Agora, na sua casa',
    ),
    g,
  )
}
const a5abre = (w) =>
  a5(
    w,
    lado(
      w,
      frame(A5.gente[0].passos[0].c),
      `<div class="col" style="gap:14px">${diz('Cada um dos três ficou nervoso e não teve como pedir. Comece pelo Léo, de quatro anos.')}${prim('Começar', { d: 'arrow-right', st: cel(w) ? 'width:100%' : 'align-self:flex-start' })}</div>`,
    ),
    null,
    1,
  )
const boaDe = (g, i) => A5.gente[g].passos[i].l.find((x) => x.boa).c
const casa5 = casa(
  A5.casa.h,
  '',
  `${grupo(A5.casa.t1, A5.casa.l1, [0])}${grupo(A5.casa.t2, A5.casa.l2, [1])}${frase(A5.casa.frase.Ajuda, `${A5.casa.depois.Ajuda} ${A5.casa.como['Entregar uma figura']}`, A5.casa.repare)}<p class="miudo" style="color:#6B3A12">Se ele já usa figura ou aparelho, continue com o mesmo e leve o pedido novo pra quem acompanha ele.</p>${obs(A5.casa.obs)}`,
)
const a5fim = (w) =>
  a5(
    w,
    `${cabF(w, A5.fim)}${tres(A5.fim.l.map((x, g) => [boaDe(g, g === 2 ? 2 : 1), x[0], x[1], `“${x[2]}”`]))}${quem}${casa5}`,
    3,
  )
tela('A5Abre', 'Quando a atividade abre', 1440, a5abre)
tela(
  'A5Leo',
  'O Léo: qual pedido é',
  1440,
  a5p(0, 0),
  'São os quatro pedidos da aula, com as palavras da Vivi. Cada caso agora tem um que cabe melhor.',
)
tela(
  'A5Bia',
  'A Bia: o teste no nervoso',
  1440,
  a5p(1, 1, 1),
  'O teste mostra o pedido em duas horas. A Bia fala muito bem, e o caso dela mostra que pedido curto não é só pra quem fala pouco.',
)
tela(
  'A5Tito',
  'O Tito: a crise quieta',
  1440,
  a5p(2, 0, 0),
  'O Tito tem catorze anos e trava. É a crise da aula 1, que não era treinada em nenhuma atividade.',
)
tela(
  'A5Fim',
  'O fim',
  1440,
  a5fim,
  'O pedido marcado aqui já aparece no “Na hora da crise”, pra avó e pra escola também atenderem.',
)
tela('A5C', 'Quando abre, no celular', 390, a5abre)
tela('A5LeoC', 'O Léo: qual pedido é', 390, a5p(0, 0))
tela('A5TestaC', 'O teste no nervoso', 390, a5p(0, 1, 2))
tela(
  'A5GritaC',
  'O pedido veio gritado',
  390,
  a5p(1, 2),
  'O segundo vídeo da aula ensina isto: o pedido não vem bonito, e a gente atende assim mesmo.',
)
tela(
  'A5Grita2C',
  'Depois da resposta',
  390,
  a5p(
    1,
    2,
    A5.gente[1].passos[2].l.findIndex((x) => x.boa),
  ),
)
tela('A5TitoC', 'A crise quieta', 390, a5p(2, 0))
tela('A5FimC', 'O fim, no celular', 390, a5fim, 'O pote, o cartão e o aparelho aparecem inteiros.')
tela('A5T', 'A Bia, no tablet', 768, a5p(1, 1, 1))

/* ── aula 6 · Treino da hora difícil ── */
const a6 = (w, x, k, ini) =>
  aula(
    w,
    6,
    5,
    cartao(
      w,
      A6,
      'hora',
      `${k == null ? '' : `<div class="col" style="gap:7px"><div class="row" style="justify-content:space-between"><span class="kicker">Momento ${k + 1} de 5</span><span class="fase f${A6.momentos[k].fase}">${A6.fases[A6.momentos[k].fase]}</span></div><div class="trilho">${A6.momentos.map((_, i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div>`}${x}`,
      ini,
    ),
  )
const a6m = (i, k, b) => (w) => {
  const m = b ? A6.momentos[i].depois : A6.momentos[i]
  return a6(w, momento(w, m, k, i === 4 ? 'Agora, na sua casa' : 'Próximo momento'), i)
}
const a6abre = (w) =>
  a6(
    w,
    lado(
      w,
      frame(A6.momentos[0].c),
      `<div class="col" style="gap:14px">${diz('São cinco momentos da mesma festa. Dá pra voltar e tentar outra resposta quantas vezes quiser.')}${prim('Começar', { d: 'arrow-right', st: cel(w) ? 'width:100%' : 'align-self:flex-start' })}</div>`,
    ),
    null,
    1,
  )
const a6respira = (w) => {
  const r = A6.respira
  return a6(
    w,
    lado(
      w,
      frame(A6.momentos[2].c),
      `<div class="col" style="gap:14px;align-items:center;text-align:center"><p class="situ" style="text-align:left">${A6.momentos[2].tx}</p><span class="sopro" aria-hidden="true"><i></i><b>Solte o ar</b></span><div><h3 style="font-size:20px">${r.t}</h3><p style="font-size:17px;line-height:1.45;margin-top:4px">${r.p}</p></div>${prim(r.b, { i: 'check', st: 'width:100%' })}</div>`,
    ),
    2,
  )
}
/** A linha da crise é sempre a mesma: ela tem o tempo dela. O que a pessoa fez entra em cada pedaço, sem comparar caminho. */
const linha = (w) => {
  const c = cel(w),
    t = (x, y, s) =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="${c ? 27 : 18}" fill="#142d53">${s}</text>`
  return `<figure class="linha6"><svg viewBox="0 0 640 ${c ? 200 : 168}" role="img" aria-label="A linha da crise: calma, subindo, no auge e voltando" style="display:block;width:100%;height:auto"><path d="M0 130H640" stroke="#DCE4F2" stroke-width="3"/><path d="M14 124C110 124 130 120 180 84S270 22 330 22 420 30 470 72 560 122 626 124" fill="none" stroke="#0B5CD6" stroke-width="${c ? 10 : 8}" stroke-linecap="round"/>${[
    [60, 124],
    [180, 84],
    [330, 22],
    [500, 96],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="${c ? 13 : 10}" fill="#FFCB45" stroke="#0B5CD6" stroke-width="6"/>`,
    )
    .join(
      '',
    )}${t(62, c ? 178 : 158, 'Calma')}${t(180, c ? 178 : 158, 'Subindo')}${t(330, c ? 178 : 158, 'No auge')}${t(500, c ? 178 : 158, 'Voltando')}</svg></figure>`
}
const casa6 = casa(
  A6.casa.h,
  '',
  `${grupo(A6.casa.t1, A6.casa.l1, [0, 1])}${grupo(A6.casa.t2, A6.casa.l2, [0, 1])}${frase(A6.casa.frase, A6.casa.depois[0], A6.casa.repare)}${obs(A6.casa.obs)}`,
)
const a6fim = (w) =>
  a6(
    w,
    `${cabF(w, A6.fim)}${linha(w)}${tres([
      [A6.momentos[0].l.find((x) => x.boa).c, A6.fim.l[0][0], A6.fim.l[0][1]],
      [A6.momentos[3].depois.l.find((x) => x.boa).c, A6.fim.l[1][0], A6.fim.l[1][1]],
      [A6.momentos[4].l.find((x) => x.boa).c, A6.fim.l[2][0], A6.fim.l[2][1]],
    ])}${quem}${casa6}`,
  )
tela('A6Abre', 'Quando a atividade abre', 1440, a6abre)
tela(
  'A6Um',
  '1. Os sinais aparecem',
  1440,
  a6m(0),
  'As três respostas são coisas que a gente faz com carinho. Nenhuma entrega qual ajuda mais.',
)
tela(
  'A6Tia',
  '2. A tia que quer abraçar',
  1440,
  a6m(1, 1),
  'Quando a resposta não ajuda, a cena mostra o efeito na Lia, e a pessoa pode tentar outra.',
)
tela(
  'A6Tres',
  '3. O balão',
  1440,
  a6m(2, 0),
  'O balão estoura em qualquer caminho. Fazer tudo certo não impede a crise, e a tela diz isso.',
)
tela(
  'A6Avo',
  '4. A avó pergunta alto',
  1440,
  a6m(3, 2),
  'É a frase pronta do vídeo 4, pra quem tá olhando.',
)
tela('A6Volta', '5. O choro parou', 1440, a6m(4, 1))
tela(
  'A6Fim',
  'O fim',
  1440,
  a6fim,
  'A linha é sempre a mesma, com o tempo dela. Saiu a comparação entre dois caminhos, que podia fazer a pessoa achar que a crise demorou por culpa dela.',
)
tela('A6C', 'Quando abre, no celular', 390, a6abre)
tela('A6UmC', '1. Os sinais', 390, a6m(0))
tela('A6TiaC', '2. A tia', 390, a6m(1))
tela(
  'A6RespiraC',
  '3. Antes de chegar perto',
  390,
  a6respira,
  'O círculo cresce e diminui no tempo de uma respiração comprida. A pessoa respira de verdade e só depois escolhe.',
)
tela('A6TresC', '3. O que vem primeiro', 390, a6m(2))
tela('A6AvoC', '4. Pra quem tá olhando', 390, a6m(3))
tela('A6FalaC', '4. Pra Lia', 390, a6m(3, 0, 1))
tela('A6VoltaC', '5. Depois do choro', 390, a6m(4, 2))
tela('A6FimC', 'O fim, no celular', 390, a6fim)
tela('A6T', 'O balão, no tablet', 768, a6m(2, 0))
/* Todas as respostas, só pra conferir: TODAS=1 node gen/monta.mjs 'Z*' --larguras 360 */
if (process.env.TODAS) {
  const z = (n, f) => tela(`Z${n}`, n, 360, f)
  A2.dias.forEach((d, i) => {
    d.pistas.forEach((_, k) => {
      z(`2-${i}-${k}`, a2pista(i, k))
    })
  })
  A2.dias.forEach((d, i) => {
    d.antes.forEach((_, k) => {
      z(`2v-${i}-${k}`, a2volta(i, k))
    })
  })
  A4.errou.forEach((d, i) => {
    ;[undefined, 0, 1, 2].forEach((k) => {
      z(`4-${i}-${k ?? 'x'}`, a4errou(i, k))
    })
  })
  ;[0, 1, 2].forEach((k) => {
    z(`4e-${k}`, a4elogio(k))
  })
  A5.gente.forEach((g, i) => {
    g.passos.forEach((p, j) => {
      ;[undefined, ...p.l.keys()].forEach((k) => {
        z(`5-${i}-${j}-${k ?? 'x'}`, a5p(i, j, k))
      })
    })
  })
  A6.momentos.forEach((m, i) => {
    ;[undefined, 0, 1, 2].forEach((k) => {
      z(`6-${i}-${k ?? 'x'}`, a6m(i, k))
    })
  })
  ;[undefined, 0, 1, 2].forEach((k) => {
    z(`6-3b-${k ?? 'x'}`, a6m(3, k, 1))
  })
}
