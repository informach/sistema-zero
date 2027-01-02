/** Diário das crises: quatro passos de toque, o que se repete e um ajuste acompanhado até o fim. */
import { btn, cel, des, duas, ix, prim, quieto, tag, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'

const f = F.diario,
  P = (w) => w < 720
const fig = (l, on = []) =>
  `<div class="fig">${l.map(([d, t], i) => `<button type="button" aria-pressed="${on.includes(i)}"${on.includes(i) ? ' class="on"' : ''}>${des(d, 52)}${t}</button>`).join('')}</div>`
const CORPO = [
  ['certo', 'Tava bem'],
  ['sono', 'Dormiu mal'],
  ['prato', 'Com fome'],
  ['dor', 'Com dor'],
  ['mudou', 'Dia diferente'],
  ['cansado', 'Cansado'],
]
const ANTES = [
  ['barulho', 'Barulho'],
  ['parar', 'Hora de parar'],
  ['mudou', 'Mudança de planos'],
  ['espera', 'Espera'],
  ['naopode', 'Ouviu um não'],
  ['tarefa', 'Tarefa difícil'],
  ['errou', 'Errou ou perdeu'],
  ['dizer', 'Não conseguiu dizer'],
  ['cheio', 'Muita gente'],
  ['luz', 'Luz ou cheiro'],
]
const FEZ = [
  ['grito', 'Gritou ou chorou'],
  ['chao', 'Foi pro chão'],
  ['ouvido', 'Tapou os ouvidos'],
  ['bateu', 'Bateu ou jogou'],
  ['fugiu', 'Saiu correndo'],
  ['travou', 'Travou e ficou quieto'],
  ['dor', 'Se machucou'],
]
const DEPOIS = [
  ['sair', 'Saiu do lugar'],
  ['acabou', 'A tarefa acabou'],
  ['ganhou', 'Ganhou o que queria'],
  ['perto', 'Alguém chegou perto'],
  ['sozinho', 'Ficou sozinho'],
  ['igual', 'Nada mudou'],
]
const AJUDA = [
  ['sozinho', 'Lugar quieto'],
  ['pouca', 'Falar pouco'],
  ['barulho', 'Desligar o som'],
  ['abraco', 'Colo ou abraço'],
  ['fonegrande', 'Fone'],
  ['espera', 'Dar tempo'],
]
const CERTO = [
  ['dizer', 'Pediu do jeito dele'],
  ['espera', 'Esperou'],
  ['parar', 'Parou na hora combinada'],
  ['mudou', 'Aceitou a mudança'],
  ['errou', 'Errou e voltou'],
  ['outra', 'Outra coisa'],
]
const largo = 'width:100%;min-height:56px;font-size:18px'
const trilho = (k) =>
  `<div class="col" style="gap:7px"><span class="kicker">Passo ${k} de 4</span><div class="trilho">${[1, 2, 3, 4].map((i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div>`
const quando = `<button type="button" class="btn btn-s" style="justify-content:flex-start;white-space:normal;text-align:left;line-height:1.25;width:100%">${ix('clock', 19, 2.3)}<span style="flex:1">Hoje, 18h, em casa</span><span style="color:var(--aprender)">Trocar</span></button>`
const pe = (t, volta = 1) =>
  `<div class="pe-f">${volta ? btn('Voltar', { i: 'arrow-left' }) : ''}${prim(t, { d: 'arrow-right' })}</div>`
const sub = (t) =>
  `<p style="font-size:16.500px;line-height:1.45;color:var(--ink-2);margin-top:3px">${t}</p>`
const seg = (l, on) =>
  `<div class="seg cabe">${l.map((t, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`
const passo = (w, k, x) => ferramenta(w, f, `${trilho(k)}${x}`, { semPra: 1 })
const corpo = (w) =>
  passo(
    w,
    1,
    `${quando}<section><h3 data-primeira>Como o Theo tava hoje?</h3>${sub('O corpo vem primeiro. Pode marcar mais de um.')}</section>${fig(CORPO, [1])}${pe('Continuar', 0)}`,
  )
const antes = (w) =>
  passo(
    w,
    2,
    `<section><h3 data-primeira>O que aconteceu logo antes?</h3>${sub('Pode marcar mais de um.')}</section>${fig(ANTES, [0, 1])}${pe('Continuar')}`,
  )
const fez = (w) =>
  passo(
    w,
    3,
    `<section><h3 data-primeira>O que ele fez?</h3>${sub('Marque só o que dava pra ver, como numa filmagem.')}</section>${fig(FEZ, [1, 2])}<section class="esc"><h3>Quanto durou, mais ou menos?</h3>${seg(['Até 5 min', '5 a 20 min', 'Mais de 20'], 1)}</section>${pe('Continuar')}`,
  )
const ajudou = (w) =>
  passo(
    w,
    4,
    `<section><h3 data-primeira>O que veio logo depois?</h3>${sub('Não é certo nem errado. É só o que aconteceu.')}</section>${fig(DEPOIS, [0])}<section><h3>O que ajudou?</h3></section>${fig(AJUDA, [0, 1])}${btn('Escrever mais alguma coisa', { i: 'pencil', st: 'width:100%' })}${pe('Guardar')}`,
  )
const anotado = (t) =>
  `<section style="display:grid;gap:10px;justify-items:start"><span class="row" style="gap:10px;color:#0B6B4A;font-weight:900;font-size:22px" data-primeira>${ix('circle-check', 30, 2.6)}Anotado</span><p style="font-size:17px;line-height:1.5">${t}</p></section>`
const pronto = (w) =>
  ferramenta(
    w,
    f,
    `${anotado('Hoje, às 18h: dormiu mal, barulho e hora de parar. Ele saiu do lugar. Ajudou ficar num lugar quieto e falar pouco.')}<section class="pista"><div class="row" style="gap:12px">${des('hora', 46)}<h3>Lugar quieto ajudou de novo</h3></div><p>Já são quatro vezes. Quer deixar isso marcado no “Na hora da crise” do Theo?</p><div class="pe-f">${prim('Marcar lá', { i: 'check' })}${btn('Agora não', { st: 'background:#fff' })}</div></section>${btn('Ver o diário', { d: 'arrow-right', st: 'width:100%' })}`,
    { semPra: 1 },
  )
const dor = (w) =>
  ferramenta(
    w,
    f,
    `${anotado('Hoje, às 7h: com dor e errou ou perdeu. Ajudou o colo.')}<section style="background:#FFF1E0;border-radius:18px;padding:16px;display:grid;gap:10px"><div class="row" style="gap:12px">${des('dor', 48)}<h3>Dor apareceu duas vezes</h3></div><p style="font-size:17px;line-height:1.5">Vale marcar uma consulta. Dente, ouvido, barriga e intestino preso incomodam muito, e nem sempre ele consegue contar.</p><p style="font-size:17px;line-height:1.5"><b>Se ele se machucou feio,</b> vá agora pro pronto-socorro ou ligue pro 192.</p></section>${prim('Montar um resumo pro médico', { i: 'share-2', st: largo })}${btn('Me lembre amanhã', { i: 'bell', st: 'width:100%' })}`,
    { semPra: 1 },
  )
/** O dia que deu certo: um toque, e pronto. */
const certo = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O que deu certo hoje?</h3>${sub('Um toque já guarda. Pequeno também conta.')}</section>${fig(CERTO, [0])}<section class="pista" style="gap:6px"><b style="font-size:16px;color:var(--navy)">Fale pra ele o que você viu</b><p style="font-size:19px;font-weight:800;line-height:1.35;color:var(--navy)">“Você me deu a figura, e eu entendi!”</p></section>${prim('Guardar', { i: 'check', st: largo })}`,
    { semPra: 1 },
  )
const conta = (l, n, v) =>
  `<ul class="conta${v ? ' v' : ''}">${l.map(([d, t, k]) => `<li>${des(d, 42)}<span>${t}</span><em>${k} de ${n}</em><span class="bo" role="img" aria-label="${k} de ${n}">${Array.from({ length: n }, (_, i) => `<i${i < k ? ' class="s"' : ''}></i>`).join('')}</span></li>`).join('')}</ul>`
const REG = [
  ['barulho', 'Hoje, 18h · em casa', 'Barulho e hora de parar'],
  ['certo', 'Ontem · deu certo', 'Pediu do jeito dele'],
  ['mudou', 'Quarta, 7h · em casa', 'Mudança de planos'],
  ['barulho', 'Domingo, 13h · casa da avó', 'Barulho e muita gente'],
]
const regs = (n = 3) =>
  `<section class="esc"><h3>Últimos registros</h3><ul class="reg">${REG.slice(0, n)
    .map(
      ([d, a, b]) =>
        `<li><button type="button">${des(d, 44)}<span><b>${b}</b><small>${a}</small></span>${ix('chevron-right', 20, 2.4, 'color:var(--ink-2)')}</button></li>`,
    )
    .join('')}</ul></section>`
const dois = (c) =>
  c
    ? `<div style="display:grid;gap:9px">${prim('Anotar uma crise', { i: 'plus', st: largo })}${btn('Anotar o que deu certo', { i: 'star', st: 'width:100%;min-height:52px;font-size:17px' })}</div>`
    : `<div class="pe-f">${prim('Anotar uma crise', { i: 'plus' })}${btn('Anotar o que deu certo', { i: 'star' })}${btn('Montar um resumo pra equipe', { i: 'share-2' })}</div>`
const chama = `<section class="pista"><h3>Já dá pra escolher um ajuste</h3><p>O barulho apareceu antes em quatro das seis crises. Que tal mexer numa coisa só, por duas semanas?</p>${prim('Escolher um ajuste', { d: 'arrow-right', st: 'justify-self:start' })}</section>`
const diario = (w) => {
  const c = P(w),
    A = `<section class="esc"><h3>O que mais apareceu antes</h3>${conta(
      [
        ['barulho', 'Barulho', 4],
        ['sono', 'Dormiu mal', 3],
        ['parar', 'Hora de parar', 2],
      ],
      6,
    )}</section>`,
    D = `<section class="esc"><h3>O que mais veio depois</h3>${conta([['sair', 'Saiu do lugar', 4]], 6)}</section>`,
    B = `<section class="esc"><h3>O que mais ajudou</h3>${conta(
      [
        ['sozinho', 'Lugar quieto', 4],
        ['pouca', 'Falar pouco', 3],
      ],
      6,
      1,
    )}</section>`,
    G = `<section style="background:#DDF3EA;border-radius:18px;padding:14px 16px;display:flex;gap:14px;align-items:center">${des('certo', 54)}<p style="font-size:17px;line-height:1.4"><b style="display:block;font-size:19px;color:#0B5B40">Deu certo 5 vezes</b>Ele pediu do jeito dele 3 vezes e esperou 2.</p></section>`,
    n = `<p class="miudo">São seis crises em duas semanas. Aqui aparece o que se repete. A causa, quem ajuda a descobrir é a equipe que acompanha o Theo.</p>`
  return ferramenta(
    w,
    f,
    c
      ? `${dois(1)}${A}${chama}${D}${B}${G}${n}${regs()}${btn('Montar um resumo pra equipe', { i: 'share-2', st: 'width:100%' })}`
      : `${dois(0)}<div style="${duas(0, '1.1fr', '1fr')};gap:28px"><div class="col" style="gap:22px">${A}${D}${B}${n}</div><div class="col" style="gap:22px">${chama}${G}${regs()}</div></div>`,
    { semPra: c },
  )
}
const pouco = (w) =>
  ferramenta(
    w,
    f,
    `${dois(1)}<section class="pista"><h3>Ainda é cedo pra ver o que se repete</h3><p>Você tem dois registros. Depois de umas duas semanas, este espaço mostra o que mais apareceu antes e o que mais ajudou.</p></section>${regs(2)}`,
    { semPra: 1 },
  )
/* ── um ajuste só, acompanhado até o fim ── */
const opcaoA = (d, t, x, on, abre) =>
  `<button type="button" class="op${on ? ' on' : ''}" aria-pressed="${!!on}"><i>${on ? ix('check', 15, 3.4) : ''}</i><span><span class="row" style="gap:8px;font-size:15.500px;font-weight:800;color:var(--ink-2)">${des(d, 30)}${x}</span>${t}${abre ? `<small>Usa o “${abre}”.</small>` : ''}</span></button>`
const ajuste = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Qual ajuste vocês vão testar?</h3>${sub('Um só, por duas semanas. Assim dá pra ver se ajudou.')}</section><div class="ops">${opcaoA('barulho', 'Desligar a televisão antes de chamar pro jantar ou pro banho', 'Barulho, 4 de 6', 1)}${opcaoA('sono', 'Nos dias de sono ruim, pedir menos e deixar o treino pra depois', 'Dormiu mal, 3 de 6')}${opcaoA('parar', 'Mostrar quanto falta antes de parar', 'Hora de parar, 2 de 6', 0, 'Agora e depois')}<button type="button" class="op" aria-pressed="false"><i></i><span>Escrever outro</span></button></div><button type="button" role="checkbox" aria-checked="true" style="display:flex;align-items:center;gap:12px;min-height:48px;border:0;background:none;padding:0;text-align:left;font:inherit;font-size:17px;font-weight:700;color:var(--ink)"><i style="display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--blue);color:#fff;flex:none">${ix('check', 17, 3.4)}</i>Me lembrar por e-mail em duas semanas</button>${prim('Começar hoje', { i: 'check', st: largo })}`,
    { semPra: 1 },
  )
const testando = (w) => {
  const c = P(w)
  return ferramenta(
    w,
    f,
    `${dois(c)}<section class="pista"><span class="kicker">Testando · dia 9 de 14</span><h3>Desligar a televisão antes de chamar</h3><div class="trilho" role="img" aria-label="Dia 9 de 14">${Array.from({ length: 14 }, (_, i) => `<i${i < 9 ? ' class="f"' : ''}></i>`).join('')}</div><p>Hoje deu pra fazer?</p>${seg(['Deu', 'Não deu', 'Nem precisou'], 0)}<p class="miudo">Não deu? Tudo bem. Amanhã vocês tentam de novo.</p></section>${regs(2)}`,
    { semPra: 1 },
  )
}
/** Antes e durante o ajuste, com os mesmos quadradinhos. */
const comp = (t, a, b, n) =>
  `<section class="esc"><h3>${t}</h3><ul class="conta">${[
    ['Antes', a],
    ['Agora', b],
  ]
    .map(
      ([x, k], i) =>
        `<li style="grid-template-columns:62px minmax(0,1fr) 66px"><span>${x}</span><span class="bo" style="grid-column:auto;margin:0" role="img" aria-label="${x}: ${k}">${Array.from({ length: n }, (_, j) => `<i${j < k ? ` class="s"${i ? ' style="background:#2E9E78"' : ''}` : ''}></i>`).join('')}</span><em style="text-align:right">${k} ${k === 1 ? 'vez' : 'vezes'}</em></li>`,
    )
    .join('')}</ul></section>`
const fimTeste = (ok) => (w) =>
  ferramenta(
    w,
    f,
    `<section><span class="kicker">Duas semanas de teste</span><h3 style="font-size:23px;line-height:1.2" data-primeira>${ok ? 'O barulho apareceu menos' : 'Ainda não mudou'}</h3>${sub('Desligar a televisão antes de chamar. Vocês fizeram em 11 de 14 dias.')}</section>${comp('Crises em duas semanas', 6, ok ? 4 : 6, 6)}${comp('Crises com barulho antes', 4, ok ? 1 : 4, 6)}${
      ok
        ? `<p style="font-size:17px;line-height:1.5">Pode ter sido o ajuste, e pode ter sido outra coisa também. Se tá ajudando, vale continuar.</p><section class="esc"><h3>E agora?</h3><div class="ops">${opcaoA('certo', 'Continuar assim e seguir anotando', 'Tá ajudando', 1)}${opcaoA('sono', 'Testar a próxima pista', 'Dormiu mal, 3 de 4')}</div></section>${prim('Continuar', { d: 'arrow-right', st: largo })}`
        : `<p style="font-size:17px;line-height:1.5">Então o caminho não era esse, e agora você já sabe. Vocês não fizeram nada de errado.</p><section class="esc"><h3>E agora?</h3><div class="ops">${opcaoA('sono', 'Testar a próxima pista', 'Dormiu mal, 4 de 6', 1)}${opcaoA('perto', 'Levar o resumo pra equipe ou pro posto de saúde', 'Conversar com alguém')}</div></section>${prim('Continuar', { d: 'arrow-right', st: largo })}`
    }`,
    { semPra: 1 },
  )
const resumo = (w) => {
  const c = P(w),
    linha = (a, b) =>
      `<div style="display:grid;gap:3px;padding:13px 0;border-top:1px solid var(--line)"><b style="color:var(--navy);font-size:16px">${a}</b><p style="font-size:17px;line-height:1.5">${b}</p></div>`
  return ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>Resumo do Theo</h3>${sub('De 19 de dezembro a 2 de janeiro. Seis crises. Confira antes de mandar.')}</section><div style="border:1.500px solid var(--line-2);border-radius:18px;padding:4px ${c ? 16 : 22}px 8px">${linha('O que mais apareceu antes', 'Barulho, em 4 de 6. Dormiu mal, em 3 de 6. Hora de parar, em 2 de 6.').replace('border-top:1px solid var(--line)', '')}${linha('O que ele fez', 'Tapou os ouvidos, em 5 de 6. Foi pro chão, em 3 de 6. Quase sempre durou de 5 a 20 minutos.')}${linha('O que veio depois', 'Saiu do lugar, em 4 de 6.')}${linha('O que ajudou', 'Lugar quieto, em 4 de 6. Falar pouco, em 3 de 6.')}${linha('O que deu certo', 'Pediu pausa com a figura 3 vezes. Esperou 2 vezes.')}${linha('O que a família tá testando', 'Desligar a televisão antes de chamar pro jantar ou pro banho.')}</div><section class="esc"><h3>O que vai no resumo</h3><div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>O que se repete</span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Cada registro, com dia e hora</span></button></div></section><div class="pe-f">${prim('Compartilhar', { i: 'share-2' })}${btn('Baixar em PDF', { i: 'download' })}</div><p class="miudo">Ninguém recebe nada sem você mandar. Você pode apagar um registro ou o diário inteiro quando quiser.</p>`,
    { semPra: 1 },
  )
}
tela(
  'DiarioCorpoC',
  'Passo 1 · como ele tava',
  390,
  corpo,
  'O corpo vem primeiro, como a Vivi ensina na aula 2. Sono, fome e dor mudam o dia inteiro.\nA hora e o lugar já vêm preenchidos.',
)
tela(
  'DiarioAntesC',
  'Passo 2 · o que veio antes',
  390,
  antes,
  'A pessoa marca com o dedo, sem escrever. As opções são as raízes da aula 2, no jeito que aparecem em casa.',
)
tela(
  'DiarioFezC',
  'Passo 3 · o que ele fez',
  390,
  fez,
  'A pessoa descreve o que viu, sem dar nome ao filho. A crise quieta também tem lugar: “Travou e ficou quieto”.\nO tempo ajuda a equipe e mostra se elas ficam mais curtas.',
)
tela(
  'DiarioAjudouC',
  'Passo 4 · o que veio depois e o que ajudou',
  390,
  ajudou,
  'O que veio depois é a outra metade da pista, e a Vivi mostra isso na aula 7. Se a tarefa sempre acaba, talvez ela esteja difícil.',
)
tela(
  'DiarioProntoC',
  'Depois de guardar',
  390,
  pronto,
  'O que ajudou pode ir pro “Na hora da crise” com um toque. Assim o combinado da família melhora com o uso.',
)
tela(
  'DiarioDorC',
  'Quando dor aparece mais de uma vez',
  390,
  dor,
  'Este é o único aviso de saúde do diário. Aparece com dor ou machucado repetido, e não diz o que ele tem.',
)
tela(
  'DiarioCertoC',
  'Anotar o que deu certo',
  390,
  certo,
  'É o pedido da Vivi na aula 7: reparar também no dia em que ele pediu, esperou ou conseguiu parar.\nA frase muda com o que a pessoa marca.',
)
tela(
  'DiarioPoucoC',
  'Com poucos registros',
  390,
  pouco,
  'Com um ou dois registros, a tela não inventa padrão. Ela diz que é cedo.',
)
tela(
  'DiarioC',
  'O diário com seis crises',
  390,
  diario,
  'A tela conta quantas vezes cada coisa apareceu. Ela nunca diz “a causa é esta”.\nNa aula 7, a Vivi ensina a ler esta tela.',
)
tela(
  'DiarioAjusteC',
  'Escolher um ajuste',
  390,
  ajuste,
  'Cada opção sai do que se repetiu com o filho. Quando a pista pede outra ferramenta, ela já abre montada.',
)
tela(
  'DiarioTestandoC',
  'Durante as duas semanas',
  390,
  testando,
  'O diário lembra do que foi escolhido. Um toque por dia já basta, e ninguém leva bronca se esqueceu.',
)
tela(
  'DiarioMudouC',
  'Duas semanas depois, quando mudou',
  390,
  fimTeste(1),
  'A pessoa vê o antes e o agora lado a lado. A tela mostra o que mudou, sem prometer que foi por causa do ajuste.',
)
tela(
  'DiarioNaoMudouC',
  'Duas semanas depois, quando não mudou',
  390,
  fimTeste(0),
  'É o que a Vivi fala no fim da aula 7: isso não é fracasso. A próxima pista já aparece pronta pra testar.',
)
tela(
  'DiarioResumoC',
  'O resumo pra equipe',
  390,
  resumo,
  'Serve pra levar pra psicóloga, pro médico, pro posto ou pra escola. Os registros de cada dia só vão se a pessoa marcar.',
)
tela('Diario', 'O diário no computador', 1440, diario)
tela('DiarioT', 'Anotar, no tablet', 768, antes)
