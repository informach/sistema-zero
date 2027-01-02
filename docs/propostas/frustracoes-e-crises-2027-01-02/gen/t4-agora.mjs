/** Agora e depois: a família monta em três toques, e o filho vê numa tela limpa. */
import { btn, des, duas, img, ix, prim, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'

const f = F.agora,
  P = (w) => w < 720
const COR = {
  blocos: '#FFD25A',
  banho: '#8FC4FF',
  jogar: '#C9B8FF',
  escrita: '#A6E3CB',
  prato: '#FFC79A',
  cama: '#B9B0F7',
  espera: '#FFD25A',
  bola: '#FFC79A',
}
const esc = (t, l, on) =>
  `<section class="esc"><h3${t === 'Agora' ? ' data-primeira' : ''}>${t}</h3><div class="fig">${l.map(([d, x], i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${d === '+' ? `<span style="display:grid;place-items:center;height:42px;color:var(--blue)">${ix('plus', 30, 2.6)}</span>` : des(d, 52)}${x}</button>`).join('')}</div></section>`
const tempo = `<section class="esc"><h3>Quanto falta</h3><div class="seg cabe">${['2 min', '5 min', '10 min', 'Outro'].map((t, i) => `<button type="button" aria-pressed="${i === 1}"${i === 1 ? ' class="on"' : ''}>${t}</button>`).join('')}</div></section>`
const ponto = `<section class="esc"><h3>Um bom ponto de parada</h3><div class="seg">${['Terminar a torre', 'Guardar três peças', 'Sem ponto'].map((t, i) => `<button type="button" aria-pressed="${i === 0}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('')}</div></section>`
const leva = `<section class="esc"><h3>Alguma coisa boa no banho?</h3><div class="seg">${['Levar o barquinho', 'Escolher a toalha', 'Agora não'].map((t, i) => `<button type="button" aria-pressed="${i === 0}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('')}</div></section>`
/** O que o filho vê. Sem menu, sem número correndo, sem som. r: quanto da cor ainda resta. */
const figura = (d, t, o) =>
  `<div style="position:relative;overflow:hidden;border-radius:${o.g ? 34 : 26}px;border:${o.g ? 6 : 4}px solid ${o.g ? '#142d53' : '#C6D2E8'};background:#fff;display:grid;justify-items:center;align-content:center;gap:${o.g ? 14 : 8}px;${o.st ?? ''}">${o.r == null ? '' : `<span style="position:absolute;left:0;right:0;bottom:0;height:${o.r}%;background:${COR[d]}"></span>`}<span style="position:relative;display:grid;place-items:center;background:#fff;border-radius:50%;width:${o.s * 1.32}px;height:${o.s * 1.32}px">${des(d, o.s)}</span><b style="position:relative;font-size:${o.f}px;line-height:1.1;color:#142d53;background:#fff;border-radius:99px;padding:6px ${o.g ? 22 : 16}px">${t}</b></div>`
const crianca = (w, h, a, d, r, o = {}) => {
  const de = w > h,
    c = w < 500,
    g = de ? Math.round(h * 0.74) : Math.round(h * 0.5)
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 12 : 18}px;padding:${c ? '14px 18px 18px' : '22px 34px 28px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? 25 : 32}px;color:#142d53">${o.t ?? 'Agora'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2)">${ix('lock', 18, 2.3)}Segure pra sair</button></div>
<div style="display:grid;${de ? 'grid-template-columns:minmax(0,1.5fr) auto minmax(0,1fr);align-items:center' : 'grid-template-rows:minmax(0,1.9fr) auto minmax(0,1fr)'};gap:${c ? 10 : 18}px;min-height:0">${figura(a[0], a[1], { g: 1, r, s: c ? 138 : de ? 190 : 230, f: c ? 31 : 42, st: `height:${de ? g + 'px' : '100%'}` })}<div style="display:flex;align-items:center;gap:10px;justify-content:center;color:#142d53;font-weight:900;font-size:${c ? 21 : 27}px;${de ? 'flex-direction:column' : ''}">${ix(de ? 'arrow-right' : 'arrow-down', c ? 26 : 36, 3)}Depois</div>${figura(d[0], d[1], { s: c ? 74 : 120, f: c ? 22 : 30, st: `height:${de ? Math.round(g * 0.72) + 'px' : '100%'}` })}</div>
${o.pe ?? `<div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:${c ? 'wrap' : 'nowrap'}">${o.faz ? `<p class="row" style="gap:12px;font-weight:800;font-size:${c ? 19 : 24}px;color:#142d53">${des(o.faz[0], c ? 46 : 62)}${o.faz[1]}</p>` : ''}${prim('Terminei', { i: 'check', st: `min-height:${c ? 58 : 68}px;font-size:${c ? 20 : 24}px;${c ? 'width:100%' : 'padding:0 38px'}` })}</div>`}</div>`
}
const monta = (w) => {
  const c = P(w),
    A = esc(
      'Agora',
      [
        ['blocos', 'Blocos'],
        ['jogar', 'Jogo'],
        ['filme', 'Vídeo'],
        ['escrita', 'Lição'],
        ['bola', 'Bola'],
        ['+', 'Outra'],
      ],
      0,
    ),
    D = esc(
      'Depois',
      [
        ['banho', 'Banho'],
        ['prato', 'Comer'],
        ['cama', 'Dormir'],
        ['dente', 'Escovar os dentes'],
        ['mochila', 'Escola'],
        ['+', 'Outra'],
      ],
      0,
    ),
    B = prim('Mostrar pro Theo', {
      i: 'play',
      st: c
        ? 'width:100%;min-height:56px;font-size:18px'
        : 'min-height:56px;font-size:18px;padding:0 30px;align-self:flex-start',
    })
  return ferramenta(
    w,
    f,
    c
      ? `${A}${D}${tempo}${ponto}${leva}${B}`
      : `<div style="${duas(0, '1fr', '1fr')};gap:30px">${A}${D}</div><div style="display:grid;grid-template-columns:${w < 1200 ? '1fr' : 'repeat(3,minmax(0,1fr))'};gap:24px">${tempo}${ponto}${leva}</div>${B}`,
    { semPra: c },
  )
}
const repete = (w) =>
  ferramenta(
    w,
    f,
    `<section class="esc"><h3 data-primeira>Usar de novo</h3><ul class="reg">${[
      ['blocos', 'banho', 'Blocos, depois banho', '5 minutos · levar o barquinho'],
      ['jogar', 'prato', 'Jogo, depois comer', '10 minutos · terminar a fase'],
      ['dente', 'cama', 'Escovar os dentes, depois dormir', '2 minutos'],
    ]
      .map(
        ([a, b, t, s]) =>
          `<li><button type="button"><span class="row" style="gap:4px;flex:none">${des(a, 40)}${ix('arrow-right', 16, 3)}${des(b, 40)}</span><span><b>${t}</b><small>${s}</small></span></button></li>`,
      )
      .join(
        '',
      )}</ul></section>${btn('Montar outro', { i: 'plus', st: 'width:100%' })}<section class="pista"><div class="row" style="gap:12px">${des('espera', 44)}<h3>Treinar uma espera</h3></div><p>A mesma tela mostra uma espera curtinha, como na aula 4.</p>${btn('Começar com 5 segundos', { i: 'play', st: 'background:#fff;justify-self:start' })}</section>`,
  )
const mesmo = (w) =>
  ferramenta(
    w,
    f,
    `<section><h3 style="font-size:22px" data-primeira>O jogo é neste celular?</h3><p style="font-size:17px;line-height:1.5;margin-top:6px">Quando o jogo abre, ele cobre esta tela. Escolha um jeito de o Theo continuar vendo.</p></section><div class="ops"><button type="button" class="op on" aria-pressed="true"><i>${ix('check', 15, 3.4)}</i><span>Deixar em outro aparelho<small>No tablet, no computador ou no celular de alguém, perto dele.</small></span></button><button type="button" class="op" aria-pressed="false"><i></i><span>Mostrar antes de abrir o jogo<small>Ele vê o que vem depois. Você volta aqui quando faltar pouco.</small></span></button></div><div class="pista"><p><b>Pra abrir no outro aparelho,</b> entre na sua conta da Família nele. O que você montou já vai estar lá.</p></div>${prim('Continuar', { d: 'arrow-right', st: 'width:100%' })}`,
    { semPra: 1 },
  )
tela(
  'AgoraMontaC',
  'Montar, no celular',
  390,
  monta,
  'O que já vem marcado é o último que a família usou. Quem tem pressa só toca no botão do fim.\nAs figuras são nossas. Em “Outra”, a pessoa escolhe mais figuras ou usa uma foto de casa.',
)
tela(
  'AgoraVeC',
  'O que o filho vê',
  390,
  () =>
    crianca(390, 760, ['blocos', 'Blocos'], ['banho', 'Banho'], 62, {
      faz: ['barquinho', 'Levar o barquinho'],
    }),
  'Essa é a tela da criança. Não tem menu, som nem número correndo. A cor vai baixando até acabar.\nPra sair, o adulto segura o botão. Assim um toque sem querer não fecha.',
)
tela(
  'AgoraPoucoC',
  'Quando falta pouco',
  390,
  () =>
    crianca(390, 760, ['blocos', 'Blocos'], ['banho', 'Banho'], 16, {
      t: 'Terminar a torre',
      faz: ['barquinho', 'Levar o barquinho'],
    }),
  'Perto do fim, o alto da tela mostra o ponto de parada que a família escolheu. É a hora de o adulto chegar perto.',
)
tela(
  'AgoraTrocaC',
  'Depois do “Terminei”',
  390,
  () =>
    crianca(390, 760, ['banho', 'Banho'], ['prato', 'Comer'], null, {
      faz: ['barquinho', 'Levar o barquinho'],
    }),
  'O que era depois vira agora. A criança vê que a mudança chegou, do jeito que foi combinado.',
)
tela(
  'AgoraRepeteC',
  'Quando a família já usou antes',
  390,
  repete,
  'Com o uso, abrir leva um toque. A mesma tela serve pra treinar a espera da aula 4.',
)
tela(
  'AgoraMesmoC',
  'Quando o jogo é no mesmo celular',
  390,
  mesmo,
  'O jogo cobre a tela, e não dá pra mostrar as duas coisas juntas. Por isso ela pergunta antes e oferece duas saídas que funcionam.',
)
tela('Agora', 'Montar, no computador', 1440, monta)
tela(
  'AgoraVeT',
  'O que o filho vê, no tablet deitado',
  1024,
  () =>
    crianca(1024, 700, ['blocos', 'Blocos'], ['banho', 'Banho'], 62, {
      faz: ['barquinho', 'Levar o barquinho'],
    }),
  'No tablet, a figura aparece de longe. A família pode deixar apoiado perto dele.',
)
