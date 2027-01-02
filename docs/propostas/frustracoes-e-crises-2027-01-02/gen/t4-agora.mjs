/** Agora e depois: quem aparece vem da ficha do filho, a família monta com três toques, e o filho vê numa tela limpa. */
import { btn, duas, FILHO, ix, prim, quieto, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'
import { alturaVe, figs, MOMENTOS, nome, quadro, ve, veDia, veEspera, veMudou } from './figuras.mjs'
import { caraRot } from './rotina.mjs'

const f = F.agora,
  P = (w) => w < 720,
  DONO = 'm2',
  NINA = ['Nina', '14 anos', '#7A4FC0'],
  BARCO = ['barquinho', 'Levar o barquinho']
const seg = (t, l, on, cabe) =>
  `<section class="esc" style="align-content:start"><h3>${t}</h3><div class="seg${cabe ? ' cabe' : ''}">${l.map((x, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${x}</button>`).join('')}</div></section>`
const largo = 'width:100%;min-height:56px;font-size:18px'
/** A ficha que já existe na Família: nome, menino ou menina e idade. */
const ficha = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Pra quem é?</h3><p style="font-size:16.500px;line-height:1.45;margin-top:3px">Com isso, os desenhos já aparecem do jeito dele.</p></section><section class="esc"><label style="font-weight:800;font-size:17px">Primeiro nome<input value="${FILHO}" readonly style="display:block;width:100%;box-sizing:border-box;min-height:56px;margin:8px 0;border:2px solid var(--line-2);border-radius:16px;padding:12px 14px;font:inherit;font-size:18px;color:var(--ink);background:#fff"></label><p class="miudo">Pode ser o apelido que vocês usam em casa.</p></section>${seg('É menino ou menina?', ['Menino', 'Menina'], 0, 1)}<section class="esc"><h3>Quantos anos ele tem?</h3><div class="row" style="gap:16px">${btn('', { i: 'minus' }).replace('<button', '<button aria-label="Diminuir idade"')}<b style="font-size:24px;color:var(--navy)">8 anos</b>${btn('', { i: 'plus' }).replace('<button', '<button aria-label="Aumentar idade"')}</div></section>${prim('Continuar', { d: 'arrow-right', st: largo })}`,
    { semPra: 1, semFilho: 1 },
  )
/** Três opções, já no menino ou na menina e na idade da ficha. */
const quem = (ks, on, pra, filho) => (w) =>
  ferramenta(
    w,
    f,
    `<section class="esc"><h3 data-primeira>Quem mais parece com ${pra}?</h3><div class="fig" style="grid-template-columns:repeat(3,minmax(0,1fr))">${ks.map((k, i) => `<button type="button" aria-pressed="${i === on}" aria-label="Opção ${i + 1}"${i === on ? ' class="on"' : ''} style="min-height:0;padding:6px;justify-items:center">${caraRot(k, w < 380 ? 74 : 88)}</button>`).join('')}</div>${quieto('Ver outras opções', 'users')}</section><section class="esc"><h3>Vai ficar assim</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${['banho', 'comer', 'musica', 'tenis'].map((d) => quadro(d, ks[on], 'border-radius:14px')).join('')}</div></section>${prim('Usar esses desenhos', { i: 'check', st: largo })}`,
    { semPra: 1, quem: filho },
  )
/** As figuras que a família escolheu, lado a lado. Tocou numa, abre a lista pra trocar. */
const posto = (l, c) =>
  `<div style="display:grid;grid-template-columns:repeat(${l.length},minmax(0,1fr));gap:${c ? 10 : 18}px">${l
    .map(
      ([t, d]) =>
        `<button type="button" aria-label="${t}: ${nome(d)}. Trocar" style="display:grid;gap:7px;align-content:start;text-align:left;border:2px solid var(--line-2);border-radius:20px;background:#fff;padding:${c ? 8 : 12}px;font:inherit;color:var(--ink);min-width:0"><span style="font-weight:900;font-size:${c ? 16 : 18}px;color:var(--ink-2)">${t}</span>${quadro(d, DONO, 'border-radius:13px')}<b style="font-size:${c ? 17 : 20}px;line-height:1.15;color:var(--navy)">${nome(d)}</b><span style="font-weight:800;font-size:15.500px;color:var(--aprender)">Trocar</span></button>`,
    )
    .join('')}</div>`
/** Uma escolha que já vem pronta. Um toque abre as outras. */
const linhaT = (t, v) =>
  `<button type="button" style="display:flex;align-items:center;gap:12px;width:100%;min-height:60px;text-align:left;border:1.500px solid var(--line-2);border-radius:16px;background:#fff;padding:9px 14px;font:inherit;color:var(--ink)"><span style="flex:1;min-width:0"><small style="display:block;font-size:15px;font-weight:700;color:var(--ink-2)">${t}</small><b style="font-size:17px;line-height:1.25;color:var(--navy)">${v}</b></span><span style="font-weight:800;font-size:15.500px;color:var(--aprender)">Trocar</span></button>`
/** A frase do adulto. Sai pronta do que foi montado. */
const diga = (t, x, ou = 1) =>
  `<section class="pista" style="gap:6px"><b style="font-size:16px;color:var(--navy)">${t}</b><p style="font-size:19px;font-weight:800;line-height:1.35;color:var(--navy)">${x}</p>${ou ? quieto('Ouvir', 'volume-2', { st: 'justify-self:start;padding:0 4px 0 0' }) : ''}</section>`
const mostrar = prim(`Mostrar pro ${FILHO}`, { i: 'play', st: largo })
/** Quando abre: os três jeitos de usar e o que a família já montou. */
const casa = (w) => {
  const c = P(w),
    jeito = (fs, t, x) =>
      `<li><button type="button" style="${c ? '' : 'display:grid;gap:12px;align-content:start;height:100%'}"><span style="display:flex;gap:4px;flex:none;width:${c ? (w < 340 ? '84px' : '104px') : '100%'}">${fs.map((d) => quadro(d, DONO, `flex:1;min-width:0;border-radius:9px;${fs.length > 1 || c ? '' : 'max-width:49%'}`)).join('')}</span><span><b style="font-size:18px">${t}</b><small>${x}</small></span></button></li>`,
    J = `<section class="esc"><h3 data-primeira>O que você quer mostrar?</h3><ul class="reg"${c ? '' : ' style="grid-template-columns:repeat(3,minmax(0,1fr));gap:16px"'}>${jeito(['blocos', 'banho'], 'A hora de parar', 'O que ele tá fazendo, quanto falta e o que vem depois.')}${jeito(['mercado', 'avo', 'casa'], 'O dia', 'Duas ou três figuras, na ordem.')}${jeito(['esperar'], 'Uma espera', 'Um treino curtinho, num dia bom.')}</ul></section>`,
    U = `<section class="esc"><h3>Usar de novo</h3><ul class="reg"${w < 1200 ? '' : ' style="grid-template-columns:repeat(3,minmax(0,1fr));gap:16px"'}>${[
      [['blocos', 'banho'], 'Blocos, depois banho', '5 minutos'],
      [['mercado', 'avo', 'casa'], 'Mercado, vó e casa', 'Sábado'],
      [['jogar', 'jantar'], 'Videogame, depois jantar', '10 minutos'],
    ]
      .map(
        ([fs, t, x]) =>
          `<li><button type="button"><span style="display:flex;gap:4px;flex:none;width:${w < 340 ? 84 : 104}px">${fs.map((d) => quadro(d, DONO, 'flex:1;min-width:0;border-radius:8px')).join('')}</span><span><b>${t}</b><small>${x}</small></span></button></li>`,
      )
      .join('')}</ul></section>`
  return ferramenta(w, f, `${J}${U}${quieto('Mudar quem aparece', 'users')}`, { semPra: c })
}
const FALA5 = '“Mais cinco minutos. Você termina a torre, e depois é o banho.”'
const monta = (w) => {
  const c = P(w),
    fig2 = posto(
      [
        ['Agora', 'blocos'],
        ['Depois', 'banho'],
      ],
      c,
    ),
    Q = seg('Quanto falta', ['2 min', '5 min', '10 min', 'Outro'], 1, 1),
    R = `<div class="col" style="gap:9px">${linhaT('Um bom ponto de parada', 'Terminar a torre')}${linhaT('Alguma coisa boa no banho', 'Levar o barquinho')}</div>`,
    D = diga('Chegue perto, abaixe e fale', FALA5)
  return ferramenta(
    w,
    f,
    c
      ? `${fig2}${Q}${mostrar}${R}${D}`
      : `<div style="${duas(0, '1.1fr', '1fr')};gap:30px"><div>${fig2}</div><div class="col" style="gap:20px">${Q}${R}${D}${mostrar}</div></div>`,
    { semPra: c },
  )
}
/** O fim da troca: a frase do que ele conseguiu, ou o que fazer se foi difícil. */
const fim = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Como foi a troca?</h3></section>${seg('', ['Ele conseguiu', 'Foi difícil'], 0, 1).replace('<h3></h3>', '')}${diga('Fale agora o que ele conseguiu', '“Você terminou a torre e foi pro banho!”')}<section class="esc"><h3>Guardar no diário?</h3><p style="font-size:17px;line-height:1.5">O dia que deu certo também conta. Ajuda a ver o que já tá funcionando com o ${FILHO}.</p></section>${prim('Anotar que deu certo', { i: 'check', st: largo })}${btn('Agora não', { st: 'width:100%' })}`,
    { semPra: 1 },
  )
const dificil = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Como foi a troca?</h3></section>${seg('', ['Ele conseguiu', 'Foi difícil'], 1, 1).replace('<h3></h3>', '')}<section class="pista"><h3>Agora</h3><p>Fique perto e fale pouco. O banho continua sendo a próxima coisa, sem sermão e sem mais dez minutos.</p></section><section class="esc"><h3>Da próxima vez, mude uma coisa só</h3><div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>Avisar mais cedo<small>Dez minutos, em vez de cinco.</small></span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Escolher outro ponto de parada<small>Um que chegue mais rápido.</small></span></button></div></section>${prim('Deixar pronto pra próxima', { i: 'check', st: largo })}${btn('Virou uma crise', { i: 'heart-pulse', st: 'width:100%' })}`,
    { semPra: 1 },
  )
/** O dia com duas ou três figuras, igual a Vivi faz na aula 3. */
const dia = (w) => {
  const c = P(w),
    fs = posto(
      [
        ['Primeiro', 'mercado'],
        ['Depois', 'avo'],
        ['No fim', 'casa'],
      ],
      c,
    ),
    D = diga('Aponte uma de cada vez e fale', '“Mercado. Vovó. Casa.”'),
    M = `<section class="pista"><h3>O plano mudou?</h3><p>Assim que você souber, troque a figura junto com ele.</p>${btn('Trocar uma figura', { i: 'refresh-cw', st: 'background:#fff;justify-self:start' })}</section>`
  return ferramenta(
    w,
    f,
    c
      ? `<section><h3 style="font-size:22px" data-primeira>O dia do ${FILHO}</h3></section>${fs}${btn('Deixar só duas', { i: 'minus', st: 'align-self:flex-start' })}${mostrar}${D}${M}`
      : `<section><h3 style="font-size:24px" data-primeira>O dia do ${FILHO}</h3></section><div style="${duas(0, '1.5fr', '1fr')};gap:30px"><div class="col" style="gap:14px">${fs}${btn('Deixar só duas', { i: 'minus', st: 'align-self:flex-start' })}</div><div class="col" style="gap:20px">${D}${mostrar}${M}</div></div>`,
    { semPra: 1 },
  )
}
const mudou = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O plano mudou</h3></section><div style="display:grid;grid-template-columns:minmax(0,1fr) 26px minmax(0,1fr);gap:8px;align-items:center">${[
      ['Sai', 'parque'],
      0,
      ['Entra', 'cabaninha'],
    ]
      .map((x) =>
        x
          ? `<button type="button" aria-label="${x[0]}: ${nome(x[1])}. Trocar" style="display:grid;gap:7px;align-content:start;height:100%;box-sizing:border-box;text-align:left;border:2px solid var(--line-2);border-radius:20px;background:#fff;padding:8px;font:inherit;min-width:0"><span style="font-weight:900;font-size:16px;color:${x[0] === 'Sai' ? '#A3311B' : '#0B6B4A'}">${x[0]}</span>${quadro(x[1], DONO, `border-radius:13px;${x[0] === 'Sai' ? 'opacity:.5' : ''}`)}<b style="font-size:17px;line-height:1.15;color:var(--navy)">${nome(x[1])}</b><span style="font-weight:800;font-size:15.500px;color:var(--aprender)">Trocar</span></button>`
          : ix('arrow-right', 26, 3, 'color:var(--navy)'),
      )
      .join(
        '',
      )}</div>${seg('Por quê?', ['Choveu', 'Fechou', 'Ficou tarde', 'Outro'], 0)}${diga('Chegue perto e fale', '“Choveu. Parquinho, não. Hoje é cabaninha. Depois tem o lanche, igualzinho.”')}<p class="miudo">Ele pode ficar triste, e tudo bem. A figura serve pra ele não ser pego de surpresa.</p>${prim(`Trocar na frente do ${FILHO}`, { i: 'play', st: largo })}`,
    { semPra: 1 },
  )
/** O treino da espera: começa do tamanho que a família marcou na atividade da aula 4. */
const espera = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Treinar uma espera</h3><p style="font-size:17px;line-height:1.5;margin-top:4px">Num dia bom, com uma coisa que ele quer e que você pode entregar na hora.</p></section><section class="esc"><h3>O que ele vai receber?</h3>${figs(['carrinhos', 'agua', '+'], 0, DONO)}</section><section class="esc"><h3>De que tamanho?</h3><p class="miudo">Na atividade da aula 4, você marcou “uns segundos”.</p><div class="row" style="gap:16px">${btn('', { i: 'minus' }).replace('<button', '<button aria-label="Diminuir a espera"')}<b style="font-size:24px;color:var(--navy)">3 segundos</b>${btn('', { i: 'plus' }).replace('<button', '<button aria-label="Aumentar a espera"')}</div></section>${diga('Mostre o carrinho e fale', '“É seu! Vamos contar até três?”')}${prim('Começar', { i: 'play', st: largo })}<p class="miudo">Dormiu mal ou o dia tá difícil? Diminua, ou deixe pra amanhã.</p>`,
    { semPra: 1 },
  )
const esperaFim = (w) =>
  ferramenta(
    w,
    f,
    `${diga('Entregue agora e fale', '“Você esperou eu contar! Agora é a sua vez.”')}<section class="esc"><h3 data-primeira>Como foi?</h3><div class="ops"><button type="button" class="op" aria-pressed="false"><i></i><span>Ficou fácil<small>Da próxima vez, 5 segundos.</small></span></button><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>Ele conseguiu<small>Continue com 3 segundos.</small></span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Ficou difícil<small>Volte pra 2. A espera é que tava grande.</small></span></button></div></section><section class="esc"><h3>As últimas esperas</h3><ul class="conta">${[
      ['Hoje', 3],
      ['Ontem', 3],
      ['Quarta', 2],
    ]
      .map(
        ([t, n]) =>
          `<li style="grid-template-columns:76px minmax(0,1fr) auto"><span>${t}</span><span class="bo" style="grid-column:auto;margin:0">${Array.from({ length: 5 }, (_, i) => `<i${i < n ? ' class="s"' : ''}></i>`).join('')}</span><em>${n} s</em></li>`,
      )
      .join('')}</ul></section>${prim('Guardar', { i: 'check', st: largo })}`,
    { semPra: 1 },
  )
/** “Outra”: todas as figuras, um momento de cada vez. */
const outra = (k, on) => (w) => {
  const c = P(w),
    [t, l] = MOMENTOS[k]
  return ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O que vem depois?</h3></section><div class="seg" role="group" aria-label="Momentos">${MOMENTOS.map(([m], i) => `<button type="button" aria-pressed="${i === k}"${i === k ? ' class="on"' : ''} style="flex:0 1 auto;min-height:46px;font-size:15.500px;padding:6px 13px">${m}</button>`).join('')}</div><section class="esc"><h3>${t}</h3>${figs([...l, '+foto'], on, DONO, c ? 0 : w < 1200 ? 4 : 5)}</section><div class="pe-f">${btn('Voltar', { i: 'arrow-left' })}${prim('Usar essa', { i: 'check' })}</div>`,
    { semPra: 1 },
  )
}
const foto = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Usar uma foto de casa</h3><p style="font-size:16.500px;line-height:1.45;margin-top:4px">Pode ajudar quando ele reconhece melhor o lugar ou o objeto de verdade.</p></section><div style="aspect-ratio:5/4;border:2.500px dashed #9FB4DE;border-radius:20px;background:var(--blue-50);display:grid;place-content:center;justify-items:center;gap:10px;color:var(--blue);font-weight:800;font-size:17px">${ix('image', 54, 1.8)}A foto aparece aqui</div><div class="pe-f">${btn('Tirar foto', { i: 'camera', st: 'flex:1' })}${btn('Escolher', { i: 'image', st: 'flex:1' })}</div><section class="esc"><label style="font-weight:800;font-size:17px">Como vocês chamam?<input placeholder="Casa da vó Lúcia" style="display:block;width:100%;box-sizing:border-box;min-height:56px;margin-top:8px;border:2px solid var(--line-2);border-radius:16px;padding:12px 14px;font:inherit;font-size:18px;background:#fff"></label></section><p class="miudo">Mostre uma coisa só, de perto e com o fundo limpo. A foto fica só na sua conta.</p>${prim('Guardar', { i: 'check', st: largo })}`,
    { semPra: 1 },
  )
const mesmo = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O jogo é neste celular?</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Quando o jogo abre, ele cobre esta tela. Escolha um jeito de o ${FILHO} continuar vendo.</p></section>${quadro('celular', DONO, 'border-radius:18px')}<div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>Deixar em outro aparelho<small>No tablet, no computador ou no celular de alguém, perto dele.</small></span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Mostrar antes de abrir o jogo<small>Ele vê o que vem depois. Você volta aqui quando faltar pouco.</small></span></button></div><div class="pista"><p><b>Pra abrir no outro aparelho,</b> entre na sua conta da Família nele. O que você montou já vai estar lá.</p></div>${prim('Continuar', { d: 'arrow-right', st: 'width:100%' })}`,
    { semPra: 1 },
  )
tela(
  'AgoraFichaC',
  'A ficha do filho',
  390,
  ficha,
  'Esta ficha já existe na Família: nome, menino ou menina e idade. Só aparece pra quem ainda não preencheu. Quem já preencheu vai direto pra próxima tela.',
)
tela(
  'AgoraQuemC',
  'Quem aparece',
  390,
  quem(['m1', 'm2', 'm3'], 1, `o ${FILHO}`),
  'Como a ficha diz que o Theo é menino e tem 8 anos, a tela já traz três meninos. A família só escolhe o mais parecido.\nAparece na primeira vez. Dá pra trocar quando quiser.',
)
tela(
  'AgoraQuemMocaC',
  'Quem aparece, com uma adolescente',
  390,
  quem(['u1', 'u2', 'u3'], 2, 'a Nina', NINA),
  'A Nina tem 14 anos. Dos 12 em diante, os desenhos mostram adolescente, com cores mais calmas.',
)
tela(
  'AgoraCasaC',
  'Quando abre',
  390,
  casa,
  'São três jeitos de usar, e cada um vem de uma aula: a hora de parar e o dia, da aula 3, e a espera, da aula 4.\nO que a família já montou volta com um toque.',
)
tela(
  'AgoraMontaC',
  'A hora de parar, no celular',
  390,
  monta,
  'Tudo já vem preenchido com a última vez, e o botão aparece sem rolar. Quem tem pressa só toca nele.\nA frase de baixo muda junto com o que a pessoa escolhe.',
)
tela(
  'AgoraOutraC',
  'Quando toca em “Trocar”',
  390,
  outra(0, 2),
  'As 62 figuras ficam separadas em nove momentos. Assim a pessoa acha rápido, sem rolar tudo.',
)
tela(
  'AgoraFotoC',
  'Usar uma foto de casa',
  390,
  foto,
  'Pra quando a figura não basta: o sofá da avó, o prato dele, a escola de verdade.',
)
tela(
  'AgoraVeC',
  'O que o filho vê',
  390,
  (w) => ve(w, alturaVe(w), 'blocos', 'banho', 64, { leva: BARCO }),
  'Essa é a tela da criança. Não tem menu, som nem número correndo. A cor embaixo vai diminuindo até acabar.\nPra sair, o adulto segura o botão. Assim um toque sem querer não fecha.',
)
tela(
  'AgoraPoucoC',
  'Quando falta pouco',
  390,
  (w) =>
    ve(w, alturaVe(w), 'blocos', 'banho', 15, {
      t: 'Falta pouco',
      pouco: 'Terminar a torre',
      leva: BARCO,
    }),
  'A tela inteira muda de cor, devagar e sem som. Embaixo da figura aparece o ponto de parada. É a hora de o adulto chegar perto.',
)
tela(
  'AgoraTrocaC',
  'Quando a cor acaba',
  390,
  (w) => ve(w, alturaVe(w), 'banho', 'pijama', null, { leva: BARCO }),
  'O que era depois vira agora, quando o tempo acaba ou quando alguém toca em “Terminei”. A criança vê que a mudança chegou, do jeito que foi combinado.',
)
tela(
  'AgoraFimC',
  'Depois da troca, quando ele conseguiu',
  390,
  fim,
  'A frase já vem pronta e diz exatamente o que ele conseguiu, como a Vivi ensina na aula 4.\nUm toque guarda no diário o dia que deu certo.',
)
tela(
  'AgoraDificilC',
  'Depois da troca, quando foi difícil',
  390,
  dificil,
  'É o que a Vivi fala na aula 3: ficar perto, falar pouco e mudar um pedacinho só. A mudança já fica pronta pra amanhã.',
)
tela(
  'AgoraDiaC',
  'Montar o dia',
  390,
  dia,
  'Duas ou três figuras, igual a Vivi faz com o Bento. A tela não deixa encher demais.',
)
tela(
  'AgoraDiaVeC',
  'O dia, no começo',
  390,
  (w) => veDia(w, alturaVe(w), ['mercado', 'avo', 'casa'], 0),
  'O filho vê o dia inteiro e sabe onde ele termina.',
)
tela(
  'AgoraDiaVe2C',
  'Quando o mercado acabou',
  390,
  (w) => veDia(w, alturaVe(w), ['mercado', 'avo', 'casa'], 1),
  'Os dois tocam em “Pronto” juntos. O mercado fica marcado, e a casa da vó passa a ser agora.',
)
tela(
  'AgoraMudouC',
  'Quando o plano muda',
  390,
  mudou,
  'É a troca da aula 3: o que sai, o que entra no lugar e o que continua igual.',
)
tela(
  'AgoraMudouVeC',
  'O que o filho vê na mudança',
  390,
  (w) => veMudou(w, alturaVe(w), 'parque', 'cabaninha', 'lanche'),
  'O parquinho aparece riscado na frente dele, e a cabaninha entra no lugar. O lanche continua, pra ele ver que o dia não virou outro.',
)
tela(
  'AgoraEsperaC',
  'Treinar uma espera',
  390,
  espera,
  'Começa do tamanho que a família marcou na atividade da aula 4. Ninguém precisa adivinhar.',
)
tela(
  'AgoraEsperaVeC',
  'O que o filho vê na espera',
  390,
  (w) => veEspera(w, alturaVe(w), 'carrinhos', 3, 2),
  'Ele vê o que vem e quanto falta. Cada bola enche num segundo, e dá pra contar junto nos dedos.\nSe começar a ficar difícil, um toque para e entrega.',
)
tela(
  'AgoraEsperaFimC',
  'Depois da espera',
  390,
  esperaFim,
  'A resposta escolhe o tamanho da próxima: cresce, continua ou diminui. A ferramenta nunca manda insistir.',
)
tela(
  'AgoraVeMocaC',
  'O que a Nina vê',
  390,
  (w) => ve(w, alturaVe(w), 'celular', 'licao', 40, { quem: 'u3' }),
  'É a mesma tela, com adolescente nos desenhos. Nada aqui parece de criança pequena.',
)
tela(
  'AgoraVeT',
  'O que o filho vê, no tablet deitado',
  1024,
  (w) => ve(w, w === 1024 ? 700 : alturaVe(w), 'blocos', 'banho', 64, { leva: BARCO }),
  'No tablet, dá pra entender de longe, com ele apoiado na estante.',
)
tela('AgoraDiaVeT', 'O dia, no tablet deitado', 1024, (w) =>
  veDia(w, w === 1024 ? 700 : alturaVe(w), ['mercado', 'avo', 'casa'], 1),
)
tela(
  'AgoraMesmoC',
  'Quando o jogo é no mesmo celular',
  390,
  mesmo,
  'O jogo cobre a tela, e não dá pra mostrar as duas coisas juntas. Por isso ela pergunta antes e oferece duas saídas que funcionam.',
)
tela('AgoraCasa', 'Quando abre, no computador', 1440, casa)
tela('Agora', 'A hora de parar, no computador', 1440, monta)
tela('AgoraDia', 'Montar o dia, no computador', 1440, dia)
tela('AgoraOutra', 'Quando toca em “Trocar”, no computador', 1440, outra(2, 5))
