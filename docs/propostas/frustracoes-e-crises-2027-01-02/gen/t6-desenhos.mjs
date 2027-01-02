/** Os desenhos do Agora e depois: as pranchas pra aprovar o estilo e a ferramenta usando eles. */
import { des, FILHO, ix, prim, tela } from './base.mjs'
import { F, ferramenta } from './comum.mjs'
import { COR_ROT, caraRot, NOME_ROT, QUEM, ROT } from './rotina.mjs'

const TODOS = Object.keys(ROT)
const prancha =
  (quem, ids = TODOS) =>
  (w) =>
    `<div class="tela" style="width:${w}px;background:#fff;padding:36px;box-sizing:border-box"><ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:26px 22px">${ids.map((d) => `<li style="display:grid;gap:10px"><div style="aspect-ratio:5/4;border-radius:22px;overflow:hidden">${ROT[d](quem)}</div><b style="font-size:21px;line-height:1.2;color:#142d53;text-align:center">${NOME_ROT[d]}</b></li>`).join('')}</ul></div>`
const DONO = 'm2'
const fig = (l, on) =>
  `<div class="fig" style="--g:0">${l.map((d, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''} style="padding:5px 5px 10px;min-height:0;align-content:${d === '+' ? 'center' : 'start'};justify-items:stretch">${d === '+' ? `<span style="display:grid;place-items:center;color:var(--blue)">${ix('plus', 32, 2.6)}</span>Outra` : `<span style="display:block;aspect-ratio:5/4;border-radius:11px;overflow:hidden">${ROT[d](DONO)}</span>${NOME_ROT[d]}`}</button>`).join('')}</div>`
const esc = (t, l, on) =>
  `<section class="esc"><h3${t === 'Agora' ? ' data-primeira' : ''}>${t}</h3>${fig(l, on)}</section>`
const seg = (t, l, on, cabe) =>
  `<section class="esc"><h3>${t}</h3><div class="seg${cabe ? ' cabe' : ''}">${l.map((x, i) => `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''}>${x}</button>`).join('')}</div></section>`
const monta = (w) =>
  ferramenta(
    w,
    F.agora,
    `${esc('Agora', ['blocos', 'jogar', 'video', 'licao', 'parque', '+'], 0)}${esc('Depois', ['banho', 'comer', 'dentes', 'dormir', 'tenis', '+'], 0)}${seg('Quanto falta', ['2 min', '5 min', '10 min', 'Outro'], 1, 1)}${seg('Um bom ponto de parada', ['Terminar a torre', 'Guardar três peças', 'Sem ponto'], 0)}${seg('Alguma coisa boa no banho?', ['Levar o barquinho', 'Escolher a toalha', 'Agora não'], 0)}${prim(`Mostrar pro ${FILHO}`, { i: 'play', st: 'width:100%;min-height:56px;font-size:18px' })}`,
    { semPra: 1 },
  )
const quem = (w) => {
  const op = (k, t) =>
    `<button type="button" aria-pressed="${k === DONO}" aria-label="${t}"${k === DONO ? ' class="on"' : ''} style="min-height:0;padding:6px;justify-items:center">${caraRot(k, 86)}</button>`
  return ferramenta(
    w,
    F.agora,
    `<section class="esc"><h3 data-primeira>Quem aparece nos desenhos?</h3><p style="font-size:16.500px;line-height:1.45">Escolha quem mais parece com o ${FILHO}.</p><div class="fig">${[
      ['m1', 'Menino de pele clara'],
      ['m2', 'Menino de pele morena'],
      ['m3', 'Menino de pele negra'],
      ['f1', 'Menina de pele clara'],
      ['f2', 'Menina de pele morena'],
      ['f3', 'Menina de pele negra'],
    ]
      .map((a) => op(...a))
      .join(
        '',
      )}</div></section><section class="esc"><h3>Adolescente</h3><div class="fig">${op('t1', 'Rapaz')}${op('t2', 'Moça')}</div></section><section class="esc"><h3>Vai ficar assim</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${['banho', 'comer', 'tenis'].map((d) => `<div style="aspect-ratio:5/4;border-radius:12px;overflow:hidden">${ROT[d](DONO)}</div>`).join('')}</div></section>${prim('Usar esses desenhos', { i: 'check', st: 'width:100%;min-height:56px;font-size:18px' })}`,
    { semPra: 1 },
  )
}
/** O que a criança vê: o desenho grande, a cor baixando do lado e o que vem depois. */
const ve = (w, h, a, d, r, o = {}) => {
  const de = w > h,
    c = w < 500,
    p = h < 700
  const quadro = (k, st, borda) =>
    `<div style="position:relative;border-radius:${c ? 24 : 32}px;overflow:hidden;border:${borda};min-height:0;min-width:0;background:${COR_ROT[k]};${st}"><div style="position:absolute;inset:0">${ROT[k](DONO)}</div></div>`
  const nome = (t, f) => `<b style="font-size:${f}px;line-height:1.1;color:#142d53">${t}</b>`
  const tempo = `<div role="img" aria-label="Quanto falta" style="height:${c ? (p ? 28 : 34) : 44}px;border-radius:99px;border:${c ? 4 : 5}px solid #142d53;background:#fff;overflow:hidden"><i style="display:block;height:100%;width:${r}%;background:#FFB629"></i></div>`
  const grande = `<div style="display:grid;align-content:${de ? 'center' : 'start'};gap:${c ? 8 : 14}px">${quadro(a, 'aspect-ratio:5/4', `${c ? 4 : 5}px solid #142d53`)}${tempo}${nome(NOME_ROT[a], c ? (p ? 24 : 29) : 40)}</div>`
  const depois = de
    ? `<div style="display:grid;gap:14px;align-content:center"><p class="row" style="gap:10px;font-weight:900;font-size:27px;color:#142d53">${ix('arrow-right', 34, 3)}Depois</p>${quadro(d, 'aspect-ratio:5/4', '4px solid #C6D2E8')}${nome(NOME_ROT[d], 30)}</div>`
    : `<div style="display:grid;grid-template-columns:${p ? 118 : 168}px minmax(0,1fr);gap:16px;align-items:center;background:#fff;border:3px solid #C6D2E8;border-radius:26px;padding:${p ? 7 : 9}px">${quadro(d, 'aspect-ratio:5/4;border-radius:17px', '0')}<div style="display:grid;gap:8px"><p class="row" style="gap:6px;font-weight:900;font-size:19px;color:#3A5078">${ix('arrow-down', 22, 3)}Depois</p>${nome(NOME_ROT[d], p ? 23 : 26)}</div></div>`
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 10 : 18}px;padding:${c ? '10px 18px 16px' : '20px 34px 26px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? (o.t ? 21 : 24) : 32}px;color:#142d53;white-space:nowrap">${o.t ?? 'Agora'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div>
<div style="display:grid;${de ? 'grid-template-columns:500px minmax(0,1fr);gap:48px' : `align-content:space-between;gap:${p ? 8 : 12}px`};min-height:0">${grande}${depois}</div>
<div style="display:flex;gap:10px 14px;align-items:center;justify-content:space-between;${c && !p ? 'flex-wrap:wrap' : ''}"><p class="row" style="gap:10px;font-weight:800;font-size:${c ? (p ? 16 : 19) : 24}px;line-height:1.2;color:#142d53">${des('barquinho', c ? 44 : 62)}Levar o barquinho</p>${prim('Terminei', { i: 'check', st: `min-height:${c ? 56 : 68}px;font-size:${c ? 20 : 24}px;${c && !p ? 'width:100%' : c ? 'padding:0 20px' : 'padding:0 38px'}` })}</div></div>`
}
const altura = (w) => (w < 390 ? 640 : 760)
tela(
  'RotMenino',
  'Os doze desenhos, com menino',
  1440,
  prancha('m2'),
  'Cada desenho mostra a criança no meio da ação: a água caindo, a colher na boca, a escova com espuma.\nO fundo muda de cor em cada um. Isso ajuda a achar rápido, mas ninguém precisa da cor pra entender.',
)
tela(
  'RotMenina',
  'Os mesmos desenhos, com menina',
  1440,
  prancha('f3'),
  'São as mesmas cenas. Muda só quem aparece. Por isso o desenho que a criança aprendeu continua igual em todos os aparelhos.',
)
tela(
  'RotTeen',
  'Os mesmos desenhos, com adolescente',
  1440,
  prancha('u3', ['video', 'licao', 'banho', 'comer', 'dentes', 'dormir', 'tenis', 'jogar']),
  'Pra adolescente, as cores são mais calmas, a roupa muda e o ursinho sai da cama. A cena continua a mesma.',
)
tela(
  'RotQuemC',
  'Escolher quem aparece',
  390,
  quem,
  'Aparece uma vez, quando a família abre a ferramenta. Dá pra trocar quando quiser.',
)
tela(
  'RotMontaC',
  'Montar',
  390,
  monta,
  'Em “Outra”, a família acha todos os desenhos, separados por momento, e pode usar uma foto de casa.',
)
tela(
  'RotVeC',
  'O que o filho vê',
  390,
  (w) => ve(w, altura(w), 'blocos', 'banho', 64),
  'O desenho ocupa quase a tela toda. A cor embaixo vai diminuindo até acabar.',
)
tela(
  'RotPoucoC',
  'Quando falta pouco',
  390,
  (w) => ve(w, altura(w), 'video', 'comer', 15, { t: 'Terminar o vídeo' }),
  'O alto da tela mostra o ponto de parada que a família escolheu.',
)
tela(
  'RotVeT',
  'O que o filho vê, no tablet deitado',
  1024,
  () => ve(1024, 700, 'blocos', 'banho', 64),
  'No tablet, dá pra entender de longe, com ele apoiado na estante.',
)
tela(
  'RotSemNomeC',
  'Sem o nome, no tamanho do celular',
  390,
  (w) =>
    `<div class="tela cel" style="width:${w}px;background:#fff;padding:18px;box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">${TODOS.map((d, i) => `<div style="aspect-ratio:5/4;border-radius:12px;overflow:hidden">${ROT[d](Object.keys(QUEM)[i % 6])}</div>`).join('')}</div>`,
  'Olhe uma por uma e diga o que é. Se alguma der dúvida, ela muda.\nOs outros desenhos, depois que o estilo estiver aprovado:\nHigiene: lavar as mãos, usar o banheiro, pentear o cabelo, cortar a unha, cortar o cabelo, trocar de roupa.\nComida: café da manhã, lanche, jantar, beber água, tomar remédio.\nBrincadeira: carrinhos, boneca, massinha, desenhar, bola, quebra-cabeça, bicicleta, pular, música.\nTelas: jogar no celular, usar o computador, desligar a tela.\nEscola: ir pra escola, arrumar a mochila, ler um livro, van escolar.\nPasseio: ônibus, mercado, loja, restaurante, piscina, festa, cinema.\nSaúde: dentista, vacina, terapia, exame.\nCasa: casa da avó, visita, guardar os brinquedos, colocar o casaco, esperar, passear com o cachorro, canto quieto.\nHora de dormir: pôr o pijama, ouvir uma história, acordar.',
)
