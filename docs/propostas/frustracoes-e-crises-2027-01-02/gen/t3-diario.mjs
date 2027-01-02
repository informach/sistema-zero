/** Diário das crises: três passos de toque, e o que se repete. */
import { btn, cel, des, duas, ix, prim, quieto, tag, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'

const f = F.diario,
  P = (w) => w < 720
const fig = (l, on = []) =>
  `<div class="fig">${l.map(([d, t], i) => `<button type="button" aria-pressed="${on.includes(i)}"${on.includes(i) ? ' class="on"' : ''}>${des(d, 52)}${t}</button>`).join('')}</div>`
const ANTES = [
  ['barulho', 'Barulho'],
  ['mudou', 'Mudança de planos'],
  ['parar', 'Hora de parar'],
  ['espera', 'Espera'],
  ['errou', 'Errou ou perdeu'],
  ['dizer', 'Não conseguiu dizer'],
  ['cheio', 'Muita gente'],
  ['luz', 'Luz ou cheiro'],
]
const FEZ = [
  ['grito', 'Gritou ou chorou'],
  ['chao', 'Foi pro chão'],
  ['fugiu', 'Saiu correndo'],
  ['ouvido', 'Tapou os ouvidos'],
  ['travou', 'Travou e ficou quieto'],
  ['dor', 'Se machucou'],
]
const AJUDA = [
  ['sozinho', 'Lugar quieto'],
  ['pouca', 'Falar pouco'],
  ['barulho', 'Desligar o som'],
  ['abraco', 'Colo ou abraço'],
  ['fonegrande', 'Fone'],
  ['espera', 'Dar tempo'],
]
const CORPO = [
  ['sono', 'Dormiu mal'],
  ['prato', 'Com fome'],
  ['dor', 'Com dor'],
  ['mudou', 'Dia diferente'],
]
const trilho = (k) =>
  `<div class="col" style="gap:7px"><div class="row" style="justify-content:space-between"><span class="kicker">Passo ${k} de 3</span></div><div class="trilho">${[1, 2, 3].map((i) => `<i${i <= k ? ' class="f"' : ''}></i>`).join('')}</div></div>`
const quando = `<button type="button" class="btn btn-s" style="justify-content:flex-start;white-space:normal;text-align:left;line-height:1.25;width:100%">${ix('clock', 19, 2.3)}<span style="flex:1">Hoje, 18h, em casa</span><span style="color:var(--aprender)">Trocar</span></button>`
const pe = (t, volta = 1) =>
  `<div class="pe-f">${volta ? btn('Voltar', { i: 'arrow-left' }) : ''}${prim(t, { d: 'arrow-right' })}</div>`
const sub = (t) =>
  `<p style="font-size:16.500px;line-height:1.45;color:var(--ink-2);margin-top:3px">${t}</p>`
const passo = (w, k, x) => ferramenta(w, f, `${trilho(k)}${x}`, { semPra: 1 })
const antes = (w) =>
  passo(
    w,
    1,
    `${quando}<section><h3 data-primeira>O que aconteceu antes?</h3>${sub('Pode marcar mais de um.')}</section>${fig(ANTES, [0, 2])}${pe('Continuar', 0)}`,
  )
const fez = (w) =>
  passo(
    w,
    2,
    `<section><h3 data-primeira>O que o Theo fez?</h3>${sub('Marque só o que dava pra ver, como numa filmagem.')}</section>${fig(FEZ, [1, 3])}${pe('Continuar')}`,
  )
const ajudou = (w) =>
  passo(
    w,
    3,
    `<section><h3 data-primeira>O que ajudou?</h3></section>${fig(AJUDA, [0, 1])}<section><h3>E como ele tava hoje?</h3>${sub('Se nada aqui combina, pode deixar em branco.')}</section>${fig(CORPO, [0])}${btn('Escrever mais alguma coisa', { i: 'pencil', st: 'width:100%' })}${pe('Guardar')}`,
  )
const pronto = (w) =>
  ferramenta(
    w,
    f,
    `<section style="display:grid;gap:10px;justify-items:start"><span class="row" style="gap:10px;color:#0B6B4A;font-weight:900;font-size:22px">${ix('circle-check', 30, 2.6)}Anotado</span><p style="font-size:17px;line-height:1.5">Hoje, às 18h: barulho e hora de parar. Ajudou ir pro lugar quieto e falar pouco.</p></section><section class="pista"><div class="row" style="gap:12px">${des('hora', 46)}<h3>Lugar quieto ajudou de novo</h3></div><p>Já são quatro vezes. Quer deixar isso marcado no “Na hora da crise” do Theo?</p><div class="pe-f">${prim('Marcar lá', { i: 'check' })}${btn('Agora não')}</div></section>${btn('Ver o diário', { d: 'arrow-right', st: 'width:100%' })}`,
    { semPra: 1 },
  )
const conta = (l, n, v) =>
  `<ul class="conta${v ? ' v' : ''}">${l.map(([d, t, k]) => `<li>${des(d, 42)}<span>${t}</span><em>${k} de ${n}</em><span class="bo" role="img" aria-label="${k} de ${n}">${Array.from({ length: n }, (_, i) => `<i${i < k ? ' class="s"' : ''}></i>`).join('')}</span></li>`).join('')}</ul>`
const REG = [
  ['barulho', 'Hoje, 18h · em casa', 'Barulho e hora de parar'],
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
const pista = `<section class="pista"><h3>Um ajuste pra testar nesta semana</h3><p>O barulho apareceu antes em quatro dos seis registros. Escolha um só pra testar.</p><div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>Desligar a televisão antes de chamar pro banho</span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Deixar o fone sempre no mesmo lugar</span></button></div></section>`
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
    B = `<section class="esc"><h3>O que mais ajudou</h3>${conta(
      [
        ['sozinho', 'Lugar quieto', 4],
        ['pouca', 'Falar pouco', 3],
      ],
      6,
      1,
    )}</section>`,
    n = `<p class="miudo">São seis registros em duas semanas. Aqui aparece o que se repete. A causa, quem ajuda a descobrir é a equipe que acompanha o Theo.</p>`
  return ferramenta(
    w,
    f,
    c
      ? `${prim('Anotar uma crise', { i: 'plus', st: 'width:100%;min-height:56px;font-size:18px' })}${A}${B}${n}${pista}${regs()}${btn('Montar um resumo pra equipe', { i: 'share-2', st: 'width:100%' })}`
      : `<div class="pe-f">${prim('Anotar uma crise', { i: 'plus' })}${btn('Montar um resumo pra equipe', { i: 'share-2' })}</div><div style="${duas(0, '1.1fr', '1fr')};gap:28px"><div class="col" style="gap:22px">${A}${B}${n}</div><div class="col" style="gap:22px">${pista}${regs()}</div></div>`,
  )
}
const pouco = (w) =>
  ferramenta(
    w,
    f,
    `${prim('Anotar uma crise', { i: 'plus', st: 'width:100%;min-height:56px;font-size:18px' })}<section class="pista"><h3>Ainda é cedo pra ver o que se repete</h3><p>Você tem dois registros. Depois de umas duas semanas, este espaço mostra o que mais apareceu antes e o que mais ajudou.</p></section>${regs(2)}`,
  )
const resumo = (w) => {
  const c = P(w),
    linha = (a, b) =>
      `<div style="display:grid;gap:3px;padding:13px 0;border-top:1px solid var(--line)"><b style="color:var(--navy);font-size:16px">${a}</b><p style="font-size:17px;line-height:1.5">${b}</p></div>`
  return ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px">Resumo do Theo</h3>${sub('De 19 de dezembro a 2 de janeiro. Confira antes de mandar.')}</section><div style="border:1.500px solid var(--line-2);border-radius:18px;padding:4px ${c ? 16 : 22}px 8px">${linha('O que mais apareceu antes', 'Barulho, em 4 de 6. Dormiu mal, em 3 de 6. Hora de parar, em 2 de 6.').replace('border-top:1px solid var(--line)', '')}${linha('O que ele fez', 'Tapou os ouvidos, em 5 de 6. Foi pro chão, em 3 de 6.')}${linha('O que ajudou', 'Lugar quieto, em 4 de 6. Falar pouco, em 3 de 6.')}${linha('O que a família tá testando', 'Desligar a televisão antes de chamar pro banho.')}</div><section class="esc"><h3>O que vai no resumo</h3><div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>O que se repete</span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Cada registro, com dia e hora</span></button></div></section><div class="pe-f">${prim('Compartilhar', { i: 'share-2' })}${btn('Baixar em PDF', { i: 'download' })}</div><p class="miudo">Ninguém recebe nada sem você mandar. Você pode apagar um registro ou o diário inteiro quando quiser.</p>`,
    { semPra: 1 },
  )
}
tela(
  'DiarioAntesC',
  'Passo 1 · o que veio antes',
  390,
  antes,
  'A hora já vem preenchida, e a pessoa só troca se precisar. Ela marca com o dedo, sem escrever.\nAs opções são as raízes da aula 2, no jeito que aparecem em casa.',
)
tela(
  'DiarioFezC',
  'Passo 2 · o que ele fez',
  390,
  fez,
  'A pessoa descreve o que viu, sem dar nome ao filho. É o que a Vivi pede na aula.\nA crise quieta também tem lugar aqui: “Travou e ficou quieto”.',
)
tela(
  'DiarioAjudouC',
  'Passo 3 · o que ajudou e como ele tava',
  390,
  ajudou,
  'O corpo entra no fim, porque sono, fome e dor mudam tudo. Quem quiser escrever, escreve. Ninguém é obrigado.',
)
tela(
  'DiarioProntoC',
  'Depois de guardar',
  390,
  pronto,
  'O que ajudou pode ir pro “Na hora da crise” com um toque. Assim o combinado da família melhora com o uso.',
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
  'O diário com seis registros',
  390,
  diario,
  'A tela conta quantas vezes cada coisa apareceu. Ela nunca diz “a causa é esta”.\nNa aula 7, a Vivi ensina a ler esta tela e a escolher um ajuste só.',
)
tela(
  'DiarioResumoC',
  'O resumo pra equipe',
  390,
  resumo,
  'Serve pra levar pra psicóloga, pro médico ou pra escola. Os registros de cada dia só vão se a pessoa marcar.',
)
tela('Diario', 'O diário no computador', 1440, diario)
tela('DiarioT', 'Anotar, no tablet', 768, antes)
