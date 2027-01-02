/** Na hora da crise: a família prepara na calma e, na hora, vê um passo de cada vez. */
import { btn, chips, des, duas, ix, prim, quieto, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'

const f = F.hora,
  P = (w) => w < 720
const bloco = (d, t, s, l, on) =>
  `<section class="esc" style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px"><div class="row" style="gap:12px">${des(d, 46)}<div><h3>${t}</h3>${s ? `<p class="miudo">${s}</p>` : ''}</div></div>${chips(l, on)}</section>`
const prepara = (w) => {
  const c = P(w),
    x = [
      bloco(
        'grito',
        'Como você percebe que tá subindo?',
        '',
        [
          'Anda de um lado pro outro',
          'Repete a pergunta',
          'Tapa os ouvidos',
          'Balança o corpo',
          'Fica parado demais',
          'Outro',
        ],
        [1, 2],
      ),
      bloco(
        'sozinho',
        'O que costuma ajudar?',
        'O diário mostrou: lugar quieto, em 4 de 6.',
        ['Ir pro quarto', 'Fone', 'Ficar perto, sem falar', 'Apertar a almofada', 'Água', 'Outro'],
        [0, 1, 2],
      ),
      bloco(
        'abraco',
        'E abraço?',
        'Descubra num dia calmo. Pergunte ou ofereça, e veja o que ele responde.',
        ['Ele gosta', 'Só se ele pedir', 'Melhor não'],
        [1],
      ),
      bloco(
        'pouca',
        'O que você vai falar?',
        'Uma frase só, sempre a mesma.',
        ['“Tô aqui.”', '“Você tá seguro.”', '“Vou esperar com você.”', 'Outra'],
        [0],
      ),
      bloco(
        'telefone2',
        'Quem você chama, se precisar?',
        '',
        ['Vó Lúcia', 'Júlio', 'Acrescentar'],
        [0],
      ),
    ]
  return ferramenta(
    w,
    f,
    `<p style="font-size:17px;line-height:1.5">Responda num momento tranquilo. Você pode mudar quando quiser, e pode deixar alguma em branco.</p>${c ? x.join('') : `<div style="${duas(0, '1fr', '1fr')}"><div class="col" style="gap:16px">${x[0]}${x[1]}</div><div class="col" style="gap:16px">${x[2]}${x[3]}${x[4]}</div></div>`}<div class="pe-f">${prim('Guardar', { i: 'check' })}${btn('Ver como fica', { i: 'eye' })}</div>`,
  )
}
const abre = (w) =>
  ferramenta(
    w,
    f,
    `<button type="button" data-primeira class="btn btn-p" style="width:100%;min-height:118px;border-radius:22px;font-size:25px;line-height:1.2;white-space:normal;padding:16px 20px;gap:16px">${ix('heart-pulse', 42, 2.3)}<span style="text-align:left">Tá acontecendo agora</span></button>${btn('Precisa de socorro?', { i: 'phone', st: 'width:100%;min-height:56px;font-size:17px' })}<section class="esc" style="margin-top:4px"><h3>Na calma</h3><ul class="reg">${[
      ['hora', 'O combinado do Theo', 'Fone, quarto e “tô aqui”'],
      ['abraco', 'Mandar pra quem cuida dele', 'Avó, babá ou escola'],
      ['diario', 'Anotar uma crise', 'Abre o diário'],
    ]
      .map(
        ([d, a, b]) =>
          `<li><button type="button">${des(d, 44)}<span><b>${a}</b><small>${b}</small></span>${ix('chevron-right', 20, 2.4, 'color:var(--ink-2)')}</button></li>`,
      )
      .join('')}</ul></section>`,
    { semPra: 1 },
  )
/** Na crise: a tela inteira é um passo. Letra grande e dois botões. */
const passo =
  (k, d, t, tx, theo, evite, o = {}) =>
  (w) => {
    const c = w < 500,
      pq = w < 380
    return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;min-height:${c ? 760 : 940}px;background:#fff;display:flex;flex-direction:column;gap:${c ? 16 : 24}px;padding:${c ? '14px 18px 18px' : '30px 60px 36px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><button type="button" class="btn btn-q">${ix('x', 21, 2.6)}Fechar</button><button type="button" class="btn btn-s" style="color:#A3311B;border-color:#F0B4A6">${ix('phone', 18, 2.4)}Socorro</button></div><div class="trilho" role="img" aria-label="Passo ${k} de 4">${[1, 2, 3, 4].map((i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div><div style="display:grid;gap:${c ? 10 : 18}px;justify-items:start">${des(d, c ? 84 : 130)}<h2 style="font-size:${pq ? 31 : c ? 35 : 56}px;line-height:1.08;letter-spacing:-.01em" data-primeira>${t}</h2><p style="font-size:${c ? 20 : 27}px;line-height:1.4;font-weight:700;color:var(--ink)">${tx}</p></div>${theo ? `<div style="background:#DDF3EA;border-radius:20px;padding:${c ? '15px 17px' : '22px 26px'};font-size:${c ? 20 : 26}px;line-height:1.35"><b style="display:block;font-size:${c ? 16 : 20}px;color:#0B5B40">Com o Theo, ajuda</b><span style="font-weight:800">${theo}</span></div>` : ''}${evite ? `<div style="background:#FFF1E0;border-radius:20px;padding:${c ? '15px 17px' : '22px 26px'};font-size:${c ? 20 : 26}px;line-height:1.35"><b style="display:block;font-size:${c ? 16 : 20}px;color:#8A4300">Evite</b><span style="font-weight:800">${evite}</span></div>` : ''}<span style="flex:1"></span>${o.pe ?? `${k > 1 ? btn('Passo anterior', { i: 'arrow-left', st: 'width:100%' }) : ''}${prim('Próximo', { d: 'arrow-right', st: `width:100%;min-height:${c ? 64 : 80}px;font-size:${c ? 22 : 28}px;border-radius:18px` })}`}</div>`
  }
const p1 = passo(
  1,
  'escudo',
  'Deixe o lugar seguro',
  'Tire de perto o que machuca e afaste os irmãos. Se ele bate a cabeça, ponha algo macio no meio.',
  '',
  'Segurar com força.',
)
const p2 = passo(
  2,
  'barulho',
  'Baixe o som e a luz',
  'Desligue a televisão. Peça pras outras pessoas saírem.',
  'Ir pro quarto e usar o fone.',
  '',
)
const p3 = passo(
  3,
  'pouca',
  '“Tô aqui.”',
  'Respire devagar. Fale baixo, e só isso.',
  'Ficar perto, sem falar.',
  'Abraçar de surpresa.',
)
const p4 = passo(
  4,
  'espera',
  'Espere com ele',
  'Pode demorar. Você já tá ajudando. A conversa fica pra depois.',
  '',
  '',
  {
    pe: `${btn('Voltar ao começo', { i: 'rotate-ccw', st: 'width:100%' })}${prim('Passou', { i: 'check', st: 'width:100%;min-height:64px;font-size:22px;border-radius:18px' })}`,
  },
)
const passou = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:24px" data-primeira>Passou. Respire você também.</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Ofereça água e um canto quieto. Ele ainda tá se recuperando, então não precisa perguntar nada agora.</p></section><section class="pista"><div class="row" style="gap:12px">${des('diario', 44)}<h3>Anotar enquanto tá fresco?</h3></div><p>São três passos, só tocando. Dá pra fazer mais tarde também.</p><div class="pe-f">${prim('Anotar agora')}${btn('Me lembre à noite', { i: 'bell' })}</div></section>${quieto('Rever a aula do depois', 'circle-play')}`,
    { semPra: 1 },
  )
const liga = (n, t, x, k) =>
  `<section style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px;display:grid;gap:10px"><div><h3 style="font-size:21px">${t}</h3><p style="font-size:17px;line-height:1.5;margin-top:4px">${x}</p></div>${(k ? prim : btn)(n, { i: k === 2 ? 'map-pin' : 'phone', st: 'width:100%;min-height:58px;font-size:19px' })}</section>`
const socorro = (w) =>
  ferramenta(
    w,
    f,
    `${liga('Ligar pro 192', 'SAMU', 'Se alguém corre risco, se machucou feio, desmaiou, teve convulsão, tá com dificuldade pra respirar ou tentou se matar. Ou se você não consegue manter todo mundo em segurança.', 1)}${liga('Achar um CAPS perto', 'CAPS', 'Pra uma crise que não passa ou que volta muito. Não precisa de encaminhamento. Se a sua cidade tem CAPS infantil, comece por ele. Se não tem, vá ao posto de saúde.')}${liga('Ligar pro 188', 'CVV', 'Pra você conversar com alguém quando tiver pesado demais. Funciona 24 horas e é de graça.')}<section class="pista"><h3>Marque um médico logo</h3><p>Se o comportamento mudou de repente, se parece que ele tem dor, se ele bate a cabeça com frequência ou deixou de fazer coisas que já fazia.</p></section>`,
    { semPra: 1 },
  )
const mandar = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Mandar o combinado do Theo</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Quem receber vê só esta página, sem entrar na sua conta.</p></section><div style="border:1.500px solid var(--line-2);border-radius:18px;padding:16px;display:grid;gap:12px;font-size:17px;line-height:1.45"><b style="font-size:19px;color:var(--navy)">Se o Theo tiver uma crise</b>${[
      ['Repare se', 'ele repete a pergunta ou tapa os ouvidos.'],
      ['Ajuda', 'ir pro quarto, usar o fone e ficar perto sem falar.'],
      ['Evite', 'abraçar de surpresa e fazer perguntas.'],
      ['Diga só', '“Tô aqui.”'],
      ['Se precisar', 'ligue pra vó Lúcia.'],
    ]
      .map(([a, b]) => `<p><b>${a}</b> ${b}</p>`)
      .join(
        '',
      )}</div><div class="pe-f">${prim('Compartilhar', { i: 'share-2' })}${btn('Baixar em PDF', { i: 'download' })}</div>${quieto('Parar de compartilhar', 'link-2-off')}<p class="miudo">O diário não vai junto.</p>`,
    { semPra: 1 },
  )
tela(
  'HoraPreparaC',
  'Na calma · montar o combinado',
  390,
  prepara,
  'A pessoa só toca. Nada aqui é obrigatório.\nSe ela já usa o diário, a tela lembra o que ajudou mais vezes.',
)
tela(
  'HoraAbreC',
  'Quando abre',
  390,
  abre,
  'O botão grande vem primeiro, porque quem abre numa crise não procura nada.',
)
tela(
  'HoraP1C',
  'Passo 1',
  390,
  p1,
  'Na crise, a tela inteira é um passo só. Letra grande e um botão pra seguir, sempre no mesmo lugar. “Socorro” fica sempre à vista.',
)
tela('HoraP2C', 'Passo 2', 390, p2, 'O verde é o que a própria família marcou na calma.')
tela(
  'HoraP3C',
  'Passo 3',
  390,
  p3,
  'A frase é a que a família escolheu. É a única coisa pra falar.',
)
tela('HoraP4C', 'Passo 4', 390, p4)
tela(
  'HoraPassouC',
  'Quando passou',
  390,
  passou,
  'O diário só entra depois, e a pessoa pode deixar pra noite.',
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
  'Quem cuida do filho recebe o mesmo combinado. O diário nunca vai junto.',
)
tela('HoraPrepara', 'Montar o combinado, no computador', 1440, prepara)
tela('HoraT', 'Um passo, no tablet', 768, p2)
