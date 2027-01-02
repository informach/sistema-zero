/** Na hora da crise: a família prepara na calma, uma pergunta de cada vez. Na hora, escolhe o que tá vendo e segue um passo por tela. */
import { btn, chips, des, duas, ix, prim, quieto, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'

const f = F.hora,
  P = (w) => w < 720
const largo = 'width:100%;min-height:56px;font-size:18px'
/* ── na calma ── */
const PERG = [
  {
    d: 'subindo',
    t: 'Como você percebe que tá subindo?',
    s: 'Pense na última vez. Pode marcar mais de um.',
    l: [
      'Anda de um lado pro outro',
      'Repete a pergunta',
      'Tapa os ouvidos',
      'Balança o corpo',
      'Fica parado demais',
      'Outro',
    ],
    on: [1, 2],
  },
  {
    d: 'sozinho',
    t: 'O que costuma ajudar?',
    s: 'No seu diário, lugar quieto ajudou em 4 de 6.',
    l: ['Ir pro quarto', 'Fone', 'Ficar perto', 'Apertar a almofada', 'Água', 'Outro'],
    on: [0, 1, 2],
  },
  {
    d: 'abraco',
    t: 'E abraço?',
    s: 'Descubra num dia calmo. Pergunte ou ofereça, e veja o que ele responde.',
    l: ['Ele gosta', 'Só se ele vier', 'Melhor não'],
    on: [1],
  },
  {
    d: 'dizer',
    t: 'Como ele pede ajuda ou pausa?',
    s: 'É o pedido da aula 5. Quem cuida dele precisa saber, pra atender na hora.',
    l: [
      'Fala uma palavra',
      'Entrega uma figura',
      'Faz um gesto',
      'Usa o aparelho',
      'Ainda não tem',
    ],
    on: [1],
  },
  {
    d: 'pouca',
    t: 'O que você vai falar?',
    s: 'Uma frase só, sempre a mesma.',
    l: ['“Tô aqui.”', '“Você tá seguro.”', '“Vou esperar com você.”', 'Outra'],
    on: [0],
  },
  {
    d: 'telefone2',
    t: 'Quem você chama, se precisar?',
    s: 'O telefone fica a um toque em todos os passos.',
    l: ['Vó Lúcia', 'Tio Caio', 'Acrescentar'],
    on: [0],
  },
]
const tel = `<label style="font-weight:800;font-size:17px;display:block">Telefone da vó Lúcia<input value="(31) 90000-0000" readonly style="display:block;width:100%;box-sizing:border-box;min-height:56px;margin-top:8px;border:2px solid var(--line-2);border-radius:16px;padding:12px 14px;font:inherit;font-size:18px;color:var(--ink);background:#fff"></label>`,
  qual = `<label style="font-weight:800;font-size:17px;display:block">O que tem na figura?<input value="A mão de pausa" readonly style="display:block;width:100%;box-sizing:border-box;min-height:56px;margin-top:8px;border:2px solid var(--line-2);border-radius:16px;padding:12px 14px;font:inherit;font-size:18px;color:var(--ink);background:#fff"></label>`
const mais = (k) => (k === 3 ? qual : k === 5 ? tel : '')
const pergunta = (k) => (w) => {
  const p = PERG[k]
  return ferramenta(
    w,
    f,
    `<div class="col" style="gap:7px"><span class="kicker">Pergunta ${k + 1} de 6</span><div class="trilho">${PERG.map((_, i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div><div class="row" style="gap:14px;align-items:flex-start">${des(p.d, 62)}<div><h3 style="font-size:22px;line-height:1.2" data-primeira>${p.t}</h3></div></div><p style="font-size:17px;line-height:1.5">${p.s}</p>${chips(p.l, p.on, 10)}${mais(k)}${prim(k === 5 ? 'Guardar o combinado' : 'Continuar', k === 5 ? { i: 'check', st: largo } : { d: 'arrow-right', st: largo })}<div class="row" style="justify-content:space-between">${k ? quieto('Voltar', 'arrow-left') : '<span></span>'}${quieto('Pular esta', 'chevrons-right')}</div>`,
    { semPra: 1 },
  )
}
const bloco = (p, k) =>
  `<section class="esc" style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px"><div class="row" style="gap:12px">${des(p.d, 46)}<div><h3>${p.t}</h3><p class="miudo">${p.s}</p></div></div>${chips(p.l, p.on)}${mais(k)}</section>`
/** No computador cabem as seis juntas. */
const prepara = (w) =>
  ferramenta(
    w,
    f,
    `<p style="font-size:17px;line-height:1.5">Responda num momento tranquilo. Você pode mudar quando quiser, e pode deixar alguma em branco.</p><div style="${duas(w < 1000, '1fr', '1fr')}"><div class="col" style="gap:16px">${[0, 1, 2].map((k) => bloco(PERG[k], k)).join('')}</div><div class="col" style="gap:16px">${[3, 4, 5].map((k) => bloco(PERG[k], k)).join('')}</div></div><div class="pe-f">${prim('Guardar o combinado', { i: 'check' })}</div>`,
  )
/* ── quando abre ── */
const entra = (d, t, x, cor, fundo) =>
  `<button type="button" style="display:flex;align-items:center;gap:10px;width:100%;min-height:92px;text-align:left;border:2.500px solid ${cor};border-radius:20px;background:${fundo};padding:12px;font:inherit;color:var(--navy)">${des(d, 54)}<span style="flex:1;min-width:0"><b style="display:block;font-size:21px;line-height:1.15">${t}</b><span style="font-size:16px;line-height:1.3;font-weight:700;color:var(--ink)">${x}</span></span>${ix('chevron-right', 24, 2.8)}</button>`
const aOnde = (on) =>
  `<div class="seg cabe" role="group" aria-label="Onde vocês estão">${[
    ['house', 'Em casa'],
    ['store', 'Na rua'],
  ]
    .map(
      ([i, t], k) =>
        `<button type="button" aria-pressed="${k === on}"${k === on ? ' class="on"' : ''} style="display:flex;align-items:center;justify-content:center;gap:8px">${ix(i, 20, 2.4)}${t}</button>`,
    )
    .join('')}</div>`
const abre = (w) => {
  const c = P(w),
    A = `<div class="col" style="gap:10px">${aOnde(0)}${entra('subindo', 'Tá começando', 'Ainda dá pra aliviar.', '#F0B35A', '#FFF6E3')}${entra('hora', 'Tá em crise', 'Grita, chora, se joga ou bate.', '#F0937F', '#FFEFEA')}${entra('travou', 'Travou', 'Ficou quieto e não responde.', '#9FB4DE', '#EEF3FF')}</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${btn('Vó Lúcia', { i: 'phone', st: 'min-height:56px;font-size:17px' })}${btn('Socorro', { i: 'siren', st: 'min-height:56px;font-size:17px;color:#A3311B;border-color:#F0B4A6' })}</div>`,
    B = `<section class="esc" style="margin-top:4px"><h3>Na calma</h3><ul class="reg">${[
      ['escudo', 'O combinado do Theo', 'Ver, mudar ou guardar no celular'],
      ['perto', 'Mandar pra quem cuida dele', 'Avó, babá ou escola'],
      ['diario', 'Anotar uma crise', 'Abre o diário'],
    ]
      .map(
        ([d, a, b]) =>
          `<li><button type="button">${des(d, 44)}<span><b>${a}</b><small>${b}</small></span>${ix('chevron-right', 20, 2.4, 'color:var(--ink-2)')}</button></li>`,
      )
      .join('')}</ul></section>`
  return ferramenta(
    w,
    f,
    c
      ? A + B
      : `<div style="${duas(w < 1000, '1.2fr', '1fr')};gap:30px"><div class="col" style="gap:14px">${A}</div>${B}</div>`,
    { semPra: c },
  )
}
/* ── na hora: a tela inteira é um passo ── */
const caixa = (c, t, x, f1, f2) =>
  `<div style="background:${f1};border-radius:20px;padding:${c ? '13px 16px' : '22px 26px'};font-size:${c ? 19 : 26}px;line-height:1.32"><b style="display:block;font-size:${c ? 16 : 20}px;color:${f2}">${t}</b><span style="font-weight:800">${x}</span></div>`
/** O círculo que ajuda o adulto a respirar: cresce quando puxa o ar, diminui quando solta. */
const ar = (c) =>
  `<div class="row" role="img" aria-label="Puxe o ar devagar e solte mais devagar ainda" style="gap:${c ? 16 : 30}px"><span style="display:grid;place-items:center;width:${c ? 108 : 190}px;height:${c ? 108 : 190}px;border-radius:50%;background:#E3EDFF;flex:none"><span style="display:grid;place-items:center;width:72%;height:72%;border-radius:50%;background:#9CC0FF"><span style="width:58%;height:58%;border-radius:50%;background:#0B5CD6"></span></span></span><p style="font-size:${c ? 20 : 30}px;line-height:1.3;font-weight:800;color:var(--navy)">Puxe o ar devagar.<br>Solte mais devagar ainda.</p></div>`
const passo =
  (k, n, d, t, tx, o = {}) =>
  (w) => {
    const c = w < 500,
      pq = w < 380,
      q = o.de ?? 'o Theo'
    return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;min-height:${c ? (pq ? 640 : 760) : 940}px;background:#fff;display:flex;flex-direction:column;gap:${c ? (pq ? 11 : 15) : 24}px;padding:${c ? '10px 18px 16px' : w < 1000 ? '30px 60px 36px' : `30px ${(w - 800) / 2}px 36px`};box-sizing:border-box"><div class="row" style="justify-content:space-between;gap:8px"><button type="button" class="btn btn-q" aria-label="Fechar" style="width:44px;min-width:44px;padding:0;margin-left:-8px">${ix('x', 24, 2.6)}</button><span class="row" style="gap:${w < 340 ? 6 : 8}px"><button type="button" class="btn btn-s" style="padding:0 ${w < 340 ? 9 : 12}px">${ix('phone', 18, 2.4)}Vó Lúcia</button><button type="button" class="btn btn-s" style="color:#A3311B;border-color:#F0B4A6;padding:0 ${w < 340 ? 9 : 12}px">${ix('siren', 18, 2.4)}Socorro</button></span></div><div class="trilho" role="img" aria-label="Passo ${k} de ${n}">${Array.from({ length: n }, (_, i) => `<i${i < k ? ' class="f"' : ''}></i>`).join('')}</div><div style="display:grid;gap:${c ? 8 : 18}px;justify-items:start">${o.ar ? ar(c) : des(d, c ? (pq ? 92 : 150) : 210)}<h2 style="font-size:${pq ? 29 : c ? 34 : 56}px;line-height:1.08;letter-spacing:-.01em" data-primeira>${t}</h2><p style="font-size:${c ? (pq ? 18.5 : 20) : 27}px;line-height:1.36;font-weight:700;color:var(--ink)">${tx}</p></div>${o.ajuda ? caixa(c, o.rot ?? `Com ${q}, ajuda`, o.ajuda, '#DDF3EA', '#0B5B40') : ''}${o.evite ? caixa(c, 'Evite', o.evite, '#FFF1E0', '#8A4300') : ''}${o.meio ? btn(o.meio[0], { i: o.meio[1], st: `width:100%;min-height:${c ? 52 : 68}px;font-size:${c ? 17 : 22}px;white-space:normal` }) : ''}<span style="flex:1"></span>${o.pe ?? `<div style="display:grid;grid-template-columns:${k > 1 ? `${c ? 64 : 80}px minmax(0,1fr)` : 'minmax(0,1fr)'};gap:10px">${k > 1 ? `<button type="button" class="btn btn-s" aria-label="Passo anterior" style="padding:0;min-height:${c ? 64 : 80}px;border-radius:18px">${ix('arrow-left', 26, 2.6)}</button>` : ''}${prim('Próximo', { d: 'arrow-right', st: `width:100%;min-height:${c ? 64 : 80}px;font-size:${c ? 22 : 28}px;border-radius:18px` })}</div>`}</div>`
  }
const pe2 = (a, b) =>
  `<div style="display:grid;gap:10px">${btn(a[0], { i: a[1], st: 'width:100%;min-height:56px;font-size:18px' })}${prim(b[0], { i: b[1], st: 'width:100%;min-height:64px;font-size:22px;border-radius:18px' })}</div>`
const BATE = ['Ele tá me batendo', 'hand'],
  TRES = 'Respire, abaixe e fique de lado. Fale baixo, e só isso.'
/* tá começando */
const s1 = passo(
  1,
  3,
  'barulho',
  'Diminua',
  'Menos barulho, menos pedido, menos gente. Se der, saia de onde vocês estão.',
  {
    ajuda: 'Ir pro quarto, usar o fone e ficar perto.',
    evite: 'Mandar parar de balançar ou de perguntar.',
  },
)
const s2 = passo(
  2,
  3,
  'dizer',
  'Atenda o pedido dele',
  'Se ele pedir ajuda ou pausa, responda na hora, mesmo que venha com grito.',
  { rot: 'O pedido do Theo', ajuda: 'Ele entrega a figura: a mão de pausa. Atenda na hora.' },
)
const s3 = passo(
  3,
  3,
  'perto',
  'Fique do lado',
  'Sem perguntar o que foi. Ofereça água e espere um pouco.',
  { pe: pe2(['Subiu mesmo assim', 'trending-up'], ['Acalmou', 'check']) },
)
/* tá em crise */
const p1 = passo(
  1,
  4,
  'escudo',
  'Deixe o lugar seguro',
  'Tire de perto o que machuca e afaste os irmãos. Se ele bate a cabeça, ponha algo macio no meio.',
  { evite: 'Segurar com força.', meio: BATE },
)
const p2 = passo(
  2,
  4,
  'luz',
  'Baixe o som e a luz',
  'Desligue a televisão. Peça pras outras pessoas saírem.',
  { ajuda: 'Ir pro quarto, usar o fone e ficar perto.', meio: BATE },
)
const p3 = passo(3, 4, 'pouca', '“Tô aqui.”', TRES, {
  ar: 1,
  ajuda: 'Abraço, só se ele vier.',
})
const p4 = passo(
  4,
  4,
  'espera',
  'Espere com ele',
  'Pode demorar. Você já tá ajudando. De vez em quando, fale outra vez: “Tô aqui.”',
  {
    evite: 'Explicar, ameaçar ou prometer alguma coisa.',
    pe: pe2(['Voltar ao começo', 'rotate-ccw'], ['Passou', 'check']),
  },
)
const bate = (w) => {
  const c = w < 500
  return passo(
    1,
    4,
    'bateu',
    'Dê um ou dois passos pra trás',
    'Saia do alcance do braço dele e fique onde ele te vê. Não é contra você. Se tem outro adulto em casa, peça pra trocar.',
    {
      evite: 'Revidar, brigar ou segurar com força.',
      pe: prim('Voltar pro passo', {
        i: 'arrow-left',
        st: `width:100%;min-height:${c ? 64 : 80}px;font-size:${c ? 20 : 28}px;border-radius:18px`,
      }),
    },
  )(w)
}
/* na rua */
const FRASE = 'Ele tá em crise. Só precisa de um espacinho, por favor.'
const r1 = passo(
  1,
  4,
  'rua',
  'Abra espaço',
  'Empurre o carrinho pro lado e tire de perto o que machuca. A compra pode esperar.',
  {
    evite: 'Explicar pra quem tá olhando.',
    meio: ['Mostrar uma frase pras pessoas', 'message-square-text'],
  },
)
const r2 = passo(
  2,
  4,
  'sair',
  'Vá pra um canto quieto',
  'Se ele consegue andar, vá com ele pra perto da porta. Se não consegue, fique do lado dele.',
  { ajuda: 'Usar o fone e ficar perto.', meio: BATE },
)
const frase = (w) => {
  const c = w < 500,
    pq = w < 380
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;min-height:${pq ? 620 : 660}px;background:#FFCB45;display:flex;flex-direction:column;gap:18px;padding:12px 20px 18px;box-sizing:border-box"><div class="row"><button type="button" class="btn btn-q" style="color:#142d53;padding:0 6px">${ix('x', 22, 2.6)}Fechar</button></div><p style="margin-top:${pq ? 26 : 46}px;font-size:${pq ? 43 : c ? 48 : w < 1000 ? 84 : 112}px;line-height:1.12;font-weight:900;letter-spacing:-.01em;color:#142d53" data-primeira>${FRASE}</p><span style="flex:1"></span>${btn('Falar em voz alta', { i: 'volume-2', st: 'width:100%;min-height:60px;font-size:19px;background:#fff' })}</div>`
}
/* travou */
const TR = { de: 'a Nina' }
const t1 = passo(
  1,
  3,
  'pouca',
  'Peça menos',
  'Pare as perguntas e deixe a tarefa pra depois. Travar também é crise, só que por dentro.',
  { ...TR, evite: '“Responde!” e “olha pra mim!”' },
)
const t2 = passo(
  2,
  3,
  'sozinho',
  '“Tô aqui fora.”',
  'Fale uma vez, baixinho, e fique por perto. Menos luz e menos som também ajudam.',
  { ...TR, ajuda: 'Porta encostada e luz apagada.' },
)
const t3 = passo(
  3,
  3,
  'espera',
  'Dê tempo',
  'De vez em quando, veja se ela tá bem, sem cobrar resposta. Se parece desmaio ou convulsão, toque em Socorro.',
  { ...TR, pe: pe2(['Voltar ao começo', 'rotate-ccw'], ['Passou', 'check']) },
)
/* ── depois ── */
const passou = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:24px" data-primeira>Passou. Respire você também.</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Ofereça água e um canto quieto. O corpo dele ainda tá voltando, então não precisa perguntar nada agora.</p></section><section class="pista"><div class="row" style="gap:12px">${des('pouca', 44)}<h3>Quando ele voltar a ser ele</h3></div><p>Pode ser em meia hora ou só amanhã. Aí tem duas frases prontas pra você.</p>${btn('Ver o que falar', { i: 'message-circle', st: 'background:#fff;justify-self:start' })}</section><section class="pista"><div class="row" style="gap:12px">${des('diario', 44)}<h3>Anotar enquanto tá fresco?</h3></div><p>Leva um minutinho, só tocando.</p><div class="pe-f">${prim('Anotar agora')}${btn('Me lembre à noite', { i: 'bell', st: 'background:#fff' })}</div></section>${quieto('Rever a aula do depois', 'circle-play')}`,
    { semPra: 1 },
  )
const fra = (d, t, x) =>
  `<section style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px;display:grid;gap:9px"><div class="row" style="gap:12px">${des(d, 44)}<b style="font-size:17px;color:var(--ink-2)">${t}</b></div><p style="font-size:21px;line-height:1.32;font-weight:800;color:var(--navy)">${x}</p>${quieto('Ouvir', 'volume-2', { st: 'justify-self:start;padding:0 4px 0 0' })}</section>`
const conversa = (w) =>
  ferramenta(
    w,
    f,
    `<section class="esc"><h3 style="font-size:22px" data-primeira>O que foi difícil?</h3>${chips(['Barulho', 'Ouviu um não', 'Hora de parar', 'Errou ou perdeu', 'Não sei'], [0])}</section>${fra('abraco', 'Primeiro, acolha', '“Tava muito barulho, né? Foi difícil pra você.”')}${fra('dizer', 'Depois, mostre outro jeito', '“Da próxima vez, me dá essa.” E mostre a figura de pausa.')}<p style="font-size:17px;line-height:1.5">Só isso já tá bom. Se ele quiser, brinquem de pedir pausa uma vez.</p><details open style="background:var(--paper);border-radius:18px;padding:14px 16px"><summary style="font-weight:800;font-size:17px;color:var(--navy);min-height:30px">E se eu gritei?</summary><p style="font-size:17px;line-height:1.5;margin-top:6px">“Eu gritei. Desculpa.” É curtinho, e ele vê que gente grande também conserta.</p></details>${prim('Pronto', { i: 'check', st: largo })}`,
    { semPra: 1 },
  )
const liga = (n, t, x, k) =>
  `<section style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px;display:grid;gap:10px"><div><h3 style="font-size:21px">${t}</h3><p style="font-size:17px;line-height:1.5;margin-top:4px">${x}</p></div>${(k === 1 ? prim : btn)(n, { i: k === 2 ? 'map-pin' : 'phone', st: 'width:100%;min-height:58px;font-size:19px' })}</section>`
const socorro = (w) =>
  ferramenta(
    w,
    f,
    `${liga('Ligar pro 192', 'SAMU', 'Se alguém se machucou feio, desmaiou, teve convulsão, tá com dificuldade pra respirar, engoliu remédio ou produto de limpeza, ou tentou tirar a própria vida. Ou se você não consegue manter todo mundo seguro.', 1)}${liga('Ligar pra vó Lúcia', 'Alguém de confiança', 'Pra ficar com os irmãos ou trocar com você um pouco.')}${liga('Ligar pro 188', 'CVV', 'Pra você conversar com alguém quando ficar pesado demais. Atende de dia e de noite, e é de graça.')}${liga('Achar um CAPS perto', 'CAPS', 'Se as crises não passam ou voltam toda semana. Não precisa de encaminhamento. Se a sua cidade não tem, vá ao posto de saúde.', 2)}<section class="pista"><h3>Marque um médico logo</h3><p>Se o comportamento mudou de repente, se parece que ele tem dor, se ele se machuca nas crises ou deixou de fazer coisas que já fazia.</p></section>`,
    { semPra: 1 },
  )
/* ── o combinado: a página que vai pros outros e a imagem que fica no celular ── */
const COMB = [
  ['subindo', 'Tá subindo quando', 'repete a pergunta ou tapa os ouvidos.'],
  ['sozinho', 'Ajuda', 'ir pro quarto, usar o fone e ficar perto.'],
  ['dizer', 'Ele pede pausa', 'entregando a figura: a mão de pausa. Atenda na hora.'],
  ['pouca', 'Diga só', '“Tô aqui.”'],
  ['naopode', 'Evite', 'abraçar de surpresa, segurar e fazer perguntas.'],
]
const comb = `<div style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px;display:grid;gap:13px;font-size:17px;line-height:1.4"><b style="font-size:20px;color:var(--navy)">Se o Theo tiver uma crise</b>${COMB.map(([d, a, b]) => `<div class="row" style="gap:12px;align-items:flex-start">${des(d, 40)}<p><b>${a}</b> ${b}</p></div>`).join('')}<div class="row" style="gap:10px;flex-wrap:wrap">${btn('Vó Lúcia', { i: 'phone' })}${btn('SAMU 192', { i: 'phone' })}</div></div>`
const combinado = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O combinado do Theo</h3></section>${comb}<section class="pista"><h3>Deixe no seu celular</h3><p>A Família precisa de internet pra abrir. A imagem com os passos abre sempre, até sem sinal.</p>${prim('Guardar como imagem', { i: 'download', st: largo })}</section>${btn('Mandar pra quem cuida dele', { i: 'share-2', st: 'width:100%' })}${quieto('Mudar alguma resposta', 'pencil')}`,
    { semPra: 1 },
  )
const mandar = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Mandar pra quem cuida do Theo</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Quem receber vê só esta página, sem entrar na sua conta.</p></section>${comb}<div class="pe-f">${prim('Compartilhar', { i: 'share-2' })}${btn('Baixar em PDF', { i: 'download' })}</div>${quieto('Parar de compartilhar', 'link-2-off')}<p class="miudo">O diário não vai junto.</p>`,
    { semPra: 1 },
  )
/** A imagem que fica na galeria do celular. Abre sem internet. */
const imagem = (w) => {
  const pq = w < 380
  return `<div class="tela cel" style="width:${w}px;min-height:${Math.round((w * 16) / 9)}px;background:#fff;display:flex;flex-direction:column;gap:${pq ? 9 : 12}px;padding:18px;box-sizing:border-box"><h2 style="font-size:${pq ? 23 : 26}px;line-height:1.12" data-primeira>Na hora da crise · Theo</h2><ol style="list-style:none;margin:0;padding:0;display:grid;gap:${pq ? 8 : 10}px">${[
    ['escudo', 'Deixe o lugar seguro', 'Tire o que machuca. Não segure com força.'],
    ['luz', 'Baixe o som e a luz', 'Ajuda ir pro quarto, usar o fone e ficar perto.'],
    ['pouca', '“Tô aqui.”', 'Respire, abaixe e fale só isso.'],
    ['espera', 'Espere com ele', 'Sem explicar, ameaçar ou prometer.'],
  ]
    .map(
      ([d, t, x], i) =>
        `<li style="display:flex;gap:12px;align-items:center;background:var(--paper);border-radius:16px;padding:10px 12px">${des(d, pq ? 48 : 54)}<span><b style="display:block;font-size:${pq ? 18 : 20}px;line-height:1.15;color:var(--navy)">${i + 1}. ${t}</b><span style="font-size:16px;line-height:1.3">${x}</span></span></li>`,
    )
    .join(
      '',
    )}</ol><div style="background:#DDF3EA;border-radius:16px;padding:10px 14px;font-size:17px;line-height:1.35"><b>Ele pede pausa</b> com a figura: a mão de pausa. Atenda na hora.</div><div style="background:#FFF1E0;border-radius:16px;padding:10px 14px;font-size:17px;line-height:1.35"><b>Se ele bater,</b> dê um ou dois passos pra trás e fique onde ele te vê.</div><span style="flex:1"></span><p style="font-size:18px;line-height:1.45;font-weight:800;color:var(--navy)">Vó Lúcia: (31) 90000-0000<br>SAMU: 192</p></div>`
}
tela(
  'HoraPrepara1C',
  'Na calma · a primeira pergunta',
  390,
  pergunta(0),
  'São seis perguntas, uma por tela, só tocando. Dá pra pular e voltar outro dia.',
)
tela(
  'HoraPrepara2C',
  'Na calma · o que ajuda',
  390,
  pergunta(1),
  'Se a família já usa o diário, a tela lembra o que ajudou mais vezes.',
)
tela(
  'HoraPrepara4C',
  'Na calma · o pedido dele',
  390,
  pergunta(3),
  'É o pedido que a família escolheu na aula 5. Aqui ele chega na avó e na escola, que também precisam atender.',
)
tela('HoraPrepara6C', 'Na calma · quem chamar', 390, pergunta(5))
tela(
  'HoraCombinadoC',
  'O combinado pronto',
  390,
  combinado,
  'Sem internet, a Família não abre. Por isso os passos também viram uma imagem, que fica no celular.',
)
tela(
  'HoraImagemC',
  'A imagem que fica no celular',
  390,
  imagem,
  'Abre na galeria de fotos, em qualquer lugar. Tem os passos, o pedido dele e os telefones.',
)
tela(
  'HoraAbreC',
  'Quando abre',
  390,
  abre,
  'A pessoa só olha pro filho e toca no que tá vendo. “Tá começando” é a entrada que pode evitar a crise.\nEm casa já vem marcado. Na rua, os passos mudam.',
)
tela(
  'HoraSobe1C',
  'Tá começando · passo 1',
  390,
  s1,
  'É o primeiro vídeo da aula 6: diminuir o barulho, o pedido e o tempo ali.\nO verde é o que a própria família marcou na calma.',
)
tela(
  'HoraSobe2C',
  'Tá começando · passo 2',
  390,
  s2,
  'O pedido da aula 5 aparece na hora em que ele mais serve.',
)
tela(
  'HoraSobe3C',
  'Tá começando · passo 3',
  390,
  s3,
  'Se subiu mesmo assim, um toque leva direto pro primeiro passo da crise. Ninguém fez errado.',
)
tela(
  'HoraP1C',
  'Tá em crise · passo 1',
  390,
  p1,
  'A tela inteira é um passo só, com letra grande. O telefone e o socorro ficam sempre no alto.',
)
tela(
  'HoraBateC',
  'Quando toca em “Ele tá me batendo”',
  390,
  bate,
  'É a orientação do segundo vídeo da aula 6: sair do alcance, continuar à vista, sem revidar.',
)
tela('HoraP2C', 'Tá em crise · passo 2', 390, p2)
tela(
  'HoraP3C',
  'Tá em crise · passo 3',
  390,
  p3,
  'O círculo cresce e diminui devagar, pro adulto respirar junto. A frase é a que a família escolheu, e é a única coisa pra falar.',
)
tela('HoraP4C', 'Tá em crise · passo 4', 390, p4)
tela(
  'HoraRua1C',
  'Na rua · passo 1',
  390,
  r1,
  'Na rua, os dois primeiros passos mudam, porque ali não tem televisão pra desligar. Os passos 3 e 4 são os mesmos de casa.',
)
tela(
  'HoraFraseC',
  'A frase pra mostrar',
  390,
  frase,
  'É a frase da Vivi, em letra enorme. A pessoa vira o celular e não precisa explicar nada.',
)
tela('HoraRua2C', 'Na rua · passo 2', 390, r2)
tela(
  'HoraTrava1C',
  'Travou · passo 1',
  390,
  t1,
  'Aqui é a Nina, de 14 anos, que fica quieta e não responde. É a crise que menos gente percebe, e o caminho dela é outro.',
)
tela('HoraTrava2C', 'Travou · passo 2', 390, t2)
tela(
  'HoraTrava3C',
  'Travou · passo 3',
  390,
  t3,
  'Se parece desmaio ou convulsão, o socorro continua a um toque.',
)
tela(
  'HoraPassouC',
  'Quando passou',
  390,
  passou,
  'Primeiro, recuperar. A conversa e o diário ficam pra quando der.',
)
tela(
  'HoraConversaC',
  'O que falar depois',
  390,
  conversa,
  'Uma frase pra acolher e uma pra mostrar outro jeito, como na aula 7. Elas mudam com o que foi difícil e com o pedido que ele usa.',
)
tela(
  'HoraSocorroC',
  'Quando pedir socorro',
  390,
  socorro,
  'Está a um toque de qualquer passo. Os números e os motivos vêm do Ministério da Saúde, como está na proposta.',
)
tela(
  'HoraMandarC',
  'Mandar pra avó, babá ou escola',
  390,
  mandar,
  'Quem cuida do filho recebe o mesmo combinado, agora com o pedido dele. O diário nunca vai junto.',
)
tela('HoraAbre', 'Quando abre, no computador', 1440, abre)
tela('HoraPrepara', 'Montar o combinado, no computador', 1440, prepara)
tela('HoraT', 'Um passo, no tablet', 768, p3)
