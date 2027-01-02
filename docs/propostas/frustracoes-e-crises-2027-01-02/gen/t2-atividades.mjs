/** As quatro atividades. Cada caso é novo: nenhum aparece nos vídeos. */
import './comum.mjs'
import { beto, caraDe, lia, luna, PED } from './arte.mjs'
import {
  aula,
  btn,
  cartao,
  cel,
  chips,
  des,
  duas,
  fala,
  filho,
  ix,
  leva,
  ops,
  prim,
  quieto,
  tag,
  tela,
  util,
} from './base.mjs'

const mini = (w, s) => (cel(w) ? s.replace('viewBox="0 0 720 405"', 'viewBox="70 0 360 405"') : s)
const C = (w) => util(w) < 620,
  lado = (w, a, b, e, d) => `<div style="${duas(C(w), e, d)}">${a}${b}</div>`
const frame = (x) => `<div class="cena">${x}</div>`,
  dias = (l, k) =>
    `<div class="dias" role="group" aria-label="Os momentos">${l.map(([a, b], i) => `<button type="button" class="${i < k ? 'ja' : i === k ? 'on' : ''}"${i === k ? ' aria-current="step"' : ''}>${a}<small>${b}</small></button>`).join('')}</div>`
const perg = (t, x) => `<section class="esc"><h3>${t}</h3>${x}</section>`,
  seta = (t) =>
    `<div class="fazer">${ix('arrow-right', 21, 2.6, 'color:var(--blue)')}<span>${t}</span></div>`
/* ── aula 2 · O que veio antes? ── */
const A2 = (w, x, o = {}) =>
  aula(
    w,
    2,
    4,
    cartao(
      'O que veio antes?',
      'A Luna empurra o prato em três dias. O motivo nem sempre é o mesmo.',
      'prato',
      'Treinar o olhar pro que aconteceu antes, em vez de ficar só na reação.',
      x,
      { semFilho: !o.fim },
    ),
    o,
  )
const SEM = [
  ['Segunda', '19h'],
  ['Quarta', '12h'],
  ['Sábado', '13h'],
]
const DIA = [
  [
    ['A Luna senta pra jantar.', { cara: 'duvida', junto: 1 }],
    ['O feijão veio por cima do arroz.', { cara: 'duvida', junto: 1 }],
    ['Ela empurra o prato.', { cara: 'brava', junto: 1, empurra: 1 }],
    ['O pai insiste, e ela chora.', { cara: 'triste', junto: 1, empurra: 1 }],
  ],
  [
    ['O prato tá do jeito de sempre.', { cara: 'alegre', pose: ['baixo', 'baixo'] }],
    ['Alguém liga o liquidificador.', { cara: 'medo', som: 1, pose: ['rosto', 'rosto'] }],
    ['Ela empurra o prato.', { cara: 'brava', som: 1, empurra: 1 }],
    ['Desligam, e ela volta a comer.', { cara: 'calma' }],
  ],
  [
    ['Ela já comeu quase tudo.', { cara: 'calma', acabou: 1, porta: 1 }],
    [
      'Olha pra porta duas vezes.',
      { cara: 'duvida', acabou: 1, porta: 1, olha: 1, pose: ['baixo', 'baixo'] },
    ],
    ['Ela empurra o prato.', { cara: 'brava', acabou: 1, porta: 1, empurra: 1 }],
    ['Sai da mesa e fica bem.', { cara: 'alegre', acabou: 1, porta: 1 }],
  ],
]
const ROT = ['Antes', 'Antes', 'O que ela fez', 'Depois'],
  tira = (d, on, abertas = 4) =>
    `<div class="tira" role="group" aria-label="A cena, do começo ao fim">${DIA[d]
      .map(([t, c], i) => {
        const ab = i < abertas || i === 2
        return `<button type="button" class="${i === on ? 'on' : ''}"${i === on ? ' aria-current="true"' : ''}><span class="q">${ab ? luna(c, t) : `<span class="tampa">${ix('play', 26, 2.4)}</span>`}</span><span><small>${ROT[i]}</small><br>${ab ? t : 'Toque pra ver'}</span></button>`
      })
      .join('')}</div>`
const MOT = [['A comida mudou.'], ['Tem barulho demais.'], ['Ela quer sair e não conseguiu dizer.']]
const a2abre = (w) =>
  A2(
    w,
    `${dias(SEM, 0)}${lado(w, frame(luna(DIA[0][2][1], 'A Luna, brava, empurra o prato de arroz e feijão')), `<div class="col" style="gap:14px"><p style="font-size:${C(w) ? 18 : 20}px;line-height:1.4;font-weight:800;color:var(--navy)">Segunda, no jantar, a Luna empurrou o prato.</p><p style="font-size:17px;line-height:1.5">Ela tem seis anos e fala poucas palavras. Ontem, comeu a mesma comida sem problema nenhum.</p>${prim('Voltar a cena', { i: 'rotate-ccw', st: C(w) ? 'width:100%' : 'justify-self:start;align-self:flex-start' })}</div>`, '1.2fr', '1fr')}${tira(0, 2, 0)}`,
  )
const a2quarta = (w) =>
  A2(
    w,
    `${dias(SEM, 1)}${lado(w, frame(luna(DIA[1][1][1], 'O liquidificador ligado, e a Luna com as mãos no rosto')), perg('O que veio logo antes e pode ter pesado?', ops(MOT, 1)), '1.2fr', '1fr')}${tira(1, 1)}<section class="pista" aria-live="polite"><h3>O barulho veio logo antes</h3><p>E olha o depois. Quando desligaram, ela voltou a comer, e a comida era a mesma. O que veio depois deixou a pista mais forte.</p>${seta('<b>Da próxima vez</b>Ligar o liquidificador antes de chamar a Luna pra mesa.')}</section>${prim('Ir pra sábado', { d: 'arrow-right', st: C(w) ? 'width:100%' : 'align-self:flex-start' })}`,
  )
const a2outra = (w) =>
  A2(
    w,
    `${dias(SEM, 1)}${lado(w, frame(luna(DIA[1][0][1], 'A Luna no almoço, com o arroz e o feijão separados')), perg('O que veio logo antes e pode ter pesado?', ops(MOT, 0)), '1.2fr', '1fr')}<section class="pista" aria-live="polite"><h3>Olha o prato de novo</h3><p>O arroz e o feijão estão separados, do jeito que ela gosta. A comida não mudou. Volte a cena e veja o que apareceu depois disso.</p></section>${tira(1, 0)}`,
  )
const a2fim = (w) =>
  A2(
    w,
    `<div><h3 style="font-size:${C(w) ? 21 : 25}px;line-height:1.2">A mesma reação, três motivos</h3><p style="margin-top:4px;font-size:17px;line-height:1.5">Se a gente olhasse só pro prato empurrado, ia fazer a mesma coisa nos três dias.</p></div><ul class="tres">${[
      [
        'Segunda',
        'A comida mudou',
        'Servir separado. Quando for diferente, mostrar antes.',
        DIA[0][1][1],
      ],
      [
        'Quarta',
        'Barulho demais',
        'Ligar o liquidificador antes de chamar pra mesa.',
        DIA[1][1][1],
      ],
      ['Sábado', 'Queria sair', 'Ensinar um jeito de mostrar que acabou.', DIA[2][1][1]],
    ]
      .map(
        ([a, b, c, d]) =>
          `<li>${mini(w, luna(d, b))}<div class="tx"><div><small style="font-size:15px;color:var(--ink-2);font-weight:800">${a}</small><h3>${b}</h3></div><p>${c}</p></div></li>`,
      )
      .join(
        '',
      )}</ul><div class="fazer" style="background:var(--star-50);padding:16px 18px">${des('dor', 50)}<span><b>E quando você volta a cena e não acha nada?</b>Pense no corpo. Dor, sono, fome e intestino preso deixam tudo mais difícil, e nem sempre ele consegue contar.</span></div>${leva('O que veio logo antes?', 'Lembre da última vez que ficou difícil e volte a cena na cabeça.', 'a mesma coisa aparece antes em outros dias.', { s: 'Uma pergunta pra fazer na próxima vez, com o Theo.' })}`,
    { fim: 1 },
  )
tela(
  'A2Abre',
  'Quando a atividade abre',
  1440,
  a2abre,
  'A pessoa vê só a reação, como acontece em casa. Pra entender, ela volta a cena quadro por quadro.\nOs quadros seguem o que a Vivi ensina no vídeo 3: o que veio antes, o que ela fez e o que veio depois.',
)
tela(
  'A2Quarta',
  'O segundo dia, com a pista achada',
  1440,
  a2quarta,
  'A reação é igual à de segunda, mas o motivo mudou. O quadro do depois também conta: desligaram, e ela voltou a comer.\nA resposta sai em uma ação pra fazer em casa.',
)
tela(
  'A2Fim',
  'O fim',
  1440,
  a2fim,
  'A atividade junta os três dias e lembra do corpo, que a Vivi ensina no mesmo vídeo.\nO fim fica na própria tela, com “Fazer de novo” lá em cima, igual às outras atividades.',
)
tela('A2C', 'Quando abre, no celular', 390, a2abre)
tela(
  'A2OutraC',
  'Quando a escolha não bate com a cena',
  390,
  a2outra,
  'Ninguém lê “errado”. A tela mostra o que a cena tem e convida a voltar. Dá pra trocar a resposta quantas vezes quiser.',
)
tela('A2FimC', 'O fim, no celular', 390, a2fim)
tela('A2T', 'No tablet', 768, a2quarta)
/* ── aula 4 · Quanto ele aguenta hoje? ── */
const A4 = (w, x, o = {}) =>
  aula(
    w,
    4,
    3,
    cartao(
      'Quanto ele aguenta hoje?',
      'Você treina uma espera com o Beto, de quatro anos.',
      'espera',
      'Acertar o tamanho da espera, que é onde o treino costuma dar errado.',
      x,
      { semFilho: !o.fim },
    ),
    o,
  )
const D4 = [
  ['Dia bom', 'dormiu bem'],
  ['Outro dia', 'dormiu mal'],
]
const como = (k) =>
  `<div class="como"><h3 style="font-size:17px">Como o Beto tá</h3><ol>${['Calmo', 'Ainda dá', 'Ficando difícil', 'Passou do ponto'].map((t, i) => `<li class="${i <= k ? `c${i + 1}` : ''}${i === k ? ' aqui' : ''}"${i === k ? ' aria-current="true"' : ''}>${t}</li>`).join('')}</ol></div>`
const seg = (l, on) =>
  `<div class="seg${l.join('').length < 32 ? ' cabe' : ''}">${l.map((t, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`
const a4abre = (w) =>
  A4(
    w,
    `${dias(D4, 0)}${lado(w, frame(beto({ cara: 'alegre' }, 'O Beto quer a bolha de sabão que tá na sua mão')), `<div class="col" style="gap:16px"><p style="font-size:17px;line-height:1.5"><b style="color:var(--navy)">O Beto quer o potinho de bolha.</b> Ontem, ele conseguiu esperar três segundos e ficou bem.</p>${perg('Quanto você vai pedir hoje?', seg(['3 segundos', '10 segundos', '1 minuto'], 0))}${perg('O que você faz enquanto ele espera?', seg(['Conto nos dedos com ele', 'Explico por que tem que esperar', 'Fico em silêncio'], 0))}</div>`, '1.1fr', '1fr')}${como(0)}${prim('Começar a espera', { i: 'play', st: C(w) ? 'width:100%' : 'align-self:flex-start' })}`,
  )
const a4demais = (w) =>
  A4(
    w,
    `${dias(D4, 0)}${lado(w, frame(beto({ cara: 'brava', sinal: 1 }, 'O Beto bravo, mexendo as mãos sem parar')), `<div class="col" style="gap:14px"><p style="font-size:17px;line-height:1.5"><b style="color:var(--navy)">Você pediu um minuto.</b> No começo, foi bem. Agora ele parou de olhar pra você e mexe as mãos sem parar.</p>${perg('E agora?', ops([['Encerro com calma e entrego o potinho.'], ['Peço só mais um pouquinho.'], ['Explico de novo por que tem que esperar.']], 0))}</div>`, '1.1fr', '1fr')}${como(2)}<section class="pista" aria-live="polite"><h3>Você parou antes de passar do ponto</h3><p>O Beto não falhou. A espera é que tava grande pra hoje. Parar aqui mostra pra ele que dá pra confiar em você.</p>${seta('<b>Da próxima vez</b>Volte pros três segundos, que ele já consegue, e cresça dali.')}</section><div class="pe-f">${prim('Tentar com 3 segundos', { i: 'rotate-ccw' })}${quieto('Ver o que as outras fazem', 'eye')}</div>`,
  )
const a4deu = (w) =>
  A4(
    w,
    `${dias(D4, 0)}${lado(w, frame(beto({ cara: 'festa', solta: 1 }, 'O Beto de braços pra cima, no meio das bolhas de sabão')), `<div class="col" style="gap:14px"><p style="font-size:17px;line-height:1.5"><b style="color:var(--navy)">Três segundos, contando nos dedos.</b> Você entregou na hora combinada.</p>${perg('O que você diz?', ops([['“Viu? Nem doeu.”'], ['“Você esperou eu contar! Agora é a sua vez.”'], ['“Muito bem.”']], 1))}</div>`, '1.1fr', '1fr')}${como(0)}<section class="pista" aria-live="polite"><h3>Ele sabe o que deu certo</h3><p>Você falou exatamente o que ele fez, na mesma hora. “Muito bem” é gostoso de ouvir, mas não conta o que ele conseguiu.</p></section>${prim('Ir pro outro dia', { d: 'arrow-right', st: C(w) ? 'width:100%' : 'align-self:flex-start' })}`,
  )
const barras = `<div style="display:grid;gap:12px">${[
  ['Dia bom', 2.5, 'Esperou 3 segundos e ficou tranquilo', '#3FAF86'],
  ['Dia bom, 1 minuto', 10, 'Ficou difícil perto dos 12 segundos', '#FF9F43'],
  ['Dormiu mal', 1.7, 'Em 2 segundos já tava difícil. Você parou', '#FF9F43'],
]
  .map(
    ([a, v, b, f]) =>
      `<div style="display:grid;gap:5px"><p style="font-size:16.500px;line-height:1.35"><b style="color:var(--navy)">${a}.</b> ${b}.</p><span style="display:block;height:16px;border-radius:8px;background:var(--line)"><i style="display:block;height:100%;width:${v * 10}%;border-radius:8px;background:${f}"></i></span></div>`,
  )
  .join('')}</div>`
const a4fim = (w) =>
  A4(
    w,
    `<div><h3 style="font-size:${C(w) ? 21 : 25}px;line-height:1.2">O mesmo Beto, dois tamanhos de espera</h3><p style="margin-top:4px;font-size:17px;line-height:1.5">O quanto ele aguenta muda com o dia. Num dia ruim, diminuir ou deixar pra amanhã também é treinar direito.</p></div>${lado(w, frame(beto({ cara: 'calma', ruim: 1 }, 'O Beto com cara de sono')), barras, '1fr', '1.1fr')}${leva('Vamos contar até três? Aí é a sua vez.', 'Entregue na hora combinada e diga o que ele conseguiu.', 'ele fica tranquilo. Só cresça quando tiver ficado fácil.', { s: 'O começo do treino, num dia bom.', antes: `<div class="col" style="gap:10px"><b style="font-size:17px">Quanto o Theo já espera sem ficar difícil?</b>${chips(['Quase nada', 'Uns segundos', 'Um minutinho'], [1])}</div>` })}`,
    { fim: 1 },
  )
tela(
  'A4Abre',
  'Quando a atividade abre',
  1440,
  a4abre,
  'A pessoa escolhe o tamanho da espera e o que faz no meio dela. Ela já sabe o que o Beto conseguiu ontem, e é dali que o treino começa.',
)
tela(
  'A4Demais',
  'Quando pede demais',
  1440,
  a4demais,
  'Os sinais aparecem no Beto antes da explosão. É aqui que a pessoa aprende a parar.\nDiminuir é sempre a boa saída. A atividade nunca ensina a insistir.',
)
tela(
  'A4Deu',
  'Quando o tamanho tá certo',
  1440,
  a4deu,
  'O elogio diz o que ele conseguiu, como a Vivi ensina no vídeo 1.',
)
tela(
  'A4Fim',
  'O fim',
  1440,
  a4fim,
  'A comparação mostra que o limite muda com o sono. O fim já entrega a primeira espera pra tentar com o filho, do tamanho que a pessoa marcou.',
)
tela('A4C', 'Quando abre, no celular', 390, a4abre)
tela('A4DemaisC', 'Quando pede demais, no celular', 390, a4demais)
tela('A4FimC', 'O fim, no celular', 390, a4fim)
tela('A4T', 'No tablet', 768, a4demais)
/* ── aula 5 · Qual pedido cabe aqui? ── */
const A5 = (w, x, o = {}) =>
  aula(
    w,
    5,
    3,
    cartao(
      'Qual pedido cabe aqui?',
      'Três crianças, cada uma com o seu jeito de se comunicar.',
      'dizer',
      'Escolher um pedido que a criança consiga fazer quando já tá nervosa.',
      x,
      { semFilho: !o.fim },
    ),
    o,
  )
const TR = [
  ['Léo', '4 anos'],
  ['Bia', '8 anos'],
  ['Tito', '11 anos'],
]
const prova = (a, b, q = 'ele') =>
  `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">${[
    ['Num dia calmo', a],
    [`Quando ${q} já tá nervos${q === 'ele' ? 'o' : 'a'}`, b],
  ]
    .map(
      ([t, [ok, x]]) =>
        `<div class="fazer" style="align-items:center">${ix(ok ? 'circle-check' : 'circle-alert', 28, 2.4, `color:${ok ? '#0A7D5C' : '#B4531A'}`)}<span><b>${t}</b>${x}</span></div>`,
    )
    .join('')}</div>`
const a5leo = (w) =>
  A5(
    w,
    `${dias(TR, 0)}${lado(w, frame(PED.leo()), `<div class="col" style="gap:16px"><p style="font-size:17px;line-height:1.5"><b style="color:var(--navy)">A tampa da massinha não abre.</b> O Léo tenta, tenta e joga o pote no chão. Ele fala poucas palavras e costuma te puxar pela mão.</p>${perg('O que ele queria conseguir?', seg(['Ajuda', 'Uma pausa', 'Parar'], 0))}</div>`, '1.1fr', '1fr')}${perg('Qual pedido você ensina?', ops([['Falar “você pode abrir pra mim, por favor?”'], ['Colocar o pote na sua mão.'], ['Falar “eu tô com raiva porque não abre”.']], 1))}<section class="pista" aria-live="polite"><h3>Esse ele consegue, mesmo nervoso</h3>${prova([1, 'Ele te entrega o pote, e você abre.'], [1, 'Ele ainda consegue. É um gesto só.'])}<p>O Léo já te puxa pela mão. O pedido novo nasce do que ele já faz, e qualquer pessoa entende.</p></section>${prim('Ir pra Bia', { d: 'arrow-right', st: C(w) ? 'width:100%' : 'align-self:flex-start' })}`,
  )
const a5bia = (w) =>
  A5(
    w,
    `${dias(TR, 1)}${lado(w, frame(PED.bia()), `<div class="col" style="gap:16px"><p style="font-size:17px;line-height:1.5"><b style="color:var(--navy)">A lição não saía, e a Bia rasgou a folha.</b> Ela fala muito bem. Só que, quando fica nervosa, as palavras somem.</p>${perg('O que ela queria conseguir?', seg(['Ajuda', 'Uma pausa', 'Parar'], 1))}</div>`, '1.1fr', '1fr')}${perg('Qual pedido você ensina?', ops([['Explicar o que tá sentindo.'], ['Mostrar um cartão escrito “pausa”.'], ['Pedir desculpa e continuar.']], 0))}<section class="pista" aria-live="polite"><h3>É comprido demais pra hora do nervoso</h3>${prova([1, 'Ela explica direitinho o que sentiu.'], [0, 'As palavras somem bem nessa hora.'], 'ela')}<p>Quem fala bem também pode precisar de um jeito mais curto. Experimente outro pedido e veja o que muda.</p></section>`,
  )
const a5fim = (w) =>
  A5(
    w,
    `<div><h3 style="font-size:${C(w) ? 21 : 25}px;line-height:1.2">O melhor pedido é o que sai na hora difícil</h3><p style="margin-top:4px;font-size:17px;line-height:1.5">Nos três, o pedido partiu do que a criança já faz. E alguém respondeu na hora.</p></div><ul class="tres">${[
      [
        'Léo',
        'Põe o pote na sua mão',
        'Queria ajuda. Um gesto só.',
        PED.leo({ entrega: 1, cara: 'calma', alt: 'O Léo entrega o pote' }),
      ],
      ['Bia', 'Mostra o cartão “pausa”', 'Queria parar um pouco. Nem precisa falar.', PED.bia2()],
      [
        'Tito',
        'Aperta “quero ir embora”',
        'Usa o aparelho de falar, que agora fica na mão dele.',
        PED.tito2(),
      ],
    ]
      .map(
        ([a, b, c, d]) =>
          `<li>${mini(w, d)}<div class="tx"><div><small style="font-size:15px;color:var(--ink-2);font-weight:800">${a}</small><h3>${b}</h3></div><p>${c}</p></div></li>`,
      )
      .join(
        '',
      )}</ul>${leva('Me dá na mão que eu te ajudo.', 'Treine numa brincadeira, num dia calmo, e ajude na mesma hora.', 'ele começa a fazer sozinho, sem você lembrar.', { s: 'O primeiro pedido pra ensinar ao Theo.', d: 'dizer', antes: `<div class="col" style="gap:12px"><b style="font-size:17px">O que ele mais precisa pedir?</b>${chips(['Ajuda', 'Pausa', 'Parar', 'Mais tempo'], [0])}<b style="font-size:17px">Como ele se comunica melhor?</b>${chips(['Falando', 'Com figura', 'Com gesto', 'Com aparelho'], [2])}<p class="miudo">Se ele já usa figura ou aparelho, continue com o mesmo, e combine o pedido novo com quem acompanha o Theo.</p></div>` })}`,
    { fim: 1 },
  )
tela(
  'A5Leo',
  'O Léo e a massinha',
  1440,
  a5leo,
  'Primeiro, o que ele queria conseguir. Depois, um pedido pra isso.\nO teste mostra o pedido em duas horas: na calma e no nervoso. É o que decide se ele serve.',
)
tela(
  'A5Bia',
  'A Bia, com um pedido comprido demais',
  1440,
  a5bia,
  'A Bia fala muito bem. O caso dela mostra que pedido curto não é só pra quem fala pouco.\nA escolha não bateu com a hora difícil, e a pessoa pode testar outra.',
)
tela(
  'A5Fim',
  'O fim',
  1440,
  a5fim,
  'Com dois toques, sai o primeiro pedido pra ensinar ao filho. O que a criança já usa continua valendo.',
)
tela('A5C', 'O Léo, no celular', 390, a5leo)
tela('A5FimC', 'O fim, no celular', 390, a5fim)
tela('A5T', 'A Bia, no tablet', 768, a5bia)
/* ── aula 6 · Treino da hora difícil ── */
const A6 = (w, x, o = {}) =>
  aula(
    w,
    6,
    5,
    cartao(
      'Treino da hora difícil',
      'Uma festa de aniversário, com a Lia, de seis anos. Você decide o que fazer.',
      'hora',
      'Ensaiar com calma o que você vai precisar fazer nervoso.',
      x,
      { semFilho: !o.fim },
    ),
    o,
  )
/** A curva da crise: cada escolha puxa a linha pra cima ou pra baixo. */
const Y = (v) => 150 - v * 1.3,
  curva = (l, o = {}) => {
    const px = (i) => (o.c ? 50 : 128) + i * (o.c ? 132 : 116),
      liga = (p) =>
        p.reduce(
          (s, v, i) =>
            i
              ? `${s}C${px(i) - 64} ${Y(p[i - 1])} ${px(i) - 64} ${Y(v)} ${px(i)} ${Y(v)}`
              : `M${px(0)} ${Y(v)}`,
          '',
        )
    return `<figure style="margin:0;border:1.500px solid var(--line-2);border-radius:18px;padding:${o.c ? '12px 10px' : '14px 18px'};display:grid;gap:6px"><figcaption style="font-weight:800;font-size:17px;color:var(--navy)">${o.t ?? 'Como a Lia tá'}</figcaption><svg viewBox="0 0 640 ${o.c ? 196 : 180}" role="img" aria-label="${o.alt}" style="display:block;width:100%;height:auto"><rect x="0" y="6" width="640" height="48" rx="12" fill="#FFE4DC"/><rect x="0" y="56" width="640" height="54" rx="12" fill="#FFF1CC"/><rect x="0" y="112" width="640" height="52" rx="12" fill="#DDF3EA"/>${[
      ['No auge', 26],
      ['Subindo', 76],
      ['Calma', 132],
    ]
      .map(
        ([t, y]) =>
          `<text x="12" y="${y}" font-family="Nunito,sans-serif" font-weight="800" font-size="${o.c ? 27 : 17}" fill="#47567a">${o.c ? '' : t}</text>`,
      )
      .join(
        '',
      )}${o.f ? `<path d="${liga(o.f)}" fill="none" stroke="#B4531A" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>` : ''}<path d="${liga(l)}" fill="none" stroke="#0B5CD6" stroke-width="${o.c ? 9 : 7}" stroke-linecap="round"/>${l.map((v, i) => `<circle cx="${px(i)}" cy="${Y(v)}" r="${i === l.length - 1 ? (o.c ? 17 : 13) : o.c ? 9 : 7}" fill="${i === l.length - 1 ? '#FFCB45' : '#fff'}" stroke="#0B5CD6" stroke-width="6"/>`).join('')}</svg>${
      o.c
        ? `<p style="display:flex;gap:6px 14px;flex-wrap:wrap;font-size:15px;font-weight:700;color:var(--ink-2)">${[
            ['#FFC7B8', 'No auge'],
            ['#FFD98A', 'Subindo'],
            ['#A9DFC9', 'Calma'],
          ]
            .map(
              ([f, t]) =>
                `<span class="row" style="gap:6px"><i style="width:14px;height:14px;border-radius:5px;background:${f}"></i>${t}</span>`,
            )
            .join('')}</p>`
        : ''
    }${o.leg ?? ''}</figure>`
  }
const mom = (k) =>
  `<div class="col" style="gap:7px"><span class="kicker">Momento ${k} de 5</span><div class="trilho">${[1, 2, 3, 4, 5].map((i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div>`
const a6 = (k, cena, tx, q, l, on, ti, re, cu, alt, pr) => (w) =>
  A6(
    w,
    `${mom(k)}${lado(w, frame(cena()), `<div class="col" style="gap:14px"><p style="font-size:17px;line-height:1.5">${tx}</p>${perg(q, ops(l, on))}</div>`, '1.1fr', '1fr')}${on == null ? '' : `<section class="pista" aria-live="polite"><h3>${ti}</h3><p>${re}</p></section>`}${curva(cu, { c: C(w), alt })}${on == null ? '' : `<div class="pe-f">${prim(pr, { d: 'arrow-right' })}${btn('Voltar e tentar outra', { i: 'undo-2' })}</div>`}`,
  )
const a6um = a6(
  1,
  () =>
    lia(
      { cara: 'duvida', anda: 1 },
      'A Lia anda de um lado pro outro na festa, perto da caixa de som',
    ),
  '<b style="color:var(--navy)">O som tá alto.</b> A Lia anda de um lado pro outro e já perguntou quatro vezes que horas vocês vão embora.',
  'O que você faz?',
  [
    ['Peço pra ela aguentar até o parabéns.'],
    ['Chamo ela pra varanda, onde tá mais quieto.'],
    ['Pergunto o que ela tem e por que não brinca.'],
  ],
  1,
  'Você ouviu antes do grito',
  'Andar sem parar e repetir a mesma pergunta já eram sinais. Com menos barulho, ela respira um pouco.',
  [16, 56, 24],
  'A linha da Lia subiu e, na varanda, começou a descer',
  'Próximo momento',
)
const a6tres = a6(
  3,
  () =>
    lia(
      { chao: 1, cara: 'brava' },
      'A Lia sentada no chão, com as mãos no rosto, perto da mesa do bolo',
    ),
  '<b style="color:var(--navy)">Na volta, um balão estourou do lado dela.</b> A Lia tá no chão e grita. A mesa do bolo fica bem perto, e as crianças vieram olhar.',
  'O que vem primeiro?',
  [
    ['Seguro os braços dela pra ela parar.'],
    ['Afasto a mesa e peço espaço pras crianças.'],
    ['Explico que foi só um balão.'],
  ],
  1,
  'Agora ela não se machuca',
  'Você cuidou do lugar antes de qualquer conversa. Mesmo quem faz tudo certo passa por isso: o balão ninguém controla.',
  [16, 56, 24, 96, 84],
  'A linha subiu até o auge com o balão e começou a descer',
  'Próximo momento',
)
const a6fala = a6(
  4,
  () =>
    lia(
      { chao: 1, cara: 'triste', som: 0 },
      'A Lia no chão, chorando mais baixo. A caixa de som tá desligada',
    ),
  '<b style="color:var(--navy)">O som já tá desligado.</b> A Lia chora mais baixo. Você se abaixou perto dela.',
  'O que você diz?',
  [
    ['“Se você parar, ganha o primeiro pedaço de bolo.”'],
    ['“Tô aqui.”'],
    ['“Já passou, vamos levantar?”'],
  ],
  null,
  '',
  '',
  [16, 56, 24, 96, 84],
  'A linha tá descendo devagar',
)
const a6fim = (w) =>
  A6(
    w,
    `<div><h3 style="font-size:${C(w) ? 21 : 25}px;line-height:1.2">A crise veio, e você ajudou ela a passar</h3><p style="margin-top:4px;font-size:17px;line-height:1.5">O balão ia estourar de qualquer jeito. O que mudou foi o quanto subiu e o tempo que levou pra voltar.</p></div>${lado(w, frame(lia({ fora: 1, chao: 1, cara: 'calma', adulto: 1 }, 'A Lia sentada no quintal, calma, com um adulto por perto')), curva([16, 24, 96, 58, 14], { c: 1, f: [16, 64, 104, 98, 82], t: 'Os dois caminhos que você tentou', alt: 'No primeiro caminho, a linha desce até a calma. No segundo, ela fica alta até o fim', leg: `<p style="display:flex;gap:6px 18px;flex-wrap:wrap;font-size:15.500px;font-weight:700"><span class="row" style="gap:7px"><i style="width:26px;height:6px;border-radius:9px;background:#0B5CD6"></i>Varanda, espaço e “tô aqui”</span><span class="row" style="gap:7px"><i style="width:26px;border-top:5px dotted #B4531A"></i>Aguentar, explicar e prometer bolo</span></p>` }), '1fr', '1.1fr')}<ul class="tres">${[
      ['barulho', 'Os sinais vieram antes', 'Ela andava sem parar e repetia a pergunta.'],
      ['macio', 'O lugar veio primeiro', 'Mesa longe, espaço e menos barulho.'],
      ['pouca', 'Duas palavras bastaram', '“Tô aqui.” A conversa ficou pra depois.'],
    ]
      .map(
        ([d, a, b]) =>
          `<li><div class="tx" style="grid-template-columns:54px minmax(0,1fr);align-items:center">${des(d, 54)}<div><h3>${a}</h3><p>${b}</p></div></div></li>`,
      )
      .join(
        '',
      )}</ul>${leva('Tô aqui.', 'Combine com quem mora com você: nessa hora, um fala e o outro cuida do lugar.', 'aparece um sinal que você ainda não tinha notado.', { s: 'A frase pra ter na ponta da língua.', d: 'hora' })}`,
    { fim: 1 },
  )
tela(
  'A6Um',
  'Os sinais aparecem',
  1440,
  a6um,
  'São cinco momentos da mesma festa: os sinais, a tia que chega pra abraçar, o balão, o que dizer e a volta.\nA linha embaixo mostra o que cada escolha faz com a Lia. Não tem ponto nem certo e errado, e dá pra voltar e tentar outra.',
)
tela(
  'A6Tres',
  'O auge',
  1440,
  a6tres,
  'O balão estoura em qualquer caminho. A atividade não promete que dá pra evitar toda crise, igual à Vivi.\nA primeira opção mostra por que não segurar. Quem toca nela vê a linha subir e lê o motivo.',
)
tela(
  'A6Fim',
  'O fim, com os dois caminhos',
  1440,
  a6fim,
  'Quem volta e tenta outro caminho vê as duas linhas juntas. É o que a pessoa leva pra vida: o jeito dela muda o tamanho da crise.',
)
tela('A6C', 'Os sinais, no celular', 390, a6um)
tela('A6FalaC', 'O que dizer, antes de escolher', 390, a6fala)
tela('A6FimC', 'O fim, no celular', 390, a6fim)
tela('A6T', 'O auge, no tablet', 768, a6tres)
