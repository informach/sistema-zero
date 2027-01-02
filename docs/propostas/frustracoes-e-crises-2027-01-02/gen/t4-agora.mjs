/** Agora e depois: quem aparece vem da ficha do filho, a família monta com três toques, e o filho vê numa tela limpa. */
import { btn, duas, FILHO, ix, prim, quieto, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'
import { alturaVe, figs, MOMENTOS, par, quadro, ve } from './figuras.mjs'
import { caraRot } from './rotina.mjs'

const f = F.agora,
  P = (w) => w < 720,
  DONO = 'm2',
  NINA = ['Nina', '14 anos', '#7A4FC0'],
  BARCO = ['barquinho', 'Levar o barquinho']
const esc = (t, l, on, n) =>
  `<section class="esc"><h3${t === 'Agora' ? ' data-primeira' : ''}>${t}</h3>${figs(l, on, DONO, n)}</section>`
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
const AGORA = ['blocos', 'jogar', 'video', 'licao', 'parque', '+'],
  DEPOIS = ['banho', 'comer', 'dentes', 'dormir', 'escola', '+']
const monta = (w) => {
  const c = P(w),
    n = c ? 0 : 3,
    A = esc('Agora', AGORA, 0, n),
    D = esc('Depois', DEPOIS, 0, n),
    R = `${seg('Quanto falta', ['2 min', '5 min', '10 min', 'Outro'], 1, 1)}${seg('Um bom ponto de parada', ['Terminar a torre', 'Guardar três peças', 'Sem ponto'], 0)}${seg('Alguma coisa boa no banho?', ['Levar o barquinho', 'Escolher a toalha', 'Agora não'], 0)}`
  return ferramenta(
    w,
    f,
    c
      ? `${A}${D}${R}${prim(`Mostrar pro ${FILHO}`, { i: 'play', st: largo })}`
      : `<div style="${duas(0, '1fr', '1fr')};gap:30px">${A}${D}</div><div style="display:grid;grid-template-columns:${w < 1200 ? '1fr' : 'repeat(3,minmax(0,1fr))'};gap:24px">${R}</div>${prim(`Mostrar pro ${FILHO}`, { i: 'play', st: 'min-height:56px;font-size:18px;padding:0 30px;align-self:flex-start' })}`,
    { semPra: c },
  )
}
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
const repete = (w) => {
  const u = w < 340 ? 62 : 74
  return ferramenta(
    w,
    f,
    `<section class="esc"><h3 data-primeira>Usar de novo</h3><ul class="reg">${[
      ['blocos', 'banho', 'Blocos, depois banho', '5 minutos · levar o barquinho'],
      ['jogar', 'comer', 'Videogame, depois comer', '10 minutos · terminar a fase'],
      ['dentes', 'dormir', 'Escovar os dentes, depois dormir', '2 minutos'],
    ]
      .map(
        ([a, b, t, s]) =>
          `<li><button type="button" style="${P(w) ? 'display:grid;gap:9px' : ''}">${par(a, b, DONO, P(w) ? (w < 340 ? 104 : 122) : u)}<span><b>${t}</b><small>${s}</small></span></button></li>`,
      )
      .join(
        '',
      )}</ul></section>${btn('Montar outro', { i: 'plus', st: 'width:100%' })}<section class="pista"><div class="row" style="gap:12px">${quadro('esperar', DONO, 'width:92px;flex:none')}<h3>Treinar uma espera</h3></div><p>A mesma tela mostra uma espera curtinha, como na aula 4.</p>${btn('Começar com 5 segundos', { i: 'play', st: 'background:#fff;justify-self:start' })}</section>${quieto('Mudar quem aparece', 'users')}`,
  )
}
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
  'AgoraMontaC',
  'Montar, no celular',
  390,
  monta,
  'O que já vem marcado é o último que a família usou. Quem tem pressa só toca no botão do fim.',
)
tela(
  'AgoraOutraC',
  'Quando toca em “Outra”',
  390,
  outra(0, 2),
  'As 60 figuras ficam separadas em nove momentos. Assim a pessoa acha rápido, sem rolar tudo.',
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
  (w) => ve(w, alturaVe(w), 'blocos', 'banho', 15, { t: 'Terminar a torre', leva: BARCO }),
  'Perto do fim, o alto da tela mostra o ponto de parada que a família escolheu. É a hora de o adulto chegar perto.',
)
tela(
  'AgoraTrocaC',
  'Depois do “Terminei”',
  390,
  (w) => ve(w, alturaVe(w), 'banho', 'pijama', null, { leva: BARCO }),
  'O que era depois vira agora. A criança vê que a mudança chegou, do jeito que foi combinado.',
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
tela('AgoraOutra', 'Quando toca em “Outra”, no computador', 1440, outra(2, 5))
